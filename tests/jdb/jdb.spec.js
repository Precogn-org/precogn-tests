// Démo publique "Journal de banque" (orgId=jdbdemo, confirmé via /api/demo/orgs). Contenu rendu
// dans un iframe Apps Script imbriqué (cross-origin, googleusercontent.com) -- voir cadreContenu()/
// texteVisible() dans helpers.js, qui descendent jusqu'au vrai contenu au lieu du body (vide) de
// la page hôte. `page.goto` attend toujours `networkidle` : cadreContenu() suppose les iframes
// déjà attachés.
const { test, expect } = require('@playwright/test');
const { sansDebordementHorizontal, texteMelange, texteVisible, cadreContenu } = require('../helpers');
// Message connu de GOOGLE (pas du code testé) : le cadre Apps Script déclenche parfois un avertissement CSP « report-only » (frame-ancestors) sur script.googleusercontent.com, de façon intermittente ; il est journalisé sans aucune action (constaté sur Compta mobile le 01/12). Seul ce message précis est écarté, toute autre erreur console reste bloquante.
const BRUIT_GOOGLE = /Framing '[^']*script\.googleusercontent\.com\/' violates the following report-only Content Security Policy directive/;

const URL_DEMO = 'https://structory.ai/demo/jdb?lang=fr';

test.describe('JdB — démo connectée (sans compte, lecture seule)', () => {
  test('charge et affiche le journal sans erreur console', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error' && !BRUIT_GOOGLE.test(msg.text())) erreurs.push(msg.text()); });
    await page.goto(URL_DEMO, { waitUntil: 'networkidle' });
    const cadre = await cadreContenu(page);
    await cadre.getByText('JOURNAL DE BANQUE', { exact: false }).first().waitFor({ timeout: 15000 });
    expect(erreurs, 'aucune erreur console attendue').toEqual([]);
  });

  test('aucun débordement horizontal à 390 px', async ({ page }) => {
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
