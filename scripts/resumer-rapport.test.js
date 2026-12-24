const test = require('node:test');
const assert = require('node:assert');
const { resumer, masquer } = require('./resumer-rapport');

const t = (titre, statut, erreur) => ({ title: titre, file: 'x.spec.js', tests: [{ projectName: 'mobile-390px', status: statut, results: erreur ? [{ error: { message: erreur } }] : [{}] }] });
const rap = (...specs) => ({ suites: [{ file: 'x.spec.js', specs }] });

test('tout vert', () => assert.strictEqual(resumer(rap(t('a', 'expected'), t('b', 'expected'))).etat, 'vert'));
test('un test réussi seulement au second essai est instable, jamais vert', () => {
  const r = resumer(rap(t('a', 'expected'), t('b', 'flaky', 'Timeout')));
  assert.strictEqual(r.etat, 'instable'); assert.match(r.ligne, /instable/); assert.strictEqual(r.comptes.instables, 1);
});
test('un échec rend rouge et nomme le premier', () => {
  const r = resumer(rap(t('ok', 'expected'), t('casse', 'unexpected', 'Expected 3 received 2')));
  assert.strictEqual(r.etat, 'rouge'); assert.match(r.ligne, /casse/); assert.match(r.ligne, /Expected 3/);
});
test('rapport vide = rouge (le test ne s est pas joué)', () => assert.strictEqual(resumer({ suites: [] }).etat, 'rouge'));
test('les adresses et les longues chaînes sont masquées', () => {
  const m = masquer('GET https://x.example/a?k=abc failed token ' + 'A'.repeat(40));
  assert.ok(!m.includes('https://')); assert.ok(!m.includes('AAAA'));
});
test('tout ignoré n est pas vert : rien n a été joué', () => {
  const r = resumer(rap(t('a', 'skipped'), t('b', 'skipped')));
  assert.strictEqual(r.etat, 'rouge'); assert.match(r.ligne, /aucun test réussi/);
});
