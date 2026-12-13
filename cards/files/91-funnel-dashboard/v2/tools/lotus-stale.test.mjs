// The worker's "last good copy" path for /api/lotus, run through the real Worker fetch handler with the CRM made to fail.
//   node tools/lotus-stale.test.mjs
// 1. the CRM answers: 200 with the numbers (and the last good copy is stored)
// 2. the CRM is down (network error or 5xx): 200 with the same numbers, marked stale:true
// 3. the CRM says the funnel is missing (4xx): 502 with the error, never stale numbers
// 4. a funnel that never loaded and the CRM is down: 502 with the error
const store = new Map();
globalThis.caches = { default: {
  async match(r) { const v = store.get(r.url); return v ? new Response(v.body, { headers: v.headers }) : undefined; },
  async put(r, res) { store.set(r.url, { body: await res.text(), headers: Object.fromEntries(res.headers) }); },
  async delete(r) { return store.delete(r.url); } } };
let mode = 'ok';
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  const url = String(u && u.url || u);
  if (!url.startsWith('https://crm-api.usetantra.com')) return realFetch(u, o);
  if (mode === 'down') throw new Error('connect timeout');
  if (mode === '5xx') return new Response(JSON.stringify({ error: 'Something went wrong on our side' }), { status: 500 });
  if (mode === '404') return new Response(JSON.stringify({ error: 'Funnel not found' }), { status: 404 });
  if (url.includes('/settings/currency')) return Response.json({ code: 'USD', source: 'owner' });
  if (url.includes('/control-panel')) return Response.json({ revenue_equation: { currency: 'USD' }, sections: [] });
  return Response.json({});
};
const { default: worker } = await import('../worker/src/index.js');
const { issueCookie } = await import('../worker/src/auth.js');
const stmt = { bind() { return stmt; }, run: async () => ({}), all: async () => ({ results: [] }), first: async () => null };
const DB = { batch: async () => [], prepare: () => stmt, exec: async () => ({}) }; // no database: the lotus route never reads it
const env = { CRM_API_KEY: 'test', DASH_PASSWORD: 'test-only', SESSION_SECRET: 'test-only-secret', DB };
const cookie = (await issueCookie(env)).split(';')[0];
const waits = []; const ctx = { waitUntil: p => waits.push(p), passThroughOnException() {} };
const call = async fid => { const r = await worker.fetch(new Request(`https://lotus.jointantra.com/api/lotus?funnel=${fid}&fresh=1`, { headers: { cookie } }), env, ctx); await Promise.all(waits.splice(0)); return { status: r.status, j: await r.json().catch(() => ({})) }; };
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
mode = 'ok'; const a = await call('pf_good');
ok(a.status === 200 && !a.j.stale && a.j.currency === 'USD', `1 CRM answers: ${a.status}, stale=${!!a.j.stale}`);
mode = 'down'; const b = await call('pf_good');
ok(b.status === 200 && b.j.stale === true && b.j.currency === 'USD', `2 CRM down: ${b.status}, last good copy marked stale=${b.j.stale}`);
mode = '5xx'; const c = await call('pf_good');
ok(c.status === 200 && c.j.stale === true, `2b CRM 500: ${c.status}, stale=${c.j.stale}`);
mode = '404'; const d = await call('pf_good');
ok(d.status === 502 && !d.j.stale && !!d.j.error, `3 funnel missing (404): ${d.status}, "${d.j.error}"`);
mode = 'down'; const e = await call('pf_never');
ok(e.status === 502 && !!e.j.error, `4 never loaded, CRM down: ${e.status}, "${e.j.error}"`);
console.log(fail ? `${fail} failed` : 'all passed'); process.exit(fail ? 1 : 0);
