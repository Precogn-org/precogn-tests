// Lot A, spec 2 : « console propre » sur le sitemap du site public. Lecture seule, aucune clé, aucun secret, bureau seulement.
// Pour chaque page testée, échec si : console.error, exception JS non attrapée, ou ressource (image, script, style, police, XHR) de NOTRE
// domaine qui répond 4xx/5xx. Les domaines tiers sont comptés dans le rapport mais ne font pas échouer. Les défauts déjà connus se déclarent dans
// console-exceptions.json (motif + raison + date).
// COUVERTURE : le rapport affiche toujours « N pages testées sur M ». Par défaut un échantillon STABLE (adresses triées, une sur k : les mêmes
// pages d'un jour à l'autre tant que le sitemap ne change pas, au plus SITEMAP_MAX, 80 par défaut). SITEMAP_COMPLET=1 : tout le sitemap
// (exécution nocturne). Jamais présenté comme « tout vérifié » quand c'est un échantillon.
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const BASE = (process.env.SITE_URL || 'https://structory.ai').replace(/\/$/, '');
const COMPLET = process.env.SITEMAP_COMPLET === '1';
const MAX = Number(process.env.SITEMAP_MAX || 80);
const CONCURRENCE = 4;
const EXC = JSON.parse(fs.readFileSync(path.join(__dirname, 'console-exceptions.json'), 'utf8')).exceptions || [];

test.beforeEach(async ({}, testInfo) => { test.skip(testInfo.project.name !== 'desktop-chromium', 'console : bureau seulement, joué une fois'); });

function echantillon(urls) {
  const tri = [...urls].sort();
  if (COMPLET || tri.length <= MAX) return tri;
  const pas = tri.length / MAX;
  return Array.from({ length: MAX }, (_, i) => tri[Math.floor(i * pas)]);
}
const exception = (texte) => EXC.find((e) => e.motif && texte.includes(e.motif));

test('console propre sur le sitemap : aucune erreur JS ni ressource cassée de notre fait', async ({ browser, request }, testInfo) => {
  test.setTimeout(COMPLET ? 40 * 60 * 1000 : 8 * 60 * 1000);
  const r = await request.get(BASE + '/sitemap.xml', { timeout: 30000 });
  expect(r.status(), 'sitemap.xml doit répondre').toBe(200);
  const tout = [...new Set([...(await r.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]))].filter((u) => u.startsWith(BASE + '/'));
  expect(tout.length, 'le sitemap contient des pages').toBeGreaterThan(0);
  const pages = echantillon(tout);
  const couverture = `${pages.length} pages testées sur ${tout.length}` + (COMPLET || pages.length === tout.length ? ' (sitemap complet)' : ' (échantillon stable : adresses triées, une sur ' + (tout.length / pages.length).toFixed(1) + ')');
  console.log('COUVERTURE console-reseau : ' + couverture);
  testInfo.annotations.push({ type: 'couverture', description: couverture });

  const hote = new URL(BASE).host;
  const defauts = []; const tiers = new Map(); const connues = [];
  let i = 0;
  const contexte = await browser.newContext();
  await Promise.all(Array.from({ length: Math.min(CONCURRENCE, pages.length) }, async () => {
    const page = await contexte.newPage();
    while (i < pages.length) {
      const url = pages[i++]; const trouves = [];
      const onConsole = (m) => { if (m.type() === 'error') trouves.push('console.error : ' + m.text().slice(0, 200)); };
      const onErreur = (e) => trouves.push('exception JS : ' + String(e.message).slice(0, 200));
      const onReponse = (rep) => { const u = new URL(rep.url()); if (rep.status() >= 400) { if (u.host === hote) trouves.push(`ressource ${rep.status()} : ${u.pathname}`); else tiers.set(u.host, (tiers.get(u.host) || 0) + 1); } };
      page.on('console', onConsole); page.on('pageerror', onErreur); page.on('response', onReponse);
      try { const rep = await page.goto(url, { waitUntil: 'load', timeout: 30000 }); if (rep && rep.status() >= 400) trouves.push('page ' + rep.status()); await page.waitForTimeout(400); }
      catch (e) { trouves.push('chargement impossible : ' + String(e.message).slice(0, 120)); }
      page.off('console', onConsole); page.off('pageerror', onErreur); page.off('response', onReponse);
      for (const t of trouves) { const ex = exception(t + ' ' + url); (ex ? connues : defauts).push(url.replace(BASE, '') + ' → ' + t + (ex ? ' [exception connue : ' + ex.raison + ']' : '')); }
    }
    await page.close();
  }));
  await contexte.close();
  const rapport = `${couverture}\nTiers en erreur (non bloquant) : ${JSON.stringify([...tiers])}\nExceptions connues rencontrées : ${connues.length}\n${connues.join('\n')}\nDÉFAUTS : ${defauts.length}\n${defauts.join('\n')}`;
  await testInfo.attach('console-reseau.txt', { body: rapport, contentType: 'text/plain' });
  expect(defauts, couverture + '\n' + defauts.join('\n')).toEqual([]);
});
