#!/usr/bin/env node
// Résume rapport.json (Playwright) en trois fichiers lisibles par le watchdog, sans secret ni contenu de page :
//   etat              « vert » | « instable » | « rouge »
//   premiere-erreur.txt  une ligne : zone, projet, titre du test, début de l'erreur (200 caractères, adresses et jetons masqués)
//   resume.json       compteurs
// « instable » = un test n'a réussi qu'à son second essai (retries). Il n'est JAMAIS compté comme vert.
const fs = require('fs');
const path = require('path');

function parcourir(suite, fichier, sortie) {
  const f = suite.file || fichier;
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      sortie.push({ fichier: spec.file || f || '', titre: spec.title, projet: t.projectName, statut: t.status, resultats: t.results || [] });
    }
  }
  for (const s of suite.suites || []) parcourir(s, f, sortie);
}

function masquer(texte) {
  return String(texte || '')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/https?:\/\/\S+/g, '[adresse]')
    .replace(/[A-Za-z0-9_\-]{32,}/g, '[masqué]')
    .replace(/\s+/g, ' ')
    .trim();
}

function resumer(rapport) {
  const tests = [];
  for (const s of rapport.suites || []) parcourir(s, s.file, tests);
  const comptes = { total: tests.length, reussis: 0, ecoues: 0, instables: 0, ignores: 0 };
  let premiere = null;
  for (const t of tests) {
    if (t.statut === 'expected') comptes.reussis++;
    else if (t.statut === 'flaky') { comptes.instables++; premiere = premiere || { t, kind: 'instable' }; }
    else if (t.statut === 'skipped') comptes.ignores++;
    else { comptes.ecoues++; if (!premiere || premiere.kind === 'instable') premiere = { t, kind: 'rouge' }; }
  }
  const etat = comptes.total === 0 || comptes.reussis === 0 ? 'rouge' : comptes.ecoues > 0 ? 'rouge' : comptes.instables > 0 ? 'instable' : 'vert';
  let ligne = comptes.total === 0 ? 'aucun test joué (le rapport est vide)' : comptes.reussis === 0 ? `aucun test réussi : ${comptes.ignores} ignorés sur ${comptes.total} (rien n'a été joué)` : '';
  if (premiere) {
    const r = premiere.t.resultats.find((x) => x.error) || premiere.t.resultats[premiere.t.resultats.length - 1] || {};
    const msg = masquer((r.error && r.error.message) || 'sans message').slice(0, 200);
    ligne = `${premiere.kind === 'instable' ? 'instable (réussi au 2e essai)' : 'échec'} : ${path.basename(premiere.t.fichier)} [${premiere.t.projet}] « ${masquer(premiere.t.titre).slice(0, 90)} » : ${msg}`;
  }
  return { etat, ligne, comptes };
}

function ecrire(rapportJson, dossier) {
  const r = resumer(JSON.parse(fs.readFileSync(rapportJson, 'utf8')));
  fs.mkdirSync(dossier, { recursive: true });
  fs.writeFileSync(path.join(dossier, 'etat'), r.etat + '\n');
  fs.writeFileSync(path.join(dossier, 'premiere-erreur.txt'), (r.ligne || 'aucune erreur') + '\n');
  fs.writeFileSync(path.join(dossier, 'resume.json'), JSON.stringify({ ...r.comptes, etat: r.etat, date: new Date().toISOString() }) + '\n');
  return r;
}

module.exports = { resumer, ecrire, masquer };

if (require.main === module) {
  const [, , rapport, dossier] = process.argv;
  if (!rapport || !dossier) { console.error('usage : resumer-rapport.js <rapport.json> <dossier>'); process.exit(2); }
  const r = ecrire(rapport, dossier);
  console.log(r.etat + ' — ' + r.ligne);
}
