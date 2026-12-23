// Démo publique « Green » : /demo/green ouvre le calculateur du site (calcul local). Green n'a pas de journal : l'ancien écran comptable
// était vide (« Aucune donnée »). Sites : sites-internet, Redmine n° 129.
const { test, expect } = require('@playwright/test');
const { sansDebordementHorizontal, texteMelange, texteVisible } = require('../helpers');

const SITE = process.env.SITE_GREEN || 'https://structory.ai';
const DEMOS = [
  { langue: 'fr', url: SITE + '/demo/green?lang=fr', chemin: '/green/demo/', titre: 'Combien de CO2' },
  { langue: 'en', url: SITE + '/demo/green?lang=en', chemin: '/en/green/demo/', titre: 'How much CO2' },
];

for (const d of DEMOS) {
  test.describe('Green — démo publique (' + d.langue + ')', () => {
    test('ouvre le calculateur, sans erreur console', async ({ page }) => {
      const erreurs = [];
      page.on('pageerror', e => erreurs.push(e.message));
      page.on('console', msg => { if (msg.type() === 'error') erreurs.push(msg.text()); });
      await page.goto(d.url, { waitUntil: 'load' });
      expect(new URL(page.url()).pathname).toBe(d.chemin);
      await expect(page.locator('html')).toHaveAttribute('lang', d.langue);
      await expect(page.locator('body')).toContainText(d.titre);
      expect(erreurs, 'aucune erreur console attendue').toEqual([]);
    });

    test('le résultat change quand on modifie le volume', async ({ page }) => {
      await page.goto(d.url, { waitUntil: 'load' });
      const avant = await texteVisible(page);
      await page.locator('#go').evaluate(el => {
        el.value = el.type === 'range' ? el.max : '500';
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      expect(await texteVisible(page)).not.toBe(avant);
    });

    test('aucun débordement horizontal à 390 px', async ({ page }) => {
      await page.goto(d.url, { waitUntil: 'load' });
      const debordants = await sansDebordementHorizontal(page);
      expect(debordants, `éléments débordants : ${debordants.join(', ')}`).toEqual([]);
    });

    test('langue non mélangée', async ({ page }) => {
      await page.goto(d.url, { waitUntil: 'load' });
      expect(texteMelange(await texteVisible(page), d.langue), 'texte dans une autre langue').toBe(false);
    });
  });
}
