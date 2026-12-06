// Lot A, spec 1 : parcours « Mon espace » → page du cours (THE FACTORY). API SIMULÉE (voir simulation.js) : aucun compte, aucune clé, rien n'est
// envoyé au vrai serveur. Les corrections de #481 (Mon espace : cours en premier, fenêtre compacte) et #480 (page du cours = Communicator
// natif), fusionnées le 28/11, sont des tests de NON-RÉGRESSION qui passent en production. Les défauts encore réels sont marqués « attendus en
// échec » avec la raison (refus 403 sans lien d'action, relais de professeur_reel_reserve, écran du second facteur) ; ils sont réactivés dans la
// PR qui les corrige.
const { test, expect } = require('@playwright/test');
const { BASE, installer, etatPropre, attenduEnEchec, D } = require('./simulation');
const { sansDebordementHorizontal } = require('../helpers');

const ESPACE = BASE + '/thefactory/mon-espace/';
const COURS = BASE + '/thefactory/mon-espace/cours/';
const LARGEURS = [{ l: 1672, h: 940 }, { l: 1366, h: 768 }, { l: 1338, h: 752 }];   // 1338 = 1672 / 1,25 : zoom 125 % du navigateur
const desktop = (testInfo) => testInfo.project.name === 'desktop-chromium';

test.describe('Mon espace — fenêtre du cockpit', () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(!desktop(testInfo), 'cockpit : mise en page bureau (le mobile a son propre test)'); });

  for (const { l, h } of LARGEURS) {
    test(`connecté, ${l} px : « Mon cours » par défaut, aucun défilement interne, aucun chevauchement avec les 3 boutons`, async ({ page }) => {
      await page.setViewportSize({ width: l, height: h });
      const sim = await installer(page, { me: 'ok' });
      await etatPropre(page);
      await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('#v-espace')).toBeVisible();
      await expect(page.locator('#a-cours'), 'bouton « Aller en cours » visible').toBeVisible();
      await expect(page.locator('#a-cours')).toHaveAttribute('href', /\/thefactory\/mon-espace\/cours\/$/);
      const m = await page.evaluate(() => {
        const mesure = (sel) => { const e = document.querySelector(sel); return e && getComputedStyle(e).display !== 'none' ? e.scrollHeight - e.clientHeight : null; };
        const vitre = document.querySelector('.vitre'); const ecrans = [...document.querySelectorAll('.ecrans .ecran')].map((e) => e.getBoundingClientRect().top);
        return { vitre: mesure('.vitre'), panneau: mesure('.panneau'), ecart: vitre && ecrans.length ? Math.min(...ecrans) - vitre.getBoundingClientRect().bottom : null };
      });
      expect(m.vitre, 'la fenêtre centrale ne défile pas en interne').toBeLessThanOrEqual(2);
      expect(m.panneau, 'le menu de droite n\'est coupé à aucun endroit').toBeLessThanOrEqual(2);
      expect(m.ecart, 'la fenêtre finit au moins 8 px au-dessus des boutons Anthropic / OpenAI Academy / Google').toBeGreaterThanOrEqual(8);
      expect(sim.horsSimulation, 'aucun appel hors simulation').toEqual([]);
    });
  }

  test('déconnecté (401) : formulaire et démo visibles, sans défilement ni chevauchement', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const sim = await installer(page, { me: 401 });
    await etatPropre(page);
    await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#f-connexion')).toBeVisible();
    await expect(page.locator('#a-demo')).toBeVisible();
    const m = await page.evaluate(() => { const v = document.querySelector('.vitre'); const e = [...document.querySelectorAll('.ecrans .ecran')].map((x) => x.getBoundingClientRect().top); return { defile: v.scrollHeight - v.clientHeight, ecart: Math.min(...e) - v.getBoundingClientRect().bottom }; });
    expect(m.defile, 'aucun défilement interne').toBeLessThanOrEqual(2);
    expect(m.ecart, 'au moins 8 px au-dessus des 3 boutons').toBeGreaterThanOrEqual(8);
    expect(sim.horsSimulation).toEqual([]);
  });
});

test.describe('Mon espace — mobile 390 px', () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== 'mobile-390px', 'mobile seulement'); });
  test('connecté : aucun débordement horizontal', async ({ page }) => {
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#v-espace')).toBeVisible();
    expect(await sansDebordementHorizontal(page), 'éléments débordants').toEqual([]);
    expect(sim.horsSimulation).toEqual([]);
  });
});

test.describe('Page du cours', () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(!desktop(testInfo), 'page du cours : bureau'); });

  test('Entrée envoie (une requête course-turn), pas de bouton « Envoyer » visible', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(COURS, { waitUntil: 'domcontentloaded' });
    const champ = page.locator('#champ');
    await expect(champ).toBeVisible();
    await champ.fill('Bonjour');
    await champ.press('Enter');
    await expect.poll(() => sim.appels.filter((a) => a.route === 'course-turn' && a.corps.message === 'Bonjour').length, { timeout: 4000 }).toBe(1);
    await expect(page.getByRole('button', { name: /^Envoyer$/ }), 'aucun bouton « Envoyer » visible sur bureau').toHaveCount(0);
    expect(sim.horsSimulation).toEqual([]);
  });

  test('la barre de progression est visible et dit « Leçon x · n sur N chapitres »', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(COURS, { waitUntil: 'domcontentloaded' });
    const barre = page.locator('#fine');
    await expect(barre).toBeVisible();
    expect((await barre.boundingBox()).height, 'barre assez haute pour être vue').toBeGreaterThanOrEqual(8);
    await expect(page.locator('#lb')).toHaveText(/^(Leçon|Lesson) 1 · 0 (sur|of) 2 (chapitres|chapters)$/);
    expect(sim.horsSimulation).toEqual([]);
  });

  test('un point devient « vert » seulement quand le serveur répond « compris », jamais sur un clic', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    let essais = 0;
    const sim = await installer(page, { me: 'ok', point: () => ({ statut: 200, corps: { success: true, signal: ++essais > 1 ? 'compris' : 'a_revoir', source: 'verifie', reformulation: 'Réponse fictive.' } }) });
    await etatPropre(page);
    await page.goto(COURS, { waitUntil: 'domcontentloaded' });
    await page.locator('#chat .chip.go').first().click();          // « Commencer » : le professeur présente le chapitre
    await page.locator('#vc').click();                              // vérifier ma compréhension : le point apparaît dans le fil
    await page.locator('#chat .chip:not(.go)').first().click();    // 1er essai : « à revoir »
    await expect(page.locator('#seg i.f'), 'rien n\'est vert après un clic seul').toHaveCount(0);
    expect(essais).toBe(1);
    await page.locator('#chat .chip:not(.go):not(:disabled)').first().click();   // 2e essai : « compris » renvoyé par le serveur
    await expect.poll(() => essais).toBe(2);
    await page.locator('#champ').fill('réponse ouverte'); await page.locator('#champ').press('Enter');   // point ouvert
    await page.locator('#champ').fill('réponse ouverte bis'); await page.locator('#champ').press('Enter');
    await expect(page.locator('#seg i.f'), 'le chapitre est vert quand tous ses points sont validés par le serveur').toHaveCount(1);
    expect(sim.horsSimulation).toEqual([]);
  });

  for (const [code, statut] of Object.entries(D.REFUS)) {
    test(`refus « ${code} » (${statut}) : le texte dit quoi faire, avec une action visible, jamais le code brut`, async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 768 });
      const sim = await installer(page, { me: 'ok', turn: () => ({ statut, corps: { success: false, errorCode: code } }) });
      await etatPropre(page);
      await page.goto(COURS, { waitUntil: 'domcontentloaded' });
      await page.locator('#champ').fill('Bonjour'); await page.locator('#champ').press('Enter');
      const zone = page.locator('body');
      await expect.poll(async () => (await zone.innerText()).length, { timeout: 4000 }).toBeGreaterThan(50);
      const texte = await zone.innerText();
      expect(texte, 'jamais le code brut').not.toContain(code);
      if (code === 'unavailable') return;                          // « réessayez » : pas d'action ailleurs
      if (code === 'second_factor_needed') {   // 01/12 (sites-internet #514/#517) : le code de l'application d'authentification se saisit SUR PLACE (plus de renvoi vers Mon espace)
        await expect(page.getByRole('textbox', { name: /code/i }).first(), 'le champ du code à 6 chiffres est proposé sur place').toBeVisible();
        await expect(page.getByRole('button', { name: /valider|verify|confirm/i }).first(), 'un bouton pour valider le code').toBeVisible();
        expect(sim.horsSimulation).toEqual([]);
        return;
      }
      const action = page.locator('#etat a[href*="mon-espace"], #ecran-etat a[href*="mon-espace"]');
      await expect(action.first(), 'une action visible renvoie vers Mon espace').toBeVisible();
      expect(sim.horsSimulation).toEqual([]);
    });
  }

  test('professeur réel réservé (live_reserved, 403 relayé) : « pas encore ouvert à tous » et un lien vers la démo', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const { code, statut } = D.REFUS_PROFESSEUR_RESERVE;
    const sim = await installer(page, { me: 'ok', turn: () => ({ statut, corps: { success: false, errorCode: code } }) });
    await etatPropre(page);
    await page.goto(COURS, { waitUntil: 'domcontentloaded' });
    await page.locator('#champ').fill('Bonjour'); await page.locator('#champ').press('Enter');
    await expect(page.locator('body')).toContainText(/pas (encore )?ouvert à tous|not (yet )?open to everyone/i, { timeout: 4000 });
    await expect(page.locator('#etat a[href*="mon-espace"], #ecran-etat a[href*="mon-espace"]').first(), 'lien utile : « Voir mon espace » (01/12 : la démo n\'est plus proposée par défaut)').toBeVisible();
    expect(sim.horsSimulation).toEqual([]);
  });
});

test.describe('Parcours de connexion', () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(!desktop(testInfo), 'parcours : bureau'); });

  test('?retour=cours : connecté, on est renvoyé sur la page du cours', async ({ page }) => {
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(ESPACE + '?retour=cours', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(/\/thefactory\/mon-espace\/cours\/$/, { timeout: 6000 });
    expect(sim.horsSimulation).toEqual([]);
  });

  test('?retour=cours : déconnecté, le formulaire s\'affiche ; après le lien reçu par e-mail (jeton factice), retour sur le cours', async ({ page }) => {
    let connecte = false;
    const sim = await installer(page, { me: 401 });
    await etatPropre(page);
    await page.goto(ESPACE + '?retour=cours', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#f-connexion')).toBeVisible();
    await page.unroute('**/*');
    const sim2 = await installer(page, { me: 'ok' });                       // la session existe maintenant (échange du jeton simulé)
    await page.goto(ESPACE + '?token=JETON_FACTICE_0123456789', { waitUntil: 'domcontentloaded' });
    await page.waitForURL(/\/thefactory\/mon-espace\/cours\/$/, { timeout: 6000 });
    expect(sim.horsSimulation.concat(sim2.horsSimulation)).toEqual([]);
    expect(connecte).toBe(false);
  });

  test('session « premier facteur » : un écran de seconde vérification est proposé (écran MANQUANT : à construire avant d\'activer FACTORY_2FA)', async ({ page }) => {
    test.fail(true, 'écran du second facteur inexistant aujourd\'hui (V08) : à construire avant d\'activer le second facteur ; décrit ici sans inventer l\'écran');
    const sim = await installer(page, { me: 'premier-facteur' });
    await etatPropre(page);
    await page.goto(ESPACE + '?retour=cours', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/double vérification|vérification en deux|second factor|two-step/i, { timeout: 4000 });
    await expect(page.locator('input[autocomplete="one-time-code"], input[name="code"]').first()).toBeVisible();
    expect(sim.horsSimulation).toEqual([]);
  });

  test('@info deux jauges (leçons faites / total ET acquis validés par les quiz) : activé quand l\'écran existe', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(COURS, { waitUntil: 'domcontentloaded' });
    const presente = await page.locator('[data-jauge="acquis"], #jauge-acquis').count();
    testInfo.annotations.push({ type: 'info', description: presente ? 'deuxième jauge (acquis validés) présente' : 'deuxième jauge absente : écran non construit, rien à vérifier (progression : analyzor #291)' });
    if (presente) await expect(page.locator('[data-jauge="acquis"], #jauge-acquis').first()).toBeVisible();
  });
});
