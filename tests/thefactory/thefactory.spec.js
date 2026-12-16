// Module THE FACTORY (correction larose75 08/11/2026 : 9 modules au total, pas une déclinaison).
// Page vitrine precogn.org/thefactory/ (paiement réel Stripe, jamais testée automatiquement : on
// vérifie seulement sa présence) et démo publique structory.ai/thefactory/demo/, parcours fictif
// explicitement marqué "SAMPLE"/"No payment, nothing sent or stored" -- aucune donnée réelle,
// aucun paiement déclenché par ces tests. THE FACTORY est aussi accessible via le moteur commun
// partagé avec Le coureur et L'emprunt (coordination A15, qui couvre les tests profonds en CI de
// son côté sur ce moteur) -- boutons explicitement labellisés "(démo)"/"(simulé)" là aussi,
// vérifié en direct avant de les cliquer.
const { test, expect } = require('@playwright/test');
const { sansDebordementHorizontal, texteMelange } = require('../helpers');

test.describe('THE FACTORY — page vitrine', () => {
  test('precogn.org/thefactory/ charge et propose un lien de paiement', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') erreurs.push(msg.text()); });
    const reponse = await page.goto('https://precogn.org/thefactory/', { waitUntil: 'load' });
    expect(reponse.status(), 'code HTTP').toBeLessThan(400);
    // Le lien est injecté par page.js (config.js lienInscription) : on attend le rendu, jamais le HTML brut.
    const lienPaiement = page.getByRole('link', { name: /Enroll/i }).first();
    await expect(lienPaiement).toBeVisible();
    await expect(lienPaiement).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//);
    // Seule exception : la balise d'analyse que Cloudflare injecte lui-même (static.cloudflareinsights.com) est bloquée par la
    // politique de sécurité (CSP) de la page. Défaut de configuration du site, pas du code de la page : signalé (Redmine n° 542), noté ici, pas masqué.
    const cfInsights = erreurs.filter(e => /static\.cloudflareinsights\.com/.test(e) && /Content Security Policy/.test(e));
    if (cfInsights.length) test.info().annotations.push({ type: 'defaut-connu', description: 'CSP bloque la balise Cloudflare Web Analytics injectée (Redmine n° 542)' });
    expect(erreurs.filter(e => !cfInsights.includes(e)), 'aucune autre erreur console attendue').toEqual([]);
  });

  test('structory.ai/thefactory (sans /demo/) : pas de page fantôme (404, ou renvoi vers la page de vente officielle)', async ({ page }) => {
    const reponse = await page.goto('https://structory.ai/thefactory', { waitUntil: 'load' });
    const url = reponse.url();
    // Depuis le 29/11 la production renvoie (301) vers la page de vente : c'est voulu. Une page « fantôme » serait une page 200 restée sur structory.ai.
    if (reponse.status() === 404) return;
    expect(url, 'le renvoi doit mener à la page de vente officielle').toMatch(/^https:\/\/precogn\.org\/thefactory\/?$/);
    expect(reponse.status()).toBe(200);
  });

  test('aucun débordement horizontal à 390 px', async ({ page }) => {
    await page.goto('https://precogn.org/thefactory/');
    const debordants = await sansDebordementHorizontal(page);
    expect(debordants, `éléments débordants : ${debordants.join(', ')}`).toEqual([]);
  });
});

test.describe('THE FACTORY — démo publique (parcours fictif, sans paiement)', () => {
  const URL_DEMO = 'https://structory.ai/thefactory/demo/';

  test('charge sans erreur console', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', e => erreurs.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') erreurs.push(msg.text()); });
    const reponse = await page.goto(URL_DEMO);
    expect(reponse.status(), 'code HTTP').toBeLessThan(400);
    expect(erreurs, 'aucune erreur console attendue').toEqual([]);
  });

  test('aucun débordement horizontal à 390 px', async ({ page }) => {
    await page.goto(URL_DEMO);
    const debordants = await sansDebordementHorizontal(page);
    expect(debordants, `éléments débordants : ${debordants.join(', ')}`).toEqual([]);
  });

  test('texte EN non mélangé avec du français (langue de départ EN, comme sign/<jeton>)', async ({ page }) => {
    await page.goto(URL_DEMO);
    const texte = await page.locator('body').innerText();
    expect(texteMelange(texte, 'en'), 'texte français inattendu dans la démo EN').toBe(false);
  });

  test('FR : aucun débordement et langue correcte via /fr/thefactory/demo/', async ({ page }) => {
    await page.goto('https://structory.ai/fr/thefactory/demo/');
    const debordants = await sansDebordementHorizontal(page);
    expect(debordants, `éléments débordants : ${debordants.join(', ')}`).toEqual([]);
    const texte = await page.locator('body').innerText();
    expect(texteMelange(texte, 'fr'), 'texte anglais inattendu dans la démo FR').toBe(false);
  });

  test('action clé : parcours Sign up → Agreement (case puis Sign) → Activation, jamais de paiement réel', async ({ page }) => {
    await page.goto(URL_DEMO);
    await page.getByRole('button', { name: 'Sign up (demo)' }).click();
    await page.getByText('Student partnership agreement').first().waitFor({ timeout: 10000 });
    await expect(page.getByText('SAMPLE', { exact: false }).first()).toBeVisible();

    const bouton = page.getByRole('button', { name: 'Sign the sample agreement' });
    await expect(bouton).toBeDisabled();
    await page.getByRole('checkbox', { name: /I have read this sample agreement/i }).check();
    await expect(bouton).toBeEnabled();
    await bouton.click();

    await expect(page.getByText('Activate your month', { exact: false })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /activate my month/i })).toBeVisible();
    // Jamais cliqué plus loin ici : au-delà, la démo peut appeler des mécanismes non déterministes
    // (Cockpit) -- "Sign up/Agreement/Activation" suffit à prouver le parcours fonctionnel.
  });
});

test.describe('THE FACTORY — via le moteur commun (entrée alternative)', () => {
  const URL = 'https://precogn.org/briqueterie/?monde=factory&lang=fr';

  test('inscrire → signer → activer progressent dans l\'ordre (boutons explicitement "démo"/"simulé")', async ({ page }) => {
    await page.goto(URL);
    const inscrire = page.locator('#actions button[data-action="inscrire"]');
    const signer = page.locator('#actions button[data-action="signer"]');
    const activer = page.locator('#actions button[data-action="activer"]');
    await expect(inscrire).toBeEnabled();
    await expect(signer).toBeDisabled();
    await inscrire.click();
    await expect(signer).toBeEnabled({ timeout: 10000 });
    await expect(activer).toBeDisabled();
    await signer.click();
    await expect(activer).toBeEnabled({ timeout: 10000 });
  });
});
