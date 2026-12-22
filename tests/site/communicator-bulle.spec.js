// Bulle du Communicator public : parcours RÉEL (ticket Redmine n° 324, consigne larose75 du 06/12 : « le Communicator doit marcher
// en permanence par LlmPrecogn »). Ouvre l'accueil, clique la bulle, envoie « Bonjour » / « Hello » et exige une VRAIE réponse
// (un paragraphe sans classe « n » ni « v » : ni attente, ni « l'assistant se repose », ni erreur). Aucun secret : le relais du site
// détient la clé. Lancé toutes les heures par le watchdog (test:communicator). Échec = alerte.
// @ts-check
const { test, expect } = require('@playwright/test');

const CAS = [
  { nom: 'FR', url: 'https://structory.ai/', message: 'Bonjour' },
  { nom: 'EN', url: 'https://structory.ai/en/', message: 'Hello' },
];

for (const c of CAS) {
  test(`bulle du Communicator public : vraie réponse (${c.nom})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(c.url, { waitUntil: 'domcontentloaded' });
    await page.locator('#cb-btn').click();
    await expect(page.locator('#cb-box')).toBeVisible();
    await page.locator('#cb-in').fill(c.message);
    await page.locator('#cb-in').press('Enter');   // n° 324 : plus de bouton « Envoyer » (22/12/2026), Entrée envoie
    const reponse = page.locator('#cb-log p:not(.n):not(.v)').first();
    await expect(reponse, 'aucune vraie réponse (repli, attente ou erreur)').toHaveText(/\S{2,}/, { timeout: 90_000 });
    const texte = (await reponse.innerText()).trim();
    expect(texte.length).toBeGreaterThan(5);
  });
}
