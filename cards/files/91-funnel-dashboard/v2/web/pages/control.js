// A held session whose attendees carry no time in room: the count is room entries, link scanners included (17 Dec 2026).
const unsynced = r => r && r.minutes_synced === 0 && r.attended > 0 && !r.zero_sec ? ' <small class="unsync" title="Room entries: time in room is not synced yet, so link scanners are included">entries</small>' : '';
/* Control Panel (5 Dec 2026, layout 2): the connection map is the control panel, laid out like the plan's engine.
   One column per channel, the same from top to bottom (Calendar invites, LinkedIn, Email, WhatsApp, SMS, AI calls, Content and
   social, Paid ads, Newsletter). Calendar invites feed the cold traffic flow (jointantra.com); every other channel feeds the warm
   traffic flow (webinar.jointantra.com, hello.jointantra.com). Each stage is a row: what each channel does there, its KPIs, who
   sends (team photos with the platform badge), the tracked link it carries (click to copy) and its templates (as they look on an
   iPhone). Traffic (people, Google Analytics 4, Clarity, Cloudflare) is a set of KPIs inside each landing page box.
   Text is always escaped. A value nobody measures yet reads "Not configured" in red, never 0. */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let M = null, TILES = {}, EDGES = [];
  let W = new URLSearchParams(location.search).get('webinar') || 'all';
  const q = () => (W && W !== 'all' ? '?webinar=' + encodeURIComponent(W) : '');
  const ONE = () => M && M.webinar && M.webinar !== 'all';
  const WL = () => (ONE() ? (M.webinars.find(x => x.date === M.webinar) || {}).label : null);

  // ---------------------------------------------------------------- formatting
  const CUR = c => (c === 'INR' ? '₹' : c === 'GBP' ? '£' : c === 'USD' ? '$' : c === 'EUR' ? '€' : '$');
  const pct = v => { if (v == null || isNaN(v)) v = 0; const x = v * 100; return (x === 0 ? '0' : x < 0.1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : x.toFixed(0)) + '%'; };
  const big = v => { const a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e4 ? Math.round(v / 1e3) + 'k' : Math.round(v).toLocaleString('en-GB'); };
  const NC = 'Setup left';
  const fmt = (v, kind, cur) => {
    if (v == null || v === '' || (typeof v === 'number' && isNaN(v))) v = 0;
    if (typeof v === 'string') return v;
    if (kind === 'pct') return pct(v);
    if (kind === 'money') return CUR(cur) + big(v);
    if (kind === 'minutes') return v + ' min';
    if (kind === 'sec') return v >= 60 ? Math.floor(v / 60) + ' min ' + Math.round(v % 60) + ' s' : Math.round(v) + ' s';
    return big(v);
  };
  const full = v => (v == null || isNaN(v) ? '0' : Math.round(v).toLocaleString('en-GB'));
  const rate = (a, b) => (b ? a / b : null);
  const ago = iso => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
  const VERD = { above: ['Above benchmark', 'ok'], within: ['Within benchmark', 'vi'], below: ['Below benchmark', 'no'], unmeasured: ['Not measured', 'mu'] };
  const verdictOf = (v, b) => (v == null || !b ? null : v < b.low ? 'below' : v > b.high ? 'above' : 'within');
  const chip = vd => { if (!VERD[vd] || vd === 'unmeasured') return ''; const x = VERD[vd]; return `<span class="vd ${x[1]}">${x[0]}</span>`; };
  const benchTxt = b => b ? `${pct(b.low)} low, ${pct(b.typical)} typical, ${pct(b.high)} high` : 'No benchmark';
  const dshort = iso => iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'No date';
  const shortUrl = u => String(u || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const hostOf = u => { try { return new URL(/^https?:/.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const utmOf = u => { try { const s = new URL(/^https?:/.test(u) ? u : 'https://' + u).searchParams; const o = {}; for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) if (s.get(k)) o[k.slice(4)] = s.get(k); return o; } catch (e) { return {}; } };
  // KPI terms by their full name, the short form in brackets only
  const TERM = { ICR: 'Invite click rate', YMR: 'Yes or maybe rate', R: 'Registrations', SUR: 'Show-up rate', BR: 'Booking rate', CR: 'Close rate', ACV: 'Average contract value', REV: 'Revenue', LBR: 'Live booking rate', AWM: 'Average watch minutes', RWR: 'Replay watch rate' };
  const named = (short, name) => `${name || TERM[short] || short} (${short})`;

  async function api(path, opt) {
    const res = await fetch(path, { credentials: 'same-origin', ...(opt || {}) });
    if (res.status === 401) { location.href = '/'; throw new Error('signed out'); }
    const b = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(b.error || 'HTTP ' + res.status);
    return b;
  }

  // ---------------------------------------------------------------- logo tiles (real brand marks, glossy app-icon tiles)
  const G = { // white glyphs for things without a brand mark
    sms: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V16h0A2 2 0 0 1 4 14z"/>',
    phone: '<path d="M7 3.5h3l1.6 4.3-2.1 1.4a10.5 10.5 0 0 0 5.3 5.3l1.4-2.1 4.3 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 5 5.7a2 2 0 0 1 2-2.2z"/>',
    web: '<path fill-rule="evenodd" d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm-1.2 2.2A7 7 0 0 0 5.1 11h3a14 14 0 0 1 2.7-5.8zm2.4 0A14 14 0 0 1 15.9 11h3a7 7 0 0 0-5.7-5.8zM9.6 11h4.8A12 12 0 0 0 12 5.6 12 12 0 0 0 9.6 11zm-4.5 2a7 7 0 0 0 5.7 5.8A14 14 0 0 1 8.1 13zm4.5 0a12 12 0 0 0 2.4 5.4 12 12 0 0 0 2.4-5.4zm6.3 0a14 14 0 0 1-2.7 5.8 7 7 0 0 0 5.7-5.8z"/>',
    form: '<path fill-rule="evenodd" d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 4v2h8V7zm0 4v2h8v-2zm0 4v2.5h5V15z"/>',
    rsvp: '<path fill-rule="evenodd" d="M7 2h2v2h6V2h2v2h1.5A2.5 2.5 0 0 1 21 6.5v12a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-12A2.5 2.5 0 0 1 5.5 4H7zm9.2 8.3-5.1 5.1-2.8-2.8-1.4 1.4 4.2 4.2 6.5-6.5z"/>',
    deal: '<path d="M4 5h4v14H4zM10 5h4v10h-4zM16 5h4v6h-4z"/>',
    pay: '<path fill-rule="evenodd" d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm-0 4v2h18V9z"/>',
    money: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1 4h-2v1.1c-1.7.4-2.8 1.6-2.8 3.1 0 1.9 1.5 2.6 3.4 3.1 1.5.4 1.9.8 1.9 1.4 0 .5-.5 1.1-1.6 1.1-1.2 0-1.9-.6-2-1.4H7.7c.1 1.8 1.3 2.9 3.3 3.3V19h2v-1.3c1.8-.3 2.9-1.5 2.9-3.1 0-2-1.6-2.7-3.5-3.2-1.4-.4-1.8-.7-1.8-1.3 0-.5.5-1 1.4-1 1 0 1.5.5 1.6 1.2h2.2c-.1-1.6-1.1-2.7-2.8-3.1z"/>',
    lists: '<path d="M4 5h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zM4 17h2v2H4zm4 0h12v2H8z"/>',
    target: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>',
    play: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-2 6v8l6.5-4z"/>',
    replay: '<path d="M12 4a8 8 0 1 1-7.6 10.5l1.9-.6A6 6 0 1 0 8 8.2L10 10H4V4l2.5 2.5A8 8 0 0 1 12 4zm-1.5 5 5 3-5 3z"/>',
    sync: '<path d="M12 4a8 8 0 0 1 7.4 5H22l-3.5 4L15 9h2.2A6 6 0 0 0 6.3 10l-1.9-.7A8 8 0 0 1 12 4zM2 15l3.5-4L9 15H6.8a6 6 0 0 0 10.9 1l1.9.7A8 8 0 0 1 4.6 15z"/>',
    book: '<path fill-rule="evenodd" d="M7 2h2v2h6V2h2v2h1.5A2.5 2.5 0 0 1 21 6.5v12a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-12A2.5 2.5 0 0 1 5.5 4H7zm5 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
    cart: '<path d="M3 4h2.6l2.1 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 1.9-1.4L21 8H7.3L6.9 6.2 6.4 4zM10 18.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/>',
    test: '<path d="M9 2h6v2h-1v5.2l5.4 9A2 2 0 0 1 17.7 21H6.3a2 2 0 0 1-1.7-2.8l5.4-9V4H9z"/>',
    loop: '<path d="M12 4a8 8 0 0 1 7.4 5H22l-3.5 4L15 9h2.2A6 6 0 0 0 6.3 10l-1.9-.7A8 8 0 0 1 12 4zM2 15l3.5-4L9 15H6.8a6 6 0 0 0 10.9 1l1.9.7A8 8 0 0 1 4.6 15z"/>',
    seq: '<path d="M4 4h7v5H4zM13 9.5h7v5h-7zM4 15h7v5H4zM11 6.5h2v13h-2z"/>',
    news: '<path fill-rule="evenodd" d="M4 4h13v4h3v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm3 3v2h7V7zm0 4v2h7v-2zm0 4v2h5v-2zm10-5v8h1V10z"/>',
    social: '<path d="M7 9a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm10 0a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM7 21a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm10 0a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM9.5 6h5v1.5h-5zM9.5 17h5v1.5h-5zM6 9.5h1.5v5H6zM16.5 9.5H18v5h-1.5z"/>',
    ads: '<path d="M3 10v4h3l6 4.5V5.5L6 10zm13-2.2a6 6 0 0 1 0 8.4l-1.4-1.4a4 4 0 0 0 0-5.6zm2.8-2.8a10 10 0 0 1 0 14l-1.4-1.4a8 8 0 0 0 0-11.2z"/>',
    domain: '<path d="M12 2a10 10 0 1 0 6.3 17.8l-1.2-1.6A8 8 0 1 1 20 12v1.5a1.5 1.5 0 0 1-3 0V12a5 5 0 1 0-1.5 3.6A3.5 3.5 0 0 0 22 13.5V12A10 10 0 0 0 12 2zm0 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/>',
    unknown: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 13.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM12 6c-2 0-3.5 1.3-3.6 3.2h2.1c.1-.8.7-1.3 1.5-1.3s1.4.5 1.4 1.2c0 .6-.3 1-1.1 1.5-1 .6-1.4 1.3-1.4 2.4v.4h2.1v-.3c0-.6.2-.9 1-1.4 1-.6 1.6-1.4 1.6-2.6C15.6 7.3 14.1 6 12 6z"/>',
  };
  const LG = {
    calendar: { img: '/brands/calendar.svg' }, google: { img: '/brands/google.svg' }, gmail: { img: '/brands/gmail.svg' }, ga4: { img: '/brands/ga4.svg' }, clarity: { img: '/brands/clarity.png' },
    cloudflare: { img: '/brands/cloudflare.svg' }, slack: { img: '/brands/slack.svg' }, outlook: { img: '/brands/outlook.svg' }, youtube: { img: '/brands/youtube.svg' }, meta: { img: '/brands/meta.svg' },
    twilio: { img: '/brands/twilio.png' }, resend: { img: '/brands/resend.png' },
    linkedin: { mask: '/brands/linkedin.svg', bg: 'linear-gradient(160deg,#3a98f0,#0a66c2 55%,#074a8f)' },
    whatsapp: { mask: '/brands/whatsapp.svg', bg: 'linear-gradient(160deg,#5cf08c,#25d366 50%,#139c4b)' },
    x: { mask: '/brands/x.svg', bg: 'linear-gradient(160deg,#3a3a3c,#0a0a0a)' },
    threads: { mask: '/brands/threads.svg', bg: 'linear-gradient(160deg,#3a3a3c,#0a0a0a)' },
    tiktok: { mask: '/brands/tiktok.svg', bg: 'linear-gradient(160deg,#3a3a3c,#0a0a0a)' },
    instagram: { mask: '/brands/instagram.svg', bg: 'radial-gradient(circle at 30% 107%,#fdf497 0%,#fdf497 5%,#fd5949 45%,#d6249f 60%,#285aeb 90%)' },
    facebook: { mask: '/brands/facebook.svg', bg: 'linear-gradient(160deg,#4a95ff,#0866ff 55%,#0447c2)' },
    bluesky: { mask: '/brands/bluesky.svg', bg: 'linear-gradient(160deg,#4fa8ff,#1185fe 55%,#0a5fc0)' },
    stripe: { mask: '/brands/stripe.svg', bg: 'linear-gradient(160deg,#8f88ff,#635bff 55%,#463ed6)' },
    webinarjam: { mask: '/brands/webinarjam.svg', bg: 'linear-gradient(160deg,#ff8a4d,#f05a28 55%,#c2410c)' },
    tantra: { img: '/team/tantra-mark.webp', bg: 'linear-gradient(160deg,#a99bff,#7c6cf2 55%,#5a45e6)' },
    sms: { g: 'sms', bg: 'linear-gradient(160deg,#6ef08a,#34c759 55%,#1f9d40)' },
    phone: { g: 'phone', bg: 'linear-gradient(160deg,#b39bff,#8b5cf6 55%,#6a3fd8)' },
    web: { g: 'web', bg: 'linear-gradient(160deg,#6fd0ff,#0ea5e9 55%,#0a78ad)' },
    form: { g: 'form', bg: 'linear-gradient(160deg,#5fe3d0,#14b8a6 55%,#0d8a7c)' },
    rsvp: { g: 'rsvp', bg: 'linear-gradient(160deg,#6aa7ff,#1a73e8 55%,#1156b3)' },
    wj: { mask: '/brands/webinarjam.svg', bg: 'linear-gradient(160deg,#ff7a6b,#de4234 55%,#a82a1f)' },
    play: { g: 'play', bg: 'linear-gradient(160deg,#ffb36b,#f97316 55%,#c2560c)' },
    replay: { g: 'replay', bg: 'linear-gradient(160deg,#ffd36b,#f59e0b 55%,#b87406)' },
    sync: { g: 'sync', bg: 'linear-gradient(160deg,#6fd0ff,#0ea5e9 55%,#0a78ad)' },
    book: { g: 'book', bg: 'linear-gradient(160deg,#b39bff,#8b5cf6 55%,#6a3fd8)' },
    cart: { g: 'cart', bg: 'linear-gradient(160deg,#5fe38f,#16a34a 55%,#0f7a37)' },
    pay: { g: 'pay', bg: 'linear-gradient(160deg,#5fe38f,#16a34a 55%,#0f7a37)' },
    money: { g: 'money', bg: 'linear-gradient(160deg,#5fe38f,#16a34a 55%,#0f7a37)' },
    deal: { g: 'deal', bg: 'linear-gradient(160deg,#a99bff,#7c6cf2 55%,#5a45e6)' },
    seq: { g: 'seq', bg: 'linear-gradient(160deg,#a99bff,#7c6cf2 55%,#5a45e6)' },
    loop: { g: 'loop', bg: 'linear-gradient(160deg,#a99bff,#7c6cf2 55%,#5a45e6)' },
    test: { g: 'test', bg: 'linear-gradient(160deg,#a3adbf,#64748b 55%,#475467)' },
    lists: { g: 'lists', bg: 'linear-gradient(160deg,#ff9f8a,#f0603e 55%,#b8401f)' },
    target: { g: 'target', bg: 'linear-gradient(160deg,#ff8a8a,#ef4444 55%,#b42323)' },
    news: { g: 'news', bg: 'linear-gradient(160deg,#ffe066,#f5b301 55%,#b98500)' },
    social: { g: 'social', bg: 'linear-gradient(160deg,#ff8fc4,#d6249f 50%,#5a45e6)' },
    ads: { g: 'ads', bg: 'linear-gradient(160deg,#4a95ff,#0866ff 55%,#0447c2)' },
    domain: { g: 'domain', bg: 'linear-gradient(160deg,#5fe3d0,#0f766e 60%,#0a4f4a)' },
    unknown: { g: 'unknown', bg: 'linear-gradient(160deg,#a3adbf,#64748b 55%,#475467)' },
  };
  const logo = (k, cls) => {
    const x = LG[k] || LG.unknown;
    const inner = x.img ? `<img src="${x.img}" alt="" loading="lazy">` : x.mask ? `<i style="-webkit-mask-image:url(${x.mask});mask-image:url(${x.mask})"></i>` : `<svg viewBox="0 0 24 24" aria-hidden="true">${G[x.g] || G.unknown}</svg>`;
    return `<span class="lt ${cls || ''} ${x.img && !x.bg ? 'wt' : ''}" style="${x.bg ? 'background:' + x.bg : ''}">${inner}</span>`;
  };
  const NET = { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', threads: 'Threads', x: 'X', youtube: 'YouTube', tiktok: 'TikTok', bluesky: 'Bluesky' };

  // ---------------------------------------------------------------- people: team photos with the platform badge
  const TEAM = { adithya: 'adi', adi: 'adi', aquila: 'aquila', ben: 'ben', bharath: 'bharath', bhaskar: 'bhaskar', nelbin: 'nelbin' };
  const person = n => { const k = String(n || '').toLowerCase().replace(/[^a-z ]/g, '').trim(); return k === 'adi suja' || k === 'adi' ? 'Adithya Murali' : String(n || ''); };
  const initials = n => { const s = String(n || '').replace(/^\+/, ''); if (/^\d/.test(s)) return '#'; const p = s.split(/[\s@._-]+/).filter(Boolean); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); };
  const avatar = (s, net) => {
    const nm = person(s.name), f = TEAM[nm.toLowerCase().split(' ')[0]];
    const face = f ? `<img src="/team/${f}.webp" alt="">` : `<b>${esc(initials(nm))}</b>`;
    return `<span class="av ${s.state === 'done' ? '' : 'off'}" title="${esc([nm, s.addr, s.state === 'done' ? 'ready' : 'not ready'].filter(Boolean).join(' · '))}">${face}${net ? logo(net, 'bd') : ''}</span>`;
  };
  const sendersHtml = (list, net, label) => {
    if (!list || !list.length) return list && list.none ? `<div class="snd"><span class="snd-l">${esc(label || 'Sending as')}</span><span class="snd-n no">${esc(list.none)}</span></div>` : '';
    const on = list.filter(s => s.state === 'done').length, sh = list.slice(0, 7);
    return `<div class="snd"><span class="snd-l">${esc(label || 'Sending as')}</span><span class="avs">${sh.map(s => avatar(s, s.net || net)).join('')}${list.length > sh.length ? `<span class="av more"><b>+${list.length - sh.length}</b></span>` : ''}</span><span class="snd-n ${on === list.length ? 'ok' : 'no'}">${on} of ${list.length} ready</span>
      <ul class="snd-list">${list.slice(0, 4).map(s => `<li class="${s.state === 'done' ? 'ok' : 'no'}">${esc(person(s.name))}${s.addr && s.addr !== s.name ? `<small>${esc(s.addr)}</small>` : ''}</li>`).join('')}${list.length > 4 ? `<li class="mu">and ${list.length - 4} more</li>` : ''}</ul></div>`;
  };
  const ids = ch => ((ch && ch.identities) || []).map(i => ({ name: i.name, addr: i.main && !/^Main app|^WhatsApp|^CRM|^Sending|^Verification|^Calls|^US and/.test(i.main) ? i.main : [i.main, i.crm].filter(Boolean).join(' · '), state: i.state }));

  // ---------------------------------------------------------------- tracked links: click to copy, with their UTMs
  const linkChip = (url, note, short) => {
    if (!url) return '';
    const u = utmOf(url), clean = String(url).replace(/\?.*$/, '');
    return `<span class="cpy" role="button" tabindex="0" data-copy="${esc(short || url)}" title="Click to copy ${esc(short || url)}"><span class="cpy-u">${esc(shortUrl(short || clean))}</span>${Object.entries(u).map(([k, v]) => `<span class="utm"><em>utm_${esc(k)}</em>${esc(v)}</span>`).join('')}${note ? `<span class="cpy-n">${esc(note)}</span>` : ''}<span class="cpy-b">Copy</span></span>`;
  };

  // ---------------------------------------------------------------- pills
  const PILL = { on: ['On', 'on'], off: ['Off', 'off'], stalled: ['Stalled', 'st'], done: ['Live', 'on'], todo: ['To do', 'off'], na: ['Setup left', 'st'], partial: ['Partly', 'st'] };
  const pill = (k, t) => { const x = PILL[k] || PILL.todo; return `<span class="pl ${x[1]}">${esc(t || x[0])}</span>`; };

  // ---------------------------------------------------------------- the current view
  // The panel's own counts win where a CRM term has the wrong base (metric audit, 5 Dec 2026).
  function fixTerms(m, KS, TERMS) {
    const T = m.totals || {}, L = Object.fromEntries((m.lanes || []).map(l => [l.id, l])), bs = ((m.traffic || {}).bySource) || {};
    const put = (stage, short, name, v, source) => { let t = TERMS[short]; if (!t) { const s = KS[stage]; if (!s) return; t = { short, name, unit: 'rate', bench: null }; s.terms.push(t); TERMS[short] = t; }
      Object.assign(t, { value: v, name: name || t.name, source: source || t.source, panel: true, verdict: v == null ? 'unmeasured' : (verdictOf(v, t.bench) || 'unmeasured') }); };
    const yr = l => (l && l.reach ? (l.answered || 0) / l.reach : null);
    if (L.cold_cal) put('traffic', 'YMR', 'Yes and Maybe Rate, cold invites', yr(L.cold_cal), 'yes or maybe ÷ cold calendar invites');
    if (L.warm_cal) put('traffic', 'YMRW', 'Yes and Maybe Rate, warm re-invites', yr(L.warm_cal), 'yes or maybe ÷ warm re-invites (no benchmark: warm people say yes far more)');
    if (T.reached) put('traffic', 'VR', null, rate(T.page_visits || 0, T.reached), 'landing visits by people ÷ people reached (invites and LinkedIn)');
    if (T.invites && bs.calendar) put('traffic', 'ICR', null, rate(bs.calendar, T.invites), 'tracked page loads from invite links ÷ invites sent (includes link scanners)');
    if (T.page_visits) put('landing', 'RR', 'Page Registration Rate', rate(T.page_signups || 0, T.page_visits), 'page sign-ups ÷ landing visits by people');
    if (T.yes) put('landing', 'RSR', 'RSVP Registration Rate', rate(T.rsvp || 0, T.yes), 'registered by RSVP ÷ yes or maybe answers');
    if (T.live) put('conversion', 'BR', null, rate(T.booked || 0, T.live), 'calls booked ÷ attended live');
    if (TERMS.LBR && !TERMS.LBR.value && T.booked) put('conversion', 'LBR', null, null, 'calls booked during the session are not tagged yet');
    if (T.missed) put('conversion', 'RWR', null, rate(T.replay || 0, T.missed), 'watched the replay ÷ missed the live session');
    const wm = ((m.room && m.room.sessions) || []).filter(x => x.avg_watch != null && x.attended);
    const AT = m.attendance && !m.attendance.error ? m.attendance : null;
    if (!wm.length && AT && AT.avg_min != null) put('conversion', 'AWM', null, AT.avg_min, `average live watch minutes from WebinarJam (${AT.with_minutes} attendees with a watch time)`);
    else if (wm.length) put('conversion', 'AWM', null, Math.round(wm.reduce((a, x) => a + x.avg_watch * x.attended, 0) / wm.reduce((a, x) => a + x.attended, 0) * 10) / 10, 'average live watch minutes from WebinarJam');
    else if (TERMS.AWM && !TERMS.AWM.value) put('conversion', 'AWM', null, null, 'setup left: watch minutes from the room (open the WebinarJam room node)');
    const sms = (m.sequences || []).flatMap(q => q.steps || []).filter(x => x.channel === 'sms'), sS = sms.reduce((a, x) => a + (x.sent || 0), 0), sF = sms.reduce((a, x) => a + (x.failed || 0), 0);
    if (sS + sF) put('nurture', 'SDR', null, rate(sS, sS + sF), 'SMS reminders delivered ÷ SMS sent and failed (SMS only)');
    if (T.booked) put('revenue', 'WR', null, rate(T.bought || 0, T.booked), 'won deals ÷ people who booked a strategy call');
    // One definition everywhere (equation audit, 5 Dec 2026): show-up counts only sessions already held, the ACV is the club offer
    // (the CRM offer is the 100K MRR Club at $5,999, planned deal $16,666), and the cold yes/maybe rate is the measured cold-wave rate.
    if (T.due) put('nurture', 'SUR', null, rate(T.live || 0, T.due), 'attended live ÷ registered for sessions already held');
    if (TERMS.ACV) put('revenue', 'ACV', null, offerAcv(), offerPick() === 'mix' ? 'average of the three club offers ($5,999, $17,999, $25,999)' : 'the ' + offerName() + ' price');
    if (L.cold_cal && TERMS.YMRC) put('traffic', 'YMRC', null, yr(L.cold_cal), 'yes or maybe ÷ cold calendar invites (same as YMR)');
  }
  // The three club offers (Adi, 5 Dec 2026), each with its checkout page; the plan's ACV is the one picked, or their average.
  const OFFERS = [
    { key: '100k', name: '100K MRR Club', usd: 5999, url: 'https://plans.jointantra.com/intain/?plan=100k#pay' },
    { key: '5m', name: '$5M ARR Club', usd: 17999, url: 'https://plans.jointantra.com/intain/?plan=5m#pay' },
    { key: '10m', name: '$10M ARR Club', usd: 25999, url: 'https://plans.jointantra.com/intain/?plan=10m#pay' }];
  const offerPick = () => { try { return localStorage.getItem('cp-offer') || 'mix'; } catch (e) { return 'mix'; } };
  const offerAcv = () => { const k = offerPick(), o = OFFERS.find(x => x.key === k); return o ? o.usd : Math.round(OFFERS.reduce((s, x) => s + x.usd, 0) / OFFERS.length); };
  const offerName = () => (OFFERS.find(o => o.key === offerPick()) || {}).name;
  const INR_USD = 93.02; // the rate the client plans use
  // Club payments the CRM ledger records from Razorpay and Infinity (tests left out); refunds subtract.
  function payments(m) {
    const L = Array.isArray(m.ledger) ? m.ledger : [], out = { n: 0, usd: 0, by: {}, list: [] };
    for (const x of L) {
      if (x.test || !/razorpay|infinity/i.test(x.provider || '')) continue;
      if (x.kind !== 'payment' && x.kind !== 'refund') continue;
      const v = x.usd != null ? x.usd : x.currency === 'INR' ? x.amount / INR_USD : x.amount;
      const pv = (x.provider || 'other').toLowerCase(); out.by[pv] = out.by[pv] || { n: 0, usd: 0 };
      if (x.kind === 'payment') { out.n++; out.by[pv].n++; } out.usd += v; out.by[pv].usd += v; out.list.push({ ...x, v });
    }
    return out;
  }
  // "Last 4 webinars": sums over the last four held sessions, not all-time totals
  function lastN(m, n) {
    const T = m.totals || {}, rows = (m.sessionRows || []).filter(r => r.held).slice(-n); if (!rows.length) return { T, n: 0 };
    const sum = k => rows.reduce((s, r) => s + (r[k] || 0), 0);
    return { n: rows.length, T: { ...T, reg: sum('reg'), due: sum('reg'), rsvp: sum('calendar_rsvp'), page: sum('page'), direct: sum('direct'), live: sum('attended'), replay: sum('replay'), missed: sum('missed'), invites: sum('invites'), yes: sum('yes') } };
  }
  function ctx() {
    const m = M.model;
    const L = Object.fromEntries((m.lanes || []).map(l => [l.id, l]));
    const N = Object.fromEntries((m.nodes || []).map(n => [n.id, n]));
    const E = Object.fromEntries((m.e2e || []).map(f => [f.k, f]));
    const KS = Object.fromEntries(((m.kpi || {}).stages || []).map(s => [s.key, s]));
    const TERMS = {}; for (const s of Object.values(KS)) for (const t of s.terms) TERMS[t.short] = t;
    fixTerms(m, KS, TERMS);
    const S = m.senders || { channels: [], domains: [], summary: {} };
    const CH = Object.fromEntries((S.channels || []).map(c => [c.key, c]));
    let P = m.prospects || {};
    const wl = WL();
    if (wl && P.calendar) {
      const cal1 = P.calendar.filter(c => c.session === wl); const used = new Set(cal1.flatMap(c => c.lists || []));
      P = { ...P, calendar: cal1, lists: (P.lists || []).filter(l => used.has(l.name)), email: [] };
    }
    const C = m.content || {};
    const LK = (C.links && C.links.elements) || [];
    const SQ = Array.isArray(m.sequences) ? m.sequences : [];
    const AN = (m.analytics && m.analytics.hosts) || {};
    const L4 = lastN(m, 4), PAY = payments(m), ROOM = m.room && !m.room.error ? m.room : null;
    const FL = g => { const o = {}; for (const l of Object.values(L)) if (g === 'cold' ? l.group === 'cold' : g === 'warm' ? l.group === 'warm' : l.group !== 'cold' && l.group !== 'warm') for (const [k, v] of Object.entries(l.agg || {})) o[k] = (o[k] || 0) + (v || 0); return o; };
    const CW = { cold: FL('cold'), warm: FL('warm'), none: FL('none') };
    return { m, L, N, E, KS, TERMS, S, CH, P, C, LK, SQ, AN, PAY, ROOM, CW, RH: m.reg_hosts || {}, T: m.totals || {}, T4: ONE() ? (m.totals || {}) : L4.T, N4: ONE() ? 1 : L4.n, TR: m.traffic || { hosts: [], cf: [], ga: [], events: {}, bySource: {} } };
  }
  const camps = (P, fam) => (P.calendar || []).filter(c => fam === 'cold' ? c.temp === 'cold' : c.family === fam);
  const onCount = list => list.filter(c => c.on).length;
  const campPill = list => { const on = onCount(list), st = list.filter(c => c.state === 'stalled').length; return st ? pill('stalled', `${st} stalled`) : on ? pill('on', `${on} on`) : list.length ? pill('done', 'All sent') : pill('off'); };
  // which stage a sequence serves: the webinar board is nurture, the sales board is the deal pipeline, long-term nurture is growth
  // 7 = post-webinar follow-ups (attended, missed, replay, survey, purchase): data group of its own, drawn in the Reminder engine (Adi, 5 Dec 2026).
  const seqStage = s => /nurture|reschedule|closed lost|52/i.test(s.name) ? 6 : s.pipeline === 'webinar' && /attended|missed|replay|survey|purchased|nudge/i.test(s.name) ? 7 : s.pipeline === 'sales' ? 5 : 3;
  const MSG = st => st.channel !== 'slack' && st.channel !== 'task'; // slack alerts and rep tasks are not messages to people

  // ---------------------------------------------------------------- versions (templates, titles, messages, posts), ranked
  function calVersions(list, by) {
    const g = {};
    for (const c of list) {
      const k = by === 'title' ? (c.event || '(no title)') : (c.body || '(no text)').slice(0, 140);
      const x = g[k] = g[k] || { title: c.event || '', body: c.body || '', starts: c.starts, n: 0, sent: 0, yes: 0, reg: 0, live: 0, booked: 0, bought: 0, codes: new Set(), sessions: new Set(), landing: c.landing };
      x.n++; x.sent += c.sent || 0; x.yes += (c.yes || 0) + (c.maybe || 0); x.reg += c.reg || 0; x.live += c.live || 0; x.booked += c.booked || 0; x.bought += c.bought || 0;
      if (c.code) x.codes.add(c.code.toUpperCase()); if (c.session) x.sessions.add(c.session);
    }
    const rows = Object.values(g).map(x => ({ name: by === 'title' ? x.title : `"${x.body.slice(0, 90)}…"`, pv: { kind: 'calendar', subject: x.title, text: x.body, when: x.starts, link: x.landing },
      sub: `${x.n} campaigns · ${[...x.sessions].join(', ')} · waves ${[...x.codes].slice(0, 8).join(' ')}`,
      vals: [x.sent, rate(x.yes, x.sent), x.reg, x.sent ? x.reg / x.sent * 1000 : null, x.live, x.booked, x.bought, x.bought * offerAcv()] }));
    return { what: by === 'title' ? 'Invite titles' : 'Invite texts', cols: [['Invites sent'], ['Answered yes or maybe', 'pct'], ['Registrations'], ['Registrations per 1,000 invites', 'dec'], ['Attended live'], ['Calls booked'], ['Deals won', 'dec'], ['Revenue', 'usd']], rows, rank: 3, min: r => r.vals[0] >= 1000,
      note: 'Every version is followed to revenue: registrations, live attendees, calls, deals won and revenue (deals won × offer ACV) are shared across the campaigns of a wave by invites sent.' };
  }
  function liVersions(list) {
    return { what: 'LinkedIn campaigns (sender and persona)', cols: [['Messages sent'], ['Replies'], ['Reply rate', 'pct'], ['Queued']],
      rows: list.map(c => ({ name: c.name.replace(/^Webinar ICP - /, ''), sub: `${person(c.owner || '')} · ${c.state_words || ''}`, vals: [c.sent, c.replied, rate(c.replied, c.sent), c.queued] })), rank: 2, min: r => r.vals[0] >= 40,
      note: 'The message text of these campaigns lives in the main app; registrations from LinkedIn are not tagged yet (no UTM in the DM).' };
  }
  const CHN = { email: 'Email', whatsapp: 'WhatsApp', sms: 'SMS', call: 'AI call', linkedin: 'LinkedIn' };
  function stepVersions(SQ, ch, stage) {
    const rows = [];
    for (const s of SQ) if (!stage || seqStage(s) === stage) for (const st of s.steps) if (st.channel === ch) rows.push({ seq: s.name, n: st.n, name: `${s.name} · step ${st.n}${st.subject ? ': ' + st.subject : ''}`, pv: { kind: ch, subject: st.subject, text: st.text || '' },
      sub: `${s.status}${st.draft ? ' · step is a draft' : ''} · ${s.pipeline} board${st.wait ? ' · ' + st.wait : ''}`, vals: [st.sent, st.failed, st.skipped, st.clicks, rate(st.clicks, st.sent)] });
    return { what: `${CHN[ch] || ch} templates`, cols: [['Sent'], ['Failed'], ['Skipped'], ['Link clicks'], ['Click rate', 'pct']], rows, rank: 4, min: r => r.vals[0] >= 20,
      note: 'Clicks come from the funnel\'s tracked links per sequence step. Setup left: open tracking is off on these sends.' };
  }
  // Real examples only (Adi, 5 Dec 2026): test posts, publishing checks and posts taken down are never shown as examples.
  const TESTPOST = /\b(test(ing)? (post|tantra)|publishing check|app review|removed shortly|deleted right after)\b/i;
  const realPost = p => p && !p.removed && !TESTPOST.test(`${p.text || ''} ${p.snippet || ''}`);
  function postVersions(top, net) {
    const rows = (top || []).filter(realPost).filter(p => !net || (p.network || '').toLowerCase() === net).map(p => ({ name: `"${p.snippet.slice(0, 90)}…"`, pv: { kind: 'post', text: p.text || p.snippet, avatar: p.avatar || null, media: p.media || [], account: person(p.account), net: (p.network || '').toLowerCase(), at: p.at, impressions: p.impressions, engagements: p.engagements }, sub: `${person(p.account)} · ${p.network} · ${dshort(p.at)}`, link: p.link, vals: [p.impressions, p.engagements, rate(p.engagements, p.impressions)] }));
    return { what: 'Posts', cols: [['Impressions'], ['Engagements'], ['Engagement rate', 'pct']], rows, rank: 1, min: r => r.vals[0] != null };
  }
  function seqVersions(SQ) {
    return { what: 'Sequences', cols: [['Steps'], ['Sent'], ['Failed'], ['Link clicks'], ['Click rate', 'pct']],
      rows: SQ.map(s => { const ms = s.steps.filter(MSG), sent = ms.reduce((a, x) => a + x.sent, 0), cl = ms.reduce((a, x) => a + x.clicks, 0); return { name: s.name, sub: `${s.status} · ${s.pipeline} board · ${[...new Set(s.steps.map(x => x.channel))].join(', ')}`, vals: [s.steps.length, sent, s.steps.reduce((a, x) => a + x.failed, 0), cl, rate(cl, sent)] }; }),
      rank: 3, min: r => r.vals[1] >= 20 };
  }
  function pageVersions(h) { return { what: 'Pages on this host', cols: [['Page views by people']], rows: Object.entries(h.pages || {}).sort((a, b) => b[1] - a[1]).map(([p, n]) => ({ name: p, vals: [n] })), rank: 0, min: () => true }; }
  function ranked(v) { if (!v || !v.rows.length) return null; const ok = v.rows.filter(v.min || (() => true)); const key = r => (r.vals[v.rank] == null ? -1 : r.vals[v.rank]); const rows = [...v.rows].sort((a, b) => key(b) - key(a)); const best = ok.length > 1 ? ok.reduce((a, b) => key(b) > key(a) ? b : a) : null; rows.forEach(r => { r.best = r === best; }); return { ...v, rows }; }
  const vfmt = (v, k) => v == null ? (k === 'pct' ? '0%' : k === 'usd' ? '$0' : '0') : k === 'usd' ? '$' + Math.round(v).toLocaleString('en-US') : k === 'pct' ? pct(v) : k === 'dec' ? (Math.round(v * 100) / 100).toLocaleString('en-GB') : full(v);
  const nTemplates = x => (x.versions || []).filter(Boolean).reduce((s, v) => s + v.rows.filter(r => r.pv).length, 0);

  // ---------------------------------------------------------------- links per channel (from the funnel's tracked links)
  function linksForChannel(LK, ch, stepRe) { const out = []; for (const e of LK) for (const l of e.links) if (l.channel === ch && (!stepRe || stepRe.test(l.step || ''))) out.push({ ...l, element: e.label }); return out; }
  const chLinks = (LK, ch, stepRe) => linksForChannel(LK, ch, stepRe).filter(l => !l.private && l.opens).sort((a, b) => (b.clicks || 0) - (a.clicks || 0)).slice(0, 8).map(l => ({ url: l.opens, short: l.short, note: `${l.element}${l.step ? ' · ' + l.step : ''} · ${full(l.clicks)} clicks` }));

  // ---------------------------------------------------------------- the columns and the boxes
  const COLS = [
    { k: 'cal', name: 'Calendar invites', logo: 'calendar', flow: 'cold' },
    { k: 'li', name: 'LinkedIn', logo: 'linkedin', flow: 'warm' },
    { k: 'email', name: 'Email', logo: 'gmail', flow: 'warm' },
    { k: 'wa', name: 'WhatsApp', logo: 'whatsapp', flow: 'warm' },
    { k: 'sms', name: 'SMS', logo: 'sms', flow: 'warm' },
    { k: 'call', name: 'AI calls', logo: 'phone', flow: 'warm' },
    { k: 'social', name: 'Content and social', logo: 'social', flow: 'warm' },
    { k: 'ads', name: 'Paid ads', logo: 'meta', flow: 'warm' },
    { k: 'news', name: 'Newsletter', logo: 'news', flow: 'warm' },
  ];
  const COLI = Object.fromEntries(COLS.map((c, i) => [c.k, i]));
  const COLD = 'jointantra.com', WARM = ['webinar.jointantra.com', 'hello.jointantra.com'], FUNNEL_HOSTS = [COLD, ...WARM];

  const TILES_TMP = (t, id) => t.find(x => x.id === id);
  function buildTiles(c) {
    const { m, L, N, E, TERMS, S, CH, P, C, LK, SQ, AN, T, TR } = c;
    const t = []; const add = o => { if (o.state !== 'done') o.state = 'todo'; t.push(o); return o; };
    const term = k => TERMS[k] ? TERMS[k].value : null;
    const a = T;
    // Cold (calendar invites to jointantra.com) and warm (every other channel) registrants, counted apart everywhere (Adi, 5 Dec 2026).
    const CO = c.CW.cold, WA = c.CW.warm, NO = c.CW.none;
    const CWK = { reg: ['Registrations'], rsvp: ['Registered by RSVP'], page: ['Registered on a page'], direct: ['Straight into the room'], upcoming: ['Registered for upcoming sessions'], due: ['Registered for held sessions'],
      live: ['Attended live'], missed: ['Missed the live session'], replay: ['Watched the replay'], booked: ['Calls booked'], bought: ['Deals won'],
      sur: ['Show-up rate', 'pct', o => rate(o.live || 0, o.due || 0)], replay_rate: ['Replay rate', 'pct', o => rate(o.replay || 0, o.missed || 0)], br: ['Booking rate', 'pct', o => rate(o.booked || 0, o.live || 0)] };
    const cwRows = ks => ks.map(k => { const [l, kind, f] = CWK[k]; const g = o => f ? f(o) : o[k] || 0; return [l, g(CO), g(WA), g(NO), kind]; });
    const TAGV = (c.TR || {}).byTag || {}, TAGOF = { cold_cal: 'cal', warm_cal: 'cal_w', missed_cal: 'cal_m', li_profile: 'li_profile', li_out: 'li_dm' };
    const calVis = (TAGV.cal || 0) + (TAGV.cal_w || 0) + (TAGV.cal_m || 0);
    const trk = (l, k) => k[2] !== 'track' ? k : /profile/.test(k[1]) ? [TAGV.li_profile || 0, 'visits from profile links (Tantra tracking)'] : [calVis, 'calendar invite link visits, all waves (Tantra tracking)'];
    const laneSteps = l => (l.steps || []).flatMap(s => (s.kpis || []).map(k0 => { const k = trk(l, k0); return [`${s.title}: ${k[1]}`, fmt(k[0], k[2]), k[3] ? verdictOf(k[0], k[3]) : null]; }));
    const NCK = { 1: [[0, 'Registered'], [0, 'Attended live'], [0, 'Calls booked']], 3: [[0, 'Messages sent'], [0, 'Link clicks'], [0, 'Show-ups']], 5: [[0, 'Messages sent'], [0, 'Replies'], [0, 'Deals won']], 6: [[0, 'Messages sent'], [0, 'Link clicks'], [0, 'Registrations back']], 7: [[0, 'Messages sent'], [0, 'Link clicks'], [0, 'Calls booked']] };
    const notConfigured = (stage, col, title, lg, why) => add({ id: `nc_${stage}_${col}_${title.replace(/\W+/g, '')}`, stage, col, logo: lg, title, pill: pill('na'), state: 'todo', nc: true, kpis: NCK[stage] || NCK[3], why });

    // ---- Stage 1 Traffic generation
    const icps = (P.icps || []).filter(i => i.active);
    add({ id: 'tgt', stage: 1, span: true, logo: 'target', title: 'Who we target', pill: pill(icps.length ? 'on' : 'off', `${icps.length} personas`), state: icps.length ? 'done' : 'todo',
      kpis: [[icps.length, 'Target personas'], [new Set(icps.flatMap(i => i.geos)).size, 'Countries covered'], [new Set(icps.flatMap(i => i.titles.map(t => t.toLowerCase()))).size, 'Job titles targeted']],
      personas: icps, hover: [],
      why: 'The ideal customer profiles every prospect is scored against, and the lists built from them', detail: detailTargeting });

    // One master prospect list is the source of every campaign (Adi, 5 Dec 2026): its size, what is usable and how many
    // prospects fit each persona, matched programmatically on every persona detail the list holds.
    { const ML = P.master;
      if (ML) add({ id: 'pr_lists', stage: 1, span: true, logo: 'lists', title: 'Prospect list', pill: pill('on', 'One master list'), state: 'done',
        kpis: [[ML.rows, 'Prospects on the master list'], [ML.usable, 'Usable: work email, never declined'], [ML.any_persona, 'Fit at least one persona']],
        master: ML, hover: [],
        why: 'The one prospect list every campaign draws from, and how many of its prospects fit each persona', detail: detailMaster }); }
    const laneTile = (id, col, lg, fam, reachLabel, extra) => {
      const l = L[id]; if (!l) return null;
      const list = fam ? camps(P, fam) : id === 'li_out' ? (P.linkedin || []) : [];
      const ag = l.agg || {};
      const kp = l.reach == null ? [[ag.reg, 'Registrations'], [ag.live, 'Attended live'], [ag.booked, 'Calls booked']]
        : [[l.reach, reachLabel], [l.answered != null ? rate(l.answered, l.reach) : null, id === 'li_out' ? 'Reply rate' : 'Answered yes or maybe', 'pct'], [ag.reg, 'Registrations']];
      const camp = list.filter(x => x.utm).sort((x, y) => String(y.created || '').localeCompare(String(x.created || '')))[0];
      const pattern = l.link && /^https?:/.test(l.link) ? l.link.split(' ')[0] : null;
      const live = camp && pattern ? pattern.replace(/<wave>|w<n>|m<n>/, camp.utm.replace(/^cal_/, '')) : pattern;
      const landings = [...new Set(list.map(x => x.landing).filter(Boolean))];
      return add({ id: 'ln_' + id, stage: 1, col, logo: lg, title: l.title, pill: list.length ? campPill(list) : pill(l.active ? 'on' : 'na', l.active ? 'Carrying traffic' : null), state: l.active ? 'done' : 'todo', nc: !l.active && !list.length,
        links: live ? [{ url: live, note: camp ? `latest wave ${camp.code.toUpperCase()}, pattern ${shortUrl(pattern)}` : (l.link || '').replace(pattern || '', '').trim() }] : [],
        landings, kpis: kp, hover: [...laneSteps(l), ...(list.length ? [['Campaigns', `${list.length}, ${onCount(list)} on now`]] : [])], why: l.sub, lane: id,
        detail: () => detailLane(id, list), ...(extra ? extra(list) : {}) });
    };
    // Calendar invites: the cold traffic flow
    const calIds = ids(CH.calendar).map(s => ({ ...s, net: 'calendar' }));
    const cd = (S.domains || []).filter(d => d.roles.includes('calendar'));
    const calSenders = { senders: calIds, sendersLabel: `${full((CH.calendar || {}).total)} calendar mailboxes`, domains: cd };
    const calV = list => ({ versions: [ranked(calVersions(list, 'title')), ranked(calVersions(list, 'body'))], ...calSenders,
      warn: cd.filter(d => d.listed).length ? [`${cd.filter(d => d.listed).length} sender domains are blocklisted`] : [] });
    { const x = laneTile('cold_cal', 'cal', 'calendar', 'cold', 'Invites sent', calV); if (x) x.hover.push([named('ICR'), `${pct(term('ICR'))} · tracked page loads from invites, includes link scanners`], ['Yes rate, cold invites', pct(term('YMR'))]); }
    { const x = laneTile('warm_cal', 'cal', 'calendar', 'w', 'Invites sent', calV); if (x) x.hover.push(['Yes rate, warm re-invites', pct(term('YMRW'))]); }
    laneTile('missed_cal', 'cal', 'calendar', 'm', 'Invites sent', calV);
    // LinkedIn
    const liCh = CH.linkedin || { identities: [], done: 0, total: 0 };
    const liIds = ids(liCh).map(s => ({ ...s, net: 'linkedin' }));
    const liApp = P.email || [], liSent = liApp.reduce((s, x) => s + (x.sent || 0), 0), liRep = liApp.reduce((s, x) => s + (x.replied || 0), 0);
    laneTile('li_out', 'li', 'linkedin', null, 'Prospects messaged', list => ({ hover: [...laneSteps(L.li_out || {}), ['Main app: messages sent', full(liSent)], ['Main app: replies', `${full(liRep)} (${pct(rate(liRep, liSent))})`], ...liApp.filter(x => x.sent).map(x => [x.name.replace(/^Webinar ICP - /, ''), `${full(x.sent)} sent · ${full(x.replied)} replies`])], senders: liIds, versions: [ranked(liVersions(list))], tplNote: 'The connection request and message texts of these campaigns are kept in the main app, which does not share them, so they cannot be previewed here yet.' }));
    laneTile('li_profile', 'li', 'linkedin', null, null, () => ({ senders: liIds, sendersLabel: 'Profile links of' }));
    // Email, WhatsApp, SMS, calls, ads, newsletter (outreach)
    {
      // Cold email sender pool (Adi, 5 Dec 2026): every connected Gmail account in the main app, accounts on blocklisted domains left out.
      const pool = calIds.map(a => ({ ...a, net: 'gmail' })), bad = pool.filter(a => (domOf(a.name) || {}).listed).length;
      const px = { senders: pool, sendersLabel: `Cold email sender pool: ${full(pool.length - bad)} usable of ${full(pool.length)} connected Gmail accounts`, domains: cd,
        warn: bad ? [`${full(bad)} accounts sit on blocklisted domains and are left out of the pool`] : [] };
      if (!laneTile('cold_email', 'email', 'gmail', null, 'Emails sent', () => px)) Object.assign(notConfigured(1, 'email', 'Cold email', 'gmail', 'No cold email campaign has run yet. Campaigns are created in the Tantra main app with the accounts below; accounts on blocklisted domains are left out of the pool.'), px);
    }
    notConfigured(1, 'wa', 'WhatsApp outreach', 'whatsapp', 'WhatsApp is used for reminders only. No WhatsApp outreach to prospects is set up.');
    notConfigured(1, 'sms', 'SMS outreach', 'sms', 'SMS is used for reminders only. No SMS outreach to prospects is set up.');
    notConfigured(1, 'call', 'AI call outreach', 'phone', 'No AI calling to prospects is set up.');
    laneTile('paid_ads', 'ads', 'meta', null, 'People reached', () => ({ senders: Object.assign([], { none: 'No Meta or LinkedIn ad account connected' }), sendersLabel: 'Ad accounts' }));
    laneTile('newsletter', 'news', 'news', null, 'People reached', () => ({ senders: ids(CH.newsletter).map(s => ({ ...s, net: 'news' })), sendersLabel: 'Sending domains' }));
    // Content and social: one row per network
    const ct = C.content || {}, ctt = ct.totals || {}, ctr = ct.traffic || {};
    const pubs = (C.channels && C.channels.list) || [];
    add({ id: 'ln_content', stage: 1, col: 'social', logo: 'social', title: 'Content engine', pill: pill(ctt.published ? 'on' : 'off', ctt.published ? `${ctt.published} posts in 90 days` : 'Nothing posted'), state: ctt.published ? 'done' : 'todo',
      kpis: [[ctt.impressions, 'Impressions'], [ctr.clicks, 'Link clicks to our pages'], [ctr.signups, 'Sign-ups from posts']],
      senders: pubs.map(p => ({ name: p.name, addr: `${p.network}${p.username ? ' @' + p.username : ''}`, state: p.connected ? 'done' : 'todo', net: p.key })), sendersLabel: 'Publishing as',
      hover: [['Posts made (90 days)', full(ctt.posts)], ['Published', full(ctt.published)], ['Failed', full(ctt.failed)], ['Engagements', full(ctt.engagements)], ['Engagement rate', ctt.rate || '0%'], ['Visits to our pages', full(ctr.visits)],
        ...(ctr.by_network || []).map(n => [`From ${n.network}`, `${full(n.visits)} visits · ${full(n.clicks)} clicks · ${full(n.signups)} sign-ups`])],
      links: (ctr.links || []).slice(0, 4).map(x => ({ url: 'https://' + x.to, note: `${full(x.clicks)} clicks from ${x.network}` })),
      why: 'Posts published from the CRM Content engine, how they did, and the traffic they sent to our pages. 90 days.', versions: [ranked(postVersions(ct.top))], detail: detailContent });
    for (const k of ['linkedin', 'x', 'threads', 'instagram', 'facebook', 'youtube', 'bluesky']) {
      const n = (ct.networks || []).find(x => x.key === k) || {}; const tr = (ctr.by_network || []).find(x => x.network_key === k || (x.network || '').toLowerCase() === k) || {};
      const accs = pubs.filter(p => p.key === k); const prof = (ct.profiles || []).filter(p => p.key === k);
      if (!accs.length) { notConfigured(1, 'social', NET[k], k, `No ${NET[k]} account is connected in the Content engine.`); continue; }
      // A network with no live post has nothing to read (0); only a read the engine cannot make at all is setup left (5 Dec 2026).
      const blk = prof.find(p => p.blocked), posts = n.posts || 0, tracked = !blk;
      add({ id: 'net_' + k, stage: 1, col: 'social', logo: k, title: NET[k], pill: blk ? pill('na', 'Setup left: API credits') : pill(accs.every(x => x.connected) ? (posts ? 'on' : 'partial') : 'partial', posts ? `${posts} posts` : 'No live posts'), state: tracked && accs.every(x => x.connected) ? 'done' : 'todo',
        kpis: [[posts, 'Live posts (90 days)'], [n.impressions || 0, 'Impressions'], [tr.clicks || 0, 'Clicks to our pages (Tantra tracking)']],
        senders: accs.map(p => ({ name: p.name, addr: p.username ? '@' + p.username : p.network, state: p.connected ? 'done' : 'todo', net: k })), sendersLabel: 'Posting as',
        hover: prof.map(p => [person(p.name) + (p.username ? ' @' + p.username : ''), `${p.posts} posts${p.impressions == null ? '' : ' · ' + full(p.impressions) + ' impressions'}${p.note ? ' · ' + p.note : ''}`, p.connected ? null : 'below']),
        warn: blk ? [`Setup left: ${blk.note || NET[k] + ' numbers cannot be read yet'}`] : [],
        why: `${NET[k]} accounts connected in the Content engine and what they posted in 90 days`, versions: [ranked(postVersions(ct.top, k))], detail: detailContent });
    }

    // ---- Stage 2 Landing and registration. Traffic is a set of KPIs on each landing page.
    const H = Object.fromEntries((TR.hosts || []).map(h => [h.host, h]));
    const CF = Object.fromEntries((TR.cf || []).map(h => [h.host, h]));
    const TAG = Object.fromEntries((TR.ga || []).map(g => [g.host, g]));
    const fh = k => (TR.hosts || []).filter(h => FUNNEL_HOSTS.includes(h.host)).reduce((s, h) => s + ((h.ev || {})[k] || 0), 0);
    // The four trackers on one landing host, each over the header's window with its exact range printed (5 Dec 2026).
    const dd = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : null;
    const rng = (a2, b2) => a2 && b2 ? (a2 === b2 ? dd(a2) : `${dd(a2)} to ${dd(b2)}`) : 'no data in this window';
    const later = (p, q) => (p && q ? (p > q ? p : q) : p || q);
    function trackerRows(host, h, g, an, cf, c) {
      const W = TR.window || {}, from = W.from, to = W.to, RHn = (c.RH[host] || {}).n || 0;
      const tagNote = (key, found) => !g.host && !g.at ? { warn: 'Tag not checked yet on this build' } : g.check_failed != null ? { warn: `Tag check failed (HTTP ${g.check_failed})${g.last ? `, last good read ${dshort(g.last.at)}: ${found(g.last) ? 'found' : 'not found'}` : ''}` } : found(g) ? {} : { warn: 'Tag not found on the live page' };
      const gw = an.gw, cl = an.clarity, clAt = an.clarity_at ? an.clarity_at.slice(0, 10) : null;
      const clFrom = clAt ? new Date(Date.parse(clAt) - 2 * 864e5).toISOString().slice(0, 10) : null;
      return [
        { k: 'tantra', name: 'Tantra tracking', range: `${rng(later(from, W.tantra_since), to)} · tracking since ${dd(W.tantra_since)}`, ...tagNote('tantra', x => x.tantra),
          cells: [['Visits by people', h.ev.landing_page_viewed || 0], ['Form starts', h.ev.form_started || 0], ['Form submits', h.ev.form_submitted || 0]] },
        { k: 'ga4', name: 'Google Analytics 4', range: gw ? (gw.first ? `${rng(gw.first, gw.last)} · GA4 live since ${dd(gw.live_since)} · its reports land up to a day late` : gw.live_since ? `Nothing in this window: GA4 went live ${dd(gw.live_since)}` : 'No GA4 data from this page yet') : (an.ga_error || 'Setup left'), ...tagNote('ga4', x => x.ga4),
          cells: gw && !gw.first ? [['Sessions', 0], ['Form starts', 0], ['Sign-ups', 0]] : gw ? [['Sessions', gw.sessions], ['Engaged sessions', gw.engaged], ['Form starts (form_start)', gw.form_start], ['Sign-ups (generate_lead)', gw.generate_lead]] : [['Sessions', 0], ['Form starts', 0], ['Sign-ups', 0]] },
        { k: 'clarity', name: 'Microsoft Clarity', range: cl ? `${rng(clFrom, clAt)} · Clarity only gives the last 3 days${to && clFrom > to ? ', so this is after the picked webinar' : ''}` : (an.clarity_error || 'Setup left'), ...tagNote('clarity', x => x.clarity),
          cells: cl ? [['Sessions by people', Math.max(0, (cl.sessions || 0) - (cl.bot_sessions || 0))], ['Sign-ups (reached thank-you)', cl.sign_ups || 0]] : [['Sessions', 0], ['Sign-ups', 0]] },
        { k: 'cloudflare', name: 'Cloudflare', range: cf ? `${rng(later(from, W.cf_since), to)} · read since ${dd(W.cf_since)}` : 'Setup left: Cloudflare analytics', note: 'Requests for the page, mostly email link scanners: not visits',
          cells: [['Page requests', cf ? cf.views : 0]] },
      ].concat(host === COLD || /sellwithtantra/.test(host) ? [{ k: 'tantra', name: 'Registration log', range: rng(later(from, '2026-11-01'), to), cells: [['Sign-ups saved', RHn]], log: true }]
        : [{ k: 'tantra', name: 'Sign-ups on this page', range: 'Form submits (Tantra tracking); each one lands on the CRM webinar board', cells: [['Sign-ups', h.ev.form_submitted || 0]], log: true }]);
    }
    const hostTile = (host, flow, note) => {
      const h = H[host] || { ev: {}, pages: {}, src: {} }, cf = CF[host], g = TAG[host] || {}, an = AN[host] || {};
      const ga = an.ga && an.ga.all, cl = an.clarity;
      const old = /sellwithtantra/.test(host);
      const inl = []; for (const x of t) for (const lk of [...(x.links || [])]) if (hostOf(lk.url) === host) inl.push({ url: lk.url, from: x.title });
      const people = h.ev.landing_page_viewed || 0;
      return add({ id: 'h_' + host, stage: 2, row: 'land', flow, logo: 'web', title: host, pill: old ? pill('stalled', 'Blocklisted, retired') : pill(people ? 'on' : 'na', people ? 'Live' : 'No visits yet'), state: old ? 'todo' : 'done',
        inbound: inl, kpis: [[people, 'Visits by people (Tantra tracking)'], [h.ev.form_started || 0, 'Form starts (Tantra tracking)'], [host === COLD || /sellwithtantra/.test(host) ? (c.RH[host] || {}).n || 0 : h.ev.form_submitted || 0, host === COLD || /sellwithtantra/.test(host) ? 'Sign-ups (registration log)' : 'Sign-ups (form submits, Tantra tracking)']],
        traffic: old ? null : trackerRows(host, h, g, an, cf, c),
        hover: [['Page views by people (Tantra tracking)', full(h.ev.page_viewed || 0)], ['Scrolled the page', full(h.ev.scroll_depth || 0)], ['Form starts per landing visit', people ? pct((h.ev.form_started || 0) / people) : '0%'],
          ...(ga ? [['GA4 engagement rate (since GA4 went live)', pct(ga.engagementRate)], ['GA4 average session (since GA4 went live)', fmt(ga.averageSessionDuration, 'sec')]] : []),
          ...(cl ? [['Clarity sessions (3 days)', full(cl.sessions)], ['Clarity average scroll depth', Math.round(cl.scroll_depth || 0) + '%'], ['Rage clicks', pct((cl.rage_click_pct || 0) / 100)], ['Dead clicks', pct((cl.dead_click_pct || 0) / 100)]] : []),
          
          ...Object.entries(h.src).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([s, n]) => [`Visits from ${s}`, full(n)])],
        why: note, chain: old ? null : pageChain(host, h), versions: [ranked(pageVersions(h))], detail: () => detailHost(host) });
    };
    hostTile(COLD, 'cold', 'Cold traffic flow: the page every calendar invite links to');
    hostTile('webinar.sellwithtantra.com', 'cold', 'Old host, used until 15 Nov. On the Spamhaus DBL: never link it again');
    hostTile('webinar.jointantra.com', 'warm', 'Warm traffic flow: the funnel pages (registration, thank you, replay, plans)');
    hostTile('hello.jointantra.com', 'warm', 'Warm traffic flow: the second funnel on its own host');
    add({ id: 'rg_rsvp', stage: 2, row: 'reg', flow: 'cold', logo: 'rsvp', title: 'Calendar RSVP sign-up', pill: pill('on', 'Auto-register on'), state: 'done', kpis: [[CO.rsvp, 'Cold: registered by RSVP'], [WA.rsvp, 'Warm: registered by RSVP'], [rate(a.rsvp, a.yes), 'Yes to registered (all invites)', 'pct']], cw: cwRows(['rsvp', 'live', 'booked']), hover: [['Yes rate, cold invites', pct(term('YMR'))], ['Yes rate, warm re-invites', pct(term('YMRW'))]], why: (N.rg_rsvp || {}).why, node: 'rg_rsvp' });
    add({ id: 'rg_page', stage: 2, row: 'reg', flow: 'warm', logo: 'form', title: 'Landing page form', pill: pill('on'), state: 'done', kpis: [[CO.page, 'Cold: registered on a page'], [WA.page, 'Warm: registered on a page'], [rate(a.page, fh('form_started')), 'Form completion rate (all pages)', 'pct']], cw: cwRows(['page', 'live', 'booked']), hover: formHover(m.form), why: (N.rg_page || {}).why, node: 'rg_page', detail: detailForm });
    add({ id: 'rg_wj', stage: 2, row: 'reg', flow: 'warm', logo: 'wj', title: 'WebinarJam registration', pill: pill((N.rg_wj || {}).state === 'done' ? 'on' : 'off'), state: (N.rg_wj || {}).state, kpis: [[CO.direct, 'Cold: straight into the room'], [WA.direct, 'Warm: straight into the room'], [NO.direct, 'No source tag: straight in']], cw: cwRows(['direct', 'reg']), hover: [], why: (N.rg_wj || {}).why, node: 'rg_wj' });
    const ut = L.untagged; if (ut) add({ id: 'ln_untagged', stage: 2, row: 'reg', flow: 'warm', logo: 'unknown', title: ut.title, pill: pill('st', 'No source tag'), state: 'todo', kpis: [[(ut.agg || {}).reg, 'Registrations'], [(ut.agg || {}).live, 'Attended live'], [(ut.agg || {}).booked, 'Calls booked']], hover: laneSteps(ut), why: ut.sub, detail: () => detailLane('untagged', []) });
    add({ id: 'rg_crm', stage: 2, row: 'crm', span: true, logo: 'tantra', title: 'CRM webinar board', pill: pill('on'), state: 'done', kpis: [[CO.reg, 'Cold registrations'], [WA.reg, 'Warm registrations'], [NO.reg, 'Registrations with no source tag']], cw: cwRows(['reg', 'rsvp', 'page', 'direct', 'upcoming', 'live', 'booked']), hover: [], why: 'Every registrant becomes a deal with session, source and links', node: 'rg_crm' });

    // ---- Stage 3 nurture, 5 deal pipeline follow-ups, 6 growth: one box per channel, from the sequences that use it
    const chIds = (k, net) => ids(CH[k]).map(s => ({ ...s, net }));
    const seqBox = (stage, col, ch, lg, title, kp, extra) => {
      const at = (extra && extra.at) || stage;
      const v = ranked(stepVersions(SQ, ch, stage)); const steps = v ? v.rows : [];
      const sent = steps.reduce((s, r) => s + (r.vals[0] || 0), 0), failed = steps.reduce((s, r) => s + (r.vals[1] || 0), 0), clicks = steps.reduce((s, r) => s + (r.vals[3] || 0), 0);
      const seqs = [...new Set(SQ.filter(s => seqStage(s) === stage && s.steps.some(x => x.channel === ch)).map(s => s.name))];
      const on = SQ.filter(s => seqStage(s) === stage && s.status === 'active' && s.steps.some(x => x.channel === ch)).length;
      if (!steps.length && !(extra && extra.keep)) return notConfigured(at, col, title, lg, `No ${CHN[ch] || ch} step in any ${stage === 3 ? 'pre-session webinar' : stage === 5 ? 'sales' : stage === 7 ? 'post-webinar follow-up' : 'long-term nurture or re-invite'} sequence.`);
      return add({ id: `sq${stage}_${col}`, stage: at, col, logo: lg, title, pill: steps.length ? pill(on ? 'on' : 'off', `${on} of ${seqs.length} sequences on`) : pill('na'), state: on ? 'done' : 'todo',
        kpis: typeof kp === 'function' ? kp({ sent, failed, clicks }) : kp || [[sent, 'Messages sent'], [rate(failed, sent + failed), 'Failure rate', 'pct'], [clicks, 'Link clicks']],
        hover: seqs.length ? [['Sequences sending on this channel', `${seqs.length} · ${seqs.join('; ')}`]] : [], versions: [v], why: `${CHN[ch] || ch} steps of ${seqs.length} sequence${seqs.length === 1 ? '' : 's'}: ${seqs.join('; ')}`, detail: null, ...(extra || {}) });
    };
    // AI calls get their own node per engine, with what stops them (draft, dry run) and the calls really placed (5 Dec 2026).
    function aiCalls(stage, title, sub) {
      const S0 = SQ.filter(s => seqStage(s) === stage && s.steps.some(x => x.channel === 'call'));
      const v = ranked(stepVersions(SQ, 'call', stage));
      if (!S0.length) return notConfigured(stage, 'call', title, 'phone', `No AI call step in any ${stage === 3 ? 'pre-session webinar' : stage === 5 ? 'sales' : 're-invite'} sequence.`);
      const live = S0.filter(s => s.status === 'active' && !s.dry_run), cs = S0.reduce((o, s) => { const k = s.calls || {}; o.placed += k.placed || 0; o.done += k.done || 0; o.talked += k.talked || 0; return o; }, { placed: 0, done: 0, talked: 0 });
      const why = s => s.status === 'active' ? (s.dry_run ? 'on, but in dry run: no call is placed' : 'on: calls go out') : `${s.status}${s.dry_run ? ' with dry run on' : ''}: no call goes out`;
      const ag = CH.calls || {};
      return add({ id: `ai${stage}`, stage, col: 'call', logo: 'phone', title, pill: live.length ? pill('on', `${live.length} of ${S0.length} calling`) : pill('off', S0.every(s => s.status !== 'active') ? 'Not live: draft or paused' : 'Dry run: no calls'), state: live.length ? 'done' : 'todo',
        kpis: cs.placed ? [[cs.placed, 'AI calls placed'], [rate(cs.done, cs.placed), 'Connected rate', 'pct'], [rate(cs.talked, cs.placed), 'Talked 30 seconds or more', 'pct']] : [[0, 'AI calls placed'], [S0.filter(s => s.status !== 'active').length, 'Sequences not switched on'], [S0.filter(s => s.dry_run).length, 'Sequences in dry run']],
        hover: [...S0.map(s => [s.name.replace(/:\s*/g, ', '), `${s.steps.filter(x => x.channel === 'call').length} call step${s.steps.filter(x => x.channel === 'call').length === 1 ? '' : 's'} · ${full((s.calls || {}).placed || 0)} placed`]), ['Calling numbers ready', `${full(ag.done || 0)} of ${full(ag.total || 0)}`]],
        warn: live.length ? [] : S0.map(s => `${s.name} is ${why(s)}`),
        versions: [v], why: `${sub}. ${live.length ? `${live.length} sequence${live.length === 1 ? '' : 's'} calling` : 'Nothing calls yet: ' + S0.map(s => `${s.name} is ${why(s)}`).join('; ')}`, senders: chIds('calls', 'phone'), detail: null });
    }
    const stepRe = { 3: /webinar/i, 5: /^(?!.*webinar)/i, 6: /nurture|reschedule|attended|missed|replay|survey/i };
    const emailIds = chIds('reminder', 'gmail'); const remDom = (S.domains || []).filter(d => d.roles.includes('reminder') || d.roles.includes('service'));
    seqBox(3, 'email', 'email', 'gmail', 'Reminder emails', s => [[s.sent, 'Reminder emails sent'], [term('REOR'), 'Open rate', 'pct'], [rate(s.clicks, s.sent), 'Link click rate', 'pct']], { senders: emailIds, domains: remDom, links: chLinks(LK, 'Email', stepRe[3]), node: 'nu_email' });
    add({ id: 'nu_wjm', stage: 3, col: 'email', logo: 'wj', title: 'WebinarJam room emails', pill: pill((N.nu_wjm || {}).state === 'done' ? 'on' : 'off'), state: (N.nu_wjm || {}).state, kpis: [[null, 'Room emails sent'], [null, 'Open rate'], [(CH.webinarjam || {}).done, 'Senders ready']], senders: chIds('webinarjam', 'gmail'), domains: (S.domains || []).filter(d => d.roles.includes('webinarjam')), hover: [], why: (N.nu_wjm || {}).why, node: 'nu_wjm' });
    seqBox(3, 'wa', 'whatsapp', 'whatsapp', 'WhatsApp reminders', s => [[s.sent, 'Messages sent'], [term('WRR'), 'Read rate', 'pct'], [rate(s.clicks, s.sent), 'Link click rate', 'pct']], { senders: chIds('whatsapp', 'whatsapp'), links: chLinks(LK, 'WhatsApp', stepRe[3]) });
    seqBox(3, 'sms', 'sms', 'sms', 'SMS reminders', s => [[s.sent, 'Texts sent'], [rate(s.sent, s.sent + s.failed), 'Delivery rate (SMS only)', 'pct'], [rate(s.clicks, s.sent), 'Link click rate', 'pct']], { senders: chIds('sms', 'sms'), links: chLinks(LK, 'SMS', stepRe[3]) });
    aiCalls(3, 'AI reminder calls', 'Calls 2 minutes after registering and 15 minutes before the session');
    // Post-webinar follow-ups (attended, missed, replay, survey) run in the Reminder engine (Adi, 5 Dec 2026).
    seqBox(7, 'email', 'email', 'gmail', 'Post-webinar follow-up emails', null, { at: 3, senders: emailIds, domains: remDom, links: chLinks(LK, 'Email', /attended|missed|replay|survey|purchased|nudge/i) });
    seqBox(7, 'wa', 'whatsapp', 'whatsapp', 'Post-webinar follow-up WhatsApp', null, { at: 3, senders: chIds('whatsapp', 'whatsapp') });
    seqBox(7, 'sms', 'sms', 'sms', 'Post-webinar follow-up SMS', null, { at: 3, senders: chIds('sms', 'sms') });
    const act = SQ.filter(r => r.status === 'active').length;
    add({ id: 'seq', stage: 3, span: true, logo: 'seq', title: 'Every follow-up sequence', pill: pill(act === SQ.length ? 'on' : 'partial', `${act} of ${SQ.length} on`), state: act === SQ.length ? 'done' : 'todo',
      kpis: [[act, 'Sequences on'], [SQ.length - act, 'Paused or draft'], [SQ.reduce((s, r) => s + r.steps.filter(MSG).reduce((x, y) => x + y.sent, 0), 0), 'Messages sent to people']],
      hover: [], why: 'Every sequence on the webinar and sales boards, with what each step sent', versions: [ranked(seqVersions(SQ))], detail: detailMatrix });

    // ---- Stage 4 Conversion
    const live = E.live || {}, bk = E.booked || {};
    const nodeTile = (id, stage, lg, kpis, extra) => { const n = N[id] || {}; return add({ id, stage, span: true, logo: lg, title: n.title || id, pill: pill(n.state === 'done' ? 'on' : 'off'), state: n.state, kpis: kpis || (n.metrics || []).slice(0, 3).map(x => [x[0], x[1].replace(/^\w/, ch => ch.toUpperCase()), x[2]]), hover: (n.metrics || []).map(x => [x[1], fmt(x[0], x[2], n.currency)]), why: n.why, node: id, cur: n.currency, ...(extra || {}) }); };
    add({ id: 'cv_live', stage: 4, span: true, logo: 'webinarjam', title: 'Live session', pill: pill(a.live ? 'on' : 'off'), state: (N.cv_live || {}).state, kpis: [[CO.live, 'Cold: attended live'], [WA.live, 'Warm: attended live'], [live.rate, named('SUR') + ' (all)', 'pct']], cw: cwRows(['due', 'live', 'sur']), hover: [['Benchmark', benchTxt(live.bench)], ['Verdict', (VERD[verdictOf(live.rate, live.bench)] || VERD.unmeasured)[0]], ['Missed', full(a.missed)], [named('AWM'), term('AWM') ? fmt(term('AWM'), 'minutes') : 'Not measured yet'], ...(m.sessionRows || []).filter(r => r.held).map(r => [`Show-up ${new Date(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, `${pct(r.show_up)} · ${full(r.attended)} of ${full(r.reg)}`])], why: (N.cv_live || {}).why, node: 'cv_live' });
    add({ id: 'cv_replay', stage: 4, span: true, logo: 'replay', title: 'Replay', pill: pill(a.replay ? 'on' : 'off'), state: a.replay ? 'done' : 'todo', cw: cwRows(['missed', 'replay', 'replay_rate']), kpis: [[a.replay, 'Watched the replay'], [a.missed, 'Missed the live session'], [rate(a.replay, a.missed), named('RWR'), 'pct']], hover: [['Of everyone registered', pct(rate(a.replay, a.due))]], why: 'People who watched the replay instead of the live session', node: 'cv_live' });
    { const AT0 = m.attendance && !m.attendance.error ? m.attendance : null, R0 = c.ROOM, rm = (R0 && R0.room) || {}, ss = ((R0 && R0.sessions) || []).filter(x => !x.next), wj = ss.filter(x => x.source === 'webinarjam');
      const ok = rm.api_key_saved && rm.webinar_id, last = ss.reduce((l, x) => !l || String(x.date) > String(l.date) ? x : l, null), dd = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      add({ id: 'cv_att', stage: 4, span: true, logo: 'wj', title: 'WebinarJam room', pill: pill(ok ? 'on' : 'off', ok ? (rm.webinar_name || 'Webinar picked') : rm.api_key_saved ? 'Pick the webinar' : 'Not connected'), state: ok ? 'done' : 'todo',
        kpis: [[AT0 ? AT0.attended : ss.length ? ss.reduce((a, x) => a + x.attended, 0) : null, 'Attended live'], [term('AWM'), named('AWM'), 'minutes'], [AT0 ? AT0.replay : null, 'Watched the replay']],
        hover: ss.map(x => [dd(x.date), `${full(x.registered)} registered · ${full(x.attended)} live · ${full(x.left_early)} left early · ${full(x.replay)} replay${x.avg_watch != null ? ' · ' + x.avg_watch + ' min watched' : ''}`]),
        warn: ok && rm.live_error ? [rm.live_error === 'key_refused' ? 'WebinarJam refused the saved key: paste it again' : 'WebinarJam did not answer on the last read'] : [],
        why: ok ? `Read straight from WebinarJam${last ? ', last session ' + dd(last.date) : ''}. Open to switch the webinar and see every session` : rm.api_key_saved ? 'WebinarJam is connected: open this node and pick the webinar this funnel runs on' : 'Save the WebinarJam API key in the CRM to read attendance and watch minutes per session', detail: detailRoom }); }
    add({ id: 'cv_book', stage: 4, span: true, logo: 'book', title: 'Strategy call booking', pill: pill((N.cv_book || {}).state === 'done' ? 'on' : 'off'), state: (N.cv_book || {}).state, cw: cwRows(['live', 'booked', 'br']), kpis: [[CO.booked, 'Cold: calls booked'], [WA.booked, 'Warm: calls booked'], [term('LBR'), named('LBR'), 'pct']], hover: [['Benchmark', benchTxt(bk.bench)], ['Surveys done', full(a.survey)]], why: (N.cv_book || {}).why, node: 'cv_book' });
    nodeTile('cv_buy', 4, 'cart'); nodeTile('cv_test', 4, 'test');

    // ---- Stage 5 Revenue and deal pipeline
    // One sales pipeline (Adi, 5 Dec 2026): every lead on the webinar, sales and plans boards in one kanban, each card with the
    // path it took end to end (list, channel, landing page, how it registered, sessions, call, sales stage, payment).
    { const P = c.PAY, revUsd = Math.max(T.revenue || 0, P.usd || 0), LD = leadsNow();
      add({ id: 'pl_board', stage: 5, span: true, logo: 'deal', title: 'Sales pipeline: every lead, end to end', pill: pill(LD ? 'on' : 'partial', LD ? `${full(LD.n)} leads` : LEADS && LEADS.error ? 'Leads not built yet' : 'Loading leads'), state: 'done', cur: 'USD', kanban: true,
        kpis: [[LD ? LD.n : null, 'Leads'], [LD ? LD.calls : null, 'Calls booked'], [LD ? LD.won : null, 'Won'], [revUsd, 'Revenue closed', 'money'], [P.n, 'Club payments'], [offerAcv(), offerPick() === 'mix' ? 'Average offer (ACV)' : 'Offer (ACV)', 'money']],
        cw: LD ? [['Leads', LD.g.cold.n, LD.g.warm.n, LD.g.none.n], ['Calls booked', LD.g.cold.calls, LD.g.warm.calls, LD.g.none.calls], ['Won', LD.g.cold.won, LD.g.warm.won, LD.g.none.won]] : null,
        hover: [...OFFERS.map(o => [`Club offers: ${o.name}`, '$' + o.usd.toLocaleString('en-US')]), ['Club offers: payments (6 months)', `${full(P.n)} · $${Math.round(P.usd).toLocaleString('en-US')}`]],
        why: 'Every deal on the webinar, sales and plans boards, joined by email: one card per lead in the furthest stage it reached, with every source and step it went through. Open for the club offers, checkouts and payments', detail: detailOffers }); }
    seqBox(5, 'email', 'email', 'gmail', 'Sales follow-up emails', null, { senders: emailIds, domains: remDom, links: chLinks(LK, 'Email', stepRe[5]) });
    seqBox(5, 'wa', 'whatsapp', 'whatsapp', 'Sales follow-up WhatsApp', null, { senders: chIds('whatsapp', 'whatsapp') });
    seqBox(5, 'sms', 'sms', 'sms', 'Sales follow-up SMS', null, { senders: chIds('sms', 'sms') });
    aiCalls(5, 'AI sales calls', 'AI calls inside the sales follow-ups');
    seqBox(5, 'li', 'linkedin', 'linkedin', 'Sales LinkedIn messages', null, { senders: liIds });

    // ---- Stage 6 52-week growth
    add({ id: 'gr_reinvite', stage: 6, col: 'cal', logo: 'calendar', title: 'Re-invites to the next session', pill: pill((N.gr_reinvite || {}).state === 'done' ? 'on' : 'off'), state: (N.gr_reinvite || {}).state, kpis: [[a.missed, 'Missed the session'], [a.replay, 'Watched the replay'], [(L.warm_cal || {}).reach || 0, 'Re-invites sent']], senders: calIds, sendersLabel: calSenders.sendersLabel, domains: cd, hover: [], why: (N.gr_reinvite || {}).why, node: 'gr_reinvite' });
    seqBox(6, 'email', 'email', 'gmail', 'Nurture and re-invite emails', null, { senders: emailIds, domains: remDom, node: 'gr_seq' });
    seqBox(6, 'wa', 'whatsapp', 'whatsapp', 'Nurture and re-invite WhatsApp', null, { senders: chIds('whatsapp', 'whatsapp') });
    seqBox(6, 'sms', 'sms', 'sms', 'Nurture and re-invite SMS', null, { senders: chIds('sms', 'sms') });
    aiCalls(6, 'AI re-invite calls', 'AI calls to people re-registered for the next session');
    const nb = N.gr_bee || {}, nl = CH.newsletter || { done: 0, total: 0 };
    add({ id: 'gr_bee', stage: 6, col: 'news', logo: 'news', title: nb.title || 'Newsletter (Beehiiv)', pill: pill(nb.state === 'done' ? 'on' : 'off'), state: nb.state, kpis: (nb.metrics || []).slice(0, 3).map(x => [x[0], x[1].replace(/^\w/, ch => ch.toUpperCase()), x[2]]), hover: (nb.metrics || []).map(x => [x[1], fmt(x[0], x[2])]), why: nb.why, node: 'gr_bee',
      senders: ids(nl).map(s => ({ ...s, net: 'news' })), sendersLabel: 'Sending domains', domains: (S.domains || []).filter(d => d.roles.includes('newsletter')) });
    nodeTile('gr_post', 6, 'loop');

    // Tracked links live on the funnel element they lead to: each box shows its links' clicks, people and the links themselves.
    const HOME = [[/^site:webinarjam/, 'cv_att'], [/^site:calendar/, 'rg_crm'], [/^site:jointantra|^dest:https:\/\/jointantra\.com/, 'h_' + COLD],
      [/registration$/i, 'rg_page'], [/^confirmation$/i, 'rg_page'], [/^replay$/i, 'cv_replay'], [/thank you|due diligence/i, 'cv_book'],
      [/plan|upsell|calculator|dodopayments/i, 'cv_buy']];
    for (const e of LK) { const ok = e.links.filter(l => !/sellwithtantra\.com$/.test(hostOf(l.short || ''))); if (ok.length && ok.length < e.links.length) e.links = ok; }
    for (const e of LK) {
      const hit = HOME.find(([re]) => re.test(e.key) || re.test(e.label)); const x = hit && TILES_TMP(t, hit[1]); if (!x) continue;
      (x.tracked = x.tracked || []).push(e);
    }
    // ---- Analytics inside every node (Adi, 5 Dec 2026): sources ranked, registration routes, link clicks by destination, WebinarJam sessions.
    const byId = id => t.find(x => x.id === id);
    const LANES = Object.values(L).filter(l => l.agg);
    const laneSrc = f => LANES.map(l => [l.title, (l.agg || {})[f] || 0]).filter(r => r[1] > 0).sort((p, q) => q[1] - p[1]);
    const sumA = f => LANES.reduce((s2, l) => s2 + ((l.agg || {})[f] || 0), 0);
    const setSrc = (id, title, rows) => { const x = byId(id); if (x) (x.srcs = x.srcs || []).push({ title, rows }); };
    const routes = () => [['Calendar RSVP sign-ups', sumA('rsvp')], ['Landing page form sign-ups', sumA('page')], ['WebinarJam registrations (straight into the room)', sumA('direct')], ['Untagged source', ((L.untagged || {}).agg || {}).reg || 0]];
    const SRCN = { calendar: 'Calendar invites', direct: 'Direct or untracked', linkedin: 'LinkedIn', sender_domain: 'Email sender domains', google: 'Google search', email: 'Email', webinar: 'Webinar pages' };
    for (const x of t) if (/^h_/.test(x.id)) { const h = H[x.id.slice(2)]; if (h && h.src) setSrc(x.id, 'Landing visits by source', Object.entries(h.src).map(([k, v]) => [SRCN[k] || k, v]).sort((p, q) => q[1] - p[1])); }
    setSrc('rg_rsvp', 'Calendar RSVP sign-ups by source', laneSrc('rsvp'));
    setSrc('rg_page', 'Page form sign-ups by source', laneSrc('page'));
    setSrc('rg_wj', 'WebinarJam registrations by source', laneSrc('direct'));
    { const x = byId('rg_crm'); if (x) { x.routes = routes(); setSrc('rg_crm', 'Registrations by source', laneSrc('reg')); } }
    { const x = byId('ln_untagged'); if (x) { const g = (L.untagged || {}).agg || {}; x.routes = [['Calendar RSVP sign-ups', g.rsvp || 0], ['Landing page form sign-ups', g.page || 0], ['WebinarJam registrations', g.direct || 0]]; } }
    for (const id of ['sq3_email', 'nu_wjm', 'sq3_wa', 'sq3_sms', 'ai3', 'seq']) setSrc(id, 'People these messages reach, by source', laneSrc('reg'));
    setSrc('gr_bee', 'Registrants to subscribe, by source', laneSrc('reg'));
    setSrc('gr_reinvite', 'Missed the session, by source', laneSrc('missed'));
    for (const id of ['cv_live', 'cv_att']) setSrc(id, 'Attended live, by source', laneSrc('live'));
    setSrc('cv_replay', 'Watched the replay, by source', laneSrc('replay'));
    setSrc('cv_book', 'Calls booked, by source', laneSrc('booked'));
    for (const id of ['cv_buy', 'pl_board']) setSrc(id, 'Deals won, by source', laneSrc('bought'));
    // where each message channel's link clicks went: WebinarJam room, landing pages, calendar, plans
    const DEST = e => /^site:webinarjam/.test(e.key) ? 'WebinarJam room visits' : /^site:calendar/.test(e.key) ? 'Add to calendar' : /plan|upsell|calculator|dodopayments|checkout/i.test(e.key + e.label) ? 'Plans and checkout' : /replay/i.test(e.label) ? 'Replay page visits' : /thank|due diligence/i.test(e.label) ? 'Thank-you and due diligence pages' : 'Landing page visits';
    const CHL = { email: 'Email', whatsapp: 'WhatsApp', sms: 'SMS', linkedin: 'LinkedIn', call: 'AI call' };
    const destOf = (chLabel, re) => { const o = {}, ppl = {}; for (const e of LK) for (const l of e.links) if (l.channel === chLabel && (!re || re.test(l.step || ''))) { const d = DEST(e); o[d] = (o[d] || 0) + (l.clicks || 0); ppl[d] = (ppl[d] || 0) + (l.people || 0); } return Object.entries(o).map(([k, v]) => [k, v, ppl[k]]).sort((p, q) => q[1] - p[1]); };
    for (const x of t) { const m2 = String(x.id).match(/^sq(\d)_(\w+)$/); if (!m2) continue; const ch = { email: 'email', wa: 'whatsapp', sms: 'sms', call: 'call', li: 'linkedin' }[m2[2]]; const lab = CHL[ch]; if (!lab) continue;
      x.dest = destOf(lab, stepRe[+m2[1]]); const v = (x.versions || [])[0]; x.steps = v ? v.rows.filter(r => r.vals[3]).sort((p, q) => q.vals[3] - p.vals[3]).map(r => [r.name.replace(/^Webinar: /, ''), r.vals[3], r.vals[0]]) : []; }
    { const x = byId('cv_att'); if (x) { x.sess = ((c.ROOM && c.ROOM.sessions) || []).slice().sort((p, q) => String(q.date).localeCompare(String(p.date))); x.att = m.attendance && !m.attendance.error ? m.attendance : null; } }
    for (const x of t) if (x.tracked) {
      const tk = x.tracked, clicks = tk.reduce((s, e) => s + (e.clicks || 0), 0), ppl = tk.reduce((s, e) => s + (e.people || 0), 0);
      x.trackSum = { clicks, people: ppl, n: tk.reduce((s, e) => s + e.links.length, 0), names: [...new Set(tk.map(e => e.label.replace(/ \(one per person\)$/, '')))] };
      x.links = [...(x.links || []), ...tk.flatMap(e => e.links.filter(l => l.short).map(l => ({ url: l.opens || e.address || l.short, short: l.short, note: `${e.label} · ${l.channel}${l.step ? ' · ' + l.step : ''} · ${full(l.clicks)} clicks${l.private ? ' · one per person' : ''}`, clicks: l.clicks || 0 })))].sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
      x.hover = [...(x.hover || []), ...tk.map(e => [`Tracked: ${e.label}`, `${full(e.clicks)} clicks · ${full(e.people)} people${e.by_channel.length ? ' · ' + e.by_channel.map(b => b.channel + ' ' + b.clicks).join(', ') : ''}`])];
    }
    return t;
  }

  // How the boxes connect. Lines run from a channel's column to the flow it feeds, then down the stages.
  function buildEdges(tiles) {
    const has = id => tiles.some(t => t.id === id) || /^c:/.test(id);
    const e = []; const link = (a, b, flow, o) => { if (has(a) && has(b)) e.push({ a, b, flow: flow || 'n', ...(o || {}) }); };
    // Wire width follows the people on it (designer review, 5 Dec 2026): registrations a channel brought, then the stage totals.
    const c0 = CTX || {}, L0 = c0.L || {}, T0 = c0.T || {}, CO0 = (c0.CW || {}).cold || {}, WA0 = (c0.CW || {}).warm || {};
    const laneReg = col => Object.values(L0).filter(l => ({ cal: /_cal$/, li: /^li_/, email: /email/, social: /content|social|li_profile/, ads: /ads|meta/, news: /news|bee/ })[col]?.test(l.id)).reduce((t, l) => t + ((l.agg || {}).reg || 0), 0);
    const vol = { 'c:1:cal': laneReg('cal'), 'c:1:li': laneReg('li'), 'c:1:email': laneReg('email'), 'c:1:social': laneReg('social'), 'c:1:ads': laneReg('ads'), 'c:1:news': laneReg('news'),
      rg_rsvp: T0.rsvp, rg_page: T0.page, rg_wj: T0.direct, rg_crm: T0.reg, seq: T0.due || T0.reg, cv_live: T0.live, cv_replay: T0.replay, cv_book: T0.booked, cv_buy: T0.bought, pl_board: T0.booked };
    const link0 = link; const linkV = (a, b, flow, o) => link0(a, b, flow, { vol: vol[a] != null ? vol[a] : null, ...(o || {}) });
    const cellHas = (stage, col) => tiles.some(t => t.stage === stage && t.col === col && !t.nc);
    linkV('tgt', 'pr_lists'); const src = has('pr_lists') ? 'pr_lists' : 'tgt';
    for (const col of ['cal', 'li', 'email', 'ads', 'news']) if (cellHas(1, col)) linkV(src, `c:1:${col}`, COLS[COLI[col]].flow);
    if (cellHas(1, 'cal')) { linkV('c:1:cal', 'h_' + COLD, 'cold'); linkV('c:1:cal', 'rg_rsvp', 'cold', { side: 1 }); }
    for (const col of ['li', 'email', 'social', 'ads', 'news']) {
      if (!cellHas(1, col)) continue;
      const hosts = new Set(tiles.filter(t => t.stage === 1 && t.col === col).flatMap(t => (t.links || []).map(l => hostOf(l.url))));
      const to = hosts.has('hello.jointantra.com') ? 'hello.jointantra.com' : 'webinar.jointantra.com';
      linkV(`c:1:${col}`, 'h_' + to, 'warm');
      if (hosts.has(COLD)) linkV(`c:1:${col}`, 'h_' + COLD, 'wrong');
    }
    linkV('h_' + COLD, 'rg_page', 'cold'); linkV('h_webinar.jointantra.com', 'rg_page', 'warm'); linkV('h_hello.jointantra.com', 'rg_page', 'warm'); linkV('h_webinar.sellwithtantra.com', 'rg_page', 'wrong');
    linkV('ln_untagged', 'rg_wj', 'warm');
    for (const r of ['rg_rsvp', 'rg_page', 'rg_wj']) linkV(r, 'rg_crm', r === 'rg_rsvp' ? 'cold' : 'warm');
    // Registration fans out to each nurture channel; the channels reach the session together, so one wire leaves the stage.
    for (const col of ['email', 'wa', 'sms', 'call']) if (cellHas(3, col)) linkV('rg_crm', `c:3:${col}`);
    if (has('seq')) linkV('seq', 'cv_live'); else for (const col of ['email', 'wa', 'sms', 'call']) if (cellHas(3, col)) linkV(`c:3:${col}`, 'cv_live');
    linkV('cv_att', 'cv_live'); linkV('cv_live', 'cv_replay'); linkV('cv_replay', 'cv_book'); linkV('cv_book', 'cv_buy');
    linkV('cv_book', 'pl_board'); linkV('cv_buy', 'pl_board');
    for (const col of ['email', 'wa', 'sms', 'call', 'li']) if (cellHas(5, col)) linkV('pl_board', `c:5:${col}`);
    for (const col of ['cal', 'email', 'wa', 'sms', 'call', 'news']) if (cellHas(6, col)) linkV('pl_board', `c:6:${col}`);
    return e;
  }

  // ---------------------------------------------------------------- layout 3 (5 Dec 2026): every box shows, in order, the accounts as
  // people see them (photo or the letter Google shows), the sending domains and Google Workspaces, its templates on an iPhone one
  // message at a time, KPIs or Targets (the revenue math for the monthly goal), and its tracked links (copy, create, analytics).
  const PERSONAS = {"sophie.revenueengine.one":"Sophie Ellis","emma.revenueengine.one":"Emma Foster","olivia.revenueengine.one":"Olivia Turner","grace.revenueengine.one":"Grace Rhodes","james.revenueengine.one":"James Bishop","oliver.revenueengine.one":"Oliver Holmes","harry.revenueengine.one":"Harry Fox","thomas.revenueengine.one":"Thomas Cole","chloe.aiworkshops.one":"Chloe Hayes","hannah.aiworkshops.one":"Hannah Quinn","lucy.aiworkshops.one":"Lucy Hunt","amelia.aiworkshops.one":"Amelia Walsh","william.aiworkshops.one":"William Stone","george.aiworkshops.one":"George Porter","samuel.aiworkshops.one":"Samuel Price","joseph.aiworkshops.one":"Joseph Lane","isla.aiwebinars.one":"Isla Hart","ella.aiwebinars.one":"Ella Frost","megan.aiwebinars.one":"Megan Nash","rachel.aiwebinars.one":"Rachel Shaw","charlie.aiwebinars.one":"Charlie Webb","jacob.aiwebinars.one":"Jacob Wells","lewis.aiwebinars.one":"Lewis Palmer","matthew.aiwebinars.one":"Matthew Doyle","laura.webinarthursday.one":"Laura Burke","natalie.webinarthursday.one":"Natalie Dixon","zoe.webinarthursday.one":"Zoe Barnes","abigail.webinarthursday.one":"Abigail Lowe","leo.webinarthursday.one":"Leo Moss","max.webinarthursday.one":"Max Kemp","alex.webinarthursday.one":"Alex Carter","ben.webinarthursday.one":"Ben Bennett","holly.funnelthursday.one":"Holly Ward","jessica.funnelthursday.one":"Jessica Reed","katie.funnelthursday.one":"Katie Morgan","lauren.funnelthursday.one":"Lauren Brooks","callum.funnelthursday.one":"Callum Lawson","edward.funnelthursday.one":"Edward Fletcher","finn.funnelthursday.one":"Finn Chapman","gabriel.funnelthursday.one":"Gabriel Hughes","alice.funnelthursday.club":"Alice Parker","bethany.funnelthursday.club":"Bethany Gibbs","claire.funnelthursday.club":"Claire Ellis","eva.funnelthursday.club":"Eva Foster","isaac.funnelthursday.club":"Isaac Turner","jamie.funnelthursday.club":"Jamie Rhodes","kieran.funnelthursday.club":"Kieran Bishop","oscar.funnelthursday.club":"Oscar Holmes","freya.webinarthursday.club":"Freya Fox","georgia.webinarthursday.club":"Georgia Cole","harriet.webinarthursday.club":"Harriet Hayes","imogen.webinarthursday.club":"Imogen Quinn","patrick.webinarthursday.club":"Patrick Hunt","reuben.webinarthursday.club":"Reuben Walsh","simon.webinarthursday.club":"Simon Stone","theo.webinarthursday.club":"Theo Porter","jasmine.leakyfunnel.club":"Jasmine Price","kate.leakyfunnel.club":"Kate Lane","leah.leakyfunnel.club":"Leah Hart","maya.leakyfunnel.club":"Maya Frost","toby.leakyfunnel.club":"Toby Nash","will.leakyfunnel.club":"Will Shaw","zach.leakyfunnel.club":"Zach Webb","arthur.leakyfunnel.club":"Arthur Wells","nina.revenueengine.me":"Nina Palmer","phoebe.revenueengine.me":"Phoebe Doyle","rebecca.revenueengine.me":"Rebecca Burke","sarah.revenueengine.me":"Sarah Dixon","hugo.revenueengine.me":"Hugo Barnes","felix.revenueengine.me":"Felix Lowe","rory.revenueengine.me":"Rory Moss","elliot.revenueengine.me":"Elliot Kemp","tara.fixmyfunnel.me":"Tara Carter","victoria.fixmyfunnel.me":"Victoria Bennett","willow.fixmyfunnel.me":"Willow Ward","anna.fixmyfunnel.me":"Anna Reed","jasper.fixmyfunnel.me":"Jasper Morgan","miles.fixmyfunnel.me":"Miles Brooks","rowan.fixmyfunnel.me":"Rowan Lawson","sebastian.fixmyfunnel.me":"Sebastian Fletcher","bella.webinars-ai.com":"Bella Chapman","caitlin.webinars-ai.com":"Caitlin Hughes","daisy.webinars-ai.com":"Daisy Parker","esme.webinars-ai.com":"Esme Gibbs","harvey.webinars-ai.com":"Harvey Ellis","stanley.webinars-ai.com":"Stanley Foster","frederick.webinars-ai.com":"Frederick Turner","louis.webinars-ai.com":"Louis Rhodes"}; // persona subdomain: name on the Google account (branded headshots made for these mailboxes)
  const TEAM_MAIL = /@(growthclub\.org|growthclubpro\.com|jointantra\.com|usetantra\.com)$/i;
  const WS_ADMIN = { 'growthclub.org': 'adi@growthclub.org' }; // Google Workspace super admins we have on record
  const GPAL = ['#1a73e8', '#d93025', '#188038', '#e37400', '#9334e6', '#007b83', '#c5221f', '#3949ab', '#e8710a', '#12b5cb'];
  const cap = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const GHOST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.3-8 5.2V21h16v-1.3c0-2.9-3.6-5.2-8-5.2z"/></svg>';
  function acct(s, net) {
    const raw = String(s.name || '').trim(), em = /@/.test(raw) ? raw.toLowerCase() : null;
    const a = { name: person(raw), addr: '', note: s.addr && s.addr !== raw ? s.addr : '', state: s.state, net: s.net || net, photo: null, letter: null, ghost: false, tile: null, src: '' };
    if (em) {
      const [loc, dom] = em.split('@'); const first = loc.split(/[._-]/)[0];
      a.addr = em;
      if (PERSONAS[dom]) { a.name = PERSONAS[dom]; a.photo = `/personas/${dom}.webp`; a.src = 'Branded headshot made for this Google account'; }
      else if (TEAM_MAIL.test(em) && TEAM[first]) { a.name = person(cap(first)); a.photo = `/team/${TEAM[first]}.webp`; a.src = 'Team photo'; }
      else { a.name = loc.split(/[._-]/).filter(Boolean).map(cap).join(' '); a.letter = cap(loc[0]); a.src = 'No profile photo on this Google account: Gmail and Calendar show the first letter'; }
    } else if (/^\+?\d[\d\s()-]{5,}$/.test(raw)) { a.ghost = true; a.src = 'Phone number: people see the number and the default picture'; }
    else if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(raw)) { a.tile = 'domain'; a.src = 'Sending domain'; }
    else {
      const f = TEAM[a.name.toLowerCase().split(' ')[0]];
      if (f) { a.photo = `/team/${f}.webp`; a.src = 'Team photo'; }
      else if (/tantra/i.test(raw)) { a.photo = '/team/tantra-mark.webp'; a.src = 'Tantra logo'; }
      else if (/^(linkedin|whatsapp)$/.test(a.net)) { a.ghost = true; a.src = 'No profile photo: the platform shows its default picture'; }
      else { a.letter = cap(raw[0] || '?'); a.src = 'No profile photo'; }
    }
    a.color = GPAL[(a.name.charCodeAt(0) || 0) % GPAL.length];
    return a;
  }
  const face = a => `<span class="aav${a.ghost ? ' gh' : ''}${a.tile ? ' tile' : ''}" title="${esc(a.src)}" style="${a.letter ? 'background:' + a.color : ''}">${a.photo ? `<img src="${a.photo}" alt="" loading="lazy">` : a.tile ? logo(a.tile, 'xs') : a.ghost ? GHOST : `<b>${esc(a.letter)}</b>`}${a.net ? logo(a.net, 'bd') : ''}</span>`;
  const MAIN = 'https://usetantra.com', CRMU = 'https://crm.usetantra.com';
  const ACCT_URL = { calendar: [MAIN + '/accounts', 'Outreach accounts in the Tantra main app'], linkedin: [MAIN + '/connectors/channels/linkedin', 'LinkedIn accounts in the Tantra main app'],
    whatsapp: [MAIN + '/connectors/channels/whatsapp', 'WhatsApp accounts in the Tantra main app'], gmail: [CRMU + '/settings?tab=Mailboxes', 'Mailboxes in the Tantra CRM'],
    sms: [CRMU + '/numbers', 'Phone numbers in the Tantra CRM'], phone: [CRMU + '/numbers', 'Phone numbers in the Tantra CRM'], news: [CRMU + '/settings?tab=Mailboxes', 'Sending domains in the Tantra CRM'],
    social: [CRMU + '/content/channels', 'Connected channels in the Content engine'] };
  const acctUrl = (a, x) => {
    const raw = String(a.addr || a.name || '');
    if (a.net === 'whatsapp' && /business/i.test(raw)) return ACCT_URL.sms;
    if (a.net === 'gmail' && a.tile === 'domain') return [CRMU + '/settings?tab=Mailboxes', 'Sending domains in the Tantra CRM'];
    if (ACCT_URL[a.net]) return ACCT_URL[a.net];
    if (/^(x|threads|instagram|facebook|youtube|bluesky|tiktok)$/.test(a.net) || (a.net === 'linkedin' && x && x.col === 'social')) return ACCT_URL.social;
    if (/@/.test(raw)) return ACCT_URL.calendar;
    return null;
  };
  const domUrl = x => x.col === 'cal' || x.id === 'pr_lists' || /cal/.test(x.id) ? [MAIN + '/connectors/service-accounts', 'Google service accounts for this domain in the Tantra main app'] : [CRMU + '/settings?tab=Mailboxes', 'Sending domains in the Tantra CRM'];
  const wrapA = (u, inner, cls) => u ? `<a class="acx ${cls || ''}" href="${esc(u[0])}" target="_blank" rel="noopener" title="${esc('Open ' + u[1])}">${inner}</a>` : inner;
  // Branding of every sending account in the node: branded or not, from the account check in worker/src/branding.js (5 Dec 2026).
  const NETN = { linkedin: 'LinkedIn', x: 'X', threads: 'Threads', instagram: 'Instagram', facebook: 'Facebook', news: 'Newsletter' };
  function brandHtml(x, big) {
    const B = (M && M.model || {}).branding; const keys = B && (B.nodes || {})[x.id]; if (!keys) return '';
    const secs = keys.map(k => {
      const [g, net] = k.split(':'), G = (B.groups || {})[g]; if (!G) return '';
      const link = G.url ? ` <a class="acx br-l" href="${esc(G.url[0])}" target="_blank" rel="noopener" title="${esc('Open ' + G.url[1])}">Open</a>` : '';
      if (G.lines) {
        const q = G.total ? G.branded / G.total : 0;
        return `<div class="brs"><div class="br-h"><b>${esc(G.title)}</b><span class="br-n ${q >= 1 ? 'ok' : q > 0 ? 'mid' : 'lo'}">${full(G.branded)} of ${full(G.total)} branded</span>${link}</div><small class="br-w">${esc(G.what)}</small>
          ${big ? kv(G.lines.map(l => [l[0], `${full(l[1])} of ${full(l[2])}`])) : ''}${G.setup ? `<p class="br-s">${esc(G.setup)}</p>` : ''}</div>`;
      }
      const R = (G.rows || []).filter(r => !net || r.net === net); if (!R.length) return '';
      const nb = R.filter(r => r.verdict === 'branded').length, used = R.filter(r => r.used).length;
      const sum = g === 'content' && !net ? `${full(R.length)} connected · ${full(used)} used for the webinar · ${full(nb)} branded` : `${full(nb)} of ${full(R.length)} branded`;
      const rw = r => `<li class="br-r ${r.verdict}"><i></i><span><b>${esc(r.name)}</b>${!net && r.net && g === 'content' ? `<em>${esc(NETN[r.net] || r.net)}</em>` : ''}${r.used ? '<em>Used for the webinar</em>' : ''}${big && r.note ? `<small>${esc(r.note)}</small>` : ''}</span>
        ${big ? `<span class="br-c">${r.checks.map(c => `<s class="${c[1] ? 'ok' : 'no'}">${c[1] ? '✓' : '✕'} ${esc(c[0])}</s>`).join('')}</span>` : `<s class="br-v">${r.verdict === 'branded' ? 'Branded' : r.verdict === 'partly' ? 'Partly branded' : 'Not branded'}</s>`}</li>`;
      return `<div class="brs"><div class="br-h"><b>${esc(G.title)}</b><span class="br-n ${nb === R.length ? 'ok' : nb ? 'mid' : 'lo'}">${sum}</span>${link}</div><small class="br-w">${esc(G.what)}</small><ul class="br-l2">${R.map(rw).join('')}</ul></div>`;
    }).join('');
    return secs ? `<div class="sec brd"><div class="mx-sub">Branding${big ? ` · checked ${esc(dshort(B.checked))}` : ''}</div>${secs}</div>` : '';
  }
  const DOMI = {};
  function domOf(addr) {
    const D = ((M && M.model || {}).senders || {}).domains || [];
    if (DOMI._n !== D.length) { for (const k of Object.keys(DOMI)) delete DOMI[k]; for (const d of D) DOMI[d.domain] = d; DOMI._n = D.length; }
    const m = /@([a-z0-9.-]+)$/i.exec(String(addr || '').trim()); if (!m) return null;
    const h = m[1].toLowerCase(); return DOMI[h] || DOMI[h.split('.').slice(-2).join('.')] || null;
  }
  const blAt = () => { const b = ((M && M.model || {}).senders || {}).blocklists; return b && b.at ? dshort(b.at) : null; };
  const authChips = d => d ? `<span class="dchk"><s class="${d.spf ? 'ok' : 'no'}">SPF</s><s class="${d.dkim ? 'ok' : 'no'}">DKIM</s><s class="${d.dmarc === 'quarantine' || d.dmarc === 'reject' ? 'ok' : d.dmarc ? 'mid' : 'no'}">DMARC${d.dmarc ? ' ' + esc(d.dmarc) : ''}</s><s class="${d.listed ? 'no' : d.bl ? 'ok' : 'mid'}">${d.listed ? 'Blocklisted' : d.bl ? 'Not listed' : 'Lists not read'}</s></span>` : '';
  const authTip = d => d ? [`Domain ${d.domain}`, `SPF ${d.spf ? 'pass' : 'missing'} · DKIM ${d.dkim ? 'pass' : 'missing'} · DMARC ${d.dmarc || 'missing'}`,
    d.listed ? 'Blocklisted: ' + d.listed : d.bl ? `Not on Spamhaus DBL or URIBL (checked ${dshort(d.bl.at)})` : 'Blocklists not read yet'].join('\n') : '';
  function accountsHtml(x, big) {
    const list = x.senders;
    if (!list || !list.length) return list && list.none ? `<div class="sec"><div class="sec-h"><span>${esc(x.sendersLabel || 'Accounts')}</span><em class="no">None</em></div><p class="nt no">${esc(list.none)}</p></div>` : '';
    const A = list.map(s => { const a = acct(s, s.net); a.url = acctUrl(a, x); a.dm = domOf(a.addr); a.bl = !!(a.dm && a.dm.listed); a.au = !!(a.dm && !(a.dm.spf && a.dm.dkim && a.dm.dmarc)); return a; })
      .sort((p, q) => (q.state === 'done') - (p.state === 'done') || !!q.photo - !!p.photo);
    const hasDm = A.some(a => a.dm), use = A.filter(a => a.state === 'done' && !a.bl), blk = A.filter(a => a.bl), off = A.filter(a => a.state !== 'done' && !a.bl);
    const cls = a => a.bl ? 'no bl' : a.state !== 'done' ? 'no' : a.au ? 'ok au' : 'ok';
    const tip = a => esc([a.name, a.addr, a.note, a.bl ? 'Blocklisted domain: left out' : a.state === 'done' ? 'Ready' : 'Not ready', authTip(a.dm)].filter(Boolean).join('\n'));
    const row = a => `<li class="ac ${cls(a)}" title="${tip(a)}">${wrapA(a.url, `${face(a)}<span class="ac-t"><b>${esc(a.name)}</b>${a.addr || a.note ? `<small>${esc(a.addr || a.note)}</small>` : ''}${authChips(a.dm)}</span><i class="ac-d" aria-label="${a.bl ? 'Blocklisted' : a.state === 'done' ? 'Ready' : 'Not ready'}"></i>`, 'acr')}</li>`;
    const dot = a => `<li class="acg ${cls(a)}" title="${tip(a)}" aria-label="${tip(a)}">${wrapA(a.url, face(a) + (a.bl ? '<i class="acg-x">✕</i>' : ''))}</li>`;
    const grid = (L, cap) => !L.length ? '' : `${cap ? `<div class="acg-h ${cap[1]}">${esc(cap[0])}</div>` : ''}${big ? `<ul class="acl acl-s">${L.map(row).join('')}</ul>` : L.length > 24 ? `<ul class="acgrid">${L.map(dot).join('')}</ul>` : `<ul class="acl">${L.map(row).join('')}</ul>`}`;
    // Photo legend (designer review, 5 Dec 2026): a photo is a branded account, a coloured letter has no Google profile photo yet.
    const nPh = A.filter(a => a.photo).length, nLt = A.filter(a => a.letter).length;
    const leg = A.length > 6 ? `<div class="acleg"><span><i class="lg-ph"></i>Photo: branded ${full(nPh)}</span><span><i class="lg-lt">A</i>Letter: no profile photo ${full(nLt)}</span>${nLt ? `<span class="lg-fix">Fix: add the Google profile photo to ${full(nLt)} account${nLt > 1 ? 's' : ''}</span>` : ''}</div>` : '';
    if (!hasDm) {
      const on = A.filter(a => a.state === 'done').length;
      return `<div class="sec"><div class="sec-h"><span>${esc(x.sendersLabel || 'Connected accounts')}</span><em class="${on === A.length ? 'ok' : 'no'}">${on} of ${A.length} ready</em></div>
        ${leg}${grid(A)}${A.length > 24 && !big ? '<small class="mu acg-n">Every account: green ring ready, red not ready. Point at one for its name and address.</small>' : ''}</div>`;
    }
    const at = blAt();
    return `<div class="sec"><div class="sec-h"><span>${esc(x.sendersLabel || 'Connected accounts')}</span><em class="${use.length === A.length ? 'ok' : 'no'}">${use.length} of ${A.length} usable</em></div>
      ${leg}${grid(use, blk.length || off.length ? [`Usable: ${use.length}`, 'ok'] : null)}${grid(blk, [`Blocklisted domain, left out: ${blk.length}`, 'no'])}${grid(off, [`Not connected: ${off.length}`, 'no'])}
      <small class="mu acg-n">${big ? 'Each account shows its domain' : 'Point at an account for its domain'}: SPF, DKIM, DMARC and Spamhaus DBL plus URIBL${at ? ', blocklists read ' + esc(at) : ''}. Green ring usable, amber ring an auth gap, red ring with a cross blocklisted.</small></div>`;
  }
  function domainsHtml(x) {
    const D = x.domains; if (!D) return '';
    if (!D.length) return `<div class="sec"><div class="sec-h"><span>Sending domains</span><em class="no">None</em></div><p class="nt no">No sending domain is set up for this channel.</p></div>`;
    const g = {}; for (const d of D) { const o = d.domain.split('.').slice(-2).join('.'); (g[o] = g[o] || []).push(d); }
    const G = Object.entries(g).sort((a, b) => b[1].length - a[1].length);
    const row = ([o, ds]) => { const bad = ds.filter(d => d.state !== 'done'), listed = ds.some(d => d.listed), mb = ds.reduce((s, d) => s + (d.mailboxes || 0), 0), sub = ds.filter(d => d.domain !== o).length;
      return `<li class="${listed || !ds.some(d => d.exists !== false) ? 'no' : bad.length ? 'st' : 'ok'}" title="${esc(ds.map(d => d.domain + ': ' + (d.problems.join('; ') || 'SPF, DKIM and DMARC pass')).join('\n'))}"><a class="acx dmx" href="${esc(domUrl(x)[0])}" target="_blank" rel="noopener" title="${esc('Open ' + domUrl(x)[1])}"><b>${esc(o)}</b><small>${sub ? sub + ' subdomains · ' : ''}${mb} mailbox${mb === 1 ? '' : 'es'} · ${listed ? 'blocklisted on ' + esc([...new Set(ds.flatMap(d => (d.bl && d.bl.hits || []).map(h => h.list)))].join(' and ') || 'a blocklist') + ', never send' : ds.some(d => d.exists === false) ? 'not registered yet' : bad.length ? bad.length + ' with issues' : 'SPF, DKIM, DMARC pass'}</small></a></li>`; };
    const ws = G.filter(([, ds]) => ds.some(d => d.dkim_selector === 'google'));
    const known = ws.filter(([o]) => WS_ADMIN[o]), unknown = ws.filter(([o]) => !WS_ADMIN[o]);
    const wsh = ws.length ? `<div class="wsb">${logo('google', 'xs')}<span><b>Google Workspace on ${ws.length} root domain${ws.length > 1 ? 's' : ''}</b><small>Read from DNS: Google mail servers and the google DKIM key</small></span></div>
      <ul class="wsl">${known.map(([o]) => `<li><span>${esc(o)}</span><b>Admin ${esc(WS_ADMIN[o])}</b></li>`).join('')}${unknown.length ? `<li class="no"><span>${unknown.length === ws.length ? 'Every Workspace' : unknown.length + ' Workspaces'}</span><b>Admin email not recorded</b></li>` : ''}</ul>` : '';
    return `<div class="sec"><div class="sec-h"><span>Sending domains</span><em class="${D.some(d => d.state !== 'done') ? 'no' : 'ok'}">${D.length} domain${D.length > 1 ? 's' : ''}</em></div>
      <ul class="dml">${G.map(row).join('')}</ul>${wsh}</div>`;
  }

  // Templates inside the box: an iPhone, one message at a time, in sequence order.
  const TPLI = {}; const KINDN = { email: 'Email', sms: 'Text message', whatsapp: 'WhatsApp message', calendar: 'Calendar invite', call: 'AI call script', linkedin: 'LinkedIn message', post: 'Post' };
  function tplRows(x) {
    const { CH } = ctx();
    const sender = k => { const i = ((CH[k] || {}).identities || []).find(z => z.state === 'done') || ((CH[k] || {}).identities || [])[0]; return i ? person(i.name) : null; };
    const S = { email: sender('reminder'), sms: 'Tantra', whatsapp: 'Tantra', calendar: 'Tantra team', call: 'Tantra AI', linkedin: x.senders && x.senders[0] ? person(x.senders[0].name) : null };
    const SX = {}; for (const s of Array.isArray(M.model.sequences) ? M.model.sequences : []) for (const st of s.steps || []) SX[`${s.name} · step ${st.n}`] = st;
    const out = [];
    for (const v of (x.versions || []).filter(Boolean)) for (const r of v.rows) if (r.pv) {
      const m = String(r.name || '').match(/^(.*? · step \d+)(?::|$)/), st = m && SX[m[1]];
      const pv = st && /^(whatsapp|sms|call)$/.test(r.pv.kind) ? { ...r.pv, text: r.pv.text || st.text || '', image: st.image || null, sms: st.sms || null, template: st.template || null } : r.pv;
      out.push({ pv, sender: S[pv.kind], name: r.name, sub: r.sub, best: r.best, seq: r.seq || '', n: r.n || 0, kp: v.cols.map((c, i) => [c[0], vfmt(r.vals[i], c[1])]) });
    }
    if (out.some(r => r.n)) out.sort((a, b) => a.seq.localeCompare(b.seq) || a.n - b.n);
    return out;
  }
  // Sequences and variations (Adi, 11 Dec 2026): a sequence is a fixed run of steps, shown end to end, one iPhone per step, in order.
  // A variation is another version of one step: the arrows beside that step's iPhone go through its variations, and the KPIs under
  // it are that variation's own. Lists that are not sequences (invite titles and texts, posts) are one step with their versions.
  const whenText = w => { if (!w) return ''; let t = String(w).replace(/_/g, ' ').replace(/^1 (\w+?)s\b/, '1 $1'); if (/^0 /.test(t) && !/ (before|after) /.test(t)) return 'At once'; if (/^0 \w+ before event/.test(t)) return 'When the event starts';
    if (!/ (before|after) /.test(t)) t += ' after the step before'; return t.replace(/stage entered$/, 'they enter the stage').replace(/field:/, ''); };
  const KPI_STEP = k => [['Sent', full(k.sent)], ['Failed', full(k.failed)], ['Skipped', full(k.skipped)], ['Link clicks', full(k.clicks)], ['Click rate', pct(rate(k.clicks, k.sent))]];
  function tplGroups(x) {
    const { CH } = ctx();
    const sender = k => { const i = ((CH[k] || {}).identities || []).find(z => z.state === 'done') || ((CH[k] || {}).identities || [])[0]; return i ? person(i.name) : null; };
    const S = { email: sender('reminder'), sms: 'Tantra', whatsapp: 'Tantra', calendar: 'Tantra team', call: 'Tantra AI', linkedin: x.senders && x.senders[0] ? person(x.senders[0].name) : null };
    const SQN = {}; for (const s of Array.isArray(M.model.sequences) ? M.model.sequences : []) SQN[s.name] = s;
    const G = [];
    for (const v of (x.versions || []).filter(Boolean)) {
      const rows = v.rows.filter(r => r.pv); if (!rows.length) continue;
      if (!rows.some(r => r.seq)) {
        G.push({ title: v.what, sub: `${rows.length} variation${rows.length === 1 ? '' : 's'}, best first`, steps: [{ key: 'v:' + v.what, title: v.what, ch: KINDN[rows[0].pv.kind] || '',
          vars: rows.map(r => ({ label: r.name, sub: r.sub, best: r.best, pv: r.pv, sender: S[r.pv.kind], kp: v.cols.map((c, i) => [c[0], vfmt(r.vals[i], c[1])]) })) }] });
        continue;
      }
      const by = {}; for (const r of rows) (by[r.seq] = by[r.seq] || []).push(r);
      for (const [name, rs] of Object.entries(by)) {
        const sq = SQN[name] || { steps: [] }, total = (sq.steps || []).length;
        const steps = rs.sort((a, b) => a.n - b.n).map(r => {
          const st = (sq.steps || []).find(z => z.n === r.n) || {};
          const V = st.vars && st.vars.length ? st.vars : [{ label: 'As sent', kind: r.pv.kind, subject: r.pv.subject, text: r.pv.text, image: st.image, template: st.template, k: { sent: st.sent, failed: st.failed, skipped: st.skipped, clicks: st.clicks } }];
          return { key: `${name}|${r.n}`, title: `Step ${r.n} of ${total || r.n}`, ch: CHN[st.channel] || KINDN[r.pv.kind] || '', when: whenText(st.wait), draft: st.draft,
            vars: V.map(va => ({ label: va.label, draft: va.draft, note: va.note, pv: { kind: va.kind || r.pv.kind, subject: va.subject, text: va.text || '', image: va.image || null, template: va.template || null, buttons: va.buttons || [] }, sender: S[va.kind || r.pv.kind], kp: va.k && !va.draft ? KPI_STEP(va.k) : null })) };
        });
        const on = steps.length, chn = steps[0] ? steps[0].ch : '';
        G.push({ title: name, sub: `${sq.status || ''}${sq.status ? ' · ' : ''}${on} ${chn} step${on === 1 ? '' : 's'}${total ? ` of ${total} in the sequence` : ''}`, steps });
      }
    }
    return G;
  }
  const tplStepOf = (x, key) => { for (const g of tplGroups(x)) for (const st of g.steps) if (st.key === key) return st; return null; };
  function tplStep(x, st) {
    const n = st.vars.length, i = Math.min(TPLI[x.id + '|' + st.key] || 0, n - 1), va = st.vars[i];
    const nav = d => n > 1 ? `<button type="button" class="tpn" data-for="${esc(x.id)}" data-k="${esc(st.key)}" data-d="${d}" aria-label="${d < 0 ? 'Previous' : 'Next'} variation" title="${d < 0 ? 'Previous' : 'Next'} variation">${d < 0 ? '‹' : '›'}</button>` : '<span></span>';
    const dots = n > 1 ? `<span class="dots">${st.vars.slice(0, 14).map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>` : '';
    return `<li class="tsp${st.draft ? ' dr' : ''}"><div class="tsp-h"><b>${esc(st.title)}</b><span>${esc(st.ch)}${st.when ? ' · ' + esc(st.when) : ''}${st.draft ? ' · draft step' : ''}</span></div>
      <div class="tpi-row">${nav(-1)}<div class="tpi-ph">${phone(va.pv, va.sender)}</div>${nav(1)}</div>
      <div class="tsv"><span class="tsv-l">${va.best ? '<span class="wb">Best</span>' : ''}${va.draft ? '<span class="wb dr">Draft</span>' : ''}<b>Variation ${i + 1} of ${n}</b><small title="${esc(va.label)}">${esc(va.label)}</small></span>${dots}</div>
      ${va.sub ? `<small class="tsv-s">${esc(va.sub)}</small>` : ''}${va.kp ? boxes(va.kp) : ''}${va.note ? `<p class="tsv-n">${esc(va.note)}</p>` : ''}</li>`;
  }
  function tplInline(x) {
    const G = tplGroups(x);
    if (!G.length) return x.tplNote ? `<div class="sec"><div class="sec-h"><span>Messages as people see them</span><em class="no">Setup left</em></div><p class="nt no">${esc(x.tplNote)}</p></div>` : '';
    const nS = G.reduce((s, g) => s + g.steps.length, 0), nV = G.reduce((s, g) => s + g.steps.reduce((t, st) => t + st.vars.length, 0), 0);
    return `<div class="sec tpi"><div class="sec-h"><span>Messages as people see them</span><em>${nS} step${nS === 1 ? '' : 's'} · ${nV} variation${nV === 1 ? '' : 's'}</em></div>
      ${G.map(g => `<div class="tsq"><div class="tsq-h"><b>${esc(g.title)}</b><small>${esc(g.sub)}</small></div><ol class="tst">${g.steps.map(st => tplStep(x, st)).join('')}</ol></div>`).join('')}
      ${nV > 1 ? `<button type="button" class="tpl" data-tpl="${esc(x.id)}">See every step and variation side by side</button>` : ''}${x.tplNote ? `<p class="nt no">${esc(x.tplNote)}</p>` : ''}</div>`;
  }

  // ---------------------------------------------------------------- targets: the revenue equation run backwards from the monthly goal
  let CTX = null;
  let MODE = 'kpi'; try { MODE = localStorage.getItem('cp-view') === 'tgt' ? 'tgt' : 'kpi'; } catch (e) {}
  const TMODE = {};
  const goalOf = () => { try { const v = +localStorage.getItem('cp-goal'); return v > 0 ? v : 100000; } catch (e) { return 100000; } };
  const usd = v => '$' + Math.round(v).toLocaleString('en-US');
  const pc2 = v => v == null ? '0%' : (v * 100 < 1 ? (v * 100).toFixed(2) : (v * 100).toFixed(1)) + '%';
  function plan(c) {
    const re = (c.m.kpi || {}).revenue_equation || {}, st = Object.fromEntries((re.steps || []).map(s => [s.short, s]));
    // a rate the panel measures itself (booking rate 7 of 91) beats the CRM's benchmark fallback
    const meas = { BR: (c.E.booked || {}).rate || null, SUR: (c.E.live || {}).rate || null };
    const proj = k => st[k] && st[k].projected && !meas[k];
    const used = (k, d) => { const s = st[k]; if (meas[k]) return meas[k]; const v = s ? (s.used != null ? s.used : s.live) : null; return v || d; };
    const src = k => proj(k) ? 'benchmark until our own number is in' : 'measured';
    const tg = (c.m.kpi || {}).target || {};
    const SUR = used('SUR', 0.18), BR = used('BR', 0.058), CR = used('CR', 0.197), ACV = offerAcv(), G = tg.monthly || goalOf(), WPM = tg.sessions_per_month || 4;
    const D = Math.max(1, Math.ceil(G / ACV * 0.995)), B = Math.ceil(D / CR), A = Math.ceil(B / BR), R = Math.ceil(A / SUR);
    return { G, WPM, SUR, BR, CR, ACV, D, B, A, R, src, crmGoal: !!tg.monthly, cur: re.currency || tg.currency || null };
  }
  function assignTargets(c, tiles) {
    const { L, TR, SQ } = c, T = c.T4, p = plan(c), { R, A, B, D, G, ACV, WPM, SUR, BR, CR } = p;
    const by = id => tiles.find(t => t.id === id);
    const set = (id, rows, note) => { const x = typeof id === 'string' ? by(id) : id; if (x) x.tgt = { rows, note }; };
    const lane = id => L[id] || {}; const reg = id => (lane(id).agg || {}).reg || 0;
    // Re-invites recycle the people who registered and missed (R − A); every other channel brings new people, split by its measured share.
    const NEW = ['cold_cal', 'missed_cal', 'li_out', 'li_profile', 'cold_email', 'paid_ads', 'newsletter', 'content'];
    const tagged = NEW.reduce((s, id) => s + reg(id), 0) || 1;
    const coldRate = lane('cold_cal').reach ? reg('cold_cal') / lane('cold_cal').reach : null;
    const saves = n => coldRate ? [Math.round(n / coldRate), `Cold invites saved for every ${n} registrations from here`, null, `${n} ÷ ${pc2(coldRate)} cold invite to registration (measured)`] : null;
    const wr0 = lane('warm_cal').reach ? reg('warm_cal') / lane('warm_cal').reach : null, pool = R - A;
    const recycled = wr0 ? Math.min(R, Math.round(pool * wr0)) : 0, Rn = R - recycled;
    const UNIT = { cold_cal: 'invite', missed_cal: 're-invite', li_out: 'prospect messaged' };
    let coldNeed = 0;
    { const x = by('ln_warm_cal'); if (x) set(x, [[pool, 'Re-invites to send a month', null, `Everyone who registered and missed: R ${full(R)} − A ${full(A)}`, lane('warm_cal').reach], [recycled, 'Registrations back a month', null, `${full(pool)} × ${pc2(wr0)} re-invite to registration (measured)`, reg('warm_cal')], [Math.ceil(pool / WPM), 'Re-invites per webinar', null, `${full(pool)} ÷ ${WPM}`]]); }
    for (const id of ['cold_cal', 'missed_cal', 'li_out', 'li_profile']) {
      const x = by('ln_' + id); if (!x) continue; const r0 = reg(id), share = r0 / tagged, need = Math.round(Rn * share), reach = lane(id).reach, rate = reach ? r0 / reach : null;
      if (!r0) { set(x, reach ? [[reach, `${cap(UNIT[id] || 'invite')}s sent`, null, 'No registrations from this channel yet, so the plan gives it no share', reach]] : []); continue; }
      const rows = [[need, 'Registrations a month', null, `New registrations ${full(Rn)} × ${pct(share)} share (measured)`, r0]];
      if (rate) { const n = Math.ceil(need / rate); if (id === 'cold_cal') coldNeed = n;
        rows.push([n, `${cap(UNIT[id])}s to send a month`, null, `${full(need)} ÷ ${pc2(rate)} registered per ${UNIT[id]} (measured)`, reach], [Math.ceil(n / WPM), `${cap(UNIT[id])}s per webinar`, null, `${full(n)} ÷ ${WPM} webinars a month`]);
        if (/cal$/.test(id)) rows.push([Math.ceil(n / 30 / 200), 'Sending accounts at 200 a day', null, `${full(n)} ÷ 30 days ÷ 200 invites a day`, (c.CH.calendar || {}).done]); }
      set(x, rows);
    }
    set('ln_untagged', [[R, 'Registrations a month (R), every source', null, 'Untagged sign-ups count toward R but no channel can be planned from them: put a tracked link on every channel', T.reg]]);
    set('tgt', [[coldNeed, 'New people to invite a month', null, 'The cold invites the plan needs; each person is invited once', T.invites]]);
    { const PL = c.P.lists || [], fresh = PL.filter(l => l.channel === 'calendar' && l.temp === 'cold' && !(l.used_by || []).length).reduce((s, l) => s + (l.count || 0), 0);
      set('pr_lists', [[coldNeed, 'Persona fit prospects needed a month', null, 'The cold invites the plan needs a month, against the prospects on the master list that fit a persona', ((c.P.master || {}).any_persona) || 0], [coldNeed, 'Prospects invited a month', null, 'Each person is invited once', T.invites]]); }
    // Stage 2
    const sh = k => (T.reg ? (T[k] || 0) / T.reg : 0);
    const rsvpN = Math.round(R * sh('rsvp')), pageN = Math.round(R * sh('page')), dirN = Math.round(R * sh('direct'));
    const yesPer = T.yes ? T.rsvp / T.yes : null, visitConv = T.page_visits ? T.page_signups / T.page_visits : null, visitsN = visitConv ? Math.ceil(pageN / visitConv) : null;
    set('rg_rsvp', [[rsvpN, 'Registered by RSVP a month', null, `R × ${pct(sh('rsvp'))} register by RSVP (measured)`, T.rsvp], yesPer ? [Math.ceil(rsvpN / yesPer), 'Yes or maybe answers needed', null, `${full(rsvpN)} ÷ ${pct(yesPer)} of yes answers registered (measured)`, T.yes] : null].filter(Boolean));
    set('rg_page', [[pageN, 'Registered on a page a month', null, `R × ${pct(sh('page'))} register on a page (measured)`, T.page], visitsN ? [visitsN, 'Landing page visits needed', null, `${full(pageN)} ÷ ${pct(visitConv)} visit to sign-up (measured)`, T.page_visits] : null].filter(Boolean));
    set('rg_wj', [[dirN, 'Straight into the room a month', null, `R × ${pct(sh('direct'))} (measured)`, T.direct]]);
    set('rg_crm', [[R, 'Registrations a month (R)', null, `A ${full(A)} ÷ SUR ${pct(SUR)}`, T.reg], [Math.ceil(R / WPM), 'Registrations per webinar', null, `${full(R)} ÷ ${WPM} webinars a month`]]);
    const H = (TR.hosts || []).filter(h => !/sellwithtantra/.test(h.host)), hv = H.reduce((s, h) => s + ((h.ev || {}).landing_page_viewed || 0), 0);
    for (const h of H) { const x = by('h_' + h.host); if (!x) continue; const v = (h.ev || {}).landing_page_viewed || 0, s = hv ? v / hv : 0;
      set(x, visitsN ? [[Math.ceil(visitsN * s), 'Landing visits a month', null, `${full(visitsN)} visits × ${pct(s)} that land on this host (measured)`, v], [Math.round(pageN * s), 'Page sign-ups a month', null, `${full(pageN)} × ${pct(s)}`, (c.RH[h.host] || {}).n || 0]] : []); }

    // Stage 3, 5, 6: channel boxes from the sequences
    const per = x => { const v = (x.versions || [])[0]; return v ? v.rows.reduce((s, r) => s + (r.vals[0] || 0), 0) : 0; };
    const steps = x => { const v = (x.versions || [])[0]; return v ? v.rows.length : 0; };
    for (const x of tiles.filter(t => /^sq3_/.test(t.id))) { const sent = per(x), k = T.reg ? sent / T.reg : 0;
      set(x, [[R, 'Registrants to nurture a month', null, 'Every registrant gets this channel', T.reg], k ? [Math.ceil(R * k), 'Messages to send a month', null, `${full(R)} × ${k.toFixed(2)} sent per registrant (measured)`, sent] : [R * Math.max(1, steps(x)), 'Messages to send a month', null, `${full(R)} × ${Math.max(1, steps(x))} steps`], [A, 'Show-ups the nurture must produce', null, `R × SUR ${pct(SUR)} (${p.src('SUR')})`, T.live]]); }
    set('nu_wjm', [[R, 'Room confirmation emails a month', null, 'One per registrant in the room', T.reg], [A, 'Show-ups needed', null, `R × SUR ${pct(SUR)}`, T.live]]);
    set('seq', [[A, 'Show-ups needed a month', null, `R ${full(R)} × SUR ${pct(SUR)}`, T.live], [B, 'Calls the follow-ups must book', null, `A × BR ${pct(BR)}`, T.booked]]);
    for (const x of tiles.filter(t => /^sq5_/.test(t.id))) set(x, [[B, 'People in sales follow-up a month', null, 'Everyone who books a call', T.booked], [B * Math.max(1, steps(x)), 'Messages to send a month', null, `${full(B)} × ${Math.max(1, steps(x))} steps`, per(x)], [D, 'Deals the follow-ups must close', null, `B × CR ${pct(CR)} (${p.src('CR')})`, T.bought]]);
    for (const x of tiles.filter(t => /^sq6_/.test(t.id))) set(x, [[R - D, 'New people into long-term nurture a month', null, `R ${full(R)} − ${D} customers`, Math.max(0, (T.reg || 0) - (T.bought || 0))], [(R - D) * Math.max(1, steps(x)), 'Messages over their 52 weeks', null, `${full(R - D)} × ${Math.max(1, steps(x))} steps`, per(x)]]);
    // Stage 4 and 5
    const repR = T.missed ? T.replay / T.missed : 0;
    set('cv_live', [[A, 'Attend live a month (A)', null, `R ${full(R)} × SUR ${pct(SUR)} (${p.src('SUR')})`, T.live], [Math.ceil(A / WPM), 'Attendees per webinar', null, `${full(A)} ÷ ${WPM}`]]);
    set('cv_replay', [[Math.round((R - A) * repR), 'Replay watchers a month', null, `${full(R - A)} who miss × ${pct(repR)} who watch the replay (measured)`, T.replay]]);
    set('cv_att', [[A, 'Attendance records to sync a month', null, 'Every attendee, so booking follow-ups fire', T.live]]);
    set('cv_book', [[B, 'Calls booked a month (B)', null, `A ${full(A)} × BR ${pct(BR)} (${p.src('BR')})`, T.booked], [Math.ceil(B / WPM), 'Calls per webinar', null, `${full(B)} ÷ ${WPM}`]]);
    set('cv_buy', [[D, 'Purchases a month', null, `B ${full(B)} × CR ${pct(CR)}`, T.bought]]);
    set('cv_test', [[WPM, 'End-to-end test runs a month', null, 'One before every webinar', (c.m.nodes || []).filter(n => n.id === 'cv_test' && n.state === 'done').length]]);
    set('pl_board', [[G, 'Revenue goal a month', 'money', `D ${D} deals × ACV ${usd(ACV)} = ${usd(D * ACV)}`, T.revenue], [D, 'Deals a month (D)', null, `B ${full(B)} × CR ${pct(CR)}`, T.bought], [ACV, 'Average contract value (ACV)', 'money', offerPick() === 'mix' ? 'Average of the three club offers: $5,999, $17,999 and $25,999' : `The ${offerName()} price`, T.bought ? (T.revenue || 0) / T.bought : 0], [B, 'Strategy calls a month', null, `A × BR ${pct(BR)}`, T.booked], [D, 'Payments a month', null, `${D} deals`, T.bought], [D * ACV, 'Collected a month', 'money', `${D} × ACV ${usd(ACV)}`, (c.PAY || {}).usd || 0], [B, 'Revenue plans to send a month', null, 'One after every strategy call', (leadsNow() || {}).plans || 0]]);
    // Stage 6
    const wr = lane('warm_cal').reach ? reg('warm_cal') / lane('warm_cal').reach : null;
    set('gr_reinvite', [[R - A, 'Missed people to re-invite a month', null, `R ${full(R)} − A ${full(A)}`, T.missed], wr ? [Math.round((R - A) * wr), 'Registrations back from re-invites', null, `${full(R - A)} × ${pct(wr)} re-invite to registration (measured)`, reg('warm_cal')] : null].filter(Boolean));
    set('gr_bee', [[R - D, 'Subscribers to add a month', null, `R ${full(R)} − ${D} customers`, 0]]);
    set('gr_post', [[D, 'New customers into post-sale growth a month', null, `${D} deals`, T.bought]]);
    return p;
  }
  const tv = (v, k) => v == null ? (k === 'money' ? '$0' : '0') : k === 'money' ? usd(v) : full(v);
  function targetHtml(x) {
    const t = x.tgt; if (!t || !t.rows.filter(r => r && r[0] > 0).length) return '';
    return `<div class="tgs">${t.rows.filter(r => r && r[0] > 0).map(r => `<div class="tg"><span class="tg-v"><b>${esc(tv(r[0], r[2]))}</b>${r[4] != null ? `<i>${ONE() ? 'This webinar' : `Last ${CTX ? CTX.N4 : 4} webinars`} ${esc(tv(r[4], r[2]))}</i>` : ''}</span><span class="tg-l">${esc(r[1])}</span>${r[3] ? `<small>${esc(r[3])}</small>` : ''}</div>`).join('')}</div>${t.note ? `<p class="nt">${esc(t.note)}</p>` : ''}`;
  }
  // Metrics vs target: the node's KPIs, then each target with the measured number against it (Adi, 5 Dec 2026: one view, first in every node).
  // Traffic nodes: what the people from this channel did further down the funnel (Adi, 5 Dec 2026).
  const COLD_L = ['cold_cal', 'li_out', 'cold_email', 'paid_ads'];
  function chanOf(x) {
    const L = ctx().L || {}, m = String(x.id).match(/^ln_(.+)$/);
    if (m) return L[m[1]] && L[m[1]].agg ? L[m[1]].agg : null;
    return null;
  }
  function chanHtml(x) {
    if (x.stage !== 1 || x.id === 'tgt' || x.id === 'pr_lists') return '';
    const a = chanOf(x) || {};
    const b = (l, v, kind) => `<div><b>${esc(fmt(v || 0, kind, 'USD'))}</b><span>${esc(l)}</span></div>`;
    return `<div class="mx-sub">From this channel</div>
      <div class="tk ch">${b('Registered', a && a.reg)}${b('Attended live', a && a.live)}${b('Show-up rate', a && rate(a.live || 0, a.due || 0), 'pct')}${b('Calls booked', a && a.booked)}${b('Deals won', a && a.bought)}${b('Revenue (won × offer)', a && (a.bought || 0) * offerAcv(), 'money')}${b('By calendar RSVP', a && a.rsvp)}${b('By landing page form', a && a.page)}${b('Straight into WebinarJam', a && a.direct)}${b('Watched the replay', a && a.replay)}${b('Missed it', a && a.missed)}${b('Surveys done', a && a.survey)}</div>`;
  }
  const shareOf = (n, tot) => tot ? Math.round(n / tot * 100) + '%' : '';
  function srcHtml(sr) {
    const tot = sr.rows.reduce((s2, r) => s2 + r[1], 0);
    return `<div class="mx-sub">${esc(sr.title)}</div>${sr.rows.length ? `<div class="kbs src">${sr.rows.map((r, i) => `<div class="kb${i === 0 ? ' top' : ''}"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${shareOf(r[1], tot)}</em><i class="kb-bar" style="--w:${tot ? Math.round(r[1] / tot * 100) : 0}%"></i></div>`).join('')}</div>` : `<p class="nt">Nothing from any source yet.</p>`}`;
  }
  const KPI_HEAD = { 1: 'Channel KPIs', 2: 'Page and registration KPIs', 3: 'Reminder KPIs', 4: 'Session KPIs', 5: 'Sales KPIs', 6: 'Nurture KPIs' };
  const sizeSpan = a => { const n = (a || []).flatMap(x => String(x).replace(/,/g, '').match(/\d+/g) || []).map(Number); return n.length ? `${full(Math.min(...n))} to ${full(Math.max(...n))}${(a || []).some(x => /\+\s*$/.test(String(x))) ? '+' : ''} staff` : 'Any size'; };
  // Who we target: each persona with its audience size and what defines it (Adi, 5 Dec 2026).
  function personasHtml(P) {
    const aud = a => !a ? ['Not counted yet', 'Apollo count of matching companies'] : a.companies != null ? [full(a.companies), `companies (Apollo), counted ${dshort(a.at)}`] : [a.state === 'waiting' ? 'Counting' : 'Not available', a.state === 'waiting' ? 'when the Apollo credits renew' : 'Apollo could not count it'];
    return `<div class="mx-sub">Each persona</div><div class="pers">${P.map(i => { const [av, an] = aud(i.audience); return `<div class="per"><div class="per-h"><b>${esc(i.name)}</b></div><div class="kbs">
      <div class="kb top"><span>Potential audience</span><b>${esc(av)}</b><em>${esc(an)}</em></div>
      <div class="kb"><span>Countries</span><b>${full(i.geos.length)}</b><em>${esc(i.geos.slice(0, 4).join(', '))}${i.geos.length > 4 ? ' and more' : ''}</em></div>
      <div class="kb"><span>Company size</span><b>${esc(sizeSpan(i.sizes))}</b></div>
      <div class="kb"><span>Job titles</span><b>${full(i.titles.length)}</b><em>${esc(i.titles.slice(0, 3).join(', '))}</em></div>
      <div class="kb"><span>Seniority levels</span><b>${full(i.seniority.length)}</b><em>${esc(i.seniority.slice(0, 4).map(v => String(v).replace(/_/g, ' ')).join(', '))}</em></div>
      <div class="kb"><span>Industries</span><b>${full(i.industries.length)}</b></div>
      <div class="kb"><span>Fit score to qualify</span><b>${i.min_score == null ? 'Not set' : esc(i.min_score) + '+'}</b><em>out of 100</em></div></div></div>`; }).join('')}</div>`;
  }
  // The master list split by persona: matched prospects, how many have a confirmed country and how many said yes before.
  function masterHtml(ML, big) {
    const max = Math.max(1, ...ML.personas.map(p => p.match));
    const rows = [...ML.personas].sort((a, b) => b.match - a.match).map(p => `<div class="pm"><div class="pm-h"><b>${esc(p.name)}</b><span>${full(p.match)}</span></div><i class="pm-b" style="--w:${Math.round(p.match / max * 100)}%"></i>
      <small>${full(p.country_known)} in a persona country by domain · ${full(p.country_open)} on .com and other global domains · ${full(p.said_yes_before)} said yes before</small>${big ? `<small>${full(p.by_list)} matched on the list's industry · ${full(p.by_name)} on the company name</small>` : ''}</div>`).join('');
    return `<div class="mx-sub">Prospects that fit each persona</div><div class="pms">${rows}</div>
      <p class="nt">Matched ${esc(dshort(ML.matched_at))} on industry, company name and country (email domain). The list holds no job titles or company sizes, so titles and size are applied when rows are enriched before a send.</p>`;
  }
  function detailMaster(x) {
    const ML = x.master;
    drawer(head(x) + `<h4>The master list</h4>${kv([['File', ML.file], ['Built', dshort(ML.built)], ['Prospects', full(ML.rows)], ['Personal, role and junk addresses left out', full(ML.excluded_type)], ['Declined an earlier invite, left out', full(ML.excluded_declined)], ['Usable', full(ML.usable)], ['With an industry on the list or in the company name', full(ML.with_industry)], ['With a country from the email domain', full(ML.with_country)], ['Fit at least one persona', full(ML.any_persona)]])}
      <p class="sm"><a href="${esc(ML.drive)}" target="_blank" rel="noopener">Open the master list in Drive</a></p>${masterHtml(ML, true)}`);
  }
  // Prospect lists: every list on its own row with its size, link and what it produced.
  function listsHtml(PL) {
    const rows = [...PL].sort((a, b) => ((b.res || {}).reg || 0) - ((a.res || {}).reg || 0) || (b.count || 0) - (a.count || 0));
    const c = v => full(v || 0);
    return `<div class="mx-sub">Each prospect list, best first</div><div class="lcs">${rows.map(l => { const r = l.res || {}; const used = r.campaigns > 0, part = used && r.matched < r.campaigns;
      const v = (n, lab) => `<div><b>${lab === 'Prospects' || (used && (!/Registered|Attended|Calls/.test(lab) || r.matched)) ? c(n) : '0'}</b><span>${lab}${part && /Registered|Attended|Calls/.test(lab) ? ' (some waves not matched)' : ''}</span></div>`;
      return `<div class="lc${used ? '' : ' fresh'}"><a class="lc-n" href="https://usetantra.com/contacts/lists" target="_blank" rel="noopener" title="Open the prospect lists in the main app">${esc(l.name)}</a><small>${esc(l.label || '')}${l.channel === 'linkedin' ? ' · LinkedIn' : ''} · ${used ? `${c(r.campaigns)} campaign${r.campaigns === 1 ? '' : 's'}` : (l.used_by || []).length ? 'not used for this webinar' : 'not used by a calendar campaign'}</small>
        <div class="lc-k">${v(l.count, 'Prospects')}${v(r.invites, 'Invites sent')}${v(r.yes, 'Yes or maybe')}${v(r.reg, 'Registered')}${v(r.live, 'Attended live')}${v(r.booked, 'Calls booked')}</div></div>`; }).join('')}</div>
      <p class="nt">Results per list: each campaign's wave results shared by the invites it sent. LinkedIn lists feed LinkedIn campaigns, which report by sender.</p>`;
  }
  // The post's images, videos or PDF under its text, as LinkedIn shows them.
  function postMedia(M) {
    if (!M || !M.length) return '';
    const one = m => m.type === 'video' ? `<video src="${esc(m.url)}" controls muted playsinline preload="metadata"></video>` : m.type === 'image' ? `<img src="${esc(m.url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<a class="ip-doc" href="${esc(m.url)}" target="_blank" rel="noopener">PDF carousel: open it</a>`;
    return `<div class="ip-media n${Math.min(M.length, 4)}">${M.map(one).join('')}</div>`;
  }
  function numsHtml(x) {
    if (x.nc) return '';
    const out = [];
    if (x.att) { const A = x.att; out.push(`<div class="mx-sub">Live room, every session (WebinarJam)</div><div class="kbs">${[['Registered in WebinarJam', full(A.registered)], ['Attended live', full(A.attended)], ['Show-up rate', pct(rate(A.attended, A.registered))], ['Watched the replay', full(A.replay)], ['Missed it', full(A.missed)], ['Average watch time', A.avg_min == null ? '0 min' : A.avg_min + ' min'], ['Median watch time', A.median_min == null ? '0 min' : A.median_min + ' min'], ['Attendees with a watch time', full(A.with_minutes)], ...(A.bands || []).map(b => ['Watched ' + b[0].toLowerCase(), full(b[1])])].map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div>`); }
    if (x.sess && x.sess.length) { const dd = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      out.push(`<div class="mx-sub">Per session</div><div class="kt-w"><table class="kt"><thead><tr><th>Session</th><th>Reg.</th><th>Live</th><th>Show-up</th><th title="Left early">Left</th><th>Replay</th><th>Missed</th><th title="Calls booked">Calls</th></tr></thead><tbody>${x.sess.map(r => r.held === false ? `<tr class="nx"><td>${esc(dd(r.date))}${r.next ? ' <em>next</em>' : ''}</td><td>${full(r.registered)}</td><td colspan="6" class="up">${r.live ? 'Live now' : 'Not held yet'}</td></tr>` : `<tr><td>${esc(dd(r.date))}</td><td>${full(r.registered)}</td><td>${full(r.attended)}${unsynced(r)}</td><td class="${r.show_up_verdict || ''}">${r.show_up == null ? '0%' : pct(r.show_up)}</td><td>${full(r.left_early)}</td><td>${full(r.replay)}</td><td>${full(r.missed)}</td><td>${full(r.calls_booked)}</td></tr>`).join('')}</tbody></table></div>`); }
    if (x.routes) { const tot = x.routes.reduce((s2, r) => s2 + r[1], 0); out.push(`<div class="mx-sub">How people registered</div><div class="kbs src">${x.routes.map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${shareOf(r[1], tot)}</em><i class="kb-bar" style="--w:${tot ? Math.round(r[1] / tot * 100) : 0}%"></i></div>`).join('')}</div>`); }
    for (const sr of x.srcs || []) out.push(srcHtml(sr));
    if (x.dest) out.push(`<div class="mx-sub">Where the link clicks went</div>${x.dest.length ? `<div class="kbs">${x.dest.map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${full(r[2])} people</em></div>`).join('')}</div>` : `<p class="nt">No tracked link in these messages yet.</p>`}`);
    if (x.steps && x.steps.length) out.push(`<div class="mx-sub">Link clicks by message</div><div class="kbs">${x.steps.map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${pct(rate(r[1], r[2]))} of ${full(r[2])} sent</em></div>`).join('')}</div>`);
    const L2 = linkItems(x).filter(l => l.counted);
    if (L2.length) { const cl = L2.reduce((s2, l) => s2 + (l.clicks || 0), 0), pp = L2.reduce((s2, l) => s2 + (l.people || 0), 0), hit = L2.filter(l => l.clicks).sort((p, q) => q.clicks - p.clicks), zero = L2.length - hit.length;
      out.push(`<div class="mx-sub">Tracked link clicks</div><div class="kbs">${[`<div class="kb main"><span>Clicks</span><b>${full(cl)}</b></div>`, `<div class="kb main"><span>People who clicked</span><b>${full(pp)}</b></div>`,
        ...hit.map(l => `<div class="kb"><span>${esc([l.el, l.channel, l.step].filter(Boolean).join(' · ') || l.note || shortUrl(l.short || l.url))}</span><b>${full(l.clicks)}</b>${l.people != null ? `<em>${full(l.people)} people</em>` : ''}</div>`),
        zero ? `<div class="kb nc"><span>Links with no click yet</span><b>${zero}</b></div>` : ''].join('')}</div>`); }
    if (x.personas) out.push(personasHtml(x.personas));
    if (x.master) out.push(masterHtml(x.master));
    const H2 = (x.hover || []).filter(r => r && r[1] != null && r[1] !== '' && !/^Tracked: /.test(r[0]) && !(x.att && / registered · /.test(r[1])));
    // Every number gets its own KPI box: the label says what it is, the value is the number, any context sits under it.
    // Rows named "Step: KPI" are grouped under their step, so each step reads as its own set of KPIs.
    const groups = new Map();
    for (const r of H2) { const m = /^([^:]{2,40}): (.+)$/.exec(r[0]); const g = m ? m[1] : (KPI_HEAD[x.stage] || 'KPIs'), lab = m ? m[2][0].toUpperCase() + m[2].slice(1) : r[0];
      (groups.get(g) || groups.set(g, []).get(g)).push([lab, r[1], r[2]]); }
    for (const [g, rows] of groups) out.push(`<div class="mx-sub">${esc(g)}</div><div class="kbs">${rows.map(r => { const v = String(r[1]), i = v.indexOf(' · '), main = i > 0 ? v.slice(0, i) : v, sub = i > 0 ? v.slice(i + 3) : '';
      return `<div class="kb${main.length > 22 ? ' w' : ''}"><span>${esc(r[0])}</span><b>${esc(main)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}${r[2] ? chip(r[2]) : ''}</div>`; }).join('')}</div>`);
    return out.length ? `<div class="sec mx nums">${out.join('')}</div>` : '';
  }
  function trfHtml(x) {
    if (!x.traffic) return '';
    const cell = ([l, v]) => `<div class="kb"><span>${esc(l)}</span><b>${esc(typeof v === 'string' ? v : full(v || 0))}</b></div>`;
    return `<div class="mx-sub">Trackers on this page</div><div class="trf2">${x.traffic.map(r => `<div class="tr2${r.log ? ' log' : ''}"><div class="tr2-h">${logo(r.k, 'xs')}<span><em>${esc(r.name)}</em><small>${esc(r.range)}</small></span></div>
      ${r.warn ? `<div class="tr2-w">${esc(r.warn)}</div>` : ''}${r.note ? `<small class="tr2-n">${esc(r.note)}</small>` : ''}<div class="kbs">${r.cells.map(cell).join('')}</div></div>`).join('')}</div>`;
  }
  function cwHtml(x) {
    if (!x.cw || !x.cw.length) return '';
    const v = (n, kind) => esc(fmt(n, kind));
    const none = x.cw.some(r => r[3]);
    return `<div class="mx-sub">Cold and warm traffic, counted apart</div><div class="cwt"><div class="cw-h"><span></span><b class="c">Cold traffic</b><b class="w">Warm traffic</b>${none ? '<b>No source tag</b>' : ''}</div>${x.cw.map(r => `<div class="cw-r"><span>${esc(r[0])}</span><b>${v(r[1], r[4])}</b><b>${v(r[2], r[4])}</b>${none ? `<b class="mu">${v(r[3], r[4])}</b>` : ''}</div>`).join('')}</div>`;
  }
  function metricsHtml(x, big) {
    const trf = trfHtml(x);
    const one = ONE(), W = one ? ((ctx().plan || {}).WPM || 4) : 1, per = one ? 'Target per webinar' : `Last ${CTX ? CTX.N4 : 4} webinars against the monthly target`;
    const T = x.tgt && x.tgt.rows ? x.tgt.rows.filter(r => r && r[0] > 0 && !/per webinar/i.test(r[1])) : [];
    const boxes = (x.kpis || []).map(v => ({ v: v[0], l: v[1], kind: v[2], t: null }));
    const num = v => (typeof v === 'number' && !isNaN(v) ? v : null);
    for (const r of T) {
      const m = r[4] || 0, hit = boxes.find(o => !o.t && num(o.v) != null && o.kind !== 'pct' && Math.round(num(o.v)) === Math.round(m));
      if (hit) hit.t = r; else boxes.push({ v: m, l: r[1], kind: r[2], t: r });
    }
    const box = o => {
      if (!o.t) return `<div><b>${esc(fmt(o.v, o.kind, x.cur))}</b><span>${esc(o.l)}</span></div>`;
      const r = o.t, tgt = r[0] / W, q = tgt > 0 ? (r[4] || 0) / tgt : 0, cl = q >= 1 ? 'ok' : q >= 0.7 ? 'mid' : 'lo';
      const tip = [r[1], r[3], per].filter(Boolean).join('\n');
      return `<div class="kt ${cl}" title="${esc(tip)}"><b>${esc(o.kind === 'money' ? tv(o.v || 0, 'money') : fmt(o.v, o.kind, x.cur))}</b><span>${esc(o.l)}</span><small>of ${esc(tv(one ? Math.ceil(tgt) : tgt, r[2]))} · ${pct(q)}</small><i class="kt-b" style="--w:${Math.min(100, Math.round(q * 100))}%"></i>${big && r[3] ? `<em>${esc(r[3])}</em>` : ''}</div>`;
    };
    const k = boxes.map(box).join('');
    const why = !k ? `<p class="twy">${esc(x.why || '')}</p>` : '';
    return `<div class="sec mx">${k ? `<div class="tk">${k}</div>` : why}${cwHtml(x)}${chanHtml(x)}${trf}${big && x.tgt && x.tgt.note ? `<p class="nt">${esc(x.tgt.note)}</p>` : ''}</div>`;
  }
  function kpiSec(x) {
    const md = TMODE[x.id] || MODE;
    const k = (x.kpis || []).slice(0, 3).map(v => `<div><b>${esc(fmt(v[0], v[2], x.cur))}</b><span>${esc(v[1])}</span></div>`).join('');
    const trf = trfHtml(x);
    const kb = k ? `<div class="tk">${k}</div>${trf}` : `<p class="${x.state === 'done' ? 'twy' : 'ncx'}">${esc(x.why || 'No numbers read yet')}</p>${trf}`;
    return `<div class="sec kps"><div class="seg" role="tablist" aria-label="KPIs or targets"><button type="button" role="tab" class="sg${md === 'kpi' ? ' on' : ''}" data-mode="kpi" data-for="${esc(x.id)}" aria-selected="${md === 'kpi'}">KPIs</button><button type="button" role="tab" class="sg${md === 'tgt' ? ' on' : ''}" data-mode="tgt" data-for="${esc(x.id)}" aria-selected="${md === 'tgt'}">Targets</button></div>${md === 'tgt' ? targetHtml(x) : kb}</div>`;
  }

  // ---------------------------------------------------------------- tracked links: Links (copy and create) and Analytics
  const LTAB = {}, LFORM = {}, MADE = {};
  const BADHOST = /sellwithtantra\.com$/;
  const COLCH = { cal: ['other', 'calendar', 'invite'], li: ['linkedin', 'linkedin', 'dm'], email: ['email', 'email', 'email'], wa: ['whatsapp', 'whatsapp', 'message'], sms: ['sms', 'sms', 'text'], call: ['other', 'ai_call', 'call'], social: ['linkedin', 'linkedin', 'post'], ads: ['ads', 'meta', 'paid'], news: ['email', 'newsletter', 'email'] };
  function linkItems(x) {
    const out = [], seen = new Set();
    const push = o => { const k = o.short || o.url; if (!k || seen.has(k)) return; seen.add(k); out.push(o); };
    for (const l of MADE[x.id] || []) push(l);
    for (const e of x.tracked || []) { const ok = e.links.filter(l => !BADHOST.test(hostOf(l.short || ''))); for (const l of (ok.length ? ok : e.links)) push({ url: l.opens || e.address || l.short, short: l.short, el: e.label, channel: l.channel, step: l.step, clicks: l.clicks, people: l.people, last: l.last, created: l.created, priv: l.private, counted: true }); }
    for (const l of x.links || []) push({ url: l.url, short: l.short, note: l.note, clicks: l.clicks, counted: l.clicks != null });
    for (const i of x.inbound || []) push({ url: i.url, short: i.short, note: 'From ' + i.from, inbound: true });
    return out;
  }
  function linksSec(x) {
    if (x.nc) return '';
    const L = linkItems(x); const tab = LTAB[x.id] || 'links';
    if (!L.length && !x.col && !x.tracked) return '';
    const bad = L.some(l => BADHOST.test(hostOf(l.short || '')));
    const chip = l => linkChip(l.url, l.note || [l.el, l.channel, l.step].filter(Boolean).join(' · ') + (l.priv ? ' · one per person' : ''), l.short);
    const links = `${bad ? `<p class="nt">Some links here were made on webinar.sellwithtantra.com before 5 Dec. They still open the page; every new link is made on webinar.jointantra.com.</p>` : ''}
      ${L.length ? `<div class="lks">${L.slice(0, 2).map(chip).join('')}</div>${L.length > 2 ? `<details class="more"><summary>All ${L.length} links</summary><div class="lks">${L.slice(2).map(chip).join('')}</div></details>` : ''}` : `<p class="nt">No tracked link yet.</p>`}
      ${LFORM[x.id] ? formHtml(x) : `<button type="button" class="lk-new" data-for="${esc(x.id)}">+ Create a tracked link</button>`}`;
    const counted = L.filter(l => l.counted), clicks = counted.reduce((s, l) => s + (l.clicks || 0), 0), ppl = counted.reduce((s, l) => s + (l.people || 0), 0);
    const an = counted.length ? `<div class="lan-s"><span><b>${full(clicks)}</b> clicks</span>${counted.some(l => l.people != null) ? `<span><b>${full(ppl)}</b> people</span>` : ''}<span><b>${counted.length}</b> links</span></div>
      <table class="lan"><thead><tr><th>Link</th><th>Clicks</th><th>People</th><th>Last click</th></tr></thead><tbody>${[...counted].sort((a, b) => (b.clicks || 0) - (a.clicks || 0)).slice(0, 8).map(l => `<tr><td><span class="lan-u">${esc(shortUrl(l.short || l.url).replace(/^[^/]+/, ''))}</span><small>${esc([l.el, l.channel, l.step].filter(Boolean).join(' · ') || l.note || '')}</small></td><td>${full(l.clicks)}</td><td>${l.people == null ? '0' : full(l.people)}</td><td>${l.last ? esc(dshort(l.last)) : '0'}</td></tr>`).join('')}</tbody></table>${counted.length > 8 ? `<small class="mu">${counted.length - 8} more with fewer clicks</small>` : ''}`
      : `<p class="nt">${L.length ? 'Clicks are not counted for these links: they are plain UTM links. Create a short tracked link to count clicks and people.' : 'No tracked link yet, so no clicks to show.'}</p>`;
    return `<div class="sec lsec"><div class="sec-h"><span>Tracked links</span><span class="seg sm"><button type="button" class="ltab${tab === 'links' ? ' on' : ''}" data-tab="links" data-for="${esc(x.id)}">Links</button><button type="button" class="ltab${tab === 'an' ? ' on' : ''}" data-tab="an" data-for="${esc(x.id)}">Analytics</button></span></div>${tab === 'an' ? an : links}</div>`;
  }
  function formHtml(x) {
    const pages = ((ctx().C.links || {}).pages || []).filter(p => p.id && p.live);
    const d = COLCH[x.col] || ['other', 'tantra', 'link'];
    const slug = String(x.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
    const f = (n, l, v, ph) => `<label><span>${l}</span><input name="${n}" value="${esc(v || '')}" placeholder="${esc(ph || '')}" autocomplete="off"></label>`;
    return `<form class="lkf" data-for="${esc(x.id)}"><div class="lkf-h">New tracked link</div>
      <label><span>Opens</span><select name="page_id">${pages.map(p => `<option value="${esc(p.id)}">${esc(p.title)} (${esc(p.path)})</option>`).join('')}<option value="">Another https address</option></select></label>
      ${f('destination', 'Address (if another)', '', 'https://webinar.jointantra.com/')}
      <label><span>Channel</span><select name="channel">${['email', 'whatsapp', 'sms', 'linkedin', 'instagram', 'facebook', 'x', 'youtube', 'ads', 'partner', 'other'].map(c => `<option${c === d[0] ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
      <div class="lkf-g">${f('utm_source', 'utm_source', d[1])}${f('utm_medium', 'utm_medium', d[2])}${f('utm_campaign', 'utm_campaign', 'enterprise-webinar')}${f('utm_content', 'utm_content', slug)}${f('utm_term', 'utm_term', '', 'optional')}${f('code', 'Custom code', '', 'e.g. dec-invite')}</div>
      <p class="nt">New short links are made on the funnel's link domain, webinar.jointantra.com.</p>
      <div class="lkf-a"><button type="submit" class="cp-btn pri">Create link</button><button type="button" class="cp-btn lk-x" data-for="${esc(x.id)}">Cancel</button><span class="lkf-m" role="status"></span></div></form>`;
  }
  function retile(id) { const el = document.querySelector(`#grid .tl[data-t="${CSS.escape(id)}"]`); const x = TILES[id]; if (!el || !x) return; el.outerHTML = tileHtml(x); redraw(); }


  // ---------------------------------------------------------------- one sales pipeline: every lead end to end (5 Dec 2026)
  // The leads come from their own endpoint (built with the snapshot). Each card is one person across the webinar, sales and plans
  // boards, in the furthest stage reached, with every source and step: list, channel and wave, sender, landing page, how they
  // registered, each session, the call, the sales and plans stage, the payment. Team and test deals are kept out of every count.
  let LEADS = null, KF = 'all', KQ = '', KTEST = false; const KMORE = {}, KN = 25;
  const JK = { list: 'Prospect list', chan: 'Channel', sender: 'Sender', tag: 'Link tag', page: 'Landing page', route: 'Registered by', ses: 'Session', call: 'Strategy call', survey: 'Survey', sales: 'Sales board', plans: 'Plans board', pay: 'Payment' };
  const JPFX = { list: 'List: ', page: 'Page: ', tag: 'utm_content: ' };
  const KGRP = { all: 'All leads', cold: 'Cold', warm: 'Warm', none: 'No source tag' };
  const CALLCOL = new Set(['booked', 'held', 'proposal', 'won']);
  async function loadLeads() {
    try { LEADS = await api('/api/control/leads'); } catch (e) { LEADS = { error: e.message, cards: [], columns: [] }; }
    if (M) render();
  }
  function leadsNow(withTest) {
    if (!LEADS || !(LEADS.cards || []).length) return null;
    const one = ONE() ? M.webinar : null;
    const cards = LEADS.cards.filter(c => (withTest || !c.x) && (!one || (c.ses || []).includes(one)));
    const g = { cold: { n: 0, calls: 0, won: 0 }, warm: { n: 0, calls: 0, won: 0 }, none: { n: 0, calls: 0, won: 0 } };
    for (const c of cards) { if (c.x) continue; const o = g[c.g] || g.none; o.n++; if (CALLCOL.has(c.col)) o.calls++; if (c.col === 'won') o.won++; }
    const t = k => g.cold[k] + g.warm[k] + g.none[k];
    return { cards, n: t('n'), calls: t('calls'), won: t('won'), plans: cards.filter(c => !c.x && (c.j || []).some(j => j[0] === 'plans')).length, g };
  }
  // ---- The board is a copy of the CRM's Deals board (Adi, 5 Dec 2026): same header, filters, summary, funnel totals, columns
  // and cards, on the CRM's own deals read through its API (worker/src/boards.js). One click on a card opens that deal in the
  // CRM. "Every lead, end to end" is the same board with one card per person in the furthest stage they reached.
  let BOARDS = null, BPL = 'all', KOWN = '', KOUT = '';
  async function loadBoards() { try { BOARDS = await api('/api/control/boards'); } catch (e) { BOARDS = { error: e.message, pipelines: [] }; } if (M) { reboard(); const rv = document.querySelector('.rcv[data-rk="revenue"]'), cx = CTX; if (cx) { const h = recoveryHtml('revenue', cx); if (rv) rv.outerHTML = h || ''; else { const bd = document.querySelector('.stb[data-stb="revenue"]'); if (bd && h) bd.insertAdjacentHTML('afterend', h); } redraw(); } } }
  const CRMD = 'https://crm.usetantra.com/deals/';
  const KCOL = { reg: '#6366f1', missed: '#f59e0b', replay: '#0ea5e9', live: '#10b981', lead: '#8b5cf6', booked: '#6366f1', held: '#14b8a6', proposal: '#eab308', won: '#22c55e', lost: '#94a3b8' };
  const money0 = (c, cur) => { try { return ((c || 0) / 100).toLocaleString('en-US', { style: 'currency', currency: cur || 'USD', maximumFractionDigits: 0 }); } catch (e) { return '$' + Math.round((c || 0) / 100).toLocaleString('en-US'); } };
  const ord = d => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th');
  const callTxt = iso => { const d = new Date(iso); if (isNaN(d)) return ''; const z = (new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(d).find(p => p.type === 'timeZoneName') || {}).value || '';
    let h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0'), ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12;
    return `${d.toLocaleString('en-US', { month: 'short' })} ${ord(d.getDate())}, ${h}:${m} ${ap} ${z}`; };
  const initials2 = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || '?';
  const MSG_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/></svg>';
  const CAL_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  function dealIndex() { const m = new Map(); for (const p of (BOARDS && BOARDS.pipelines) || []) for (const d of p.deals) m.set(d.i, d); return m; }
  function cbCard(d) {
    const av = d.oa ? `<img src="${esc(d.oa)}" alt="${esc(d.o || '')}" referrerpolicy="no-referrer">` : `<b>${d.o ? esc(initials2(d.o)) : '?'}</b>`;
    return `<a class="cb-card" href="${CRMD + encodeURIComponent(d.i)}" target="_blank" rel="noopener" title="Open ${esc(d.n)} in the CRM">
      <div class="cb-top"><p title="${esc(d.n)}">${esc(d.n)}</p>${d.st === 'refunded' ? '<span class="cb-chip rf">Refunded</span>' : ''}<span class="cb-av" title="Host: ${esc(d.o || 'unassigned')}">${av}</span></div>
      <dl class="cb-dl"><dt>Source</dt><dd>${d.src ? esc(d.src) : '<i>None</i>'}</dd><dt>Value</dt><dd>${esc(money0(d.v, d.cur))}</dd></dl>
      <div class="cb-ft"><span class="cb-msg" data-compose="${esc(d.i)}" role="button" tabindex="0" title="${d.m ? `${d.m} message${d.m === 1 ? '' : 's'}${d.r ? `, ${d.r} from them` : ''}. Open the conversation` : 'Open the conversation'}">${MSG_SVG}${d.m ? `<em class="${d.r ? 'rp' : ''}">${d.m > 99 ? '99+' : d.m}</em>` : ''}</span>
      ${d.ca ? `<span class="cb-call" title="Call time">${CAL_SVG}${esc(callTxt(d.ca))}</span>` : ''}</div></a>`;
  }
  // The deals of the chosen board, filtered like the CRM (search, owner, outcome), with the columns to draw them in.
  function boardNow() {
    const P = (BOARDS && BOARDS.pipelines) || [], q = KQ.trim().toLowerCase(), one = ONE() ? M.webinar : null;
    const pass = d => (!q || `${d.n} ${d.e || ''} ${d.co || ''} ${d.src || ''}`.toLowerCase().includes(q)) && (!KOWN || d.o === KOWN) && (!KOUT || (KOUT === 'open' ? d.st === 'open' : d.st === KOUT));
    if (BPL === 'all') {
      if (!LEADS || !(LEADS.cards || []).length) return null;
      const DI = dealIndex();
      const cards = LEADS.cards.filter(c => !c.x && (!one || (c.ses || []).includes(one)) && (KF === 'all' || c.g === KF)).map(c => {
        const d = DI.get(c.i) || {}; return { ...d, i: c.i, n: d.n || c.n, co: d.co || c.co, st: d.st || (c.col === 'won' ? 'won' : c.col === 'lost' ? 'lost' : 'open'), v: d.v != null ? d.v : Math.round((c.v || 0) * 100), _col: c.col }; });
      return { name: 'Every lead, end to end', all: cards, deals: cards.filter(pass), cols: (LEADS.columns || []).map(([k, l]) => ({ id: k, name: l, color: KCOL[k] })), colOf: d => d._col };
    }
    const p = P.find(x => x.id === BPL); if (!p) return null;
    return { name: p.name, all: p.deals, deals: p.deals.filter(pass), cols: p.stages, colOf: d => d.s, webinar: /webinar/i.test(p.name) };
  }
  function kanbanCols() {
    const B = boardNow(); if (!B) return '';
    return B.cols.map(st => { const ds = B.deals.filter(d => B.colOf(d) === st.id), lim = KMORE[st.id] || 40, val = ds.reduce((t, d) => t + (d.st === 'refunded' ? 0 : d.v || 0), 0);
      return `<div class="cb-col"><div class="cb-ch"><span class="cb-cn"><i style="background:${esc(st.color || 'rgb(163 161 157)')}"></i>${esc(st.name)}<span>${full(ds.length)}</span></span><small>${esc(money0(val))}</small></div>
        <div class="cb-cb">${ds.slice(0, lim).map(cbCard).join('')}${ds.length ? '' : '<p class="cb-e">No deals here</p>'}${ds.length > lim ? `<button type="button" class="cb-more" data-kmore="${esc(st.id)}">Load ${full(Math.min(40, ds.length - lim))} more</button>` : ''}</div></div>`; }).join('');
  }
  const FTOT = [['ew-registered', 'Registrations'], ['ew-attended', 'Attended'], ['ew-missed', 'Missed'], ['ew-watched-replay', 'Watched replay'], ['ew-call-booked', 'Calls booked'], ['ew-os-buyer', 'Purchased']];
  function kanbanHtml() {
    if (!BOARDS || !LEADS) return '<div class="kbd crmb"><p class="cb-e">Loading the deals…</p></div>';
    const P = BOARDS.pipelines || [];
    if (!P.length && !(LEADS.cards || []).length) return `<div class="kbd crmb"><p class="cb-e">${esc(BOARDS.error || LEADS.error || 'No deals yet')}</p></div>`;
    const B = boardNow(); if (!B) { BPL = P[0] ? P[0].id : 'all'; return kanbanHtml(); }
    const open = B.all.filter(d => d.st === 'open'), won = B.all.filter(d => d.st === 'won'), lost = B.all.filter(d => d.st === 'lost');
    const owners = [...new Set(B.all.map(d => d.o).filter(Boolean))].sort();
    const sel = (id, val, opts, label) => `<select class="cb-in" id="${id}" aria-label="${esc(label)}">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const sum = [['Open deals', full(open.length)], ['Open pipeline', money0(open.reduce((t, d) => t + (d.v || 0), 0))], ['Won', `${full(won.length)} · ${money0(won.reduce((t, d) => t + (d.v || 0), 0))}`], ['Win rate', won.length + lost.length ? pct(won.length / (won.length + lost.length)) : '0%']];
    let ft = '';
    if (B.webinar) { const n = FTOT.map(([t, l]) => [l, B.all.filter(d => (d.g || []).includes(t)).length]);
      if (n[0][1]) ft = `<div class="cb-ft2">${n.map(([l, v], i) => `<div><span>${esc(l)}</span><b>${full(v)}${i ? `<small>${Math.round(v / n[0][1] * 100)}%</small>` : ''}</b></div>`).join('')}</div>`; }
    return `<div class="kbd crmb">
      <div class="cb-hd"><div><h3>Deals</h3><p>${full(B.all.length)} deal${B.all.length === 1 ? '' : 's'} · ${esc(money0(open.reduce((t, d) => t + (d.v || 0), 0)))} open</p></div>
        <div class="cb-tools">${sel('kpl', BPL, [['all', 'Every lead, end to end'], ...P.map(p => [p.id, p.name])], 'Pipeline')}
          <label class="cb-s"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input id="ksearch" class="cb-in" type="search" placeholder="Search deals or people" value="${esc(KQ)}" autocomplete="off" aria-label="Search deals or people"></label>
          ${sel('kown', KOWN, [['', 'Everyone'], ...owners.map(o => [o, o])], 'Owner')}${sel('kout', KOUT, [['', 'Every outcome'], ['open', 'Open'], ['won', 'Won'], ['lost', 'Lost']], 'Outcome')}
          ${BPL === 'all' ? sel('kgrp', KF, Object.entries(KGRP).map(([k, l]) => [k, k === 'all' ? 'Cold and warm' : l]), 'Traffic') : ''}</div></div>
      <div class="cb-sum">${sum.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>${ft}
      <div class="cb-cols" id="kbcols">${kanbanCols()}</div></div>`;
  }
  const reboard = () => { const el = document.querySelector('.kbd'); if (el) el.outerHTML = kanbanHtml(); redraw(); };

  // ---------------------------------------------------------------- cost engine (5 Dec 2026): every node's cost, month and webinar
  // The worker prices every line (seats, subscriptions, metered SMS, WhatsApp, calls and AI) and names the boxes it belongs to;
  // a line is split evenly over the boxes it matches, so the boxes add up to the total. Rebuilt with every Refresh and hourly.
  let COSTMAP = null;
  const cmoney = v => v == null ? 'Price not entered' : '$' + (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : (Math.round(v * 100) / 100).toFixed(2));
  function mapCosts(tiles) {
    const C = M && M.model && M.model.costs, map = {}, loose = [];
    for (const t of tiles) map[t.id] = [];
    const match = (t, pt) => pt.endsWith('*') ? t.id.startsWith(pt.slice(0, -1)) : /^s\d:/.test(pt) ? t.stage === +pt[1] && t.col === pt.slice(3) : t.id === pt;
    for (const l of (C && C.lines) || []) {
      let hit = []; for (const grp of l.at || []) { hit = tiles.filter(t => grp.some(pt => match(t, pt))); if (hit.length) break; }
      if (!hit.length) { loose.push(l); continue; }
      for (const t of hit) map[t.id].push({ l, share: 1 / hit.length });
    }
    return { map, loose };
  }
  function costSec(x) {
    const C = M.model.costs; if (!C || !C.lines) return '';
    const L = (COSTMAP && COSTMAP.map[x.id]) || [], one = ONE();
    const sum = k => L.reduce((t, { l, share }) => t + (l[k] == null ? 0 : l[k] * share), 0);
    const un = L.filter(({ l }) => l.month == null);
    const kb = (v, lab, sub) => `<div class="kb"><span>${esc(lab)}</span><b>${esc(cmoney(v))}</b>${sub ? `<em>${esc(sub)}</em>` : ''}</div>`;
    const bx = one ? [kb(sum('webinar'), 'Cost of this webinar', C.window ? `${C.window.days} days to the session` : ''), kb(sum('month'), `Cost in ${C.month_label}`)] : [kb(sum('month'), `Cost in ${C.month_label}`, 'fixed costs in full, metered to date'), kb(sum('webinar'), 'Cost per webinar', `${C.webinars_in_month} webinar${C.webinars_in_month === 1 ? '' : 's'} this month`)];
    return `<div class="sec mx cst"><div class="mx-sub">Cost</div><div class="kbs">${bx.join('')}${un.length ? `<div class="kb nc"><span>Price not entered</span><b>${un.length}</b><em>${esc(un.map(u => u.l.label).join(', '))}</em></div>` : ''}</div>
      ${L.length ? `<details class="cst-d"><summary>What it is made of (${L.length})</summary>${L.map(({ l, share }) => `<div class="cst-r"><span>${esc(l.label)}${share < 1 ? ` <small>${Math.round(share * 100)}% share</small>` : ''}</span><b>${esc(l.month == null ? 'Price not entered' : cmoney((one ? l.webinar : l.month) * share))}</b></div>`).join('')}</details>` : '<p class="nt">No paid tool or metered spend on this box.</p>'}
      <button type="button" class="lk-new cst-e" data-costs="1">Edit costs</button></div>`;
  }
  function openCosts(msg) {
    const C = M.model.costs || {}, L = C.lines || [], one = ONE(), T = C.total || {};
    const fx = L.filter(l => l.kind === 'fixed'), me = L.filter(l => l.kind === 'metered');
    const row = l => `<form class="cfx" data-cost="${esc(l.key)}"><div class="cfx-t"><b>${esc(l.label)}</b><small>${esc(l.src || '')}</small></div>
      <label><span>${l.qty_of ? `$ a ${l.qty_of === 'domains' ? 'domain' : 'seat'} a month × ${full(l.qty)}` : '$ a month'}</span><input name="${l.qty_of ? 'unit' : 'monthly'}" inputmode="decimal" value="${esc(l.qty_of ? (l.unit == null ? '' : l.unit) : (l.monthly == null ? '' : l.monthly))}" placeholder="Not entered"></label>
      <strong class="${l.month == null ? 'no' : ''}">${esc(l.month == null ? 'Price not entered' : cmoney(l.month) + ' a month')}</strong><button type="submit" class="cp-btn sm">Save</button>${l.custom ? `<button type="button" class="cp-btn sm" data-cdel="${esc(l.key)}">Remove</button>` : ''}</form>`;
    const loose = (COSTMAP && COSTMAP.loose) || [];
    drawer(`<div class="dh">${logo('money', 'mid')}<h3>Cost engine</h3></div><div class="cp-why">Every cost of the funnel, worked out again on every Refresh and every hour: seats and subscriptions at the prices below, and the SMS, WhatsApp, calls and AI the CRM records as they happen. Each box on the panel shows its share.</div>
      ${boxes([[`Cost in ${C.month_label || 'this month'}`, cmoney(T.month)], [one ? 'Cost of this webinar' : 'Cost per webinar', cmoney(T.webinar)], ['Webinars this month', full(C.webinars_in_month)], ['Prices not entered', full(T.unpriced)]])}
      ${msg ? `<p class="nt ${msg.ok ? '' : 'no'}">${esc(msg.text)}</p>` : ''}
      <h4>Seats and subscriptions</h4><div class="cfxs">${fx.map(row).join('')}</div>
      <h4>Metered spend, read from the CRM</h4>${me.length ? kv(me.map(l => [l.label, `${cmoney(l.month)} this month · ${cmoney(l.webinar)} ${one ? 'this webinar' : 'per webinar'} · ${full(l.n)} charges`])) : '<p class="mu sm">No metered spend this month.</p>'}
      ${loose.length ? `<p class="mu sm">In the totals, on no box in this view: ${esc(loose.map(l => l.label).join(', '))}.</p>` : ''}
      <h4>Add a cost</h4><form class="cfx add" data-cost=""><div class="cfx-t"><input name="label" placeholder="What it is, for example WebinarJam" aria-label="What the cost is"></div>
      <label><span>On the box</span><select name="at">${Object.values(TILES).filter(t => !t.nc).map(t => `<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('')}</select></label>
      <label><span>$ a month</span><input name="monthly" inputmode="decimal" placeholder="0"></label><button type="submit" class="cp-btn sm pri">Add</button></form>`);
  }
  async function saveCost(body) {
    try { M = await api('/api/control/costs' + q(), { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); render(); openCosts({ ok: true, text: 'Saved. Every box shows the new cost.' }); }
    catch (err) { openCosts({ ok: false, text: err.message }); }
  }

  // ---------------------------------------------------------------- rendering
  const STAGES = [
    [1, 'traffic', 'Traffic engine', 'Who we target, who sends on each channel, and the tracked link each one carries'],
    [2, 'landing', 'Registration engine', 'Where each flow lands, its traffic, and every way people register'],
    [3, 'nurture', 'Reminder engine', 'Confirmations, reminders and AI reminder calls before the session, and the post-webinar follow-ups after it'],
    [4, 'conversion', 'Conversion engine', 'The session, the replay and the strategy call'],
    [5, 'revenue', 'Sales engine', 'Deals, payments, revenue and the sales follow-ups on every channel'],
    [6, 'growth', 'Nurture engine', 'Re-invites to the next session, long-term nurture and the newsletter'],
  ];

  // The page chain of a landing funnel (designer review, 5 Dec 2026): each page in the order people move through it, with
  // its views and the share of the step before. No live page is framed here: that would count as a visit in Tantra tracking.
  const CHAIN = [[/^\/$/, 'Registration page'], [/^\/thank-you$/, 'Thank you'], [/^\/confirmation$/, 'Confirmation and calculator'], [/^\/calculator$/, 'Revenue calculator'], [/^\/tantra-plans(\/|$)/, 'Plans'], [/^\/(adi|bhaskar|hello\/[a-z]+)$/, 'Personal page']];
  function pageChain(host, h) {
    const P = h.pages || {}, steps = [];
    for (const [re, label] of CHAIN) { if (label === 'Personal page' && host !== 'hello.jointantra.com') continue; const ks = Object.keys(P).filter(k => re.test(k)); if (!ks.length) continue; const n = ks.reduce((t, k) => t + P[k], 0); if (n) steps.push({ label, path: ks.length > 1 ? ks[0].replace(/\/[^/]*$/, '/…') : ks[0], n, url: `https://${host}${ks.sort((a, b) => P[b] - P[a])[0]}` }); }
    return steps.length > 1 ? steps : null;
  }
  function chainHtml(x) {
    const S = x.chain; if (!S) return '';
    return `<div class="sec pch"><div class="mx-sub">Pages in order, people at each step</div><div class="pch-r">${S.map((p, i) => `${i ? `<span class="pch-a" title="Share of the step before">→<small>${esc(p.n > S[i - 1].n ? 'plus direct' : pct(rate(p.n, S[i - 1].n)))}</small></span>` : ''}<a class="pch-p" href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc('Open ' + p.url)}"><span class="pch-th" aria-hidden="true"><i></i><i></i><i></i></span><b>${esc(p.label)}</b><small>${esc(p.path)}</small><em>${esc(full(p.n))}</em></a>`).join('')}</div></div>`;
  }
  function tileHtml(x) {
    const warn = (x.warn || []).map(w => `<div class="wn">${esc(w)}</div>`).join('');
    return `<div class="tl ${x.state === 'done' ? 'ok' : 'no'}${x.nc ? ' ncb' : ''}${x.kanban ? ' wide' : ''}${x.flow ? ' f-' + x.flow : ''}" data-t="${esc(x.id)}" tabindex="0" role="button" aria-label="${esc(x.title)}">
      <div class="tl-logo">${logo(x.logo, 'big')}</div>
      <div class="tl-h"><span class="tt">${esc(x.title)}</span>${x.pill || ''}</div>${x.stage === 2 && x.flow ? `<span class="fl-tag ${x.flow}">${x.flow === 'cold' ? 'Cold traffic flow' : 'Warm traffic flow'}</span>` : ''}
      ${metricsHtml(x)}${chainHtml(x)}${x.kanban ? kanbanHtml() : ''}${costSec(x)}${numsHtml(x)}${warn}${x.nc ? `<p class="ncx">Setup left: ${esc(x.why || '')}</p>` : ''}${accountsHtml(x)}${brandHtml(x)}${domainsHtml(x)}${tplInline(x)}${linksSec(x)}</div>`;
  }
  const ALLST = ['traffic', 'landing', 'nurture', 'conversion', 'revenue', 'growth'];
  // Folded first view (designer review, Adi 5 Dec 2026): every stage starts folded to one line; open one and the next lights up.
  const SHUT = new Set((() => { try { const raw = localStorage.getItem('cp-fold2'); if (raw == null) return ALLST; const v = JSON.parse(raw || '[]'); return Array.isArray(v) ? v.filter(k => typeof k === 'string') : []; } catch (e) { return []; } })());
  const sx = (key, shut) => `<button type="button" class="sx" data-sx="${esc(key)}" aria-expanded="${!shut}" aria-label="${shut ? 'Expand' : 'Collapse'} this stage"><i></i>${shut ? 'Expand' : 'Collapse'}</button>`;
  function stageEq(key, c) {
    const p = c.plan; if (!p) return '';
    const T = c.T4 || {}, L = c.L || {}, one = ONE(), W = one ? p.WPM : 1, tg = v => Math.ceil(v / W);
    const wl = L.warm_cal || {}, wreg = (wl.agg || {}).reg || 0, wr = rate(wreg, wl.reach || 0);
    const sur = rate(T.live || 0, T.due || T.reg || 0), br = rate(T.booked || 0, T.live || 0), cr = rate(T.bought || 0, T.booked || 0), rr = rate(T.reg || 0, T.reached || 0);
    const acv = T.bought ? (T.revenue || 0) / T.bought : p.ACV;
    const n0 = v => full(v || 0), pc = v => pct(v || 0);
    const E = {
      traffic: ['R = N × RR', [['R', 'Registrations', n0(T.reg)], ['N', 'People reached (invites sent, prospects messaged)', n0(T.reached)], ['RR', 'Registration rate', pc(rr)]],
        `${n0(T.reached)} × ${pc(rr)} = ${n0(T.reg)}`, `R ${full(tg(p.R))}`],
      landing: ['R = RSVP + PAGE + ROOM', [['RSVP', 'Registered by calendar RSVP', n0(T.rsvp)], ['PAGE', 'Registered on a landing page', n0(T.page)], ['ROOM', 'Registered straight in WebinarJam', n0(T.direct)]],
        `${n0(T.rsvp)} + ${n0(T.page)} + ${n0(T.direct)} = ${n0((T.rsvp || 0) + (T.page || 0) + (T.direct || 0))}`, `R ${full(tg(p.R))}`],
      nurture: ['A = R × SUR', [['A', 'Attended live', n0(T.live)], ['R', 'Registrations due', n0(T.due || T.reg)], ['SUR', 'Show-up rate', pc(sur)]],
        `${n0(T.due || T.reg)} × ${pc(sur)} = ${n0(T.live)}`, `A ${full(tg(p.A))} at SUR ${pct(p.SUR)}`],
      conversion: ['B = A × BR', [['B', 'Strategy calls booked', n0(T.booked)], ['A', 'Attended live', n0(T.live)], ['BR', 'Booking rate', pc(br)]],
        `${n0(T.live)} × ${pc(br)} = ${n0(T.booked)}`, `B ${full(tg(p.B))} at BR ${pct(p.BR)}`],
      revenue: ['REV = B × CR × ACV', [['REV', 'Revenue closed', usd(T.revenue || 0)], ['B', 'Strategy calls booked', n0(T.booked)], ['CR', 'Close rate', pc(cr)], ['ACV', 'Average contract value', usd(acv)]],
        `${n0(T.booked)} × ${pc(cr)} × ${usd(acv)} = ${usd((T.booked || 0) * (cr || 0) * acv)}`, `${usd(p.G / W)} (D ${+(p.D / W).toFixed(1)} × ${usd(p.ACV)})`],
      growth: ['RB = M × RIR', [['RB', 'Registrations back from re-invites', n0(wreg)], ['M', 'Missed people re-invited', n0(wl.reach)], ['RIR', 'Re-invite to registration rate', pc(wr)]],
        `${n0(wl.reach)} × ${pc(wr)} = ${n0(wreg)}`, `${full(tg(p.R - p.A))} missed to re-invite`],
    }[key];
    if (!E) return '';
    return `<div class="seq"><div class="seq-f"><code>${esc(E[0])}</code><span class="seq-w">${esc(one ? 'This webinar' : `Last ${c.N4 || 4} webinars`)}: <b>${esc(E[2])}</b></span><span class="seq-t">Target ${esc(one ? 'per webinar' : 'a month')}: <b>${esc(E[3])}</b></span></div>
      <div class="seq-v">${E[1].map(v => `<span><code>${esc(v[0])}</code>${esc(v[1])} <b>${esc(v[2])}</b></span>`).join('')}</div></div>`;
  }

  // In and out on every stage title (designer review, 5 Dec 2026): people in from the stage above, people sent back
  // from a later stage, and people sent on, split into first timers and people back for another session.
  function flowNums(c) {
    const T = c.T4 || {}, L = c.L || {}, wc = L.warm_cal || {}, mc = L.missed_cal || {};
    const back = ((wc.agg || {}).reg || 0) + ((mc.agg || {}).reg || 0), reinv = (wc.reach || 0) + (mc.reach || 0);
    const reg = T.reg || 0, rep0 = Math.min(back, reg);
    return { T, wc, mc, back, reinv, reg, rep: rep0, fresh: reg - rep0 };
  }
  function ioHtml(key, c) {
    const F = flowNums(c), T = F.T, n0 = v => full(v || 0);
    const chip = (ic, v, l, cls) => `<span class="io ${cls || ''}" title="${esc(l)}"><i>${ic}</i><b>${esc(v)}</b><em>${esc(l)}</em></span>`;
    const R = {
      traffic: [chip('↓', n0(T.reached), 'reached'), chip('↩', n0(F.reinv), 're-invites sent back in', 'bk'), chip('→', n0(F.reg), `registered: ${n0(F.fresh)} new, ${n0(F.rep)} back again`, 'out')],
      landing: [chip('↓', n0(T.page_visits), 'page visits'), chip('↓', n0(T.yes), 'calendar yes or maybe'), chip('→', n0((T.rsvp || 0) + (T.page || 0) + (T.direct || 0)), 'registered', 'out')],
      nurture: [chip('↓', n0(T.due || T.reg), 'registered for held sessions'), chip('→', n0(T.live), 'attended live', 'out')],
      conversion: [chip('↓', n0(T.live), 'attended live'), chip('↩', n0((F.mc.agg || {}).reg), F.mc.reach ? `no-shows back from missed re-invites (${n0(F.mc.reach)} sent)` : 'no-shows back from missed re-invites', 'bk'), chip('→', n0(T.booked), 'calls booked', 'out')],
      revenue: [chip('↓', n0(T.booked), 'calls booked'), chip('→', n0(T.bought), 'deals won', 'out')],
      growth: [chip('↓', n0(T.missed), 'missed the session'), chip('↩', n0(F.back), 'registered again (back to Registration)', 'bk')],
    }[key] || [];
    return R.length ? `<span class="ios">${R.join('')}</span>` : '';
  }
  // Flow bands between stages: the band's width is the number of people moving down, cold and warm drawn apart.
  function bandHtml(n, c) {
    const T = c.T4 || {}, CO = c.CW.cold, WA = c.CW.warm, NO = c.CW.none;
    const B = { 2: ['reg', 'registered, into the Registration engine'], 3: ['reg', 'registered, into the Reminder engine'], 4: ['live', 'attended live, into the Conversion engine'], 5: ['booked', 'booked a call, into the Sales engine'], 6: ['missed', 'missed the session, into the Nurture engine'] }[n];
    if (!B) return '';
    const k = B[0], tot = T[k] || 0, top = Math.max(1, T.reached || 0, tot);
    const w = tot ? Math.max(3, Math.round(Math.sqrt(tot / top) * 100)) : 1;
    const co = CO[k] || 0, wa = WA[k] || 0, no = NO[k] || 0, sum = co + wa + no || 1;
    const seg = (v, cl, l) => v ? `<i class="${cl}" style="flex:${v}" title="${esc(full(v) + ' ' + l)}"></i>` : '';
    return `<div class="fband" title="${esc(full(tot) + ' people ' + B[1])}"><div class="fb-bar" style="width:${w}%">${seg(co, 'cold', 'cold traffic')}${seg(wa, 'warm', 'warm traffic')}${seg(no, 'none', 'no source tag')}</div><span class="fb-n"><b>${esc(full(tot))}</b> ${esc(B[1])}${co + wa ? ` · cold ${esc(full(co))}, warm ${esc(full(wa))}` : ''}</span></div>`;
  }
  // Recovery loops under every stage (designer review, 5 Dec 2026): who stalled here and what brought them back.
  function recoveryHtml(key, c) {
    const F = flowNums(c), T = F.T, n0 = v => full(v || 0);
    const HS = ((c.TR || {}).hosts || []).filter(h => FUNNEL_HOSTS.includes(h.host)), fs = HS.reduce((t, h) => t + ((h.ev || {}).form_started || 0), 0), fd = Math.max(HS.reduce((t, h) => t + ((h.ev || {}).form_submitted || 0), 0), T.page || 0);
    const PLS = (BOARDS && BOARDS.pipelines) || [], SN = {}; for (const p of PLS) for (const st of p.stages || []) SN[st.id] = st;
    const deals = PLS.filter(p => /sales/i.test(p.name || '')).flatMap(p => p.deals || []), stOf = d => SN[d.s] || {};
    const noShow = deals.filter(d => /no.?show|resched/i.test(stOf(d).name || '')).length;
    const lost = deals.filter(d => stOf(d).kind === 'lost' || /lost/i.test(stOf(d).name || '')).length;
    const L = {
      traffic: [['Warm re-invites', `${n0(F.wc.reach)} sent to past registrants and yes answers`, `${n0((F.wc.agg || {}).reg)} registered`, rate((F.wc.agg || {}).reg, F.wc.reach)]],
      landing: fs ? [['Started the form, did not finish', `${n0(fs)} form starts on the funnel pages`, `${n0(Math.max(0, fs - fd))} left before submitting`, rate(Math.max(0, fs - fd), fs)]] : null,
      conversion: [['Missed re-invites', F.mc.reach ? `${n0(F.mc.reach)} sent to registrants who did not attend` : 'Sent before this session to registrants who did not attend', `${n0((F.mc.agg || {}).reg)} registered again`, rate((F.mc.agg || {}).reg, F.mc.reach)], ['Replay', `${n0(T.missed)} missed live`, `${n0(T.replay)} watched the replay`, rate(T.replay, T.missed)]],
      revenue: PLS.length ? [['Booked, did not show', 'Deals in a no-show or reschedule stage', `${n0(noShow)} in the loop`, null], ['Closed lost', 'Moved to long-term nurture', `${n0(lost)} deals`, null]] : null,
    }[key];
    if (!L) return '';
    return `<div class="rcv" data-rk="${esc(key)}">${L.map(r => `<span class="rcv-i"><i class="rcv-ic">↻</i><b>${esc(r[0])}</b><em>${esc(r[1])}</em><strong>${esc(r[2])}</strong>${r[3] != null ? `<s>${esc(pct(r[3]))}</s>` : ''}</span>`).join('')}</div>`;
  }
  function goSignal(k) {
    document.querySelectorAll('.sth.go').forEach(el => el.classList.remove('go'));
    if (!k) return; const i = ALLST.indexOf(k), nx = ALLST[i + 1]; if (!nx || !SHUT.has(nx)) return;
    const h = document.getElementById('st-' + nx); if (h) h.classList.add('go');
  }
  let COMPACT = (() => { try { return localStorage.getItem('cp-compact') === '1'; } catch (e) { return false; } })();
  function stageHead(key, n, title, sub, c, ok, todo, shut) {
    const io = ioHtml(key, c);
    const s = c.KS[key]; const terms = s ? s.terms.filter(t => t.value != null).slice(0, 4) : [];
    if (c.plan) { const p = c.plan; const TG = { traffic: [[p.R, 'Registrations a month (R)', `A ÷ SUR ${pct(p.SUR)}`], [Math.ceil(p.R / p.WPM), 'Registrations per webinar', `R ÷ ${p.WPM}`]], landing: [[p.R, 'Registrations a month (R)', 'RSVP, page and room together']], nurture: [[p.A, 'Show-ups a month (A)', `R × SUR ${pct(p.SUR)}`]], conversion: [[p.B, 'Calls booked a month (B)', `A × BR ${pct(p.BR)}`], [p.A, 'Attend live (A)', `R × SUR ${pct(p.SUR)}`]], revenue: [[p.D, 'Deals a month (D)', `B × CR ${pct(p.CR)}`], [p.G, 'Revenue a month', `D × ACV ${usd(p.ACV)}`, 'money']], growth: [[p.R - p.A, 'Missed people to re-invite', 'R − A'], [p.R - p.D, 'Into the 52-week nurture', 'R − D']] }[key] || [];
      const tr0 = terms.map(t => `<div class="rt"><span>${esc(t.name)} (${esc(t.short)})</span><b>${esc(fmt(t.value, t.unit === 'rate' ? 'pct' : t.unit === 'money' ? 'money' : null))}</b>${chip(t.verdict)}</div>`).join('');
      return `<div class="sth${shut ? ' shut' : ''}" id="st-${key}" data-sxh="${esc(key)}">${sx(key, shut)}<span class="rn">${n}</span><div class="sth-t"><h3>${esc(title)}</h3><p>${esc(sub)}</p><span class="rc"><i class="ok"></i>${ok} live <i class="no"></i>${todo} to do</span>${io}${stageEq(key, c)}</div><div class="sth-k">${tr0}</div>${s ? `<button type="button" class="rb" data-stage="${esc(key)}">All ${s.terms.length} KPIs</button>` : ''}</div>`; }
    const tr = terms.map(t => `<div class="rt"><span>${esc(t.name)} (${esc(t.short)})</span><b>${esc(fmt(t.value, t.unit === 'rate' ? 'pct' : t.unit === 'money' ? 'money' : null))}</b>${chip(t.verdict)}</div>`).join('');
    return `<div class="sth${shut ? ' shut' : ''}" id="st-${key}" data-sxh="${esc(key)}">${sx(key, shut)}<span class="rn">${n}</span><div class="sth-t"><h3>${esc(title)}</h3><p>${esc(sub)}</p><span class="rc"><i class="ok"></i>${ok} live <i class="no"></i>${todo} to do</span>${io}</div><div class="sth-k">${tr}</div>${s ? `<button type="button" class="rb" data-stage="${esc(key)}">All ${s.terms.length} KPIs</button>` : ''}</div>`;
  }
  // The status bar: every number in its own outlined KPI box, grouped by stage (Adi, 5 Dec 2026: no sub-lines of extra numbers).
  function statusHtml(c) {
    const { T, E, TR } = c, CO = c.CW.cold, WA = c.CW.warm, NO = c.CW.none;
    const raw = (TR.cf || []).reduce((s, h) => s + h.views, 0), loads = (TR.hosts || []).filter(h => FUNNEL_HOSTS.includes(h.host)).reduce((s, h) => s + ((h.ev || {}).landing_page_viewed || 0), 0);
    const usd0 = v => '$' + Math.round(v || 0).toLocaleString('en-US');
    const k = (v, l, kind, vd, main) => `<div class="kb${main ? ' main' : ''}"><span>${esc(l)}</span><b>${esc(kind === 'usd' ? usd0(v) : kind === 'big' ? big(v) : fmt(v, kind))}</b>${vd ? chip(vd) : ''}</div>`;
    const g = (t, boxes) => `<section class="kg"><h4>${esc(t)}</h4><div class="kg-b">${boxes.join('')}</div></section>`;
    return `<div class="sbar2">
      ${g('Reach', [k(T.reached, 'People reached', null, null, true), k(T.invites, 'Calendar invites sent'), k(T.prospects, 'LinkedIn prospects messaged')])}
      ${g('Landing pages', [k(T.page_visits, 'Visits by unique people', null, null, true), k(loads, 'Page loads (Tantra tracking)', 'big'), k(raw, 'Raw page loads (Cloudflare)', 'big')])}
      ${g('Registration', [k(CO.reg, 'Cold registrations', null, null, true), k(WA.reg, 'Warm registrations', null, null, true), k(NO.reg, 'No source tag')])}
      ${g('Show-up', [k(rate(CO.live, CO.due), 'Cold show-up rate', 'pct', null, true), k(rate(WA.live, WA.due), 'Warm show-up rate', 'pct', null, true), k(CO.live, 'Cold: attended live'), k(WA.live, 'Warm: attended live')])}
      ${g('Booking', [k(CO.booked, 'Cold: calls booked', null, null, true), k(WA.booked, 'Warm: calls booked', null, null, true), k(rate(CO.booked, CO.live), 'Cold booking rate', 'pct'), k(rate(WA.booked, WA.live), 'Warm booking rate', 'pct')])}
      ${(C0 => C0 && C0.total ? g('Cost', [`<div class="kb main"><span>${esc(ONE() ? 'Cost of this webinar' : 'Cost per webinar')}</span><b>${esc(cmoney(C0.total.webinar))}</b></div>`, `<div class="kb"><span>Cost in ${esc(C0.month_label)}</span><b>${esc(cmoney(C0.total.month))}</b></div>`,
        `<div class="kb"><span>Cost per registration</span><b>${esc(perReg(c, C0))}</b></div>`, `<div class="kb"><span>Cost per call booked</span><b>${esc(perCall(c, C0))}</b></div>`, C0.total.unpriced ? `<button type="button" class="kb nc kb-btn" data-costs="1"><span>Prices not entered</span><b>${C0.total.unpriced}</b><em>Enter them</em></button>` : '']) : '')(c.m.costs)}
      ${g('Revenue', [k(Math.max(T.revenue || 0, c.PAY.usd || 0), 'Revenue', 'usd', null, true), k(Math.max(T.bought || 0, c.PAY.n || 0), 'Club payments'), k(offerAcv(), offerPick() === 'mix' ? 'Average offer (ACV)' : 'Offer (ACV)', 'usd')])}</div>`;
  }
  // per registration and per call: the webinar's cost over its registrants or calls (all webinars: the average of the last ones)
  const perOf = (c, C0, k) => { const n = ONE() ? (c.T || {})[k] : ((c.T4 || {})[k] || 0) / (c.N4 || 1); return n ? cmoney(C0.total.webinar / n) : 'No ' + (k === 'reg' ? 'registration' : 'call') + ' yet'; };
  const perReg = (c, C0) => perOf(c, C0, 'reg'), perCall = (c, C0) => perOf(c, C0, 'booked');
  function goalHtml(p) {
    return `<div class="goal">
      <label class="goal-in"><span>Monthly revenue goal</span><b>$</b><input id="goal" inputmode="numeric" value="${esc(Math.round(p.G).toLocaleString('en-US'))}" aria-label="Monthly revenue goal in US dollars"></label>
      <div class="eq"><span><b>${usd(p.G)}</b><small>a month</small></span><i>=</i><span><b>${full(p.D)}</b><small>deals (D)</small></span><i>×</i><span><b>${usd(p.ACV)}</b><small>ACV</small></span><i>←</i><span><b>${full(p.B)}</b><small>calls at CR ${pct(p.CR)}</small></span><i>←</i><span><b>${full(p.A)}</b><small>attend at BR ${pct(p.BR)}</small></span><i>←</i><span><b>${full(p.R)}</b><small>registrants at SUR ${pct(p.SUR)}</small></span></div>
      <small class="goal-n">REV = R × SUR × BR × CR × ACV, run backwards from the goal over ${p.WPM} webinars a month. Show-up rate is ${p.src('SUR')}, booking rate ${p.src('BR')}, close rate ${p.src('CR')}; ACV ${usd(p.ACV)} ${offerPick() === 'mix' ? 'is the average of the three club offers' : 'is the ' + offerName() + ' price'}. Every box shows its numbers against its share of this plan.</small></div>`;
  }
  const colStyle = col => `grid-column:${COLI[col] + 1}`;
  function render() {
    // /studio (the node design variations) reuses these exact nodes and draws them itself
    if (window.CP_HEADLESS) { const c = ctx(); CTX = c; const tiles = buildTiles(c); c.plan = assignTargets(c, tiles); COSTMAP = mapCosts(tiles); window.CP = { OFFERS, offerPick, M, c, tiles, plan: c.plan, STAGES, COLS, fmt, pct, full, usd, verdictOf, LG, logo, acct, face, phone, tplRows, tplGroups, linkItems, linkChip, esc, ONE, WL, reload: () => load(W) }; window.dispatchEvent(new Event('cp:data')); return; }
    const c = ctx(), m = c.m; CTX = c;
    $('#built').textContent = 'Updated ' + ago(M.built_at);
    { const A = (M.model && M.model.audit) || []; let el = document.getElementById('audit');
      if (!el) { el = document.createElement('div'); el.id = 'audit'; el.className = 'cp-audit'; el.setAttribute('role', 'status'); const h = document.querySelector('.cp-act'); const top = h && h.closest('header') || h && h.parentNode; if (top) top.insertAdjacentElement('afterend', el); }
      el.hidden = !A.length; el.innerHTML = A.length ? `<b>${A.length} data check${A.length > 1 ? 's' : ''} failed: these figures contradict each other and are being fixed</b><ul>${A.slice(0, 12).map(a => `<li><span>${esc(a.where)}</span> ${esc(a.what)}</li>`).join('')}</ul>` : ''; }
    const sel = $('#webinar');
    sel.innerHTML = `<option value="all">All webinars (total)</option>` + (M.webinars || []).map(x => `<option value="${esc(x.date)}">${esc(x.label)} webinar · ${full(x.reg)} registered</option>`).join('');
    sel.value = M.webinar || 'all';
    const tiles = buildTiles(c); c.plan = assignTargets(c, tiles); TILES = Object.fromEntries(tiles.map(t => [t.id, t])); EDGES = buildEdges(tiles); COSTMAP = mapCosts(tiles);
    const done = tiles.filter(t => t.state === 'done' && !t.nc).length, todo = tiles.length - done;
    const alerts = m.alerts || [];
    const cell = (stage, col) => { const ts = tiles.filter(t => t.stage === stage && t.col === col), cc = COLS[COLI[col]]; return `<div class="cell ${ts.length ? '' : 'empty'}" data-c="c:${stage}:${col}" style="${colStyle(col)}">${ts.length ? ts.map(tileHtml).join('') : `<span class="emp">${logo(cc.logo, 'xs')}<b>${esc(cc.name)}</b>Not used at this stage</span>`}</div>`; };
    const span = (ts, cls, style) => ts.length ? `<div class="spanrow ${cls || ''}" style="${style || 'grid-column:1/-1'}">${ts.map(tileHtml).join('')}</div>` : '';
    const rows = STAGES.map(([n, key, title, sub]) => {
      const ts = tiles.filter(t => t.stage === n); const ok = ts.filter(t => t.state === 'done' && !t.nc).length;
      let body = '';
      const colRow = () => COLS.map(col => cell(n, col.k)).join('');
      if (n === 1) body = span(ts.filter(t => t.span)) + colRow();
      else if (n === 2) {
        const land = ts.filter(t => t.row === 'land'), reg = ts.filter(t => t.row === 'reg');
        const fr = g => Object.values(c.L || {}).filter(l => (l.group === 'cold') === (g === 'cold') && l.id !== 'untagged').reduce((t, l) => t + ((l.agg || {}).reg || 0), 0);
        body = `<div class="flowlab big cold" style="grid-column:1/2"><b>Cold traffic flow</b><span>Cold calendar invites and cold outreach → ${COLD} → calendar RSVP or the page form</span><em>${full(fr('cold'))} registrations</em></div><div class="flowlab big warm" style="grid-column:2/-1"><b>Warm traffic flow</b><span>LinkedIn, content, newsletter, re-invites and warm email → ${WARM.join(' and ')} → the page form or WebinarJam</span><em>${full(fr('warm'))} registrations</em></div>`
          + span(land.filter(t => t.flow === 'cold'), 'cold', 'grid-column:1/2') + span(land.filter(t => t.flow === 'warm'), 'warm', 'grid-column:2/-1')
          + span(reg.filter(t => t.flow === 'cold'), 'cold', 'grid-column:1/2') + span(reg.filter(t => t.flow === 'warm'), 'warm', 'grid-column:2/-1')
          + span(ts.filter(t => t.row === 'crm'));
      } else if (n === 4) body = span(ts);
      else body = (n === 5 ? span(ts.filter(t => t.span)) : '') + colRow() + (n !== 5 ? span(ts.filter(t => t.span)) : '');
      const shut = SHUT.has(key);
      return bandHtml(n, c) + stageHead(key, n, title, sub, c, ok, ts.length - ok, shut) + `<div class="stb${shut ? ' col' : ''}" data-stb="${key}">${body}</div>` + recoveryHtml(key, c);
    }).join('');
    $('#app').classList.toggle('compact', COMPACT);
    $('#app').innerHTML = `<div class="hd"><div><span class="k">Control Panel · ${ONE() ? esc(WL()) + ' webinar' : 'all webinars'}</span><h1>${esc(m.funnel.name)}</h1></div>
        <div class="hs"><button type="button" class="cp-btn" data-fold="none">Open every stage</button><button type="button" class="cp-btn" data-fold="all">Fold every stage</button><button type="button" class="cp-btn" id="cmode" aria-pressed="${COMPACT}">${COMPACT ? 'Show full boxes' : 'Show compact boxes'}</button><button type="button" class="cp-btn" id="revm">Revenue method</button><span class="pl on">${done} live</span><span class="pl off">${todo} to do or setup left</span>${alerts.length ? `<button type="button" class="pl off al" id="alerts">${alerts.length} alert${alerts.length > 1 ? 's' : ''}</button>` : ''}</div></div>
      ${ONE() ? `<p class="scope">Every number is for the <b>${esc(WL())} webinar</b>: its invites, its registrants and what they did at it; page traffic from the day after the previous session up to this one. Senders, LinkedIn, content, sequences and the CRM's KPI terms cover all webinars. <a href="?webinar=all" data-w="all">Show all webinars</a></p>` : ''}
      ${window.CPPlan ? window.CPPlan.html(M) : ''}${statusHtml(c)}${goalHtml(c.plan)}
      <div class="legend"><span><i class="lg-cold"></i>Cold traffic flow: calendar invites to ${COLD}</span><span><i class="lg-warm"></i>Warm traffic flow: every other channel to ${WARM.join(' and ')}</span><span><i class="lg-n"></i>Shared path</span><span><i class="lg-x"></i>To do or pointing at the wrong flow</span><span class="mu">Scroll sideways for every channel. Click a box for the detail, a link to copy it.</span></div>
      <div class="map" id="map"><div class="grid" id="grid" style="--cols:${COLS.length}"><svg class="wires" id="wires" aria-hidden="true"></svg>
        ${rows}</div></div>
      <p class="foot">Built ${esc(new Date(M.built_at).toLocaleString('en-GB', { timeZone: 'Europe/London', dateStyle: 'medium', timeStyle: 'short' }))} UK time from the CRM (funnel, senders, Content, tracked links, sequences), the main app, Tantra page tracking, Google Analytics 4, Microsoft Clarity, Cloudflare and live DNS. Rebuilt every hour; Clarity is read every 3 hours (its limit is 10 reads a day).${m.sources && m.sources.errors && m.sources.errors.length ? ' Not read this time: ' + esc(m.sources.errors.join('; ')) + '.' : ''}</p>`;
    requestAnimationFrame(draw);
  }

  function draw() {
    const gr = $('#grid'), svg = $('#wires'); if (!gr || !svg) return;
    const box = gr.getBoundingClientRect(); svg.setAttribute('width', gr.scrollWidth); svg.setAttribute('height', gr.scrollHeight); svg.setAttribute('viewBox', `0 0 ${gr.scrollWidth} ${gr.scrollHeight}`);
    const pos = id => { const el = gr.querySelector(/^c:/.test(id) ? `[data-c="${id}"]` : `.tl[data-t="${id}"]`); if (!el || !el.getClientRects().length) return null; let r = el.getBoundingClientRect();
      if (/^c:/.test(id)) { const kids = [...el.querySelectorAll('.tl:not(.ncb)')]; if (kids.length) { const f = kids[0].getBoundingClientRect(), l = kids[kids.length - 1].getBoundingClientRect(); r = { left: f.left, right: f.right, top: f.top, bottom: l.bottom, width: f.width }; } }
      const L = r.left - box.left, T = r.top - box.top - (/^c:/.test(id) ? 0 : 38); return { l: L, r: r.right - box.left, t: T, b: r.bottom - box.top, cx: L + (r.right - r.left) / 2, cy: T + (r.bottom - box.top - T) / 2 }; };
    let out = '<defs>' + ['cold', 'warm', 'n', 'x'].map(k => `<marker id="ah-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="16" markerHeight="16" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" class="ah-${k}"/></marker>`).join('') + '</defs>';
    for (const ed of EDGES) {
      const a = pos(ed.a), b = pos(ed.b); if (!a || !b) continue;
      let d;
      if (ed.side) { const x = a.l - 14; d = `M${a.l + 18},${a.b} C${a.l + 18},${a.b + 24} ${x},${a.b + 12} ${x},${a.b + 40} L${x},${b.cy - 24} C${x},${b.cy} ${x},${b.cy} ${b.l},${b.cy}`; }
      else if (b.t > a.b + 4) { const k = Math.max(30, (b.t - a.b) * 0.5); d = `M${a.cx},${a.b} C${a.cx},${a.b + k} ${b.cx},${b.t - k} ${b.cx},${b.t}`; }
      else if (a.t > b.b + 4) { const k = Math.max(30, (a.t - b.b) * 0.5); d = `M${a.cx},${a.t} C${a.cx},${a.t - k} ${b.cx},${b.b + k} ${b.cx},${b.b}`; }
      else { const right = b.l >= a.r; const x1 = right ? a.r : a.l, x2 = right ? b.l : b.r; d = `M${x1},${a.cy} C${(x1 + x2) / 2},${a.cy} ${(x1 + x2) / 2},${b.cy} ${x2},${b.cy}`; }
      const ta = TILES[ed.a], tb = TILES[ed.b];
      const bad = ed.flow === 'wrong' || (tb && tb.state !== 'done') || (ta && ta.state !== 'done');
      const k = bad ? 'x' : ed.flow === 'cold' ? 'cold' : ed.flow === 'warm' ? 'warm' : 'n';
      const vmax = Math.max(1, ...EDGES.map(z => z.vol || 0)), sw = ed.vol ? (1.5 + 12 * Math.sqrt(ed.vol / vmax)).toFixed(1) : null;
      out += `<path class="w w-${k}" data-f="${esc(ed.a)}" data-t="${esc(ed.b)}" d="${d}" marker-end="url(#ah-${k})"${sw ? ` style="stroke-width:${sw}px"` : ''}>${ed.vol ? `<title>${esc(full(ed.vol))} people</title>` : ''}</path><path class="wf w-${k}" data-f="${esc(ed.a)}" data-t="${esc(ed.b)}" d="${d}"/>`;
    }
    svg.innerHTML = out;
  }

  // ---------------------------------------------------------------- Native iOS screens for every message (11 Dec 2026, Adi)
  // Each message is drawn the way its own iOS app shows it: Gmail for email, Messages for SMS, WhatsApp, Google Calendar for
  // invites, LinkedIn messaging, the iOS call screen, and each network's own feed for posts. Variables are filled with one sample
  // person (hover a filled value to see its variable), line breaks are kept, and nothing is cut short: the screen scrolls.
  const SAMPLE = { firstName: 'Sarah', lastName: 'Collins', name: 'Sarah Collins', company: 'Northwind Labs', title: 'Head of Growth', email: 'sarah@northwindlabs.com', phone: '+44 7700 900123',
    ownerName: 'Adithya', stage: 'Registered', 'event.date_local': 'Thursday 18 December', 'event.time_local': '11:00 UK time', 'event.replay_closes': 'Sunday 21 December',
    'meeting.date': 'Tuesday 16 December', 'meeting.time': '15:00 UK time', 'meeting.times': 'Tue 16 Dec at 15:00 or Wed 17 Dec at 10:30', 'meeting.times_short': 'Tue 3pm or Wed 10:30am', 'meeting.host': 'Scott',
    'note.author': 'Scott', 'note.text': 'Wants a proposal by Friday.', 'note.time': '9:41', 'asset.name': 'AI Revenue Engine playbook', bonus_password: 'TANTRA',
    'custom.ew_join_url': 'https://event.webinarjam.com/7222k8/go/live/0qqqr4bgixflfz', 'custom.ew_replay_url': 'https://event.webinarjam.com/7222k8/go/replay/0qqqr4bgixflfz',
    'custom.ew_report_url': 'https://webinar.sellwithtantra.com/calculator/', 'event.calendar_url': 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Tantra+live+session',
    'custom.proposal_link': 'https://proposals.usetantra.com/p/northwind-labs', 'meeting.link': 'https://meet.google.com/kdw-qxzp-hra', 'meeting.reschedule': 'https://crm.usetantra.com/book/tantra/reschedule',
    bookingLink: 'https://crm.usetantra.com/book/tantra/ai-revops-strategy-consultation', dealLink: 'https://crm.usetantra.com/deals', 'asset.url': 'https://jointantra.com/resources/ai-revenue-engine', 'post.url': 'https://www.linkedin.com/feed/' };
  const sampleOf = k => SAMPLE[k] != null ? SAMPLE[k] : /url|link/i.test(k) ? 'https://jointantra.com/' : /date/i.test(k) ? 'Thursday 18 December' : /time/i.test(k) ? '11:00 UK time' : k.replace(/^custom\./, '').replace(/[._]/g, ' ');
  // Text as the person reads it. md: email clients render [text](link) and **bold**; chat apps show the raw characters, so they keep them.
  function rich(s, o) {
    o = o || {};
    s = String(s || '');
    // Same as the CRM's linksToText at send time: SMS, WhatsApp, LinkedIn, calls and posts cannot hyperlink,
    // so [label](url) goes out as "label: url" and a line whose link is empty is dropped.
    if (!o.md) s = s.split('\n').filter(l => !/\[[^\]\n]+\]\(\s*\)/.test(l)).join('\n').replace(/\[([^\]\n]+)\]\(([^\s)]*)\)/g, '$1: $2');
    let t = s.replace(/\{\{\s*([\w.]+)(?:\|[^}]*)?\s*\}\}/g, (_, k) => `\u0001${k}\u0002${sampleOf(k)}\u0003`);
    t = esc(t);
    const lk = u => `<a class="n-a" href="${u.replace(/[\u0001-\u0003]|<[^>]*>/g, '')}" target="_blank" rel="noopener">`;
    if (o.md) {
      t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => `${lk(u.replace(/\u0001[\w.]+\u0002|\u0003/g, ''))}${a}</a>`);
      t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    }
    if (o.wa) t = t.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,!?)]|$)/g, '$1<b>$2</b>').replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,!?)]|$)/g, '$1<i>$2</i>');
    t = t.replace(/(^|[^"=>\w])((?:https?:\/\/|www\.)[^\s<\u0001-\u0003]+[^\s<.,!?)\u0001-\u0003])/g, (_, p, u) => `${p}${lk(/^www/.test(u) ? 'https://' + u : u)}${u}</a>`);
    t = t.replace(/\u0001([\w.]+)\u0002/g, '<span class="n-v" title="Variable: $1">').replace(/\u0003/g, '</span>');
    return t.replace(/\n\n+/g, '</p><p>').replace(/\n/g, '<br>').replace(/^/, '<p>') + '</p>';
  }
  const plain = s => String(s || '').replace(/\{\{\s*([\w.]+)(?:\|[^}]*)?\s*\}\}/g, (_, k) => sampleOf(k));
  const I = {
    back: '<path d="M15 4l-8 8 8 8"/>', arch: '<path d="M4 5h16v4H4zM5 9v10h14V9M10 13h4"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', mail: '<path d="M3.5 6h17v12h-17zM3.5 6l8.5 7 8.5-7"/>',
    dotsv: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>', dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.8z"/>', reply: '<path d="M10 7L4 12l6 5M4 12h10a6 6 0 0 1 6 6"/>', fwd: '<path d="M14 7l6 5-6 5M20 12H10a6 6 0 0 0-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', mic: '<path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3.5"/>', cam: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    stk: '<path d="M20 12a8 8 0 1 1-8-8h8z"/><path d="M9 10h.01M15 10h.01M9 14.5c1.6 1.4 4.4 1.4 6 0"/>', video: '<path d="M3.5 7h11v10h-11zM14.5 10.5l6-3.5v10l-6-3.5"/>',
    call: '<path d="M7 3.5h3l1.6 4.3-2.1 1.4a10.5 10.5 0 0 0 5.3 5.3l1.4-2.1 4.3 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 5 5.7a2 2 0 0 1 2-2.2z"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 3 2.5 13 0 16M12 4c-2.5 3-2.5 13 0 16"/>',
    like: '<path d="M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2 3l-.8 3H19a1.5 1.5 0 0 1 1.5 1.8l-1.6 7A2 2 0 0 1 17 20H7"/>', cmt: '<path d="M4 5h16v11H9l-5 4z"/>',
    rpst: '<path d="M7 17l-3-3 3-3M4 14h12a3 3 0 0 0 3-3V8M17 7l3 3-3 3M20 10H8a3 3 0 0 0-3 3v3"/>', send: '<path d="M21 3L3 10.5l7 2.5 2.5 7z M10 13l11-10"/>',
    home: '<path d="M4 11l8-6.5 8 6.5V20h-5v-6H9v6H4z"/>', ppl: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5a3 3 0 0 1 0 6M18 13.5c2 .6 3 2.6 3 5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4"/>', job: '<path d="M4 8h16v11H4zM9 8V5h6v3"/>', play: '<path d="M4 5h16v14H4zM10 9l5 3-5 3z"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>', bkm: '<path d="M6 4h12v16l-6-4.5L6 20z"/>',
    share: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v7h14v-7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    notes: '<path d="M5 6h14M5 10h14M5 14h14M5 18h9"/>', cal: '<path d="M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4"/>', meet: '<path d="M3.5 7h11v10h-11zM14.5 10.5l6-3.5v10l-6-3.5"/>',
    stats: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>', img: '<path d="M4 5h16v14H4z"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4 4 3 3-2 4 3"/>', clip: '<path d="M16 7l-7 7a2 2 0 0 0 3 3l7.5-7.5a4 4 0 0 0-6-6L6 11a6 6 0 0 0 8.5 8.5L20 14"/>',
    at: '<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.3 6.7"/>', mute: '<path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3.5M4 4l16 16"/>',
    keys: '<circle cx="6" cy="6" r="1.4"/><circle cx="12" cy="6" r="1.4"/><circle cx="18" cy="6" r="1.4"/><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/><circle cx="6" cy="18" r="1.4"/><circle cx="12" cy="18" r="1.4"/><circle cx="18" cy="18" r="1.4"/>',
    spk: '<path d="M4 9.5h4l5-4v13l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>', addc: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M18 8v6M15 11h6"/>',
    ctc: '<circle cx="12" cy="9" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/>', hang: '<path d="M3 13.5c5-4.5 13-4.5 18 0l-2.2 2.6-3.6-1.4v-2.4a10 10 0 0 0-6.4 0v2.4l-3.6 1.4z"/>',
    rt: '<path d="M7 17l-3-3 3-3M4 14h12a3 3 0 0 0 3-3V8M17 7l3 3-3 3M20 10H8a3 3 0 0 0-3 3v3"/>', views: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>',
  };
  const ic = (k, c) => `<svg class="n-i${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;
  const sbar = dark => `<div class="n-sb${dark ? ' dk' : ''}"><b>9:41</b><span class="n-isl"></span><span class="n-sbi"><svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx=".7"/><rect x="5" y="5.5" width="3" height="6.5" rx=".7"/><rect x="10" y="3" width="3" height="9" rx=".7"/><rect x="15" y="0" width="3" height="12" rx=".7"/></svg><svg viewBox="0 0 16 12"><path d="M8 11.5l2.2-2.6a3.4 3.4 0 0 0-4.4 0zM3.7 6.4a6.6 6.6 0 0 1 8.6 0l1.5-1.8a9 9 0 0 0-11.6 0zM.6 2.9a11.2 11.2 0 0 1 14.8 0L16.8 1.2a13.6 13.6 0 0 0-17.6 0z"/></svg><svg viewBox="0 0 27 12"><rect x=".5" y=".5" width="23" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="8" rx="2"/><path d="M25 4v4a2 2 0 0 0 0-4z" opacity=".45"/></svg></span></div>`;
  const GC = ['#1a73e8', '#d93025', '#188038', '#e37400', '#9334e6', '#007b83', '#c5221f', '#3949ab'];
  function av(name, photo, cls) {
    const n = String(name || '?'), col = GC[[...n].reduce((s, ch) => s + ch.charCodeAt(0), 0) % GC.length];
    return photo ? `<span class="n-av ${cls || ''}"><img src="${esc(photo)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>` : `<span class="n-av ${cls || ''}" style="background:${col}">${esc(initials(n).slice(0, /\bletter\b/.test(cls || '') ? 1 : 2))}</span>`;
  }
  const who = (n, net) => { const a = acct({ name: n || '' }, net); return { name: a.name || n || '', photo: a.photo, addr: a.addr }; };
  function media(M, cls) {
    if (!M || !M.length) return '';
    const one = m => m.type === 'video' ? `<video src="${esc(m.url)}" controls muted playsinline preload="metadata"></video>` : m.type === 'image' ? `<img src="${esc(m.url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<a class="n-doc" href="${esc(m.url)}" target="_blank" rel="noopener">${ic('notes')}<span>Document · PDF</span></a>`;
    return `<div class="n-med ${cls || ''} n${Math.min(M.length, 4)}">${M.slice(0, 4).map(one).join('')}</div>`;
  }
  const tabs = (items, on) => `<nav class="n-tabs">${items.map((t, i) => `<span class="${i === on ? 'on' : ''}">${ic(t[0])}${t[1] ? `<em>${esc(t[1])}</em>` : ''}</span>`).join('')}</nav>`;
  const handle = n => '@' + String(n || 'tantra').toLowerCase().replace(/[^a-z0-9]+/g, '');

  const SCREENS = {
    // Gmail for iOS: message view.
    email(pv, s) {
      const w = who(s || 'Adithya Murali', 'email');
      return `<div class="n-app n-gm"><div class="n-bar">${ic('back')}<span class="n-sp"></span>${ic('arch')}${ic('trash')}${ic('mail')}${ic('dotsv')}</div>
        <div class="n-scroll"><div class="n-gm-sub"><h5>${esc(plain(pv.subject || '(no subject)'))}<span class="n-chip">Inbox</span></h5>${ic('star', 'n-star')}</div>
        <div class="n-gm-from">${av(w.name, w.photo)}<div><b>${esc(w.name)}</b> <small>9:41 AM</small><div class="n-to">to me ⌄</div></div>${ic('reply')}${ic('dotsv')}</div>
        <div class="n-body">${rich(pv.text, { md: true })}</div>
        <div class="n-gm-act"><span>${ic('reply')}Reply</span><span>${ic('rpst')}Reply all</span><span>${ic('fwd')}Forward</span></div></div></div>`;
    },
    // iOS Messages: a text from a business sender.
    sms(pv, s) {
      const n = s || 'Tantra';
      return `<div class="n-app n-im"><div class="n-im-h"><span class="n-im-b">${ic('back')}</span>${av(n, null, 'n-im-av')}<b>${esc(n)} ›</b></div>
        <div class="n-scroll"><div class="n-im-t"><b>Text Message · SMS</b><br>Today 9:41</div><div class="n-im-bub">${rich(pv.text)}</div></div>
        <div class="n-im-in"><span class="n-im-plus">${ic('plus')}</span><span class="n-im-f">Text Message · SMS</span>${ic('mic')}</div></div>`;
    },
    // WhatsApp for iOS: a business chat with the template message.
    whatsapp(pv, s) {
      const n = s || 'Tantra', btn = (pv.buttons || []).filter(b => b && b.text);
      return `<div class="n-app n-wa"><div class="n-wa-h">${ic('back')}${av(n, /tantra/i.test(n) ? '/team/tantra-mark.webp' : null)}<b>${esc(n)}</b><span class="n-sp"></span>${ic('video')}${ic('call')}</div>
        <div class="n-scroll n-wa-bg"><span class="n-wa-day">Today</span><div class="n-wa-sys">This business uses a secure service from Meta to manage this chat. Tap to learn more.</div>
        <div class="n-wa-bub">${pv.image ? `<img class="n-wa-img" src="${esc(pv.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<div class="n-body">${rich(pv.text, { wa: true })}</div><i>9:41</i>
        ${btn.length ? `<div class="n-wa-btns">${btn.map(b => `<span>${b.type === 'url' ? ic('share') : ic('reply')}${esc(b.text)}</span>`).join('')}</div>` : ''}</div></div>
        <div class="n-wa-in">${ic('plus')}<span class="n-wa-f">${ic('stk')}</span>${ic('cam')}${ic('mic')}</div></div>`;
    },
    // Google Calendar for iOS: the event as it lands on the person's calendar.
    calendar(pv, s) {
      const w = who(s || 'Tantra team', 'email'), m = String(pv.when || '').match(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/), d = m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : null, ok = !!d;
      const day = ok ? d.toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }) : 'Thursday, 18 December', tm = ok ? `${m[4]}:${m[5]}` : '11:00';
      return `<div class="n-app n-gc"><div class="n-bar">${ic('close')}<span class="n-sp"></span>${ic('edit')}${ic('mail')}${ic('dotsv')}</div>
        <div class="n-scroll"><div class="n-gc-t"><i></i><div><h5>${esc(plain(pv.subject || 'Invitation'))}</h5><p>${esc(day)} · ${esc(tm)} to ${esc(tm.replace(/^(\d\d)/, h => String((+h + 1) % 24).padStart(2, '0')))}</p></div></div>
        ${pv.link ? `<div class="n-gc-r">${ic('meet')}<a class="n-a" href="${esc(pv.link)}" target="_blank" rel="noopener">${esc(String(pv.link).replace(/^https?:\/\//, '').replace(/\?.*$/, ''))}</a></div>` : ''}
        <div class="n-gc-r top">${ic('notes')}<div class="n-body">${rich(pv.text, { md: true })}</div></div>
        <div class="n-gc-r">${ic('ppl')}<div><b>2 guests</b><small>${esc(w.name)} · Organiser</small><small>you</small></div></div>
        <div class="n-gc-r">${ic('cal')}<div><b>you@company.com</b><small>Invitation from Google Calendar</small></div></div></div>
        <div class="n-gc-rsvp"><b>Going?</b><span>Yes</span><span>No</span><span>Maybe</span></div></div>`;
    },
    // LinkedIn for iOS: a message thread.
    linkedin(pv, s) {
      const w = who(s || 'Adithya Murali', 'linkedin'), hl = /adithya/i.test(w.name) ? '<small>Founder at Tantra</small>' : '';
      return `<div class="n-app n-li"><div class="n-li-h">${ic('back')}<div><b>${esc(w.name)}</b>${hl}</div><span class="n-sp"></span>${ic('dots')}${ic('video')}</div>
        <div class="n-scroll"><div class="n-li-pro">${av(w.name, w.photo, 'lg')}<b>${esc(w.name)}</b>${hl}</div><div class="n-li-day">TODAY</div>
        <div class="n-li-m">${av(w.name, w.photo)}<div><b>${esc(w.name)}</b> <small>· 9:41 AM</small><div class="n-body">${rich(pv.text)}</div></div></div></div>
        <div class="n-li-in"><span>Write a message…</span><div>${ic('img')}${ic('clip')}<em>GIF</em>${ic('at')}<b>Send</b></div></div></div>`;
    },
    // iOS phone call: the AI voice agent on the line. iOS shows no script, so the brief sits where Live Captions would.
    call(pv, s) {
      const n = s || 'Tantra';
      return `<div class="n-app n-call">${''}<div class="n-call-top"><small>00:12</small><h5>${esc(n)}</h5></div>
        <div class="n-call-cap"><b>Call brief for the AI voice agent</b><div class="n-body">${rich(pv.text)}</div></div>
        <div class="n-call-g">${[['spk', 'Audio'], ['video', 'FaceTime'], ['mute', 'Mute'], ['addc', 'Add'], ['hang', 'End', 'end'], ['keys', 'Keypad']].map(b => `<span class="${b[2] || ''}"><i>${ic(b[0])}</i><em>${b[1]}</em></span>`).join('')}</div></div>`;
    },
    post(pv) {
      const net = String(pv.net || 'linkedin').toLowerCase(), w = who(pv.account || 'Adithya Murali', net), ph = pv.avatar || w.photo, nm = w.name || pv.account || '';
      const when = pv.at ? new Date(pv.at) : null, ago = when && !isNaN(when) ? (d => d < 1 ? 'Now' : d < 7 ? d + 'd' : Math.floor(d / 7) + 'w')(Math.floor((Date.now() - when) / 864e5)) : '1d';
      const imp = pv.impressions != null ? full(pv.impressions) : null, txt = rich(pv.text), M = pv.media || [];
      if (net === 'x' || net === 'twitter' || net === 'bluesky') return `<div class="n-app n-x"><div class="n-x-h">${ic('back')}<b>Post</b><span></span></div>
        <div class="n-scroll"><div class="n-x-a">${av(nm, ph)}<div><b>${esc(nm)}</b><small>${esc(handle(nm))}</small></div>${ic('dots')}</div><div class="n-body">${txt}</div>${media(M, 'rnd')}
        <div class="n-x-t">${when && !isNaN(when) ? esc(when.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' })) + ' · ' + esc(when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })) : '9:41 AM'}${imp ? ` · <b>${esc(imp)}</b> Views` : ''}</div>
        <div class="n-x-ac">${ic('cmt')}${ic('rt')}${ic('heart')}${ic('bkm')}${ic('share')}</div></div>${tabs([['home'], ['search'], ['ppl'], ['bell'], ['mail']], 0)}</div>`;
      if (net === 'instagram') return `<div class="n-app n-ig"><div class="n-ig-top">${ic('back')}<b>Posts</b><span></span></div><div class="n-scroll"><div class="n-ig-a">${av(nm, ph, 'ring')}<b>${esc(handle(nm).slice(1))}</b><span class="n-sp"></span>${ic('dots')}</div>
        ${M.length ? media(M.slice(0, 1), 'sq') : `<div class="n-ig-txt">${esc(plain(pv.text).slice(0, 140))}</div>`}
        <div class="n-ig-ac">${ic('heart')}${ic('cmt')}${ic('send')}<span class="n-sp"></span>${ic('bkm')}</div>${imp ? `<div class="n-ig-in">View insights · ${esc(imp)} views</div>` : ''}
        <div class="n-body"><b>${esc(handle(nm).slice(1))}</b> ${txt.replace(/^<p>/, '')}</div><small class="n-ig-d">${esc(when && !isNaN(when) ? when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : 'Today')}</small></div>${tabs([['home'], ['search'], ['plus'], ['play'], ['ctc']], 0)}</div>`;
      if (net === 'facebook') return `<div class="n-app n-fb"><div class="n-fb-top"><b>facebook</b><span class="n-sp"></span>${ic('plus')}${ic('search')}${ic('chat')}</div><div class="n-scroll"><div class="n-fb-p"><div class="n-fb-a">${av(nm, ph)}<div><b>${esc(nm)}</b><small>${esc(ago)} · ${ic('globe')}</small></div><span class="n-sp"></span>${ic('dots')}${ic('close')}</div>
        <div class="n-body">${txt}</div>${media(M)}${imp ? `<div class="n-fb-in">See insights and ads · ${esc(imp)} views</div>` : ''}<div class="n-fb-ac"><span>${ic('like')}Like</span><span>${ic('cmt')}Comment</span><span>${ic('share')}Share</span></div></div></div>${tabs([['home'], ['play'], ['ppl'], ['bell'], ['ctc']], 0)}</div>`;
      if (net === 'threads') return `<div class="n-app n-th"><div class="n-th-top">${ic('back')}<b>Thread</b><span></span></div><div class="n-scroll"><div class="n-th-p">${av(nm, ph)}<div><div class="n-th-n"><b>${esc(handle(nm).slice(1))}</b><small>${esc(ago)}</small>${ic('dots')}</div><div class="n-body">${txt}</div>${media(M, 'rnd')}
        <div class="n-th-ac">${ic('heart')}${ic('cmt')}${ic('rt')}${ic('send')}</div>${imp ? `<small class="n-th-in">${esc(imp)} views</small>` : ''}</div></div></div>${tabs([['home'], ['search'], ['plus'], ['heart'], ['ctc']], 0)}</div>`;
      // LinkedIn for iOS: the post in the feed, opened in full.
      return `<div class="n-app n-lf"><div class="n-lf-top">${av(nm, ph, 'sm')}<span class="n-lf-s">${ic('search')}Search</span>${ic('chat')}</div><div class="n-scroll"><div class="n-lf-p">
        <div class="n-lf-a">${av(nm, ph)}<div><b>${esc(nm)}</b> <small class="n-lf-you">· You</small>${/adithya/i.test(nm) ? '<small>Founder at Tantra</small>' : ''}<small>${esc(ago)} · ${ic('globe')}</small></div><span class="n-sp"></span>${ic('dots')}</div>
        <div class="n-body">${txt}</div>${media(M)}${imp ? `<div class="n-lf-in">${ic('stats')}<b>${esc(imp)} impressions</b><span>View analytics</span></div>` : ''}
        <div class="n-lf-ac"><span>${ic('like')}Like</span><span>${ic('cmt')}Comment</span><span>${ic('rpst')}Repost</span><span>${ic('send')}Send</span></div></div></div>
        ${tabs([['home', 'Home'], ['play', 'Video'], ['ppl', 'My Network'], ['bell', 'Notifications'], ['job', 'Jobs']], 0)}</div>`;
    },
  };
  function phone(pv, sender) {
    const f = SCREENS[pv.kind] || SCREENS.sms, dark = pv.kind === 'call';
    return `<div class="ip n-${esc(pv.kind || 'sms')}"><div class="ip-scr${dark ? ' dk' : ''}">${sbar(dark)}${f(pv, sender)}<span class="n-home"></span></div></div>`;
  }
  function templatesHtml(x) {
    return tplGroups(x).map(g => `<h4>${esc(g.title)}</h4><p class="mu sm">${esc(g.sub)}</p>${g.steps.map(st => `<h5 class="tsb-h">${esc(st.title)} · ${esc(st.ch)}${st.when ? ' · ' + esc(st.when) : ''} · ${st.vars.length} variation${st.vars.length === 1 ? '' : 's'}</h5>
      <div class="phones">${st.vars.map((va, i) => `<figure class="pf${va.best ? ' win' : ''}">${phone(va.pv, va.sender)}<figcaption>${va.best ? '<span class="wb">Best</span>' : ''}${va.draft ? '<span class="wb dr">Draft</span>' : ''}<b>Variation ${i + 1}: ${esc(va.label)}</b><small>${esc(va.sub || '')}</small>${va.kp ? `<span class="pf-k">${va.kp.map(k => `<span><em>${esc(k[0])}</em>${esc(k[1])}</span>`).join('')}</span>` : ''}${va.note ? `<small>${esc(va.note)}</small>` : ''}</figcaption></figure>`).join('')}</div>`).join('')}`).join('');
  }

  // ---------------------------------------------------------------- hover card
  const tip = () => $('#tip');
  function versionsHtml(v, max, noHead) {
    if (!v || !v.rows.length) return '';
    const rows = v.rows.slice(0, max || v.rows.length);
    return `<div class="vv">${noHead ? '' : `<b class="vh">${esc(v.what)} · ${v.rows.length}</b>`}<table class="vt"><thead><tr><th></th>${v.cols.map((c, i) => `<th class="${i === v.rank ? 'rk' : ''}">${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.best ? 'win' : ''}"><td>${r.best ? '<span class="wb">Best</span>' : ''}${esc(r.name)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</td>${r.vals.map((x, i) => `<td class="${i === v.rank ? 'rk' : ''}">${esc(vfmt(x, (v.cols[i] || [])[1]))}</td>`).join('')}</tr>`).join('')}</tbody></table>${v.rows.length > rows.length ? `<small class="mu">${v.rows.length - rows.length} more in the detail</small>` : ''}</div>`;
  }
  function showTip(el) {
    const x = TILES[el.dataset.t]; if (!x || x.nc) return;
    const rows = [...(x.kpis || []).map(k => [k[1], fmt(k[0], k[2], x.cur)]), ...(x.hover || [])].slice(0, (x.versions || []).some(v => v && v.rows.length) ? 9 : 18)
      .map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}${r[2] ? ' ' + chip(r[2]) : ''}</td></tr>`).join('');
    tip().innerHTML = `<div class="tp-h">${logo(x.logo, 'xs')}<b>${esc(x.title)}</b>${x.pill || ''}</div>${x.why ? `<p>${esc(x.why)}</p>` : ''}<table>${rows}</table>${(x.versions || []).filter(Boolean).slice(0, 1).map(v => versionsHtml(v, 5)).join('')}<small class="mu">Click for the full detail${nTemplates(x) ? ' and every template as people see it' : ''}</small>`;
    tip().classList.add('on');
    const r = el.getBoundingClientRect(), tw = tip().offsetWidth, th = tip().offsetHeight;
    let left = r.right + 12; if (left + tw > innerWidth - 8) left = r.left - tw - 12; if (left < 8) left = Math.max(8, Math.min(innerWidth - tw - 8, r.left));
    let top = r.top; if (top + th > innerHeight - 8) top = Math.max(58, innerHeight - th - 8);
    tip().style.left = left + 'px'; tip().style.top = top + 'px';
    document.querySelectorAll('#wires path').forEach(p => p.classList.toggle('hl', p.dataset.f === x.id || p.dataset.t === x.id || p.dataset.f === `c:${x.stage}:${x.col}` || p.dataset.t === `c:${x.stage}:${x.col}`));
  }
  function hideTip() { const tp = tip(); if (tp) tp.classList.remove('on'); document.querySelectorAll('#wires path.hl').forEach(p => p.classList.remove('hl')); }

  // ---------------------------------------------------------------- drawers
  function drawer(html) { hideTip(); $('#drawer').innerHTML = `<button class="x" id="dx" aria-label="Close">×</button>${html}`; $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); $('#drawer').scrollTop = 0; $('#dx').focus(); const tm = $('#drawer [data-tm-mount]'); if (tm && window.TrafficMinutes) window.TrafficMinutes.mount(tm, { session: M.webinar && M.webinar !== 'all' ? M.webinar : null }); }
  const head = (x, sub) => `<span class="cp-badge ${x.state === 'done' ? 'ok' : 'no'}">${x.state === 'done' ? '✓ Live' : x.nc ? '✕ Setup left' : '✕ To do'}</span><div class="dh">${logo(x.logo, 'mid')}<h3>${esc(x.title)}</h3></div>${sub ? `<div class="dsub">${esc(sub)}</div>` : ''}${x.why ? `<div class="cp-why">${esc(x.why)}</div>` : ''}${x.id ? metricsHtml(x, true) + numsHtml(x) : ''}${x.id ? accountsHtml(x, true) : sendersHtml(x.senders, null, x.sendersLabel)}`;
  const boxes = rows => `<div class="kbs">${rows.map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${esc(r[1])}</b>${r[2] ? chip(r[2]) : ''}</div>`).join('')}</div>`;
  const kv = rows => `<table class="cp-tbl kv">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}${r[2] ? ' ' + chip(r[2]) : ''}</td></tr>`).join('')}</table>`;
  const li = items => `<ul class="cp-li">${items.map(i => `<li class="${i.state === 'done' ? 'ok' : 'no'}"><i></i><span>${esc(i.name)}<small>${esc(i.note || '')}</small></span></li>`).join('')}</ul>`;
  const onChip = c => `<span class="pl ${c.on ? (c.state === 'stalled' ? 'st' : 'on') : c.state === 'done' ? 'dn' : 'off'}">${c.on ? (c.state === 'stalled' ? 'Stalled' : 'On') : c.state === 'done' ? 'Done' : 'Off'}</span>`;
  const tags = (a, max) => { a = a || []; const sh = a.slice(0, max || a.length); return sh.map(x => `<span class="tg2">${esc(x)}</span>`).join('') + (a.length > sh.length ? `<span class="tg2 more">+${a.length - sh.length}</span>` : ''); };
  const linksBlock = x => { const ls = [...(x.inbound || []).map(i => linkChip(i.url, [i.from, i.clicks != null ? full(i.clicks) + ' clicks' : ''].filter(Boolean).join(' · '), i.short)), ...(x.links || []).map(l => linkChip(l.url, l.note, l.short))];
    return ls.length ? `<h4>Tracked links (click to copy)</h4><div class="lks big">${ls.join('')}</div>` : ''; };
  const versionsFull = x => templatesHtml(x) + (x.versions || []).filter(v => v && v.rows.length).map(v => `<h4>${esc(v.what)}: numbers (${v.rows.length}), best first</h4>${v.note ? `<p class="mu sm">${esc(v.note)}</p>` : ''}<div class="cp-scroll">${versionsHtml(v, 0, true)}</div>`).join('');

  function openTile(id, toTemplates) {
    const x = TILES[id]; if (!x) return;
    const addBrand = () => { const b = brandHtml(x, true), d = $('#drawer'); if (b && d && !d.querySelector('.brd')) d.insertAdjacentHTML('beforeend', b); };
    if (x.detail && !toTemplates) { const r = x.detail(x); addBrand(); return r; }
    const n = (M.model.nodes || []).find(z => z.id === x.node) || {};
    drawer(head(x, n.sub) + (toTemplates ? versionsFull(x) : '') + `${linksBlock(x)}${toTemplates ? '' : versionsFull(x)}${(n.list || []).length ? `<h4>Details</h4>${li(n.list)}` : ''}`);
    addBrand();
  }
  function openRevenue() {
    const { T, E, m } = ctx(); const re = (m.kpi || {}).revenue_equation; if (!re) return;
    const st = Object.fromEntries((re.steps || []).map(s => [s.short, s]));
    const live = { R: T.reg, SUR: (E.live || {}).rate, BR: (E.booked || {}).rate, CR: (E.bought || {}).rate, ACV: offerAcv() }; const CUR = 'USD', closed = Math.max(T.revenue || 0, (ctx().PAY || {}).usd || 0);
    let proj = 1; const parts = ['R', 'SUR', 'BR', 'CR', 'ACV'].map(k => {
      const s = st[k] || {}; const lv = live[k]; const v = lv != null && (k === 'R' || k === 'ACV' || lv > 0) ? lv : s.used; const usedBench = v !== lv;
      proj *= v || 0; const vd = k === 'R' || k === 'ACV' ? null : verdictOf(lv, s.bench);
      return `<div class="eqt ${vd || ''}"><span>${esc(named(k, s.name))}</span><b>${esc(fmt(v, k === 'R' ? null : k === 'ACV' ? 'money' : 'pct', CUR))}</b><small>${k === 'ACV' ? (offerPick() === 'mix' ? 'average of the three club offers' : esc(offerName()) + ' price') : (usedBench ? 'benchmark, nothing measured yet' : 'measured') + (s.bench ? ' · benchmark ' + esc(benchTxt(s.bench)) : '')}</small></div>`;
    }).join('<i>×</i>');
    drawer(`<div class="dh">${logo('money', 'mid')}<h3>Revenue method</h3></div><div class="cp-why">${esc(named('REV'))} = ${['R', 'SUR', 'BR', 'CR', 'ACV'].map(k => esc(named(k, (st[k] || {}).name))).join(' × ')}</div>${TILES.pl_board ? metricsHtml(TILES.pl_board, true) : ''}
      <div class="eqv">${parts}<i>=</i><div class="eqt res"><span>${esc(named('REV'))}, projected</span><b>${esc(fmt(proj, 'money', CUR))}</b><small>${esc(fmt(closed, 'money', CUR))} closed so far</small></div></div>
      <h4>Every step</h4>${kv((re.steps || []).filter(s => s.short !== 'REV').map(s => [named(s.short, s.name), s.short === 'ACV' ? fmt(live.ACV, 'money', CUR) : fmt(s.used, s.short === 'R' ? null : 'pct', CUR) + (s.projected ? ' (benchmark)' : '')]))}`);
  }
  function detailTargeting(x) {
    const { P } = ctx();
    const icps = (P.icps || []).map(i => `<details class="icp"><summary>${onChip({ on: i.active })}<b>${esc(i.name)}</b><small>fit ${esc(i.min_score)}+ · ${i.titles.length} titles</small></summary><dl class="crit"><dt>Seniority</dt><dd>${tags(i.seniority)}</dd><dt>Functions</dt><dd>${tags(i.functions)}</dd><dt>Company size</dt><dd>${tags(i.sizes)}</dd><dt>Countries</dt><dd>${tags(i.geos)}</dd><dt>Industries</dt><dd>${tags(i.industries, 10)}</dd><dt>Titles</dt><dd>${tags(i.titles, 14)}</dd><dt>Headline words</dt><dd>${tags(i.keywords)}</dd><dt>Keep out</dt><dd>${tags(i.exclude)}</dd></dl></details>`).join('');
    const lists = (P.lists || []).map(l => `<tr><td class="wr">${esc(l.name)}<small>${esc(l.label)}</small></td><td>${full(l.count)}</td><td>${esc(dshort(l.created))}</td></tr>`).join('');
    drawer(head(x) + `<h4>Target personas</h4><div class="icps">${icps}</div><p class="sm">How many prospects on the master list fit each persona: <a href="#" data-open="pr_lists">Prospect list</a>.</p>`);
  }
  let LFILT = 'all', LCH = 'all';
  function detailLists(x) {
    const { P } = ctx(); const L = (P.lists || []).map(l => ({ ...l, fresh: !(l.used_by || []).length }));
    const pass = l => (LFILT === 'all' || (LFILT === 'fresh' ? l.fresh : !l.fresh)) && (LCH === 'all' || l.channel === LCH);
    const shown = L.filter(pass).sort((a, b) => String(b.created).localeCompare(String(a.created)));
    const seg = (v, cur, key, label, n) => `<button type="button" class="sb${cur === v ? ' on' : ''}" data-${key}="${v}" aria-pressed="${cur === v}">${esc(label)} (${n})</button>`;
    const chs = [...new Set(L.map(l => l.channel))];
    const fams = (P.families || []).map(f => `<tr><td class="wr">${esc(f.label)}</td><td>${full(f.lists)}</td><td>${full(f.people)}</td></tr>`).join('');
    drawer(head(x) + `<h4>Lists by family</h4><div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Family</th><th>Lists</th><th>People</th></tr></thead><tbody>${fams}</tbody></table></div>
      <h4>Every list</h4><div class="segs" role="group" aria-label="Which lists">${seg('all', LFILT, 'lfilt', 'All', L.length)}${seg('fresh', LFILT, 'lfilt', 'Not used yet', L.filter(l => l.fresh).length)}${seg('used', LFILT, 'lfilt', 'Used by a campaign', L.filter(l => !l.fresh).length)}</div>
      <div class="segs" role="group" aria-label="Which channel">${seg('all', LCH, 'lch', 'Every channel', L.length)}${chs.map(c => seg(c, LCH, 'lch', c === 'calendar' ? 'Calendar' : c === 'linkedin' ? 'LinkedIn' : c, L.filter(l => l.channel === c).length)).join('')}</div>
      <div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>List</th><th>People</th><th>Created</th><th>Used by</th></tr></thead><tbody>${shown.map(l => `<tr><td class="wr">${esc(l.name)}<small>${esc(l.label)}</small></td><td>${full(l.count)}</td><td>${esc(dshort(l.created))}</td><td class="wr">${l.fresh ? '<span class="pl off">Not used yet</span>' : `${(l.used_by || []).length} campaign${(l.used_by || []).length > 1 ? 's' : ''}<small>${esc((l.used_by || []).slice(0, 2).join(', '))}</small>`}</td></tr>`).join('') || '<tr><td colspan="4" class="mu">No list matches</td></tr>'}</tbody></table></div>
      ${P.lists && P.lists.length && !L.some(l => l.channel === 'linkedin' && !l.fresh) ? '<p class="mu sm">LinkedIn lists show "Not used yet" because the main app links lists to calendar campaigns only; LinkedIn campaigns read their prospects straight from these lists.</p>' : ''}`);
  }
  function detailContent(x) {
    const { C } = ctx(); const ct = C.content || {}, tr = ct.traffic || {}; const pubs = (C.channels && C.channels.list) || [];
    drawer(head(x) + versionsFull(x) + `<h4>Last 90 days</h4>${kv([['Posts made', full((ct.totals || {}).posts)], ['Published', full((ct.totals || {}).published)], ['Failed', full((ct.totals || {}).failed)], ['Taken down on the network since (not counted)', full((ct.totals || {}).removed || 0)], ['Impressions', full((ct.totals || {}).impressions)], ['Engagements', full((ct.totals || {}).engagements)], ['Engagement rate', (ct.totals || {}).rate || '0%'], ['Visits to our pages', full(tr.visits)], ['Link clicks', full(tr.clicks)], ['Sign-ups', full(tr.signups)]])}
      <h4>By network</h4>${kv((ct.networks || []).map(n => [n.network, `${n.posts} posts · ${full(n.impressions || 0)} impressions${n.rate ? ' · ' + n.rate : ''}`, null]))}
      <h4>By account</h4>${kv((ct.profiles || []).map(p => [`${p.network}: ${person(p.name)}`, `${p.posts} posts${p.impressions != null ? ' · ' + full(p.impressions) + ' impressions' : ''}${p.note ? ' · ' + p.note : ''}`]))}
      <h4>Where the traffic went</h4>${kv((tr.links || []).map(l => [l.to, `${full(l.clicks)} clicks from ${l.network}`]))}${linksBlock(x)}
      ${pubs.some(p => /adi suja/i.test(p.name)) ? '<p class="mu sm">Some social profiles still show the name "Adi Suja". Rename them to Adithya Murali on the network.</p>' : ''}`);
  }
  function detailLane(id, list) {
    const x = TILES['ln_' + id]; const l = ctx().L[id];
    const steps = l.steps.map((s, i) => `<details class="stp ${s.state === 'done' ? 'ok' : 'no'}"${i < 2 ? ' open' : ''}><summary><i></i><b>${i + 1}. ${esc(s.title)}</b><small>${esc(s.sub || '')}</small></summary>
      ${(s.kpis || []).length ? kv(s.kpis.map(k => [k[1], fmt(k[0], k[2]), k[3] ? verdictOf(k[0], k[3]) : null])) : ''}${s.why ? `<p class="sw2">${esc(s.why)}</p>` : ''}${(s.branches || []).length ? li(s.branches.map(b => ({ name: `${b.title}: ${full(b.n)}`, state: b.state, note: b.note }))) : ''}${(s.list || []).length ? li(s.list.slice(0, 60)) : ''}</details>`).join('');
    const camp = list.length ? `<h4>Campaigns (${list.length})</h4><div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>State</th><th>Campaign</th><th>Sent</th><th>Yes</th><th>Registrations</th><th>Starts</th></tr></thead><tbody>${list.map(c => `<tr><td>${onChip(c)}</td><td class="wr">${esc(c.name)}<small>${esc(c.state_words)}${c.event ? ' · "' + esc(c.event) + '"' : ''}${c.utm ? ' · utm_content=' + esc(c.utm) : ''}${c.landing ? ' · ' + esc(shortUrl(c.landing)) : ''}</small></td><td>${c.sent == null ? '0' : full(c.sent)}${c.queued ? `<small>${full(c.queued)} queued</small>` : ''}</td><td>${c.yes != null ? full((c.yes || 0) + (c.maybe || 0)) : full(c.replied)}</td><td>${c.reg == null ? '0' : full(c.reg)}</td><td>${esc(dshort(c.scheduledAt || c.created || c.last))}</td></tr>`).join('')}</tbody></table></div>` : '';
    drawer(head(x || { title: l.title, logo: 'unknown', state: 'todo' }, l.link ? 'Link: ' + l.link : '') + `${x ? linksBlock(x) + versionsFull(x) : ''}<h4>The flow, step by step</h4>${steps}${camp}`);
  }
  function detailHost(host) {
    const x = TILES['h_' + host]; const { TR, AN } = ctx();
    const h = (TR.hosts || []).find(z => z.host === host) || { ev: {}, pages: {}, src: {} }; const cf = (TR.cf || []).find(z => z.host === host); const g = (TR.ga || []).find(z => z.host === host) || {}; const an = AN[host] || {};
    const ga = an.ga || {}, cl = an.clarity;
    drawer(head(x, 'https://' + host) + `${linksBlock(x)}<h4>Visits per minute, every landing page and combined</h4><div data-tm-mount></div><h4>Visits by people (Tantra tracking)</h4>${kv(Object.entries(h.ev).map(([k, v]) => [k.replace(/_/g, ' '), full(v)]))}
      <h4>Google Analytics 4 ${esc(an.ga_id || '')}</h4>${ga.all ? kv([['Sessions since 1 Nov', full(ga.all.sessions)], ['Users', full(ga.all.activeUsers)], ['Page views', full(ga.all.screenPageViews)], ['Engagement rate', pct(ga.all.engagementRate)], ['Average session', fmt(ga.all.averageSessionDuration, 'sec')], ['Key events', full(ga.all.keyEvents)], ['Sessions in the last 7 days', full((ga.week || {}).sessions)], ...((ga.sources || []).map(s => [`Sessions from ${s.source}`, full(s.sessions)]))]) : `<p class="mu sm">${esc(an.ga_error || 'Tag live since 5 Dec; numbers appear as visits come in.')}</p>`}
      <h4>Microsoft Clarity ${esc(an.clarity_id || '')}</h4>${cl ? kv([['Sessions (last 3 days)', full(cl.sessions)], ['Bot sessions left out', full(cl.bot_sessions)], ['Users', full(cl.users)], ['Average scroll depth', Math.round(cl.scroll_depth || 0) + '%'], ['Active time', fmt(cl.active_time, 'sec')], ['Sessions with rage clicks', pct((cl.rage_click_pct || 0) / 100)], ['Sessions with dead clicks', pct((cl.dead_click_pct || 0) / 100)], ['Sessions that bounced back fast', pct((cl.quick_back_pct || 0) / 100)], ['Read at', dshort(an.clarity_at)]]) + `<p class="sm"><a href="https://clarity.microsoft.com/projects/view/${esc(an.clarity_id)}/heatmaps" target="_blank" rel="noopener">Open the heatmaps and recordings</a></p>` : `<p class="mu sm">${esc(an.clarity_error || 'Recording since 5 Dec; numbers appear as visits come in.')}</p>`}
      <h4>Raw page loads (Cloudflare)</h4>${kv([['HTML page loads, including link scanners and previews', full(cf ? cf.views : 0)], ['Visits by Cloudflare\'s count (sampled)', full(cf ? cf.visits : 0)]])}
      <h4>Landing visits by source</h4>${kv(Object.entries(h.src).sort((a, b) => b[1] - a[1]).map(([s, n]) => [s, full(n)]))}
      ${versionsFull(x)}
      <h4>Tags on the page</h4>${kv([['Tantra tracking (t.js)', g.tantra ? 'on' : 'not found', g.tantra ? 'above' : 'below'], ['Google Analytics 4', g.ga4 || 'not installed', g.ga4 ? 'above' : 'below'], ['Microsoft Clarity', g.clarity || 'not installed', g.clarity ? 'above' : 'below']])}`);
  }
  function detailMatrix(x) {
    const { SQ } = ctx();
    drawer(head(x) + versionsFull(x) + SQ.map(s => `<details class="icp"><summary>${onChip({ on: s.status === 'active', state: s.status === 'active' ? '' : 'off' })}<b>${esc(s.name)}</b><small>${esc(s.pipeline)} board · ${s.steps.length} steps · ${esc(s.status)}</small></summary>
      <table class="cp-tbl dmt"><thead><tr><th>Step</th><th>Sent</th><th>Failed</th><th>Clicks</th></tr></thead><tbody>${s.steps.map(st => `<tr><td class="wr"><b>${st.n}. ${esc(st.channel)}</b>${st.subject ? ': ' + esc(st.subject) : ''}<small>${esc((st.text || '').slice(0, 200))}${st.wait ? ' · wait ' + esc(st.wait) : ''}</small></td><td>${full(st.sent)}</td><td>${full(st.failed)}</td><td>${full(st.clicks)}</td></tr>`).join('')}</tbody></table></details>`).join(''));
  }
  // ---------------------------------------------------------------- the registration form: bot check and thank-you links (19 Dec 2026)
  const BOT_WHY = { blocked: 'Blocked by an ad blocker or company network', timeout: 'Too slow to load', error: 'Failed to load in the browser', not_ticked: 'Not ticked before sending',
    failed: 'Cloudflare said it failed', verify_error: 'Cloudflare could not be reached to verify', missing: 'No check sent with the form' };
  const TY_CTA = [['thank_you_join', 'Personal join link'], ['thank_you_calendar_google', 'Add to Google Calendar'], ['thank_you_calendar_apple', 'Add to Apple Calendar'],
    ['thank_you_calendar_outlook', 'Add to Outlook'], ['thank_you_whatsapp', 'WhatsApp group'], ['thank_you_community', 'Community']];
  const BOT_NOTE = 'Since 19 Dec every sign-up is saved, even when the bot check is blocked.';
  const formHover = F => F ? [['Bot check passed', full(F.passed)], ['Saved without the check', full(F.unverified)], ['Held for review', full(F.held)]] : [];
  function detailForm(x) {
    const F = ctx().m.form, n = (M.model.nodes || []).find(z => z.id === x.node) || {};
    const rest = `${linksBlock(x)}${versionsFull(x)}${(n.list || []).length ? `<h4>Details</h4>${li(n.list)}` : ''}`;
    if (!F) return drawer(head(x, n.sub) + `<h4>Bot check</h4><p class="mu sm">The registration log could not be read on this build.</p>` + rest);
    const rs = Object.entries(F.reasons || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const C = F.clicks, cl = C ? TY_CTA.map(([k, l]) => [l, full(C[k])]) : null;
    const S = (F.sessions || []).filter(s => s.total).slice().reverse();
    const ses = S.length ? `<h4>Bot check per session</h4><div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Session</th><th>Sign-ups</th><th>Passed</th><th>Saved without the check</th><th>Held for review</th><th>Before the check was logged</th></tr></thead><tbody>${S.map(s => `<tr><td>${esc(s.label)}</td><td>${full(s.total)}</td><td>${full(s.passed)}</td><td>${full(s.unverified)}</td><td>${full(s.held)}</td><td>${full(s.not_logged)}</td></tr>`).join('')}</tbody></table></div>` : '';
    drawer(head(x, n.sub) + `<h4>Bot check${ONE() ? ', ' + esc(WL()) + ' webinar' : ''}</h4><p class="mu sm">${esc(BOT_NOTE)}</p>
      ${boxes([['Sign-ups', full(F.total)], ['Passed', full(F.passed)], ['Saved without the check', full(F.unverified)], ['Held for review', full(F.held)], ['Before the check was logged', full(F.not_logged)]])}
      ${rs.length ? `<h4>Saved without the check, by reason</h4>${kv(rs.map(([k, v]) => [BOT_WHY[k] || k, full(v)]))}` : ''}
      ${F.held ? `<h4>Held for review</h4>${kv([['Filled the hidden field (honeypot)', full(F.held_honeypot)], ['Too many from one network in 10 minutes', full(F.held_rate)], ['Sent from outside our pages', full(F.held_origin)], ['Too many unverified in 10 minutes overall', full(F.held_flood)], ['Phone already used by 2 unverified sign-ups today', full(F.held_phone)]].filter((r, i) => F['held_' + ['honeypot', 'rate', 'origin', 'flood', 'phone'][i]]))}<p class="mu sm">Held sign-ups are saved but not sent to WebinarJam or the CRM until a person releases them.</p>` : ''}
      ${F.not_logged ? `<p class="mu sm">Before the check was logged: sign-ups from before 19 Dec. The old form let only people who passed through.</p>` : ''}
      <h4>Thank-you page links clicked</h4>${cl ? kv(cl) + `<p class="mu sm">Clicks since ${esc(dd2(F.clicks_since))}, counted by Tantra tracking for visitors who accepted cookies.</p>` : '<p class="mu sm">The clicks could not be read on this build.</p>'}${ONE() ? '' : ses}${rest}`);
  }
  const dd2 = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
  // ---------------------------------------------------------------- the WebinarJam room: pick the webinar, see every session, watch minutes
  const CRM_INT = 'https://usetantra.com/funnels/pf_9e439686a47f4938917a?tab=integrations&connect=WebinarJam';
  let WJW = null, WJBUSY = false, WJMSG = '', SFILT = 'held';
  const dday = d => d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : 'No date';
  const dtime = d => d ? new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'No date';
  async function loadWebinars(force) {
    if ((WJW && !force) || WJBUSY) return; WJBUSY = true;
    try { const r = await fetch('/api/control/room/webinars', { credentials: 'same-origin' }); const j = await r.json(); WJW = r.ok ? (j.webinars || []) : { error: j.error || j._err || 'WebinarJam did not answer' }; }
    catch (e) { WJW = { error: 'WebinarJam did not answer' }; }
    WJBUSY = false; if ($('#drawer').classList.contains('on') && $('#drawer .rmx')) detailRoom(TILES.cv_att, true);
  }
  function detailRoom(x, keep) {
    const R = ctx().ROOM || {}, rm = R.room || {}, all = R.sessions || [], AT = M.model.attendance && !M.model.attendance.error ? M.model.attendance : null;
    if (rm.api_key_saved && !WJW) loadWebinars();
    const list = Array.isArray(WJW) ? WJW : [], cur = list.find(w => String(w.webinar_id) === String(rm.webinar_id));
    const sel = `<select id="wjsel" aria-label="Webinar this funnel runs on"${WJBUSY ? ' disabled' : ''}>${!list.length ? `<option>${WJBUSY || !WJW ? 'Loading webinars from WebinarJam…' : esc(rm.webinar_name || 'Webinar ' + (rm.webinar_id || ''))}</option>` : ''}${list.map(w => `<option value="${esc(w.webinar_id)}"${String(w.webinar_id) === String(rm.webinar_id) ? ' selected' : ''}>${esc(w.name)}${w.title && w.title !== w.name ? ' · ' + esc(w.title) : ''}</option>`).join('')}</select>`;
    const up = cur ? (cur.sessions || []).filter(s => s.starts_at) : [];
    const shown = all.filter(s => SFILT === 'all' ? true : SFILT === 'next' ? s.next : !s.next);
    const flt = ['held', 'next', 'all'].map(k => `<button type="button" class="sb${SFILT === k ? ' on' : ''}" data-sfilt="${k}" aria-pressed="${SFILT === k}">${{ held: 'Held', next: 'Upcoming', all: 'All' }[k]} (${all.filter(s => k === 'all' ? true : k === 'next' ? s.next : !s.next).length})</button>`).join('');
    const rows = shown.map(s => s.held === false ? `<tr class="nx"><td class="wr"><b>${esc(dday(s.date))}</b>${s.next ? '<small>next session</small>' : ''}</td><td>${full(s.registered)}</td><td colspan="5" class="up">${s.live ? 'Live now' : 'Not held yet'}</td><td>${s.source === 'webinarjam' ? 'WebinarJam' : 'CRM'}</td></tr>` : `<tr><td class="wr"><b>${esc(dday(s.date))}</b></td><td>${full(s.registered)}</td><td>${full(s.attended)}${unsynced(s)}</td><td>${s.show_up == null ? '0%' : pct(s.show_up)}</td><td>${full(s.left_early)}</td><td>${full(s.replay)}</td><td>${full(s.calls_booked)}</td><td>${s.source === 'webinarjam' ? 'WebinarJam' : 'CRM'}</td></tr>`).join('');
    const st = rm.live_error === 'key_refused' ? 'WebinarJam refused the saved key' : WJW && WJW.error ? WJW.error : '';
    drawer(head(x) + `<div class="rmx">
      <h4>Webinar this funnel runs on</h4>${rm.api_key_saved ? `<div class="rmx-p">${sel}<button type="button" class="sb" id="wjrel"${WJBUSY ? ' disabled' : ''}>${WJBUSY ? 'Loading…' : 'Reload list'}</button></div>` : `<p class="sm">WebinarJam is not connected. Save its API key on <a href="${CRM_INT}" target="_blank" rel="noopener">the funnel's Integrations tab in the CRM</a> (WebinarJam: your name at the top right, Advanced, API), then come back here.</p>`}
      ${WJMSG ? `<p class="rmx-m">${esc(WJMSG)}</p>` : ''}${st ? `<p class="rmx-m no">${esc(st)}</p>` : ''}
      ${up.length ? `<h4>Upcoming sessions in WebinarJam (${up.length})</h4><div class="rmx-up">${up.slice(0, 8).map(s => `<span class="tg2">${esc(dtime(s.starts_at))}</span>`).join('')}</div>` : ''}
      ${AT ? `<h4>Live attendance from WebinarJam, every session</h4>${boxes([['Registered in WebinarJam', full(AT.registered)], ['Attended live', full(AT.attended)], ['Show-up rate', pct(AT.registered ? AT.attended / AT.registered : null)], ['Watched the replay', full(AT.replay)], ['Missed it', full(AT.missed)], ['Average watch time', AT.avg_min == null ? '0 min' : AT.avg_min + ' min'], ['Median watch time', AT.median_min == null ? '0 min' : AT.median_min + ' min'], ['Attendees with a watch time', full(AT.with_minutes)]])}
        <div class="rmx-bands">${AT.bands.map(([l, n]) => `<div><span>${esc(l)}</span><i style="--w:${AT.with_minutes ? Math.round(n / AT.with_minutes * 100) : 0}%"></i><b>${full(n)}</b></div>`).join('')}</div>` : M.model.attendance && M.model.attendance.error ? `<p class="mu sm">Attendance read: ${esc(M.model.attendance.error)}</p>` : ''}
      ${all.length ? `<h4>Every session</h4><div class="segs" role="group" aria-label="Which sessions">${flt}</div><div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>Session</th><th>Registered</th><th>Live</th><th>Show-up</th><th>Left early</th><th>Replay</th><th>Calls</th><th>From</th></tr></thead><tbody>${rows || '<tr><td colspan="8" class="mu">No sessions here</td></tr>'}</tbody></table></div>` : ''}</div>`);
    if (keep) $('#drawer').scrollTop = 0;
  }
  async function pickWebinar(id) {
    WJMSG = 'Saving and reading the sessions from WebinarJam…'; detailRoom(TILES.cv_att);
    try { const r = await fetch('/api/control/room/webinar', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ webinar_id: id }) }); const j = await r.json();
      WJMSG = r.ok ? `Now reading ${j.name || 'the webinar'}${j.sessions != null ? ': ' + j.sessions + ' sessions listed' : ''}.` : (j.error || 'Not saved');
      if (r.ok) { M = await api('/api/control' + q()); render(); }
    } catch (e) { WJMSG = 'Not saved: the CRM did not answer'; }
    detailRoom(TILES.cv_att);
  }
  // ---------------------------------------------------------------- the club offers: which one the plan uses, checkouts, payments by provider
  function detailOffers(x) {
    const pk = offerPick(), P = ctx().PAY, d$ = v => '$' + Math.round(v).toLocaleString('en-US'), avg = Math.round(OFFERS.reduce((s, o) => s + o.usd, 0) / OFFERS.length);
    const opt = (k, name, v, url) => `<div class="ofx${pk === k ? ' on' : ''}"><button type="button" data-offer="${k}" aria-pressed="${pk === k}"><b>${esc(name)}</b><span>${d$(v)}</span><small>${pk === k ? 'The plan uses this' : 'Use for the plan'}</small></button>${url ? `<div class="ofx-l"><a href="${esc(url)}" target="_blank" rel="noopener">Open checkout ↗</a><button type="button" class="ofx-c" data-copy="${esc(url)}">Copy link</button></div>` : '<p class="mu sm">Average of the three</p>'}</div>`;
    const pays = (P.list || []).filter(p => p.kind === 'payment').map(p => [`${p.provider}${p.plan ? ' · ' + p.plan : ''}`, `${d$(p.v)} · ${dshort(p.at)}`]);
    drawer(head(x) + `<h4>The offer the targets plan on</h4><div class="ofxs">${OFFERS.map(o => opt(o.key, o.name, o.usd, o.url)).join('')}${opt('mix', 'Mix of all three', avg, null)}</div>
      <h4>Club payments, last 6 months</h4>${boxes([['Razorpay payments', full(P.by.razorpay ? P.by.razorpay.n : 0)], ['Razorpay collected', d$(P.by.razorpay ? P.by.razorpay.usd : 0)], ['Infinity payments', full(P.by.infinity ? P.by.infinity.n : 0)], ['Infinity collected', d$(P.by.infinity ? P.by.infinity.usd : 0)], ['Collected in all', d$(P.usd)]])}
      ${pays.length ? `<h4>Every payment</h4>${kv(pays)}` : '<p class="mu sm">No club payment recorded yet. Test payments and refunds of tests are left out.</p>'}`);
  }
  function openStage(key) {
    const s = ctx().KS[key]; if (!s) return;
    drawer(`<div class="dh">${logo('tantra', 'mid')}<h3>${esc(s.title)}</h3></div>${s.metric ? `<div class="cp-why">${typeof s.metric === 'object' ? boxes([[`${s.metric.name} (${s.metric.short}), the stage's headline KPI`, fmt(s.metric.value, s.metric.unit === 'rate' ? 'pct' : s.metric.unit === 'money' ? 'money' : null), s.metric.verdict]]) + `<small>${esc(s.metric.source || '')}</small>` : `<code>${esc(s.metric)}</code>`}${(s.lines || []).map(l => `<div>${esc(typeof l === 'string' ? l : (l.result ? l.result + ' = ' + l.formula : l.text || ''))}</div>`).join('')}</div>` : ''}
      <h4>Every KPI of this stage (${s.terms.length})</h4><div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>KPI</th><th>Value</th><th>Benchmark</th><th>Verdict</th></tr></thead><tbody>${s.terms.map(t => `<tr><td class="wr"><b>${esc(t.name)}</b> (${esc(t.short)})<small>${esc(t.source || '')}</small></td><td>${esc(fmt(t.value, t.unit === 'rate' ? 'pct' : t.unit === 'money' ? 'money' : null))}</td><td class="wr">${esc(benchTxt(t.bench))}</td><td>${chip(t.verdict)}</td></tr>`).join('')}</tbody></table></div>
      ${(s.boxes || []).length ? `<h4>Measurement boxes</h4>${li(s.boxes.map(b => ({ name: b.title, state: b.wired ? 'done' : 'todo', note: (b.metrics || []).map(m => `${m.label}: ${m.value == null ? 0 : m.value}`).join(' · ') + (b.reason ? ' · ' + b.reason : '') })))}` : ''}${ONE() ? '<p class="mu sm">These come from the CRM for all webinars together.</p>' : ''}`);
  }
  function close() { $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); }

  // ---------------------------------------------------------------- events
  async function copy(el) {
    const v = el.dataset.copy; try { await navigator.clipboard.writeText(v); } catch (e) { const ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    el.classList.add('done'); const b = el.querySelector('.cpy-b'); if (b) b.textContent = 'Copied'; setTimeout(() => { el.classList.remove('done'); if (b) b.textContent = 'Copy'; }, 1400);
  }
  document.addEventListener('click', e => {
    const cm = e.target.closest('[data-compose]'); if (cm) { e.preventDefault(); e.stopPropagation(); window.open(CRMD + encodeURIComponent(cm.dataset.compose) + '?compose=1', '_blank', 'noopener'); return; }
    if (e.target.closest('.crmb a.cb-card')) { e.stopPropagation(); return; }
    const km = e.target.closest('[data-kmore]'); if (km) { e.stopPropagation(); KMORE[km.dataset.kmore] = (KMORE[km.dataset.kmore] || 40) + 40; const el = $('#kbcols'); if (el) el.innerHTML = kanbanCols(); return; }
    const cs = e.target.closest('[data-costs]'); if (cs) { e.stopPropagation(); return openCosts(); }
    const cd = e.target.closest('[data-cdel]'); if (cd) { e.stopPropagation(); return saveCost({ key: cd.dataset.cdel, remove: true }); }
    if (e.target.closest('.kbd, .cst-d, a.acx')) return;
    const cp = e.target.closest('.cpy'); if (cp) { e.preventDefault(); e.stopPropagation(); return copy(cp); }
    const oc = e.target.closest('.ofx-c'); if (oc) { const t = oc.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => {}).finally(() => { oc.classList.add('done'); oc.textContent = 'Copied'; setTimeout(() => { oc.classList.remove('done'); oc.textContent = 'Copy link'; }, 1400); }); return; }
    const lf = e.target.closest('[data-lfilt]'); if (lf) { LFILT = lf.dataset.lfilt; return detailLists(TILES.pr_lists); }
    const lc = e.target.closest('[data-lch]'); if (lc) { LCH = lc.dataset.lch; return detailLists(TILES.pr_lists); }
    const of = e.target.closest('[data-offer]'); if (of) { try { localStorage.setItem('cp-offer', of.dataset.offer); } catch (x) {} render(); return detailOffers(TILES.pl_board); }
    const sf = e.target.closest('[data-sfilt]'); if (sf) { SFILT = sf.dataset.sfilt; return detailRoom(TILES.cv_att); }
    if (e.target.closest('#wjrel')) { WJW = null; return loadWebinars(true).then(() => detailRoom(TILES.cv_att)); }
    const gm = e.target.closest('.gm'); if (gm) { MODE = gm.dataset.gmode; for (const k in TMODE) delete TMODE[k]; try { localStorage.setItem('cp-view', MODE); } catch (x) {} return render(); }
    const sg = e.target.closest('.sg'); if (sg) { e.stopPropagation(); TMODE[sg.dataset.for] = sg.dataset.mode; return retile(sg.dataset.for); }
    const tn = e.target.closest('.tpn'); if (tn) { e.stopPropagation(); const id = tn.dataset.for, k = tn.dataset.k, st = tplStepOf(TILES[id], k), n = st ? st.vars.length : 1, key = id + '|' + k; TPLI[key] = ((TPLI[key] || 0) + +tn.dataset.d + n) % n; return retile(id); }
    const lt = e.target.closest('.ltab'); if (lt) { e.stopPropagation(); LTAB[lt.dataset.for] = lt.dataset.tab; return retile(lt.dataset.for); }
    const ln = e.target.closest('.lk-new'); if (ln) { e.stopPropagation(); LFORM[ln.dataset.for] = true; retile(ln.dataset.for); const f = document.querySelector(`.lkf[data-for="${CSS.escape(ln.dataset.for)}"] select`); if (f) f.focus(); return; }
    const lx = e.target.closest('.lk-x'); if (lx) { e.stopPropagation(); LFORM[lx.dataset.for] = false; return retile(lx.dataset.for); }
    if (e.target.closest('#grid .tl .sec details, #grid .tl .lkf, #grid .tl summary, .goal')) return;
    const a = e.target.closest('a[data-w]'); if (a) { e.preventDefault(); return load(a.dataset.w); }
    const tp = e.target.closest('.tpl'); if (tp) { e.stopPropagation(); return openTile(tp.dataset.tpl, true); }
    const t = e.target.closest('.tl'); if (t && !e.target.closest('#drawer')) return openTile(t.dataset.t);
    const op = e.target.closest('[data-open]'); if (op) { e.preventDefault(); return openTile(op.dataset.open); }
    const r = e.target.closest('.rb'); if (r) return openStage(r.dataset.stage);
    const sh = e.target.closest('[data-sxh]'); if (sh && !e.target.closest('.rt, a')) { const k = sh.dataset.sxh; if (SHUT.has(k)) SHUT.delete(k); else SHUT.add(k); try { localStorage.setItem('cp-fold2', JSON.stringify([...SHUT])); } catch (x) {}
      const open = !SHUT.has(k); sh.classList.toggle('shut', !open); const b = sh.querySelector('.sx'); if (b) { b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} this stage`); b.lastChild.textContent = open ? 'Collapse' : 'Expand'; }
      const bd = document.querySelector(`.stb[data-stb="${CSS.escape(k)}"]`); if (bd) bd.classList.toggle('col', !open); goSignal(open ? k : null); return redraw(); }
    const fa = e.target.closest('[data-fold]'); if (fa) { SHUT.clear(); if (fa.dataset.fold === 'all') ALLST.forEach(k => SHUT.add(k)); try { localStorage.setItem('cp-fold2', JSON.stringify([...SHUT])); } catch (x) {} return render(); }
    const cmb = e.target.closest('#cmode'); if (cmb) { COMPACT = !COMPACT; try { localStorage.setItem('cp-compact', COMPACT ? '1' : '0'); } catch (x) {} return render(); }
    if (e.target.closest('#revm')) return openRevenue();
    if (e.target.closest('#alerts')) return drawer(`<h3>Alerts</h3>${li((M.model.alerts || []).map(x => ({ name: x.title, state: 'todo', note: (x.fix || '') + (x.url ? ' ' + x.url : '') })))}`);
    if (e.target.closest('#dx') || e.target.id === 'scrim') return close();
  });
  document.addEventListener('submit', async e => {
    const cf = e.target.closest('.cfx'); if (cf) { e.preventDefault(); const fd = Object.fromEntries(new FormData(cf).entries()), b = cf.querySelector('[type=submit]'); if (b) { b.disabled = true; b.textContent = 'Saving…'; }
      const body = cf.dataset.cost ? { key: cf.dataset.cost } : { label: (fd.label || '').trim(), at: fd.at }; if ('unit' in fd) body.unit = fd.unit.trim(); if ('monthly' in fd) body.monthly = fd.monthly.trim();
      return saveCost(body); }
    const f = e.target.closest('.lkf'); if (!f) return; e.preventDefault();
    const id = f.dataset.for, fd = Object.fromEntries(new FormData(f).entries()), msg = f.querySelector('.lkf-m'), btn = f.querySelector('[type=submit]');
    const body = { channel: fd.channel }; if (fd.page_id) body.page_id = fd.page_id; else body.destination = (fd.destination || '').trim();
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'code']) if ((fd[k] || '').trim()) body[k] = fd[k].trim();
    btn.disabled = true; msg.className = 'lkf-m'; msg.textContent = 'Creating…';
    try {
      const r = await api('/api/control/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const l = r.link || {}, short = l.short_url || l.short || (l.link && l.link.short_url), opens = l.opens || l.destination || (l.link && l.link.opens);
      (MADE[id] = MADE[id] || []).unshift({ url: opens || short, short, note: 'Just created · ' + body.channel, clicks: 0, people: 0, counted: true });
      LFORM[id] = false; retile(id);
    } catch (err) { msg.className = 'lkf-m no'; msg.textContent = err.message; btn.disabled = false; }
  });
  document.addEventListener('change', e => { if (e.target.id === 'wjsel' && e.target.value) return pickWebinar(e.target.value); });
  document.addEventListener('change', e => { const id = e.target.id;
    if (id === 'kpl') { BPL = e.target.value; KOWN = ''; for (const k in KMORE) delete KMORE[k]; reboard(); } else if (id === 'kown') { KOWN = e.target.value; reboard(); }
    else if (id === 'kout') { KOUT = e.target.value; reboard(); } else if (id === 'kgrp') { KF = e.target.value; reboard(); } });
  let kt; document.addEventListener('input', e => { if (e.target.id === 'ksearch') { KQ = e.target.value; clearTimeout(kt); kt = setTimeout(() => { const el = $('#kbcols'); if (el) el.innerHTML = kanbanCols(); }, 150); } });
  document.addEventListener('change', e => { if (e.target.id === 'goal') { const v = +String(e.target.value).replace(/[^0-9.]/g, ''); if (v > 0) { try { localStorage.setItem('cp-goal', String(v)); } catch (x) {} render(); } } });
  let ht;
  document.addEventListener('mouseover', e => { if (e.target.closest('.cpy,.tpl')) { clearTimeout(ht); return hideTip(); } const t = e.target.closest('#grid .tl'); if (t && e.target.closest('.tl-h,.tl-logo')) { clearTimeout(ht); ht = setTimeout(() => showTip(t), 140); } else if (t) { clearTimeout(ht); hideTip(); } });
  document.addEventListener('mouseout', e => { const t = e.target.closest('#grid .tl'); if (t && !t.contains(e.relatedTarget)) { clearTimeout(ht); hideTip(); } });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { close(); hideTip(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.cpy')) { e.preventDefault(); copy(e.target.closest('.cpy')); }
    else if (e.key === 'Enter' && e.target.matches('.tl')) openTile(e.target.dataset.t);
    else if (e.key === 'Enter' && e.target.id === 'goal') e.target.blur();
  });
  window.addEventListener('scroll', hideTip, { passive: true });
  document.addEventListener('scroll', e => { if (e.target.id === 'map') hideTip(); }, { passive: true, capture: true });
  $('#mode').addEventListener('click', () => { const d = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = d; try { localStorage.setItem('td-mode', d); } catch (x) {} requestAnimationFrame(draw); });
  $('#refresh').addEventListener('click', async () => {
    const b = $('#refresh'); b.disabled = true; b.textContent = 'Refreshing…';
    try { M = await api('/api/control/refresh' + q(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); render(); loadLeads(); loadBoards(); } catch (err) { alert(err.message); }
    b.disabled = false; b.textContent = 'Refresh';
  });
  let rt; const redraw = () => { clearTimeout(rt); rt = setTimeout(draw, 80); };
  window.addEventListener('resize', redraw);
  async function load(w) {
    W = w || 'all'; const sel = $('#webinar'); sel.disabled = true;
    try { M = await api('/api/control' + q()); render(); history.replaceState(null, '', location.pathname + q() + location.hash); } catch (err) { alert(err.message); }
    sel.disabled = false;
  }
  $('#webinar').addEventListener('change', e => load(e.target.value));
  loadLeads(); loadBoards();
  api('/api/control' + q()).then(b => { M = b; render(); if (document.fonts) document.fonts.ready.then(draw); setTimeout(draw, 600); })
    .catch(err => { $('#app').innerHTML = `<p class="cp-load">Could not load the Control Panel: ${esc(err.message)}</p>`; });
})();
