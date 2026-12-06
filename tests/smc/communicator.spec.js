// Communicator de la démo SMC (https://structory.ai/demo/smc?to=communicator) : test dans un vrai navigateur.
// Cas réel du 05-06/12/2026 : « patrimoine total » renvoyait le texte d'aide au lieu du total. Le Communicator est
// dans deux cadres emboîtés (Apps Script), d'où la double sélection de cadre.
const { test, expect } = require('@playwright/test');

const URL_COMM = 'https://structory.ai/demo/smc?to=communicator';

async function ouvrir(page) {
  await page.goto(URL_COMM, { waitUntil: 'domcontentloaded' });
  const appli = page.frameLocator('iframe').first().frameLocator('iframe').first();
  const champ = appli.locator('input[type=text], input:not([type]), textarea').first();
  await expect(champ).toBeVisible({ timeout: 45000 });
  return { appli, champ };
}

test.describe('SMC — Communicator de la démo', () => {
  test('« patrimoine total » donne un montant, pas le texte d\'aide', async ({ page }) => {
    test.setTimeout(120000);
    const { appli, champ } = await ouvrir(page);
    await champ.fill('patrimoine total');
    await champ.press('Enter');
    const reponse = appli.locator('body');
    await expect(reponse).toContainText(/Patrimoine total\s*:/i, { timeout: 60000 });
    await expect(reponse).toContainText(/[\d\s .,]+\s*(€|\$)/);
  });

  test('une vraie question d\'aide reçoit l\'aide', async ({ page }) => {
    test.setTimeout(120000);
    const { appli, champ } = await ouvrir(page);
    await champ.fill('comment voir mon patrimoine ?');
    await champ.press('Enter');
    await expect(appli.locator('body')).toContainText(/patrimoine total/i, { timeout: 60000 });
  });
});
