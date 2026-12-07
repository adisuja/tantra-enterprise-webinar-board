"""Round 15 (Adi, 19 Nov 2026): the content, repurposing and ads sections after Step 1 Outreach.
Writes src/slides/f.html (run by tools/build.py):
  s-cidx      How do you use content in a way that works at scale? (the formats)
  s-feed      an iPhone LinkedIn feed that scrolls one post per click; the title changes per format category;
              each post carries its traffic numbers and the follow-up flow it starts (src/js/flow.js drives it)
  s-warm      the best prospect list is the people your content already warmed: engagers -> AI qualification -> follow-up
  s-repurpose repurpose, republish and retheme every piece to other platforms, with the content calendar beside it
  s-ads       how do you run ads the right way: boost the organic winners, retheme the posts that bring leads
  s-adtest    20+ ad creatives and formats tested every day to find the outliers
Real posts come from the Content Studio (~/tantra-content/content/studio, media copied to deck/assets/content) and
src/r12-posts.json (Ipsita's post). Traffic numbers are Adi's call (19 Nov): estimates, not measured."""
import html, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT + '/tools')
from ios import phone, ic

E = html.escape
C = 'assets/content/'
ICONS = {}
for n, col in (('facebook', '#0866FF'), ('instagram', '#FF0069'), ('x', '#000'), ('tiktok', '#000'), ('youtube', '#FF0000'), ('threads', '#000')):
    f = f'/tmp/lg2/{n}.svg'
    if os.path.exists(f):
        svg = re.sub(r'<title>.*?</title>', '', open(f).read())
        ICONS[n] = svg.replace('<svg ', f'<svg class="pi pi-{n}" ', 1)
CACHE = ROOT + '/src/platform-icons.html'
if ICONS:
    open(CACHE, 'w').write('\n'.join(f'<!--{k}-->{v}' for k, v in ICONS.items()))
else:
    for m in re.finditer(r'<!--(\w+)-->(<svg.*?</svg>)', open(CACHE).read(), re.S):
        ICONS[m.group(1)] = m.group(2)

def lgi(n, cls='lgi'):
    return f'<svg class="{cls}"><use href="#lg-{n}"/></svg>'

TANTRA = '<img class="lgi" src="assets/logo/tantra-logo.webp" alt="">'
FLOW_ICON = {'comment': lgi('linkedin'), 'dm': lgi('linkedin'), 'mail': lgi('gmail'), 'wa': lgi('whatsapp'), 'crm': TANTRA,
             'link': '<svg class="lgi g" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
             'cal': lgi('googlecalendar'), 'live': lgi('zoom')}

def giveaway(k, res):
    return [('comment', f'Comments “{k}”', 'Picked up within minutes, every single one'),
            ('dm', 'The resource lands in their DMs', res),
            ('mail', 'Next morning: a follow-up email', 'Personalised to what they asked for'),
            ('wa', 'WhatsApp, once they opt in', 'One conversation per buyer, every channel'),
            ('crm', 'A lead opens in the CRM', f'Keyword “{k}” attached; reminders and a follow-up sequence start')]

def register(src):
    return [('link', 'Clicks the link in the first comment', src),
            ('cal', 'Registers for the live workshop', 'The invite lands in their calendar'),
            ('mail', 'Email reminders before it starts', 'Personalised to their role and company'),
            ('wa', 'WhatsApp reminder an hour out', 'So they actually show up'),
            ('crm', 'A lead opens in the CRM', 'Automated reminders and a follow-up sequence start')]

AU = {'nelbin': ('Nelbin Joseph', 'Head of Operations, Tantra', C + 'av-nelbin.jpg'),
      'bharath': ('Bharath Krishna Pai', 'CTO, Tantra', C + 'av-bharath.jpg'),
      'bhaskar': ('Bhaskar D.', 'CMO, Tantra', C + 'av-bhaskar.jpg'),
      'adi': ('Adithya Murali', 'Founder, Tantra', C + 'av-adi.jpg'),
      'ipsita': ('Ipsita Dhar', 'Love the intersection of AI, Content & Ops', 'assets/r12/author-ipsita.webp'),
      'tantra': ('Tantra', 'AI RevOps', C + 'av-tantra.jpg')}

CATS = [('AI animated image posts', 'An animated image with a free resource behind it. Comment a keyword and it lands in your DMs. Run in a way LinkedIn never restricts: thousands of comments every week, each one followed up on every platform.'),
        ('Carousels', 'Eight to ten pages that teach one thing end to end. They get saved and shared, and the first comment sends readers to the live workshop.'),
        ('Infographics', 'One image that maps a whole system. Saved and reshared for weeks after it goes out.'),
        ('Announcement posts', 'A personal story with news in it. The comments fill up with people asking how.'),
        ('Webinar announcements', 'The live session, announced as an event. Every registrant gets the invite, then email and WhatsApp reminders.')]

POSTS = [
    dict(cat=0, au='nelbin', kind='video', media='NA4', age='2d', lines=['YOUR NEXT BUYER IS IGNORING YOUR EMAILS RIGHT NOW.', 'SO WHY IS YOUR TEAM STILL ONLY SENDING EMAILS???'],
         rx=1840, cm=1120, imp='148K', leads='214', flow=giveaway('OMNI', 'The Omni-Channel Outreach System')),
    dict(cat=0, au='bharath', kind='video', media='RA2', age='4d', lines=['I finally finished our AI SDR setup in Claude.', "And I'm giving you the files, free ↓"],
         rx=1210, cm=610, imp='96K', leads='131', flow=giveaway('SDR', 'The AI SDR System, all six files')),
    dict(cat=0, au='ipsita', kind='image', img='assets/r12/post-i449.webp', age='1w', lines=['I connected Claude to LinkedIn with ONE link.', 'Now it runs my Meeting Factory.'],
         rx=1430, cm=449, imp='72K', leads='88', flow=giveaway('Meet', 'The Meeting Factory setup')),
    dict(cat=0, au='adi', kind='video', media='AG7', age='3d', lines=['GOODBYE SDR AGENCIES. HELLO CLAUDE.', 'I turned an entire SDR agency into one Claude chat.'],
         rx=2960, cm=1480, imp='212K', leads='296', flow=giveaway('SDR', 'The AI SDR System, three pages')),
    dict(cat=1, au='adi', kind='doc', media='AC1', pages=10, title='11 webinars in 9 slides', age='5d', lines=['Lessons from 11 webinars that took one client from 7 people in the room to 321:', 'Link in the first comment.'],
         rx=920, cm=380, imp='64K', leads='74', flow=register('The free 60-minute live workshop')),
    dict(cat=1, au='bhaskar', kind='doc', media='HC1', pages=9, title='5 Traffic Channels You Can Switch On', age='6d', lines=['5 traffic channels you can switch on this quarter:', 'Cold email, LinkedIn, calendar invites, posts and ads.'],
         rx=780, cm=290, imp='51K', leads='57', flow=register('The free 60-minute live workshop')),
    dict(cat=2, au='tantra', kind='image', img=C + 'T10.jpg', age='1w', lines=["Buying the apps isn't building the engine.", 'Every stage of a revenue engine needs four layers: apps, APIs, automations and workflows.'],
         rx=1130, cm=520, imp='88K', leads='103', flow=register('Day 1 of the AI RevOps workshop')),
    dict(cat=3, au='adi', kind='image', img=C + 'A1.jpg', age='2w', lines=['I disappeared from LinkedIn for around 2 years.', 'No posts. No comments. Radio silence.'],
         rx=2410, cm=640, imp='41K', leads='38', flow=[('comment', 'Comments asking how', '640 replies, each answered'), ('dm', 'A DM with the story behind it', 'Sent from the same profile'),
                                                      ('mail', 'A follow-up email', 'Personalised to their comment'), ('cal', 'Invited to the next live session', 'Straight into their calendar'),
                                                      ('crm', 'A lead opens in the CRM', 'Tagged with the post; a follow-up sequence starts')]),
    dict(cat=4, au='adi', kind='event', age='1d', lines=["We're going live on Thursday.", 'How 400+ brands use AI funnels to generate $100K to $300K monthly. Free, 60 minutes.'],
         rx=1360, cm=410, imp='57K', leads='1,240', leads_l='registrations', flow=register('Attend on the LinkedIn event')),
]

def post_html(i, p):
    n, h, a = AU[p['au']]
    tx = ''.join(f'<p>{E(l)}</p>' for l in p['lines'])
    if p['kind'] == 'video':
        m = (f'<div class="fd-m"><video src="{C}{p["media"]}.mp4" poster="{C}{p["media"]}-poster.jpg" muted loop playsinline preload="none"></video></div>')
    elif p['kind'] == 'image':
        m = f'<div class="fd-m"><img src="{p["img"]}" alt="" loading="lazy"></div>'
    elif p['kind'] == 'doc':
        pg = ''.join(f'<img src="{C}{p["media"]}-p0{k}.jpg" alt="" class="{"on" if k == 1 else ""}">' for k in range(1, 5))
        m = (f'<div class="fd-doc"><div class="fd-dh"><b>{E(p["title"])}</b><span>{p["pages"]} pages</span></div><div class="fd-m fd-pages">{pg}'
             f'<span class="fd-pc"><i>1</i> / {p["pages"]}</span></div></div>')
    else:
        m = (f'<div class="fd-ev"><div class="fd-m"><img src="{C}event-banner.jpg" alt=""></div><div class="fd-evb"><span>Thu, 26 Nov, 11:00 AM GMT</span>'
             f'<b>How 400+ Brands Use AI Funnels to Generate $100K to $300K Monthly</b><small>Online · Event by Adithya Murali</small><i>Attend</i></div></div>')
    return (f'<article class="fd-p" data-i="{i}"><div class="fd-au"><img src="{a}" alt=""><div><b>{E(n)} <span>• 1st</span></b><small>{E(h)}</small>'
            f'<small>{p["age"]} • {ic("globe")}</small></div><span class="fd-fl">+ Follow</span></div><div class="fd-tx">{tx}<span class="fd-more">...more</span></div>{m}'
            f'<div class="fd-rx"><span class="li-em"><i class="e1">\U0001F44D</i><i class="e2">\U0001F44F</i><i class="e3">❤️</i></span>{p["rx"]:,}<span>{p["cm"]:,} comments</span></div>'
            f'<div class="fd-act"><span>{ic("like")}Like</span><span>{ic("comment")}Comment</span><span>{ic("repost")}Repost</span><span>{ic("send")}Send</span></div></article>')

def feed():
    posts = ''.join(post_html(i, p) for i, p in enumerate(POSTS))
    top = (f'<div class="fd-top"><img src="{C}av-adi.jpg" alt=""><span class="fd-s">{ic("dots").replace("i-dots", "i-dots fd-hide")}Search</span>'
           f'{ic("comment")}</div>')
    tabs = ('<div class="fd-tab"><span class="on">' + ic('like').replace('i-like', 'i-like fd-hide') + 'Home</span><span>Video</span><span>Network</span><span>Notifications</span><span>Jobs</span></div>')
    scr = phone(f'{top}<div class="fd-view"><div class="fd-track">{posts}</div></div>{tabs}', 'li fd-ip')
    heads = ''.join(f'<h2 class="t fh{" on" if c == 0 else ""}" data-c="{c}">{E(t)}</h2>' for c, (t, _) in enumerate(CATS))
    descs = ''.join(f'<p class="b fdd{" on" if c == 0 else ""}" data-c="{c}">{E(d)}</p>' for c, (_, d) in enumerate(CATS))
    panels = ''
    for i, p in enumerate(POSTS):
        n = AU[p['au']][0]
        rows = ''.join(f'<div class="fw"><span class="fwi">{FLOW_ICON[k]}</span><div><b>{E(t)}</b><span>{E(d)}</span></div></div>' for k, t, d in p['flow'])
        panels += (f'<div class="fpn{" on" if i == 0 else ""}" data-i="{i}"><div class="fst"><div><b>{p["imp"]}</b><span>impressions</span></div>'
                   f'<div><b>{p["cm"]:,}</b><span>comments</span></div><div class="hi"><b>{p["leads"]}</b><span>{p.get("leads_l", "leads")}</span></div>'
                   f'<em>{E(n)}</em></div><div class="ffl">{rows}</div></div>')
    dots = ''.join(f'<i class="{"on" if i == 0 else ""}"></i>' for i in range(len(POSTS)))
    return f'''<section class="slide" id="s-feed" data-title="Content formats that work at scale" data-bg="dim" data-steps="{len(POSTS) - 1}" data-reel="9">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Content at scale &middot; <span class="fdn">1</span> of {len(POSTS)}</p>
  <div class="fhs" data-a="fade" data-d=".2">{heads}</div>
  <div class="fds" data-a="fade" data-d=".4">{descs}</div>
  <div class="fpns" data-a="rise" data-d=".6">{panels}</div>
  <div class="fd-wrap" data-a="rise" data-d=".3">{scr}<div class="fd-dots">{dots}</div></div>
  <aside class="notes"><p><b>Content at scale.</b> One click per post, the phone scrolls the feed; the title changes with each format: AI animated images (Nelbin, Bharath, Ipsita, Adi), carousels, infographics, announcement posts, webinar announcements. Traffic numbers are estimates.</p></aside>
</section>
'''

COMMENTS = {
    'NA4': [('Laura Bennett', 'Head of Growth, Brightwave', 'OMNI', '1d', 'Sent, Laura. Check your DMs.'), ('Mark Holloway', 'Founder, Holloway Partners', 'OMNI please', '1d', None),
            ('Chloe Turner', 'VP Marketing, Fieldline', 'OMNI. This is exactly the problem we have.', '2d', None)],
    'AC1': [('Oliver Grant', 'CEO, Northpoint Consulting', 'Lesson 3 is the one nobody talks about. Saving this.', '3d', None), ('Hannah Price', 'Demand Gen Lead, Clearpath', 'From 7 to 321 live is wild. Registered for Thursday.', '4d', None)],
    'T10': [('Sam Whitfield', 'RevOps Manager, Kinetic', 'The four layers framing is spot on. Most stacks stop at apps.', '5d', None), ('Grace Hollis', 'COO, Meridian Labs', 'Sharing this with our ops team.', '6d', None)],
    'A1': [('Ben Carter', 'Founder, Carter & Co', 'Welcome back, Adithya. How did you keep the leads coming while you were away?', '1w', None), ('Amelia Ross', 'Partner, Ross Advisory', 'Ops catching up with demand is the real story here.', '1w', None)],
    'EV': [('Tom Fletcher', 'Managing Director, Fletcher Group', 'Registered. See you Thursday.', '1d', None), ('Isabel Moore', 'Head of Sales, Arclight', 'Attending, and sending the link to my team.', '1d', None)],
}
GHOST = C + 'ghost.webp'

def ios_post(key, au, lines, media, rx, cm):
    n, h, a = AU[au]
    tx = ''.join(f'<p>{E(l)}</p>' for l in lines)
    cs = ''
    for cn, ch, ct, age, rep in COMMENTS[key]:
        r = (f'<div class="xc rp"><img src="{a}" alt=""><div class="xb"><div class="xh"><b>{E(n)}</b><em>Author</em><span>{age}</span></div><p>{E(rep)}</p></div></div>') if rep else ''
        cs += (f'<div class="xc"><img src="{GHOST}" alt=""><div class="xb"><div class="xh"><b>{E(cn)}</b><span>{age}</span></div><small>{E(ch)}</small><p>{E(ct)}</p>'
               f'<div class="xl">Like <i>|</i> Reply</div></div></div>{r}')
    body = (f'<div class="li-nav">{ic("back")}<span class="li-srch">Search</span>{ic("dots")}</div><div class="cx-v"><div class="cx-sc">'
            f'<div class="fd-au"><img src="{a}" alt=""><div><b>{E(n)} <span>• 1st</span></b><small>{E(h)}</small><small>2d • {ic("globe")}</small></div><span class="fd-fl">+ Follow</span></div>'
            f'<div class="fd-tx">{tx}<span class="fd-more">...more</span></div>{media}'
            f'<div class="fd-rx"><span class="li-em"><i class="e1">\U0001F44D</i><i class="e2">\U0001F44F</i><i class="e3">❤️</i></span>{rx:,}<span>{cm:,} comments</span></div>'
            f'<div class="fd-act"><span>{ic("like")}Like</span><span>{ic("comment")}Comment</span><span>{ic("repost")}Repost</span><span>{ic("send")}Send</span></div>'
            f'<div class="xs">Most relevant</div>{cs}</div></div>'
            f'<div class="xin"><img src="{C}av-adi.jpg" alt=""><span>Add a comment...</span></div>')
    return phone(body, 'li cx-ph')

def cidx():
    vid = lambda m: f'<div class="fd-m"><video src="{C}{m}.mp4" poster="{C}{m}-poster.jpg" muted loop playsinline autoplay preload="auto"></video></div>'
    pages = ''.join(f'<img src="{C}AC1-p0{k}.jpg" alt="" class="{"on" if k == 1 else ""}">' for k in range(1, 5))
    doc = (f'<div class="fd-doc"><div class="fd-dh"><b>11 webinars in 9 slides</b><span>10 pages</span></div><div class="fd-m fd-pages">{pages}<span class="fd-pc"><i>1</i> / 10</span></div></div>')
    ev = (f'<div class="fd-ev"><div class="fd-m"><img src="{C}event-banner.jpg" alt=""></div><div class="fd-evb"><span>Thu, 26 Nov, 11:00 AM GMT</span>'
          f'<b>How 400+ Brands Use AI Funnels to Generate $100K to $300K Monthly</b><small>Online · Event by Adithya Murali</small><i>Attend</i></div></div>')
    img = lambda f: f'<div class="fd-m"><img src="{C}{f}.jpg" alt=""></div>'
    ph = [('AI animated image posts', ios_post('NA4', 'nelbin', ['YOUR NEXT BUYER IS IGNORING YOUR EMAILS RIGHT NOW.', 'SO WHY IS YOUR TEAM STILL ONLY SENDING EMAILS???'], vid('NA4'), 1840, 1120)),
          ('Carousels', ios_post('AC1', 'adi', ['Lessons from 11 webinars that took one client from 7 people in the room to 321:', 'Link in the first comment.'], doc, 920, 380)),
          ('Infographics', ios_post('T10', 'tantra', ["Buying the apps isn't building the engine.", 'Every stage of a revenue engine needs four layers.'], img('T10'), 1130, 520)),
          ('Announcement posts', ios_post('A1', 'adi', ['I disappeared from LinkedIn for around 2 years.', 'No posts. No comments. Radio silence.'], img('A1'), 2410, 640)),
          ('Webinar announcements', ios_post('EV', 'adi', ["We're going live on Thursday.", 'Free, 60 minutes. Register on the event below.'], ev, 1360, 410))]
    cs = ''.join(f'<div class="cx-c"><b>{E(t)}</b><div class="cx-w">{p_}</div></div>' for t, p_ in ph)
    return f"""<section class="slide" id="s-cidx" data-title="How do you use content at scale?" data-bg="dim" data-reel="7">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Content</p>
  <h2 class="t t27" data-a="words" data-d=".2">How do you use content in a way that <span class="a">works at scale?</span></h2>
  <div class="cxs" data-a="stagger" data-d=".6" data-st=".1">{cs}</div>
  <aside class="notes"><p><b>Content.</b> Five formats, each a real post on an iPhone: the animation plays, the carousel turns its pages, and each screen scrolls down to the comments.</p></aside>
</section>
"""

def organic():
    ch = ''.join(f'<span>{lgi(k)}{n}</span>' for k, n in (('gmail', 'Email'), ('whatsapp', 'WhatsApp'), ('linkedin', 'LinkedIn'), ('googlecalendar', 'Calendar invites')))
    th = ''.join(f'<img src="{C}{f}.jpg" alt="">' for f in ('NA4-poster', 'AC1-p01', 'T10', 'A1'))
    return f"""<section class="slide" id="s-organic" data-title="Outreach is just the first step" data-bg="dim" data-reel="7">
  <p class="cap10 v20-k k26" data-a="fade" data-d=".1">Outreach is just the first step</p>
  <h2 class="t t26d" data-a="words" data-d=".2">You also need to be pushing out <span class="a">organic content.</span></h2>
  <div class="og-a card" data-a="rise" data-d=".7"><span class="og-k">&#10003; Outreach</span><b>Reaches your market</b><div class="og-ch">{ch}</div></div>
  <svg class="war og-arr" viewBox="0 0 80 40" data-a="draw" data-d="1"><path d="M4 20H72M58 8l14 12-14 12"/></svg>
  <div class="og-b card" data-a="rise" data-d="1.1"><span class="og-k n">Next: organic content</span><b>Warms your market every day</b><div class="og-th">{th}</div></div>
  <aside class="notes"><p><b>Transition.</b> Outreach is just the first step; organic content warms the market every day.</p></aside>
</section>
"""

def warm():
    src = [('Likers', '12,480', '<svg class="lgi g" viewBox="0 0 24 24"><path d="M7 10v10H4V10h3Zm2 10V10l4-7c1.3 0 2.2 1 2 2.3L14.5 9H19a2 2 0 0 1 2 2.3l-1.2 6.8A2.3 2.3 0 0 1 17.5 20H9Z"/></svg>'),
           ('Commenters', '4,210', '<svg class="lgi g" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5Z"/></svg>'),
           ('Sharers', '860', '<svg class="lgi g" viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3M18 7v5M6 17v-5"/></svg>'),
           ('Profile followers', '23,900', '<svg class="lgi g" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 8v6M14 11h6"/></svg>')]
    ss = ''.join(f'<div class="wsrc card">{ic_}<div><b>{n}</b><span>{k} this month</span></div></div>' for n, k, ic_ in src)
    ppl = [('Emma Clarke', 'Founder, Hollowfield Advisory', 'Commented “OMNI”', True, '92'),
           ('Daniel Okafor', 'CEO, Ledgerline', 'Liked 3 posts', True, '84'),
           ('Tom Reyes', 'Student, marketing', 'Shared a carousel', False, '18'),
           ('Sofia Marino', 'VP Sales, Quarry Logistics', 'Follows Adi', True, '77')]
    pr = ''.join(f'<div class="wq{"" if ok else " no"}"><span class="av27">{n[0]}</span><div><b>{E(n)}</b><span>{E(t)} · {E(why)}</span></div>'
                 f'<em>{sc}</em><i>{"Fit" if ok else "Not a fit"}</i></div>' for n, t, why, ok, sc in ppl)
    fu = [('gmail', 'Email', 'Emma, you asked for the Omni-Channel system. Here is how advisory firms run it with two AEs.'),
          ('linkedin', 'LinkedIn', 'Daniel, saw you liked the post on outreach limits. Want the card we use at Ledgerline’s size?'),
          ('whatsapp', 'WhatsApp', 'Sofia, the live walkthrough is Thursday at 11. I saved you a seat.')]
    fs = ''.join(f'<div class="wf card">{lgi(k)}<div><b>{t}</b><p>{E(m)}</p></div></div>' for k, t, m in fu)
    return f'''<section class="slide" id="s-warm" data-title="The best prospect list is already warm" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Content at scale &middot; The warm list</p>
  <h2 class="t t27" data-a="words" data-d=".2">The best prospect list is the people <span class="a">your content already warmed.</span></h2>
  <div class="wcol w1" data-a="stagger" data-d=".7" data-st=".1"><span class="wk">Everyone who engaged</span>{ss}</div>
  <svg class="war a1" viewBox="0 0 80 40" data-a="draw" data-d="1.1"><path d="M4 20H72M58 8l14 12-14 12"/></svg>
  <div class="wcol w2 card" data-a="rise" data-d="1.2"><span class="wk">AI qualification</span>{pr}</div>
  <svg class="war a2" viewBox="0 0 80 40" data-a="draw" data-d="1.6"><path d="M4 20H72M58 8l14 12-14 12"/></svg>
  <div class="wcol w3" data-a="stagger" data-d="1.7" data-st=".14"><span class="wk">AI-personalised follow-up</span>{fs}</div>
  <aside class="notes"><p><b>The warm list.</b> Likers, commenters, sharers and profile followers all go through AI qualification; the fits get an AI-personalised follow-up on email, LinkedIn and WhatsApp.</p></aside>
</section>
'''

def repurpose():
    src = (f'<div class="rp-src card"><span class="wk">One piece</span><div class="rp-img"><img src="{C}NA4-poster.jpg" alt=""></div>'
           f'<b>The Omni-Channel Outreach System</b><span>AI animated image, LinkedIn</span></div>')
    acts = ''.join(f'<div class="rp-a"><b>{t}</b><span>{d}</span></div>' for t, d in (('Repurpose', 'New shape for each platform'), ('Republish', 'On every channel, on schedule'), ('Retheme', 'Restyled by AI to fit each audience')))
    plats = [('instagram', 'Instagram', 'Reel and carousel'), ('facebook', 'Facebook', 'Post and group'), ('youtube', 'YouTube', 'Shorts'), ('x', 'X', 'Thread'), ('tiktok', 'TikTok', 'Short video')]
    ps = ''.join(f'<div class="rp-p">{ICONS.get(k, "")}<div><b>{n}</b><span>{d}</span></div></div>' for k, n, d in plats)
    days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    thumbs = ['NA4-poster', 'AC1-p01', 'T10', 'RA2-poster', 'HC1-p01', 'AG7-poster', 'A1', 'T9', 'A4-p01', 'AC1-p02']
    cells = [['linkedin', 'instagram'], ['youtube', 'x'], ['facebook', 'tiktok'], ['linkedin', 'instagram', 'x'], ['youtube', 'tiktok'], ['instagram'], ['x', 'facebook']]
    k = 0
    cols = ''
    for d, ch in zip(days, cells):
        items = ''
        for p in ch:
            icon = lgi('linkedin', 'pi') if p == 'linkedin' else (lgi('youtube', 'pi') if p == 'youtube' and 'youtube' not in ICONS else ICONS.get(p, ''))
            items += f'<div class="rc-i"><img src="{C}{thumbs[k % len(thumbs)]}.jpg" alt="">{icon}</div>'
            k += 1
        cols += f'<div class="rc-d"><span>{d}</span>{items}</div>'
    cal = f'<div class="rc card"><div class="rc-h"><b>Content calendar</b><span>23 to 29 Nov</span></div><div class="rc-g">{cols}</div></div>'
    return f'''<section class="slide" id="s-repurpose" data-title="Automated repurposing workflows" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Content at scale &middot; Repurposing</p>
  <h2 class="t t27" data-a="words" data-d=".2">Create once. <span class="a">Repurpose, republish, retheme.</span></h2>
  {src.replace('class="rp-src card"', 'class="rp-src card" data-a="rise" data-d=".5"')}
  <div class="rp-as" data-a="stagger" data-d=".8" data-st=".12">{acts}</div>
  <div class="rp-ps" data-a="stagger" data-d="1.1" data-st=".08">{ps}</div>
  <div data-a="rise" data-d=".9">{cal}</div>
  <aside class="notes"><p><b>Automated repurposing.</b> Every carousel or animated image is repurposed, republished and rethemed by AI workflows for Instagram, Facebook, YouTube, X and TikTok, and lands in the content calendar.</p></aside>
</section>
'''

def ads():
    org = (f'<div class="ad-o card"><span class="wk">Organic</span><div class="ad-au"><img src="{C}av-adi.jpg" alt=""><div><b>Adithya Murali</b><span>3d · Organic post</span></div></div>'
           f'<div class="ad-im"><img src="{C}AG7-poster.jpg" alt=""></div><div class="ad-st"><span><b>212K</b> impressions</span><span><b>1,480</b> comments</span><span class="hi"><b>296</b> leads</span></div></div>')
    boost = (f'<div class="ad-b card"><span class="wk">Boosted</span><div class="ad-au"><img src="{C}av-adi.jpg" alt=""><div><b>Adithya Murali</b><span>Promoted</span></div></div>'
             f'<div class="ad-im"><img src="{C}AG7-poster.jpg" alt=""></div><div class="ad-cta"><span>Get the AI SDR System</span><i>Download</i></div></div>')
    rows = [('GOODBYE SDR AGENCIES. HELLO CLAUDE.', 'AI animated image', '296', True), ('YOUR NEXT BUYER IS IGNORING YOUR EMAILS', 'AI animated image', '214', True),
            ('Lessons from 11 webinars', 'Carousel', '74', False), ('I disappeared from LinkedIn for 2 years', 'Announcement', '38', False)]
    rs = ''.join(f'<div class="ad-r{" w" if w else ""}"><div><b>{E(t)}</b><span>{f}</span></div><em>{l}</em><i>{"Turn into an ad" if w else "Keep organic"}</i></div>' for t, f, l, w in rows)
    tbl = f'<div class="ad-t card"><div class="ad-th"><span>Post</span><span>Leads</span><span></span></div>{rs}</div>'
    return f'''<section class="slide" id="s-ads" data-title="How do you run ads the right way?" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Ads</p>
  <h2 class="t t27" data-a="words" data-d=".2">How do you run ads <span class="a">the right way?</span></h2>
  <p class="b b27" data-a="rise" data-d=".5">Boost what already won organically. Retheme the posts that bring leads into ads.</p>
  <div data-a="rise" data-d=".7">{org}</div>
  <svg class="war ad-arr" viewBox="0 0 80 40" data-a="draw" data-d="1"><path d="M4 20H72M58 8l14 12-14 12"/></svg>
  <div data-a="rise" data-d="1.1">{boost}</div>
  <div data-a="rise" data-d="1.3">{tbl}</div>
  <aside class="notes"><p><b>Ads.</b> When an organic post performs, boost that same post. Find the posts that bring leads directly, retheme them and run them as ads.</p></aside>
</section>
'''

def adtest():
    thumbs = ['NA4-poster', 'RA2-poster', 'AG7-poster', 'AC1-p01', 'HC1-p01', 'T10', 'T9', 'A1', 'A4-p01', 'AC1-p02', 'HC1-p02', 'AC1-p03', 'HC1-p03', 'AC1-p04', 'HC1-p04', 'event-banner', 'NA4-poster', 'RA2-poster', 'T10', 'A4-p01']
    ctr = ['0.4%', '0.6%', '3.8%', '0.5%', '0.7%', '0.3%', '0.6%', '0.4%', '0.8%', '0.5%', '0.3%', '0.6%', '0.4%', '0.5%', '0.7%', '4.6%', '0.6%', '0.4%', '0.5%', '0.3%']
    cs = ''.join(f'<div class="at-c{" w" if float(c[:-1]) > 2 else ""}"><img src="{C}{t}.jpg" alt=""><span>{c} CTR</span></div>' for t, c in zip(thumbs, ctr))
    return f'''<section class="slide" id="s-adtest" data-title="Test 20+ ad creatives every day" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Ads &middot; Testing</p>
  <h2 class="t t27" data-a="words" data-d=".2">Test <span class="a">20+ creatives</span> every day.</h2>
  <p class="b b27" data-a="rise" data-d=".5">Most will flop. A few outliers carry your traffic, and you only find them by testing at volume.</p>
  <div class="at-g" data-a="stagger-pop" data-d=".8" data-st=".04">{cs}</div>
  <div class="at-k card" data-a="rise" data-d="1.6"><div><b>20+</b><span>creatives and formats a day</span></div><div><b>2</b><span>outliers today</span></div><div class="hi"><b>Scale</b><span>the winners, retire the rest</span></div></div>
  <aside class="notes"><p><b>Ad testing.</b> At least 20 creatives and formats every day to find the few outliers that drive traffic.</p></aside>
</section>
'''


def cpanel():
    cols = [('Prospect list', '<svg class="lgi g" viewBox="0 0 24 24"><ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>', ['Full addressable market acquired', 'Merged, de-duplicated, verified', 'AI research on every prospect']),
            ('Cold email', lgi('gmail'), ['10 domains, 20 inboxes', 'Warmup on, 5 to 30 a day', 'Every email personalised by AI']),
            ('Calendar invites', lgi('googlecalendar'), ['50 Workspace accounts', '60-day warmup done', '200+ invites per account']),
            ('LinkedIn outreach', lgi('linkedin'), ['Team profiles rebranded', 'Accounts connected to Tantra', 'Follow-ups running']),
            ('Content and organic', '<img class="lgi" src="assets/logo/tantra-logo.webp" alt="">', ['AI animated image posts live', 'Warm list qualified by AI', 'Repurposed to 5 platforms']),
            ('Paid ads', lgi('meta'), ['Organic winners boosted', 'Lead posts rethemed as ads', '20+ creatives tested a day'])]
    cs = ''
    for t, icon, items in cols:
        li = ''.join(f'<li><i></i>{E(x)}</li>' for x in items)
        cs += f'<div class="tg-c"><div class="tg-h">{icon}<b>{E(t)}</b><em>Done</em></div><ul>{li}</ul></div>'
    return f"""<section class="slide" id="s-cpanel" data-title="The traffic engine: all done" data-bg="dim" data-reel="9">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Control panel &middot; Tantra CRM</p>
  <h2 class="t t27" data-a="words" data-d=".2">The traffic engine: <span class="a">all of these are done.</span></h2>
  <div class="tg-win card" data-a="rise" data-d=".5"><div class="cp-bar"><img src="assets/logo/tantra-logo.webp" alt=""><b>Tantra CRM</b><span>Control panel &middot; Webinar funnel &middot; Stage 1: Traffic generation engine</span><i>Live</i></div>
    <div class="tg-g">{cs}</div><div class="tg-f"><span class="tg-x"><i></i>Stage 1 complete: traffic generation engine, end to end</span><span>Next: Stage 2, conversion mechanisms</span></div></div>
  <aside class="notes"><p><b>Control panel.</b> Every part of the traffic engine ticks green one by one: prospect list, cold email, calendar invites, LinkedIn, content and ads. Stage 1 complete.</p></aside>
</section>
"""

FN = [('fn-webinar', 'Webinar funnels', True), ('fn-vsl', 'Video sales letters', False), ('fn-community', 'Community funnels', False),
      ('fn-launch', 'Product launch funnels', False), ('fn-book', 'Book funnels', False), ('fn-wj', 'Workshop funnels', False)]

def conv():
    ch = [('01', 'Generating traffic and leads', 'Solved: outreach, content and ads', 'done'), ('02', 'Closing leads into deals and revenue', 'Now: conversion mechanisms', 'now'),
          ('03', 'Sales and marketing process and automation', 'Next', '')]
    cs = ''.join(f'<div class="cv-c {st}"><span class="cv-k">Chasm {n}</span><b>{E(t)}</b><span class="cv-d">{"&#10003; " if st == "done" else ""}{E(d)}</span></div>' for n, t, d, st in ch)
    return f"""<section class="slide" id="s-conv" data-title="Step 2: Converting leads into revenue" data-bg="dim" data-tr="sweep" data-reel="7">
  <p class="cap10 v20-k k26" data-a="fade" data-d=".1">Step 02 &middot; Conversion mechanisms</p>
  <h2 class="t t26d" data-a="words" data-d=".2">Converting leads into <span class="a">deals and revenue.</span></h2>
  <p class="b b26d" data-a="rise" data-d=".6">The traffic engine solved the lead problem. Now we turn those leads into booked calls.</p>
  <div class="cvs" data-a="stagger" data-d=".9" data-st=".14">{cs}</div>
  <aside class="notes"><p><b>Step 2.</b> Chasm one is solved; chasm two is closing leads into deals and revenue, and it starts with conversion mechanisms.</p></aside>
</section>
"""

def mechs():
    t = ''.join(f'<div class="mx{" on" if on else ""}"><div class="mx-p"><img src="assets/r12/{f}.webp" alt=""></div><b>{E(n)}</b>{"<span>Deep dive next</span>" if on else ""}</div>' for f, n, on in FN)
    return f"""<section class="slide" id="s-mechs" data-title="Conversion mechanisms" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Step 02 &middot; Conversion mechanisms</p>
  <h2 class="t t27" data-a="words" data-d=".2">Remember the <span class="a">conversion mechanisms?</span></h2>
  <p class="b b27" data-a="rise" data-d=".5">Each one warms a buyer up before the ask. Today we go deep on the webinar.</p>
  <div class="mxs" data-a="stagger" data-d=".7" data-st=".1">{t}</div>
  <aside class="notes"><p><b>Conversion mechanisms.</b> The six funnels from the start of the session; now the webinar, element by element.</p></aside>
</section>
"""

def welem():
    bw = lambda u: f'<div class="bw29"><i></i><i></i><i></i><span>{u}</span></div>'
    st = [('The Webinar Presentation', ['Built slide by slide from what converts across 400+ brands', 'Teach first, then the offer at the right minute', 'A run of show timed to the minute, with live Q&amp;A'],
           '<div class="we-scr we-deck"><img src="assets/conv/deck.webp" alt=""><i>LIVE</i></div>'),
          ('The Registration Page', ['One promise in the headline, a live countdown', 'Proof above the fold: 200K registrations, 400+ brands', 'One button: save my seat'],
           f'<div class="we-scr">{bw("webinar.sellwithtantra.com")}<img src="assets/conv/reg.webp" alt=""></div>'),
          ('The Registration Form', ['Name, email and phone, nothing more', 'The phone number powers WhatsApp and SMS reminders', 'Bot check and consent, then straight into the CRM'],
           f'<div class="we-scr">{bw("webinar.sellwithtantra.com")}<img src="assets/conv/form.webp" alt=""></div>'),
          ('The Thank-You Pages', ['Seat reserved: a short video and survey open the AI RevOps Revenue Calculator', 'Then three steps: join WhatsApp, add it to your calendar, confirm', 'Every step lifts show-up before the day'],
           f'<div class="we-two"><div class="we-scr">{bw("/thank-you")}<img src="assets/conv/ty.webp" alt=""></div><div class="we-scr">{bw("/confirmation")}<img src="assets/conv/conf.webp" alt=""></div></div>')]
    names = ['Presentation', 'Registration Page', 'Registration Form', 'Thank-You Pages', 'Nurture']
    hs = ''.join(f'<h2 class="t t27" data-only="{i}" data-a="words">{t}</h2>' for i, (t, _, _) in enumerate(st))
    bs = ''.join(f'<div class="we-b" data-only="{i}" data-a="stagger" data-st=".1">' + ''.join(f'<div class="st29"><span class="sn29">{k}</span><div><b>{b}</b></div></div>' for k, b in enumerate(bl, 1)) + '</div>' for i, (_, bl, _) in enumerate(st))
    ms = ''.join(f'<div class="we-m" data-only="{i}" data-a="rise">{m}</div>' for i, (_, _, m) in enumerate(st))
    tabs = ''.join(f'<span data-only="{i}" data-a="fade">' + ''.join(f'<i class="{"on" if k == i else ""}">{E(x)}</i>' for k, x in enumerate(names)) + '</span>' for i in range(len(st)))
    return f"""<section class="slide" id="s-welem" data-title="The webinar funnel, element by element" data-bg="dim" data-steps="{len(st) - 1}" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Step 02 &middot; The webinar funnel</p>
  {hs}
  <div class="we-tabs">{tabs}</div>
  {bs}{ms}
  <aside class="notes"><p><b>The webinar funnel, element by element.</b> Four clicks: the presentation, the registration page, the registration form, the thank-you pages.</p></aside>
</section>
"""

SMS_I = '<svg class="lgi g" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01" stroke-width="3"/></svg>'
CALL_I = '<svg class="lgi g" viewBox="0 0 24 24"><path d="M6.6 3.5 9.4 7 7.8 9.4a12 12 0 0 0 6.8 6.8l2.4-1.6 3.5 2.8-1.7 3.1C11 20.5 3.5 13 3.5 5.2l3.1-1.7Z"/></svg>'
def chi(k):
    return SMS_I if k == 'sms' else (CALL_I if k == 'call' else lgi('gmail' if k == 'mail' else k))

def nurture():
    cols = ['On registering', '24 hours before', '1 hour before', '15 min before', 'Live now']
    rows = [('gmail', 'Email', [1, 1, 1, 0, 1]), ('whatsapp', 'WhatsApp', [1, 1, 1, 0, 1]), ('sms', 'SMS', [0, 0, 1, 1, 0]), ('googlecalendar', 'Calendar invite', [1, 0, 0, 0, 0]), ('call', 'AI call', [0, 1, 0, 0, 0])]
    head = '<div></div>' + ''.join(f'<span>{c}</span>' for c in cols)
    body = ''.join(f'<div class="nu-ch">{chi(k)}<b>{n}</b></div>' + ''.join(f'<i class="{"on" if v else ""}"></i>' for v in vs) for k, n, vs in rows)
    bubble = '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 4C7 4 3 7.4 3 11.6c0 2.4 1.3 4.5 3.3 5.9L5.6 20l3.2-1.7c1 .3 2.1.4 3.2.4 5 0 9-3.4 9-7.6S17 4 12 4Z"/></svg>'
    APP = {'whatsapp': ('#fff', lgi('whatsapp')), 'sms': ('#34C759', bubble), 'gmail': ('#fff', lgi('gmail')), 'cal': ('#fff', lgi('googlecalendar'))}
    nt = [('whatsapp', 'now', 'Tantra', 'Hi Emma, we go live in 1 hour. Your link: webinar.sellwithtantra.com/live'),
          ('sms', '2m ago', 'Tantra', 'We start in 15 minutes. Tap to join: sellwithtantra.com/j/7Kq'),
          ('cal', '15m ago', 'How 400+ Brands Use AI Funnels', 'Today, 11:00 AM to 12:00 PM'),
          ('gmail', '1h ago', 'Adithya Murali', 'Starting in an hour: here is what to bring')]
    ns = ''.join(f'<div class="lk-n"><span class="lk-i" style="background:{APP[k][0]}">{APP[k][1]}</span><div><div class="lk-h"><b>{E(t)}</b><time>{tm}</time></div><p>{E(m)}</p></div></div>' for k, tm, t, m in nt)
    lock = phone(f'<div class="lk-d">Thursday 26 November</div><div class="lk-t">10:45</div><div class="lk-ns">{ns}</div><div class="lk-b"><span>{ic("plus")}</span><span>{ic("camera")}</span></div>', 'lk')
    callp = phone('<div class="cl-top"><span>AI call</span><b>Tantra Assistant</b><em>About Thursday&#39;s live session</em></div>'
                  '<div class="cl-av"><img src="assets/logo/tantra-logo.webp" alt=""></div>'
                  '<div class="cl-tx"><p>&ldquo;Hi Emma, it&#39;s Tantra&#39;s assistant. Quick reminder: we go live tomorrow at 11. Shall I send the link on WhatsApp?&rdquo;</p></div>'
                  f'<div class="cl-o"><span><i>{ic("phone")}</i>Remind Me</span><span><i>{ic("comment")}</i>Message</span></div>'
                  f'<div class="cl-btn"><span class="dc"><i>{ic("phone")}</i>Decline</span><span class="ac"><i>{ic("phone")}</i>Accept</span></div>', 'cl')
    return f"""<section class="slide" id="s-nurture2" data-title="Five channels make sure they show up" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Step 02 &middot; The webinar funnel &middot; Nurture</p>
  <h2 class="t t27" data-a="words" data-d=".2">Five channels make sure <span class="a">they show up.</span></h2>
  <div class="nu-g card" data-a="rise" data-d=".5">{head}{body}</div>
  <div class="nu-ph" data-a="stagger" data-d=".9" data-st=".2"><div class="nu-w">{lock}<span>WhatsApp, SMS, calendar and email</span></div><div class="nu-w">{callp}<span>The AI reminder call</span></div></div>
  <aside class="notes"><p><b>Nurture.</b> Once they register: email, WhatsApp, SMS, a calendar invite and an AI call, each at the right time, so they actually join.</p></aside>
</section>
"""

def wire():
    pg = lambda img, t, s_: f'<div class="wr-pg"><div class="wr-th"><img src="assets/conv/{img}.webp" alt=""></div><b>{t}</b><span>{s_}</span></div>'
    rem = [('gmail', 'Email', 'On registering, 24h, 1h, live'), ('whatsapp', 'WhatsApp', '24h, 1h, live'), ('sms', 'SMS', '1h, 15 min'),
           ('googlecalendar', 'Calendar invite', 'On registering'), ('call', 'AI call', '24 hours before')]
    rs = ''.join(f'<div class="wr-r">{chi(k)}<b>{n}</b><span>{t}</span></div>' for k, n, t in rem)
    return f"""<section class="slide" id="s-wire" data-title="The webinar funnel, orchestrated end to end" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Step 02 &middot; The webinar funnel &middot; Orchestration</p>
  <h2 class="t t27" data-a="words" data-d=".2">The whole webinar funnel, <span class="a">orchestrated.</span></h2>
  <svg class="wr-w" viewBox="0 0 1640 680" preserveAspectRatio="none" data-a="draw" data-d="1"><path d="M445 110H600"/><path d="M832 110H930"/><path d="M1162 110H1260"/><path d="M1450 228V300Q1450 315 1435 315H335Q320 315 320 330V400"/><path d="M640 480H860"/><path d="M1092 480H1190"/></svg>
  <div class="wr-box b1" data-a="rise" data-d=".5"><span class="wr-k">Registration funnel</span><div class="wr-row">{pg('reg', 'Registration page', 'Save my seat')}{pg('form', 'Form', 'Name, email, phone')}</div></div>
  <div class="wr-box b2" data-a="rise" data-d=".6"><span class="wr-k">Then</span>{pg('ty', 'Thank-you page', 'Video and survey')}</div>
  <div class="wr-box b3" data-a="rise" data-d=".7"><span class="wr-k">Then</span>{pg('vip', 'Upsell page', 'The Tantra RevOps OS')}</div>
  <div class="wr-box b4" data-a="rise" data-d=".8"><span class="wr-k">Then</span>{pg('conf', 'Confirmation page', 'WhatsApp, calendar, confirm')}</div>
  <div class="wr-box b5" data-a="rise" data-d="1.1"><span class="wr-k">Reminders on every channel</span><div class="wr-rs">{rs}</div></div>
  <div class="wr-box b6" data-a="rise" data-d="1.2"><span class="wr-k">The live session</span>{pg('deck', 'Live webinar', 'Teach, then the offer')}</div>
  <div class="wr-box b7" data-a="rise" data-d="1.3"><span class="wr-k">Then</span><div class="wr-crm"><img src="assets/logo/tantra-logo.webp" alt=""><b>Revenue and deal pipeline</b><span>Every attendee and no-show lands in the CRM</span></div></div>
  <aside class="notes"><p><b>Orchestration.</b> Registration page and form, thank-you page, upsell, confirmation; reminders on email, WhatsApp, SMS, calendar and an AI call at set times; the live session; then the revenue and deal pipeline.</p></aside>
</section>
"""

def pipe():
    cols = [('Call booked', [('Quarry Logistics', 'Sofia Marino', '$18K')], [('mail', 'Confirmation email'), ('whatsapp', 'WhatsApp confirmation'), ('sms', 'SMS reminder 1h before')]),
            ('No-show', [('Ledgerline', 'Daniel Okafor', '$15K')], [('sms', 'No-show SMS: rebook in one tap'), ('mail', 'No-show email with the recording')]),
            ('First call done', [('Keystone Consulting', 'James Whitaker', '$30K')], [('mail', 'Case studies sent'), ('whatsapp', 'Thank-you on WhatsApp')]),
            ('Second call booked', [('Clearpath', 'Hannah Price', '$22K')], [('mail', 'A follow-up through the week'), ('whatsapp', 'WhatsApp check-in')]),
            ('Deal signed', [('Meridian Labs', 'Grace Hollis', '$40K')], [('mail', 'Proposal and contract'), ('mail', 'Due diligence pack'), ('mail', 'Case studies and onboarding')])]
    cs = ''
    for i, (t, deals, au) in enumerate(cols):
        ds = ''.join(f'<div class="pk-d"><b>{E(c)}</b><span>{E(n)}</span><em>{v}</em></div>' for c, n, v in deals)
        mv = '<div class="pk-d mv"><b>Hollowfield Advisory</b><span>Emma Clarke</span><em>$24K</em></div>'
        aus = ''.join(f'<li>{chi(k)}{E(x)}</li>' for k, x in au)
        cs += f'<div class="pk-c" data-i="{i}"><div class="pk-h"><b>{E(t)}</b></div>{mv}{ds}<div class="pk-a"><span>When a deal enters</span><ul>{aus}</ul></div></div>'
    toasts = [('whatsapp', 'WhatsApp · Tantra', 'Emma, your call is confirmed for Tuesday at 10:00 AM. Here is the link.'),
              ('sms', 'Messages · Tantra', 'Missed you today, Emma. Pick a new time in one tap: sellwithtantra.com/r/9Zp'),
              ('mail', 'Gmail · Adithya Murali', 'Emma, as promised: three case studies from advisory firms like Hollowfield.'),
              ('mail', 'Gmail · Adithya Murali', 'Looking forward to Thursday. One question before we meet...'),
              ('mail', 'Gmail · Adithya Murali', 'Your proposal, contract and due diligence pack are attached.')]
    ts = ''.join(f'<div class="pk-t" data-i="{i}">{chi(k)}<div><b>{E(a)}</b><p>{E(m)}</p></div></div>' for i, (k, a, m) in enumerate(toasts))
    return f"""<section class="slide" id="s-pipe" data-title="Configure your revenue and deal pipeline" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Revenue and deal pipeline</p>
  <h2 class="t t27" data-a="words" data-d=".2">Configure your <span class="a">revenue and deal pipeline system.</span></h2>
  <p class="b pk-b" data-a="rise" data-d=".4">Use any CRM you want. We use our own infrastructure: <b>Tantra</b>.</p>
  <div class="pk card" data-a="rise" data-d=".5"><div class="cp-bar"><img src="assets/logo/tantra-logo.webp" alt=""><b>Tantra CRM</b><span>Pipeline &middot; Webinar deals &middot; Kanban</span><i>Live</i></div><div class="pk-g">{cs}</div></div>
  <div class="pk-ts">{ts}</div>
  <aside class="notes"><p><b>Revenue and deal pipeline.</b> Use any CRM you want; we use our own infrastructure, Tantra. Every stage triggers its own sequence: confirmations, no-show reminders, case studies after the first call, a follow-up through the week before a second call, and the proposal, contract, due diligence and case studies on signing.</p></aside>
</section>
"""

def ltn():
    import random
    rnd = random.Random(7)
    ch = [('whatsapp', 'WhatsApp', ['Emma, quick one: the 3 numbers we check every Monday.', 'New case study: 7 to 321 live. Want it?', 'Saw Hollowfield is hiring. Need a pipeline before the AEs start?', 'Thursday is live again. Saved you a seat.', 'One prompt that writes a whole cold email thread. Yours?']),
          ('sms', 'SMS', ['Tantra: this week’s 2-minute RevOps tip is in your inbox.', 'Live again Thursday at 11. Reply YES for the link.', 'New: the AI SDR setup, free. Reply SDR.', 'Your Revenue Growth Plan is ready to pick up.', 'Book a strategy call in one tap: jointantra.com/book']),
          ('linkedin', 'LinkedIn', ['Emma, loved your post on longer sales cycles. Here’s what fixed it for one client.', 'Congrats on the new hires. How are you onboarding them?', 'Sharing a carousel you might like: 11 webinars in 9 slides.', 'Open to a 20-minute look at your pipeline this month?', 'We just published the calendar invite blueprint. Want it?']),
          ('gmail', 'Email', ['The one step that leaks most funnels', 'How Growth Idea booked 80 sales calls', 'Your persona from 20 customers', 'Why your invites land in spam (and the fix)', 'A pipeline where no deal goes quiet']),
          ('news', 'AI newsletter', ['Emma’s edition: advisory firms and longer sales cycles', 'This week for Hollowfield: 3 plays for CFO buyers', 'Personalised: what changed in B2B outreach this month', 'Your edition: webinars that convert for advisory', 'For Emma: pricing pages that warm CFOs up'])]
    NEWS = '<svg class="lgi g" viewBox="0 0 24 24"><path d="M5 4h11v16H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1Z"/><path d="M16 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3"/></svg>'
    icon = lambda k: NEWS if k == 'news' else chi(k)
    cols = ''
    for j, (k, n, msgs) in enumerate(ch):
        cards = ''
        for w in range(1, 11):
            m = msgs[(w + j) % len(msgs)]
            cards += f'<div class="lt-m"><div class="lt-h">{icon(k)}<b>{n}</b><span>Week {w + j * 3}</span></div><p>{E(m)}</p></div>'
        cols += f'<div class="lt-c"><div class="lt-ch">{icon(k)}<b>{n}</b><span>{"2 a week" if k in ("gmail", "news") and False else "Every week"}</span></div><div class="lt-v"><div class="lt-t" style="--dur:{[38, 46, 42, 50, 44][j]}s">{cards}{cards}</div></div></div>'
    pts = [('52 weeks, multi-channel', 'One WhatsApp, one SMS and one LinkedIn message every week'), ('Two emails a week', 'One email, plus a personalised AI newsletter'),
           ('Back into the pipeline', 'Every touch invites them back to a sales call')]
    ps = ''.join(f'<div class="st29"><span class="sn29">{i}</span><div><b>{a}</b><span>{b}</span></div></div>' for i, (a, b) in enumerate(pts, 1))
    return f"""<section class="slide" id="s-ltn" data-title="Long-term nurture: 52 weeks" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Long-term nurture</p>
  <h2 class="t t27" data-a="words" data-d=".2">52 weeks of nurture, <span class="a">on every channel.</span></h2>
  <div class="lt-p" data-a="stagger" data-d=".5" data-st=".12"><div class="lt-n card"><b>52</b><span>weeks</span><b>5</b><span>touches a week</span></div>{ps}</div>
  <div class="lt-g" data-a="fade" data-d=".6">{cols}</div>
  <aside class="notes"><p><b>Long-term nurture.</b> At least 52 weeks: one WhatsApp, one SMS and one LinkedIn message a week, plus two emails, one of them a personalised AI newsletter, to bring people back into the pipeline and onto sales calls.</p></aside>
</section>
"""

def q3():
    qs = ['How can I generate leads?', 'How do I close deals with the right sales frameworks?', 'How do I nurture leads properly to get them to convert?']
    ls = ''
    for i, q in enumerate(qs):
        ls += (f'<div class="q3-l" data-step="{i}" data-a="rise"><span class="q3-q">{E(q)}<i class="q3-x" data-step="{i + 1}" data-a="grow-x"></i></span>'
               f'<em data-step="{i + 1}" data-a="fade">Not the real question</em></div>')
    return f"""<section class="slide" id="s-q3" data-title="The actual question" data-bg="dim" data-steps="3" data-reel="6">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">So what's the actual question?</p>
  <div class="q3-ls">{ls}</div>
  <div class="q3-f card" data-step="3" data-a="rise"><span>The actual question is</span><b>How can we set up a system that handles the end-to-end conversion of a cold prospect to <em>money in the bank</em>, and build trust at scale?</b></div>
  <aside class="notes"><p><b>The actual question.</b> Three clicks strike out the usual questions: generating leads, closing with the right sales frameworks, nurturing leads to convert. The fourth click: how do we set up a system that converts a cold prospect end to end into money in the bank, and builds trust at scale?</p></aside>
</section>
"""

def trust():
    mech = ''.join(f'<div class="tm"><div class="tm-p"><img src="assets/r12/{f}.webp" alt="" style="--d:{d}s"></div><b>{n}</b></div>' for f, n, d in (('fn-webinar', 'Webinars', 26), ('fn-wj', 'Workshops', 30), ('fn-launch', 'Product launches', 24), ('fn-book', 'Book funnels', 28), ('fn-vsl', 'Video sales letters', 22), ('fn-community', 'Communities', 27)))
    dots = ''.join(f'<i style="--k:{k}"></i>' for k in range(26))
    st = ''.join(f'<div class="tr-s" style="left:{x}%"><b>{n}</b><span>{d}</span></div>' for x, n, d in ((9, 'Cold prospect', 'Never heard of you'), (31, 'Know', 'They see you teach'), (53, 'Like', 'They get real value'), (74, 'Trust', 'They see the proof'), (91, 'Money in the bank', 'They book and buy')))
    return f"""<section class="slide" id="s-trust" data-title="Conversion mechanisms scale trust" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Conversion mechanisms</p>
  <h2 class="t t27" data-a="words" data-d=".2">Conversion mechanisms <span class="a">scale trust building.</span></h2>
  <p class="b b27 tr-b" data-a="rise" data-d=".5">Webinars, workshops, product launches and book funnels drive a large number of people through a journey you designed, and speed them through the know, like and trust cycle.</p>
  <div class="tr-mc" data-a="stagger" data-d=".8" data-st=".08">{mech}</div>
  <div class="tr card" data-a="rise" data-d="1"><div class="tr-line"><div class="tr-fill"></div><div class="tr-dots">{dots}</div></div>{st}
</div>
  <aside class="notes"><p><b>Trust at scale.</b> Webinars, workshops, product launches and book funnels move a large number of people through a journey you designed, faster through know, like and trust.</p></aside>
</section>
"""

def order():
    w = wire()
    body = w[w.index('<svg class="wr-w"'):w.index('<aside')]
    return f"""<section class="slide" id="s-order" data-title="Thought through and automated" data-bg="dim" data-reel="9">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Conversion mechanisms &middot; The webinar funnel</p>
  <h2 class="t t27" data-a="words" data-d=".2">RevOps processes that convert aren't just creative. <span class="a">They're thought through and automated.</span></h2>
  <div class="or-w">{body}</div>
  <aside class="notes"><p><b>Thought through and automated.</b> People start webinars and say nobody shows up, or it doesn't convert. The ones that convert aren't just creative: every step is thought through and automated, from the registration page to the pipeline.</p></aside>
</section>
"""

def you():
    return """<section class="slide" id="s-you" data-title="How do you build this step by step?" data-bg="dim" data-reel="6">
  <p class="cap10 v20-k k26" data-a="fade" data-d=".1">Your business</p>
  <h2 class="t t26d" data-a="words" data-d=".2">How do you build this <span class="a">step by step?</span></h2>
  <aside class="notes"><p><b>Step by step.</b> How do you build this for your business?</p></aside>
</section>
"""

def shaped():
    co = [('Price point', '$12K engagement'), ('The offer', 'A 6-week Pricing Sprint: new prices live before the next quarter'), ('Positioning', 'The pricing team growing firms don’t have in-house'),
          ('Target audience', 'CFOs and founders of B2B firms, $5MN to $50MN revenue')]
    cs = ''.join(f'<div class="sh-r"><span>{a}</span><b>{E(b)}</b></div>' for a, b in co)
    ps = [('Rachel Moore', 'CFO, Series B SaaS', 'Needs margin before the next raise'), ('Tom Bradley', 'Founder and CEO, services firm', 'Prices by gut, loses deals on price'),
          ('Daniel Hughes', 'VP Finance, logistics', 'Prices out of date after cost rises')]
    pp = ''.join(f'<div class="sh-p"><img src="assets/content/ghost.webp" alt=""><div><b>{a}</b><span>{b}</span><em>{c}</em></div></div>' for a, b, c in ps)
    sm = [('Webinar topic', 'Why growing firms leave 8% margin on the table'), ('Hook', 'Your prices are a year old. Your costs aren’t.'), ('Offer on the call', 'The Pricing Sprint, with a margin review'),
          ('Channels', 'Calendar invites to 40K CFOs, LinkedIn, email'), ('Run of show', '45 minutes: teach, proof, offer, live Q&amp;A'), ('Target', '600 registered, 200 live, 25 calls')]
    sms = ''.join(f'<div><span>{a}</span><b>{b}</b></div>' for a, b in sm)
    tk = ['Prospect list: 40K CFOs, verified', 'Registration page and form', 'Invite copy, personalised by AI', 'Five-channel reminders', 'Webinar deck and script', 'Pipeline stages and automations']
    tks = ''.join(f'<li><i></i>{E(t)}</li>' for t in tk)
    ex = ['Pages live', 'Invites sending', 'Reminders scheduled', 'Pipeline ready']
    exs = ''.join(f'<span><i></i>{e}</span>' for e in ex)
    return f"""<section class="slide" id="s-shaped" data-title="From your business to an AI strategy map" data-bg="dim" data-steps="3" data-reel="6">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Step by step &middot; An example</p>
  <h2 class="t t27" data-a="words" data-d=".2">From your business to <span class="a">a plan the AI can run.</span></h2>
  <div class="sh-co card" data-a="rise" data-d=".5"><span class="wk">Example company</span><b class="sh-n">Hollowfield Advisory</b><span class="sh-w">Pricing advice for CFOs of growing firms</span>{cs}<span class="wk sh-pk">Buyer personas</span>{pp}</div>
  <div class="sh-ai" data-step="1" data-a="fade"><span>AI</span></div>
  <div class="sh-s sh-1 card" data-step="1" data-a="rise"><span class="wk">1 &middot; AI strategy map</span><div class="sh-g">{sms}</div></div>
  <div class="sh-s sh-2 card" data-step="2" data-a="rise"><span class="wk">2 &middot; Build task list</span><ul>{tks}</ul></div>
  <div class="sh-s sh-3 card" data-step="3" data-a="rise"><span class="wk">3 &middot; Execute</span><div class="sh-x">{exs}</div></div>
  <aside class="notes"><p><b>An example.</b> Hollowfield Advisory: price point, offer, positioning, audience and three buyer personas go in; the AI turns them into a strategy map, then a build task list, then we execute.</p></aside>
</section>
"""

def craft():
    ai = ['Researches every prospect', 'Drafts every page, invite and message', 'Sends, reminds and follows up', 'Reports every number, every week']
    you_ = ['Your flair and your voice', 'Your knowledge of the market', 'Your customers and their real pain points', 'The judgement on what goes out']
    a = ''.join(f'<li><i></i>{x}</li>' for x in ai)
    b = ''.join(f'<li><i></i>{x}</li>' for x in you_)
    return f"""<section class="slide" id="s-craft" data-title="AI cannot do it all" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Your human nuance</p>
  <h2 class="t t27" data-a="words" data-d=".2">AI cannot <span class="a">do it all.</span></h2>
  <p class="b b27" data-a="rise" data-d=".5">Your human nuance is what makes the whole system run smoothly.</p>
  <div class="cr-c cr-a card" data-a="rise" data-d=".7"><span class="wk">What AI does</span><ul>{a}</ul></div>
  <div class="cr-plus" data-a="pop" data-d="1">+</div>
  <div class="cr-c cr-b card" data-a="rise" data-d="1.1"><span class="wk">What only you bring</span><ul>{b}</ul></div>
  <aside class="notes"><p><b>AI cannot do it all.</b> Add your own flair, your knowledge of the market and of your customers and their pain points, so the whole system works smoothly.</p></aside>
</section>
"""

def leaks():
    st = [('Reached', '40,000', 100), ('Registered', '600', 72), ('Came live', '144', 50), ('Booked a call', '18', 34), ('Closed', '2', 20)]
    bars = ''.join(f'<div class="lk-st"><div class="lk-bar" style="--h:{h}%"><b>{n}</b></div><span>{t}</span></div>' for t, n, h in st)
    lk = [(1, 'Registration rate 1.5%', 'Sharper invite copy and a clearer title'), (2, 'Only 24% came live', 'More reminders, an AI call, a better confirmation page'),
          (4, 'Sales calls not converting', 'A proper sales framework and sales scripts')]
    ls = ''.join(f'<div class="lk-l" style="--x:{x};--y:{i}" data-step="{i}" data-a="pop"><span class="lk-dr"></span><div><b>{E(a)}</b><em>Fix: {E(b)}</em></div></div>' for i, (x, a, b) in enumerate(lk, 1))
    return f"""<section class="slide" id="s-leaks" data-title="Growth experiments: find the leak, fix it" data-bg="dim" data-steps="3" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Growth experiments and RevOps</p>
  <h2 class="t t27" data-a="words" data-d=".2">Every funnel leaks. <span class="a">Find the leak, fix it.</span></h2>
  <div class="lk-f card" data-a="rise" data-d=".5"><div class="lk-g">{bars}</div>{ls}</div>
  <aside class="notes"><p><b>Leaks.</b> Three clicks: a low registration rate, a low registration-to-attendance rate, and sales calls that don't convert. Each has its own fix.</p></aside>
</section>
"""

def improve():
    runs = [(1, 41, '0.4%', 2), (2, 63, '0.6%', 3), (3, 88, '0.8%', 5), (4, 112, '1.0%', 7), (5, 150, '1.3%', 9), (6, 186, '1.5%', 12), (7, 231, '1.8%', 15), (8, 274, '2.1%', 19)]
    mx = 274
    bars = ''.join(f'<div class="im-b"><div class="im-bar" style="--h:{round(l / mx * 100)}%;--k:{i}"><b>{l}</b></div><span>Run {r}</span></div>' for i, (r, l, rr, c) in enumerate(runs))
    kp = [('People live', '41', '274'), ('Registration rate', '0.4%', '2.1%'), ('Sales calls booked', '2', '19')]
    ks = ''.join(f'<div class="card"><span>{a}</span><p><em>{b}</em><i>&rarr;</i><b>{c}</b></p></div>' for a, b, c in kp)
    return f"""<section class="slide" id="s-improve" data-title="Every run, the numbers improve" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Growth experiments and RevOps</p>
  <h2 class="t t27" data-a="words" data-d=".2">Every run, <span class="a">the numbers improve.</span></h2>
  <p class="b b27" data-a="rise" data-d=".4">Each time you run the webinar, or drive traffic to any conversion mechanism, you fix one leak and the next run converts better.</p>
  <div class="im card" data-a="rise" data-d=".6"><span class="wk">People live, run by run</span><div class="im-g">{bars}</div></div>
  <div class="im-k" data-a="stagger" data-d="1" data-st=".12">{ks}</div>
  <aside class="notes"><p><b>Every run improves.</b> Run 1 to run 8: people live 41 to 274, registration rate 0.4% to 2.1%, sales calls 2 to 19. Illustrative.</p></aside>
</section>
"""

def brain():
    ins = [('400+ brands', 'Every client we have worked with'), ('Every funnel we built', 'Pages, emails, invites and decks'), ('Every webinar’s numbers', 'Reach, registration, show-up, calls'),
           ('What turned into sales', 'Which topic, offer and run of show closed')]
    outs = ['Topic and title', 'The offer', 'Run of show, minute by minute', 'Registration and thank-you pages', 'Invite and reminder copy']
    i_ = ''.join(f'<div class="br-i card"><b>{a}</b><span>{b}</span></div>' for a, b in ins)
    o_ = ''.join(f'<div class="br-o"><span class="ck">&#10003;</span>{o}</div>' for o in outs)
    return f"""<section class="slide" id="s-brain2" data-title="The AI brain behind every webinar" data-bg="dim" data-reel="8">
  <p class="cap10 v20-k k27" data-a="fade" data-d=".1">Step 02 &middot; The AI brain</p>
  <h2 class="t t27" data-a="words" data-d=".2">The AI brain behind <span class="a">every webinar strategy.</span></h2>
  <div class="br-ins" data-a="stagger" data-d=".6" data-st=".1">{i_}</div>
  <svg class="war br-a1" viewBox="0 0 80 40" data-a="draw" data-d="1"><path d="M4 20H72M58 8l14 12-14 12"/></svg>
  <div class="br-c card" data-a="pop" data-d="1.1"><img src="assets/logo/tantra-logo.webp" alt=""><b>The AI brain</b><span>The combined context of 400+ brands and every funnel we built</span></div>
  <svg class="war br-a2" viewBox="0 0 80 40" data-a="draw" data-d="1.4"><path d="M4 20H72M58 8l14 12-14 12"/></svg>
  <div class="br-out card" data-a="rise" data-d="1.5"><span class="wk">Your webinar strategy</span>{o_}</div>
  <aside class="notes"><p><b>The AI brain.</b> It holds the combined context of 400+ brands and every funnel we built, so it knows what actually produces leads and sales, and designs each client's webinar strategy from it.</p></aside>
</section>
"""

def ctacheck():
    """Checkpoint ask (Adi 3 Dec 2026): a copy of the first-ask QR slide, after the webinar funnel, about minute 33. Offer box cta2_checkpoint."""
    return """<section class="slide" id="s-cta1b" data-title="Checkpoint ask" data-bg="dim" data-reel="7">
  <img class="ct-logo" src="assets/logo/tantra-logo.webp" alt="Tantra" data-a="fade" data-d=".1">
  <h2 class="t ct-t" data-a="words" data-d=".2">This funnel booked Growth Idea 80 sales calls. <span class="a">Want yours built?</span></h2>
  <a class="ct-call" href="{{BOOK}}" target="_blank" rel="noopener" data-a="rise" data-d=".7"><span class="ct-k">The next step</span><b>Book your AI Revenue Strategy Call</b><span class="ct-u">{{BOOK_SHOW}}</span><span class="ct-f">Find the link in the chat or on your screen.</span></a>
  <ul class="ct-pts" data-a="stagger" data-d="1" data-st=".1"><li>45 minutes, 1:1 with our team</li><li>Your personalised roadmap, yours to keep either way</li><li>We qualify every company on the call: we're not a fit for everyone</li><li>If accepted, most deals include a 10x ROI guarantee</li></ul>
  {{QR}}
  <aside class="notes"><p><b>Checkpoint ask, about minute 33. Offer box: cta2_checkpoint.</b> This is the funnel behind Growth Idea's 80 sales calls. Book the AI Revenue Strategy Call: scan the code, or find the link in the chat. Then on to the pipeline.</p></aside>
</section>
"""

if __name__ == '__main__':
    out = '<!-- generated by tools/feed.py: content, repurposing and ads sections (round 15). Edit the generator, not this file. -->\n'
    out += organic() + cidx() + feed() + warm() + repurpose() + ads() + adtest() + cpanel()
    out = out.replace('—', ',').replace('–', ' to ')
    open(ROOT + '/src/slides/f.html', 'w').write(out)
    g = '<!-- generated by tools/feed.py: Step 2, conversion mechanisms (round 15). -->\n' + conv() + mechs() + brain() + welem() + nurture() + wire() + ctacheck() + pipe() + ltn() + q3() + trust() + order() + you() + shaped() + craft() + leaks() + improve()
    g = g.replace('—', ',').replace('–', ' to ')
    open(ROOT + '/src/slides/g.html', 'w').write(g)
    print('feed: 7 slides,', len(POSTS), 'posts in the feed')
