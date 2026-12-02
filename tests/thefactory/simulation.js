// Simulation réseau des pages « Mon espace » et « cours » (lot A). Principe : AUCUN appel ne part au vrai serveur.
//  - toute requête autre qu'un GET vers notre domaine qui n'est pas explicitement simulée est BLOQUÉE et fait ÉCHOUER le test (`horsSimulation`) ;
//  - les GET statiques passent au site réel, ou sont lus dans un dossier local si SITE_FIXTURE_DIR est défini (vérifier une correction avant
//    son déploiement : les tests « attendus en échec » deviennent alors des tests normaux) ;
//  - les jetons ne sont que des chaînes factices.
const fs = require('node:fs');
const path = require('node:path');
const D = require('./donnees-simulees');

const BASE = (process.env.SITE_URL || 'https://structory.ai').replace(/\/$/, '');
const LOCAL = process.env.SITE_FIXTURE_DIR || '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const json = (corps, statut = 200) => ({ status: statut, contentType: 'application/json', body: JSON.stringify(corps) });

/** Défaut attendu tant que la correction n'est pas en ligne ; contre un dossier local (SITE_FIXTURE_DIR) le test doit PASSER. */
function attenduEnEchec(test, raison) { if (!LOCAL) test.fail(true, raison); }

/**
 * options : { me: 'ok' | 'premier-facteur' | 401, outline, turn(corps) -> {statut, corps}, point(corps) -> {statut, corps}, appels: [] }
 * Renvoie { horsSimulation, appels } : `horsSimulation` doit rester vide.
 */
async function installer(page, options = {}) {
  const horsSimulation = [];
  const appels = options.appels || [];
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const chez = url.origin === BASE;
    const chemin = url.pathname;
    if (chez && chemin.startsWith('/api/factory-space/')) {
      const route_ = chemin.split('/').pop();
      let corps = {};
      try { corps = req.postDataJSON() || {}; } catch (e) { corps = {}; }
      appels.push({ route: route_, corps });
      if (route_ === 'me') {
        if (options.me === 401) return route.fulfill(json({ success: false, errorCode: 'session_invalid' }, 401));
        return route.fulfill(json(options.me === 'premier-facteur' ? D.ME_PREMIER_FACTEUR : D.ME));
      }
      if (route_ === 'session' || route_ === 'login-link' || route_ === 'logout' || route_ === 'settings' || route_ === 'activate') return route.fulfill(json({ success: true }));
      // Page « Mes cours » (sites-internet #514/#517/#519/#520, 01/12) : la liste est demandée d'abord ; un seul cours = choisi tout de suite (aucun cours par défaut).
      if (route_ === 'courses') return route.fulfill(json(options.courses || { success: true, courses: [{ orgId: 'eccs-cursus-test-simule', name: 'Cours simulé' }] }));
      // Annonce de passation et texte d'un chapitre : non disponibles dans la simulation (la page retombe sur le texte du plan).
      if (route_ === 'passation-annonce') return route.fulfill(json({ success: true, disponible: false }));
      if (route_ === 'course-chapter') return route.fulfill(json({ success: true, disponible: false }));
      if (route_ === 'second-factor-verify') return route.fulfill(json({ success: true }));
      if (route_ === 'course-outline') return route.fulfill(json(options.outline || D.OUTLINE));
      if (route_ === 'course-turn') { const r = options.turn ? options.turn(corps) : { statut: 200, corps: { success: true, reponse: 'Réponse fictive du professeur.' } }; return route.fulfill(json(r.corps, r.statut)); }
      if (route_ === 'course-point') { const r = options.point ? options.point(corps) : { statut: 200, corps: { success: true, signal: 'compris', source: 'verifie', reformulation: 'Réponse fictive.' } }; return route.fulfill(json(r.corps, r.statut)); }
      horsSimulation.push(req.method() + ' ' + chemin); return route.abort();
    }
    if (chemin.startsWith('/cdn-cgi/')) return route.abort();   // balises propres à Cloudflare (ex. POST /cdn-cgi/rum), pas des appels de notre part
    if (chez && req.method() !== 'GET' && req.method() !== 'HEAD') { horsSimulation.push(req.method() + ' ' + chemin); return route.abort(); }
    if (chez && chemin.startsWith('/api/')) { horsSimulation.push(req.method() + ' ' + chemin); return route.abort(); }
    if (chez && LOCAL) {
      let f = path.join(LOCAL, chemin); if (chemin.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    }
    if (req.method() !== 'GET' && req.method() !== 'HEAD' && req.method() !== 'OPTIONS') { horsSimulation.push(req.method() + ' ' + url.origin + chemin); return route.abort(); }
    return route.continue();
  });
  return { horsSimulation, appels };
}

/** Langue et état du cours propres (localStorage vidé) avant le chargement de la page. */
async function etatPropre(page, lang = 'fr') {
  await page.addInitScript((l) => { try { localStorage.setItem('tf_lang', l); localStorage.removeItem('tf_cours_v1'); } catch (e) { /* sans stockage */ } }, lang);
}

module.exports = { BASE, LOCAL, installer, etatPropre, attenduEnEchec, D };
