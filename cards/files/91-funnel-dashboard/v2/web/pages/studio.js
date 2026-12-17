/* Control Studio (5 Dec 2026): the Control Panel's nodes, redrawn to NODE_DESIGN.md, with switchable variations.
   Same live data as /control: control.js runs headless (window.CP_HEADLESS) and hands over its nodes in window.CP.
   Every node shows one health colour: the worse of its setup (live, partly set up, not configured) and its
   performance (measured against its monthly target: 1.0 or more green, 0.7 to 1.0 orange, under 0.7 red). */
(function () {
  window.CP_HEADLESS = true; // must run before control.js (the CSP allows no inline script)
  const $ = s => document.querySelector(s);
  const Q = new URLSearchParams(location.search);
  try { const m = Q.get('theme') || localStorage.getItem('td-mode') || 'dark'; document.documentElement.dataset.theme = m === 'light' ? 'light' : 'dark'; } catch (x) {}
  const PHONE = matchMedia('(max-width: 760px)');
  // /control is the Path view for everyone; /studio adds the switches to compare node designs
  const PANEL = false; // /studio only: the Control Panel at /control is the flow builder
  const S = {
    style: Q.get('style') || 'path', bg: Q.get('bg') || 'aurora', pal: Q.get('pal') || 'violet',
    density: Q.get('density') || 'overview', stage: Math.min(6, Math.max(1, +(Q.get('stage') || 1))),
  };
  const POPEN = new Set(Q.get('open') ? Q.get('open').split(',').map(Number).filter(n => n >= 1 && n <= 6) : []);
  const OPTS = {
    style: [['path', 'Path'], ['glass', 'Glass'], ['paper', 'Paper'], ['bento', 'Bento'], ['signal', 'Signal'], ['lanes', 'Lanes'], ['stack', 'Stack']],
    bg: [['plain', 'Plain'], ['mesh', 'Mesh'], ['aurora', 'Aurora'], ['grain', 'Grain'], ['contour', 'Contour'], ['photo', 'Photo']],
    pal: [['violet', 'Violet'], ['emerald', 'Emerald'], ['sunset', 'Sunset'], ['graphite', 'Graphite'], ['ocean', 'Ocean']],
    density: [['overview', 'Overview'], ['detail', 'Detail']],
  };
  const NAMES = { style: 'Style', bg: 'Background', pal: 'Palette', density: 'Density' };
  const OPEN = new Set(), TPI = {};
  if (PANEL) { const b = document.querySelector('.sx-brand b'), sm = document.querySelector('.sx-brand small'); if (b) b.textContent = 'Control Panel'; if (sm) sm.textContent = 'Tantra Funnels'; document.title = 'Control Panel · Tantra Funnels'; }
  let CP = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RANK = { red: 3, orange: 2, green: 1, grey: 0 };
  const worse = (a, b) => (RANK[a] >= RANK[b] ? a : b);

  // ---------------------------------------------------------------- health
  // Progress: the node's first monthly target with a measured value (a neutral accent bar, never the health colour).
  function progressOf(x) {
    for (const r of (x.tgt && x.tgt.rows) || []) if (r && r[4] != null && r[0] > 0) return { actual: r[4], target: r[0], label: r[1], kind: r[2], ratio: r[4] / r[0] };
    return null;
  }
  // Performance: the node's rate against its benchmark (the CRM's KPI terms, low / typical / high).
  // At or above typical is green, between low and typical orange, under low red, nothing measured grey.
  // node -> [benchmark term, the node's own value if it differs from the term's]
  const kv = i => x => (x.kpis[i] || [])[0];
  const hostRate = x => { const h = x.id.slice(2), v = (CP.c.TR.hosts || []).find(z => z.host === h), n = (CP.c.RH[h] || {}).n || 0, vis = v && v.ev ? v.ev.landing_page_viewed || 0 : 0; return vis >= 50 ? n / vis : null; }; // too few loads to judge a rate
  const closeRate = () => { const T = CP.c.T || {}; return T.booked ? (T.bought || 0) / T.booked : null; };
  const BM = {
    ln_cold_cal: ['YMR'],
    'h_jointantra.com': ['RR', hostRate], 'h_webinar.jointantra.com': ['RR', hostRate], 'h_hello.jointantra.com': ['RR', hostRate], rg_page: ['RR'], rg_crm: ['VR'],
    nu_wjm: ['SUR'], cv_live: ['SUR'], seq: ['SUR'], sq3_email: ['SUR'], sq3_call: ['SUR'], sq3_wa: ['WRR'], sq3_sms: ['SDR', kv(1)],
    cv_replay: ['RWR'], cv_att: ['SUR'], cv_book: ['BR'], pl_web: ['BR'], pl_sales: ['BR'], pl_plans: ['CR', closeRate],
    cv_buy: ['CR', closeRate], pl_pay: ['CR', closeRate], pl_rev: ['CR', closeRate],
    sq5_email: ['CR', closeRate], sq5_wa: ['CR', closeRate], sq5_sms: ['CR', closeRate], sq5_call: ['CR', closeRate], sq5_li: ['CR', closeRate],
  };
  function benchOf(x) {
    const e = BM[x.id]; if (!e) return null;
    const t = CP.c.TERMS[e[0]]; if (!t || !t.bench) return null;
    const v = e[1] ? e[1](x) : t.value;
    if (v == null) return { name: t.name, short: t.short, v: null, b: t.bench, c: 'grey' };
    const b = t.bench, c = v >= b.typical ? 'green' : v >= b.low ? 'orange' : 'red';
    return { name: t.name, short: t.short, v, b, c };
  }
  function healthOf(x) {
    const snd = x.senders && x.senders.length ? x.senders : [], notReady = snd.filter(s => s.state !== 'done').length;
    const issues = [];
    let setup = 'green';
    if (x.nc) { setup = 'red'; issues.push(x.why || 'Not configured'); }
    else if (x.state !== 'done') { setup = 'red'; issues.push(x.why || 'Still to set up'); }
    else {
      if (notReady) { setup = 'orange'; issues.push(`${notReady} of ${snd.length} accounts not ready`); }
      if ((x.domains || []).some(d => d.state !== 'done')) { setup = 'orange'; issues.push(`${x.domains.filter(d => d.state !== 'done').length} sending domains with issues`); }
      for (const w of x.warn || []) { setup = 'orange'; issues.push(w); }
    }
    const p = progressOf(x), bm = benchOf(x);
    const perf = bm ? bm.c : 'grey';
    const h = perf === 'grey' ? setup : worse(setup, perf);
    const label = x.nc ? 'Not configured' : setup === 'red' ? 'To do'
      : perf === 'red' ? 'Under benchmark' : perf === 'orange' ? 'Below typical' : setup === 'orange' ? 'Partly set up'
      : perf === 'green' ? 'At benchmark' : 'Ready';
    return { h, setup, perf, p, bm, label, issues };
  }
  const ICON = { green: '✓', orange: '↓', red: '✕', grey: '·' };

  // ---------------------------------------------------------------- formatting
  const num = (v, kind) => (v == null ? '·' : kind === 'money' ? '$' + CP.full(v) : CP.full(v));
  const pctTxt = r => Math.round(r * 100) + '%';

  // ---------------------------------------------------------------- one node
  function nodeHtml(x, opts = {}) {
    const H = x._h, p = H.p, open = OPEN.has(x.id) || opts.forceOpen;
    const stg = CP.STAGES[x.stage - 1];
    const kp = (x.kpis || []).filter(k => k && k[1]);
    let hero;
    if (p) {
      const w = Math.min(100, Math.round(p.ratio * 100)), over = p.ratio > 1 ? `<em class="ov">+${Math.round((p.ratio - 1) * 100)}% over</em>` : '';
      hero = `<div class="nh"><div class="nh-v"><b>${esc(num(p.actual, p.kind))}</b><span>of ${esc(num(p.target, p.kind))} target</span>${over}</div><div class="nh-l">${esc(p.label)} · ${pctTxt(p.ratio)} of target</div><div class="pbar"><i style="--w:${w}%"></i></div></div>`;
    } else {
      const k = kp.find(k => k[0] != null);
      hero = k ? `<div class="nh"><div class="nh-v"><b>${esc(CP.fmt(k[0], k[2], x.cur))}</b></div><div class="nh-l">${esc(k[1])}</div></div>`
        : `<div class="nh none"><div class="nh-v"><b>${x.nc ? 'Not configured' : 'Not measured'}</b></div><div class="nh-l">${esc(x.nc ? 'Nothing to measure yet' : 'No numbers read yet')}</div></div>`;
    }
    const bm = H.bm ? `<div class="bm ${H.bm.c}"><i>${ICON[H.bm.c]}</i><span>${esc(H.bm.name)} <b>${H.bm.v == null ? 'not measured' : esc(CP.pct(H.bm.v))}</b></span><small>benchmark ${esc(CP.pct(H.bm.b.low))} low, ${esc(CP.pct(H.bm.b.typical))} typical</small></div>` : '';
    hero += bm;
    const sup = kp.filter(k => !(hero.includes(esc(k[1])))).slice(0, 3).map(k => `<div class="${k[0] == null ? 'nc' : ''}"><b>${esc(k[0] == null ? '·' : CP.fmt(k[0], k[2], x.cur))}</b><span>${esc(k[1])}</span></div>`).join('');
    const issue = H.issues.length && H.setup !== 'green' ? `<p class="ni ${H.setup}">${esc(H.issues[0])}${H.issues.length > 1 ? ` <span>and ${H.issues.length - 1} more</span>` : ''}</p>` : '';
    const A = (x.senders && x.senders.length ? x.senders : []).map(s => CP.acct(s, s.net));
    const faces = A.length ? `<span class="fs">${A.slice(0, 4).map(a => `<span class="f ${a.state === 'done' ? '' : 'off'}">${CP.face(a)}</span>`).join('')}${A.length > 4 ? `<span class="f more">+${A.length - 4}</span>` : ''}</span>` : '';
    const D = x.domains || [], dBad = D.filter(d => d.state !== 'done').length;
    const T = CP.tplRows(x), L = CP.linkItems(x), clicks = L.filter(l => l.counted).reduce((s, l) => s + (l.clicks || 0), 0);
    const chips = [
      faces,
      D.length ? `<span class="ch ${dBad ? 'warn' : ''}">${D.length} domain${D.length > 1 ? 's' : ''}${dBad ? ` · ${dBad} issue${dBad > 1 ? 's' : ''}` : ' ✓'}</span>` : '',
      T.length ? `<span class="ch">${T.length} template${T.length > 1 ? 's' : ''}</span>` : '',
      L.length ? `<span class="ch">${L.length} link${L.length > 1 ? 's' : ''}${clicks ? ` · ${CP.full(clicks)} clicks` : ''}</span>` : '',
    ].filter(Boolean).join('');
    const more = open ? expanded(x, A, T, L) : '';
    const aria = `${x.title}, ${stg ? stg[2] : ''}, ${H.label}${p ? `, ${num(p.actual, p.kind)} of ${num(p.target, p.kind)} target` : ''}`;
    return `<article class="nd h-${H.h}${x.nc ? ' nc' : ''}${open ? ' open' : ''}${opts.cls ? ' ' + opts.cls : ''}" data-id="${esc(x.id)}" tabindex="0" role="button" aria-expanded="${open}" aria-label="${esc(aria)}">
      <div class="nd-h">${CP.logo(x.logo, 'big')}<div class="nd-t"><b>${esc(x.title)}</b><span class="hp ${H.h}"><i>${ICON[H.h]}</i>${esc(H.label)}</span></div></div>
      ${hero}${S.density === 'detail' || open ? `${sup ? `<div class="ns">${sup}</div>` : ''}${issue}${chips ? `<div class="nc-r">${chips}</div>` : ''}` : ''}${more}</article>`;
  }
  function expanded(x, A, T, L) {
    const sec = (t, body) => `<section class="nx"><h4>${t}</h4>${body}</section>`;
    let out = '';
    if (x.why && !x.nc && x.why !== x._h.issues[0]) out += `<p class="why">${esc(x.why)}</p>`;
    if (A.length) out += sec(`Accounts · ${A.filter(a => a.state === 'done').length} of ${A.length} ready`, `<ul class="al">${A.slice(0, 6).map(a => `<li class="${a.state === 'done' ? '' : 'off'}">${CP.face(a)}<span><b>${esc(a.name)}</b><small>${esc(a.addr || a.note || '')}</small></span><em>${a.state === 'done' ? 'Ready' : 'Not ready'}</em></li>`).join('')}</ul>${A.length > 6 ? `<small class="mu">and ${A.length - 6} more in the Control Panel</small>` : ''}`);
    if (T.length) { const i = Math.min(TPI[x.id] || 0, T.length - 1), r = T[i];
      out += sec(`Template ${i + 1} of ${T.length}`, `<div class="ph">${CP.phone(r.pv, r.sender)}</div><p class="tn"><b>${esc(r.name)}</b><small>${esc(r.kp.map(k => k[0] + ' ' + k[1]).join(' · '))}</small></p>${T.length > 1 ? `<div class="tnav"><button type="button" class="tp" data-for="${esc(x.id)}" data-d="-1" aria-label="Previous template">‹</button><button type="button" class="tp" data-for="${esc(x.id)}" data-d="1" aria-label="Next template">›</button></div>` : ''}`); }
    if (L.length) out += sec(`Tracked links · ${L.length}`, `<div class="lk">${L.slice(0, 3).map(l => CP.linkChip(l.url, l.note || [l.el, l.channel, l.step].filter(Boolean).join(' · '), l.short)).join('')}</div>`);
    const tg = (x.tgt && x.tgt.rows || []).filter(Boolean);
    if (tg.length) out += sec('Monthly targets', `<ul class="tg">${tg.map(r => { const ratio = r[4] != null && r[0] > 0 ? r[4] / r[0] : null, c = ratio == null ? 'grey' : ratio >= 1 ? 'green' : ratio >= .7 ? 'orange' : 'red';
      return `<li class="${c}"><span>${esc(r[1])}</span><b>${esc(num(r[0], r[2]))}</b>${r[4] != null ? `<em>now ${esc(num(r[4], r[2]))}</em>` : ''}${r[3] ? `<small>${esc(r[3])}</small>` : ''}</li>`; }).join('')}</ul>`);
    return `<div class="nd-x">${out}<a class="nd-go" href="/control">Open in the Control Panel</a></div>`;
  }
  const ghost = c => `<div class="gh">${CP.logo(c.logo, 'xs')}<span>${esc(c.name)}</span><small>Not used here</small></div>`;

  // ---------------------------------------------------------------- layouts
  const isCol = x => x.col && !x.span && !x.row && x.stage !== 4;
  const stageNodes = n => CP.tiles.filter(t => t.stage === n);
  const byHealth = (a, b) => RANK[b._h.h] - RANK[a._h.h];
  function stageHead(n, key, title, sub, ts) {
    const c = { green: 0, orange: 0, red: 0 }; for (const t of ts) if (c[t._h.h] != null) c[t._h.h]++;
    return `<header class="sh"><span class="sn">${n}</span><div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div><div class="sc">${['green', 'orange', 'red'].filter(k => c[k]).map(k => `<span class="hp ${k}"><i>${ICON[k]}</i>${c[k]}</span>`).join('')}</div></header>`;
  }
  function gridLayout() {
    return CP.STAGES.map(([n, key, title, sub]) => {
      const ts = stageNodes(n), shared = ts.filter(t => !isCol(t)), cols = ts.filter(isCol);
      const colsHtml = cols.length ? `<div class="cg" style="--n:${CP.COLS.length}">${CP.COLS.map(c => { const xs = cols.filter(t => t.col === c.k); return `<div class="cc">${xs.length ? xs.map(t => nodeHtml(t)).join('') : ghost(c)}</div>`; }).join('')}</div>` : '';
      return `<section class="st" id="s${n}">${stageHead(n, key, title, sub, ts)}${shared.length ? `<div class="shr">${shared.map(t => nodeHtml(t)).join('')}</div>` : ''}${colsHtml}</section>`;
    }).join('');
  }
  function bentoLayout() {
    return CP.STAGES.map(([n, key, title, sub]) => {
      const ts = stageNodes(n).filter(t => !t.nc), nc = stageNodes(n).filter(t => t.nc);
      const hero = [...ts].filter(t => t._h.p).sort((a, b) => b._h.p.target - a._h.p.target)[0];
      const order = hero ? [hero, ...ts.filter(t => t !== hero)] : ts;
      return `<section class="st" id="s${n}">${stageHead(n, key, title, sub, stageNodes(n))}<div class="bg">${order.map(t => nodeHtml(t, { cls: t === hero ? 'xl' : '' })).join('')}</div>${nc.length ? `<div class="ncl"><span>Not configured here:</span>${nc.map(t => `<span class="ncc">${CP.logo(t.logo, 'xs')}${esc(t.title)}</span>`).join('')}</div>` : ''}</section>`;
    }).join('');
  }
  function lanesLayout() {
    const rows = [...CP.COLS.map(c => ({ k: c.k, name: c.name, logo: c.logo, pick: t => isCol(t) && t.col === c.k })), { k: 'shared', name: 'Shared steps', logo: 'tantra', pick: t => !isCol(t) }];
    const head = `<div class="lh"></div>${CP.STAGES.map(([n, , title]) => `<div class="lh"><span class="sn">${n}</span>${esc(title)}</div>`).join('')}`;
    const body = rows.map(r => `<div class="lr">${CP.logo(r.logo, 'xs')}<b>${esc(r.name)}</b></div>${CP.STAGES.map(([n]) => { const xs = CP.tiles.filter(t => t.stage === n && r.pick(t)); return `<div class="lc">${xs.map(t => nodeHtml(t)).join('') || '<span class="ld"></span>'}</div>`; }).join('')}`).join('');
    return `<div class="ln"><div class="lg">${head}${body}</div></div>`;
  }
  const SHORT = { 1: 'Traffic', 2: 'Landing', 3: 'Nurture', 4: 'Convert', 5: 'Revenue', 6: 'Growth' };
  function stackLayout() {
    const n = S.stage, st = CP.STAGES[n - 1], ts = stageNodes(n).sort(byHealth);
    const steps = CP.STAGES.map(([k, , title]) => { const xs = stageNodes(k), w = xs.reduce((a, t) => worse(a, t._h.h), 'grey'); return `<button type="button" class="sp${k === n ? ' on' : ''}" data-stage="${k}"><i class="${w}"></i><span>${k}</span><small>${esc(SHORT[k])}</small></button>`; }).join('');
    return `<div class="stk"><nav class="spr" aria-label="Stages">${steps}</nav><section class="st">${stageHead(n, st[1], st[2], st[3], ts)}<div class="sl">${ts.map(t => nodeHtml(t)).join('')}</div>
      <div class="snav">${n > 1 ? `<button type="button" class="sx-btn sp" data-stage="${n - 1}">‹ ${esc(CP.STAGES[n - 2][2])}</button>` : '<span></span>'}${n < 6 ? `<button type="button" class="sx-btn sp" data-stage="${n + 1}">${esc(CP.STAGES[n][2])} ›</button>` : ''}</div></section></div>`;
  }

  // ---------------------------------------------------------------- path: condensed stages, click to open (call with Immanual, 5 Dec 2026)
  const STAGE_LOGO = { 1: 'target', 2: 'form', 3: 'seq', 4: 'webinarjam', 5: 'money', 6: 'loop' };
  function keyOf(n) {
    const p = CP.plan || {}, T = CP.c.T4 || {}, A = CP.c.T || {}, by = id => CP.tiles.find(t => t.id === id), win = CP.ONE() ? 'this webinar' : `last ${CP.c.N4} webinars`;
    const pr = id => { const x = by(id), q = x && progressOf(x); return q ? { label: q.label, a: q.actual, t: q.target, kind: q.kind } : null; };
    const k = { 1: { label: 'Registrations a month', a: T.reg, t: p.R }, 2: pr('rg_page'), 3: { label: 'Attend live a month', a: T.live, t: p.A },
      4: { label: 'Calls booked a month', a: A.booked, t: p.B }, 5: { label: 'Revenue a month', a: A.revenue, t: p.G, kind: 'money' }, 6: pr('gr_reinvite') }[n];
    return k ? { ...k, win } : null;
  }
  function counts(ts) { const c = { green: 0, orange: 0, red: 0, grey: 0 }; for (const t of ts) c[t._h.h]++; return c; }
  // the three things to fix first: a rate under its benchmark on the main path, then broken setup, then below typical; one per benchmark
  function nextToFix() {
    const ts = CP.tiles, seen = new Set(), out = [], pref = ['cv_live', 'cv_book', 'cv_buy', 'cv_replay', 'rg_page'];
    const order = [...ts].sort((a, b) => (pref.includes(b.id) - pref.includes(a.id)) || a.stage - b.stage);
    const pick = f => { for (const t of order) { if (out.length >= 3) return; if (out.includes(t) || !f(t)) continue; const k = t._h.bm && t._h.bm.c === t._h.h ? t._h.bm.short : 'id:' + t.id; if (seen.has(k)) continue; seen.add(k); out.push(t); } };
    pick(t => t._h.perf === 'red');
    pick(t => t._h.setup === 'red' && !t.nc);
    pick(t => t._h.h === 'orange');
    return out.map(t => { const b = t._h.bm, perf = b && b.v != null && t._h.perf !== 'green' && t._h.perf === t._h.h;
      return { t, what: perf ? `${b.name} is ${CP.pct(b.v)}; typical is ${CP.pct(b.b.typical)}` : (t._h.issues[0] || t._h.label) }; });
  }
  function pathLayout() {
    const fx = nextToFix();
    const steps = CP.STAGES.map(([n, , title]) => { const c = counts(stageNodes(n)), w = c.red ? 'red' : c.orange ? 'orange' : 'green';
      return `<button type="button" class="ps${POPEN.has(n) ? ' on' : ''}" data-pst="${n}" style="--band:var(--b${n})" aria-pressed="${POPEN.has(n)}"><span class="ps-n">${n}</span><span class="ps-t">${esc(SHORT[n])}</span><i class="${w}" aria-label="${c.red} red"></i></button>`; }).join('<span class="ps-j" aria-hidden="true"></span>');
    const fix = fx.length ? `<section class="nfx" aria-label="Next to fix"><h3>Next to fix</h3><ol>${fx.map((f, i) => `<li><button type="button" class="fx h-${f.t._h.h}" data-fix="${esc(f.t.id)}" style="--band:var(--b${f.t.stage})"><span class="fx-i">${i + 1}</span><span class="fx-t"><small>Stage ${f.t.stage} · ${esc(SHORT[f.t.stage])}</small><b>${esc(f.t.title)}</b><em>${esc(f.what)}</em></span><span class="fx-go" aria-hidden="true">›</span></button></li>`).join('')}</ol></section>` : '';
    const bars = CP.STAGES.map(([n, key, title, sub]) => {
      const ts = stageNodes(n).sort((a, b) => byHealth(a, b) || (!!a.nc - !!b.nc)), c = counts(ts), k = keyOf(n), open = POPEN.has(n);
      const r = k && k.t > 0 && k.a != null ? k.a / k.t : null;
      const kh = k ? `<span class="pb-k"><span class="pb-kv"><b>${esc(num(k.a, k.kind))}</b><small>of ${esc(num(k.t, k.kind))}</small></span><span class="pb-kl">${esc(k.label)} · ${esc(k.win)}</span><span class="pbar"><i style="--w:${r == null ? 0 : Math.min(100, Math.round(r * 100))}%"></i></span></span>` : '<span class="pb-k"></span>';
      const pills = ['red', 'orange', 'green'].map(h => c[h] ? `<span class="hp ${h}"><i>${ICON[h]}</i>${c[h]}</span>` : '').join('');
      return `<section class="pb${open ? ' open' : ''}" id="p${n}" style="--band:var(--b${n})">
        <button type="button" class="pb-h" data-pst="${n}" aria-expanded="${open}" aria-controls="pb${n}"><span class="pb-n">${n}</span><span class="pb-t">${CP.logo(STAGE_LOGO[n], 'xs')}<span><b>${esc(title)}</b><small>${esc(sub)}</small></span></span>${kh}<span class="pb-c">${pills}<small>${ts.length} nodes</small></span><span class="pb-x" aria-hidden="true">›</span></button>
        ${open ? `<div class="pb-b" id="pb${n}">${n === 4 ? roomHtml() : n === 5 ? offersHtml() : ''}${ts.map(t => nodeHtml(t)).join('')}</div>` : ''}</section>`;
    }).join('');
    return `<div class="pth"><nav class="psr" aria-label="Stages: tap one to open it">${steps}</nav>${fix}<div class="pbs">${bars}</div>
      <p class="pth-h">Tap a stage to open its nodes, then a node for its accounts, templates, links and targets. Red first, then orange, then green.</p></div>`;
  }
  // ---------------------------------------------------------------- the webinar room (stage 4) and the offers (stage 5), set from the panel
  const CRM_INT = 'https://usetantra.com/funnels/pf_9e439686a47f4938917a?tab=integrations&connect=WebinarJam';
  let WJW = null, WJBUSY = false, WJMSG = '';
  const dd = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  async function loadWebinars() {
    if (WJW || WJBUSY) return; WJBUSY = true;
    try { const r = await fetch('/api/control/room/webinars', { credentials: 'same-origin' }); const j = await r.json(); WJW = r.ok ? (j.webinars || []) : { error: j.error || j._err || 'WebinarJam did not answer' }; }
    catch (e) { WJW = { error: 'WebinarJam did not answer' }; }
    WJBUSY = false; render();
  }
  function roomHtml() {
    const R = CP.c.ROOM || {}, rm = R.room || {}, ss = (R.sessions || []);
    if (!rm.api_key_saved) return `<div class="rm"><div class="rm-h"><b>Webinar room</b><span class="hp red"><i>✕</i>WebinarJam not connected</span></div>
      <p>Attendance, left early, replay and watch minutes per session come straight from WebinarJam once its API key is saved in the CRM. The CRM takes keys only from you, signed in.</p>
      <ol class="rm-steps"><li>In WebinarJam, open your name at the top right, then <b>Advanced</b>, then <b>API</b>, and copy the key.</li><li>Open <a href="${CRM_INT}" target="_blank" rel="noopener">the funnel's Integrations tab in the CRM</a>, paste it in the <b>WebinarJam</b> card and save.</li><li>Come back here and pick the webinar: the list loads on its own.</li></ol></div>`;
    if (!WJW) loadWebinars();
    const list = Array.isArray(WJW) ? WJW : [], noList = WJW && WJW.error;
    const opts = list.map(w => `<option value="${esc(w.webinar_id)}"${String(w.webinar_id) === String(rm.webinar_id) ? ' selected' : ''}>${esc(w.name || w.title || 'Webinar ' + w.webinar_id)} · ${(w.sessions || []).length} upcoming</option>`).join('');
    const sel = `<select data-room="webinar" aria-label="Webinar this funnel runs on"><option value="">${rm.webinar_id ? 'Use the funnel\'s own webinar' : WJBUSY || !WJW ? 'Loading webinars…' : 'Pick the webinar'}</option>${opts}</select>`;
    const cur = list.find(w => String(w.webinar_id) === String(rm.webinar_id));
    const next = cur && (cur.sessions || []).slice(0, 4).map(x => `<span class="ch">${esc(x.label || dd(x.date))}</span>`).join('');
    const st = rm.live_error === 'key_refused' ? '<span class="hp red"><i>✕</i>WebinarJam refused the key</span>' : rm.webinar_id ? `<span class="hp green"><i>✓</i>Reading ${esc(rm.webinar_name || 'the picked webinar')}</span>` : '<span class="hp orange"><i>↓</i>Pick the webinar</span>';
    const rows = ss.map(x => `<tr class="${x.next ? 'nx' : ''}"><td>${dd(x.date)}${x.next ? ' <small>next</small>' : ''}</td><td>${CP.full(x.registered)}</td><td>${x.next ? '·' : CP.full(x.attended)}</td><td>${x.show_up == null ? '·' : CP.pct(x.show_up)}</td><td>${x.next ? '·' : CP.full(x.left_early)}</td><td>${CP.full(x.replay)}</td><td>${x.avg_watch == null ? '·' : x.avg_watch + ' min'}</td><td>${CP.full(x.calls_booked)}</td><td class="src">${x.source === 'webinarjam' ? 'WebinarJam' : 'CRM'}</td></tr>`).join('');
    return `<div class="rm"><div class="rm-h"><b>Webinar room</b>${st}</div>
      <div class="rm-p">${noList
        ? `<form class="rm-f" data-room="number"><label><span>Webinar this funnel runs on${rm.webinar_name ? `: <b>${esc(rm.webinar_name)}</b>` : ''}</span><input name="w" inputmode="numeric" pattern="[0-9]{1,12}" value="${esc(rm.webinar_id || '')}" aria-label="WebinarJam webinar number"></label><button type="submit" class="sx-btn">Read this webinar</button></form>`
        : `<label><span>Webinar this funnel runs on</span>${sel}</label>`}${next ? `<div class="rm-n"><span>Upcoming</span>${next}</div>` : ''}</div>
      ${noList ? `<p class="rm-m">The list of webinars needs the team WebinarJam key; this funnel reads its room with its own key. Type a webinar's number from WebinarJam (My webinars) to switch, or save the team key in <a href="${CRM_INT}" target="_blank" rel="noopener">the CRM's Integrations tab</a> to pick from a list.</p>` : ''}
      ${WJMSG ? `<p class="rm-m">${esc(WJMSG)}</p>` : ''}
      ${rows ? `<div class="rm-t"><table><thead><tr><th>Session</th><th>Registered</th><th>Live</th><th>Show-up</th><th>Left early</th><th>Replay</th><th>Watched</th><th>Calls</th><th>From</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}</div>`;
  }
  async function pickWebinar(id) {
    WJMSG = 'Saving and reading the sessions from WebinarJam…'; render();
    try { const r = await fetch('/api/control/room/webinar', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ webinar_id: id }) }); const j = await r.json();
      WJMSG = r.ok ? (id ? `Reading ${j.name || 'the webinar'}: ${j.sessions != null ? j.sessions + ' sessions listed' : 'saved'}.` : 'Back to the funnel\'s own webinar.') : (j.error || 'Not saved');
      if (r.ok && CP.reload) { await CP.reload(); return; } } catch (e) { WJMSG = 'Not saved: the CRM did not answer'; }
    render();
  }
  function offersHtml() {
    const pk = CP.offerPick(), P = CP.c.PAY || { n: 0, usd: 0, by: {} }, d$ = v => '$' + Math.round(v).toLocaleString('en-US');
    const avg = Math.round(CP.OFFERS.reduce((s, o) => s + o.usd, 0) / CP.OFFERS.length);
    const chip = (k, name, v, url) => `<button type="button" class="of${pk === k ? ' on' : ''}" data-offer="${k}" aria-pressed="${pk === k}"><b>${esc(name)}</b><span>${d$(v)}</span>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Checkout</a>` : '<small>average of the three</small>'}</button>`;
    return `<div class="rm"><div class="rm-h"><b>Offers and payments</b><span class="hp ${P.n ? 'green' : 'grey'}"><i>${P.n ? '✓' : '·'}</i>${P.n ? `${P.n} club payments · ${d$(P.usd)}` : 'No club payment recorded yet'}</span></div>
      <p>Pick the offer the targets plan on. Payments come from the CRM ledger: Razorpay through its webhook, Infinity through its payment emails.</p>
      <div class="ofs">${CP.OFFERS.map(o => chip(o.key, o.name, o.usd, o.url)).join('')}${chip('mix', 'Mix of all three', avg, null)}</div>
      <div class="rm-n"><span>Razorpay</span><span class="ch">${P.by.razorpay ? `${P.by.razorpay.n} · ${d$(P.by.razorpay.usd)}` : 'none yet'}</span><span>Infinity</span><span class="ch">${P.by.infinity ? `${P.by.infinity.n} · ${d$(P.by.infinity.usd)}` : 'none yet'}</span></div></div>`;
  }
  function openStage(n, id) {
    POPEN.add(n); if (id) OPEN.add(id); render();
    const el = id ? document.querySelector(`.nd[data-id="${CSS.escape(id)}"]`) : document.getElementById('p' + n);
    if (el) el.scrollIntoView({ block: 'start' });
  }

  // ---------------------------------------------------------------- page
  function summary() {
    const c = { green: 0, orange: 0, red: 0, grey: 0 }; for (const t of CP.tiles) c[t._h.h]++;
    const p = CP.plan || {}, pc = v => v == null ? '·' : (v * 100 < 1 ? (v * 100).toFixed(2) : (v * 100).toFixed(1)) + '%';
    const eq = p.G ? `<div class="eq"><span><b>${CP.usd(p.G)}</b><small>goal a month</small></span><span><b>${CP.full(p.D)}</b><small>deals × ${CP.usd(p.ACV)}</small></span><span><b>${CP.full(p.B)}</b><small>calls · close ${pc(p.CR)}</small></span><span><b>${CP.full(p.A)}</b><small>attend · book ${pc(p.BR)}</small></span><span><b>${CP.full(p.R)}</b><small>registrants · show ${pc(p.SUR)}</small></span></div>` : '';
    return `<section class="sum"><div><span class="k">${CP.ONE() ? esc(CP.WL()) + ' webinar' : 'All webinars'}</span><h1>${esc(CP.M.model.funnel.name)}</h1></div>
      <div class="tot"><span class="hp green"><i>✓</i>${c.green} ready or at benchmark</span><span class="hp orange"><i>↓</i>${c.orange} partly set up or below typical</span><span class="hp red"><i>✕</i>${c.red} not set up or under benchmark</span></div>${eq}</section>`;
  }
  function controls() {
    const seg = k => `<div class="cs"><span>${NAMES[k]}</span><div class="seg">${OPTS[k].map(([v, l]) => `<button type="button" class="${S[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`;
    $('#ctl').innerHTML = ['style', 'bg', 'pal', 'density'].map(seg).join('');
  }
  function apply() {
    const d = document.documentElement; d.dataset.sxStyle = S.style === 'path' ? (d.dataset.theme === 'light' ? 'paper' : 'glass') : S.style; d.dataset.sxLayout = S.style; d.dataset.sxBg = S.bg; d.dataset.sxPal = S.pal; d.dataset.sxDensity = S.density;
    const u = new URLSearchParams(); if (!PANEL) for (const k of ['style', 'bg', 'pal', 'density']) u.set(k, S[k]); u.set('theme', d.dataset.theme); if (S.style === 'stack' || (PHONE.matches && S.style !== 'path')) u.set('stage', S.stage); if (S.style === 'path' && POPEN.size) u.set('open', [...POPEN].sort().join(','));
    const w = new URLSearchParams(location.search).get('webinar'); if (w) u.set('webinar', w);
    history.replaceState(null, '', location.pathname + '?' + u.toString());
  }
  function render() {
    if (!CP) return;
    for (const t of CP.tiles) t._h = healthOf(t);
    if (PANEL) { $('#ctl').hidden = true; } else controls();
    apply();
    $('#built').textContent = 'Updated ' + new Date(CP.M.built_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const sel = $('#webinar'); sel.innerHTML = `<option value="all">All webinars</option>` + (CP.M.webinars || []).map(x => `<option value="${esc(x.date)}">${esc(x.label)} webinar</option>`).join(''); sel.value = CP.M.webinar || 'all';
    const lay = S.style === 'path' ? pathLayout() : PHONE.matches || S.style === 'stack' ? stackLayout() : S.style === 'bento' ? bentoLayout() : S.style === 'lanes' ? lanesLayout() : gridLayout();
    $('#sx').innerHTML = summary() + `<div class="lay">${lay}</div><p class="foot">Health colour: the worse of setup (live, partly set up, not configured) and the node's rate against its benchmark (typical or better green, between low and typical orange, under low red). The bar is progress to the monthly target from the revenue equation. ${PANEL ? 'The previous layout is the <a href="/control/classic">classic panel</a>; node design variations are in <a href="/studio">the studio</a>.' : 'Same live data as the <a href="/control">Control Panel</a>.'}</p>`;
  }

  window.addEventListener('cp:data', () => { CP = window.CP; render(); });
  PHONE.addEventListener('change', render);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (b) { S[b.dataset.k] = b.dataset.v; render(); return; }
    const ps = e.target.closest('[data-pst]'); if (ps) { const n = +ps.dataset.pst; if (POPEN.has(n) && ps.classList.contains('pb-h')) { POPEN.delete(n); render(); } else openStage(n); return; }
    const of = e.target.closest('[data-offer]'); if (of && !e.target.closest('a')) { try { localStorage.setItem('cp-offer', of.dataset.offer); } catch (x) {} if (CP.reload) CP.reload(); return; }
    const fx = e.target.closest('[data-fix]'); if (fx) { const t = CP.tiles.find(x => x.id === fx.dataset.fix); if (t) openStage(t.stage, t.id); return; }
    const sp = e.target.closest('[data-stage]'); if (sp && sp.closest('.stk')) { S.stage = +sp.dataset.stage; render(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const tp = e.target.closest('.tp'); if (tp) { const id = tp.dataset.for, n = CP.tplRows(CP.tiles.find(t => t.id === id)).length; TPI[id] = ((TPI[id] || 0) + +tp.dataset.d + n) % n; render(); return; }
    if (e.target.closest('.cpy, a, .nd-x')) return;
    const nd = e.target.closest('.nd'); if (nd) { const id = nd.dataset.id; OPEN.has(id) ? OPEN.delete(id) : OPEN.add(id); render(); const el = document.querySelector(`.nd[data-id="${CSS.escape(id)}"]`); if (el && OPEN.has(id)) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  });
  document.addEventListener('submit', e => { const f = e.target.closest('form[data-room="number"]'); if (!f) return; e.preventDefault(); const v = f.w.value.trim(); if (/^\d{1,12}$/.test(v)) pickWebinar(v); else { WJMSG = 'A WebinarJam webinar number is digits only'; render(); } });
  document.addEventListener('change', e => { const s = e.target.closest('select[data-room="webinar"]'); if (s) pickWebinar(s.value); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.nd')) { e.preventDefault(); e.target.click(); } });
  $('#mode').addEventListener('click', () => setTimeout(apply, 0));
})();
