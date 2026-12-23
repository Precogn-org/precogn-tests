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
    test(`connecté, ${l} px : région « Mon cours » dans le cockpit (iframe, loupe, poignée, plein écran, lien d'ouverture), menu « Mon espace élève », aucun débordement`, async ({ page }) => {
      // Page validée (B13, lue sur origin/main) : le cours s'ouvre dans un PANNEAU iframe du cockpit, plus dans l'ancienne vitre. #v-espace existe mais reste caché tant que « Mon cours » est la rubrique active.
      await page.setViewportSize({ width: l, height: h });
      const sim = await installer(page, { me: 'ok' });
      await etatPropre(page);
      await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
      const panneau = page.getByRole('region', { name: /Mon cours|My course/ });
      await expect(panneau).toBeVisible();
      // Depuis la PR 636 (sites-internet), les 4 boutons de taille sont remplacés par une loupe (− / + / plein écran) et une poignée de déplacement (Redmine n° 542).
      const loupe = page.getByRole('group', { name: /Zoom de la fenêtre du cours|Course window zoom/ });
      await expect(loupe.getByRole('button'), 'loupe : Réduire, Agrandir, Plein écran').toHaveCount(3);
      await expect(page.locator('#z-val'), 'zoom de départ').toHaveText(/^100\s?%$/);
      await expect(loupe.getByRole('button', { name: /Plein écran|Full screen/ })).toHaveAttribute('aria-pressed', 'false');
      await expect(page.getByRole('button', { name: /Déplacer la fenêtre|Move the window/ }), 'poignée de déplacement').toBeVisible();
      await expect(page.locator('#a-cours'), 'lien « Ouvrir dans un onglet »').toBeVisible();
      await expect(page.locator('#a-cours')).toHaveAttribute('href', /\/thefactory\/mon-espace\/cours\/$/);
      await expect(page.locator('#f-cours'), 'iframe du cours').toHaveAttribute('title', /Mon cours|My course/);
      await expect(page.getByRole('heading', { name: /Mon espace élève|My student space/ })).toBeVisible();
      await expect(page.locator('#panneau button.entree[data-vue="cours"]'), 'rubrique « Mon cours » du menu').toBeVisible();
      await expect(page.locator('#v-espace'), 'la vue « espace » est cachée tant que « Mon cours » est active').toBeHidden();
      expect(await sansDebordementHorizontal(page), 'éléments débordants').toEqual([]);
      expect(sim.horsSimulation, 'aucun appel hors simulation').toEqual([]);
    });
  }

  test('loupe du cours : « + » agrandit (110 %), plein écran s\'active puis Échap le referme (position et mémorisation entre visites : non testées)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
    const loupe = page.getByRole('group', { name: /Zoom de la fenêtre du cours|Course window zoom/ });
    await loupe.getByRole('button', { name: /Agrandir la fenêtre|Enlarge the window/ }).click();
    await expect(page.locator('#z-val')).toHaveText(/^110\s?%$/);
    const plein = loupe.getByRole('button', { name: /Plein écran|Full screen/ });
    await plein.click();
    await expect(plein).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#cours-panneau')).toHaveClass(/\bplein\b/);
    await page.keyboard.press('Escape');
    await expect(plein).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#cours-panneau')).not.toHaveClass(/\bplein\b/);
    expect(sim.horsSimulation).toEqual([]);
  });

  test('menu « Mon espace élève » : la rubrique « Mes informations » montre la vue « espace » (cartes), « Mon cours » la ferme', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
    await page.locator('#panneau button.entree[data-vue="info"]').click();
    await expect(page.getByRole('region', { name: /Mon cours|My course/ })).toBeHidden();
    await page.locator('#panneau button.entree[data-vue="cours"]').click();
    await expect(page.getByRole('region', { name: /Mon cours|My course/ })).toBeVisible();
    expect(sim.horsSimulation).toEqual([]);
  });

  test('déconnecté (401) : formulaire et démo visibles, sans défilement, et les 3 liens partenaires CACHÉS (n° 407)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const sim = await installer(page, { me: 401 });
    await etatPropre(page);
    await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#f-connexion')).toBeVisible();
    await expect(page.locator('#a-demo')).toBeVisible();
    // n° 407 (19/12/2026) : les liens partenaires n'apparaissent qu'une fois connecté. Déconnecté, on vérifie qu'ils sont cachés
    // (jamais mesurer l'écart au-dessus d'un rectangle vide : il vaudrait environ -470 px et ferait échouer le contrôle à tort).
    await expect(page.locator('#ecrans')).toBeHidden();
    await expect(page.locator('.ecrans .ecran')).toHaveCount(3);
    for (const e of await page.locator('.ecrans .ecran').all()) await expect(e).toBeHidden();
    const defile = await page.evaluate(() => { const v = document.querySelector('.vitre'); return v.scrollHeight - v.clientHeight; });
    expect(defile, 'aucun défilement interne').toBeLessThanOrEqual(2);
    expect(sim.horsSimulation).toEqual([]);
  });

  test('connecté : au moins 8 px entre la fenêtre et les 3 boutons des liens partenaires, sans défilement (n° 407)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(ESPACE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#ecrans')).toBeVisible();
    const m = await page.evaluate(() => { const v = document.querySelector('.vitre'); const e = [...document.querySelectorAll('.ecrans .ecran')].map((x) => x.getBoundingClientRect().top); return { n: e.length, defile: v.scrollHeight - v.clientHeight, ecart: Math.min(...e) - v.getBoundingClientRect().bottom }; });
    expect(m.n, 'les 3 boutons sont affichés une fois connecté').toBe(3);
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
    await expect(page.getByRole('region', { name: /Mon cours|My course/ })).toBeVisible();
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

  test('question du chapitre : UNE à la fois, la réponse part au serveur (course-turn) et rien ne devient « vert » sur un simple clic (Redmine 405, n°10-12)', async ({ page }, testInfo) => {
    // À DÉCIDER (non testé ici, pas de complaisance) : le passage au vert d'un chapitre sur réponse « compris » du serveur avec les questions de chapitre (le test d'origine passait par course-point, qui n'est plus appelé pour ces questions) ; le jugement juste/partiel/faux du Prof relève d'analyzor.
    testInfo.annotations.push({ type: 'a-decider', description: 'passage au vert sur réponse serveur pour les questions de chapitre ; jugement du Prof (analyzor)' });
    await page.setViewportSize({ width: 1366, height: 768 });
    const chapitre = { success: true, disponible: true, titre: 'Chapitre simulé', texte: 'Texte fictif du chapitre.', parties: 1, sources: [],
      questions: [{ enonce: 'Question un fictive ?', type: 'choix', choix: ['Réponse A', 'Réponse B'] }, { enonce: 'Question deux fictive ?', type: 'choix', choix: ['Réponse C', 'Réponse D'] }] };
    const sim = await installer(page, { me: 'ok', chapitre });
    await etatPropre(page);
    await page.goto(COURS, { waitUntil: 'domcontentloaded' });
    await page.locator('#chat .chip.go').first().click();                       // « Commencer » : le chapitre est présenté
    const chat = page.locator('#chat');
    await expect(chat).toContainText(/Question 1 sur 2|Question 1 of 2/i);
    await expect(chat, 'une seule question à la fois').not.toContainText(/Question 2 (sur|of) 2/i);
    await expect(page.locator('#seg i.f'), 'rien n\'est vert avant toute réponse').toHaveCount(0);
    await chat.getByRole('button', { name: 'Réponse A' }).click();
    await expect(page.locator('#seg i.f'), 'rien n\'est vert sur un simple choix, sans validation').toHaveCount(0);
    await chat.getByRole('button', { name: /Valider mon choix|Confirm my choice/ }).click();
    await expect.poll(() => sim.appels.filter((a) => a.route === 'course-turn' && /Réponse A/.test(a.corps.message || '') && /Question un fictive/.test(a.corps.message || '')).length, { timeout: 4000 }).toBe(1);
    expect(sim.horsSimulation).toEqual([]);
  });

  for (const [code, statut] of Object.entries(D.REFUS)) {
    test(`refus « ${code} » (${statut}) : le texte dit quoi faire, avec une action visible, jamais le code brut`, async ({ page }) => {
      if (code === 'second_factor_needed') attenduEnEchec(test, 'défaut réel : le message 403 « second facteur requis » n\'est pas accompagné d\'un lien vers Mon espace (month_not_active et not_member sont corrigés : leurs tests passent maintenant, plus attendus en échec)');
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
      const action = page.locator('#etat a[href*="mon-espace"], #ecran-etat a[href*="mon-espace"]');
      await expect(action.first(), 'une action visible renvoie vers Mon espace').toBeVisible();
      expect(sim.horsSimulation).toEqual([]);
    });
  }

  test('professeur réel réservé (live_reserved, 403 relayé) : « pas encore ouvert à tous » et un lien vers la démo', async ({ page }) => {
    attenduEnEchec(test, 'corrigé par sites-internet#490 (le Worker relaie professeur_reel_reserve) ; réactiver ce test une fois en production');
    await page.setViewportSize({ width: 1366, height: 768 });
    const { code, statut } = D.REFUS_PROFESSEUR_RESERVE;
    const sim = await installer(page, { me: 'ok', turn: () => ({ statut, corps: { success: false, errorCode: code } }) });
    await etatPropre(page);
    await page.goto(COURS, { waitUntil: 'domcontentloaded' });
    await page.locator('#champ').fill('Bonjour'); await page.locator('#champ').press('Enter');
    await expect(page.locator('body')).toContainText(/pas (encore )?ouvert à tous|not (yet )?open to everyone/i, { timeout: 4000 });
    await expect(page.locator('#etat a[href*="demo=1"]').first(), 'lien utile vers la démo').toBeVisible();
    expect(sim.horsSimulation).toEqual([]);
  });
});

test.describe('Parcours de connexion', () => {
  test.beforeEach(async ({}, testInfo) => { test.skip(!desktop(testInfo), 'parcours : bureau'); });

  test('?retour=cours : connecté, le cours est DANS le cockpit (rubrique « Mon cours »), plus de redirection vers une autre page', async ({ page }) => {
    const sim = await installer(page, { me: 'ok' });
    await etatPropre(page);
    await page.goto(ESPACE + '?retour=cours', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('region', { name: /Mon cours|My course/ })).toBeVisible();
    expect(new URL(page.url()).pathname, 'on reste dans Mon espace').toBe('/thefactory/mon-espace/');
    expect(sim.horsSimulation).toEqual([]);
  });

  test('?retour=cours : déconnecté, le formulaire s\'affiche ; après le lien reçu par e-mail (jeton factice), on arrive sur « Mon cours » dans le cockpit', async ({ page }) => {
    const sim = await installer(page, { me: 401 });
    await etatPropre(page);
    await page.goto(ESPACE + '?retour=cours', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#f-connexion')).toBeVisible();
    await page.unroute('**/*');
    const sim2 = await installer(page, { me: 'ok' });                       // la session existe maintenant (échange du jeton simulé)
    await page.goto(ESPACE + '?token=JETON_FACTICE_0123456789', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('region', { name: /Mon cours|My course/ })).toBeVisible();
    expect(sim.horsSimulation.concat(sim2.horsSimulation)).toEqual([]);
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
