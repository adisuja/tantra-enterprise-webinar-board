const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const deck = process.argv[2], out = process.argv[3], GSAP = process.argv[4];
const list = JSON.parse(fs.readFileSync(process.argv[5]));
const port = 8900 + Math.floor(Math.random() * 90);
http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(deck, p);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } let body = fs.readFileSync(f);
  if (p === '/index.html' && !String(body).startsWith('<!doctype')) body = '<!doctype html><html><head><meta charset="utf-8"></head><body>' + body + '</body></html>';
  r.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : 'image/webp' }); r.end(body); }).listen(port);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1952, height: 1080 } });
  await pg.route('https://cdnjs.cloudflare.com/**', rt => rt.fulfill({ body: fs.readFileSync(GSAP), contentType: 'text/javascript' }));
  await pg.goto('http://127.0.0.1:' + port + '/?qa=1#slide-1', { waitUntil: 'load' }); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { gsap.globalTimeline.timeScale(5); document.querySelector('#ui').style.display = 'none'; });
  for (const [id, step] of list) {
    const i = await pg.evaluate(id => DECK.slides.findIndex(s => s.id === id), id);
    if (i < 0) { console.log('missing', id); continue; }
    await pg.evaluate(k => DECK.go(k, { step: 0, force: true }), i); await pg.waitForTimeout(700);
    for (let k = 0; k < step; k++) { await pg.evaluate(() => DECK.next()); await pg.waitForTimeout(600); }
    await pg.waitForTimeout(1300);
    await pg.screenshot({ path: path.join(out, id + '-' + step + '.jpg'), clip: { x: 16, y: 0, width: 1920, height: 1080 }, type: 'jpeg', quality: 82 });
    console.log('ok', id, step);
  }
  process.exit(0);
})();
