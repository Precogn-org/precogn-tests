// Suite de tests automatiques des démos publiques PreCogn/Structory (Redmine #152, parent #140).
// Déterministe : aucun modèle de langage, aucune clé, aucun secret à l'exécution. Déclenché par
// GitHub Actions (cron nocturne + sur PR, runner isolé -- voir workflow .github/workflows/).
// @ts-check
const { defineConfig, devices } = require('@playwright/test');

// Agent identifiable (ticket Redmine n° 337) : nos tests automatiques s'annoncent « PreCognTests/1.0 » en plus du profil Chrome, pour pouvoir les distinguer des visites réelles dans les mesures d'audience.
// Aucun en-tête personnalisé (il serait envoyé à toutes les requêtes, y compris inter-origines).
const AGENT_TESTS = ' PreCognTests/1.0';
const chrome = () => ({ ...devices['Desktop Chrome'], userAgent: devices['Desktop Chrome'].userAgent + AGENT_TESTS });

module.exports = defineConfig({
  testDir: './tests',
  // tests/signature-e2e/ : parcours réel de signature, envoie un vrai e-mail et consomme un
  // jeton à usage unique -- JAMAIS ramassé ici (CI, nocturne), geste manuel uniquement via
  // `npm run test:e2e-signature` (voir playwright.e2e-signature.config.js et l'en-tête du spec).
  testIgnore: ['**/signature-e2e/**', '**/llmprecogn/**', '**/communicator-matrice/**'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['html', { outputFolder: 'rapport-html', open: 'never' }],
    ['json', { outputFile: 'rapport.json' }],
    ['list'],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    // Desktop : navigation standard.
    { name: 'desktop-chromium', use: chrome() },
    // Mobile 390px : exigence "aucun débordement à 390 px" du ticket #152. Chromium explicitement
    // (pas devices['iPhone 12'], qui utilise WebKit par défaut) : le workflow CI n'installe QUE
    // chromium (`playwright install --with-deps chromium`), jamais webkit.
    { name: 'mobile-390px', use: { ...chrome(), viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    // Lot A (29/11/2026) : deux largeurs de téléphone courantes en plus du 390, SEULEMENT pour le spec mobile-ux (les autres specs restent sur le 390 :
    // les rejouer à chaque largeur multiplierait la durée sans rien apprendre de plus).
    { name: 'mobile-360px', testMatch: /mobile-ux\.spec\.js/, use: { ...chrome(), viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } },
    { name: 'mobile-412px', testMatch: /mobile-ux\.spec\.js/, use: { ...chrome(), viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true } },
  ],
});
