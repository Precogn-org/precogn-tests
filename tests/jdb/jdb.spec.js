// Démo publique "Journal de banque" (orgId=jdbdemo, confirmé via /api/demo/orgs). Contenu rendu
// dans un iframe Apps Script imbriqué (cross-origin, googleusercontent.com) -- voir cadreContenu()/
// texteVisible() dans helpers.js, qui descendent jusqu'au vrai contenu au lieu du body (vide) de
// la page hôte. `page.goto` attend toujours `networkidle` : cadreContenu() suppose les iframes
// déjà attachés.
const { test, expect } = require('@playwright/test');
const { sansDebordementHorizontal, texteMelange, texteVisible, cadreContenu } = require('../helpers');

const URL_DEMO = 'https://structory.ai/demo/jdb?lang=fr';

test.describe('JdB — démo connectée (sans compte, lecture seule)', () => {
  test('charge et affiche le journal sans erreur console', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') erreurs.push(msg.text()); });
    await page.goto(URL_DEMO, { waitUntil: 'networkidle' });
    const cadre = await cadreContenu(page);
    await cadre.getByText('JOURNAL DE BANQUE', { exact: false }).first().waitFor({ timeout: 15000 });
    expect(erreurs, 'aucune erreur console attendue').toEqual([]);
  });

  test('aucun débordement horizontal à 390 px', async ({ page }, testInfo) => {
    // ATTENDU EN ÉCHEC en mobile 390 px : /demo/* redirige (302) vers script.google.com ; la barre d'avertissement de l'enveloppe Google Apps Script impose ≈ 399 px (≈ 9 px de trop), non corrigeable côté pages, tant que NODE_RELAY_URL n'est pas actif (sortie d'Apps Script : #476). Dès que le relais sert la démo, ce test passe : test.fail le signale alors comme un échec NORMAL (« attendu en échec mais passé »), donc aucune tolérance silencieuse.
    if (testInfo.project.name === 'mobile-390px') test.fail(true, 'enveloppe Google Apps Script (≈ 399 px) tant que NODE_RELAY_URL n\'est pas actif — #476');
    // Constaté UNE FOIS en local (~9px, bannière Google "application non vérifiée" -- voir issue
    // #6) mais NON reproduit sur le runner CI (banière absente selon IP/compte Google) : pas assez
    // stable pour un test.fail() déterministe. Laissé en test normal ; si ça redevient rouge en CI,
    // c'est un signal réel à traiter, pas un faux positif à ignorer.
    await page.goto(URL_DEMO, { waitUntil: 'networkidle' });
    const cadre = await cadreContenu(page);
    await cadre.getByText('JOURNAL DE BANQUE', { exact: false }).first().waitFor({ timeout: 15000 });
    const debordants = await sansDebordementHorizontal(page);
    expect(debordants, `éléments débordants : ${debordants.join(', ')}`).toEqual([]);
  });

  test('texte FR non mélangé avec de l\'anglais', async ({ page }) => {
    await page.goto(URL_DEMO, { waitUntil: 'networkidle' });
    const cadre = await cadreContenu(page);
    await cadre.getByText('JOURNAL DE BANQUE', { exact: false }).first().waitFor({ timeout: 15000 });
    const texte = await texteVisible(page);
    expect(texteMelange(texte, 'fr'), 'texte anglais inattendu dans la démo FR').toBe(false);
  });

  test('action clé : rafraîchir le journal', async ({ page }) => {
    await page.goto(URL_DEMO, { waitUntil: 'networkidle' });
    const cadre = await cadreContenu(page);
    const bouton = cadre.getByText('rafraîchir', { exact: false });
    await bouton.waitFor({ timeout: 15000 });
    await bouton.click();
    await expect(bouton).toBeVisible();
  });
});
