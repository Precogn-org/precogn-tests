// Le VRAI Worker de structory.ai (dépôt sites-internet), servi en https sous son vrai nom au navigateur d'essai ; api.precogn.org mène à l'Analyzor local. Certificat jetable, aucune sortie réseau.
import https from 'node:https'; import fs from 'node:fs'; import path from 'node:path'; import { register } from 'node:module';
const { SITE, T, K } = process.env, A = 'http://127.0.0.1:18800';
fs.writeFileSync(T + '/charge.mjs', 'export async function load(u, c, n) { return u.endsWith(".json") ? n(u, { ...c, importAttributes: { type: "json" } }) : n(u, c); }');
register('file://' + T + '/charge.mjs', import.meta.url);
const vrai = globalThis.fetch;
globalThis.fetch = (u, o = {}) => {   // le Worker n'a le droit de parler qu'aux services locaux ; sa clé de service est remplacée par la clé d'essai
  const v = String(u.url || u); if (!v.startsWith('https://api.precogn.org/')) return Promise.reject(new Error('sortie interdite ' + v.split('?')[0]));
  const h = new Headers(o.headers || {}); if (h.has('X-Service-Key')) h.set('X-Service-Key', K);
  return vrai(v.replace('https://api.precogn.org', A), { ...o, headers: h });
};
const worker = (await import(SITE + '/src/index.js')).default, TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css', '.json': 'application/json' };
const ASSETS = { fetch: async (r) => {
  let p = decodeURIComponent(new URL(r.url).pathname); if (p.endsWith('/')) p += 'index.html';
  for (const c of [p, p + '.html', p + '/index.html']) { const f = path.join(SITE, c); if (f.startsWith(SITE) && fs.existsSync(f) && fs.statSync(f).isFile()) return new Response(fs.readFileSync(f), { headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } }); }
  return new Response('absent', { status: 404 }); } };
const cert = { key: fs.readFileSync(T + '/c.key'), cert: fs.readFileSync(T + '/c.crt') };
const servir = (port, hote, repondre) => https.createServer(cert, async (q, s) => {
  try {
    const corps = []; for await (const c of q) corps.push(c);
    const h = new Headers(); for (const [k, v] of Object.entries(q.headers)) if (!/^(host|connection|transfer-encoding|content-length)$/.test(k)) h.set(k, String(v));
    const r = await repondre(new Request('https://' + hote + q.url, { method: q.method, headers: h, body: /^(GET|HEAD)$/.test(q.method) ? undefined : Buffer.concat(corps), redirect: 'manual' }));
    const e = {}; r.headers.forEach((v, k) => { if (!/^(content-encoding|transfer-encoding|content-length|set-cookie)$/.test(k)) e[k] = v; }); const ck = r.headers.getSetCookie(); if (ck.length) e['set-cookie'] = ck;
    s.writeHead(r.status, e); s.end(Buffer.from(await r.arrayBuffer()));
  } catch (x) { console.error(q.method, q.url.split('?')[0], x); s.writeHead(599); s.end(); }
}).listen(port, '127.0.0.1');
servir(18801, 'structory.ai', (r) => worker.fetch(r, { ASSETS, SERVICE_API_KEY: K }, { waitUntil() {}, passThroughOnException() {} }));
servir(18802, 'api.precogn.org', async (r) => vrai(r.url.replace('https://api.precogn.org', A), { method: r.method, headers: r.headers, redirect: 'manual', body: /^(GET|HEAD)$/.test(r.method) ? undefined : await r.arrayBuffer() }));
// Les pages d'accord de Microsoft et de Google : un seul bouton « Autoriser », un seul « Refuser ».
servir(18803, 'fournisseur', async (r) => {
  const u = new URL(r.url), retour = u.searchParams.get('redirect_uri'), page = 'https://' + r.headers.get('x-hote') + u.pathname + u.search;
  if (u.pathname === '/_oui') { const d = await (await vrai(A + '/_accord', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: 'https://x/?' + u.searchParams.get('q'), qui: 'fr' }) })).json(); return Response.redirect(new URLSearchParams(u.searchParams.get('q')).get('redirect_uri') + '?' + new URLSearchParams(d), 302); }
  return new Response('<!doctype html><h1>Accord (faux)</h1><a id="oui" href="/_oui?q=' + encodeURIComponent(u.search.slice(1)) + '">Autoriser</a> <a id="non" href="' + retour + '?error=access_denied&state=x">Refuser</a>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
});
