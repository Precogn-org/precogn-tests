// Verifie (sans navigateur ni reseau) que le quota des demos reelles est protege ET que la surveillance de nuit est intacte.
// Lancer :  node scripts/verifier-demos-config.js
const fs = require('fs'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process');
const racine = path.join(__dirname, '..');
const yml = fs.readFileSync(path.join(racine, '.github/workflows/demos.yml'), 'utf8');
let n = 0; const ok = (m) => { n++; console.log('  ok -', m); };

assert.ok(/DEMOS_REELLES: \$\{\{ \(github\.event_name == 'schedule' \|\| github\.event_name == 'workflow_dispatch'\) && '1' \|\| '0' \}\}/.test(yml)); ok('DEMOS_REELLES=1 seulement pour la nuit et la demande ; 0 pour PR et push');
assert.ok(/cancel-in-progress: true/.test(yml) && /'demos-reelles'/.test(yml)); ok('une seule execution reelle a la fois, une nouvelle annule l\'ancienne');
assert.ok(/cron: '17 2 \* \* \*'/.test(yml)); ok('le passage de nuit (02:17 UTC) est inchange');
// Alerte : conditions inchangees, uniquement nuit et demande.
assert.ok(/name: Alerte nocturne si échec[\s\S]*?if: failure\(\) && \(github\.event_name == 'schedule' \|\| github\.event_name == 'workflow_dispatch'\)/.test(yml)); ok('l\'alerte (issue nightly-failure) reste declenchee par un echec de la nuit ou de la demande');
assert.ok(/name: Fermer l'alerte nocturne si le run réussit[\s\S]*?if: success\(\)/.test(yml)); ok('la fermeture automatique de l\'alerte est intacte');
// Un echec reel est bien un echec du job : aucune etape ne le masque.
assert.ok(!/continue-on-error/.test(yml)); ok('aucune etape ne masque un echec (pas de continue-on-error)');
// Repartition : avec DEMOS_REELLES=1 tous les specs ; sans, aucun spec des vraies demos.
const lister = (v) => execFileSync('npx', ['--no-install', 'playwright', 'test', '--list'], { cwd: racine, env: { ...process.env, DEMOS_REELLES: v }, encoding: 'utf8' });
if (fs.existsSync(path.join(racine, 'node_modules', '.bin', 'playwright'))) {
  const fichiers = (t) => new Set(t.match(/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.spec\.js/g) || []);
  const fs0 = fichiers(lister('0')), fs1 = fichiers(lister('1'));
  for (const f of ['smc/smc.spec.js', 'jdb/jdb.spec.js', 'compta/compta.spec.js', 'green/green.spec.js', 'registre/coherence-registre.spec.js', 'site/communicator-bulle.spec.js']) assert.ok(fs1.has(f) && !fs0.has(f), f);
  ok('sans DEMOS_REELLES : aucun spec des vraies demos ; avec : tous (' + fs0.size + ' fichiers simules, ' + fs1.size + ' au total)');
} else console.log('  (playwright non installe : controle de repartition ignore)');
console.log(n + ' verifications OK');
