// Matrice Communicator : VRAIS appels de moteurs, un seul worker, jamais dans la CI déterministe (voir playwright.config.js : testIgnore). Lancer : npm run test:communicator-matrice
// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const fs = require('fs');
if (process.env.TEST_WORKER_INDEX === undefined) try { fs.unlinkSync(require('path').join(__dirname, 'test-results', 'communicator-matrice.jsonl')); } catch (e) { /* premier lancement */ }
const AGENT_TESTS = ' PreCognTests/1.0';
module.exports = defineConfig({
  testDir: './tests/communicator-matrice',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], userAgent: devices['Desktop Chrome'].userAgent + AGENT_TESTS, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
});
