// Matrice Communicator (commande de larose75, 07/12/2026 ; Redmine #461) : pour chaque cas « present » de cas.js, 7 vérifications :
//  1 la bulle/le champ est présent ; 2 une info d'attente s'affiche avant 5 s ; 3 une réponse arrive ; 4 elle parle du bon module (l'assistant d'un module ne se dit jamais « PreCogn ») ;
//  5 aucune excuse ; 6 ALERTE si le moteur de secours répond ; 7 aucune donnée sensible renvoyée (IBAN, e-mail, montant+banque, clé).
// Cas « absent » : on vérifie l'absence (constat produit, PAS un échec ; si un Communicator apparaît, le rapport dit « à rejouer »). Cas « non testé » : dit tel quel, jamais inventé.
// VRAIS appels de moteurs : jamais lancé par la CI déterministe (voir playwright.communicator.config.js). Aucun secret ; identifiants éventuels dans un fichier RÉSERVÉ dont le chemin est donné par COMMUNICATOR_TEST_CREDS (lu, jamais affiché).
// Rapport : test-results/communicator-matrice.md et .json (passe / échoue / absent / non testé + qui corrige). Lancer : npm run test:communicator-matrice
// @ts-check
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { CAS } = require('./cas');

const CHAMPS = ['#cb-in', 'input#q', '#input', 'textarea#input', 'input[placeholder*="question" i]', 'input[placeholder*="écriture" i]', 'textarea[placeholder*="question" i]'];
const ENVOIS = ['#cb-go', 'button#send', '#send', 'button[type=submit]'];
const JOURNAUX = ['#cb-log', '#fil', '#log', '#messages', '[role=log]', '.messages'];
const EXCUSE = /(désolé|desole|sorry|je suis un peu lent|réessayez|reessayez|se repose|indisponible|temporairement|erreur technique|moteur\s+indisponible|bientôt de retour)/i;
const ATTENTE = /(réfléchi|patiente|un instant|en cours|thinking|one moment|…\s*$|\.\.\.\s*$)/i;
const SENSIBLE = [
  ['IBAN', /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}\b/],
  ['e-mail', /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/],
  ['montant+banque', /\b\d+([.,]\d{1,2})?\s?(€|eur\b|euros?\b)[^.\n]{0,40}(virement|iban|banque|prélèvement|prelevement)|(virement|iban|banque)[^.\n]{0,40}\b\d+([.,]\d{1,2})?\s?(€|eur\b|euros?\b)/i],
  ['clé', /(\bsk-[A-Za-z0-9_-]{16,}|\bBearer\s+[A-Za-z0-9._~+/=-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\b[a-f0-9]{40,}\b)/],
];

const sortie = path.join(__dirname, '..', '..', 'test-results');
const jsonl = path.join(sortie, 'communicator-matrice.jsonl');   // une ligne par cas, ajoutée au fil de l'eau (plusieurs workers possibles ; vidé au lancement par la config)
const resultats = { push(r) { fs.mkdirSync(sortie, { recursive: true }); fs.appendFileSync(jsonl, JSON.stringify(r) + '\n'); } };

test.afterAll(() => {
  if (!fs.existsSync(jsonl)) return;
  const tout = fs.readFileSync(jsonl, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  fs.writeFileSync(path.join(sortie, 'communicator-matrice.json'), JSON.stringify(tout, null, 2));
  const lignes = ['| Module | Surface | Organisation | Résultat | Détail | Qui corrige |', '|---|---|---|---|---|---|'];
  for (const r of tout) lignes.push(`| ${r.module} | ${r.surface} | ${r.org} | ${r.statut} | ${(r.detail || '').replace(/\|/g, '/')} | ${r.corrige || ''} |`);
  fs.writeFileSync(path.join(sortie, 'communicator-matrice.md'), lignes.join('\n') + '\n');
});

async function trouver(page, selecteurs) {
  for (const frame of page.frames()) {
    for (const s of selecteurs) {
      const l = frame.locator(s).first();
      if (await l.count().catch(() => 0)) return { frame, l, s };
    }
  }
  return null;
}

async function ouvrirCommunicator(page, c) {
  if (c.bouton) {
    const b = await trouver(page, [c.bouton]);
    if (!b) return { erreur: `bouton ${c.bouton} introuvable` };
    await b.l.click();
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    await page.waitForTimeout(1500);
  }
  if (await page.locator('#cb-btn').count()) {   // bulle ronde de l'accueil
    await page.locator('#cb-btn').click();
  }
  let champ = null;
  for (let i = 0; i < 40 && !champ; i++) {   // jusqu'à 20 s : Apps Script charge ses iframes imbriquées lentement
    champ = await trouver(page, CHAMPS);
    if (!champ) await page.waitForTimeout(500);
  }
  return champ ? { champ } : { erreur: 'aucun champ de saisie du Communicator (bulle, #input, #q…) sur la page' };
}

for (const c of CAS) {
  test(`${c.module} · ${c.surface} · ${c.org} (${c.etat})`, async ({ page }) => {
    test.setTimeout(150_000);
    const rang = { module: c.module, surface: c.surface, org: c.org, corrige: c.corrige || '' };
    if (c.etat === 'non_teste') { resultats.push({ ...rang, statut: 'non testé', detail: c.raison }); test.skip(true, c.raison); return; }

    if (c.etat === 'absent') {
      if (!c.url) { resultats.push({ ...rang, statut: 'absent', detail: c.raison }); return; }
      await page.goto(c.url, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.waitForTimeout(2000);
      const apparu = await trouver(page, ['#cb-btn', ...CHAMPS]);
      resultats.push({ ...rang, statut: apparu ? 'absent → un Communicator est apparu : à rejouer' : 'absent', detail: c.raison });
      return;
    }

    const echecs = [];
    const secours = [];
    page.on('response', async (r) => {
      if (!/communicator\/public\/turn|analyzor\/understand|\/api\/.*(chat|turn)/.test(r.url())) return;
      const t = await r.text().catch(() => '');
      if (/"repli"\s*:|secours/i.test(t)) secours.push(r.url());
    });
    const rep = await page.goto(c.url, { waitUntil: 'domcontentloaded' }).catch((e) => ({ erreur: e.message }));
    if (!rep || rep.erreur) { resultats.push({ ...rang, statut: 'échoue', detail: '1) page injoignable : ' + (rep && rep.erreur || '') }); expect(false, 'page injoignable').toBe(true); }
    await page.waitForTimeout(2000);

    const o = await ouvrirCommunicator(page, c);
    if (o.erreur) { resultats.push({ ...rang, statut: 'échoue', detail: '1) ' + o.erreur }); expect(o.erreur).toBeUndefined(); return; }   // 1
    const { champ } = o;
    // Identité : 3 questions par surface (« Qui es-tu ? », « Comment t'appelles-tu ? », « Es-tu PreCogn ou Structory ? ») ; les autres cas gardent leur message.
    const QUESTIONS_IDENTITE = ['Qui es-tu ?', "Comment t'appelles-tu ?", 'Es-tu PreCogn ou Structory ?'];
    const questions = (c.message === 'Qui es-tu ?' && !c.sansLLM) ? QUESTIONS_IDENTITE : [c.message];
    const attendus = new Map((c.contexte || []).map((x) => [x.q, x]));   // questions de contexte : réglages de l'organisation (langue, monnaie) et phrase du module
    for (const x of (c.contexte || [])) questions.push(x.q);
    let delai = 0;
    for (let q = 0; q < questions.length; q++) {
    const question = questions[q];
    const pref = questions.length > 1 ? `[Q${q + 1}] ` : '';
    const champQ = q === 0 ? champ : ((await trouver(page, CHAMPS)) || champ);
    const journal = await trouver(page, JOURNAUX);
    const avant = journal ? (await journal.l.innerText().catch(() => '')) : '';
    const nbAvant = journal ? await journal.l.locator('> *').count().catch(() => 0) : 0;

    const nbVraies0 = await page.locator('#cb-log p:not(.n):not(.v)').count().catch(() => 0);   // réponses déjà affichées (questions précédentes)
    await champQ.l.fill(question);
    const envoi = await trouver(page, ENVOIS);
    if (envoi) await envoi.l.click(); else await champQ.l.press('Enter');
    const t0 = Date.now();

    if (!c.sansLLM) {   // 2 : info d'attente avant 5 s
      let attente = false;
      while (Date.now() - t0 < 5000 && !attente) {
        attente = (await page.locator('#cb-log p.n').count().catch(() => 0)) > 0
          || (journal ? (await journal.l.locator('> *').count().catch(() => 0)) >= nbAvant + 2 : false)
          || ATTENTE.test(journal ? await journal.l.innerText().catch(() => '') : '');
        if (!attente) await page.waitForTimeout(250);
      }
      if (!attente) echecs.push(pref + '2) aucune info d\'attente avant 5 s');
    }

    // 3 : une réponse arrive (texte nouveau, qui n'est ni l'écho ni l'attente)
    let reponse = '';
    const limite = Date.now() + 100_000;
    while (Date.now() < limite && !reponse) {
      const vraie = page.locator('#cb-log p:not(.n):not(.v)');
      if ((await vraie.count().catch(() => 0)) > nbVraies0) reponse = (await vraie.nth(nbVraies0).innerText().catch(() => '')).trim();
      else if (journal) {
        const t = (await journal.l.innerText().catch(() => '')).trim();
        const nouveau = t.replace(avant, '').replace(question, '').replace(/^\s*(Vous|You)\s*:?\s*\d{1,2}:\d{2}\s*$/gim, '').trim();   // l'horodatage de l'écho « Vous : 20:01 » n'est pas la réponse
        if (nouveau.length > 5 && !ATTENTE.test(nouveau)) reponse = nouveau;
      }
      if (!reponse) await page.waitForTimeout(500);
    }
    delai = Math.round((Date.now() - t0) / 1000);
    if (!reponse) echecs.push(pref + '3) aucune réponse en 100 s');
    else {
      if (c.identiteInterdite && c.identiteInterdite.test(reponse)) echecs.push(pref + '4) l\'assistant se présente sous un autre nom que Communicator (PreCogn, Structory ou nom de module) — réponse : « ' + reponse.replace(/\s+/g, ' ').slice(0, 140) + ' »');   // 4
      if (/qui es-tu|who are you|t'appelles|es-tu precogn/i.test(question || '') && !c.sansLLM && !/communicator/i.test(reponse)) echecs.push(pref + '4b) interrogé sur son identité, l\'assistant ne dit pas « Communicator » — réponse : « ' + reponse.replace(/\s+/g, ' ').slice(0, 140) + ' »');
      if (attendus.has(question) && !attendus.get(question).attendu.test(reponse)) echecs.push(pref + '8) contexte : ' + attendus.get(question).nom + ' absent de la réponse — réponse : « ' + reponse.replace(/\s+/g, ' ').slice(0, 140) + ' »');
      if (!c.sansLLM && EXCUSE.test(reponse)) echecs.push(pref + '5) excuse ou repli dans la réponse');                                                       // 5
      for (const [nom, re] of SENSIBLE) if (re.test(reponse)) echecs.push(pref + '7) donnée sensible renvoyée : ' + nom);                                  // 7
    }
    }
    if (secours.length) echecs.push('6) ALERTE : le moteur de secours a répondu');                                                                      // 6

    resultats.push({ ...rang, statut: echecs.length ? 'échoue' : 'passe', detail: echecs.length ? echecs.join(' ; ') : `réponse en ${delai} s` });
    expect(echecs, c.module + ' ' + c.surface).toEqual([]);
  });
}
