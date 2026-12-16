// Lotus local dev server: the page files straight from web/ (edits show on reload) and every /api/ call through the real
// Worker (worker/src/index.js) reading the live CRM. Safety: any request the Worker makes that is not a GET is blocked here
// and recorded in /tmp/lotus-dev-writes.json, so nothing is ever written, sent or spent. Signed in automatically.
//   PORT=8790 node tools/lotus-dev.mjs      then open http://localhost:8790/lotus
// Needs the CRM key in ~/.config/tantra/keys/crm-mcp.key (read only here; never printed).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(HERE, '../web'), PORT = +(process.env.PORT || 8790);
const KEY = fs.readFileSync(process.env.HOME + '/.config/tantra/keys/crm-mcp.key', 'utf8').trim();
const store = new Map(); // the Workers cache, in memory
globalThis.caches = { default: {
  async match(r) { const v = store.get(r.url); return v ? new Response(v.body, { headers: v.headers }) : undefined; },
  async put(r, res) { store.set(r.url, { body: await res.text(), headers: Object.fromEntries(res.headers) }); },
  async delete(r) { return store.delete(r.url); } } };
const writes = [], realFetch = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => { // GET only, everywhere
  const m = ((o && o.method) || (u && u.method) || 'GET').toUpperCase();
  if (m !== 'GET' && m !== 'HEAD') { writes.push({ at: new Date().toISOString(), m, url: String(u && u.url || u), body: o.body ? String(o.body).slice(0, 2000) : null });
    fs.writeFileSync('/tmp/lotus-dev-writes.json', JSON.stringify(writes, null, 1)); return Response.json({ ok: true, dev_blocked: true }); }
  return realFetch(u, o);
};
const stmt = { bind() { return stmt; }, run: async () => ({}), all: async () => ({ results: [] }), first: async () => null, raw: async () => [] };
const env = { CRM_API_KEY: KEY, DASH_PASSWORD: 'dev-only', SESSION_SECRET: 'dev-only-secret', DB: { batch: async () => [], prepare: () => stmt, exec: async () => ({}) } };
const { default: worker } = await import('../worker/src/index.js'); const { issueCookie } = await import('../worker/src/auth.js');
const cookie = (await issueCookie(env)).split(';')[0];
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.svg':'image/svg+xml', '.json':'application/json' };
http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://localhost:${PORT}`); let p = u.pathname;
    if (!p.startsWith('/api/')) {
      if (p === '/' || p === '/lotus') p = '/lotus/lotus.html';
      const f = path.join(WEB, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      let body = fs.readFileSync(f); if (f.endsWith('.html')) body = String(body).replaceAll('__BUILD__', 'dev' + Date.now());
      res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); return res.end(body);
    }
    let b = null; if (req.method !== 'GET' && req.method !== 'HEAD') { b = ''; for await (const c of req) b += c; }
    const r = await worker.fetch(new Request(u.toString().replace(/^http:\/\/localhost:\d+/, 'https://lotus.jointantra.com'), { method: req.method, headers: { cookie, 'content-type': req.headers['content-type'] || 'application/json' }, body: b }), env, { waitUntil() {}, passThroughOnException() {} });
    res.writeHead(r.status, { 'content-type': r.headers.get('content-type') || 'application/json' }); res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { res.writeHead(500, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: String(e && e.message || e) })); }
}).listen(PORT, () => console.log(`Lotus dev on http://localhost:${PORT}/lotus (CRM reads are live, every write is blocked and logged to /tmp/lotus-dev-writes.json)`));
