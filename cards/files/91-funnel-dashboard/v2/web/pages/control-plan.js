/* Next webinar planner (11 Dec 2026): sits on top of the Control Panel. Four views, one at a time: this week's target for every
   traffic channel with live progress, what happened at the last session, every session side by side, and the setup that has to
   be right before the next one. Reads model.plan from /api/control. Text is always escaped. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const full = v => (v == null || isNaN(v) ? '0' : Math.round(v).toLocaleString('en-GB'));
  const pct = v => { if (v == null || isNaN(v)) return '0%'; const x = v * 100; return (x === 0 ? '0' : x < 1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : x.toFixed(0)) + '%'; };
  const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let LAST = null;
  const TABS = [['targets', "This week's targets"], ['last', 'Last session'], ['score', 'Every session'], ['setup', 'Setup before the session']];

  function targets(P) {
    const s = P.sums, rows = P.channels;
    const bar = (done, tgt) => { const r = tgt ? Math.min(1, done / tgt) : 0; return `<span class="pp-bar ${r >= 1 ? 'ok' : r >= 0.7 ? 'am' : 'lo'}"><i style="width:${Math.round(r * 100)}%"></i></span>`; };
    const tr = r => {
      const held = !r.target;
      const exp = held ? 'Held' : r.unit === 'sign-ups' ? `${full(r.reg)} page sign-ups` : r.perUnit != null ? `${r.perUnit} ${esc(r.rateWord)} = ${full(r.reg)}` : `${pct(r.rate)} ${esc(r.rateWord)} = ${full(r.reg)}`;
      const pg = r.progress ? `${bar(r.progress.done, r.target)}<b>${full(r.progress.done)}</b> of ${full(r.target)}<small>${esc(r.progress.note)}</small>` : held ? '<small>Nothing to count this week</small>' : '<small>Counted by the owner in the weekly call</small>';
      return `<tr class="${held ? 'off' : ''}"><td class="pp-ch"><span class="pp-dot ${r.group}"></span><b>${esc(r.name)}</b><small>${esc(r.how)}</small></td><td>${held ? '0' : full(r.target)} <small>${esc(r.unit)}</small></td><td>${exp}${held ? '' : `<small>${r.route === 'rsvp' ? 'register by calendar RSVP' : 'register on the page'}</small>`}</td><td>${held ? '0' : (Math.round(r.live * 10) / 10).toLocaleString('en-GB')}</td><td class="pp-pg">${pg}</td><td>${esc(r.owner)}</td></tr>`;
    };
    return `<div class="pp-sum">
        <div><span>Registrations</span><b>${full(s.reg)}</b><small>${full(s.reg_rsvp)} by RSVP, ${full(s.reg_page)} on the page</small></div>
        <div><span>Live at the session</span><b>${full(s.live)}</b><small>RSVP at ${pct(P.plan_show.rsvp)}, page at ${pct(P.plan_show.page)}</small></div>
        <div class="hi"><span>Strategy calls booked</span><b>${full(s.calls)}</b><small>${pct(P.plan_book)} of live attendees book</small></div>
        <div><span>Stretch if reminders lift RSVP show-up to 3%</span><b>${full(s.stretch_calls)} calls</b><small>${full(s.stretch_live)} live</small></div></div>
      <p class="pp-why"><b>Why the page matters most.</b> Over the last 3 sessions ${pct(P.measured.show_page)} of page sign-ups came live, against ${pct(P.measured.show_rsvp)} of calendar RSVPs. One page sign-up is worth about ${P.measured.show_rsvp ? Math.round(P.measured.show_page / P.measured.show_rsvp) : 0} RSVPs, so every warm channel below sends people to the page, not the calendar.</p>
      <div class="pp-tw"><table class="pp-t"><thead><tr><th>Channel</th><th>This week</th><th>Expected registrations</th><th>Expected live</th><th>Progress since ${esc(day(P.week_from))}</th><th>Owner</th></tr></thead><tbody>${rows.map(tr).join('')}</tbody>
      <tfoot><tr><td>Total, no paid ads</td><td></td><td>${full(s.reg)}</td><td>${full(s.live)}</td><td>${full(P.next_reg)} registered for ${esc(day(P.next))} so far</td><td></td></tr></tfoot></table></div>
      <p class="pp-ft">Rates are our own: cold and warm answer rates from every calendar wave, show-up and booking from 26 Nov, 3 Dec and 10 Dec with team and test deals left out. Targets set ${esc(day(P.set_at))}.</p>`;
  }
  function last(P) {
    const D = P.debrief; if (!D) return '<p class="pp-ft">No report for the last session yet.</p>';
    const r = D.row || {};
    const k = (l, v, sub) => `<div><span>${esc(l)}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    return `<div class="pp-sum">${k('Registered', full(r.reg), `${full(r.reg_rsvp)} RSVP, ${full(r.reg_page)} page`)}${k('Came live', full(r.live), `${pct(r.show)} show-up`)}${k('Show-up by route', `${pct(r.show_page)} page`, `${pct(r.show_rsvp)} calendar RSVP`)}${k('Average time live', `${r.avg_min == null ? 0 : r.avg_min} min`, `${full(r.replay)} watched the replay`)}${k('Calls booked', full(r.booked), `${pct(r.book_rate)} of live attendees`)}</div>
      <h4 class="pp-h">Where people were lost on ${esc(day(D.date))}, biggest first</h4>
      <ol class="pp-leaks">${D.leaks.map(l => `<li><span class="pp-lost">${full(l.lost)}<small>people</small></span><div><b>${esc(l.what)}</b><p>${esc(l.why)}</p><em>Fix: ${esc(l.fix)}</em></div></li>`).join('')}</ol>
      <p class="pp-ft">Source: ${esc(D.source)} and the CRM deals for the session.</p>`;
  }
  function score(P) {
    const R = P.score;
    const c = (v, best) => `<td class="${best ? 'pp-best' : ''}">${v}</td>`;
    const mx = k => Math.max(...R.map(r => r[k] || 0));
    return `<div class="pp-tw"><table class="pp-t num"><thead><tr><th>Session</th><th>Invites</th><th>Yes or maybe</th><th>Registered</th><th>RSVP</th><th>Page</th><th>Live</th><th>Show-up</th><th>RSVP show-up</th><th>Page show-up</th><th>Avg minutes live</th><th>Replay</th><th>Calls booked</th><th>Booked per live</th></tr></thead>
      <tbody>${R.map(r => `<tr><td><b>${esc(day(r.date))}</b></td>${c(full(r.invites))}${c(full(r.yes))}${c(full(r.reg), r.reg === mx('reg'))}${c(full(r.reg_rsvp))}${c(full(r.reg_page), r.reg_page === mx('reg_page'))}${c(full(r.live), r.live === mx('live'))}${c(pct(r.show))}${c(pct(r.show_rsvp))}${c(pct(r.show_page))}${c(r.avg_min == null ? '0' : r.avg_min)}${c(full(r.replay))}${c(full(r.booked), r.booked === mx('booked'))}${c(pct(r.book_rate))}</tr>`).join('')}</tbody></table></div>
      <p class="pp-ft">Real people only: team and test deals are left out. Calls count for the session held on or before the call day.</p>`;
  }
  function setup(P) {
    const n = P.ready.filter(x => !x.ok).length;
    return `<p class="pp-why"><b>${n ? `${n} of ${P.ready.length} still open.` : 'Everything is ready.'}</b> These decide how many registrants actually come; on 10 Dec missing reminders lost about 350 people.</p>
      <ul class="pp-ready">${P.ready.map(x => `<li class="${x.ok ? 'ok' : 'no'}"><span class="pp-ck">${x.ok ? '✓' : '!'}</span><div><b>${esc(x.what)}</b><small>${esc(x.note)}</small></div><em>${esc(x.owner)}</em></li>`).join('')}</ul>`;
  }

  function html(M) {
    LAST = M;
    const P = M && M.model && M.model.plan; if (!P || !P.next) return '';
    const open = get('cp-plan-open', '1') === '1', tab = get('cp-plan-tab', 'targets');
    const left = Math.max(0, Math.round((Date.parse(P.next + 'T11:00:00Z') - Date.now()) / 864e5));
    const body = tab === 'last' ? last(P) : tab === 'score' ? score(P) : tab === 'setup' ? setup(P) : targets(P);
    const todo = P.ready.filter(x => !x.ok).length;
    return `<section class="pp${open ? '' : ' shut'}" id="cpplan" aria-label="Plan the next webinar">
      <header class="pp-hd" data-pfold="1"><div><span class="pp-k">Plan the next webinar</span><h2>${esc(P.next_label)}, ${esc(P.next_time || '11:00 UK')} <small>${left} day${left === 1 ? '' : 's'} left · ${full(P.next_reg)} registered so far · goal ${full(P.sums.calls)} calls booked</small></h2></div><button type="button" class="cp-btn" aria-expanded="${open}">${open ? 'Fold' : 'Open the plan'}</button></header>
      ${open ? `<nav class="pp-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" data-pt="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${esc(l)}${k === 'setup' && todo ? ` <i>${todo}</i>` : ''}</button>`).join('')}</nav><div class="pp-body">${body}</div>` : ''}
    </section>`;
  }
  const redraw = () => { const el = document.getElementById('cpplan'); if (el && LAST) el.outerHTML = html(LAST); };
  document.addEventListener('click', e => {
    const t = e.target.closest('#cpplan [data-pt]'); if (t) { put('cp-plan-tab', t.dataset.pt); put('cp-plan-open', '1'); return redraw(); }
    const f = e.target.closest('#cpplan [data-pfold]'); if (f && !e.target.closest('a')) { put('cp-plan-open', get('cp-plan-open', '1') === '1' ? '0' : '1'); return redraw(); }
  });
  window.CPPlan = { html };
})();
