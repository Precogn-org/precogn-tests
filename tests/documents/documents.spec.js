// « Document » de chaque module, en DÉMO ANONYME (compte démo seulement, aucune organisation cliente, aucune écriture).
// Source des emplacements : les sessions de chaque module (A05 Compta, A06 Comptacopro, A04 JdB, A07 SMC, A27 Green), 08/12/2026.
// Ce que ce fichier NE prouve PAS (« non testé », jamais inventé) : la connexion réelle avec le compte Structory demo (pas de mot de passe :
// lien reçu par e-mail ; structorydemo n'est membre d'aucune des 4 démos ; décisions de sécurité de larose75), les Addons (Google Sheets),
// les Appli Compta/Comptacopro (page « magasin » Play), Game Comptacopro (404, sites-internet #575), Game Compta (pas de route indicateurs).
const { test, expect } = require('@playwright/test');
const { cadreContenu } = require('../helpers');

const DEMO = (m) => `https://structory.ai/demo/${m}?lang=fr`;

async function ouvrirDemo(page, m) {
  await page.goto(DEMO(m), { waitUntil: 'load' });
  const cadre = await cadreContenu(page);
  await expect(cadre.locator('body')).toContainText(/\S{3}/, { timeout: 20000 });
  return cadre;
}

test.describe('Documents — démo anonyme', () => {
  test('Compta Main : la section « Documents » du Navigator est présente (ouverture d\'un Document : non vérifiée par A05)', async ({ page }) => {
    const cadre = await ouvrirDemo(page, 'compta');
    await expect(cadre.getByText(/Documents/).first()).toBeVisible({ timeout: 20000 });
  });

  test('Comptacopro Main : le journal (#journal) et les lignes « Appel de fonds » / « Rapprochement bancaire » sont présents', async ({ page }) => {
    const cadre = await ouvrirDemo(page, 'comptacopro');
    await expect(cadre.locator('#journal').first()).toBeAttached({ timeout: 20000 });
    await expect(cadre.locator('#flow-row-appelfonds')).toBeAttached();
    await expect(cadre.locator('#flow-row-rapprochement')).toBeAttached();   // présence seulement : « Aucun compte bancaire » en préparation, pas assertée comme réussie
  });

  test('JdB Main : le « JOURNAL DE BANQUE (validé) » (#journal) est affiché', async ({ page }) => {
    const cadre = await ouvrirDemo(page, 'jdb');
    await expect(cadre.locator('#journal').first()).toBeAttached({ timeout: 20000 });
    await expect(cadre.getByText(/JOURNAL DE BANQUE/).filter({ visible: true }).first()).toBeVisible();   // majuscules + visible : pas le titre d'accueil caché de navigator 197
  });

  test('JdB Appli : /jdb-app/a-traiter.html montre le bloc « Journal validé » (#journal ou #journal-vide)', async ({ page }) => {
    await page.goto('https://structory.ai/jdb-app/a-traiter?orgId=jdbdemo&lang=fr', { waitUntil: 'load' });   // la page exige ?orgId= (sinon « Choisir une organisation »)
    await expect(page.locator('#journal, #journal-vide').first()).toBeVisible({ timeout: 20000 });
  });

  test('SMC Appli : onglet « Rapports » → « Ouvrir le rapport imprimable » ouvre le « Rapport patrimonial » dans un nouvel onglet', async ({ page }) => {
    await page.goto('https://structory.ai/demo/smc?lang=fr', { waitUntil: 'load' });
    await page.getByRole('tab', { name: /Rapports/ }).click({ timeout: 20000 });
    const [popup] = await Promise.all([
      page.waitForEvent('popup', { timeout: 20000 }),
      page.getByRole('button', { name: /Ouvrir le rapport imprimable/ }).click(),
    ]);
    await expect.poll(() => popup.title(), { timeout: 20000 }).toMatch(/Rapport patrimonial/);
    await expect(popup.getByText(/Imprimer \/ Enregistrer en PDF/)).toBeVisible();
  });
});

test.describe('Rond d\'identité #op-trigger — présence en démo anonyme', () => {
  for (const m of ['compta', 'comptacopro']) {   // jdb : #op-trigger ABSENT du Navigator en vue JdB démo (mesuré 08/12) : constat produit, pas asserté ici
    test(`${m} : #op-trigger présent dans le Navigator (état connecté : voir tests de connexion réelle, non exécutés)`, async ({ page }) => {
      const cadre = await ouvrirDemo(page, m);
      await expect(cadre.locator('#op-trigger')).toBeAttached({ timeout: 20000 });
    });
  }
});

// Connexion réelle avec le compte Structory demo puis ouverture d'un Document : NON EXÉCUTÉE tant que le moyen manque.
// Manques (décisions de larose75, jamais contournés ici) : (1) structorydemo n'est membre d'aucune des 4 démos ; (2) la connexion est un lien reçu par
// e-mail (pas de mot de passe) : lire une boîte ou émettre une session de test est une décision de sécurité. Aucune valeur n'est lue, affichée ni écrite.
test.describe('Connexion réelle (compte Structory demo) — non exécutée', () => {
  for (const m of ['compta', 'comptacopro', 'jdb', 'smc']) {
    test(`${m} : connexion réelle puis ouverture d'un Document`, async () => {
      test.skip(true, 'non testé : structorydemo non membre des démos et aucun moyen sûr de lire le lien de connexion (décision larose75)');
    });
  }
});
