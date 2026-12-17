// Visits per minute on every landing page (18 Dec 2026). One component, used by the Control Panel's landing node, the
// Analytics page and the kit's Traffic view: TrafficMinutes.mount(el). Reads /api/traffic/minutes. Stacked bars per page,
// or one combined bar, with a session marker, a peak note, page toggles and a tooltip per bar. Canvas at device pixel ratio.
(function () {
  if (window.TrafficMinutes) return;
  const PAL = ['#7c5cff', '#22c3a6', '#ff8a3d', '#3aa0ff', '#f0508c', '#c9b400', '#5ad15a', '#b26bff', '#ff5c5c', '#2dd4ee', '#e3893c', '#8fa1b3'];
  const OTHER = '#6b7280';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtT = (ms, withDay) => new Date(ms).toLocaleString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', ...(withDay ? { weekday: 'short', day: 'numeric', month: 'short' } : {}) });
  const n0 = v => Number(v || 0).toLocaleString('en-GB');
  const css = `
.tm{--tm-line:rgba(127,127,127,.22);--tm-dim:rgba(127,127,127,.95);font:500 13px/1.4 Inter,system-ui,sans-serif}
.tm-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}
.tm-bar select,.tm-bar button{font:600 12.5px Inter,system-ui,sans-serif;padding:7px 10px;border-radius:9px;border:1px solid var(--tm-line);background:transparent;color:inherit;cursor:pointer}
.tm-bar button[aria-pressed="true"]{background:#7c5cff;border-color:#7c5cff;color:#fff}
.tm-kpi{display:flex;flex-wrap:wrap;gap:18px;margin:4px 0 10px}.tm-kpi div{min-width:110px}.tm-kpi b{display:block;font:750 20px Inter,system-ui,sans-serif}.tm-kpi span{color:var(--tm-dim);font-size:12px}
.tm-scroll{position:relative;overflow-x:auto;border:1px solid var(--tm-line);border-radius:12px;padding:10px 8px 4px}
.tm-scroll canvas{display:block}
.tm-tip{position:absolute;pointer-events:none;z-index:5;min-width:180px;max-width:300px;padding:9px 11px;border-radius:10px;background:#111827;color:#fff;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.tm-tip b{display:block;margin-bottom:4px}.tm-tip i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;vertical-align:middle}
.tm-leg{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}
.tm-leg button{display:inline-flex;align-items:center;gap:6px;font:550 12px Inter,system-ui,sans-serif;padding:5px 9px;border-radius:99px;border:1px solid var(--tm-line);background:transparent;color:inherit;cursor:pointer;max-width:100%}
.tm-leg button[aria-pressed="false"]{opacity:.4}.tm-leg i{width:10px;height:10px;border-radius:3px;flex:none}
.tm-leg em{font-style:normal;color:var(--tm-dim)}
.tm-note{margin:8px 0 0;color:var(--tm-dim);font-size:12px}`;
  function style() { if (document.getElementById('tm-css')) return; const s = document.createElement('style'); s.id = 'tm-css'; s.textContent = css; document.head.appendChild(s); }

  function mount(el, opt) {
    style(); opt = opt || {};
    const S = { range: opt.range || 'session', session: null, bucket: 1, src: 'cf', mode: 'stack', off: {}, data: null, busy: false };
    el.classList.add('tm');
    el.innerHTML = `<div class="tm-bar">
      <select data-tm="range" aria-label="Time window"><option value="session">Session day</option><option value="2h">Last 2 hours</option><option value="24h">Last 24 hours</option><option value="7d">Last 7 days</option></select>
      <select data-tm="session" aria-label="Which session"></select>
      <select data-tm="bucket" aria-label="Bar size"><option value="1">Each minute</option><option value="5">5 minutes</option><option value="15">15 minutes</option><option value="60">Hour</option></select>
      <button type="button" data-tm-mode="stack" aria-pressed="true">By page</button><button type="button" data-tm-mode="total" aria-pressed="false">Combined</button>
      <select data-tm="src" aria-label="Source"><option value="cf">Every visit (Cloudflare)</option><option value="trk">Consented visitors (page tracking)</option></select>
    </div><div class="tm-kpi"></div><div class="tm-scroll"><canvas></canvas><div class="tm-tip" hidden></div></div><div class="tm-leg"></div><p class="tm-note"></p>`;
    const q = s => el.querySelector(s), cv = q('canvas'), tip = q('.tm-tip'), box = q('.tm-scroll');
    q('[data-tm="range"]').value = S.range;
    // Thursdays from the first session (12 Nov 2026) to next week; the session clock on the server marks start and end.
    const thursdays = []; for (let t = Date.parse('2026-11-12T12:00:00Z'); t < Date.now() + 8 * 864e5; t += 7 * 864e5) thursdays.push(new Date(t).toISOString().slice(0, 10));
    const ses = q('[data-tm="session"]');
    ses.innerHTML = thursdays.slice().reverse().map(d => `<option value="${d}">${new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</option>`).join('');
    const past = thursdays.filter(d => Date.parse(d + 'T23:59:00Z') < Date.now() + 864e5 && Date.parse(d + 'T00:00:00Z') <= Date.now());
    S.session = opt.session || past[past.length - 1] || thursdays[0]; ses.value = S.session;
    function windowOf() {
      const now = Date.now();
      if (S.range === '2h') return [now - 2 * 36e5, now];
      if (S.range === '24h') return [now - 24 * 36e5, now];
      if (S.range === '7d') return [now - 7 * 864e5, now];
      const d = Date.parse(S.session + 'T00:00:00Z'); return [d, Math.min(d + 864e5, now + 6e4)];
    }
    function load() {
      ses.hidden = S.range !== 'session';
      const [a, b] = windowOf();
      if (S.range === '7d' && S.bucket < 15) { S.bucket = 15; q('[data-tm="bucket"]').value = '15'; }
      S.busy = true; q('.tm-note').textContent = 'Loading…';
      fetch(`/api/traffic/minutes?from=${encodeURIComponent(new Date(a).toISOString())}&to=${encodeURIComponent(new Date(b).toISOString())}&bucket=${S.bucket}&src=${S.src}`, { credentials: 'same-origin' })
        .then(r => r.json()).then(j => { S.busy = false; S.data = j; if (j.bucket && j.bucket !== S.bucket) { S.bucket = j.bucket; q('[data-tm="bucket"]').value = String(j.bucket); } draw(); })
        .catch(() => { S.busy = false; q('.tm-note').textContent = 'The traffic could not be read. Try again in a minute.'; });
    }
    function keys() { const D = S.data; return D ? D.pages.map(p => p.key).filter(k => D.series[k]) : []; }
    const colorOf = (k, i) => k === 'Other' ? OTHER : PAL[i % PAL.length];
    function labelOf(p) { return p.key === 'Other' ? `Other (${p.path})` : `${p.host}${p.path}`; }
    function draw() {
      const D = S.data; if (!D) return;
      if (D.error) { q('.tm-note').textContent = D.error; return; }
      const K = keys(), start = Date.parse(D.from), B = D.bucket * 6e4, n = D.n;
      const vis = K.filter(k => !S.off[k]);
      const stackOf = i => S.mode === 'total' ? [['total', D.total[i]]] : vis.map(k => [k, D.series[k][i] || 0]);
      let max = 1; for (let i = 0; i < n; i++) { const v = S.mode === 'total' ? D.total[i] : vis.reduce((s, k) => s + (D.series[k][i] || 0), 0); if (v > max) max = v; }
      const tot = D.total.reduce((s, v) => s + v, 0), visits = (D.total_visits || []).reduce((s, v) => s + v, 0), active = D.total.filter(v => v > 0).length;
      q('.tm-kpi').innerHTML = `<div><b>${n0(tot)}</b><span>page views in this window</span></div><div><b>${n0(visits)}</b><span>${S.src === 'cf' ? 'visits (new arrivals)' : 'distinct visitors per bar, summed'}</span></div><div><b>${D.peak && D.peak.v ? n0(D.peak.v) : '0'}</b><span>busiest ${D.bucket === 1 ? 'minute' : D.bucket + ' minutes'}${D.peak && D.peak.at ? ', ' + fmtT(Date.parse(D.peak.at), S.range !== 'session' && S.range !== '2h') : ''}</span></div><div><b>${n0(active)} of ${n0(n)}</b><span>bars with any traffic</span></div><div><b>${n0(K.filter(k => k !== 'Other').length)}</b><span>pages with traffic</span></div>`;
      const W0 = box.clientWidth - 16, barW = Math.max(2, Math.min(18, Math.floor(W0 / n))), pad = { l: 40, r: 10, t: 10, b: 26 };
      const W = Math.max(W0, pad.l + pad.r + n * barW), H = 260, dpr = Math.max(2, window.devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const ink = getComputedStyle(el).color || '#888', y = v => pad.t + (H - pad.t - pad.b) * (1 - v / max);
      g.font = '500 11px Inter, system-ui, sans-serif'; g.fillStyle = ink; g.globalAlpha = .65;
      for (let t = 0; t <= 4; t++) { const v = Math.round(max * t / 4), yy = y(v); g.globalAlpha = .12; g.fillRect(pad.l, yy, W - pad.l - pad.r, 1); g.globalAlpha = .7; g.textAlign = 'right'; g.fillText(n0(v), pad.l - 6, yy + 4); }
      // session marker from the server's clock: the shaded hour the session ran
      for (const s of D.sessions || []) { const a = (Date.parse(s.start) - start) / B, b = (Date.parse(s.end) - start) / B; if (b < 0 || a > n) continue; g.globalAlpha = .09; g.fillStyle = '#7c5cff'; g.fillRect(pad.l + Math.max(0, a) * barW, pad.t, (Math.min(n, b) - Math.max(0, a)) * barW, H - pad.t - pad.b); g.globalAlpha = .9; g.textAlign = 'left'; g.fillText('Live session', pad.l + Math.max(0, a) * barW + 4, pad.t + 12); }
      g.globalAlpha = 1;
      for (let i = 0; i < n; i++) {
        let acc = 0; const x = pad.l + i * barW;
        for (const [k, v] of stackOf(i)) { if (!v) continue; g.fillStyle = k === 'total' ? '#7c5cff' : colorOf(k, K.indexOf(k)); g.fillRect(x, y(acc + v), Math.max(1, barW - (barW > 3 ? 1 : 0)), y(acc) - y(acc + v)); acc += v; }
      }
      g.fillStyle = ink; g.globalAlpha = .7; g.textAlign = 'center';
      const step = Math.max(1, Math.ceil(70 / barW)); const long = n * D.bucket > 1440;
      for (let i = 0; i < n; i += step) g.fillText(fmtT(start + i * B, long), pad.l + i * barW + barW / 2, H - 8);
      g.globalAlpha = 1;
      q('.tm-leg').innerHTML = S.mode === 'total' ? '' : D.pages.filter(p => D.series[p.key]).map(p => `<button type="button" data-tm-k="${esc(p.key)}" aria-pressed="${!S.off[p.key]}"><i style="background:${colorOf(p.key, K.indexOf(p.key))}"></i>${esc(labelOf(p))} <em>${n0(p.views)}</em></button>`).join('');
      const sync = (D.sync || []).find(x => x.src === S.src);
      q('.tm-note').textContent = (S.src === 'cf' ? 'Every HTML page request from people at the Cloudflare edge, consent or not; mail scanners opening invite links count too.' : 'Tantra page tracking: only visitors who accepted cookies.') + ` Times are UK time. ${sync ? (sync.error ? 'Last sync failed: ' + sync.error : 'Synced up to ' + fmtT(Date.parse(sync.upto), true) + '.') : 'Not synced yet: the first sync runs within 10 minutes of the deploy.'}`;
      cv.onmousemove = e => {
        const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - pad.l) / barW);
        if (i < 0 || i >= n) { tip.hidden = true; return; }
        const rows = S.mode === 'total' ? [['Combined', D.total[i], '#7c5cff']] : K.filter(k => (D.series[k][i] || 0) > 0).map(k => { const p = D.pages.find(x => x.key === k); return [labelOf(p), D.series[k][i], colorOf(k, K.indexOf(k))]; });
        tip.innerHTML = `<b>${esc(fmtT(start + i * B, true))}${D.bucket > 1 ? ' (' + D.bucket + ' min)' : ''}: ${n0(D.total[i])} views</b>${rows.map(([l, v, c]) => `<div><i style="background:${c}"></i>${esc(l)}: ${n0(v)}</div>`).join('') || '<div>No visits</div>'}`;
        tip.hidden = false; const bx = box.getBoundingClientRect(); let L = e.clientX - bx.left + box.scrollLeft + 14; if (L + 300 > box.scrollLeft + box.clientWidth) L -= 330; tip.style.left = Math.max(box.scrollLeft + 4, L) + 'px'; tip.style.top = '14px';
      };
      cv.onmouseleave = () => { tip.hidden = true; };
      if (S.range === 'session' && D.sessions && D.sessions.length && !S.scrolled) { const a = (Date.parse(D.sessions[0].start) - start) / B; box.scrollLeft = Math.max(0, pad.l + a * barW - box.clientWidth / 2); S.scrolled = true; }
    }
    el.addEventListener('change', e => { const t = e.target.dataset.tm; if (!t) return; S[t] = t === 'bucket' ? +e.target.value : e.target.value; S.scrolled = false; load(); });
    el.addEventListener('click', e => {
      const m = e.target.closest('[data-tm-mode]'); if (m) { S.mode = m.dataset.tmMode; el.querySelectorAll('[data-tm-mode]').forEach(b => b.setAttribute('aria-pressed', String(b === m))); draw(); return; }
      const k = e.target.closest('[data-tm-k]'); if (k) { S.off[k.dataset.tmK] = !S.off[k.dataset.tmK]; draw(); }
    });
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(draw, 150); });
    load();
    return { reload: load };
  }
  window.TrafficMinutes = { mount };
})();
