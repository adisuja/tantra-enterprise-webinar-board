"""Calendar invites for the 17 Dec webinar: the A/B campaign tracker on the funnel map.

Reads the campaign log of the 17 Dec run (/tmp/cp11/pers4/, local to the Mac that ran it) and the live
counts from the Tantra API, then writes src/invites_dec17.js (the map's "Invites 17 Dec" tab, /#v=invites).
Real prospect samples show first name, company and the invite text only: no emails, ref codes hidden, links inert. Run: python3 tools/invites_dec17.py, then python3 build.py and deploy.
"""
import datetime as dt, html, io, json, contextlib, re, sys, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, '/tmp/cp11/pers4'); sys.path.insert(0, '/tmp/cp11/review')
with contextlib.redirect_stdout(io.StringIO()):
    import launch as L
    import build_v4 as B

TYPE = {'A': 'Cold template', 'B': 'Warm', 'C': 'Cold AI line'}
SHARE = {'1': 'Control, 70%', '2': 'Challenger, 15%', '3': 'Challenger, 15%'}
DAY = {'D1': ('Mon 14 Dec', 'started Sun 13 Dec, 5:42 PM ET'), 'D2': ('Tue 15 Dec', '8:00 AM ET'),
       'D3': ('Wed 16 Dec', '8:00 AM ET'), 'D4': ('Thu 17 Dec', '5:00 AM ET')}
SENT_BEFORE = 40000  # US1 to US4, 11 and 12 Dec, completed


def esc(s): return html.escape(str(s), quote=True)


def counts(cid):
    s = L.req('GET', f'/campaigns/{cid}/status'); p = L.req('GET', f'/campaigns/{cid}/progress')
    c = s.get('counts') or {}
    return {'status': s.get('status'), 'paused': s.get('isPaused'), 'people': p.get('totalRecipients', 0),
            'sent': c.get('invited', 0), 'yes': c.get('accepted', 0), 'maybe': c.get('tentative', 0),
            'no': c.get('declined', 0), 'failed': c.get('failed', 0), 'waiting': p.get('setupPending', 0)}


made = json.load(open('/tmp/cp11/pers4/campaigns.json'))
rows = []
for k, v in made.items():
    if not v.get('ab_name'): continue
    var, d, ph = k.split()
    rows.append(dict(key=k, var=var, day=d, batch=ph, name=v['ab_name'], code=L.CODE[var], **counts(v['_id'])))
rows.sort(key=lambda r: (r['day'], r['var'], r['batch']))
now = dt.datetime.now(dt.timezone.utc)
asof = now.strftime('%a %d %b %Y, %H:%M UTC')
T = {x: sum(r[x] for r in rows) for x in ('people', 'sent', 'yes', 'maybe', 'no', 'failed', 'waiting')}


def rate(a, b): return f'{100 * a / b:.2f}%' if b else 'none yet'


def num(n): return f'{n:,}'


# per variant roll-up
var_rows = []
for var in sorted({r['var'] for r in rows}):
    rs = [r for r in rows if r['var'] == var]
    s = {x: sum(r[x] for r in rs) for x in ('people', 'sent', 'yes', 'maybe', 'no')}
    var_rows.append((var, s))

kpi = f'''<div class="ab">
<div><b>{num(T['people'] + SENT_BEFORE)}</b>invites planned for 17 Dec (target 230,000)</div>
<div><b>{num(SENT_BEFORE + T['sent'])}</b>sent so far ({num(SENT_BEFORE)} in US1 to US4, {num(T['sent'])} this week)</div>
<div><b>{num(T['waiting'])}</b>due now and still waiting to send</div>
<div><b>{num(T['yes'])} / {num(T['maybe'])} / {num(T['no'])}</b>Yes / Maybe / No this week</div>
</div>'''

key = '''<h2 class="sec">How the campaigns are named</h2>
<p class="muted" style="margin:-4px 0 12px">Every campaign in Tantra Outreach follows one pattern, so any result maps to one test, one variant and one day:</p>
<p><code class="id">Dec17 | AB Test C Cold AI line | C1 control 70% | D1 Mon 14 Dec | P2 | link dec17-c4</code></p>
<div class="tw"><table><thead><tr><th>Part</th><th>Meaning</th></tr></thead><tbody>
<tr><td><b>AB Test A / B / C</b></td><td>A: cold prospects, template opening line. B: warm prospects (registered or said yes or maybe before). C: cold prospects with a line written for them from their website.</td></tr>
<tr><td><b>Variant 1 / 2 / 3</b></td><td>1 is the control (70% of that test). 2 and 3 are challengers (15% each), with a different title and opening. People are split at random by a fixed hash, so the split is fair.</td></tr>
<tr><td><b>D1 to D4</b></td><td>The send day. D1 Mon 14 Dec, D2 Tue 15 Dec, D3 Wed 16 Dec, D4 Thu 17 Dec (the morning of the webinar).</td></tr>
<tr><td><b>P1 / P2</b></td><td>The build batch. P1: people with no website text (template lines) and warm people. P2: people with website text (AI lines where they fit).</td></tr>
<tr><td><b>link dec17-c…</b></td><td>The tracked register link in that variant, on go.growthclubbuilds.com. Clicks on it count for that variant only. The share link adds -team and each person's own ref code.</td></tr>
</tbody></table></div>
<p class="muted">Test campaigns sent only to Adithya's inbox are named <code class="id">Dec17 | TEST ONLY | …</code> and are left out of every count here.</p>'''

vt = '<h2 class="sec">Results by variant</h2><div class="tw"><table><thead><tr><th>Variant</th><th>Test</th><th>Share</th><th>Title in the invite</th><th>Link</th><th>People</th><th>Sent</th><th>Yes</th><th>Maybe</th><th>No</th><th>Yes + Maybe rate</th></tr></thead><tbody>'
for var, s in var_rows:
    vt += (f'<tr><td><b>{var}</b></td><td>{esc(TYPE[var[0]])}</td><td>{esc(SHARE[var[1]])}</td><td>{esc(B.V[var]["summary"])}</td>'
           f'<td><code class="id">dec17-{L.CODE[var]}</code></td><td>{num(s["people"])}</td><td>{num(s["sent"])}</td><td>{num(s["yes"])}</td>'
           f'<td>{num(s["maybe"])}</td><td>{num(s["no"])}</td><td>{rate(s["yes"] + s["maybe"], s["sent"])}</td></tr>')
vt += '</tbody></table></div>'

ct = '<h2 class="sec">Every campaign</h2><div class="tw"><table><thead><tr><th>Campaign name in Tantra</th><th>Sends</th><th>State</th><th>People</th><th>Sent</th><th>Waiting</th><th>Yes</th><th>Maybe</th><th>No</th></tr></thead><tbody>'
for r in rows:
    state = 'Paused' if r['paused'] else ('Live' if r['status'] == 'active' else str(r['status']).title())
    cls = 'st-done' if state == 'Live' else 'st-blocked'
    ct += (f'<tr><td><b>{esc(r["name"])}</b></td><td>{esc(DAY[r["day"]][0])}, {esc(DAY[r["day"]][1])}</td><td><span class="st {cls}">{state}</span></td>'
           f'<td>{num(r["people"])}</td><td>{num(r["sent"])}</td><td>{num(r["waiting"])}</td><td>{num(r["yes"])}</td><td>{num(r["maybe"])}</td><td>{num(r["no"])}</td></tr>')
ct += (f'<tr><td><b>Webinar 17 Dec · US1 to US4 (earlier copy)</b></td><td>Fri 11 and Sat 12 Dec</td><td><span class="st st-done">Done</span></td>'
       f'<td>{num(SENT_BEFORE)}</td><td>{num(SENT_BEFORE)}</td><td>0</td><td colspan="3" class="muted">In Tantra Outreach</td></tr>')
ct += '</tbody></table></div>'

def inert(h, ref=None):
    """Links shown on the map must not count as clicks: anchors become plain styled text, ref codes are hidden."""
    if ref: h = h.replace(ref, '••••••')
    return re.sub(r'<a [^>]*>(.*?)</a>', r'<span class="ilk">\1</span>', h, flags=re.S)


def nice_co(co):
    return bool(co) and (' ' in co or any(c.isupper() for c in co[1:]))


def real_samples(var, n=3):
    """Real prospects of this variant: the invites already sent (read back from the engine) first, then invites
    rendered from the prospect's own saved fields, exactly as the engine fills them on the send day."""
    out = []
    keys = [k for k, v in made.items() if v.get('ab_name') and k.split()[0] == var]
    for k in sorted(keys, key=lambda k: k.split()[1]):
        c = L.req('GET', f"/campaigns/{made[k]['_id']}"); c = c.get('campaign', c)
        for e in (c.get('smartCalendarEvents') or []):
            if len(out) >= n or not e.get('processedContactIds'): continue
            ct = L.req('GET', f"/contacts/{e['processedContactIds'][0]}")
            if not (ct.get('firstName') and nice_co(ct.get('company'))): continue
            out.append(dict(first=ct['firstName'], co=ct['company'], how='Sent ' + e['createdAt'][:10],
                            summary=e.get('summary', ''), html=inert(e.get('description', ''), (ct.get('custom') or {}).get('ref'))))
    groups = {}
    for f in ('groupsP1.json', 'groupsP2.json'):
        groups.update(json.load(open(f'/tmp/cp11/pers4/{f}')))
    for k in sorted(g for g in groups if g.split()[0] == var):
        for r in groups[k]:
            if len(out) >= n: break
            cu = r.get('custom') or {}
            if not (r.get('firstName') and nice_co(r.get('company')) and (var[0] != 'C' or cu.get('ai_line'))): continue
            if any(o['first'] == r['firstName'] for o in out): continue
            d = L.desc_for(var).replace('{{custom.hook}}', cu.get('hook', '')).replace('{{custom.ai_line}}', cu.get('ai_line', '')).replace('{{custom.ref}}', cu['ref'])
            out.append(dict(first=r['firstName'], co=r['company'], how=f'Sends {DAY[k.split()[1]][0]}',
                            summary=B.V[var]['summary'], html=inert(d, cu['ref'])))
    return out


FILL = {'A': ('{{custom.hook}}', 'The opening line: a template sentence with the person\'s first name and company.'),
        'B': ('{{custom.hook}}', 'The opening line: says how they know us (registered before, or said yes or maybe to an earlier invite).'),
        'C': ('{{custom.ai_line}}', 'The opening line: written for this person from their own website, then one line on how AI can run it for them.')}
cards = ('<h2 class="sec">What each variant says</h2><p class="muted" style="margin:-4px 0 12px">Left: the variant as it is set up in the campaign, with the one line that changes per person marked. '
         'Right: the same invite for real prospects in that variant, as it was sent or as it will be sent. Links here are shown as text, so looking at this tab never counts as a click.</p>')
for var in sorted(B.V):
    field, what = FILL[var[0]]
    tpl = inert(L.desc_for(var)).replace(field, f'<span class="ifill">{esc(field)}</span><span class="ifill-note">{esc(what)}</span>').replace('{{custom.ref}}', '{{custom.ref}}')
    sm = real_samples(var)
    right = ''.join(
        f'<details class="isample"{" open" if i == 0 else ""}><summary><b>{esc(x["first"])}</b>, {esc(x["co"])} <span class="muted">· {esc(x["how"])}</span></summary>'
        f'<div class="ititle">{esc(x["summary"])}</div><div class="ibody">{x["html"]}</div></details>' for i, x in enumerate(sm))
    cards += (f'<div class="ivar"><div class="ivar-h"><b>{var}</b> · {esc(TYPE[var[0]])} · {esc(SHARE[var[1]])} · register link <code class="id">dec17-{L.CODE[var]}</code></div>'
              f'<div class="igrid"><div class="icol"><div class="icol-h">The variation</div><div class="ititle">{esc(B.V[var]["summary"])}</div><div class="ibody">{tpl}</div></div>'
              f'<div class="icol"><div class="icol-h">Real prospects ({len(sm)})</div>{right}</div></div></div>')

checks = f'''<h2 class="sec">Checks</h2><div class="tw"><table><thead><tr><th>Check</th><th>Result</th></tr></thead><tbody>
<tr><td><b>Every sent invite read back</b> against the person it went to: opening line, AI line, ref code, register link, no blank fields, no dashes, nobody twice</td><td><span class="st st-done">70 of 70 correct</span> (14 Dec)</td></tr>
<tr><td><b>Every prospect in a campaign</b></td><td><span class="st st-done">196,653 of 196,653</span>; the engine kept {num(T['people'])} (it drops duplicates and unsubscribes)</td></tr>
<tr><td><b>Sending engine</b></td><td><span class="st {'st-done' if T['sent'] > 70 else 'st-blocked'}">{'Sending' if T['sent'] > 70 else 'Stalled since Sun 13 Dec, 5:52 PM ET'}</span> {'' if T['sent'] > 70 else 'Every campaign is live, but the engine has set up no new invite since then, including a one-person test. Being checked.'}</td></tr>
</tbody></table></div>'''

frag = (f'<h2 class="sec">Calendar invites for Thursday 17 Dec</h2><p class="muted" style="margin:-4px 0 12px">Live counts from Tantra Outreach on <b>{esc(asof)}</b>. '
        f'Link to this tab: <a href="/#v=invites">tantra-funnel-map.growthcluborg.workers.dev/#v=invites</a></p>'
        + kpi + vt + ct + key + cards + checks)
for bad in ('—', '–'):
    if bad in frag: raise SystemExit(f'dash {bad!r} in the invites page')
(HERE / 'src/invites_dec17.js').write_text('export const INVITES_HTML = ' + json.dumps(frag) + ';\n')
print('written', asof, T)
