"""The talk track in Adi's format (central rule, 19 Nov 2026): for every slide only "Slide N", then the words to say,
with "<<next slide>>" at every click (between slides and between clicks inside a slide). Nothing else: no headings,
no stage directions, no notes.

Slides 1 to 25 are written per click below by number; later slides by slide id (so inserted slides never shift the words).  The rest come from the per-QS sections in src/script_qs.md, placed
on the slide and click each QS entry maps to (tools/qs_map.py), with any bracketed stage direction removed.
Writes SCRIPT.md. Also importable: entry_text(n) gives the same format for QS entry n (used for Tab 40).
usage: python3 tools/script_build.py"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT + '/tools')
from qs_map import M

NEXT = '<<next slide>>'
SRC = open(ROOT + '/src/script_qs.md').read()
QS = {int(m.group(1)): m.group(2).strip() for m in re.finditer(r'## QS (\d+)\n(.*?)(?=\n## QS |\Z)', SRC, re.S)}

def clean(t):
    t = re.sub(r'(^|\n)\s*\([^)]*\)\s*', r'\1', t)
    return re.sub(r'\n{3,}', '\n\n', t).strip()

H = {}
H[1] = [QS[1]]
H[2] = [QS[2]]
H[3] = [QS[3]]
H[4] = [QS[4]]
H[5] = ["""AI and automations can now do insane stuff. Start with content. We use around 50 content formats for the brands we work with, and at least 10 of them have real numbers behind them for pipeline growth.

Take the resource giveaway. This is a real post from Nelbin on our team, two days old: a free pack of 48 Claude skills, agents and templates for marketing. To get it, you comment a keyword. 680 people have commented. Here's Anthony, a Chief Marketing Officer. He typed "MARKETING", and the reply with the link went straight back to him.

Now follow the line. The resource lands in his LinkedIn messages. The next morning, a follow-up email. And the deal opens in our CRM with the source and the keyword on it, so sales can call someone who asked for help straight from a post. Nobody on our team lifted a finger."""]
H[6] = ["""Now run that across every profile on the team, every week. Nelbin's post: 845 comments, people typing "System". Bharath's: 224 comments, people typing "Book". Ipsita's: 449, people typing "Meet". Every comment gets the same follow-up. Together that's more than half a million impressions a month, and $100K in pipeline value every month."""]
H[7] = ["""AI can do insane stuff for your outreach too. One campaign across LinkedIn, which is very good for B2B, plus WhatsApp and email. Look at the marked message on each phone: that's the AI SDR. Someone asks "Does it work for a team of 12?", and the answer and the next step go back in seconds, on every channel."""]
H[8] = ["""Then there's what turns attention into sales calls: conversion engines. This is the conversion mechanism that brought you here: this webinar's own page."""]
H[9] = ["""Conversion mechanisms are what you use to turn cold traffic into revenue in the bank. Let me show you ours, one at a time. A webinar funnel: the registration page you signed up on.""",
        """A video sales letter.""",
        """A community funnel: the 100K MRR Club.""",
        """A product launch: Tantra itself.""",
        """A book funnel: our RevOps Playbook.""",
        """And a workshop funnel. Each one walks your buyer from knowing you, to liking you, to trusting you, until they book a sales call and become a customer. And AI can now build every one of them, end to end."""]
H[10] = [QS[6]]
H[11] = [QS[7]]
H[12] = [QS[8]]
H[13] = ["""But you don't have to take my word for it. 400+ brands run what I'm about to show you today. Messages like these come in every week: calls booked, launches closed, show rates up.""",
         """Shweta, Growth Idea, a UK coaching group: 80 sales calls from 11 webinars, 765,105 people reached, and revenue from $1.5MN to $1.9MN a year.""",
         """Sailesh Paul, Neural IT, which serves personal-injury law firms: seven times more people live, from 17 to 127, with outreach up from 10,000 to 50,560 per webinar.""",
         """Susanne, FintechCircle: 17 sales calls in three episodes, and 175 programme applications.""",
         """Ajit Thomas, Cavli Wireless: from $1.5MN to $15MN in ARR, now valued at $35MN.""",
         """Tom Alfoldi, Appster: $25MN ARR in two years.""",
         """Alan Stein, Kadima Careers: from under $0.5MN to $1.8MN ARR.""",
         """Jacek, Rhenus Automation: 50+ MQLs in four months.""",
         """Vivek, SalesTherapy: 6 sales calls on the very first webinar.""",
         """Catalin, Ecommerce Platforms: 7MN+ visits a year, against a goal of 2MN.""",
         """Here's the revenue it added, and the funnel behind each. Cavli Wireless: $7MN in ARR, from $1.5MN, with LinkedIn funnels. Appster: $25MN ARR in two years, with LinkedIn funnels. Alex at Quantum Scaling: $6MN ARR in three years, from scratch, with webinar funnels.""",
         """Kadima Careers: $60K in MRR pipeline from webinar funnels.""",
         """BAMF: $1MN+ in ARR from book funnels.""",
         """wxrks: from $2.5MN to $5MN ARR with LinkedIn content funnels.""",
         """Ecommerce Platforms: from $0.6MN to $2.5MN a year with SEO content funnels.""",
         """And the pipeline it built. Rhenus Automation: 50+ MQLs in four months from webinar and outreach funnels. FintechCircle: 17 sales calls in three episodes from webinar funnels. Growth Idea: 80 sales calls.""",
         """Neural IT: seven times more people live.""",
         """SalesTherapy: 6 sales calls on the very first webinar.""",
         """Anand Kadakol at iKrshna: #1 on the Kindle Store within three weeks, with a book funnel.""",
         """Omniance: inbound conversations from 1 to 8 a month with LinkedIn content funnels.""",
         """And Coinfirm: sales meetings from 4 to 14 a month with LinkedIn outreach funnels, then acquired by Lukka."""]
H[14] = [QS[10]]
H[15] = [QS[11]]
H[16] = [QS[12]]
H[17] = [QS[13]]
H[18] = ["""So who is this for? You've achieved product-market fit. You've made some sales. But your pipeline is inconsistent, or unpredictable. If that's relatable, today's workshop will transform the way you do RevOps.

Most businesses start here: inconsistent leads. Referrals and one-off campaigns, a good month, then a quiet one.""",
         """Then a working funnel: one funnel that books sales calls, mostly run by hand.""",
         """Then a working funnel engine: several funnels every week, measured and tuned.""",
         """And the end destination is AI RevOps: the engine runs on AI, and your pipeline is predictable, every month. Where are you on this line? Put it in the chat: one, two, three or four. Today is about getting you to the end of it."""]
H[19] = [QS[15] + '\n\n' + clean(QS[17])]
H[20] = [QS[16] + '\n\n' + QS[18].replace('So, chasm one: generating traffic and leads. ', '')]
H[21] = [QS[19]]
H[22] = [QS[22]]
H[23] = [QS[23]]
H[24] = ["""These are all symptoms of one thing. You don't have a tested, proven process.""",
         """A system.""",
         """A funnel.""",
         """A RevOps engine."""]
H[25] = ["""So what do you need? An AI RevOps funnel.""",
         """A system.""",
         """An engine.""",
         """A process. Let me show you what that looks like, using the webinar funnel from our playbook. I'll scroll through it stage by stage.

The traffic engine first. Cold email, calendar invites, LinkedIn outreach, paid ads and content, all running at once. When one channel slows down, the others keep going, so your lead pipeline never dries up.

Then the registration page, and the nurture: email, WhatsApp and SMS reminders, so the people who sign up actually show up.

Then the conversion mechanism: the live session. One session lets you pitch to many buyers at once, and it converts leads predictably, because they've heard you teach before you ever ask for a call.

Then the revenue engine: the booking page, the sales call, the proposal and the checkout. And finally long-term nurture, so everyone who wasn't ready yet hears from you every week.

Every one of these stages is automated, and one AI agent runs the whole funnel. It sends, it follows up, it books, and every closed deal tells it which channel, message and segment to spend on next month. And one AI runs the entire system. It looks at where the leaks are, every day. It comes up with new versions of the landing pages and ships the improvements. It fixes bugs and errors before they cost you a lead. And it makes sure the system is always live, driving leads, deals and revenue for you. That's the AI RevOps engine. Now let me present the complete AI RevOps engine, step by step."""]
H['s-d1'] = ["""Step one: outreach. Multi-channel outreach, at volume. Your buyers aren't all in one place, so you reach them wherever they are: email, WhatsApp, LinkedIn, and cold calendar invites. Lock in here, because this is the part most people skip, and it decides how big everything after it can get."""]
H['s-list'] = ["""It starts with your prospect list. Quick question: do you have the email, the LinkedIn profile and the website of every ideal buyer in your market, in one place? Yes or no in the chat.

For most of you the honest answer is no. Most businesses run off one of two things: a pile of bought data that's mostly junk, or a small internal list of past clients and old contacts. That's fishing out of a teacup next to an ocean.

So the first job is to acquire your full addressable market. We pull it from the data platforms: Apollo for contacts and emails, ZoomInfo for companies and intent, TowerData for email data, and Crunchbase for funding and growth. Every source is merged, de-duplicated and verified, so you never email a dead address or the same person three times.

Then AI checks every company against its real website, not the database label. This interiors firm is filed as a business service, but its site sells to homeowners. Wrong fit. Cut. For Growth Idea's best webinar, a list built this way reached 99,859 people. And the list stays yours, in your own accounts."""]
H['s-research'] = ["""But here's the catch. A clean list still converts like garbage if you send fluff. "I came across your company and was really impressed." When did you last reply to one of those?

So AI researches every prospect before you send a thing. It reads Emma's website: she gives pricing advice to CFOs of growing firms. It reads her LinkedIn: three days ago she posted that her sales cycles doubled this year. And it spots a signal: her firm is hiring two account executives. Then it writes the message about her, not about you.

By hand, ten minutes of research on 100,000 buyers is about eight years of one person's time. A system does it in the background. You can build this with tools: Claude, ChatGPT or Clay to research and write, then Instantly or Smartlead to send at volume. We run all of it on our own infrastructure, the Tantra app."""]
H['s-voice'] = ["""Here's what outreach at volume looks like. Shweta runs Growth Idea, a UK coaching group for owner-led businesses: an award-winning programme with no funnel to scale it. Her first webinar reached 12,898 people. 30 registered, and 7 came live.

We built the outreach: cold calendar invites at 12,000 to 120,000 per webinar, LinkedIn event invites, and email to the full list. Her best webinar reached 99,859 people. 1,990 registered, and 321 came live. Across 11 webinars, that's 765,105 people reached and 80 sales calls booked."""]
H['s-ocal'] = ["""Here's how we set it up. We set up Google Workspace accounts and preload them. Then there's a specific warmup process: 60 days before the first cold invite goes out. After that, each calendar account can send 200+ invites. We typically run 50 different sending accounts, and that's how we reach hundreds of thousands of calendar invites every week. And every single invite is personalised by AI: Emma's invite talks about her post and her firm, not a generic event."""]
H['s-oemail'] = ["""Cold email has a similar setup. We buy Google Workspace domains ourselves, for cheap. We set up 10 domains with 2 sending addresses on each of them. Every inbox starts at 5 emails a day with warmup switched on, and then moves up to 30 emails a day, maximum, per inbox. And just like the invites, every single email is personalised by AI. This is the email Emma actually gets."""]
H['s-oli'] = ["""Then LinkedIn. We rebrand the LinkedIn profiles of everyone on the team: banner, headline, About. If you'd like to see how that looks, take a look at my LinkedIn. Then we connect all of the team member accounts to Tantra, our own outreach infrastructure. This is what the inbox looks like: every conversation in one place, the follow-ups going out from each profile, and for high-value contacts, we make sure we hit them on LinkedIn as well. Emma said yes, and the walkthrough and the invite went straight back."""]
H['s-cidx'] = ["""How do you use content in a way that works at scale? These are real posts from our team, the way they look on your phone. AI animated image posts, carousels, infographics, announcement posts and webinar announcements. The animation plays, the carousel turns its pages, and you can see the comments coming in under every one of them. Let me take you through each format."""]
H['s-feed'] = ["""First, AI animated image posts. This is Nelbin's post. Every one of these comes with a lead magnet: comment a keyword below, here it's OMNI, and the resource lands in your DMs. We run it in a way LinkedIn doesn't restrict, and that gives us thousands of comments on our content every week. Then watch the follow-up: the DM with the resource, an email the next morning, WhatsApp once they opt in, and a lead opens in the CRM with the keyword on it, with automated reminders and a follow-up sequence already running.""",
         """Bharath's, same format. Comment SDR, get the AI SDR system.""",
         """Ipsita's: she connected Claude to LinkedIn, and 449 people asked for the setup.""",
         """And mine. Goodbye SDR agencies, hello Claude. Around 1,500 comments, and nearly 300 leads from one post.""",
         """Next format: carousels. Eight to ten pages that teach one thing end to end. They get saved and shared, and the first comment sends readers to the live workshop.""",
         """Bhaskar's: five traffic channels you can switch on this quarter.""",
         """Infographics. One image that maps a whole system, saved and reshared for weeks.""",
         """Announcement posts. A personal story with news in it, and the comments fill up with people asking how.""",
         """And webinar announcements: the live session as an event. Every registrant gets the invite, then email and WhatsApp reminders."""]
H['s-warm'] = ["""And here's the part most people miss. The best prospect list is the people your content has already warmed. Everyone who liked, commented on or shared your posts, and everyone who follows your profile. Every one of them goes through an AI qualification step: Emma and Daniel are a fit, the student who shared a carousel is not. Then the fits get followed up, personalised by AI, on email, LinkedIn and WhatsApp."""]
H['s-repurpose'] = ["""Then we automate repurposing. Once you create a content piece, say a carousel or an animated image, AI workflows repurpose it into a new shape for each platform, republish it on schedule, and retheme it for each audience: Instagram, Facebook, YouTube, X, TikTok. Every format, updated automatically. And it all lands in one content calendar, so you can see every piece going out on every channel, every day."""]
H['s-ads'] = ["""So how do you run ads the right way? When an organic piece performs really well on any platform, you boost that same post, that same piece of content. And you analyse which posts bring you leads directly. The two animated images brought in 296 and 214 leads, so they get rethemed into ads. The others stay organic."""]
H['s-adtest'] = ["""And the amount of testing you need on ads is very high. You need to be testing at least 20 different ad creatives and formats every day. Most will flop. A couple of outliers will perform really well, and those are the ones that generate your traffic. Scale the winners, retire the rest."""]
H['s-cpanel'] = ["""So here's the control panel, stage one: the traffic generation engine. Let's tick it off. The prospect list: done. Cold email: done. Calendar invites: done. LinkedIn outreach: done. Content and organic: done. Paid ads: done. All of these are done, end to end, and the traffic engine is running."""]
H['s-conv'] = ["""That solves chasm one, the lead problem. Now we move to chasm two: converting leads into deals and generating revenue. And that starts with conversion mechanisms."""]
H['s-mechs'] = ["""Remember the conversion mechanisms I showed you at the start? Webinars, video sales letters, community funnels, product launches, book funnels and workshops. Each one warms a buyer up before you ask for anything. Today we're going deep on the webinar."""]
H['s-welem'] = ["""Every element of a webinar funnel is engineered. First, the presentation itself: built slide by slide from what converts across 400+ brands. You teach first, and the offer comes at the right minute.""",
         """Then the registration page. One promise in the headline, a live countdown, proof above the fold, and one button: save my seat.""",
         """Then the registration form. Name, email and phone, nothing more. The phone number is what powers the WhatsApp and SMS reminders, and every registrant goes straight into the CRM.""",
         """Then the thank-you pages. The seat is reserved, a short video and survey open the AI RevOps Revenue Calculator, and then three steps: join WhatsApp, add it to your calendar, and confirm. Every step lifts show-up before the day."""]
H['s-nurture2'] = ["""And once they register, we reach out on five different channels to make sure they join: email, WhatsApp, SMS, a calendar invite, and an AI call, each at the right moment. This is what it looks like on their phone: the WhatsApp an hour before, the SMS fifteen minutes before, the calendar alert and the email. And the day before, an AI call reminds them and offers to send the link on WhatsApp."""]
H['s-brain2'] = ["""Behind all of this is our AI brain. It holds the combined context of all 400+ brands and every funnel we've built and worked on: every page, every email, every invite, and every webinar's numbers. So it understands what actually produces leads and sales, and it designs the webinar strategy for each client: the topic and title, the offer, the run of show, the pages and the copy."""]
H['s-offer'] = ["""If you'd like us to build it with you, the next step is one call: an AI Revenue Strategy Call. 45 minutes, 1:1. We find what's breaking in your pipeline, and you leave with your Revenue Growth Plan: the full build, task by task. Book it at jointantra.com/book."""]
H['s-cta1'] = ["""We're still not done. We'll move on to conversion mechanisms next. But for those of you who already know you want this, and want to skip the line: book your AI Revenue Strategy Call. Scan the code on your screen, or find the link in the chat, and pick a time that suits you before someone else takes it. On the call, our team walks you through exactly how to apply this to your business, and you leave with a personalised roadmap, the kind consultants charge $10K to $15K for. It's yours to keep, whether or not you work with us. Now, we're not a fit for everyone, and we know that. So we carefully evaluate every company on the strategy call and qualify them. If you're accepted, most deals also include a 10x ROI guarantee, because that's how dialled in our RevOps engines are. I'll give you a few seconds to scan."""]
H['s-organic'] = ["""But outreach is just the first step. You also need to be pushing out organic content. Outreach reaches your market; content warms it up, every single day. So let's get into content."""]
H['s-givid'] = ["""And here's what that does for a real business. Shweta runs Growth Idea, a UK coaching group for owner-led businesses. Her first webinar reached 12,898 people and 7 came live. With this engine, her best webinar reached 99,859 people and 321 came live. Across 11 webinars, 765,105 people reached. Her registration rate went from 0.23% to 2%, nearly nine times higher. 80 sales calls, 47 qualified leads, 4 new clients, and revenue up from $1.5MN to $1.9MN a year."""]
H['s-wire'] = ["""Here's the whole webinar funnel, orchestrated. The registration page and form. Then the thank-you page, then the upsell page, then the confirmation page. Then reminders on every channel, each at its own time: email, WhatsApp, SMS, the calendar invite and the AI call. Then the live session. And from there, everyone, attendees and no-shows, enters the revenue and deal pipeline."""]
H['s-pipe'] = ["""Now, configure your revenue and deal pipeline system. You can use any CRM you want; we use our own infrastructure, Tantra. Every stage of the pipeline triggers its own sequence. When a call is booked, they get confirmation emails and messages. If they're a no-show, they get no-show reminders to rebook. After the first call, we send the case studies. If a second call is scheduled, we follow up with them through the week. And when a deal is signed, the proposal, the contract, the due diligence and the case studies go out. Watch Emma's deal move: every stage sends the right message, automatically."""]
H['s-ltn'] = ["""And for everyone who isn't ready yet: long-term nurture. We send at least 52 weeks of it. One WhatsApp message a week, one SMS a week, one LinkedIn message a week, and two emails a week: one email, plus a personalised AI newsletter. It's multi-channel, it never stops, and every touch is built to bring them back into the pipeline and get them to schedule a sales call."""]
H['s-whycal'] = ["""Now let me show you why calendar invites matter so much. Where is an executive's attention actually highest? Type your guess in the chat. Not their email inbox: that's buried under a hundred cold pitches a day. Not their LinkedIn DMs. It's their calendar. It's the first thing a founder opens in the morning, and the thing they protect hardest. So instead of fighting for the inbox, a personalised invite drops straight into an open slot: something useful to them, like this session. They click Yes, and they're registered. No form, no landing page. And it's relevant, with a one-click No. That's how one of our sessions went from 98,000 invites to 1,990 registrations and 321 people live. If they click Yes, we add them to the nurture flow, so they get reminders right up to the session. If they click No, they're never invited again. And Tantra is the only app that can do this at enterprise scale, with every invite personalised by AI. It's how a lot of you got here today."""]
H['s-d2'] = ["""Phase two: capture attention. We've built the list. Now, how do those contacts become real conversations?"""]
H['s-q3'] = ["""So what's the actual question here? Most people think it's: how can I generate leads? That's not the actual question.""",
          """Or: how do I close deals with the right sales frameworks? Not the actual question either.""",
          """Or: how do I nurture leads properly to get them to convert? Still not it.""",
          """The actual question is: how can we set up a system that handles the end-to-end conversion of a cold prospect into money in the bank, and builds trust at scale?"""]
H['s-trust'] = ["""And that's what conversion mechanisms do. Webinars, workshops, product launches, book funnels, video sales letters and communities help you scale trust building. They drive a large number of people through a journey you've designed, and they speed them through the know, like and trust cycle: from a cold prospect who's never heard of you, to money in the bank."""]
H['s-order'] = ["""People start webinars and say nobody shows up, or it doesn't convert. That's because RevOps processes that convert aren't just creative. They're thought through and automated. Here's the webinar funnel again, from start to finish: the registration page and form, the thank-you page, the upsell, the confirmation page, reminders on every channel, the live session, and then the revenue and deal pipeline. Every box is planned, and every arrow is automated."""]
H['s-you'] = ["""So how do you build this, step by step, for your business?"""]
H['s-shaped'] = ["""Let's take an example company: Hollowfield Advisory. They give pricing advice to CFOs of growing firms. The price point is a $12K engagement. The offer is a six-week Pricing Sprint. The positioning: the pricing team growing firms don't have in-house. The audience: CFOs and founders of B2B firms between $5MN and $50MN in revenue, and three buyer personas: Rachel, a CFO who needs margin before her next raise; Tom, a founder who prices by gut and loses deals on price; and Daniel, a VP of Finance whose prices are out of date.""",
          """All of that goes into the AI, and it turns it into a strategy map: the webinar topic, the hook, the offer on the call, the channels, the run of show, and the targets.""",
          """Then the strategy map becomes a build task list: the prospect list, the registration page, the invite copy, the reminders, the deck and script, and the pipeline automations.""",
          """And then we execute. Pages go live, invites start sending, reminders are scheduled, and the pipeline is ready."""]
H['s-craft'] = ["""But AI cannot do it all. Your human nuance is important. The AI researches every prospect, drafts every page and message, sends, reminds and follows up, and reports every number. But you need to add your own flair, your own knowledge of the market, and your own knowledge of your customers and their pain points. That's what makes the whole system work smoothly."""]
H['s-leaks'] = ["""Now, growth experiments and RevOps. As you build this, there will be leaks at different stages of the funnel, at different points in time. Here's a funnel: 40,000 reached, 600 registered, 144 live, 18 calls, 2 closed. Your job is to find the leak and fix it.""",
          """Sometimes the leak is at the top: only 1.5% register. That's the invite and the title, so you sharpen the copy and test a clearer title.""",
          """Sometimes your registration-to-attendance ratio is low: only 24% of registrants come live. So you look at that: more reminders, an AI call the day before, a WhatsApp an hour before, and a better confirmation page. Fix that, and the same list fills a bigger room.""",
          """Or the issue may be that your sales calls are not converting. That means you need a proper sales framework and proper sales scripts. That's a different leak, with a different fix. One leak at a time."""]
H['s-improve'] = ["""And each time you run the webinar, or each time you drive traffic to any of your conversion mechanisms, the numbers keep improving. You fix one leak, and the next run converts better. Run one: 41 people live and 2 sales calls. By run eight: 274 people live, a registration rate up from 0.4% to 2.1%, and 19 sales calls."""]
H['s-proof3'] = ["""Here's another one. Susanne runs FintechCircle, a London fintech network selling a board-readiness programme. Her first episode: 10,000 invites, 59 people live, and one sales call. We built calendar-first outreach that grew to 38,000 invites an episode. Live attendance doubled to 117, one episode alone booked 9 sales calls, 17 across three episodes, and 175 people applied to the programme."""]
H['s-recap'] = ["""Let me show you the whole machine with one client's real numbers. Shweta's coaching group: 150,000 contacts reached.""",
          """2,000 registered.""",
          """170 came live.""",
          """12 sales calls.""",
          """3 new customers.""",
          """And $75,000 in consulting deal value, from one run of the machine."""]
H['s-brands'] = ["""These are some of the brands we've helped grow: 400+ of them, from funded startups to established companies, across SaaS, consulting, agencies, coaching and more."""]
H['s-cta2'] = ["""So that's the whole engine. Here's the next step. If you want a system that books calls for you on autopilot, book your AI Revenue Strategy Call. Scan the code, or find the link in the chat. In 45 minutes, 1:1, we look at your exact pipeline, find what's breaking, and map out what this system would look like in your business. We'll show you case studies from businesses like yours, and you walk away with a personalised roadmap either way. We're not a fit for everyone, so we qualify every company on that call. If you're accepted, most deals include a 10x ROI guarantee, because that's how dialled in these engines are. Find a time, select a time, and I'll see you on the call."""]
H['s-qa'] = ["""Now, live Q&A. Bring your questions: drop them in the chat and I'll answer them live. And while we go, the booking link stays on your screen and in the chat. Book the call, and we'll tell you honestly if it's a fit."""]
H['s-growth'] = ["""Every call ends with your Revenue Growth Plan: the whole build, 65 tasks in six phases, who does what and why. It's yours to keep. Run it yourself, or have us build it with you. You can see it ticking off right here, and the live plan is at plan.jointantra.com."""]

def deck_order():
    h = open(ROOT + '/deck/index.html').read()
    out = []
    for sid, attrs in re.findall(r'<section class="slide" id="([^"]+)"([^>]*)>', h):
        st = re.search(r'data-steps="(\d+)"', attrs)
        out.append((sid, int(st.group(1)) if st else 0))
    return out

def slide_segments():
    order = deck_order()
    num = {sid: i + 1 for i, (sid, _) in enumerate(order)}
    for k in [k for k in H if isinstance(k, str)]:
        if k in num:
            H[num[k]] = H.pop(k)
    segs = {}
    for i, (sid, steps) in enumerate(order, 1):
        segs[i] = list(H[i]) + [''] * (steps + 1 - len(H[i])) if i in H else [''] * (steps + 1)
    for k in sorted(QS):
        if k not in M:
            continue
        sid, st = M[k][0]
        n = num.get(sid)
        if n is None or n in H:
            continue
        st = min(st, len(segs[n]) - 1)
        segs[n][st] = (segs[n][st] + '\n\n' + clean(QS[k])).strip()
    return order, segs

def render(nums, segs):
    parts = []
    for n in nums:
        parts.append(f'Slide {n}\n\n' + f'\n\n{NEXT}\n\n'.join(s.strip() for s in segs[n]).strip())
    return f'\n\n{NEXT}\n\n'.join(parts) + '\n'

def entry_text(k):
    order, segs = slide_segments()
    num = {sid: i + 1 for i, (sid, _) in enumerate(order)}
    nums = []
    for sid, _ in M.get(k, []):
        if sid in num and num[sid] not in nums:
            nums.append(num[sid])
    return render(nums, segs).strip() if nums else ''

if __name__ == '__main__':
    order, segs = slide_segments()
    txt = render(range(1, len(order) + 1), segs)
    bad = [c for c in ('—', '–') if c in txt]
    assert not bad, bad
    open(ROOT + '/SCRIPT.md', 'w').write(txt)
    print('SCRIPT.md:', len(order), 'slides,', txt.count(NEXT), 'clicks')
