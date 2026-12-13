// Browser check for two Lotus fixes (13 Dec 2026). Needs the local mock on :8790.
//   node tools/lotus-strip-wizard.check.mjs [W H]
// A: a stat with no value shows "Not measured" in the top strip, never its period label ("last 30 days").
// B: in the wizard nothing sits below the Back / Next bar (the page footer is hidden) and a Close button in its header closes it.
const PW = process.env.PW || '/Users/adithyamurali/TANTRA-CRM/review-demo-tools/node_modules/playwright/index.mjs';
const { chromium } = await import(PW);
const W = +(process.argv[2] || 1440), H = +(process.argv[3] || 900), BASE = process.env.BASE || 'http://localhost:8790';
const b = await chromium.launch({ args: ['--use-mock-keychain', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
async function open(hash, nullKeys = []) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  if (nullKeys.length) await p.route(/\/api\/lotus(\?|$)/, async r => {
    const res = await r.fetch(); const j = await res.json();
    const st = j && j.hud && j.hud.stats; if (st) st.forEach(s => { if (nullKeys.includes(s.key)) { s.value = null; s.sub = s.sub || 'last 30 days'; if (s.key === 'pipeline_value') s.empty = 'Set the deal value'; /* as the worker sends it with no value model */ } });
    await r.fulfill({ response: res, json: j });
  });
  await p.goto(`${BASE}/lotus?v=check${hash}`); await p.waitForSelector('#hud .bz', { timeout: 30000 }); await p.waitForTimeout(3000);
  return { p, errs };
}
{ const { p, errs } = await open('#open=sales', ['leads', 'calls_booked', 'pipeline_value']);
  const t = await p.$$eval('#hud .bz', els => Object.fromEntries(els.map(e => [e.dataset.biz, e.querySelector('b').innerText.trim()])));
  ok(t.leads === 'Not measured' && t.calls_booked === 'Not measured', `A: null stats read "Not measured" (leads=${t.leads}, calls=${t.calls_booked})`);
  ok(!(await p.$eval('#hud', e => e.innerText)).includes('last 30 days'), 'A: no "last 30 days" in the strip');
  ok(t.pipeline_value === 'Set the deal value', `A: an empty state keeps its own words (pipeline=${t.pipeline_value})`);
  ok(errs.length === 0, `A: 0 page errors (${errs.length})`); await p.close(); }
for (const hash of ['#ring=sva&task=0', '#open=sales']) {
  const { p, errs } = await open(hash);
  await p.evaluate(() => { const pg = document.querySelector('#page'); if (pg) pg.scrollTop = pg.scrollHeight; }); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const nav = document.querySelector('.wizmode .wznav'); if (!nav) return { wiz: false };
    const nb = nav.getBoundingClientRect().bottom;
    const below = [...document.querySelectorAll('#page button, #page a')].filter(e => { const x = e.getBoundingClientRect(); return x.width && x.height && x.top >= nb - 1 && x.top < innerHeight; }).map(e => e.innerText.trim());
    const pf = [...document.querySelectorAll('#page .pf')].some(e => getComputedStyle(e).display !== 'none');
    return { wiz: true, below, pf };
  });
  ok(r.wiz, `B ${hash}: wizard is open`);
  ok(r.wiz && !r.pf && r.below.length === 0, `B ${hash}: nothing below the Back / Next bar (${JSON.stringify(r.below || [])})`);
  const x = await p.$('.wizmode .wz .wzx'); ok(!!x && await x.isVisible(), `B ${hash}: a Close button shows in the wizard`);
  if (x) { await x.click(); await p.waitForTimeout(1200); ok(!(await p.evaluate(() => location.hash)).includes('open=') && !(await p.evaluate(() => location.hash)).includes('ring='), `B ${hash}: Close closes the sidebar`); }
  ok(errs.length === 0, `B ${hash}: 0 page errors (${errs.length})`); await p.close();
}
await b.close(); console.log(fail ? `${fail} failed` : 'all passed'); process.exit(fail ? 1 : 0);
