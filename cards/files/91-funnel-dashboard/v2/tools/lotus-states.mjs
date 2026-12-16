// Screenshots of the six Lotus review states with a page error count. Needs tools/lotus-dev.mjs running on :8790.
//   node tools/lotus-states.mjs 1440 900 [outdir]      (also run 1280 800 and 390 844), then look at every PNG
const PW = process.env.PW || '/Users/adithyamurali/TANTRA-CRM/review-demo-tools/node_modules/playwright/index.mjs';
const { chromium } = await import(PW); const fs = await import('node:fs');
const W = +(process.argv[2] || 1440), H = +(process.argv[3] || 900), OUT = process.argv[4] || '/tmp/lotus-review', BASE = process.env.BASE || 'http://localhost:8790';
fs.mkdirSync(OUT, { recursive: true });
const states = { start: '', sales: '#open=sales', menu: '#open=reminder&menu=1', kpi: '#open=reminder&kpi=0.1', ring: '#ring=sva&task=0', demo: '#demo=ring' };
const b = await chromium.launch({ args: ['--use-mock-keychain', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const [k, h] of Object.entries(states)) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`${BASE}/lotus?v=dev${h}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(14000);
  await p.screenshot({ path: `${OUT}/${k}_${W}.png` }); bad += errs.length;
  console.log(k, W, 'errors:', errs.length, errs.length ? '| ' + errs[0] : ''); await p.close();
}
await b.close(); console.log(`screenshots in ${OUT}`); process.exit(bad ? 1 : 0);
