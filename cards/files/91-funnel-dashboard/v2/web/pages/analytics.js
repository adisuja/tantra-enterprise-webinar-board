/* Control Panel: the Tantra Enterprise Webinar engine from /api/control, read top to bottom.
   1. End to end funnel  2. Where traffic comes from  3. One workflow per source (cold, warm, other)
   4. Sessions and waves  5. Every KPI of the revenue equation  6. Reminder matrix  7. Connection map.
   Text is always escaped. A value the funnel cannot read yet shows "not connected" or "not tracked", never 0. */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const HUE = ['#8f7cf6', '#6fa8ff', '#a99bff', '#f0b86e', '#f08a8a', '#5fd6a4'];
  let M = null;
  let W = new URLSearchParams(location.search).get('webinar') || 'all';
  const q = () => (W && W !== 'all' ? '?webinar=' + encodeURIComponent(W) : '');
  const ONE = () => M && M.webinar && M.webinar !== 'all';
  const WL = () => (ONE() ? (M.webinars.find(x => x.date === M.webinar) || {}).label : null);

  const CUR = c => (c === 'INR' ? '₹' : c === 'GBP' ? '£' : c === 'USD' ? '$' : c === 'EUR' ? '€' : '');
  const pct = v => { const x = v * 100; return (x === 0 ? '0' : x < 0.1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : x.toFixed(0)) + '%'; };
  const fmt = (v, kind, cur) => {
    if (kind === 'track' && v == null) return 'not tracked';
    if (v == null || v === '') return 'not connected';
    if (typeof v === 'string') return v;
    if (kind === 'pct' || kind === 'rate') return pct(v);
    if (kind === 'pct100' || kind === 'percent') return (+v).toFixed(1) + '%';
    if (kind === 'money') return CUR(cur) + Math.round(v).toLocaleString('en-GB');
    if (kind === 'minutes') return v + ' min';
    if (kind === 'seconds') return v + ' s';
    return Math.round(v * 100) / 100 === Math.round(v) ? Math.round(v).toLocaleString('en-GB') : (+v).toLocaleString('en-GB', { maximumFractionDigits: 2 });
  };
  const n = v => (v == null ? 'not connected' : Math.round(v).toLocaleString('en-GB'));
  const r = (a, b) => (b ? pct(a / b) : '·');
  const ago = iso => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
  const benchTxt = (b, unit) => b ? [b.low, b.typical, b.high].map(x => fmt(x, unit === 'rate' ? 'pct' : unit)).join(' / ') : '';
  const VERD = { above: ['Above benchmark', 'ok'], within: ['Within benchmark', 'vi'], below: ['Below benchmark', 'no'], unmeasured: ['Not measured', 'mu'] };
  const verdictOf = (v, b) => (v == null || !b ? null : v < b.low ? 'below' : v > b.high ? 'above' : 'within');
  const chip = vd => { const x = VERD[vd] || VERD.unmeasured; return `<span class="vd ${x[1]}">${x[0]}</span>`; };

  async function api(path, opt) {
    const res = await fetch(path, { credentials: 'same-origin', ...(opt || {}) });
    if (res.status === 401) { location.href = '/'; throw new Error('signed out'); }
    const b = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(b.error || 'HTTP ' + res.status);
    return b;
  }


  // ---------------------------------------------------------------- 0. traffic generation engine: targeting, lists, campaigns
  const dday = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '·';
  const dshort = iso => iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '·';
  const onChip = c => `<span class="sw ${c.on ? (c.state === 'stalled' ? 'st' : 'on') : c.state === 'done' ? 'dn' : 'off'}">${c.on ? (c.state === 'stalled' ? 'On, stalled' : 'On') : c.state === 'done' ? 'Done' : 'Off'}</span>`;
  const tags = (a, max) => { a = a || []; const sh = a.slice(0, max || a.length); return sh.map(x => `<span class="tg">${esc(x)}</span>`).join('') + (a.length > sh.length ? `<span class="tg more">+${a.length - sh.length} more</span>` : ''); };
  function engineHtml(m) {
    let P = m.prospects; if (!P || P.error) return P && P.error ? `<section class="cp-sec" id="engine"><p>Targeting and campaigns not read: ${esc(P.error)}</p></section>` : '';
    let T = P.totals; const R = P.range; const wl = WL();
    if (wl) { // one webinar: its campaigns, the lists they used, and per source list totals for it
      const cal1 = (P.calendar || []).filter(c => c.session === wl); const used = new Set(cal1.flatMap(c => c.lists || []));
      const lists1 = (P.lists || []).filter(l => used.has(l.name)); const fam = {};
      for (const c of cal1) { const k = c.family || 'other'; const a = fam[k] || (fam[k] = { family: k, label: c.label, temp: c.temp, campaigns: 0, on: 0, recipients: 0, sent: 0, yes: 0, lists: 0, people: 0 }); a.campaigns++; a.on += c.on ? 1 : 0; a.recipients += c.recipients || 0; a.sent += c.sent || 0; a.yes += (c.yes || 0) + (c.maybe || 0); }
      for (const l of lists1) if (fam[l.family]) { fam[l.family].lists++; fam[l.family].people += l.count; }
      P = { ...P, calendar: cal1, lists: lists1, families: Object.values(fam), email: [] };
      T = { icps: T.icps, lists: lists1.length, list_people: lists1.reduce((t, l) => t + l.count, 0), campaigns: cal1.length, on: cal1.filter(c => c.on).length };
    }
    const icps = (P.icps || []).map(i => `<details class="icp ${i.active ? '' : 'off'}"><summary><span class="sw ${i.active ? 'on' : 'off'}">${i.active ? 'On' : 'Off'}</span><b>${esc(i.name)}</b><small>fit score ${esc(i.min_score)}+ · ${i.titles.length} titles · ${i.industries.length} industries · ${i.geos.length} countries</small></summary>
      <dl class="crit"><dt>Seniority</dt><dd>${tags(i.seniority)}</dd><dt>Functions</dt><dd>${tags(i.functions)}</dd><dt>Company size</dt><dd>${tags(i.sizes)}</dd><dt>Countries</dt><dd>${tags(i.geos)}</dd>
      <dt>Industries</dt><dd>${tags(i.industries, 12)}</dd><dt>Job titles</dt><dd>${tags(i.titles, 18)}</dd><dt>Headline words</dt><dd>${tags(i.keywords)}</dd><dt>Keep out</dt><dd>${tags(i.exclude)}</dd></dl>${i.note ? `<p class="nt">${esc(i.note)}</p>` : ''}</details>`).join('');
    const fams = (P.families || []).map(f => `<tr><td><span class="gd g-${f.temp}"></span>${esc(f.label)}</td><td>${n(f.lists)}</td><td>${n(f.people)}</td><td>${n(f.campaigns)}</td><td>${f.on ? `<span class="sw on">${f.on} on</span>` : '<span class="sw dn">none on</span>'}</td><td>${n(f.sent)}</td><td>${n(f.yes)}</td><td>${r(f.yes, f.sent)}</td></tr>`).join('');
    const lists = (P.lists || []).map(l => `<tr><td>${esc(l.name)}</td><td>${esc(l.label)}</td><td>${n(l.count)}</td><td>${esc(dshort(l.created))}</td><td class="wr">${l.used_by.length ? l.used_by.map(esc).join('<br>') : '<span class="mu">no campaign</span>'}</td></tr>`).join('');
    const cal = (P.calendar || []).map(c => `<tr class="${c.on ? '' : 'off'}"><td>${onChip(c)}${c.state === 'done' ? '' : `<small>${esc(c.state_words)}</small>`}</td><td><b>${esc(c.wave)}</b><small>${esc(c.label)}</small></td><td>${esc(c.session || '·')}</td><td class="wr">${esc(c.name)}</td><td class="wr">${esc((c.lists || []).join(', ') || '·')}</td><td>${esc(dshort(c.scheduledAt || c.created))}</td>
      <td>${n(c.recipients)}</td><td>${c.sent == null ? '·' : n(c.sent)}</td><td>${c.queued ? n(c.queued) : '·'}</td><td>${n(c.yes)}</td><td>${n(c.maybe)}</td><td>${n(c.no)}</td><td>${c.sent ? r((c.yes || 0) + (c.maybe || 0), c.sent) : '·'}</td><td>${c.senders != null ? `${n(c.senders)}<small>${n(c.sender_domains)} domains</small>` : '·'}</td><td>${c.utm ? esc(c.utm) : '·'}</td></tr>`).join('');
    // Invite variations (17 Dec 2026): every A/B arm across its campaigns. Registrations and live attendees are each wave's,
    // shared out by invites sent (the same attribution as the campaign table).
    const vt = {}, vd = {};
    for (const c of P.calendar || []) if (c.test) {
      const k = c.test.variant, d = c.test.day || (c.test.push ? 'Push' : '·');
      for (const [o, key, base] of [[vt, k, { variant: k, audience: c.test.audience, arm: c.test.arm, share: c.test.share }], [vd, d, { day: d }]]) {
        const a = o[key] || (o[key] = { ...base, campaigns: 0, held: 0, recipients: 0, sent: 0, yes: 0, no: 0, reg: 0, live: 0 });
        a.campaigns++; a.held += c.state === 'held' || c.state === 'stalled' ? 1 : 0; a.recipients += c.recipients || 0; a.sent += c.sent || 0;
        a.yes += (c.yes || 0) + (c.maybe || 0); a.no += c.no || 0; a.reg += c.reg || 0; a.live += c.live || 0;
      }
    }
    const DAYS = { D1: 'Mon 14 Dec', D2: 'Tue 15 Dec', D3: 'Wed 16 Dec', D4: 'Thu 17 Dec', Push: 'Same day push' };
    const vrow = (a, first) => `<tr class="${a.sent ? '' : 'off'}"><td>${first}</td><td>${n(a.campaigns)}${a.held ? `<small>${n(a.held)} held or stalled</small>` : ''}</td><td>${n(a.recipients)}</td><td>${n(a.sent)}</td><td>${n(a.yes)}</td><td>${n(a.no)}</td><td>${a.sent ? r(a.yes, a.sent) : '·'}</td><td>${a.sent ? n(Math.round(a.reg * 10) / 10) : '·'}</td><td>${a.sent ? n(Math.round(a.live * 10) / 10) : '·'}</td></tr>`;
    const vRows = Object.values(vt).sort((a, b) => a.variant.localeCompare(b.variant)).map(a => vrow(a, `<b>${esc(a.variant)}</b><small>${esc(a.audience)} · ${a.arm === 'control' ? 'control' : 'challenger'} ${a.share}%</small>`)).join('');
    const dRows = Object.values(vd).sort((a, b) => a.day.localeCompare(b.day)).map(a => vrow(a, `<b>${esc(a.day)}</b><small>${esc(DAYS[a.day] || '')}</small>`)).join('');
    const vHead = first => `<thead><tr><th>${first}</th><th>Campaigns</th><th>People</th><th>Invites sent</th><th>Yes or maybe</th><th>No</th><th>Answer rate</th><th>Registrations</th><th>Live</th></tr></thead>`;
    const variations = vRows ? `<div class="cp-sec"><h3>1c · Invite variations</h3><p>Each A/B test arm: A cold, B warm, C personalised; arm 1 is the control (70%), arms 2 and 3 the challengers (15% each). Registrations and live attendees are each wave's, shared out by invites sent. Held means paused before any invite went out; stalled means switched on with nothing sent.</p>
        <div class="cp-scroll"><table class="cp-tbl">${vHead('Variation')}<tbody>${vRows}</tbody></table></div>
        <div class="cp-scroll"><table class="cp-tbl">${vHead('Send day')}<tbody>${dRows}</tbody></table></div></div>` : '';
    const LW = wl && Array.isArray(m.li_window) ? m.li_window : null;
    const li = LW ? LW.map(c => `<tr><td><span class="sw dn">Sent</span></td><td>${esc((/ICP - (\w+)/.exec(c.name) || [])[1] || '')}</td><td class="wr">${esc(c.name)}</td><td>${n(c.sent)}</td><td>·</td><td>${n(c.replied)}</td><td>·</td></tr>`).join('') : (P.linkedin || []).map(c => `<tr class="${c.on ? '' : 'off'}"><td>${onChip(c)}<small>${esc(c.state_words)}</small></td><td>${esc(c.owner)}</td><td class="wr">${esc(c.name)}</td><td>${n(c.sent)}</td><td>${n(c.queued)}</td><td>${n(c.replied)}</td><td>${esc(dshort(c.last))}</td></tr>`).join('');
    const em = (P.email || []).map(c => `<tr class="${c.on ? '' : 'off'}"><td>${onChip({ on: c.on, state: c.status })}</td><td>${esc(c.name)}</td><td>${n(c.sent)}</td><td>${n(c.replied)}</td></tr>`).join('');
    return `<section id="engine"><div class="sh sh-o"><h3>Stage 1 · Traffic generation engine</h3><p>Who we target, the prospect lists built from it, and every campaign sent to them, with its on or off state in the main app. ${wl ? `Showing the <b>${esc(wl)} webinar</b>: the calendar campaigns that invited people to it and the lists they used. Pick All webinars above for the full history.` : `Full history from the first wave: <b>${esc(dday(R.from))} to ${esc(dday(R.to))}</b>, sessions ${esc((R.sessions || []).join(', '))}.`}</p></div>
      <div class="cp-sum"><span class="cp-pill">${T.icps} target personas on</span><span class="cp-pill">${n(T.lists)} prospect lists · ${n(T.list_people)} people</span><span class="cp-pill">${n(T.campaigns)} campaigns</span><span class="cp-pill ok"><i></i>${T.on} on now</span><span class="cp-pill no"><i></i>${T.campaigns - T.on} off or finished</span></div>
      ${(P.errors || []).length ? `<div class="cp-alert warn"><b>Not read</b><span>${esc(P.errors.join('; '))}</span></div>` : ''}
      <div class="cp-sec"><h3>1a · Targeting criteria (target personas)</h3><p>The ideal customer profiles the Qualify step scores every prospect against. Open one for every criterion.</p><div class="icps">${icps || '<p class="mu">No target personas yet</p>'}</div></div>
      <div class="cp-sec"><h3>1b · Prospect lists</h3><p>Every list built for the webinar in the main app, grouped by source list, then each list with the campaigns that used it.</p>
        <div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Source list</th><th>Lists</th><th>People</th><th>Campaigns</th><th>On now</th><th>Invites sent</th><th>Yes or maybe</th><th>Answer rate</th></tr></thead><tbody>${fams}</tbody></table></div>
        <details class="more"><summary>All ${n((P.lists || []).length)} lists</summary><div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>List</th><th>Source</th><th>People</th><th>Created</th><th>Used by</th></tr></thead><tbody>${lists}</tbody></table></div></details></div>
      ${variations}
      <div class="cp-sec"><h3>${vRows ? '1d' : '1c'} · Calendar invite campaigns</h3><p>Every campaign since the first wave, oldest first. On means the main app is still sending or has it scheduled; Done means every invite went out; Off means paused, draft or deleted.</p>
        <div class="cp-scroll"><table class="cp-tbl cmp"><thead><tr><th>State</th><th>Wave</th><th>Session</th><th>Campaign</th><th>List</th><th>Starts</th><th>People</th><th>Sent</th><th>Queued</th><th>Yes</th><th>Maybe</th><th>No</th><th>Answer rate</th><th>Senders</th><th>Link tag</th></tr></thead><tbody>${cal}</tbody></table></div></div>
      <div class="cp-sec"><h3>${vRows ? '1e' : '1d'} · LinkedIn and email campaigns</h3><p>LinkedIn campaigns run from each person's account in the main app. Stalled means requests are queued but that account is not connected.${wl ? ' This webinar counts the requests and replies sent after the session before it, up to its own date.' : ''}</p>
        <div class="cp-scroll"><table class="cp-tbl cmp"><thead><tr><th>State</th><th>Account</th><th>Campaign</th><th>Requests sent</th><th>Queued</th><th>Replied</th><th>Last activity</th></tr></thead><tbody>${li || '<tr><td colspan="7">No LinkedIn campaigns</td></tr>'}</tbody></table></div>
        ${em ? `<div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>State</th><th>Email campaign</th><th>Sent</th><th>Replied</th></tr></thead><tbody>${em}</tbody></table></div>` : '<p class="mu">No cold email campaign for the webinar in the main app yet.</p>'}</div></section>`;
  }

  // ---------------------------------------------------------------- senders and domains
  const yn = (v, ok) => v == null ? '<span class="mu">unchecked</span>' : `<span class="ck ${v ? 'ok' : 'no'}">${v ? '✓' : '✕'} ${esc(ok || (v ? 'pass' : 'fail'))}</span>`;
  const dm = d => d.dmarc ? `<span class="ck ${d.dmarc === 'none' ? 'wn' : 'ok'}">${d.dmarc === 'none' ? '! none' : '✓ ' + esc(d.dmarc)}</span>${d.dmarc_inherited ? '<small>inherited</small>' : ''}` : '<span class="ck no">✕ missing</span>';
  function sendersHtml(m) {
    const S = m.senders; if (!S || S.error) return S && S.error ? `<section class="cp-sec" id="senders"><p>Senders not read: ${esc(S.error)}</p></section>` : '';
    const sm = S.summary || {};
    const STG = { 1: 'Stage 1 · Traffic', 3: 'Stage 3 · Nurture', 6: 'Stage 6 · Growth' };
    const boxes = (S.channels || []).map(c => {
      const ids = c.identities.map(i => `<li class="${i.state === 'done' ? 'ok' : 'no'}"><i></i><span><b>${esc(i.name)}</b><small>${esc([i.main, i.crm].filter(Boolean).join(' · '))}</small>${i.auth ? `<small class="au">${esc(i.auth)}</small>` : ''}</span></li>`);
      const shown = ids.length > 8 ? ids.slice(0, 8).join('') + `<li class="mu"><span>+${ids.length - 8} more in the domain table below</span></li>` : ids.join('');
      return `<article class="sb ${c.state === 'done' ? 'ok' : 'no'}"><header><span class="stg">${esc(STG[c.stage] || '')}</span><h4>${esc(c.title)}</h4><span class="cnt">${c.done} of ${c.total} ready</span></header><p>${esc(c.sub || '')}</p><ul class="cp-li">${shown || '<li class="no"><i></i><span>None connected</span></li>'}</ul></article>`;
    }).join('');
    const role = { calendar: 'Calendar invites', reminder: 'Reminder email', webinarjam: 'WebinarJam', service: 'Sending service', newsletter: 'Newsletter (new)' };
    const doms = (S.domains || []).slice().sort((a, b) => (a.state === b.state ? a.domain.localeCompare(b.domain) : a.state === 'todo' ? -1 : 1)).map(d => `<tr class="${d.state === 'done' ? '' : 'bad'}"><td><span class="ck ${d.state === 'done' ? 'ok' : 'no'}">${d.state === 'done' ? '✓' : '✕'}</span> ${esc(d.domain)}</td><td>${esc(d.roles.map(x => role[x] || x).join(', '))}</td><td>${d.mailboxes || '·'}</td>
      <td>${d.exists === false ? '<span class="mu">not registered</span>' : yn(d.spf, d.spf ? 'pass' + (d.spf_all ? ' ' + d.spf_all + 'all' : '') : 'fail')}</td><td>${d.exists === false ? '·' : yn(d.dkim, d.dkim ? 'pass' + (d.dkim_selector ? ' (' + d.dkim_selector + ')' : '') : 'fail')}</td><td>${d.exists === false ? '·' : dm(d)}</td><td>${d.mx ?? '·'}</td>
      <td>${d.listed ? `<span class="ck no">✕ ${esc(d.listed)}</span>` : d.score != null ? '<span class="ck ok">✓ clear</span>' : '<span class="mu">not checked</span>'}</td><td class="wr"><small>${esc(d.problems.join('. ') || 'All checks pass')}</small></td></tr>`).join('');
    return `<section id="senders"><div class="sh sh-o"><h3>Sending identities and domains${ONE() ? ' (shared by every webinar)' : ''}</h3><p>Every account that sends for the webinar, by channel and stage, with its connection in the main app and the CRM, then every email sending domain with live SPF, DKIM, DMARC and MX checks (DNS read at most 12 hours ago) and blocklist status.</p></div>
      <div class="cp-sum"><span class="cp-pill">${n(sm.domains)} sending domains</span><span class="cp-pill ok"><i></i>${n(sm.auth_ok)} pass SPF, DKIM and DMARC</span><span class="cp-pill no"><i></i>${n(sm.todo)} need fixing: ${n(sm.listed)} blocklisted, ${n(sm.missing)} missing a record, ${n(sm.unregistered)} not registered</span><span class="cp-pill">${n(sm.dmarc_none)} DMARC monitor only (p=none)</span><span class="cp-pill">${n(sm.dmarc_enforced)} DMARC enforced</span></div>
      <div class="sbs">${boxes}</div>
      <div class="cp-sec"><h3>Email sending domains</h3><p>Failing domains first. DMARC "none" passes but only monitors: raise it to quarantine after 14 clean days.</p>
        <div class="cp-scroll"><table class="cp-tbl dmt"><thead><tr><th>Domain</th><th>Sends</th><th>Mailboxes</th><th>SPF</th><th>DKIM</th><th>DMARC</th><th>MX</th><th>Blocklists</th><th>What to fix</th></tr></thead><tbody>${doms}</tbody></table></div></div></section>`;
  }

  // ---------------------------------------------------------------- 1. end to end funnel
  function funnelHtml(m) {
    const cur = m.totals.currency;
    const cards = m.e2e.map((f, i) => {
      const vd = f.bench && f.rate != null ? verdictOf(f.rate, f.bench) : null;
      return `${i ? '<i class="fx" aria-hidden="true"></i>' : ''}<div class="fs${f.v == null ? ' nc' : ''}">
        <small>${esc(f.label)}</small><b>${esc(fmt(f.v, f.kind, cur))}</b>
        ${f.rate != null ? `<span class="fr">${pct(f.rate)}${f.term ? ` <em>${esc(f.term)}</em>` : ''}</span>` : '<span class="fr">&nbsp;</span>'}${f.crm != null ? `<span class="fb">CRM ${esc(f.term)} reads ${pct(f.crm)}</span>` : ''}
        ${f.bench ? `<span class="fb">bench ${esc(benchTxt(f.bench, 'rate'))}</span>${vd ? chip(vd) : ''}` : ''}
        <p>${esc(f.note || '')}</p></div>`;
    }).join('');
    return `<section class="cp-sec" id="funnel"><div class="sh"><h3>End to end, first touch to revenue</h3><p>Every person reached across all sources, then each step as a share of the step it depends on. Benchmarks are low / typical / high across Tantra webinar funnels.</p></div>
      <div class="fl">${cards}</div></section>`;
  }

  // ---------------------------------------------------------------- 2. sources
  function sourcesHtml(m) {
    const T = m.totals;
    const max = Math.max(1, ...m.bySource.map(s => s.reg));
    const bars = m.bySource.map(s => `<a class="bar g-${esc(s.group)}" href="#lane-${esc(s.id)}"><span class="bl">${esc(s.title)}</span>
      <span class="bt"><i style="width:${(s.reg / max * 100).toFixed(1)}%"></i></span><span class="bv"><b>${n(s.reg)}</b> ${pct(s.share)}</span></a>`).join('');
    const rows = m.lanes.map(l => { const a = l.agg; return `<tr class="${l.active ? '' : 'off'}"><td><a href="#lane-${esc(l.id)}"><span class="gd g-${esc(l.group)}"></span>${esc(l.title)}</a></td>
      <td>${l.reach == null ? '<span class="mu">not tracked</span>' : n(l.reach)}</td><td>${l.answered == null ? '·' : n(l.answered)}</td><td>${l.answered == null ? '·' : r(l.answered, l.reach)}</td>
      <td><b>${n(a.reg)}</b></td><td>${l.reach ? r(a.reg, l.reach) : '·'}</td><td>${n(a.rsvp)}</td><td>${n(a.page)}</td><td>${n(a.direct)}</td>
      <td>${n(a.live)}</td><td>${r(a.live, a.due)}</td><td>${n(a.replay)}</td><td>${n(a.booked)}</td><td>${r(a.booked, a.live)}</td><td>${n(a.bought)}</td></tr>`; }).join('');
    return `<section class="cp-sec" id="sources"><div class="sh"><h3>Where registrations come from</h3><p>${n(T.reg)} registrations on the webinar board, each tied to its source by its link tags or, for calendar RSVPs without a tag, by the wave the person answered.</p></div>
      <div class="bars">${bars}</div>
      <div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Source</th><th>Reached</th><th>Answered</th><th>Answer rate</th><th>Registered</th><th>Reg. rate</th><th>RSVP</th><th>Page</th><th>Direct</th><th>Live</th><th>Show-up</th><th>Replay</th><th>Booked</th><th>Booking rate</th><th>Bought</th></tr></thead>
      <tbody>${rows}</tbody><tfoot><tr><td>All sources</td><td>${n(T.reached)}</td><td>${n(T.answered)}</td><td>${r(T.answered, T.reached)}</td><td><b>${n(T.reg)}</b></td><td>${r(T.reg, T.reached)}</td><td>${n(T.rsvp)}</td><td>${n(T.page)}</td><td>${n(T.direct)}</td><td>${n(T.live)}</td><td>${r(T.live, T.due)}</td><td>${n(T.replay)}</td><td>${n(T.booked)}</td><td>${r(T.booked, T.live)}</td><td>${n(T.bought)}</td></tr></tfoot></table></div></section>`;
  }

  // ---------------------------------------------------------------- 3. flows
  function stepHtml(l, s, i) {
    const cls = s.state === 'done' ? 'ok' : 'no';
    const ks = (s.kpis || []).slice(0, 5).map(k => `<div class="${k[0] == null ? 'nc' : ''}"><dd>${esc(fmt(k[0], k[2]))}</dd><dt>${esc(k[1])}</dt></div>`).join('');
    const br = (s.branches || []).map(b => `<li class="${b.state === 'done' ? 'ok' : 'no'}"><i></i><span>${esc(b.title)}${b.events ? ' (page events)' : ''}</span><b>${n(b.n)}</b></li>`).join('');
    return `<button class="st ${cls}" data-lane="${esc(l.id)}" data-step="${esc(s.k)}" type="button" aria-label="${esc(s.title)}: ${s.state === 'done' ? 'done' : 'to do'}">
      <span class="sn">${i + 1}</span><span class="dot"></span><span class="hd">${esc(s.title)}</span><span class="sub">${esc(s.sub || '')}</span>
      ${ks ? `<dl>${ks}</dl>` : ''}${br ? `<ul class="br">${br}</ul>` : ''}<span class="why">${esc(s.why || '')}</span></button>`;
  }
  function wavesTable(ws) {
    if (!ws || !ws.length) return '';
    const rows = ws.map(w => { const a = w.agg; return `<tr class="${w.unmatched ? 'um' : ''}"><td>${esc(w.session)}</td><td><b>${esc(w.wave)}</b><small>${esc(w.family || '')}</small></td><td>${w.code ? 'cal_' + esc(w.code) : '·'}</td>
      <td>${w.invites == null ? '<span class="mu">no campaign</span>' : n(w.invites)}</td><td>${w.queued ? n(w.queued) : '·'}</td><td>${w.yes == null ? '·' : n(w.yes)}</td><td>${w.invites ? r(w.yes, w.invites) : '·'}</td>
      <td><b>${n(a.reg)}</b></td><td>${w.invites ? r(a.reg, w.invites) : '·'}</td><td>${n(a.rsvp)}</td><td>${n(a.page)}</td><td>${n(a.live)}</td><td>${r(a.live, a.due)}</td><td>${n(a.replay)}</td><td>${n(a.booked)}</td></tr>`; }).join('');
    return `<div class="cp-scroll"><table class="cp-tbl wv"><thead><tr><th>Session</th><th>Wave</th><th>Link tag</th><th>Invites sent</th><th>Queued</th><th>Yes or maybe</th><th>Answer rate</th><th>Registered</th><th>Reg. rate</th><th>RSVP</th><th>Page</th><th>Live</th><th>Show-up</th><th>Replay</th><th>Booked</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function laneHtml(l) {
    const a = l.agg;
    const okN = l.steps.filter(s => s.state === 'done').length;
    // Two rows: the source's own path to registration, then the shared machinery from the room to the nurture.
    const cut = l.steps.findIndex(s => s.k === 'room');
    const row = (from, to) => l.steps.slice(from, to).map((s, j) => { const i = from + j; return `${j ? `<i class="ar ${l.edges[i - 1].state === 'done' ? 'ok' : 'no'}" aria-hidden="true"></i>` : ''}${stepHtml(l, s, i)}`; }).join('');
    const turn = cut > 0 ? l.edges[cut - 1].state : 'todo';
    const chain = `<div class="rl">Traffic to registration</div><div class="chain">${row(0, cut)}</div>
      <div class="turn ${turn === 'done' ? 'ok' : 'no'}"><i aria-hidden="true"></i><span>${turn === 'done' ? 'Registrants flow into the room and reminders' : 'No registrations from this source reach the room yet'}</span></div>
      <div class="rl">Registration to revenue</div><div class="chain">${row(cut, l.steps.length)}</div>`;
    const head = [
      l.reach != null ? `<span><b>${n(l.reach)}</b> reached</span>` : '',
      l.answered != null ? `<span><b>${n(l.answered)}</b> answered · ${r(l.answered, l.reach)}</span>` : '',
      `<span><b>${n(a.reg)}</b> registered${l.reach ? ' · ' + r(a.reg, l.reach) : ''}</span>`,
      `<span><b>${n(a.live)}</b> live · ${r(a.live, a.due)} show-up</span>`,
      `<span><b>${n(a.replay)}</b> replay</span>`, `<span><b>${n(a.booked)}</b> booked</span>`,
    ].join('');
    const people = (l.people || []).length ? `<div class="ppl">${l.people.map(p => `<span>${esc(p.who)}: ${p.prospects != null ? `${n(p.prospects)} prospects · ${p.replied} replied` : `${p.reg} registered · ${p.live} live`}</span>`).join('')}</div>` : '';
    const wn = (l.waves || []).length;
    return `<article class="ln ${l.active ? '' : 'off'}" id="lane-${esc(l.id)}">
      <header><div><h4><span class="gd g-${esc(l.group)}"></span>${esc(l.title)}</h4><p>${esc(l.sub || '')}${l.matched ? ` · ${n(l.matched)} RSVPs without a tag matched to their wave by answer` : ''}</p>
        ${l.link ? `<code>${esc(l.link)}</code>` : ''}</div><span class="lst"><b class="ok">${okN}</b> / ${l.steps.length} steps green</span></header>
      <div class="lk">${head}</div>${people}
      ${chain}
      ${wn ? `<details class="wd"><summary>Every wave in this flow (${wn})</summary>${wavesTable(l.waves)}</details>` : ''}</article>`;
  }
  function flowsHtml(m) {
    const G = [['cold', 'Cold traffic', 'People who have never heard of Tantra'], ['warm', 'Warm traffic', 'People who know us: past registrants, profile visitors, subscribers'], ['other', 'No source', 'Registrations that carry no tag']];
    return `<section id="flows"><div class="sh sh-o"><h3>Every traffic flow, start to finish</h3><p>One workflow per source: sender, message, link, landing page, registration, room, reminders, session, offer, pipeline, nurture. A green arrow means both ends are built and working.</p></div>
      ${G.map(([g, t, d]) => { const ls = m.lanes.filter(l => l.group === g); return ls.length ? `<div class="grp"><h3 class="gt"><span class="gd g-${g}"></span>${t}<small>${d}</small></h3>${ls.map(laneHtml).join('')}</div>` : ''; }).join('')}</section>`;
  }

  // ---------------------------------------------------------------- 4. sessions
  function sessionsHtml(m) {
    const rows = (m.sessionRows || []).map(s => `<tr><td>${esc(new Date(s.date + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }))}${s.held ? '' : ' <span class="tag">upcoming</span>'}</td>
      <td>${s.waves || '·'}</td><td>${s.invites == null ? '·' : n(s.invites)}</td><td>${s.yes == null ? '·' : n(s.yes)}</td><td>${s.invites ? r(s.yes, s.invites) : '·'}</td>
      <td><b>${n(s.reg)}</b></td><td>${n(s.calendar_rsvp)}</td><td>${n(s.page)}</td><td>${n(s.direct)}</td><td>${n(s.other)}</td>
      <td>${s.held ? n(s.attended) : '·'}</td><td>${s.held ? n(s.replay) : '·'}</td><td>${s.held ? n(s.missed) : '·'}</td><td>${s.show_up == null ? '·' : pct(s.show_up)}</td></tr>`).join('');
    return `<section class="cp-sec" id="sessions"><div class="sh"><h3>Every session</h3><p>Invites and answers from the calendar waves for that session, then registrations by how people came in and what they did on the day.</p></div>
      <div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Session</th><th>Waves</th><th>Invites</th><th>Yes or maybe</th><th>Answer rate</th><th>Registered</th><th>Calendar RSVP</th><th>Page</th><th>Direct</th><th>Other</th><th>Live</th><th>Replay</th><th>Missed</th><th>Show-up live</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  // ---------------------------------------------------------------- 4b. registration form: bot check and thank-you links (19 Dec 2026)
  const BOT_WHY = { blocked: 'Blocked by an ad blocker or company network', timeout: 'Too slow to load', error: 'Failed to load in the browser', not_ticked: 'Not ticked before sending',
    failed: 'Cloudflare said it failed', verify_error: 'Cloudflare could not be reached to verify', missing: 'No check sent with the form' };
  const TY_CTA = [['thank_you_join', 'Personal join link'], ['thank_you_calendar_google', 'Add to Google Calendar'], ['thank_you_calendar_apple', 'Add to Apple Calendar'],
    ['thank_you_calendar_outlook', 'Add to Outlook'], ['thank_you_whatsapp', 'WhatsApp group'], ['thank_you_community', 'Community']];
  const dd2 = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
  const kvRows = rows => rows.map(([k, v, sub]) => `<tr${sub ? ' class="in"' : ''}><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
  function formHtml(m) {
    const F = m.form; if (!F) return '';
    const rs = Object.entries(F.reasons || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const main = kvRows([['Sign-ups', n(F.total)], ['Passed', n(F.passed)], ['Saved without the check', n(F.unverified)], ...rs.map(([k, v]) => [BOT_WHY[k] || k, n(v), 1]),
      ['Held for review', n(F.held)], ...(F.held ? [['Filled the hidden field (honeypot)', n(F.held_honeypot), 1], ['Too many from one network in 10 minutes', n(F.held_rate), 1], ['Sent from outside our pages', n(F.held_origin), 1], ['Too many unverified in 10 minutes overall', n(F.held_flood), 1], ['Phone already used by 2 unverified sign-ups today', n(F.held_phone), 1]].filter(r => r[1] !== '0' && r[1] !== 0) : []), ['Before the check was logged (before 19 Dec)', n(F.not_logged)]]);
    const C = F.clicks, clicks = C ? `<table class="cp-tbl"><thead><tr><th>Thank-you page link</th><th>Clicks</th></tr></thead><tbody>${kvRows(TY_CTA.map(([k, l]) => [l, n(C[k])]))}</tbody></table><p class="mu fn">Clicks since ${esc(dd2(F.clicks_since))}, counted by Tantra tracking for visitors who accepted cookies.</p>` : '<p class="mu fn">The thank-you page clicks could not be read on this build.</p>';
    const S = (F.sessions || []).filter(x => x.total);
    const ses = !ONE() && S.length ? `<div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Session</th><th>Sign-ups</th><th>Passed</th><th>Saved without the check</th><th>Held for review</th><th>Before the check was logged</th><th>Join link clicks</th></tr></thead><tbody>${S.map(x => `<tr><td>${esc(x.label)}</td><td><b>${n(x.total)}</b></td><td>${n(x.passed)}</td><td>${n(x.unverified)}</td><td>${n(x.held)}</td><td>${n(x.not_logged)}</td><td>${x.clicks ? n(x.clicks.thank_you_join) : '·'}</td></tr>`).join('')}</tbody></table></div>` : '';
    return `<section class="cp-sec" id="form"><div class="sh"><h3>Bot check on the registration form</h3><p>Since 19 Dec every sign-up is saved, even when the bot check is blocked. Held sign-ups are saved but not sent to WebinarJam or the CRM until a person releases them.</p></div>
      <div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Bot check${ONE() ? ', ' + esc(WL()) + ' webinar' : ''}</th><th>Sign-ups</th></tr></thead><tbody>${main}</tbody></table></div>${ses}${clicks}</section>`;
  }

  // ---------------------------------------------------------------- 5. KPI tree
  function kpiHtml(m) {
    const k = m.kpi; const cur = m.totals.currency;
    const stages = k.stages.map((s, i) => {
      const mt = s.metric;
      const terms = s.terms.map(t => `<tr class="${t.value == null ? 'nc' : ''}"><td><b class="ab">${esc(t.short)}</b></td><td>${esc(t.name)}${t.filled ? ' <span class="tag">measured here</span>' : ''}<small>${esc(t.source || '')}</small></td>
        <td class="v">${esc(fmt(t.value, t.unit === 'rate' ? 'pct' : t.unit, cur))}</td><td>${t.bench ? esc(benchTxt(t.bench, t.unit)) : '·'}</td><td>${chip(t.verdict)}</td></tr>`).join('');
      const lines = (s.lines || []).map(l => `<div><b>${esc(l.result)}</b> = ${esc(l.formula)}</div>`).join('');
      const boxes = (s.boxes || []).map(b => `<div class="bx ${b.wired ? 'ok' : 'no'}"><h5><span class="dot"></span>${esc(b.title)}</h5>${b.reason && !b.wired ? `<p>${esc(b.reason)}</p>` : ''}
        <dl>${b.metrics.map(x => `<div class="${x.value == null ? 'nc' : ''}"><dt>${esc(x.label)}</dt><dd>${esc(fmt(x.value, x.unit === 'percent' ? 'pct100' : x.unit, x.currency || cur))}</dd>${x.source ? `<small>${esc(x.source)}</small>` : ''}</div>`).join('')}</dl></div>`).join('');
      const measured = s.terms.filter(t => t.value != null).length;
      return `<article class="ks" style="--h:${HUE[i]}"><header><i>${i + 1}</i><div><small>${measured} of ${s.terms.length} KPIs measured</small><h4>${esc(s.title)}</h4></div>
        ${mt ? `<div class="km"><span>${esc(mt.name)} (${esc(mt.short)})</span><b>${esc(fmt(mt.value, mt.unit === 'rate' ? 'pct' : mt.unit, cur))}</b>${chip(verdictOf(mt.value, mt.bench) || 'unmeasured')}</div>` : ''}</header>
        ${s.math ? `<p class="kmath">${esc(s.math)}</p>` : ''}
        ${lines ? `<div class="eq">${lines}</div>` : ''}
        <div class="cp-scroll"><table class="cp-tbl kt"><thead><tr><th>KPI</th><th>Name and source</th><th>Value</th><th>Benchmark low / typical / high</th><th>Verdict</th></tr></thead><tbody>${terms}</tbody></table></div>
        ${boxes ? `<div class="bxs">${boxes}</div>` : ''}</article>`;
    }).join('');
    const re = k.revenue_equation;
    const req = re ? `<div class="req"><h4>Revenue equation <code>${esc(re.formula)}</code></h4><div class="rs">${(re.steps || []).map((s, i) => `${i ? '<span class="x">×</span>' : ''}<div class="${s.projected ? 'pj' : ''}"><small>${esc(s.short)}</small><b>${esc(fmt(s.used, s.short === 'R' ? null : s.short === 'ACV' ? 'money' : 'pct', re.currency))}</b><span>${esc(s.name)}</span><em>${s.projected ? 'benchmark, not live yet' : 'live'}</em></div>`).join('')}
      <span class="x">=</span><div class="tot"><small>Projected</small><b>${esc(fmt(re.projected, 'money', re.currency))}</b><span>closed ${esc(fmt(re.closed, 'money', re.currency))}</span><em>at benchmark ${esc(fmt(re.at_benchmark, 'money', re.currency))}</em></div></div>
      ${re.currency === 'INR' ? '<p class="warn">Currency falls back to INR with the default deal value. Set the real price and currency on the funnel to make this line true (E2).</p>' : ''}</div>` : '';
    const all = k.stages.flatMap(s => s.terms); const meas = all.filter(t => t.value != null).length;
    return `<section id="kpis"><div class="sh sh-o"><h3>Every KPI, stage by stage${ONE() ? ' (all webinars: the CRM does not split these by session)' : ''}</h3><p>All ${k.terms} terms of the revenue equation from the CRM, with their formula, live value, benchmark band and verdict, plus every measurement box behind them. ${meas} are measured today; the rest say what they need. Terms marked "measured here" are counted by this dashboard from the campaigns because the CRM has no value for them yet.</p></div>
      ${req}<div class="kss">${stages}</div></section>`;
  }

  // ---------------------------------------------------------------- 6. reminders
  function matrixHtml(m) {
    const mx = m.matrix; if (!mx || !mx.rows.length) return '';
    const NAME = { email: 'Email', sms: 'SMS', whatsapp: 'WhatsApp', call: 'AI call', linkedin: 'LinkedIn', slack: 'Slack' };
    const rows = mx.rows.sort((a, b) => a.pipeline.localeCompare(b.pipeline) || a.name.localeCompare(b.name)).map(s => `<tr class="${s.status === 'active' && !s.pending ? '' : 'pz'}"><td>${esc(s.name)}<small>${s.pipeline === 'sales' ? 'Sales pipeline' : 'Webinar board'}</small></td>
      <td><span class="tag ${s.status === 'active' ? 'ok' : 'no'}">${esc(s.status)}</span>${s.pending ? ` <span class="tag no">${s.pending} unpublished</span>` : ''}</td>
      ${mx.channels.map(c => `<td>${s.per[c] ? `<b>${s.per[c]}</b>` : '<span class="mu">·</span>'}</td>`).join('')}<td>${s.steps}</td></tr>`).join('');
    return `<section class="cp-sec" id="reminders"><div class="sh"><h3>Reminder and follow-up matrix</h3><p>Every sequence on the webinar and sales boards, with its steps per channel. Paused or unpublished sequences are marked red.</p></div>
      <div class="cp-scroll"><table class="cp-tbl mx"><thead><tr><th>Sequence</th><th>Status</th>${mx.channels.map(c => `<th>${esc(NAME[c] || c)}</th>`).join('')}<th>Steps</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }

  // ---------------------------------------------------------------- 7. connection map
  function nodeHtml(nd) {
    const cls = nd.state === 'done' ? 'ok' : 'no';
    const ms = (nd.metrics || []).slice(0, 4).map(x => `<div><dd>${esc(fmt(x[0], x[2], nd.currency))}</dd><dt>${esc(x[1])}</dt></div>`).join('');
    return `<button class="nd ${cls}" data-id="${esc(nd.id)}" type="button" aria-label="${esc(nd.title)}: ${nd.state === 'done' ? 'done' : 'to do'}">
      <span class="dot"></span><span class="hd">${esc(nd.title)}</span><span class="sub">${esc(nd.sub || '')}</span>${ms ? `<dl>${ms}</dl>` : ''}<span class="why">${esc(nd.why || '')}</span></button>`;
  }
  function mapHtml(m) {
    const byStage = {};
    for (const nd of m.nodes) ((byStage[nd.stage] || (byStage[nd.stage] = {}))[nd.row] || (byStage[nd.stage][nd.row] = [])).push(nd);
    const stages = m.stages.map((s, i) => {
      const rows = byStage[s.n] || {}; const ns = Object.values(rows).flat();
      const okN = ns.filter(x => x.state === 'done').length;
      const cur = (ns.find(x => x.currency) || {}).currency;
      const tiles = (s.tiles || []).map(t => `<div class="pe-t"><b>${esc(fmt(t[0], t[2], cur))}</b><span>${esc(t[1])}</span></div>`).join('');
      const body = Object.keys(rows).sort().map(k => `<div class="pe-row"><div class="pe-rl">${esc((s.rows || [])[k] || '')}</div><div class="pe-g">${rows[k].map(nodeHtml).join('')}</div></div>`).join('');
      const math = m.math[i] ? `<div class="pe-m"><span><small>Funnel math</small>${esc(m.math[i])}</span></div>` : '';
      return `<article class="pe-s" style="--h:${HUE[i]}"><header><i>${s.n}</i><div><small>${esc(s.kick || '')}</small><h2>${esc(s.title)}</h2></div>
        <span class="st2"><b class="ok">${okN} done</b><b class="no">${ns.length - okN} to do</b></span></header>${tiles ? `<div class="pe-ts">${tiles}</div>` : ''}${body}</article>${math}`;
    }).join('');
    return `<section id="map"><div class="sh sh-o"><h3>Connection map: the six engine stages${ONE() ? ' (all webinars)' : ''}</h3><p>Every connection the flows above depend on, stage by stage, with the links between them.</p></div>
      <div class="pe" id="pe"><svg class="pe-svg" id="svg" aria-hidden="true"></svg>${stages}</div></section>`;
  }

  // ---------------------------------------------------------------- page
  function render() {
    const m = M.model;
    $('#built').textContent = 'Updated ' + ago(M.built_at);
    { const A = (M.model && M.model.audit) || []; let el = document.getElementById('audit');
      if (!el) { el = document.createElement('div'); el.id = 'audit'; el.className = 'cp-audit'; el.setAttribute('role', 'status'); const h = document.querySelector('.cp-act'); const top = h && h.closest('header') || h && h.parentNode; if (top) top.insertAdjacentElement('afterend', el); }
      el.hidden = !A.length; el.innerHTML = A.length ? `<b>${A.length} data check${A.length > 1 ? 's' : ''} failed: these figures contradict each other and are being fixed</b><ul>${A.slice(0, 12).map(a => `<li><span>${esc(a.where)}</span> ${esc(a.what)}</li>`).join('')}</ul>` : ''; }
    const sel = $('#webinar'); const tot = (M.webinars || []).reduce((t, x) => t + x.reg, 0);
    sel.innerHTML = `<option value="all">All webinars (total)</option>` + (M.webinars || []).map(x => `<option value="${esc(x.date)}">${esc(x.label)} webinar · ${n(x.reg)} registered</option>`).join('');
    sel.value = M.webinar || 'all';
    const alerts = (m.alerts || []).map(a => `<div class="cp-alert ${esc(a.severity)}"><b>${a.severity === 'error' ? 'Stopping sends' : 'Warning'}</b><span>${esc(a.title)}${a.fix ? '. ' + esc(a.fix) : ''} ${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">Open</a>` : ''}</span></div>`).join('');
    const ls = m.lanes || []; const stepsAll = ls.flatMap(l => l.steps); const okSteps = stepsAll.filter(s => s.state === 'done').length;
    $('#app').innerHTML = `<section class="cp-hd"><span class="cp-k">Analytics · ${esc(m.funnel.status || 'live')} · ${ONE() ? esc(WL()) + ' webinar' : 'all webinars'}</span>
        <h1>One <em>AI RevOps</em> Engine</h1><p>${esc(m.funnel.name)}: every source, sender, link, landing page and sequence, from the first invite to the 52 week nurture, with every KPI. Green is connected and working. Red is still to do. Click any step for the detail.</p>
        <div class="cp-sum"><span class="cp-pill">${ls.filter(l => l.active).length} of ${ls.length} flows carrying traffic</span><span class="cp-pill ok"><i></i>${okSteps} flow steps done</span><span class="cp-pill no"><i></i>${stepsAll.length - okSteps} remaining</span><span class="cp-pill">${m.kpi ? m.kpi.terms : 0} KPIs tracked</span></div>
        <div class="cp-legend"><span class="g"><b></b>Done</span><span class="r"><b></b>Remaining</span><span><span class="gd g-cold"></span>Cold</span><span><span class="gd g-warm"></span>Warm</span><span><span class="gd g-other"></span>No source</span></div></section>
      <nav class="cp-jump" aria-label="Jump to">${[['traffic', 'Traffic per minute'], ['engine', 'Targeting and campaigns'], ['senders', 'Senders and domains'], ['funnel', 'End to end'], ['sources', 'Sources'], ['flows', 'Flows'], ['sessions', 'Sessions'], ['form', 'Bot check'], ['kpis', 'All KPIs'], ['reminders', 'Reminders'], ['map', 'Connection map']].map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>
      <div class="cp-sec" id="traffic"><h3>Traffic per minute, every landing page</h3><p>Each bar is one minute (or the bar size you pick). By page stacks every landing page; Combined adds them into one bar. Hover a bar for the split.</p><div data-tm-mount></div></div>
      ${ONE() ? `<div class="cp-scope"><b>${esc(WL())} webinar</b><span>Every number below is for this webinar only: the invites sent for it, the people registered for it and what they did at it. Calls and purchases count at the webinar the person attended (or their latest). People re-invited to a later session also count there, so the webinars added together come to more than the people counted once in All webinars. Senders, the CRM's 64 KPI terms and the connection map cover all webinars.</span><a href="?webinar=all" data-w="all">Show all webinars</a></div>` : ''}
      ${alerts ? `<div class="cp-alerts">${alerts}</div>` : ''}
      ${engineHtml(m)}${sendersHtml(m)}${funnelHtml(m)}${sourcesHtml(m)}${flowsHtml(m)}${sessionsHtml(m)}${formHtml(m)}${m.kpi ? kpiHtml(m) : ''}${matrixHtml(m)}${mapHtml(m)}
      <p class="cp-foot">Built ${esc(new Date(M.built_at).toLocaleString('en-GB', { timeZone: 'Europe/London', dateStyle: 'medium', timeStyle: 'short' }))} UK time in ${(M.took_ms / 1000).toFixed(1)} s from the CRM, the main app campaigns and the registration pages. Rebuilt every hour.${m.sources && m.sources.errors && m.sources.errors.length ? ' Not read this time: ' + esc(m.sources.errors.join('; ')) + '.' : ''}</p>`;
    { const tm = document.querySelector('#app [data-tm-mount]'); if (tm && window.TrafficMinutes) window.TrafficMinutes.mount(tm, { session: ONE() ? M.webinar : null }); }
    requestAnimationFrame(draw);
  }

  function draw() {
    const pe = $('#pe'), svg = $('#svg'); if (!pe || !svg || !M) return;
    const box = pe.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const pos = {};
    pe.querySelectorAll('.nd').forEach(el => { const q = el.getBoundingClientRect(); pos[el.dataset.id] = { x: q.left - box.left + q.width / 2, top: q.top - box.top, bot: q.bottom - box.top, l: q.left - box.left, r: q.right - box.left, cy: q.top - box.top + q.height / 2 }; });
    let out = '';
    for (const e of M.model.edges) {
      const a = pos[e.from], b = pos[e.to]; if (!a || !b) continue;
      let d;
      if (b.top >= a.bot - 2) { const y1 = a.bot, y2 = b.top, k = Math.max(30, (y2 - y1) * 0.5); d = `M${a.x},${y1} C${a.x},${y1 + k} ${b.x},${y2 - k} ${b.x},${y2}`; }
      else { const right = b.l > a.r; const x1 = right ? a.r : a.l, x2 = right ? b.l : b.r; d = `M${x1},${a.cy} C${(x1 + x2) / 2},${a.cy} ${(x1 + x2) / 2},${b.cy} ${x2},${b.cy}`; }
      const c = e.state === 'done' ? 'ok' : 'no';
      out += `<path class="e-${c}" data-f="${e.from}" data-t="${e.to}" d="${d}"/><path class="f-${c}" data-f="${e.from}" data-t="${e.to}" d="${d}"/>`;
    }
    svg.innerHTML = out;
  }

  function drawer(html) { $('#drawer').innerHTML = `<button class="x" id="dx" aria-label="Close">×</button>${html}`; $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); $('#dx').focus(); }
  function openStep(laneId, k) {
    const l = M.model.lanes.find(x => x.id === laneId); if (!l) return;
    const i = l.steps.findIndex(s => s.k === k); const s = l.steps[i]; if (!s) return;
    const ks = (s.kpis || []).map(x => `<li class="${x[0] == null ? 'no' : s.state === 'done' ? 'ok' : 'no'}"><i></i><span><b>${esc(fmt(x[0], x[2]))}</b> ${esc(x[1])}${x[3] ? `<small>Benchmark ${esc(benchTxt(x[3], 'rate'))} · ${esc((VERD[verdictOf(x[0], x[3]) || 'unmeasured'] || [])[0])}</small>` : ''}</span></li>`).join('');
    const br = (s.branches || []).map(b => `<li class="${b.state === 'done' ? 'ok' : 'no'}"><i></i><span>${esc(b.title)}: <b>${n(b.n)}</b><small>${esc(b.note || '')}</small></span></li>`).join('');
    const list = (s.list || []).map(x => `<li class="${x.state === 'done' ? 'ok' : 'no'}"><i></i><span>${esc(x.name)}<small>${esc(x.note || '')}</small></span></li>`).join('');
    const prev = l.steps[i - 1], next = l.steps[i + 1];
    drawer(`<span class="cp-badge ${s.state === 'done' ? 'ok' : 'no'}">${s.state === 'done' ? '✓ Done' : '✕ Remaining'}</span><small class="dl">${esc(l.title)} · step ${i + 1} of ${l.steps.length}</small>
      <h3>${esc(s.title)}</h3><div style="color:var(--mut)">${esc(s.sub || '')}</div><div class="cp-why">${esc(s.why || '')}</div>
      ${ks ? `<h4>Numbers</h4><ul class="cp-li">${ks}</ul>` : ''}${br ? `<h4>Ways in</h4><ul class="cp-li">${br}</ul>` : ''}${list ? `<h4>Details</h4><ul class="cp-li">${list}</ul>` : ''}
      <div class="cp-links">${prev ? `<p><b>From:</b> ${esc(prev.title)} ${l.edges[i - 1].state === 'done' ? '(green)' : '(red)'}</p>` : ''}${next ? `<p><b>Into:</b> ${esc(next.title)} ${l.edges[i].state === 'done' ? '(green)' : '(red)'}</p>` : ''}</div>`);
  }
  function openNode(id) {
    const nd = M.model.nodes.find(x => x.id === id); if (!nd) return;
    const ins = M.model.edges.filter(e => e.to === id).map(e => M.model.nodes.find(x => x.id === e.from)).filter(Boolean);
    const outs = M.model.edges.filter(e => e.from === id).map(e => M.model.nodes.find(x => x.id === e.to)).filter(Boolean);
    const ms = (nd.metrics || []).map(x => `<li class="${nd.state === 'done' ? 'ok' : 'no'}"><i></i><span><b>${esc(fmt(x[0], x[2], nd.currency))}</b> ${esc(x[1])}</span></li>`).join('');
    const list = (nd.list || []).map(x => `<li class="${x.state === 'done' ? 'ok' : 'no'}"><i></i><span>${esc(x.name)}<small>${esc(x.note || '')}</small></span></li>`).join('');
    drawer(`<span class="cp-badge ${nd.state === 'done' ? 'ok' : 'no'}">${nd.state === 'done' ? '✓ Done' : '✕ Remaining'}</span>
      <h3>${esc(nd.title)}</h3><div style="color:var(--mut)">${esc(nd.sub || '')}</div><div class="cp-why">${esc(nd.why || '')}</div>
      ${ms ? `<ul class="cp-li">${ms}</ul>` : ''}${list ? `<h4>Details</h4><ul class="cp-li">${list}</ul>` : ''}
      <div class="cp-links">${ins.length ? `<p><b>Fed by:</b> ${ins.map(x => esc(x.title)).join(', ')}</p>` : ''}${outs.length ? `<p><b>Feeds:</b> ${outs.map(x => esc(x.title)).join(', ')}</p>` : ''}</div>`);
    document.querySelectorAll('#svg path').forEach(p => p.classList.toggle('hl', p.dataset.f === id || p.dataset.t === id));
  }
  function close() { $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); document.querySelectorAll('#svg path.hl').forEach(p => p.classList.remove('hl')); }

  document.addEventListener('click', e => {
    const st = e.target.closest('.st[data-step]'); if (st) return openStep(st.dataset.lane, st.dataset.step);
    const nd = e.target.closest('.nd'); if (nd) return openNode(nd.dataset.id);
    if (e.target.closest('#dx') || e.target.id === 'scrim') return close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('toggle', () => requestAnimationFrame(draw), true);
  $('#mode').addEventListener('click', () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; try { localStorage.setItem('td-mode', d); } catch (x) {} requestAnimationFrame(draw); });
  $('#refresh').addEventListener('click', async () => {
    const b = $('#refresh'); b.disabled = true; b.textContent = 'Refreshing…';
    try { M = await api('/api/control/refresh' + q(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); render(); } catch (err) { alert(err.message); }
    b.disabled = false; b.textContent = 'Refresh';
  });
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 80); });
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, 80); }).observe(document.body);

  async function load(w) {
    W = w || 'all'; const sel = $('#webinar'); sel.disabled = true;
    try { M = await api('/api/control' + q()); render(); history.replaceState(null, '', location.pathname + q() + location.hash); } catch (err) { alert(err.message); }
    sel.disabled = false;
  }
  $('#webinar').addEventListener('change', e => load(e.target.value));
  document.addEventListener('click', e => { const a = e.target.closest('a[data-w]'); if (a) { e.preventDefault(); load(a.dataset.w); } });
  api('/api/control' + q()).then(b => { M = b; render(); if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); } if (document.fonts) document.fonts.ready.then(draw); })
    .catch(err => { $('#app').innerHTML = `<p class="cp-load">Could not load the Control Panel: ${esc(err.message)}</p>`; });
})();
