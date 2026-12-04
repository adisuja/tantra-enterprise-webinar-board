#!/usr/bin/env python3
"""Builds the bonus site (served by worker/, behind the TANTRA password) into site/.

  /             hub: the two books
  /playbook/    The $1MN+ B2B RevOps Playbook (content/playbook/*.md)
  /library/     The $1MN+ AI Funnel Prompt Library: templates (from _work/anon, the anonymised elements) + data.json
  /prompts/     setup prompt and every element prompt (content/prompts/*.md)

Content syntax (content/playbook/*.md): front matter (id, nav, part), markdown, plus
  @@task <num> | <title> | <time> | <tool>   ...   @@end      a task card (reference task-card anatomy)
  @@funnel <id>[,<id>]   ...   @@end                           shown only for those funnel types (switcher at top)
  @@examples <type>[,<type>]                                   links into the library for those element types
  ```prompt <title>   ...   ```                                a copyable prompt box ([FILL: ...] highlighted)
usage: python3 build.py            (writes site/; does not deploy; see publish.sh)
"""
import html, json, pathlib, re, time, shutil
import markdown

HERE = pathlib.Path(__file__).parent
SITE, SRC, CONTENT = HERE / 'site', HERE / 'src', HERE / 'content'
ANON = HERE / '_work' / 'anon'
DATA_SNAPSHOT = HERE / 'private' / 'library.json'   # committed, anonymised; used when _work/ is absent
V = str(int(time.time()))
FUNNELS = [
    ('webinar', 'Webinar'), ('workshop', 'Workshop'), ('rsp', 'Reverse Squeeze Page'), ('call', 'Book a Call'),
    ('challenge', 'Challenge'), ('community', 'Community'), ('social', 'Social Following'), ('launch', 'Product Launch'),
]
FN = dict(FUNNELS)
DASH = re.compile('[–—]')

def md(text):
    return markdown.markdown(text, extensions=['tables', 'sane_lists', 'attr_list'])

def esc(s):
    return html.escape(str(s), quote=True)

def prompt_box(title, body):
    b = re.sub(r'(\[FILL:[^\]]*\])', r'<span class="fill">\1</span>', esc(body.strip('\n')))
    return (f'<div class="prompt"><div class="prompt__head"><span class="prompt__label">{esc(title or "Prompt")}</span>'
            f'<button class="btn btn--sm" data-copy-pre>Copy prompt</button></div><pre>{b}</pre></div>')

# ---------------------------------------------------------------- playbook

def parse_front(text):
    m = re.match(r'---\n(.*?)\n---\n', text, re.S)
    meta = dict(l.split(':', 1) for l in m.group(1).splitlines()) if m else {}
    return {k.strip(): v.strip() for k, v in meta.items()}, text[m.end():] if m else text

def render_blocks(lines, ctx):
    """Render a list of lines with @@ blocks and ```prompt fences into HTML."""
    out, buf, i = [], [], 0
    def flush():
        if buf:
            out.append(md('\n'.join(buf))); buf.clear()
    while i < len(lines):
        ln = lines[i]
        if ln.startswith('```prompt'):
            flush(); title = ln[len('```prompt'):].strip(); j = i + 1
            while not lines[j].startswith('```'): j += 1
            out.append(prompt_box(title, '\n'.join(lines[i + 1:j]))); i = j + 1; continue
        if ln.startswith('@@examples'):
            flush(); spec, _, label = ln.split(None, 1)[1].partition('|')
            types = [t.strip() for t in spec.split(',') if t.strip() in ctx['present']]
            if not types: i += 1; continue
            links = ''.join(f'<a class="exlink" href="../library/#t={t}">{esc(ctx["types"].get(t, t.replace("_", " ").title()))}</a>' for t in types)
            out.append(f'<p class="exrow"><span>{esc(label.strip() or "Real examples in the library:")}</span>{links}</p>'); i += 1; continue
        if ln.startswith('@@task') or ln.startswith('@@funnel'):
            flush(); depth, j = 1, i + 1
            while depth:
                if lines[j].startswith('@@task') or lines[j].startswith('@@funnel'): depth += 1
                elif lines[j].strip() == '@@end': depth -= 1
                j += 1
            inner = render_blocks(lines[i + 1:j - 1], ctx)
            if ln.startswith('@@funnel'):
                ids = [x.strip() for x in ln.split(None, 1)[1].split(',')]
                tag = ' · '.join(FN[x] for x in ids)
                out.append(f'<div class="fv" data-funnels="{" ".join(ids)}"><p class="fv__tag">For the {esc(tag)} funnel</p>{inner}</div>')
            else:
                num, title, t, tool = [x.strip() for x in (ln[len('@@task'):].split('|') + ['', '', ''])[:4]]
                tid = f'task-{ctx["ch"]}-' + num.replace('.', '-')
                ctx['tasks'].append((num, title, tid))
                meta = ''.join(f'<span><i>{k}</i>{esc(v)}</span>' for k, v in (('Time', t), ('Tool', tool)) if v)
                out.append(f'<article class="tk" id="{tid}"><header class="tk__h"><p class="tk__n">Task {esc(num)}</p><h3>{esc(title)}</h3>'
                           f'<div class="tk__meta">{meta}</div></header><div class="tk__b">{inner}</div></article>')
            i = j; continue
        buf.append(ln); i += 1
    flush()
    return '\n'.join(out)

def build_playbook(types, present):
    chapters = []
    for f in sorted((CONTENT / 'playbook').glob('*.md')):
        meta, body = parse_front(f.read_text())
        ctx = {'types': types, 'tasks': [], 'ch': meta.get('id', f.stem), 'present': present}
        h = render_blocks(body.split('\n'), ctx)
        chapters.append({**meta, 'html': h, 'tasks': ctx['tasks']})
    nav, parts, last = [], [], None
    for c in chapters:
        if c.get('part') != last:
            nav.append(f'<p class="toc__part">{esc(c.get("part", ""))}</p>'); last = c.get('part')
        tasks = ''.join(f'<li><a href="#{tid}"><b>{esc(n)}</b> {esc(t)}</a></li>' for n, t, tid in c['tasks'])
        sub = (f'<button class="toc__more" aria-expanded="false">+ {len(c["tasks"])} tasks</button><ol class="toc__tasks">{tasks}</ol>') if c['tasks'] else ''
        nav.append(f'<div class="toc__ch"><a href="#{c["id"]}" data-ch="{c["id"]}">{esc(c["nav"])}</a>{sub}</div>')
        fl = f' data-funnels="{esc(c["funnels"])}"' if c.get('funnels') else ''
        parts.append(f'<section class="ch" id="{c["id"]}"{fl}>{c["html"]}</section>')
    switch = ''.join(f'<button class="fsw__b" data-f="{k}" aria-pressed="false">{esc(n)}</button>' for k, n in FUNNELS)
    n_tasks = sum(len(c['tasks']) for c in chapters)
    body = f'''<div class="pb">
  <aside class="toc" aria-label="Playbook contents"><button class="btn toc__toggle" aria-expanded="false">Contents</button><nav class="toc__body"><p class="toc__h">Playbook</p>{''.join(nav)}</nav></aside>
  <main id="main" class="pb__main">
    <div class="fsw" role="group" aria-label="Your funnel"><span class="fsw__l">Your funnel</span><div class="fsw__opts">{switch}</div></div>
    {''.join(parts)}
  </main>
</div>'''
    return page('The $1MN+ B2B RevOps Playbook', 'playbook', body, css=['playbook.css'], js=['playbook.js'], extra=f' data-tasks="{n_tasks}"'), n_tasks

# ---------------------------------------------------------------- library

CATEGORIES = [
    ('foundation', 'Foundations'), ('traffic', 'Stage 1: Traffic Generation Engine'), ('landing', 'Stage 2: Landing and Registration'),
    ('nurture', 'Stage 3: Multi-Channel Nurture'), ('conversion', 'Stage 4: Conversion Mechanism'),
    ('sales', 'Stage 5: Revenue Engine'), ('growth', 'Stage 6: Long-Term Nurture Engine'),
]
# id: (category, name, description, playbook anchor, task number, task title, funnel to open the playbook on)
TYPES = {
    'brand_offer': ('foundation', 'Company, Offer and Brand Voice', 'The company overview, the offer, the positioning and the brand voice every other element is written from, as one document per brand.', 'task-decisions-1-02', '1.02', 'Name your method, set your voice and list your proof', ''),
    'icp': ('foundation', 'Ideal Customer Profile and Targeting', 'Who the funnel is for: the accounts, the buyer persona, and the exact list filters and job titles.', 'task-decisions-1-04', '1.04', 'Define the buyer persona from real customers', ''),
    'event_titles': ('foundation', 'Event Titles', 'Tested titles for the session, workshop or video.', 'task-decisions-1-07', '1.07', 'Set the date and write the event line', ''),
    'cold_email': ('traffic', 'Cold Email Sequences', 'Multi-step cold email threads that invite named buyers.', 'task-traffic-2-01', '2.01', 'Write the cold email thread', ''),
    'calendar_invite': ('traffic', 'Cold Calendar Invites', 'Invite titles and descriptions that land in a prospect calendar.', 'task-traffic-2-02', '2.02', 'Write the cold calendar invite', ''),
    'linkedin_outreach': ('traffic', 'LinkedIn Outreach Sequences', 'Connection notes and the messages that follow acceptance.', 'task-traffic-2-03', '2.03', 'Write the LinkedIn outreach sequence', ''),
    'linkedin_profile': ('traffic', 'LinkedIn Profile Branding', 'Headlines, about sections and banner copy for the people who send outreach.', 'task-traffic-2-04', '2.04', 'Brand the sender profiles', ''),
    'event_page': ('traffic', 'Event Pages', 'The event listing on LinkedIn and on the webinar platform.', 'task-traffic-2-05', '2.05', 'Publish the event pages', ''),
    'ads': ('traffic', 'Ads and Ad Plans', 'Paid ad copy and the campaign plan behind it.', 'task-traffic-2-06', '2.06', 'Write and launch two ads', ''),
    'social_posts': ('traffic', 'LinkedIn Posts', 'Posts that teach, build trust and promote the event.', 'task-traffic-2-07', '2.07', 'Set up your content engine', ''),
    'lead_magnet': ('traffic', 'Lead Magnets and Giveaways', 'Free resources that earn a registration, a follow or an email.', 'task-conversion-social-5-03', '5.03', 'Offer one free resource that collects the email', 'social'),
    'landing_page': ('landing', 'Landing Pages', 'Long-form landing pages and their parts: registration pages, a thank-you page and a lead gen form.', 'task-landing-3-01', '3.01', 'Build the landing page in nine blocks', ''),
    'proof': ('landing', 'Testimonials and Case Studies', 'Client proof used on pages, in emails and in the session.', 'task-landing-3-01', '3.01', 'Build the landing page in nine blocks', ''),
    'confirmation': ('nurture', 'Confirmation Messages', 'The message that lands the moment someone signs up.', 'task-nurture-4-01', '4.01', 'Write the confirmation message', ''),
    'reminders': ('nurture', 'Reminders and Promotion', 'Email and WhatsApp reminders that get registrants to show up, and promotion emails to your own list.', 'task-nurture-4-02', '4.02', 'Write the reminder sequence', ''),
    'session': ('conversion', 'Session Outlines and Scripts', 'The structure and talk track of the live session.', 'task-conversion-webinar-5-01', '5.01', 'Write the session story', 'webinar'),
    'deck': ('conversion', 'Deck Outlines', 'Slide-by-slide decks, bonus slides and holding slides.', 'task-conversion-webinar-5-02', '5.02', 'Build the deck', 'webinar'),
    'live_engagement': ('conversion', 'Live Engagement: Polls, Chat, DMs and Q&A', 'Everything that keeps the room talking and surfaces buyers during the session.', 'task-conversion-webinar-5-03', '5.03', 'Write the run of show, polls, chat prompts and DMs', 'webinar'),
    'vsl': ('conversion', 'Video Sales Letter Scripts', 'Video-first scripts for a reverse squeeze page: teach first, then ask.', 'task-conversion-rsp-5-01', '5.01', 'Write the video sales letter script', 'rsp'),
    'event_followup': ('sales', 'Attendee and No-Show Follow-Ups', 'What attendees, no-shows and replay viewers receive after the session.', 'task-close-6-01', '6.01', 'Follow up attendees and no-shows', ''),
    'call_followup': ('sales', 'Sales Call Reminders and Follow-Ups', 'The messages around a booked sales call.', 'task-close-6-03', '6.03', 'Put a clock on every pipeline stage', ''),
    'offer_emails': ('sales', 'Offer, Cohort and Downsell Emails', 'Emails that sell the offer, a cohort seat or a lighter version.', 'task-conversion-launch-5-03', '5.03', 'Open the cart and close it on time', 'launch'),
    'newsletter': ('growth', 'Newsletters', 'The weekly letter that keeps every non-buyer warm for a year.', 'task-growth-7-01', '7.01', 'Write the welcome series that teaches your method', ''),
    'reengagement': ('growth', 'Re-Engagement and Remarketing', 'Emails that bring back past registrants, old leads and lost deals.', 'task-growth-7-03', '7.03', 'Reactivate the old list', ''),
}
DASH_FIX = [(re.compile(r'(?<=\d)\s?[–—]\s?(?=\d)'), ' to '), (re.compile(r'\s+[–—]\s+'), ', '), (re.compile('[–—]'), ', ')]
CLEAN = HERE / '_work' / 'clean'

def undash(o):
    if isinstance(o, dict): return {k: undash(v) for k, v in o.items()}
    if isinstance(o, list): return [undash(x) for x in o]
    if isinstance(o, str):
        for rx, rep in DASH_FIX: o = rx.sub(rep, o)
        return re.sub(r'\n{3,}', '\n\n', re.sub(r'[ \t]+\n', '\n', o)).strip() if '\n' in o else o.strip()
    return o

def offer_group(t):
    t = t.lower()
    if 'software' in t: return 'Software + Service' if any(w in t for w in ('service', 'implementation', 'pilot', 'done')) else 'Software'
    if any(w in t for w in ('training', 'programme', 'program', 'course', 'certification')): return 'Training Programme'
    if 'consult' in t or 'coaching' in t: return 'Consulting'
    return 'Done-for-You Service'

# One document per brand for these types (Adi, 2026-11-08): ICP, persona, targeting and job titles are one thing;
# company overview, offer, positioning and brand voice are one thing.
SINGLE = {
    'icp': ('Ideal Customer Profile and Targeting', ['Ideal customer profile', 'Buyer persona', 'Targeting criteria', 'Job titles']),
    'brand_offer': ('Company, Offer and Brand Voice', ['Company overview', 'Offer', 'Positioning', 'Brand voice']),
}

def merge_single(elements, brands):
    out, groups = [], {}
    for e in elements:
        if e['type'] in SINGLE: groups.setdefault((e['type'], e['brand']), []).append(e)
        else: out.append(e)
    for (t, b), els in groups.items():
        name, order = SINGLE[t]
        els.sort(key=lambda e: order.index(e['subtype']) if e['subtype'] in order else 9)
        parts, seen = [], set()
        for e in els:
            for v in e['versions'][:1]:
                for p in v['parts']:
                    lab = e['subtype'] + (': ' + p['label'] if p.get('label') and p['label'].lower() != e['subtype'].lower() else '')
                    if lab.lower() in seen: lab = f"{lab} ({e['title']})"
                    seen.add(lab.lower())
                    if any(p['body'].strip() == q['body'].strip() for q in parts): continue
                    parts.append({**p, 'label': lab})
        niche = brands[b].get('niche') or brands[b].get('label', '')
        sl = list(dict.fromkeys(e['subtype'] for e in els if e['subtype']))
        subs = ', '.join(sl)
        said = (', '.join(sl[:-1]) + ' and ' + sl[-1]) if len(sl) > 1 else (sl[0] if sl else name)
        art = 'an' if niche[:1].lower() in 'aeiou' else 'a'
        media = [m for e in els for m in e.get('media', [])]
        out.append({**({'media': media} if media else {}), 'id': els[0]['id'], 'brand': b, 'type': t, 'subtype': subs, 'title': f'{name}: {niche}'[:90],
                    'context': f'One document holding the {said.lower()} for {art} {niche} brand.', 'funnel': 'any', 'versions': [{'label': '', 'parts': parts}]})
    return out

MEDIA_MAP = HERE / '_work' / 'media' / 'media_map.json'

def library_data():
    mm = json.loads(MEDIA_MAP.read_text()) if MEDIA_MAP.exists() else {'attach': {}, 'elements': [], 'pages': []}
    if not CLEAN.exists():
        return json.loads(DATA_SNAPSHOT.read_text())
    brands, elements, codes = {}, [], {}
    for d in sorted(p for p in CLEAN.iterdir() if p.is_dir()):
        src = ANON / d.name / '_brand.json'
        b = json.loads(src.read_text()) if src.exists() else {}
        code = 'b' + str(len(brands) + 1)
        label = b.get('label', '')
        brands[code] = {'label': label, 'industry': b.get('industry', ''), 'niche': label.split(' · ', 1)[-1] if ' · ' in label else b.get('niche', ''),
                        'offer_type': offer_group(b.get('offer_type', '')), 'audience': b.get('audience', '')}
        for f in sorted(d.glob('*.json')):
            if f.name.startswith('_'): continue
            el = json.loads(f.read_text())
            if el.get('type') not in TYPES or not el.get('versions'): continue
            versions = [{'label': v.get('label', ''), 'parts': [{k: (re.sub(r'(^|:\s*)Section:\s*', r'\1', p[k]) if k == 'label' else p[k]) for k in ('label', 'subject', 'preheader', 'body', 'cta') if p.get(k)} for p in v.get('parts', []) if p.get('body')]} for v in el['versions']]
            versions = [v for v in versions if v['parts']]
            media = mm['attach'].get(f'{d.name}/{f.name}', [])
            if not versions and not media: continue
            keep = {'id': f'{code}-{len(elements) + 1}', 'brand': code, 'type': el['type'], 'subtype': el.get('subtype', ''), 'title': el.get('title', ''),
                    'context': el.get('context', ''), 'funnel': el.get('funnel', ''), 'versions': versions}
            if media: keep['media'] = media
            elements.append(undash(keep))
        codes[d.name] = code
    for g in mm['elements'] + mm['pages']:   # media-only elements and live page captures
        if g.get('type') not in TYPES or g.get('brand') not in codes: continue
        e = {'id': f"{codes[g['brand']]}-{len(elements) + 1}", 'brand': codes[g['brand']], 'type': g['type'], 'subtype': g.get('subtype', ''),
             'title': g.get('title', ''), 'context': g.get('context', ''), 'funnel': 'any', 'versions': []}
        if g.get('media'): e['media'] = g['media']
        if g.get('page'): e['page'] = g['page']
        elements.append(undash(e))
    elements = merge_single(elements, brands)
    order = {t: i for i, t in enumerate(TYPES)}
    elements.sort(key=lambda e: (order[e['type']], 0 if e.get('page') else 1, e['subtype'], e['brand']))
    industries = sorted({b['industry'] for b in brands.values() if b.get('industry')})
    offers = sorted({b['offer_type'] for b in brands.values() if b.get('offer_type')})
    present = {e['type'] for e in elements}
    cats = [{'id': c, 'name': n, 'types': [{'id': t, 'name': v[1], 'desc': v[2], 'task': v[3], 'taskNum': v[4], 'taskTitle': v[5], 'funnel': v[6], 'funnelName': FN.get(v[6], '')} for t, v in TYPES.items() if v[0] == c and t in present]} for c, n in CATEGORIES]
    data = {'brands': undash(brands), 'elements': elements, 'categories': [c for c in cats if c['types']], 'industries': industries, 'offers': offers}
    DATA_SNAPSHOT.parent.mkdir(exist_ok=True)
    DATA_SNAPSHOT.write_text(json.dumps(data, ensure_ascii=False))
    return data

def load_prompts():
    """content/prompts/setup.md is the setup prompt; content/prompts/types.md holds '## <type_id> | <name>' sections."""
    setup = (CONTENT / 'prompts' / 'setup.md').read_text().strip() if (CONTENT / 'prompts' / 'setup.md').exists() else ''
    types = {}
    for f in sorted((CONTENT / 'prompts' / 'types').glob('*.md')):   # one file per element type: first line '# <name>'
        head, _, body = f.read_text().partition('\n')
        types[f.stem] = {'name': head.lstrip('# ').strip(), 'prompt': body.strip()}
    if types: return {'setup': setup, 'types': types}
    p = CONTENT / 'prompts' / 'types.md'
    if p.exists():
        for blk in re.split(r'^## ', p.read_text(), flags=re.M)[1:]:
            head, _, body = blk.partition('\n')
            tid, _, name = head.partition('|')
            types[tid.strip()] = {'name': name.strip() or TYPES.get(tid.strip(), ('', tid))[1], 'prompt': body.strip()}
    return {'setup': setup, 'types': types}

# ---------------------------------------------------------------- shell

NAV = [('/', 'hub', 'Bonuses'), ('/playbook/', 'playbook', 'Playbook'), ('/library/', 'library', 'Template Library'), ('/prompts/', 'prompts', 'AI Prompts')]

def page(title, key, body, css=(), js=(), extra=''):
    nav = ''.join(f'<a href="{h}"{" aria-current=page" if k == key else ""}{f" data-t-cta=bonus_{k}" if k != "hub" else ""}>{esc(n)}</a>' for h, k, n in NAV)
    name = {'hub': 'Your Webinar Bonuses', 'playbook': 'The B2B RevOps Playbook', 'library': 'The AI Funnel Prompt Library', 'prompts': 'The AI Funnel Prompt Library', 'gib': 'Get it built for you'}[key]
    links = ''.join(f'<link rel="stylesheet" href="/assets/{c}?v={V}">' for c in ('base.css', *css))
    scripts = ''.join(f'<script src="/assets/{j}?v={V}" defer></script>' for j in ('common.js', *js))
    out = f'''<!doctype html>
<html lang="en" data-v="{V}"{extra}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>{esc(title)} · Tantra</title><link rel="icon" href="/assets/img/tantra-favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
{links}{scripts}{CRM_TRACKER}</head>
<body class="is-{key}"><a class="skip" href="#main">Skip to content</a>
<header class="bar"><div class="bar__in"><a class="brand" href="/"><img class="m" src="/assets/img/tantra-mark-ink.png" alt="" width="45" height="30"><img class="w" src="/assets/img/tantra-word-ink.png" alt="Tantra" height="13"><span class="brand__sep"></span><span class="brand__name">{esc(name)}</span></a><nav class="bar__nav" aria-label="Bonuses">{nav}</nav></div><div class="progress"></div></header>
{body}
<div class="toast" role="status" aria-live="polite"></div>
{promo_bar()}
</body></html>'''
    if DASH.search(out):
        raise SystemExit(f'em or en dash found in {key}: ' + out[max(0, DASH.search(out).start() - 80):DASH.search(out).start() + 20])
    return out

# Bonus 04 (Adi 2026-11-12, round 2): the 72-hour Tantra engine offer, built as a product showcase. A live countdown to the
# second; the channels with their real logos (iconify "logos" set, CC0, and vscode-icons for Outlook, in src/brands/);
# the webinar follow-up flow (the CRM's own webinar sequences); a custom sequence; a full cold calendar invite; and the
# three Tantra plans. Deadline, code and prices come from the funnel config so the hub and /tantra-plans/ always agree.
# After the deadline the block stays; only the Pro discount (price, code, countdown) goes (?state=expired shows that state).
TP = json.loads((HERE.parent / '_shared' / 'funnel-config.json').read_text())['tantra_plans']
# Every offer link is a CRM tracked short link from funnel-config.json > tantra_plans.bonus_links (never a URL written here).
# The personal calculator link (#p=...) is never shortened.
BL = TP['bonus_links']
# Tantra CRM tracking (Adi 2026-11-12, card 69): visits and data-t-cta clicks on the hub, /playbook/, /library/ and /prompts/.
CRM_TRACKER = '<script src="https://crm-api.usetantra.com/t.js" data-brand-id="br_4179a834bb2a4b68be75" data-environment="production" data-page-id="tew-bonuses" async></script>'
BRANDS = {p.stem: 'data:image/svg+xml;base64,' + __import__('base64').b64encode(p.read_bytes()).decode() for p in (SRC / 'brands').glob('*.svg')}

def brand(name, alt, size=22):
    return f'<img class="bl" src="{BRANDS[name]}" alt="{esc(alt)}" width="{size}" height="{size}">'

def promo_bar():
    """Adi 2026-11-27: pricing removed from the bonus pages, so the sticky price/countdown bar is gone too."""
    return ''
    pro = TP['pro']
    code = TP.get('coupon_code') or ''
    cta = BL['pro_trial']
    return f"""<aside class="pbar" id="pbar" data-deadline="{TP['deadline_utc']}" aria-label="Webinar offer" hidden>
  <div class="pbar__in">
    <span class="pbar__tag">Webinar offer</span>
    <div class="pbar__cd" aria-label="Time left"><span><b data-p="d">03</b><i>d</i></span><span><b data-p="h">00</b><i>h</i></span><span><b data-p="m">00</b><i>m</i></span><span><b data-p="s">00</b><i>s</i></span></div>
    <p class="pbar__deal"><b>Tantra Pro ${pro['price_usd']}</b> <span>a month for the first 3 months, then ${pro['list_usd']}</span></p>
    {f'<p class="pbar__code"><span>Code</span><code>{esc(code)}</code><button type="button" data-pcopy="{esc(code)}" data-t-cta="bonus_copy_code">Copy</button></p>' if code else ''}
    <a class="pbar__cta" href="{esc(cta)}" data-t-cta="bonus_pro_trial">Claim {pro['trial_days']} days free</a>
    <button type="button" class="pbar__min" aria-label="Minimise the offer bar">&#215;</button>
  </div>
  <button type="button" class="pbar__pill" aria-label="Show the webinar offer"><i></i><b data-p2>72h left</b><em>${pro['price_usd']}/mo</em></button>
</aside>
<script>
(function(){{var b=document.getElementById('pbar');if(!b)return;var end=Date.parse(b.dataset.deadline),k='tb_pbar_min',q=function(x){{return b.querySelector('[data-p='+x+']');}},z=function(n){{return (n<10?'0':'')+n;}};
if(/[?&]state=expired/.test(location.search)||end-Date.now()<=0){{b.remove();return;}}
b.hidden=false;document.body.classList.add('has-pbar');
try{{if(localStorage.getItem(k))b.classList.add('is-min');}}catch(e){{}}
requestAnimationFrame(function(){{setTimeout(function(){{b.classList.add('is-in');}},400);}});
function t(){{var ms=end-Date.now();if(ms<=0){{b.remove();document.body.classList.remove('has-pbar');return;}}
var d=Math.floor(ms/864e5),h=Math.floor(ms/36e5)%24,m=Math.floor(ms/6e4)%60,s=Math.floor(ms/1e3)%60;
q('d').textContent=z(d);q('h').textContent=z(h);q('m').textContent=z(m);q('s').textContent=z(s);
b.querySelector('[data-p2]').textContent=(d?d+'d ':'')+z(h)+':'+z(m)+':'+z(s);}}
t();setInterval(t,1000);
b.querySelector('.pbar__min').onclick=function(){{b.classList.add('is-min');try{{localStorage.setItem(k,'1');}}catch(e){{}}}};
b.querySelector('.pbar__pill').onclick=function(){{b.classList.remove('is-min');try{{localStorage.removeItem(k);}}catch(e){{}}}};
var c=b.querySelector('[data-pcopy]');if(c)c.onclick=function(){{(navigator.clipboard?navigator.clipboard.writeText(c.dataset.pcopy):Promise.reject()).then(function(){{c.textContent='Copied';setTimeout(function(){{c.textContent='Copy';}},1800);}},function(){{}});}};}})();
</script>"""



# Club crests (card 72, Adi 2026-11-13): the same marks as the plans pages (13-15a-26-20-pages/src/pages/plans.mjs, crest()).
CLUB_MARKS = {'k100': ('100K MRR Club', '100K', 'MRR', 'cm--100k'), 'm5': ('$5M ARR Club', '$5M', 'ARR', 'cm--5m'), 'm10': ('$10M ARR Club', '$10M', 'ARR', 'cm--10m')}


def club_mark(k, size=44):
    name, num, unit, cls = CLUB_MARKS[k]
    g = f'cm{k}'
    small = len(num) > 3
    svg = (f'<svg class="cm__crest" viewBox="0 0 64 72" width="{size}" height="{round(size * 72 / 64)}" aria-hidden="true" focusable="false"><defs>'
           f'<linearGradient id="{g}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="cm-s1"/><stop offset=".5" class="cm-s2"/><stop offset="1" class="cm-s3"/></linearGradient>'
           f'<linearGradient id="{g}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="cm-f1"/><stop offset="1" class="cm-f2"/></linearGradient></defs>'
           f'<path d="M32 2 60 12v24c0 17-12 28-28 34C16 64 4 53 4 36V12z" fill="url(#{g}f)" stroke="url(#{g}e)" stroke-width="2.6"/>'
           f'<path d="M32 8.5 54 16.5V36c0 13.4-9.3 22.4-22 27.3C19.3 58.4 10 49.4 10 36V16.5z" fill="none" stroke="url(#{g}e)" stroke-width=".9" opacity=".6"/>'
           f'<path d="M25 22.5l7-5.5 7 5.5" fill="none" stroke="url(#{g}e)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
           f'<text x="32" y="{41 if small else 42}" text-anchor="middle" class="cm__num" font-size="{14.5 if small else 17}" fill="url(#{g}e)">{esc(num)}</text>'
           f'<text x="32" y="53.5" text-anchor="middle" class="cm__unit" font-size="6.6" fill="url(#{g}e)">{unit}</text></svg>')
    return f'<span class="cm {cls}">{svg}<span class="cm__t"><small>The Tantra</small><b>{esc(name)}<sup class="tm">&#8482;</sup></b></span></span>'


def engine_offer():
    pro, club = TP['pro'], TP['club_100k']
    channels = [
        ('google-gmail', 'Gmail', 'Unlimited mailboxes, warmed up'),
        ('outlook', 'Outlook', 'Email from your Microsoft inbox'),
        ('google-calendar', 'Google Calendar', 'Cold invites that land on the calendar'),
        ('microsoft-icon', 'Microsoft 365', 'Invites on Outlook calendars too'),
        ('linkedin-icon', 'LinkedIn', 'Connection requests and messages'),
        ('whatsapp-icon', 'WhatsApp', 'Personal messages and reminders'),
    ]
    ch = ''.join(f'<li>{brand(i, n, 28)}<b>{n}</b><span>{d}</span></li>' for i, n, d in channels)
    # The webinar sequences are the ones live in the Tantra CRM for this webinar (registered, survey done, attended, missed).
    flow = [
        ('Registers', 'The moment they sign up', [('google-gmail', 'Confirmation email'), ('whatsapp-icon', 'WhatsApp with their join link'), ('google-calendar', 'Calendar hold')], 'v'),
        ('Before the session', 'Day before, hour before, going live', [('google-gmail', 'Reminder emails'), ('whatsapp-icon', 'WhatsApp reminders'), (None, 'SMS at go time')], 'v'),
        ('Attended', 'Stayed for the offer', [('google-gmail', 'Bonuses delivered'), ('whatsapp-icon', 'Book-a-call nudge')], 'g'),
        ('Missed it', 'No-show or left early', [('google-gmail', 'Replay link'), ('whatsapp-icon', 'Replay reminder'), (None, 'SMS before the replay closes')], 'r'),
    ]
    def step(lg, t):
        icon = brand(lg, '', 16) if lg else '<span class="sms">SMS</span>'
        return f'<li>{icon}<span>{t}</span></li>'
    fl = ''.join(f'<li class="wf__n wf__n--{tone}"><p class="wf__k">{k}</p><p class="wf__t">{t}</p><ul>{"".join(step(a, b) for a, b in steps)}</ul></li>' for k, t, steps, tone in flow)
    seq = [
        ('Day 0', 'google-calendar', 'Cold calendar invite', 'Lands on their calendar for Thursday 11:00', ''),
        ('Day 0', 'google-gmail', 'Email: the why behind the invite', 'Sent from a warmed-up mailbox', ''),
        ('Day 1', 'linkedin-icon', 'LinkedIn connection request', 'With a short personal note', 'If not accepted the invite'),
        ('Day 2', 'whatsapp-icon', 'WhatsApp message', 'One line and the join link', 'If no reply'),
        ('Day 3', 'google-gmail', 'Email: last call', 'Then the sequence stops', 'If still no reply'),
    ]
    sq = ''.join(f'<li><span class="sq__d">{d}</span>{brand(lg, "", 20)}<div><b>{t}</b><small>{s}</small></div>{f"<em>{c}</em>" if c else ""}</li>' for d, lg, t, s, c in seq)
    # Adi 2026-11-27: pricing removed from the bonuses page. The four ways to get it built live on their own page,
    # opened in a new tab so the bonus hub stays open behind it.
    plans = f'''<div class="gibcta">
      <a class="gibcta__btn" href="/get-it-built/" target="_blank" rel="noopener" data-t-cta="bonus_get_it_built">See the four ways<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M14 4h6v6M20 4L10 14M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      <p class="gibcta__help">Opens in a new tab. Not sure which fits you? <a href="{esc(BL['strategy_call'])}" target="_blank" rel="noopener" data-t-cta="bonus_strategy_call">Book a free strategy call</a> and I will tell you straight.</p>
    </div>'''
    return f'''<section class="eng" id="engine" data-block="engine" aria-labelledby="eng-h">
    <div class="eng__top">
      <p class="eng__badge">Bonus 04 · Webinar attendees only</p>
    </div>
    <div class="eng__hero">
      <div>
        <h2 id="eng-h">The engine that filled this webinar is yours.</h2>
        <p class="eng__lead">Email, LinkedIn, WhatsApp and cold calendar invites, run from one place, with every registrant followed up on autopilot.</p>
        <div class="eng__cta"><a class="btn btn--primary btn--lg" href="/get-it-built/" target="_blank" rel="noopener" data-t-cta="bonus_get_it_built">See how to get it built</a><a class="eng__alt" href="{esc(BL['pro_trial'])}" target="_blank" rel="noopener" data-t-cta="bonus_pro_trial">Or start a free trial of Tantra Pro</a></div>
      </div>
    </div>

    <div class="blk"><p class="blk__k">01 · Omnichannel outreach</p><h3>Every channel your buyers live in, from one engine</h3>
      <ul class="chs">{ch}</ul></div>

    <div class="blk"><p class="blk__k">02 · Webinar integration</p><h3>Every registrant gets the right follow-up, on the right channel, by itself</h3>
      <p class="blk__p">The same sequences run this webinar: Tantra reads who registered, who showed up and who missed it, and sends each person the message that fits.</p>
      <ol class="wf">{fl}</ol></div>

    <div class="blk blk--split"><div><p class="blk__k">03 · Custom sequences</p><h3>Design your own follow-up, step by step</h3>
      <p class="blk__p">Mix calendar invites, email, LinkedIn and WhatsApp in one sequence. Set the delay for each step and the condition that moves people on, and Tantra stops the moment someone replies or accepts.</p></div>
      <div class="sq"><div class="sq__bar"><span>Sequence</span><b>Webinar invite: VP Sales, UK</b><i>Active</i></div><ol>{sq}</ol></div></div>

    <div class="blk blk--cal"><div class="cal__copy"><p class="blk__k blk__k--gold">04 · The only app in the world that does this</p><h3>Cold calendar invites that land on the calendar, not in the inbox</h3>
      <ul class="cal__pts"><li><b>Seen where the day is planned.</b> The invite sits on their Google or Outlook calendar with your time already blocked.</li><li><b>Every answer tracked.</b> Yes, Maybe and No come back into Tantra as replies you can act on.</li><li><b>Follow-up that fits the answer.</b> A Yes gets reminders, a Maybe gets a nudge, a No stops the sequence.</li></ul></div>
      <div class="gev" aria-label="A cold calendar invite as it appears in Google Calendar">
        <div class="gev__top">{brand('google-calendar', 'Google Calendar', 20)}<span>Google Calendar</span><i>Invitation</i></div>
        <div class="gev__body">
          <p class="gev__t"><span class="gev__sw"></span>How 400+ Brands Use AI Funnels to Generate $100K to $300K Monthly</p>
          <p class="gev__when">Thursday, 19 November · 11:00 to 12:00<br><small>United Kingdom time · does not repeat</small></p>
          <a class="gev__join" tabindex="-1">{brand('google-meet', 'Google Meet', 18)}Join with Google Meet</a>
          <ul class="gev__rows">
            <li><span class="gev__i">⏰</span>Reminders: 1 day before, 30 minutes before</li>
            <li><span class="gev__i">✉</span>Organiser: Adi, Tantra</li>
            <li><span class="gev__i">≡</span>A 60-minute live build of the AI webinar funnel: traffic, registration, nurture, the live session and the follow-up that books calls.</li>
          </ul>
          <div class="gev__guests"><p>3 guests <small>1 yes, 2 awaiting</small></p><ul><li><span class="av">A</span>Adi <small>Organiser</small></li><li><span class="av av--2">Y</span>You <small>Awaiting</small></li><li><span class="av av--3">T</span>Your team <small>Awaiting</small></li></ul></div>
          <div class="gev__rsvp"><span>Going?</span><b>Yes</b><i>No</i><i>Maybe</i></div>
        </div>
      </div></div>

    <div class="blk blk--plans"><p class="blk__k">Get it built for you</p><h3>Would you like to get it built for you?</h3>{plans}</div>
  </section>'''

def hub():
    body = f'''<main id="main" class="hub"><div class="hub__in">
  <p class="hub__k">Your webinar bonuses</p>
  <h1>Build any B2B funnel, then let AI write every piece of it.</h1>
  <p class="hub__lead">All three bonuses from the webinar are here. Start with the playbook: it walks you through every task, in order, for the funnel you choose. Use the library and its prompts whenever a task asks you to write an element.</p>
  <div class="hub__books">
    <a class="book" href="/playbook/" data-t-cta="bonus_playbook"><img src="/assets/img/playbook-a.webp?v={V}" alt="Cover: The $1MN+ B2B RevOps Playbook" width="800" height="1200"><div><p class="book__n">Bonus 01</p><h2>The $1MN+ B2B RevOps Playbook</h2><p>Every task to plan, build, launch and run one of eight funnel types, step by step, with the prompt for each build.</p><span class="btn btn--primary">Open the playbook</span></div></a>
    <a class="book" href="/library/" data-t-cta="bonus_library"><img src="/assets/img/prompts-a.webp?v={V}" alt="Cover: The $1MN+ AI Funnel Prompt Library" width="800" height="1200"><div><p class="book__n">Bonus 02</p><h2>The $1MN+ AI Funnel Prompt Library</h2><p>Real funnel elements from B2B brands, sorted by stage, industry and offer, each with a prompt that rebuilds it for your brand in any AI assistant.</p><span class="btn btn--primary">Open the library</span></div></a>
    <a class="book" id="calc" href="https://webinar.sellwithtantra.com/calculator/" data-t-cta="bonus_calculator"><img src="/assets/img/calculator-a.jpg?v={V}" alt="Cover: AI RevOps Revenue Calculator" width="800" height="1200"><div><p class="book__n">Bonus 03</p><h2>Your AI RevOps Revenue Calculator</h2><p>The traffic, the KPI at every stage and the revenue your funnel needs, built from your own survey answers.</p><span class="btn btn--primary">Open my calculator</span></div></a>
  </div>
  {engine_offer()}
  <script>
  // Bonus 03 is personal: the bonus link carries the person's calculator answers after #p=, kept on this device for later visits.
  (function(){{var m=location.hash.match(/[#&]p=([^&]+)/),k='tb_calc_p',p=null;
  try{{if(m){{p=m[1];localStorage.setItem(k,p);history.replaceState(null,'',location.pathname);}}else p=localStorage.getItem(k);}}catch(e){{}}
  if(p)document.getElementById('calc').href='https://webinar.sellwithtantra.com/calculator/#p='+p;}})();
  </script>
  <p class="hub__foot">Bookmark this page. Your access stays on this device for six months. <a href="/__logout">Sign out</a></p>
</div></main>'''
    return page('Your Webinar Bonuses', 'hub', body, css=['hub.css'])

def library_page(data):
    n_el, n_ty = len(data['elements']), sum(len(c['types']) for c in data['categories'])
    body = f'''<main id="main" class="lib">
  <div class="lib__top"><div><h1>The $1MN+ AI Funnel Prompt Library</h1><p>{n_el} real funnel elements from {len(data['brands'])} B2B funnels, in {n_ty} types that follow the playbook. Read an example, then copy its prompt: your AI assistant rebuilds it for your brand.</p></div><a class="btn" href="/prompts/#setup" data-t-cta="bonus_prompts">Start with the setup prompt</a></div>
  <div class="bar2"><div class="seg seg--i" role="group" aria-label="Industry"></div><select class="sel sel--o" aria-label="Offer type"></select><input class="search" type="search" placeholder="Search every element" aria-label="Search every element"></div>
  <div class="panes">
    <aside class="rail" aria-label="Element types"><nav></nav></aside>
    <section class="col" aria-label="Examples"><select class="sel picker" aria-label="Element type"></select><div class="list" aria-live="polite"></div></section>
    <section class="pv" aria-label="Preview" aria-live="polite"></section>
  </div>
</main>'''
    return page('The $1MN+ AI Funnel Prompt Library', 'library', body, css=['library.css'], js=['library.js'])

def prompts_page(prompts, data):
    present = {e['type'] for e in data['elements']}
    tools = [('ChatGPT', 'Projects: New project, paste the setup prompt into the project instructions, upload your Funnel Brief as a file.'),
             ('Claude', 'Projects: Create project, paste the setup prompt into the project instructions, add your Funnel Brief to the project knowledge.'),
             ('Gemini', 'Gems: New Gem, paste the setup prompt as the instructions, add your Funnel Brief as a knowledge file.'),
             ('Grok', 'Projects, or a new chat with the setup prompt as the first message, then attach your Funnel Brief.'),
             ('Codex, Claude Code or Cursor', 'Make a folder, save the setup prompt as AGENTS.md (Codex, Cursor) or CLAUDE.md (Claude Code), and save your Funnel Brief as funnel-brief.md next to it.'),
             ('Any other assistant', 'Paste the setup prompt and your filled Funnel Brief as the first message of a new chat, and keep using that chat.')]
    tl = ''.join(f'<li><b>{esc(a)}</b>{esc(b)}</li>' for a, b in tools)
    ex = '"""\n[FILL: paste one example from the library here, or press Prompt on an example in the library to get this filled in]\n"""'
    by_cat = []
    for c in data['categories']:
        rows = []
        for t in c['types']:
            if t['id'] not in prompts['types']: continue
            body = prompts['types'][t['id']]['prompt'].replace('{{EXAMPLE}}', ex)
            link = f'<a href="/library/#t={t["id"]}">See examples</a>' if t['id'] in present else ''
            rows.append(f'<div class="prow"><div class="prow__h"><b>{esc(t["name"])}</b>{link}<button class="btn btn--sm btn--primary" data-copy-raw>Copy prompt</button></div><details><summary>Read the prompt</summary>{prompt_box(t["name"] + " prompt", body)}</details></div>')
        if rows: by_cat.append(f'<h3 class="pp__cat">{esc(c["name"])}</h3><div class="plist">{"".join(rows)}</div>')
    body = f'''<main id="main" class="pp">
  <h1>The AI prompts</h1>
  <p class="lead">One setup prompt turns your AI assistant into a funnel copywriter that knows your business. Then one prompt per funnel element writes it for your offer, your buyer and your links, following a proven template.</p>
  <h2 id="setup">Step 1: The setup prompt</h2>
  <p>Run it once per funnel, with your Funnel Brief filled in. Every element prompt after it relies on it.</p>
  {prompt_box('Setup prompt', prompts['setup'])}
  <h2 id="where">Step 2: Where to paste it</h2>
  <ul class="tools">{tl}</ul>
  <h2 id="elements">Step 3: One prompt per element</h2>
  <p>Each prompt holds the element's full template. Fill every <span class="fill" style="color:#92400e;background:#fef3c7">[FILL: ...]</span>. In the <a href="/library/">library</a>, the Prompt button on any example gives you the same prompt with that example already inside.</p>
  {''.join(by_cat)}
</main>'''
    return page('The AI prompts', 'prompts', body, css=['library.css'])

def get_it_built():
    """Adi 2026-11-27: the four ways to get it built, stacked on their own page, no prices.
    Linked from the bonus hub and the engine section; opens in a new tab so the bonus page stays open behind it."""
    offerings = [
        ('pro', 'Run it yourself',        'Tantra Pro',                BL['pro_trial'], 'bonus_pro_trial',
         'The same Tantra platform that runs this funnel, in your hands, run by you and your team.',
         ['The full Tantra Outreach OS: email, LinkedIn, WhatsApp and cold calendar invites', 'Every webinar follow-up sequence, ready to run', 'Custom sequences you design step by step', 'Up to two accounts, WhatsApp and email support'],
         'Start a free trial of Tantra Pro'),
        ('k100','Build it with our team', 'The Tantra 100K MRR Club',  BL['club_100k'], 'bonus_club_100k',
         'A weekly build call with our team, so your own team ships the funnel beside us.',
         ['A weekly group coaching call with our team', 'Four 15-minute private slots members book each week', 'The full Tantra Academy course and community', 'Your team ships the funnel, we guide every step'],
         'Join the 100K MRR Club'),
        ('m5',  'Done for you',           'The Tantra $5M ARR Club',   BL['club_5m'],   'bonus_club_5m',
         'The whole funnel built, launched and run by our team, backed by the Tantra 10X ROI Guarantee.',
         ['We build the entire funnel for you, end to end', 'Live traffic, nurture, booked calls and follow-up on autopilot', 'A dedicated Tantra operator on your account', 'Backed by the Tantra 10X ROI Guarantee'],
         'Join the $5M ARR Club'),
        ('m10', 'Done for you, at scale', 'The Tantra $10M ARR Club',  BL['club_10m'],  'bonus_club_10m',
         'The $5M ARR Club, at the scale a company going to $10M a year needs.',
         ['Everything in the $5M ARR Club, built for scale', 'A senior Tantra pod on your account', 'Multi-brand and multi-market setups', 'Backed by the Tantra 10X ROI Guarantee'],
         'Join the $10M ARR Club'),
    ]
    def mark(k):
        if k == 'pro':
            return (f'<span class="gib-mark gib-mark--pro">'
                    f'<img src="/assets/img/tantra-mark-white.png?v={V}" alt="" width="44" height="30">'
                    f'<img src="/assets/img/tantra-word-white.png?v={V}" alt="Tantra" height="14">'
                    f'<em>Pro</em>'
                    f'</span>')
        return club_mark(k, size=72)
    def feats(items):
        return ''.join(f'<li><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>{esc(f)}</span></li>' for f in items)
    cards = ''.join(f'''
      <article class="gib-card gib-card--{tone}">
        <div class="gib-card__crest">{mark(tone)}</div>
        <p class="gib-card__k">{esc(kicker)}</p>
        <h2>{esc(name)}</h2>
        <p class="gib-card__lead">{esc(lead)}</p>
        <ul class="gib-card__feats">{feats(items)}</ul>
        <a class="gib-card__cta gib-card__cta--{tone}" href="{esc(href)}" target="_blank" rel="noopener" data-t-cta="{data_t}">{esc(cta)}<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 12h14M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      </article>''' for (tone, kicker, name, href, data_t, lead, items, cta) in offerings)
    body = f'''<main id="main" class="gib"><div class="gib__in">
  <header class="gib__head">
    <p class="gib__k">Choose how you want it built</p>
    <h1>Four ways to get it built</h1>
    <p class="gib__lead">From done-for-you to run-it-yourself. Pick the one that fits where your company is today and book a call with our team, or start a trial and run it yourself.</p>
  </header>
  <section class="gib__list">{cards}</section>
  <footer class="gib__foot">
    <p>Not sure which fits you? <a href="{esc(BL['strategy_call'])}" target="_blank" rel="noopener" data-t-cta="bonus_strategy_call">Book a free strategy call</a> and I will tell you straight.</p>
  </footer>
</div></main>
<style>
.gib {{ padding: clamp(32px, 6vw, 72px) 24px clamp(48px, 8vw, 96px); background: radial-gradient(70% 55% at 50% 0%, rgba(109, 74, 255, .18), transparent 65%), #0b0d12; min-height: 100vh; }}
.gib__in {{ max-width: 960px; margin: 0 auto; }}
.gib__head {{ text-align: center; margin-bottom: clamp(32px, 5vw, 56px); }}
.gib__k {{ margin: 0 0 14px; font-size: 12px; font-weight: 700; letter-spacing: .22em; text-transform: uppercase; color: #a78bfa; }}
.gib__head h1 {{ margin: 0 0 16px; font-size: clamp(34px, 5vw, 52px); line-height: 1.05; letter-spacing: -.035em; color: #fff; }}
.gib__head .gib__lead {{ margin: 0 auto; max-width: 620px; font-size: clamp(16px, 1.6vw, 18px); line-height: 1.55; color: #aab1be; }}
.gib__list {{ display: grid; gap: 20px; }}
.gib-card {{ position: relative; padding: clamp(28px, 4vw, 44px); border-radius: 26px; background: linear-gradient(180deg, rgba(255, 255, 255, .045), rgba(255, 255, 255, .015)); border: 1px solid rgba(255, 255, 255, .08); box-shadow: 0 30px 80px -40px rgba(0, 0, 0, .9), inset 0 1px 0 rgba(255, 255, 255, .05); }}
.gib-card::before {{ content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1px; background: linear-gradient(140deg, rgba(255, 255, 255, .18), transparent 40%, transparent 60%, rgba(109, 74, 255, .25)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none; }}
.gib-card__crest {{ margin-bottom: 18px; }}
.gib-card__k {{ margin: 0 0 10px; font-size: 12px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; color: #a78bfa; }}
.gib-card h2 {{ margin: 0 0 12px; font-size: clamp(26px, 3.4vw, 34px); line-height: 1.1; letter-spacing: -.025em; color: #fff; }}
.gib-card__lead {{ margin: 0 0 22px; font-size: clamp(15px, 1.5vw, 17px); line-height: 1.55; color: #c9cdd8; max-width: 640px; }}
.gib-card__feats {{ list-style: none; margin: 0 0 28px; padding: 0; display: grid; gap: 10px; }}
@media (min-width: 720px) {{ .gib-card__feats {{ grid-template-columns: 1fr 1fr; column-gap: 24px; }} }}
.gib-card__feats li {{ display: grid; grid-template-columns: 20px 1fr; gap: 10px; align-items: start; font-size: 14.5px; line-height: 1.5; color: #aab1be; }}
.gib-card__feats li svg {{ margin-top: 3px; color: #a78bfa; }}
.gib-card__cta {{ display: inline-flex; align-items: center; gap: 10px; padding: 14px 22px; border-radius: 14px; background: #6d4aff; color: #fff; font-size: 15px; font-weight: 700; text-decoration: none; transition: transform .18s, box-shadow .18s, background .18s; }}
.gib-card__cta:hover {{ transform: translateY(-2px); box-shadow: 0 16px 40px -14px rgba(109, 74, 255, .7); background: #7d5bff; }}
.gib-card__cta svg {{ transition: transform .18s; }}
.gib-card__cta:hover svg {{ transform: translateX(3px); }}
.gib-card--m5 {{ background: linear-gradient(180deg, rgba(245, 199, 107, .12), rgba(255, 255, 255, .015)); border-color: rgba(245, 199, 107, .3); }}
.gib-card--m5 .gib-card__k {{ color: #f5c76b; }}
.gib-card--m5 .gib-card__feats li svg {{ color: #f5c76b; }}
.gib-card__cta--m5 {{ background: linear-gradient(180deg, #ffe2a3, #f5c76b); color: #2a1d05; }}
.gib-card__cta--m5:hover {{ background: linear-gradient(180deg, #ffe8b5, #f3cd7a); box-shadow: 0 16px 40px -14px rgba(245, 199, 107, .55); }}
.gib-card--m10 {{ background: linear-gradient(180deg, rgba(226, 232, 240, .08), rgba(245, 199, 107, .05)); border-color: rgba(226, 232, 240, .25); }}
.gib-card--m10 .gib-card__k {{ color: #e2e8f0; letter-spacing: .22em; }}
.gib-card--m10 .gib-card__feats li svg {{ color: #f5c76b; }}
.gib-card__cta--m10 {{ background: linear-gradient(180deg, #f5f7fb, #cbd5e1); color: #0b0d12; }}
.gib-card__cta--m10:hover {{ background: linear-gradient(180deg, #ffffff, #dfe5ee); box-shadow: 0 16px 40px -14px rgba(226, 232, 240, .55); }}
.gib-card--k100 {{ background: linear-gradient(180deg, rgba(109, 74, 255, .14), rgba(255, 255, 255, .015)); border-color: rgba(167, 139, 250, .35); }}
.gib-card--pro .gib-card__k {{ color: #e7e9ef; }}
.gib-mark {{ display: inline-flex; align-items: center; gap: 10px; padding: 12px 18px; height: 72px; border-radius: 20px; background: linear-gradient(140deg, rgba(255, 255, 255, .12), rgba(255, 255, 255, .03)); border: 1px solid rgba(255, 255, 255, .16); color: #fff; font-family: Inter, system-ui, sans-serif; box-shadow: 0 12px 30px -14px rgba(0, 0, 0, .8), inset 0 1px 0 rgba(255, 255, 255, .08); }}
.gib-mark--pro img:first-child {{ height: 30px; width: auto; }}
.gib-mark--pro img:nth-child(2) {{ height: 13px; width: auto; margin-left: 2px; }}
.gib-mark--pro em {{ font-style: normal; margin-left: 8px; padding: 4px 10px; border-radius: 999px; background: rgba(167, 139, 250, .22); color: #c4b5fd; font-size: 11px; font-weight: 800; letter-spacing: .22em; text-transform: uppercase; }}
.gib__foot {{ margin-top: clamp(32px, 5vw, 56px); text-align: center; }}
.gib__foot p {{ margin: 0; font-size: 15px; color: rgba(255, 255, 255, .72); }}
.gib__foot a {{ color: #a78bfa; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }}
.gib__foot a:hover {{ color: #c4b5fd; }}
</style>'''
    return page('Get it built for you', 'gib', body, css=['hub.css'])


def main():
    for d in ('playbook', 'library', 'prompts', 'get-it-built'): (SITE / d).mkdir(parents=True, exist_ok=True)
    for f in SRC.glob('*.*'): shutil.copy(f, SITE / 'assets' / f.name)
    data = library_data()
    data['prompts'] = load_prompts()
    types = {t: v[1] for t, v in TYPES.items()}
    pb, n_tasks = build_playbook(types, {e['type'] for e in data['elements']})
    (SITE / 'playbook' / 'index.html').write_text(pb)
    (SITE / 'index.html').write_text(hub())
    (SITE / 'library' / 'index.html').write_text(library_page(data))
    (SITE / 'library' / 'data.json').write_text(json.dumps(data, ensure_ascii=False))
    (SITE / 'prompts' / 'index.html').write_text(prompts_page(data['prompts'], data))
    (SITE / 'get-it-built' / 'index.html').write_text(get_it_built())
    (SITE / '404.html').write_text(page('Not found', 'hub', '<main id="main" class="hub"><div class="hub__in"><h1>That page does not exist.</h1><p><a href="/">Back to your bonuses</a></p></div></main>', css=['hub.css']))
    bad = [k for k, v in data['prompts']['types'].items() if DASH.search(v['prompt'])] + (['setup'] if DASH.search(data['prompts']['setup']) else [])
    if bad: raise SystemExit('dash in prompts: ' + ', '.join(bad))
    print(f'built v{V}: {len(data["elements"])} elements, {len(data["brands"])} brands, {n_tasks} playbook tasks, {len(data["prompts"]["types"])} element prompts')

if __name__ == '__main__':
    main()
