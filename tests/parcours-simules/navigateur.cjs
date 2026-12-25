// Un vrai Chromium devant le vrai site (srv_site.mjs). Seuls structory.ai et api.precogn.org existent, en local : tout autre nom (Google compris) est introuvable.
const { chromium } = require('playwright-core'), fs = require('fs');
const [, , etape, args] = process.argv, p = JSON.parse(args), EN = p.langue === 'en', LL = (fr, en) => (EN ? en : fr);
const CHOIX = LL('Choisis où ranger tes données', 'Choose where to keep your data'), courriels = () => { try { return fs.readFileSync(p.T + '/courriels.jsonl', 'utf8').trim().split('\n').map(JSON.parse); } catch (e) { return []; } };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--host-resolver-rules=MAP structory.ai:443 127.0.0.1:18801,MAP api.precogn.org:443 127.0.0.1:18802,MAP * ~NOTFOUND', '--ignore-certificate-errors'] });
  const c = await b.newContext({ ignoreHTTPSErrors: true, locale: LL('fr-FR', 'en-GB'), viewport: p.telephone ? { width: 360, height: 740 } : { width: 1280, height: 800 }, isMobile: !!p.telephone });
  const g = await c.newPage(), r = { pages: [] }, erreurs = [];
  g.on('framenavigated', (f) => { if (f === g.mainFrame()) r.pages.push(f.url().split('?')[0]); }); g.on('pageerror', (e) => erreurs.push(String(e)));
  let large = true; const photo = async (n) => { large = large && await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth); await g.screenshot({ path: `${p.CAP}/${etape}-${p.langue}-${n}.png`, fullPage: true }); };
  const texte = (t) => g.getByText(t, { exact: false }).first().waitFor({ timeout: 12000 });
  const lien = async () => { const avant = courriels().length; await g.fill('#email', p.email); await g.click('form button'); await texte(LL('Lien envoyé', 'Link sent')); const m = courriels().slice(avant).find((x) => x.a === p.email); return { ...m, url: m.corps.match(/https:\/\/structory\.ai\/auth\S+/)[0] }; };
  const creer = async (nom) => { await g.fill('#nom', nom); const rep = g.waitForResponse((x) => x.url().endsWith('/api/org/create')); await g.click('form button'); return (r.creation = await (await rep).json()); };
  try {
    if (etape === 'inconnu') {
      await g.goto('https://structory.ai/' + LL('jdb/', 'en/jdb')); await g.locator('#card-new').click(); await g.waitForURL('**/creer-organisation/**');
      await texte(LL('Ton adresse e-mail suffit', 'Your email address is enough')); r.depart = new URL(g.url()).search === '?module=jdb&lang=' + p.langue; await photo('1-email');
      const m = await lien(); await photo('2-lien'); r.courriel = m.sujet === LL('Ton lien de connexion Structory', 'Your Structory sign-in link');
      await g.goto(m.url); await texte(LL('Connecté : ', 'Signed in: ') + p.email); r.retour = new URL(g.url()).pathname === '/creer-organisation/' && g.url().includes('module=jdb') && g.url().includes('lang=' + p.langue); await photo('3-nom');
      const d = await creer(p.nom); r.orgId = d.orgId; await texte(CHOIX); r.creee = d.success === true && d.storage === 'none' && await g.getByText(p.nom).count() > 0; await photo('4-choix');
      await g.reload(); await texte(CHOIX); r.recharge = await g.getByText(CHOIX).count() === 1;
      await g.goto('https://structory.ai/organisation/?lang=' + p.langue); await texte(CHOIX); await photo('5-mes-organisations'); await g.locator('a.row').click(); await texte(CHOIX); r.liste = g.url().includes('/creer-organisation/');
      await g.goto('https://structory.ai/open?to=jdb&orgId=' + d.orgId + '&lang=' + p.langue); await texte(CHOIX); r.ouvrir = g.url().includes('/creer-organisation/?module=jdb');
      r.sansGoogle = r.pages.every((u) => u.startsWith('https://structory.ai/') || u === 'about:blank'); r.mise = large && !erreurs.length;
    } else {
      await g.goto('https://structory.ai/creer-organisation?lang=' + p.langue + (etape === 'code' ? '&module=smc' : '&module=jdb'));
      if (etape === 'panne') { await g.locator('.msg.err, #email').first().waitFor(); if (await g.locator('#email').count()) { await g.fill('#email', p.email); await g.click('form button'); } await g.locator('.msg.err').filter({ hasText: /Réessaie/ }).waitFor({ timeout: 25000 }); await photo('panne'); r.ok = true; }
      if (etape === 'pris') { await g.goto((await lien()).url); await g.waitForSelector('#nom'); const a = await creer(p.nom); await texte('Ce nom est déjà pris'); await photo('pris'); const z = await creer(p.autre); await texte(CHOIX); r.ok = a.errorCode === 'org_id_taken' && z.success === true; }
      if (etape === 'code') { await g.goto((await lien()).url); r.surCode = g.url().startsWith('https://api.precogn.org/id/code'); await photo('code'); await g.locator('input[name=code]').fill(p.code); await g.locator('input[name=code]').press('Enter'); await g.waitForURL('**/creer-organisation/**'); await g.waitForSelector('#nom'); const z = await creer(p.nom); await texte(CHOIX); r.ok = r.surCode && z.success === true; }
    }
  } catch (e) { r.exception = String(e).slice(0, 500); r.url = g.url().split('token=')[0]; r.vu = (await g.locator('body').innerText().catch(() => '')).slice(0, 300); await photo('echec').catch(() => {}); }
  r.erreurs = erreurs; console.log(JSON.stringify(r)); await b.close();
})();
