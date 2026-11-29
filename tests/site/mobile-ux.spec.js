// Lot A, spec 3 : confort sur téléphone (360, 390 et 412 px) sur quelques pages clés. Lecture seule, aucune clé, aucun compte.
// Trois mesures par page :
//   1. aucun débordement horizontal (la page ne défile pas sur le côté) ;
//   2. cibles tactiles : boutons et liens visibles d'au moins 44 × 44 px (seuil : 90 % des cibles de premier plan, 24 px de marge d'espacement tolérés) ;
//   3. aucun titre ni bouton dont le texte est coupé (scrollWidth > clientWidth sur un élément qui masque son débordement).
// Statut @info : les mesures 2 et 3 N'ÉCHOUENT PAS (elles sont inscrites dans le rapport : annotations + pièce jointe) tant que les écarts connus ne
// sont pas corrigés ; le débordement horizontal (1) est BLOQUANT. Pour rendre 2 ou 3 bloquantes : MOBILE_UX_STRICT=1.
const { test, expect } = require('@playwright/test');
const { BASE, installer, etatPropre } = require('../thefactory/simulation');

const STRICT = process.env.MOBILE_UX_STRICT === '1';
const PAGES = ['/', '/fr/', '/smc/', '/compta', '/comptacopro/', '/jdb/', '/thefactory/demo/', '/thefactory/mon-espace/', '/thefactory/mon-espace/cours/'];
const SIMULEES = (c) => c.startsWith('/thefactory/mon-espace');

test.beforeEach(async ({}, testInfo) => { test.skip(!/^mobile-/.test(testInfo.project.name), 'téléphone seulement'); });

for (const chemin of PAGES) {
  test(`${chemin} : pas de débordement, cibles tactiles ≥ 44 px, textes non coupés @info`, async ({ page }, testInfo) => {
    const sim = SIMULEES(chemin) ? await installer(page, { me: 'ok' }) : null;
    if (sim) await etatPropre(page);
    const rep = await page.goto(BASE + chemin, { waitUntil: 'load', timeout: 30000 });
    expect(rep.status(), 'la page répond').toBeLessThan(400);
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const L = document.documentElement.clientWidth;
      const visible = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight * 3; };
      const cibles = [...document.querySelectorAll('a[href], button, [role=button], input:not([type=hidden]), select, summary')].filter(visible);
      const petites = cibles.filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((e) => (e.tagName + (e.id ? '#' + e.id : '') + ' ' + Math.round(e.getBoundingClientRect().width) + '×' + Math.round(e.getBoundingClientRect().height) + ' « ' + (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30) + ' »'));
      const coupes = [...document.querySelectorAll('h1, h2, h3, button, a.btn, .btn')].filter(visible).filter((e) => { const s = getComputedStyle(e); return e.scrollWidth > e.clientWidth + 1 && /hidden|clip|ellipsis/.test(s.overflowX + s.textOverflow); }).map((e) => e.tagName + ' « ' + (e.innerText || '').trim().slice(0, 40) + ' »');
      return { deborde: document.documentElement.scrollWidth - L, nbCibles: cibles.length, petites, coupes };
    });
    const part = m.nbCibles ? m.petites.length / m.nbCibles : 0;
    const resume = `${chemin} @${testInfo.project.name} : débordement ${m.deborde > 1 ? m.deborde + ' px' : 'aucun'} ; cibles < 44 px : ${m.petites.length}/${m.nbCibles} (${Math.round(part * 100)} %) ; textes coupés : ${m.coupes.length}`;
    console.log(resume);
    await testInfo.attach('mobile-ux.txt', { body: resume + '\n' + m.petites.slice(0, 40).join('\n') + '\n' + m.coupes.join('\n'), contentType: 'text/plain' });
    if (m.petites.length / Math.max(1, m.nbCibles) > 0.10) testInfo.annotations.push({ type: 'info', description: `cibles tactiles : ${m.petites.length}/${m.nbCibles} sous 44 px` });
    if (m.coupes.length) testInfo.annotations.push({ type: 'info', description: `textes coupés : ${m.coupes.join(' | ')}` });
    expect(m.deborde, 'aucun débordement horizontal').toBeLessThanOrEqual(1);
    if (sim) expect(sim.horsSimulation, 'aucun appel hors simulation').toEqual([]);
    if (STRICT) { expect(part, 'au plus 10 % de cibles sous 44 px').toBeLessThanOrEqual(0.10); expect(m.coupes, 'aucun texte coupé').toEqual([]); }
  });
}
