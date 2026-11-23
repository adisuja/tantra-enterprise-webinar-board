"""The Revenue Growth Plan (Adi, 19 Nov 2026): the build plan every AI Revenue Strategy Call ends with. Every task to build
the AI revenue engine, phase by phase, with the context to run it yourself. Generic version of the client build plans
(source: src/growthplan/source-build-tasks.json, from 100k.usetantra.com/pow-media-webinar-build-tasks; reworded in
src/growthplan/plan.json). Writes deck/growthplan/index.html (also published on its own) and its cover.
?demo=1 runs the slide animation inside the deck's iPhone: tasks tick one by one while the page scrolls (only while the
deck says the slide is on screen).
usage: python3 tools/growthplan.py   (build.py runs it)"""
import html, json, os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = json.load(open(ROOT + '/src/growthplan/plan.json'))
OUT = ROOT + '/deck/growthplan'
E = html.escape
BOOK = 'https://jointantra.com/book'

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
:root{--v:#6d28d9;--v2:#7c3aed;--l:#f3effe;--ink:#0b1020;--mute:#5b6070;--dim:#8a8fa0;--line:#ebe9f3;--bg:#f7f7fb}
html{-webkit-text-size-adjust:100%}
body{font:400 15px/1.45 Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;letter-spacing:-.005em}
.w{max-width:760px;margin:0 auto;padding:0 18px}
.top{display:flex;align-items:center;gap:8px;padding:16px 0}
.top img{width:30px}.top b{font:650 17px/1 Inter,sans-serif;letter-spacing:-.02em}.top span{margin-left:auto;font:600 12px/1 Inter,sans-serif;color:var(--v);background:var(--l);padding:6px 10px;border-radius:99px}
.hero{display:flex;gap:16px;align-items:flex-start;padding:8px 0 18px}
.hero .cv{width:96px;flex:none;border-radius:4px 8px 8px 4px;box-shadow:0 18px 30px -16px rgba(40,20,100,.6),inset 4px 0 0 rgba(255,255,255,.08)}
.eye{font:600 12px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--v)}
h1{margin:8px 0 8px;font:750 27px/1.1 Inter,sans-serif;letter-spacing:-.035em}
.lead{color:var(--mute);font-size:14.5px}
.lead b{color:var(--ink);font-weight:600}
.card{background:#fff;border:1px solid var(--line);border-radius:18px}
.prog{padding:16px;display:grid;grid-template-columns:1fr auto;gap:6px 14px;align-items:center}
.prog small{font:600 12px/1 Inter,sans-serif;color:var(--dim);text-transform:uppercase;letter-spacing:.06em}
.prog .pc{font:750 30px/1 Inter,sans-serif;letter-spacing:-.03em}
.prog .of{color:var(--mute);font-size:13px;text-align:right}
.bar{grid-column:1/-1;height:8px;border-radius:99px;background:#eeeaf8;overflow:hidden}
.bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--v),#a78bfa);border-radius:99px;transition:width .5s}
.who{grid-column:1/-1;display:flex;gap:14px;font-size:12.5px;color:var(--mute)}
.who span::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:var(--v)}
.who span+span::before{background:#c9cbd6}
.chips{display:flex;gap:8px;overflow-x:auto;padding:14px 0 6px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chips button,.chips a{flex:none;border:1px solid var(--line);background:#fff;border-radius:99px;padding:8px 13px;font:600 13px/1 Inter,sans-serif;color:var(--ink);cursor:pointer;text-decoration:none}
.chips button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.chips a small{color:var(--dim);font-weight:500;margin-left:4px}
.ph{margin-top:18px}
.phh{display:flex;gap:12px;align-items:flex-start;padding:4px 2px 10px}
.badge{flex:none;width:52px;height:52px;border-radius:14px;background:var(--ink);color:#fff;display:grid;place-items:center;text-align:center;font:700 11px/1.1 Inter,sans-serif;letter-spacing:.02em;padding:4px}
.badge b{display:block;font:750 18px/1 Inter,sans-serif}
.phh h2{font:700 17px/1.25 Inter,sans-serif;letter-spacing:-.02em}
.phh p{margin-top:3px;font-size:13px;color:var(--mute)}
.phh em{font-style:normal;margin-left:auto;flex:none;font:600 12px/1 Inter,sans-serif;color:var(--dim);padding-top:4px}
.tasks{list-style:none}
.task{display:flex;gap:12px;padding:13px 14px;border-bottom:1px solid var(--line);cursor:pointer;transition:background .3s}
.tasks li:last-child .task{border-bottom:0}
.task input{display:none}
.ck{flex:none;width:22px;height:22px;margin-top:1px;border-radius:50%;border:2px solid #cfcbe0;display:grid;place-items:center;transition:all .25s}
.ck svg{width:12px;height:12px;opacity:0;transform:scale(.4);transition:all .25s}
.task.done .ck{background:var(--v);border-color:var(--v)}
.task.done .ck svg{opacity:1;transform:none}
.task.done .tt{color:var(--dim);text-decoration:line-through;text-decoration-color:#c9c4dc}
.task.flash{background:#f6f2ff}
.tb{flex:1;min-width:0}
.tt{font:600 14.5px/1.3 Inter,sans-serif;letter-spacing:-.01em}
.tc{margin-top:3px;font-size:13px;line-height:1.42;color:var(--mute)}
.ag{margin:6px 0 0 16px;font-size:12.5px;color:var(--mute)}
.own{flex:none;align-self:flex-start;font:600 11px/1 Inter,sans-serif;padding:5px 8px;border-radius:99px;background:#f0f1f5;color:#555b6b}
.own.you{background:var(--l);color:var(--v)}
h3{margin:30px 0 10px;font:700 19px/1.2 Inter,sans-serif;letter-spacing:-.025em}
.note{font-size:13px;color:var(--mute);margin-bottom:10px}
.cost{display:flex;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line)}
.cost:last-child{border:0}
.cost b{display:block;font:600 14px/1.3 Inter,sans-serif}.cost span{font-size:12.5px;color:var(--mute)}
.cost em{margin-left:auto;font:650 14px/1.3 Inter,sans-serif;font-style:normal;white-space:nowrap}
.tot{display:flex;justify-content:space-between;padding:12px 14px;background:#fbfaff;border-top:1px solid var(--line);border-radius:0 0 18px 18px;font:700 14px/1 Inter,sans-serif}
.num{padding:14px}
.num+.num{border-top:1px solid var(--line)}
.num b{font:600 14px/1.3 Inter,sans-serif}.num p{margin-top:4px;font:600 13.5px/1.35 Inter,sans-serif;color:var(--v)}.num span{display:block;margin-top:4px;font-size:12.5px;color:var(--mute)}
.cta{margin:30px 0 0;padding:22px 18px;border-radius:20px;background:var(--ink);color:#fff}
.cta small{font:600 12px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#c4b5fd}
.cta h4{margin:8px 0 6px;font:700 21px/1.2 Inter,sans-serif;letter-spacing:-.025em}
.cta p{font-size:13.5px;color:#c9cbe0}
.cta a{display:block;margin-top:16px;padding:15px;border-radius:13px;background:#7c3aed;color:#fff;text-align:center;font:650 15px/1 Inter,sans-serif;text-decoration:none}
.cta i{display:block;margin-top:10px;text-align:center;font:500 12.5px/1 Inter,sans-serif;font-style:normal;color:#a9abc4}
.foot{display:flex;align-items:center;gap:8px;padding:26px 0 40px;font-size:12px;color:var(--dim)}
.foot img{width:20px}
body.demo{scroll-behavior:auto}
@media (min-width:700px){h1{font-size:34px}.hero .cv{width:130px}}
"""

TICK = '<svg viewBox="0 0 12 12" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.2 5 8.6 9.6 3.6"/></svg>'

JS = r"""
const KEY='tantra-growth-plan-v1';
const tasks=[...document.querySelectorAll('.task')];
let done=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));
const demo=new URLSearchParams(location.search).has('demo');
if(demo){done=new Set();document.body.classList.add('demo');}
function paint(){
  tasks.forEach(t=>t.classList.toggle('done',done.has(t.dataset.id)));
  const n=done.size,N=tasks.length,pc=Math.round(n*100/N);
  document.getElementById('pc').textContent=pc+'%';
  document.getElementById('of').textContent=n+' of '+N+' tasks';
  document.getElementById('bar').style.width=pc+'%';
  document.querySelectorAll('[data-ph]').forEach(e=>{const ts=[...document.querySelectorAll('#'+e.dataset.ph+' .task')];e.textContent=ts.filter(t=>done.has(t.dataset.id)).length+'/'+ts.length});
  if(!demo)localStorage.setItem(KEY,JSON.stringify([...done]));
}
tasks.forEach(t=>t.addEventListener('click',e=>{e.preventDefault();const id=t.dataset.id;done.has(id)?done.delete(id):done.add(id);paint();}));
document.querySelectorAll('.chips button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.chips button').forEach(x=>x.classList.toggle('on',x===b));
  const f=b.dataset.f;
  tasks.forEach(t=>{const li=t.parentElement;li.style.display=(f==='all'||(f==='todo'&&!done.has(t.dataset.id))||f===t.dataset.o)?'':'none'});
}));
paint();
/* the deck's iPhone: tick the plan task by task while it scrolls, only while the slide is on screen */
if(demo){
  let on=false,i=0,timer=null;
  const order=tasks.slice(0,14);
  let raf=null;
  function glide(to,ms){cancelAnimationFrame(raf);const from=scrollY,d=to-from,t0=performance.now();
    (function f(now){const k=Math.min(1,(now-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;window.scrollTo(0,from+d*e);if(k<1)raf=requestAnimationFrame(f)})(t0)}
  function tickOne(t){t.classList.add('done','flash');done.add(t.dataset.id);
    const n=done.size,N=tasks.length,pc=Math.round(n*100/N);document.getElementById('pc').textContent=pc+'%';document.getElementById('of').textContent=n+' of '+N+' tasks';document.getElementById('bar').style.width=pc+'%';
    setTimeout(()=>t.classList.remove('flash'),500)}
  function step(){
    if(!on)return;
    if(i>=order.length){timer=setTimeout(()=>{if(!on)return;done.clear();paint();glide(0,900);i=0;timer=setTimeout(step,1600)},2000);return}
    const t=order[i++];const y=Math.max(0,t.getBoundingClientRect().top+scrollY-innerHeight*.45);
    glide(y,700);
    timer=setTimeout(()=>{tickOne(t);timer=setTimeout(step,900)},760);
  }
  addEventListener('message',e=>{if(e.data==='gp-play'&&!on){on=true;i=0;clearTimeout(timer);cancelAnimationFrame(raf);done.clear();paint();scrollTo(0,0);timer=setTimeout(step,1000)}if(e.data==='gp-stop'){on=false;clearTimeout(timer);cancelAnimationFrame(raf);done.clear();paint();scrollTo(0,0)}});
}
"""

def page():
    N = sum(len(p['items']) for p in P['phases'])
    you = sum(1 for p in P['phases'] for i in p['items'] if i['o'] == 'you')
    nav = ''.join(f'<a href="#{p["k"]}">{E(p["n"])}<small>{E(p["stage"])}</small></a>' for p in P['phases'])
    ph = ''
    for p in P['phases']:
        n = p['n']
        if n.startswith('Day '):
            badge = f'Day<b>{E(n[4:])}</b>' if n.startswith('Day ') and 'to' not in n else f'Days<b>{E(n[5:].replace(" to ", "-"))}</b>'
        else:
            badge = f'<b>{"&#9679;" if n.startswith("Session") else "&#8635;"}</b>{E(n.split()[0])}'
        lis = ''
        for it in p['items']:
            ag = ''.join(f'<li>{E(s)}</li>' for s in it['sub'])
            ag = f'<ul class="ag">{ag}</ul>' if ag else ''
            own = '<span class="own you">You</span>' if it['o'] == 'you' else '<span class="own">Your team</span>'
            lis += (f'<li><div class="task" data-id="{it["id"]}" data-o="{it["o"]}"><span class="ck">{TICK}</span>'
                    f'<div class="tb"><div class="tt">{E(it["t"])}</div><div class="tc">{E(it["c"])}</div>{ag}</div>{own}</div></li>')
        ph += (f'<section class="ph" id="{p["k"]}"><div class="phh"><div class="badge">{badge}</div><div><h2>{E(p["title"])}</h2><p>{E(p["goal"])}</p></div><em data-ph="{p["k"]}"></em></div>'
               f'<ul class="tasks card">{lis}</ul></section>')
    costs = ''.join(f'<div class="cost"><div><b>{E(a)}</b><span>{E(b)}</span></div><em>USD {c}</em></div>' for a, b, c in P['costs'])
    total = sum(c for _, _, c in P['costs'])
    nums = ''.join(f'<div class="num"><b>{E(a)}</b><p>{E(b)}</p><span>{E(c)}</span></div>' for a, b, c in P['numbers'])
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Your Revenue Growth Plan | Tantra</title><meta name="robots" content="noindex">
<meta name="description" content="Every task to build your AI revenue engine, in order, with the context to run it yourself.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;650;700;750&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body><div class="w">
<div class="top"><img src="mark.webp" alt=""><b>Tantra</b><span>Revenue Growth Plan</span></div>
<div class="hero"><img class="cv" src="cover.webp" alt="The Revenue Growth Plan"><div><p class="eye">Your build plan</p><h1>Your Revenue Growth Plan</h1>
<p class="lead">Every task it takes to build and launch your AI revenue engine, phase by phase. <b>Pages live and traffic out by Day 3</b>, the full promotion running by <b>Day 7</b>. Run it yourself, or with us.</p></div></div>
<div class="card prog"><div><small>Done</small><div class="pc" id="pc">0%</div></div><div class="of" id="of">0 of {N} tasks</div><div class="bar"><i id="bar"></i></div>
<div class="who"><span>You: {you} tasks</span><span>Your team: {N - you} tasks</span></div></div>
<div class="chips"><button class="on" data-f="all">All tasks</button><button data-f="todo">Still to do</button><button data-f="you">Your tasks</button><button data-f="team">Your team's tasks</button></div>
<div class="chips">{nav}</div>
{ph}
<h3>What it runs on</h3><p class="note">Each platform is paid directly, from one subscriptions account you set up on Day 1. Public list prices: check them before you pay.</p>
<div class="card">{costs}<div class="tot"><span>A month</span><span>USD {total}</span></div></div>
<h3>How the numbers work</h3><div class="card">{nums}</div>
<div class="cta"><small>Want it built with you?</small><h4>Book an AI Revenue Strategy Call</h4><p>45 minutes, 1:1. We map this plan onto your business, and tell you honestly if we're a fit.</p>
<a href="{BOOK}">Book your call</a><i>jointantra.com/book</i></div>
<div class="foot"><img src="mark.webp" alt=""><span>© 2026 Tantra · usetantra.com</span></div>
</div><script>{JS}</script></body></html>"""

def main():
    os.makedirs(OUT, exist_ok=True)
    open(OUT + '/index.html', 'w').write(page())
    shutil.copy(ROOT + '/deck/assets/b/growthplan.webp', OUT + '/cover.webp')
    shutil.copy(ROOT + '/deck/assets/logo/tantra-mark.webp', OUT + '/mark.webp')
    print('growthplan: deck/growthplan/index.html')

if __name__ == '__main__':
    main()
