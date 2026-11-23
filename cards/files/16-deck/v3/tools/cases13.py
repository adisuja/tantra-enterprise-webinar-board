"""Slide 13 (Adi, 19 Nov 2026): "400+ brands run what I'm about to show you today." The logo wall, then one premium
case card per click (or sideways swipe), from the approved case studies (13-15a-26-20-pages/src/data/cases.json).
Rewrites the s-working section in src/slides/a.html. usage: python3 tools/cases13.py (build.py runs it)"""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CASES = json.load(open(ROOT + '/../../13-15a-26-20-pages/src/data/cases.json'))
CASES = CASES if isinstance(CASES, list) else CASES.get('cases', CASES)
if isinstance(CASES, dict):
    CASES = list(CASES.values())
BY = {c['id']: c for c in CASES}
ORDER = ['growth-idea', 'neural-it', 'fintechcircle', 'cavli', 'appster', 'kadima', 'rhenus', 'salestherapy', 'ecommerce-platforms']
E = html.escape
nd = lambda s: re.sub(r'\s*[–—]\s*', ', ', s)

def card(c, i):
    ct = c['contact']
    m = c['metric']
    kp = ''
    for k in c.get('kpis', [])[:3]:
        lab, a, b = k[0], k[1], k[2]
        kp += f'<div class="k13"><span>{E(nd(lab))}</span><em>{E(a)}</em><i>→</i><b>{E(b)}</b></div>'
    res = ''.join(f'<li>{E(nd(r))}</li>' for r in (c.get('after') or [])[:2])
    return (f'<article class="c13 card" data-i="{i}"><header><img class="ph13" src="assets/p/{ct["photo"]}.webp" alt="">'
            f'<div><b>{E(ct["name"])}</b><span>{E(nd(ct["title"]))}</span></div><img class="lg" src="assets/ld/{c["logo"]}.webp" alt="{E(c["name"])}"></header>'
            f'<div class="m13"><b>{E(m["value"])}</b><span>{E(nd(m["label"]))}</span></div><p class="f13">{E(nd(m.get("from", "")))}</p>'
            f'<div class="ks13">{kp}</div><ul class="r13">{res}</ul></article>')

# The revenue it added / the pipeline it built (Adi, 19 Nov): tall cards, three on screen, one step per click.
# (case id, funnel type, headline value, label, line under it). Adi's own figures win where he gave them (Cavli, Kadima).
REV = [('cavli', 'LinkedIn funnels', '$7MN', 'ARR', 'from $1.5MN ARR'),
       ('appster', 'LinkedIn funnels', '$25MN', 'ARR in 2 years', '21% of it from B2B social media consulting'),
       ('quantum-scaling', 'Webinar funnels', '$6MN', 'ARR in 3 years', 'grown from scratch, 400 webinar registrants a week'),
       ('kadima', 'Webinar funnels', '$60K', 'MRR pipeline', 'from webinar funnels, now at $1.8MN ARR'),
       ('bamf', 'Book funnels', '$1MN+', 'ARR', 'from the BAMF Bible book collection'),
       ('wxrks', 'LinkedIn content funnels', '$5MN', 'ARR', 'from $2.5MN, content reach doubled in 2 months'),
       ('ecommerce-platforms', 'SEO content funnels', '$2.5MN', 'revenue a year', 'from $0.6MN, with 7MN+ visits a year')]
PIPE = [('rhenus', 'Webinar and outreach funnels', '50+', 'MQLs in 4 months', '60 enterprise registrants per webinar'),
        ('fintechcircle', 'Webinar funnels', '17', 'sales calls in 3 episodes', '175 programme applications'),
        ('growth-idea', 'Webinar funnels', '80', 'sales calls', 'from 11 webinars and 765,105 people reached'),
        ('neural-it', 'Webinar funnels', '7x', 'more people live', '17 to 127 attendees in 5 webinars'),
        ('salestherapy', 'Webinar funnels', '6', 'sales calls on webinar 1', '$15K in lead value from that one session'),
        ('ikrshna', 'Book funnels', '#1', 'on the Kindle Store', 'within 3 weeks of the launch, 79 ratings'),
        ('omniance', 'LinkedIn content funnels', '1 to 8', 'inbound conversations a month', 'followers up 5x, and a LinkedIn Top Voice'),
        ('coinfirm', 'LinkedIn outreach funnels', '4 to 14', 'sales meetings a month', 'then acquired by Lukka in 2024')]
SKIP_KPI = {'cavli': 'Revenue a year', 'kadima': 'Revenue a year'}

def vcard(row, i):
    cid, fun, val, lab, line = row
    c = BY[cid]; ct = c['contact']
    kp = ''
    for k in [k for k in c.get('kpis', []) if k[0] != SKIP_KPI.get(cid)][:2]:
        kp += f'<div class="vk13"><span>{E(nd(k[0]))}</span><p><em>{E(k[1])}</em><i>→</i><b>{E(k[2])}</b></p></div>'
    return (f'<article class="v13 card" data-i="{i}"><div class="vh13"><img class="ph13" src="assets/p/{ct["photo"]}.webp" alt=""><img class="lg" src="assets/ld/{c["logo"]}.webp" alt="{E(c["name"])}"></div>'
            f'<b class="vn13">{E(ct["name"])}</b><span class="vt13">{E(nd(ct["title"]))}</span><span class="fn13">{E(fun)}</span>'
            f'<div class="vm13"><b>{E(val)}</b><span>{E(lab)}</span></div><p class="vf13">{E(line)}</p><div class="vks13">{kp}</div></article>')

def vsec(key, rows):
    return f'<div class="vs13" data-sec="{key}"><div class="vt13r">{"".join(vcard(r, i) for i, r in enumerate(rows))}</div></div>'

def wawall():
    cols = [[1, 4, 7, 10, 13], [2, 5, 8, 11, 14], [3, 6, 9, 12, 15]]
    out = ''
    for j, col in enumerate(cols):
        imgs = ''.join(f'<img src="assets/wa13/wa-{n:02d}.webp" alt="">' for n in col)
        out += f'<div class="wc13" style="--dur:{[46, 38, 52][j]}s"><div class="wt13">{imgs}{imgs}</div></div>'
    return f'<div class="wa13">{out}</div>'

def section(lwall):
    cards = ''.join(card(BY[k], i) for i, k in enumerate(ORDER))
    dots = ''.join(f'<i data-i="{i}"></i>' for i in range(len(ORDER)))
    names = ', '.join(BY[k]['contact']['name'] + ' (' + BY[k]['name'] + ')' for k in ORDER)
    return f'''<!-- 9 ALREADY WORKING (QS 9), round 13 (Adi, 19 Nov): the logos, then one case card per click -->
<section class="slide" id="s-working" data-title="400+ brands run this" data-bg="dim" data-steps="{len(ORDER) + (len(REV) - 2) + (len(PIPE) - 2)}" data-cases="{len(ORDER)}" data-rev="{len(REV)}" data-pipe="{len(PIPE)}" data-reel="11">
  <h2 class="t h13 h13a" data-a="words"><span class="a">400+ brands</span> run what I'm about to show you today.</h2>
  <h2 class="t h13 h13b">The <span class="a">revenue</span> it added.</h2>
  <h2 class="t h13 h13c">The <span class="a">pipeline</span> it built.</h2>
  <div class="w13" data-a="fade" data-d=".5">{wawall()}</div>
  <div class="s13"><div class="t13">{cards}</div><div class="d13">{dots}</div><p class="n13"><span>01</span> / {len(ORDER):02d}</p></div>
  {vsec('rev', REV)}{vsec('pipe', PIPE)}
  <aside class="notes"><p><b>Minute 5. The proof.</b> First the wall of client messages: "400+ brands run what I'm about to show you. These come in every week." Then click (or swipe sideways) through the cases, one line each, calling out the number: {E(names)}. Then two more sections, three tall cards at a time, one step per click: the revenue it added (name the funnel type on each card: Cavli $7MN ARR from $1.5MN with LinkedIn funnels, Appster with LinkedIn funnels, Quantum Scaling with webinar funnels, Kadima $60K MRR pipeline from webinar funnels, BAMF with book funnels...), then the pipeline it built (Rhenus, FintechCircle, Growth Idea, Neural IT, SalesTherapy, iKrshna's #1 on Kindle with a book funnel, Omniance, Coinfirm).</p></aside>
</section>
'''

def main():
    p = ROOT + '/src/slides/a.html'
    s = open(p).read()
    a = s.index('<!-- 9 ALREADY WORKING')
    b = s.index('</section>', a) + len('</section>')
    old = s[a:b]
    m = re.search(r'<div class="lwall"[^>]*>(.*?)</div>\s*(?:<aside|$)', old, re.S)
    if m:
        lwall = '<div class="lwall l13">' + m.group(1) + '</div>'
        open(ROOT + '/src/slides/lwall13.html', 'w').write(lwall)
    else:
        lwall = open(ROOT + '/src/slides/lwall13.html').read()
    s = s[:a] + section(lwall).rstrip('\n') + s[b:]
    open(p, 'w').write(s)
    print('cases13: s-working with', len(ORDER), 'cases')

if __name__ == '__main__':
    main()
