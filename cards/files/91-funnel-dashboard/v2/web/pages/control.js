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
  const pct = v => { if (v == null || isNaN(v)) return '·'; const x = v * 100; return (x === 0 ? '0' : x < 0.1 ? x.toFixed(2) : x < 10 ? x.toFixed(1) : x.toFixed(0)) + '%'; };
  const big = v => { const a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e4 ? Math.round(v / 1e3) + 'k' : Math.round(v).toLocaleString('en-GB'); };
  const NC = 'Not configured';
  const fmt = (v, kind, cur) => {
    if (v == null || v === '') return NC;
    if (typeof v === 'string') return v;
    if (kind === 'pct') return pct(v);
    if (kind === 'money') return CUR(cur) + big(v);
    if (kind === 'minutes') return v + ' min';
    if (kind === 'sec') return v >= 60 ? Math.floor(v / 60) + ' min ' + Math.round(v % 60) + ' s' : Math.round(v) + ' s';
    return big(v);
  };
  const full = v => (v == null ? '·' : Math.round(v).toLocaleString('en-GB'));
  const rate = (a, b) => (b ? a / b : null);
  const ago = iso => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
  const VERD = { above: ['Above benchmark', 'ok'], within: ['Within benchmark', 'vi'], below: ['Below benchmark', 'no'], unmeasured: ['Not measured', 'mu'] };
  const verdictOf = (v, b) => (v == null || !b ? null : v < b.low ? 'below' : v > b.high ? 'above' : 'within');
  const chip = vd => { const x = VERD[vd] || VERD.unmeasured; return `<span class="vd ${x[1]}">${x[0]}</span>`; };
  const benchTxt = b => b ? `${pct(b.low)} low, ${pct(b.typical)} typical, ${pct(b.high)} high` : '·';
  const dshort = iso => iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '·';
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
    zoom: { mask: '/brands/zoom.svg', bg: 'linear-gradient(160deg,#4d86ff,#0b5cff 55%,#0842b8)' },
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
  const PILL = { on: ['On', 'on'], off: ['Off', 'off'], stalled: ['Stalled', 'st'], done: ['Live', 'on'], todo: ['To do', 'off'], na: [NC, 'off'], partial: ['Partly', 'st'] };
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
    else if (TERMS.AWM && !TERMS.AWM.value) put('conversion', 'AWM', null, null, 'watch minutes not read from the room yet: open the WebinarJam room node');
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
    return { m, L, N, E, KS, TERMS, S, CH, P, C, LK, SQ, AN, PAY, ROOM, RH: m.reg_hosts || {}, T: m.totals || {}, T4: ONE() ? (m.totals || {}) : L4.T, N4: ONE() ? 1 : L4.n, TR: m.traffic || { hosts: [], cf: [], ga: [], events: {}, bySource: {} } };
  }
  const camps = (P, fam) => (P.calendar || []).filter(c => fam === 'cold' ? c.temp === 'cold' : c.family === fam);
  const onCount = list => list.filter(c => c.on).length;
  const campPill = list => { const on = onCount(list), st = list.filter(c => c.state === 'stalled').length; return st ? pill('stalled', `${st} stalled`) : on ? pill('on', `${on} on`) : list.length ? pill('done', 'All sent') : pill('off'); };
  // which stage a sequence serves: the webinar board is nurture, the sales board is the deal pipeline, long-term nurture is growth
  const seqStage = s => /nurture|reschedule|closed lost|52|attended|missed|replay|survey|purchased|nudge/i.test(s.name) ? 6 : s.pipeline === 'sales' ? 5 : 3;
  const MSG = st => st.channel !== 'slack' && st.channel !== 'task'; // slack alerts and rep tasks are not messages to people

  // ---------------------------------------------------------------- versions (templates, titles, messages, posts), ranked
  function calVersions(list, by) {
    const g = {};
    for (const c of list) {
      const k = by === 'title' ? (c.event || '(no title)') : (c.body || '(no text)').slice(0, 140);
      const x = g[k] = g[k] || { title: c.event || '', body: c.body || '', starts: c.starts, n: 0, sent: 0, yes: 0, reg: 0, live: 0, booked: 0, codes: new Set(), sessions: new Set(), landing: c.landing };
      x.n++; x.sent += c.sent || 0; x.yes += (c.yes || 0) + (c.maybe || 0); x.reg += c.reg || 0; x.live += c.live || 0; x.booked += c.booked || 0;
      if (c.code) x.codes.add(c.code.toUpperCase()); if (c.session) x.sessions.add(c.session);
    }
    const rows = Object.values(g).map(x => ({ name: by === 'title' ? x.title : `"${x.body.slice(0, 90)}…"`, pv: { kind: 'calendar', subject: x.title, text: x.body, when: x.starts, link: x.landing },
      sub: `${x.n} campaigns · ${[...x.sessions].join(', ')} · waves ${[...x.codes].slice(0, 8).join(' ')}`,
      vals: [x.sent, rate(x.yes, x.sent), x.reg, x.sent ? x.reg / x.sent * 1000 : null, x.live, x.booked] }));
    return { what: by === 'title' ? 'Invite titles' : 'Invite texts', cols: [['Invites sent'], ['Answered yes or maybe', 'pct'], ['Registrations'], ['Registrations per 1,000 invites', 'dec'], ['Attended live'], ['Calls booked']], rows, rank: 3, min: r => r.vals[0] >= 1000,
      note: 'Registrations, live attendees and calls are shared across the campaigns of a wave by invites sent.' };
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
      note: 'Opens are not tracked on these sends; clicks come from the funnel\'s tracked links per sequence step.' };
  }
  function postVersions(top, net) {
    const rows = (top || []).filter(p => !net || (p.network || '').toLowerCase() === net).map(p => ({ name: `"${p.snippet.slice(0, 90)}…"`, pv: { kind: 'post', text: p.text || p.snippet, avatar: p.avatar || null, media: p.media || [], account: person(p.account), net: (p.network || '').toLowerCase(), at: p.at, impressions: p.impressions, engagements: p.engagements }, sub: `${person(p.account)} · ${p.network} · ${dshort(p.at)}`, link: p.link, vals: [p.impressions, p.engagements, rate(p.engagements, p.impressions)] }));
    return { what: 'Posts', cols: [['Impressions'], ['Engagements'], ['Engagement rate', 'pct']], rows, rank: 1, min: r => r.vals[0] != null };
  }
  function seqVersions(SQ) {
    return { what: 'Sequences', cols: [['Steps'], ['Sent'], ['Failed'], ['Link clicks'], ['Click rate', 'pct']],
      rows: SQ.map(s => { const ms = s.steps.filter(MSG), sent = ms.reduce((a, x) => a + x.sent, 0), cl = ms.reduce((a, x) => a + x.clicks, 0); return { name: s.name, sub: `${s.status} · ${s.pipeline} board · ${[...new Set(s.steps.map(x => x.channel))].join(', ')}`, vals: [s.steps.length, sent, s.steps.reduce((a, x) => a + x.failed, 0), cl, rate(cl, sent)] }; }),
      rank: 3, min: r => r.vals[1] >= 20 };
  }
  function pageVersions(h) { return { what: 'Pages on this host', cols: [['Page views by people']], rows: Object.entries(h.pages || {}).sort((a, b) => b[1] - a[1]).map(([p, n]) => ({ name: p, vals: [n] })), rank: 0, min: () => true }; }
  function ranked(v) { if (!v || !v.rows.length) return null; const ok = v.rows.filter(v.min || (() => true)); const key = r => (r.vals[v.rank] == null ? -1 : r.vals[v.rank]); const rows = [...v.rows].sort((a, b) => key(b) - key(a)); const best = ok.length > 1 ? ok.reduce((a, b) => key(b) > key(a) ? b : a) : null; rows.forEach(r => { r.best = r === best; }); return { ...v, rows }; }
  const vfmt = (v, k) => v == null ? '·' : k === 'pct' ? pct(v) : k === 'dec' ? (Math.round(v * 100) / 100).toLocaleString('en-GB') : full(v);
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
    const laneSteps = l => (l.steps || []).flatMap(s => (s.kpis || []).map(k => [`${s.title}: ${k[1]}`, fmt(k[0], k[2]), k[3] ? verdictOf(k[0], k[3]) : null]));
    const notConfigured = (stage, col, title, lg, why) => add({ id: `nc_${stage}_${col}_${title.replace(/\W+/g, '')}`, stage, col, logo: lg, title, pill: pill('na'), state: 'todo', nc: true, kpis: [], why });

    // ---- Stage 1 Traffic generation
    const icps = (P.icps || []).filter(i => i.active);
    add({ id: 'tgt', stage: 1, span: true, logo: 'target', title: 'Who we target', pill: pill(icps.length ? 'on' : 'off', `${icps.length} personas`), state: icps.length ? 'done' : 'todo',
      kpis: [[icps.length, 'Target personas'], [new Set(icps.flatMap(i => i.geos)).size, 'Countries covered'], [new Set(icps.flatMap(i => i.titles.map(t => t.toLowerCase()))).size, 'Job titles targeted']],
      personas: icps, hover: [],
      why: 'The ideal customer profiles every prospect is scored against, and the lists built from them', detail: detailTargeting });

    { const PL = P.lists || [], ppl = PL.reduce((s, l) => s + (l.count || 0), 0), calL = PL.filter(l => l.channel === 'calendar' && l.temp === 'cold');
      const fresh = calL.filter(l => !(l.used_by || []).length), freshN = fresh.reduce((s, l) => s + (l.count || 0), 0);
      add({ id: 'pr_lists', stage: 1, span: true, logo: 'lists', title: 'Prospect lists', pill: pill(PL.length ? (freshN ? 'on' : 'partial') : 'off', freshN ? `${full(freshN)} not invited yet` : 'Every cold list used'), state: PL.length ? 'done' : 'todo',
        kpis: [[PL.length, 'Prospect lists'], [ppl, 'Prospects on the lists'], [freshN, 'On cold calendar lists not invited yet']],
        plists: PL.map(l => ({ ...l, res: (c.m.list_res || {})[l.name] || null })), hover: [],
        why: 'Every list built from the target personas, which campaigns used it, and the fresh people left for the next waves', detail: detailLists }); }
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
    if (!laneTile('cold_email', 'email', 'gmail', null, 'Emails sent')) { const x = notConfigured(1, 'email', 'Cold email', 'gmail', 'No cold email campaign yet.'); x.domains = []; }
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
      hover: [['Posts made (90 days)', full(ctt.posts)], ['Published', full(ctt.published)], ['Failed', full(ctt.failed)], ['Engagements', full(ctt.engagements)], ['Engagement rate', ctt.rate || '·'], ['Visits to our pages', full(ctr.visits)],
        ...(ctr.by_network || []).map(n => [`From ${n.network}`, `${full(n.visits)} visits · ${full(n.clicks)} clicks · ${full(n.signups)} sign-ups`])],
      links: (ctr.links || []).slice(0, 4).map(x => ({ url: 'https://' + x.to, note: `${full(x.clicks)} clicks from ${x.network}` })),
      why: 'Posts published from the CRM Content engine, how they did, and the traffic they sent to our pages. 90 days.', versions: [ranked(postVersions(ct.top))], detail: detailContent });
    for (const k of ['linkedin', 'x', 'threads', 'instagram', 'facebook', 'youtube', 'bluesky']) {
      const n = (ct.networks || []).find(x => x.key === k) || {}; const tr = (ctr.by_network || []).find(x => x.network_key === k || (x.network || '').toLowerCase() === k) || {};
      const accs = pubs.filter(p => p.key === k); const prof = (ct.profiles || []).filter(p => p.key === k);
      if (!accs.length) { notConfigured(1, 'social', NET[k], k, `No ${NET[k]} account is connected in the Content engine.`); continue; }
      const tracked = n.impressions != null;
      add({ id: 'net_' + k, stage: 1, col: 'social', logo: k, title: NET[k], pill: tracked ? pill(accs.every(x => x.connected) ? 'on' : 'partial', `${n.posts || 0} posts`) : pill('na', 'Tracking not configured'), state: tracked && accs.every(x => x.connected) ? 'done' : 'todo',
        kpis: [[n.posts || 0, 'Posts (90 days)'], [n.impressions, 'Impressions'], [tr.clicks != null ? tr.clicks : null, 'Clicks to our pages']],
        senders: accs.map(p => ({ name: p.name, addr: p.username ? '@' + p.username : p.network, state: p.connected ? 'done' : 'todo', net: k })), sendersLabel: 'Posting as',
        hover: prof.map(p => [person(p.name) + (p.username ? ' @' + p.username : ''), `${p.posts} posts · ${p.impressions == null ? 'impressions not read' : full(p.impressions) + ' impressions'}${p.note ? ' · ' + p.note : ''}`, p.connected ? null : 'below']),
        warn: tracked ? [] : [`${NET[k]} posts are published, but their impressions and clicks are not read back yet`],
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
        { k: 'ga4', name: 'Google Analytics 4', range: gw ? (gw.first ? `${rng(gw.first, gw.last)} · GA4 live since ${dd(gw.live_since)}` : gw.live_since ? `Nothing in this window: GA4 went live ${dd(gw.live_since)}` : 'No GA4 data from this page yet') : (an.ga_error || 'not read yet'), ...tagNote('ga4', x => x.ga4),
          cells: gw && !gw.first ? [['Sessions', gw.live_since ? 'not live yet' : 'no data yet'], ['Form starts', '·'], ['Sign-ups', '·']] : gw ? [['Sessions', gw.sessions], ['Engaged sessions', gw.engaged], ['Form starts (form_start)', gw.form_start], ['Sign-ups (generate_lead)', gw.generate_lead]] : [['Sessions', null], ['Form starts', null], ['Sign-ups', null]] },
        { k: 'clarity', name: 'Microsoft Clarity', range: cl ? `${rng(clFrom, clAt)} · Clarity only gives the last 3 days${to && clFrom > to ? ', so this is after the picked webinar' : ''}` : (an.clarity_error || 'not read yet'), ...tagNote('clarity', x => x.clarity),
          cells: cl ? [['Sessions by people', Math.max(0, (cl.sessions || 0) - (cl.bot_sessions || 0))], ['Form starts', 'not measured'], ['Sign-ups (reached thank-you)', cl.by_url ? cl.sign_ups : 'next read']] : [['Sessions', null], ['Form starts', 'not measured'], ['Sign-ups', null]] },
        { k: 'cloudflare', name: 'Cloudflare', range: cf ? `${rng(later(from, W.cf_since), to)} · read since ${dd(W.cf_since)}` : 'not read', note: 'Requests for the page, mostly email link scanners: not visits',
          cells: [['Page requests', cf ? cf.views : null], ['Form starts', 'not measured'], ['Sign-ups', 'not measured']] },
      ].concat(host === COLD || /sellwithtantra/.test(host) ? [{ k: 'tantra', name: 'Registration log', range: rng(later(from, '2026-11-01'), to), cells: [['Sign-ups saved', RHn]], log: true }]
        : [{ k: 'tantra', name: 'CRM registrations', range: 'Sign-ups on this page go straight into the CRM webinar board', cells: [['In this log', 'not here']], log: true }]);
    }
    const hostTile = (host, flow, note) => {
      const h = H[host] || { ev: {}, pages: {}, src: {} }, cf = CF[host], g = TAG[host] || {}, an = AN[host] || {};
      const ga = an.ga && an.ga.all, cl = an.clarity;
      const old = /sellwithtantra/.test(host);
      const inl = []; for (const x of t) for (const lk of [...(x.links || [])]) if (hostOf(lk.url) === host) inl.push({ url: lk.url, from: x.title });
      const people = h.ev.landing_page_viewed || 0;
      return add({ id: 'h_' + host, stage: 2, row: 'land', flow, logo: 'web', title: host, pill: old ? pill('stalled', 'Blocklisted, retired') : pill(people ? 'on' : 'na', people ? 'Live' : 'No visits yet'), state: old ? 'todo' : 'done',
        inbound: inl, kpis: [[people, 'Visits by people (Tantra tracking)'], [h.ev.form_started || 0, 'Form starts (Tantra tracking)'], [host === COLD || /sellwithtantra/.test(host) ? (c.RH[host] || {}).n || 0 : null, host === COLD || /sellwithtantra/.test(host) ? 'Sign-ups (registration log)' : 'Sign-ups (in the CRM board, not split by page)']],
        traffic: old ? null : trackerRows(host, h, g, an, cf, c),
        hover: [['Page views by people (Tantra tracking)', full(h.ev.page_viewed || 0)], ['Scrolled the page', full(h.ev.scroll_depth || 0)], ['Form starts per landing visit', people ? pct((h.ev.form_started || 0) / people) : '·'],
          ...(ga ? [['GA4 engagement rate (since GA4 went live)', pct(ga.engagementRate)], ['GA4 average session (since GA4 went live)', fmt(ga.averageSessionDuration, 'sec')]] : []),
          ...(cl ? [['Clarity sessions (3 days)', full(cl.sessions)], ['Clarity average scroll depth', Math.round(cl.scroll_depth || 0) + '%'], ['Rage clicks', pct((cl.rage_click_pct || 0) / 100)], ['Dead clicks', pct((cl.dead_click_pct || 0) / 100)]] : []),
          
          ...Object.entries(h.src).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([s, n]) => [`Visits from ${s}`, full(n)])],
        why: note, versions: [ranked(pageVersions(h))], detail: () => detailHost(host) });
    };
    hostTile(COLD, 'cold', 'Cold traffic flow: the page every calendar invite links to');
    hostTile('webinar.sellwithtantra.com', 'cold', 'Old host, used until 15 Nov. On the Spamhaus DBL: never link it again');
    hostTile('webinar.jointantra.com', 'warm', 'Warm traffic flow: the funnel pages (registration, thank you, replay, plans)');
    hostTile('hello.jointantra.com', 'warm', 'Warm traffic flow: the second funnel on its own host');
    add({ id: 'rg_rsvp', stage: 2, row: 'reg', flow: 'cold', logo: 'rsvp', title: 'Calendar RSVP sign-up', pill: pill('on', 'Auto-register on'), state: 'done', kpis: [[a.rsvp, 'Registered by RSVP'], [a.yes, 'Answered yes or maybe'], [rate(a.rsvp, a.yes), 'Yes to registered', 'pct']], hover: [['Yes rate, cold invites', pct(term('YMR'))], ['Yes rate, warm re-invites', pct(term('YMRW'))]], why: (N.rg_rsvp || {}).why, node: 'rg_rsvp' });
    add({ id: 'rg_page', stage: 2, row: 'reg', flow: 'warm', logo: 'form', title: 'Landing page form', pill: pill('on'), state: 'done', kpis: [[a.page, 'Registered on a page'], [fh('form_started'), 'Form starts'], [rate(a.page, fh('form_started')), 'Form completion rate', 'pct']], hover: [], why: (N.rg_page || {}).why, node: 'rg_page' });
    add({ id: 'rg_wj', stage: 2, row: 'reg', flow: 'warm', logo: 'wj', title: 'WebinarJam registration', pill: pill((N.rg_wj || {}).state === 'done' ? 'on' : 'off'), state: (N.rg_wj || {}).state, kpis: [[a.direct, 'Straight into the room'], [a.reg, 'In the room'], [rate(a.direct, a.reg), 'Share direct', 'pct']], hover: [], why: (N.rg_wj || {}).why, node: 'rg_wj' });
    const ut = L.untagged; if (ut) add({ id: 'ln_untagged', stage: 2, row: 'reg', flow: 'warm', logo: 'unknown', title: ut.title, pill: pill('st', 'No source tag'), state: 'todo', kpis: [[(ut.agg || {}).reg, 'Registrations'], [(ut.agg || {}).live, 'Attended live'], [(ut.agg || {}).booked, 'Calls booked']], hover: laneSteps(ut), why: ut.sub, detail: () => detailLane('untagged', []) });
    add({ id: 'rg_crm', stage: 2, row: 'crm', span: true, logo: 'tantra', title: 'CRM webinar board', pill: pill('on'), state: 'done', kpis: [[a.reg, 'Registrations'], [(E.reg || {}).rate, 'Registered of people reached', 'pct'], [a.upcoming, 'Registered for upcoming sessions']], hover: [], why: 'Every registrant becomes a deal with session, source and links', node: 'rg_crm' });

    // ---- Stage 3 nurture, 5 deal pipeline follow-ups, 6 growth: one box per channel, from the sequences that use it
    const chIds = (k, net) => ids(CH[k]).map(s => ({ ...s, net }));
    const seqBox = (stage, col, ch, lg, title, kp, extra) => {
      const v = ranked(stepVersions(SQ, ch, stage)); const steps = v ? v.rows : [];
      const sent = steps.reduce((s, r) => s + (r.vals[0] || 0), 0), failed = steps.reduce((s, r) => s + (r.vals[1] || 0), 0), clicks = steps.reduce((s, r) => s + (r.vals[3] || 0), 0);
      const seqs = [...new Set(SQ.filter(s => seqStage(s) === stage && s.steps.some(x => x.channel === ch)).map(s => s.name))];
      const on = SQ.filter(s => seqStage(s) === stage && s.status === 'active' && s.steps.some(x => x.channel === ch)).length;
      if (!steps.length && !(extra && extra.keep)) return notConfigured(stage, col, title, lg, `No ${CHN[ch] || ch} step in any ${stage === 3 ? 'pre-session webinar' : stage === 5 ? 'sales' : 'post-session or long-term nurture'} sequence.`);
      return add({ id: `sq${stage}_${col}`, stage, col, logo: lg, title, pill: steps.length ? pill(on ? 'on' : 'off', `${on} of ${seqs.length} sequences on`) : pill('na'), state: on ? 'done' : 'todo',
        kpis: typeof kp === 'function' ? kp({ sent, failed, clicks }) : kp || [[sent, 'Messages sent'], [rate(failed, sent + failed), 'Failure rate', 'pct'], [clicks, 'Link clicks']],
        hover: seqs.length ? [['Sequences sending on this channel', `${seqs.length} · ${seqs.join('; ')}`]] : [], versions: [v], why: `${CHN[ch] || ch} steps of ${seqs.length} sequence${seqs.length === 1 ? '' : 's'}: ${seqs.join('; ')}`, detail: null, ...(extra || {}) });
    };
    const stepRe = { 3: /webinar/i, 5: /^(?!.*webinar)/i, 6: /nurture|reschedule|attended|missed|replay|survey/i };
    const emailIds = chIds('reminder', 'gmail'); const remDom = (S.domains || []).filter(d => d.roles.includes('reminder') || d.roles.includes('service'));
    seqBox(3, 'email', 'email', 'gmail', 'Reminder emails', s => [[s.sent, 'Reminder emails sent'], [term('REOR'), 'Open rate', 'pct'], [rate(s.clicks, s.sent), 'Link click rate', 'pct']], { senders: emailIds, domains: remDom, links: chLinks(LK, 'Email', stepRe[3]), node: 'nu_email' });
    add({ id: 'nu_wjm', stage: 3, col: 'email', logo: 'wj', title: 'WebinarJam room emails', pill: pill((N.nu_wjm || {}).state === 'done' ? 'on' : 'off'), state: (N.nu_wjm || {}).state, kpis: [[null, 'Room emails sent'], [null, 'Open rate'], [(CH.webinarjam || {}).done, 'Senders ready']], senders: chIds('webinarjam', 'gmail'), domains: (S.domains || []).filter(d => d.roles.includes('webinarjam')), hover: [], why: (N.nu_wjm || {}).why, node: 'nu_wjm' });
    seqBox(3, 'wa', 'whatsapp', 'whatsapp', 'WhatsApp reminders', s => [[s.sent, 'Messages sent'], [term('WRR'), 'Read rate', 'pct'], [rate(s.clicks, s.sent), 'Link click rate', 'pct']], { senders: chIds('whatsapp', 'whatsapp'), links: chLinks(LK, 'WhatsApp', stepRe[3]) });
    seqBox(3, 'sms', 'sms', 'sms', 'SMS reminders', s => [[s.sent, 'Texts sent'], [rate(s.sent, s.sent + s.failed), 'Delivery rate (SMS only)', 'pct'], [rate(s.clicks, s.sent), 'Link click rate', 'pct']], { senders: chIds('sms', 'sms'), links: chLinks(LK, 'SMS', stepRe[3]) });
    seqBox(3, 'call', 'call', 'phone', 'AI reminder calls', [[null, 'Calls made'], [term('CAR'), 'Answer rate', 'pct'], [(CH.calls || {}).done, 'Numbers ready']], { senders: chIds('calls', 'phone'), keep: true });
    const act = SQ.filter(r => r.status === 'active').length;
    add({ id: 'seq', stage: 3, span: true, logo: 'seq', title: 'Every follow-up sequence', pill: pill(act === SQ.length ? 'on' : 'partial', `${act} of ${SQ.length} on`), state: act === SQ.length ? 'done' : 'todo',
      kpis: [[act, 'Sequences on'], [SQ.length - act, 'Paused or draft'], [SQ.reduce((s, r) => s + r.steps.filter(MSG).reduce((x, y) => x + y.sent, 0), 0), 'Messages sent to people']],
      hover: [], why: 'Every sequence on the webinar and sales boards, with what each step sent', versions: [ranked(seqVersions(SQ))], detail: detailMatrix });

    // ---- Stage 4 Conversion
    const live = E.live || {}, bk = E.booked || {};
    const nodeTile = (id, stage, lg, kpis, extra) => { const n = N[id] || {}; return add({ id, stage, span: true, logo: lg, title: n.title || id, pill: pill(n.state === 'done' ? 'on' : 'off'), state: n.state, kpis: kpis || (n.metrics || []).slice(0, 3).map(x => [x[0], x[1].replace(/^\w/, ch => ch.toUpperCase()), x[2]]), hover: (n.metrics || []).map(x => [x[1], fmt(x[0], x[2], n.currency)]), why: n.why, node: id, cur: n.currency, ...(extra || {}) }); };
    add({ id: 'cv_live', stage: 4, span: true, logo: 'zoom', title: 'Live session', pill: pill(a.live ? 'on' : 'off'), state: (N.cv_live || {}).state, kpis: [[a.live, 'Attended live'], [live.rate, named('SUR'), 'pct'], [a.due, 'Registered for held sessions']], hover: [['Benchmark', benchTxt(live.bench)], ['Verdict', (VERD[verdictOf(live.rate, live.bench)] || VERD.unmeasured)[0]], ['Missed', full(a.missed)], [named('AWM'), term('AWM') ? fmt(term('AWM'), 'minutes') : 'Not measured yet'], ...(m.sessionRows || []).filter(r => r.held).map(r => [`Show-up ${new Date(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, `${pct(r.show_up)} · ${full(r.attended)} of ${full(r.reg)}`])], why: (N.cv_live || {}).why, node: 'cv_live' });
    add({ id: 'cv_replay', stage: 4, span: true, logo: 'replay', title: 'Replay', pill: pill(a.replay ? 'on' : 'off'), state: a.replay ? 'done' : 'todo', kpis: [[a.replay, 'Watched the replay'], [a.missed, 'Missed the live session'], [rate(a.replay, a.missed), named('RWR'), 'pct']], hover: [['Of everyone registered', pct(rate(a.replay, a.due))]], why: 'People who watched the replay instead of the live session', node: 'cv_live' });
    { const AT0 = m.attendance && !m.attendance.error ? m.attendance : null, R0 = c.ROOM, rm = (R0 && R0.room) || {}, ss = ((R0 && R0.sessions) || []).filter(x => !x.next), wj = ss.filter(x => x.source === 'webinarjam');
      const ok = rm.api_key_saved && rm.webinar_id, last = ss.reduce((l, x) => !l || String(x.date) > String(l.date) ? x : l, null), dd = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      add({ id: 'cv_att', stage: 4, span: true, logo: 'wj', title: 'WebinarJam room', pill: pill(ok ? 'on' : 'off', ok ? (rm.webinar_name || 'Webinar picked') : rm.api_key_saved ? 'Pick the webinar' : 'Not connected'), state: ok ? 'done' : 'todo',
        kpis: [[AT0 ? AT0.attended : ss.length ? ss.reduce((a, x) => a + x.attended, 0) : null, 'Attended live'], [term('AWM'), named('AWM'), 'minutes'], [AT0 ? AT0.replay : null, 'Watched the replay']],
        hover: ss.map(x => [dd(x.date), `${full(x.registered)} registered · ${full(x.attended)} live · ${full(x.left_early)} left early · ${full(x.replay)} replay${x.avg_watch != null ? ' · ' + x.avg_watch + ' min watched' : ''}`]),
        warn: ok && rm.live_error ? [rm.live_error === 'key_refused' ? 'WebinarJam refused the saved key: paste it again' : 'WebinarJam did not answer on the last read'] : [],
        why: ok ? `Read straight from WebinarJam${last ? ', last session ' + dd(last.date) : ''}. Open to switch the webinar and see every session` : rm.api_key_saved ? 'WebinarJam is connected: open this node and pick the webinar this funnel runs on' : 'Save the WebinarJam API key in the CRM to read attendance and watch minutes per session', detail: detailRoom }); }
    add({ id: 'cv_book', stage: 4, span: true, logo: 'book', title: 'Strategy call booking', pill: pill((N.cv_book || {}).state === 'done' ? 'on' : 'off'), state: (N.cv_book || {}).state, kpis: [[a.booked, 'Calls booked'], [bk.rate, named('BR'), 'pct'], [term('LBR'), named('LBR'), 'pct']], hover: [['Benchmark', benchTxt(bk.bench)], ['Surveys done', full(a.survey)]], why: (N.cv_book || {}).why, node: 'cv_book' });
    nodeTile('cv_buy', 4, 'cart'); nodeTile('cv_test', 4, 'test');

    // ---- Stage 5 Revenue and deal pipeline
    nodeTile('pl_web', 5, 'deal'); nodeTile('pl_sales', 5, 'deal'); nodeTile('pl_plans', 5, 'deal');
    { const P = c.PAY, by = P.by, d$ = v => '$' + Math.round(v).toLocaleString('en-US');
      add({ id: 'pl_pay', stage: 5, span: true, logo: 'money', title: 'Club checkouts', pill: pill(P.n ? 'on' : 'off', P.n ? `${P.n} payments` : 'No club payment yet'), state: 'done', cur: 'USD',
        kpis: [[P.n, 'Club payments (6 months)'], [P.usd, 'Collected (US dollars)', 'money'], [offerAcv(), offerPick() === 'mix' ? 'Average offer' : 'Planned offer', 'money']],
        hover: [...OFFERS.map(o => [o.name, d$(o.usd)]), ['Razorpay', by.razorpay ? `${by.razorpay.n} payments · ${d$(by.razorpay.usd)}` : 'none yet'], ['Infinity', by.infinity ? `${by.infinity.n} payments · ${d$(by.infinity.usd)}` : 'none yet']],
        links: OFFERS.map(o => ({ url: o.url, note: `${o.name} checkout · ${d$(o.usd)}` })),
        why: 'The three club offers and their checkout pages; payments come from the CRM ledger (Razorpay webhook, Infinity payment emails). Open to pick the offer the targets plan on', detail: detailOffers }); }
    const revUsd = Math.max(T.revenue || 0, c.PAY.usd || 0);
    add({ id: 'pl_rev', stage: 5, span: true, logo: 'money', title: 'Revenue', pill: pill(revUsd ? 'on' : 'off', revUsd ? 'Closing' : 'No revenue yet'), state: revUsd ? 'done' : 'todo', cur: 'USD',
      kpis: [[revUsd, 'Revenue closed', 'money'], [Math.max(a.bought || 0, c.PAY.n || 0), 'Customers'], [offerAcv(), 'Deal value (ACV)', 'money']], hover: [], why: 'Open for the revenue method: how registrations, show-up, booking, close rate and deal value multiply into revenue', detail: openRevenue });
    seqBox(5, 'email', 'email', 'gmail', 'Sales follow-up emails', null, { senders: emailIds, domains: remDom, links: chLinks(LK, 'Email', stepRe[5]) });
    seqBox(5, 'wa', 'whatsapp', 'whatsapp', 'Sales follow-up WhatsApp', null, { senders: chIds('whatsapp', 'whatsapp') });
    seqBox(5, 'sms', 'sms', 'sms', 'Sales follow-up SMS', null, { senders: chIds('sms', 'sms') });
    seqBox(5, 'call', 'call', 'phone', 'Sales calls', null, { senders: chIds('calls', 'phone') });
    seqBox(5, 'li', 'linkedin', 'linkedin', 'Sales LinkedIn messages', null, { senders: liIds });

    // ---- Stage 6 52-week growth
    add({ id: 'gr_reinvite', stage: 6, col: 'cal', logo: 'calendar', title: 'Re-invites to the next session', pill: pill((N.gr_reinvite || {}).state === 'done' ? 'on' : 'off'), state: (N.gr_reinvite || {}).state, kpis: [[a.missed, 'Missed the session'], [a.replay, 'Watched the replay'], [(L.warm_cal || {}).reach || 0, 'Re-invites sent']], senders: calIds, sendersLabel: calSenders.sendersLabel, domains: cd, hover: [], why: (N.gr_reinvite || {}).why, node: 'gr_reinvite' });
    seqBox(6, 'email', 'email', 'gmail', 'Post-session and nurture emails', null, { senders: emailIds, domains: remDom, node: 'gr_seq' });
    seqBox(6, 'wa', 'whatsapp', 'whatsapp', 'Post-session WhatsApp', null, { senders: chIds('whatsapp', 'whatsapp') });
    seqBox(6, 'sms', 'sms', 'sms', 'Post-session SMS', null, { senders: chIds('sms', 'sms') });
    seqBox(6, 'call', 'call', 'phone', 'Check-in calls', null, { senders: chIds('calls', 'phone') });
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
    for (const id of ['sq3_email', 'nu_wjm', 'sq3_wa', 'sq3_sms', 'sq3_call', 'seq']) setSrc(id, 'People these messages reach, by source', laneSrc('reg'));
    setSrc('gr_bee', 'Registrants to subscribe, by source', laneSrc('reg'));
    setSrc('gr_reinvite', 'Missed the session, by source', laneSrc('missed'));
    for (const id of ['cv_live', 'cv_att']) setSrc(id, 'Attended live, by source', laneSrc('live'));
    setSrc('cv_replay', 'Watched the replay, by source', laneSrc('replay'));
    setSrc('cv_book', 'Calls booked, by source', laneSrc('booked'));
    for (const id of ['cv_buy', 'pl_web', 'pl_sales', 'pl_plans', 'pl_pay', 'pl_rev']) setSrc(id, 'Deals won, by source', laneSrc('bought'));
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
    const cellHas = (stage, col) => tiles.some(t => t.stage === stage && t.col === col && !t.nc);
    link('tgt', 'pr_lists'); const src = has('pr_lists') ? 'pr_lists' : 'tgt';
    for (const col of ['cal', 'li', 'email', 'ads', 'news']) if (cellHas(1, col)) link(src, `c:1:${col}`, COLS[COLI[col]].flow);
    if (cellHas(1, 'cal')) { link('c:1:cal', 'h_' + COLD, 'cold'); link('c:1:cal', 'rg_rsvp', 'cold', { side: 1 }); }
    for (const col of ['li', 'email', 'social', 'ads', 'news']) {
      if (!cellHas(1, col)) continue;
      const hosts = new Set(tiles.filter(t => t.stage === 1 && t.col === col).flatMap(t => (t.links || []).map(l => hostOf(l.url))));
      const to = hosts.has('hello.jointantra.com') ? 'hello.jointantra.com' : 'webinar.jointantra.com';
      link(`c:1:${col}`, 'h_' + to, 'warm');
      if (hosts.has(COLD)) link(`c:1:${col}`, 'h_' + COLD, 'wrong');
    }
    link('h_' + COLD, 'rg_page', 'cold'); link('h_webinar.jointantra.com', 'rg_page', 'warm'); link('h_hello.jointantra.com', 'rg_page', 'warm'); link('h_webinar.sellwithtantra.com', 'rg_page', 'wrong');
    link('ln_untagged', 'rg_wj', 'warm');
    for (const r of ['rg_rsvp', 'rg_page', 'rg_wj']) link(r, 'rg_crm', r === 'rg_rsvp' ? 'cold' : 'warm');
    // Registration fans out to each nurture channel; the channels reach the session together, so one wire leaves the stage.
    for (const col of ['email', 'wa', 'sms', 'call']) if (cellHas(3, col)) link('rg_crm', `c:3:${col}`);
    if (has('seq')) link('seq', 'cv_live'); else for (const col of ['email', 'wa', 'sms', 'call']) if (cellHas(3, col)) link(`c:3:${col}`, 'cv_live');
    link('cv_att', 'cv_live'); link('cv_live', 'cv_replay'); link('cv_replay', 'cv_book'); link('cv_book', 'cv_buy');
    link('cv_book', 'pl_sales'); link('cv_buy', 'pl_pay');
    link('pl_web', 'pl_sales'); link('pl_sales', 'pl_plans'); link('pl_plans', 'pl_pay'); link('pl_pay', 'pl_rev');
    for (const col of ['email', 'wa', 'sms', 'call', 'li']) if (cellHas(5, col)) link('pl_sales', `c:5:${col}`);
    for (const col of ['cal', 'email', 'wa', 'sms', 'call', 'news']) if (cellHas(6, col)) link('pl_rev', `c:6:${col}`);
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
  function accountsHtml(x) {
    const list = x.senders;
    if (!list || !list.length) return list && list.none ? `<div class="sec"><div class="sec-h"><span>${esc(x.sendersLabel || 'Accounts')}</span><em class="no">None</em></div><p class="nt no">${esc(list.none)}</p></div>` : '';
    const A = list.map(s => acct(s, s.net)).sort((p, q) => (q.state === 'done') - (p.state === 'done') || !!q.photo - !!p.photo), on = A.filter(a => a.state === 'done').length;
    const tip = a => esc([a.name, a.addr, a.note, a.state === 'done' ? 'Ready' : 'Not ready'].filter(Boolean).join('\n'));
    const row = a => `<li class="ac ${a.state === 'done' ? 'ok' : 'no'}" title="${tip(a)}">${face(a)}<span class="ac-t"><b>${esc(a.name)}</b>${a.addr || a.note ? `<small>${esc(a.addr || a.note)}</small>` : ''}</span><i class="ac-d" aria-label="${a.state === 'done' ? 'Ready' : 'Not ready'}"></i></li>`;
    const dot = a => `<li class="acg ${a.state === 'done' ? 'ok' : 'no'}" title="${tip(a)}" aria-label="${tip(a)}">${face(a)}</li>`;
    const many = A.length > 24;
    return `<div class="sec"><div class="sec-h"><span>${esc(x.sendersLabel || 'Connected accounts')}</span><em class="${on === A.length ? 'ok' : 'no'}">${on} of ${A.length} ready</em></div>
      ${many ? `<ul class="acgrid">${A.map(dot).join('')}</ul><small class="mu acg-n">Every account: green ring ready, red not ready. Point at one for its name and address.</small>` : `<ul class="acl">${A.map(row).join('')}</ul>`}</div>`;
  }
  function domainsHtml(x) {
    const D = x.domains; if (!D) return '';
    if (!D.length) return `<div class="sec"><div class="sec-h"><span>Sending domains</span><em class="no">None</em></div><p class="nt no">No sending domain is set up for this channel.</p></div>`;
    const g = {}; for (const d of D) { const o = d.domain.split('.').slice(-2).join('.'); (g[o] = g[o] || []).push(d); }
    const G = Object.entries(g).sort((a, b) => b[1].length - a[1].length);
    const row = ([o, ds]) => { const bad = ds.filter(d => d.state !== 'done'), listed = ds.some(d => d.listed), mb = ds.reduce((s, d) => s + (d.mailboxes || 0), 0), sub = ds.filter(d => d.domain !== o).length;
      return `<li class="${listed || !ds.some(d => d.exists !== false) ? 'no' : bad.length ? 'st' : 'ok'}" title="${esc(ds.map(d => d.domain + ': ' + (d.problems.join('; ') || 'SPF, DKIM and DMARC pass')).join('\n'))}"><b>${esc(o)}</b><small>${sub ? sub + ' subdomains · ' : ''}${mb} mailbox${mb === 1 ? '' : 'es'} · ${listed ? 'blocklisted, never send' : ds.some(d => d.exists === false) ? 'not registered yet' : bad.length ? bad.length + ' with issues' : 'SPF, DKIM, DMARC pass'}</small></li>`; };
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
      out.push({ pv, sender: S[pv.kind], name: r.name, sub: r.sub, best: r.best, seq: r.seq || '', n: r.n || 0, kp: v.cols.map((c, i) => [c[0], vfmt(r.vals[i], c[1])]).slice(0, 3) });
    }
    if (out.some(r => r.n)) out.sort((a, b) => a.seq.localeCompare(b.seq) || a.n - b.n);
    return out;
  }
  function tplInline(x) {
    const R = tplRows(x);
    if (!R.length) return x.tplNote ? `<div class="sec"><div class="sec-h"><span>Templates</span><em class="no">Not readable</em></div><p class="nt no">${esc(x.tplNote)}</p></div>` : '';
    const i = Math.min(TPLI[x.id] || 0, R.length - 1), r = R[i];
    const dots = R.length > 1 ? R.slice(0, 14).map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('') : '';
    return `<div class="sec tpi"><div class="sec-h"><span>${esc(KINDN[r.pv.kind] || 'Template')} as people see it</span><em>${i + 1} of ${R.length}</em></div>
      <div class="tpi-row">${R.length > 1 ? `<button type="button" class="tpn" data-for="${esc(x.id)}" data-d="-1" aria-label="Previous">‹</button>` : ''}<div class="tpi-ph">${phone(r.pv, r.sender)}</div>${R.length > 1 ? `<button type="button" class="tpn" data-for="${esc(x.id)}" data-d="1" aria-label="Next">›</button>` : ''}</div>
      ${R.length > 1 ? `<div class="tpi-dots"><span class="dots">${dots}</span></div>` : ''}
      <div class="tpi-c">${r.best && !r.n ? '<span class="wb">Best</span>' : ''}<b>${esc(r.name)}</b></div>${r.kp.length ? boxes(r.kp) : ''}
      ${R.length > 1 ? `<button type="button" class="tpl" data-tpl="${esc(x.id)}">See all ${R.length} side by side</button>` : ''}${x.tplNote ? `<p class="nt no">${esc(x.tplNote)}</p>` : ''}</div>`;
  }

  // ---------------------------------------------------------------- targets: the revenue equation run backwards from the monthly goal
  let CTX = null;
  let MODE = 'kpi'; try { MODE = localStorage.getItem('cp-view') === 'tgt' ? 'tgt' : 'kpi'; } catch (e) {}
  const TMODE = {};
  const goalOf = () => { try { const v = +localStorage.getItem('cp-goal'); return v > 0 ? v : 100000; } catch (e) { return 100000; } };
  const usd = v => '$' + Math.round(v).toLocaleString('en-US');
  const pc2 = v => v == null ? '·' : (v * 100 < 1 ? (v * 100).toFixed(2) : (v * 100).toFixed(1)) + '%';
  function plan(c) {
    const re = (c.m.kpi || {}).revenue_equation || {}, st = Object.fromEntries((re.steps || []).map(s => [s.short, s]));
    // a rate the panel measures itself (booking rate 7 of 91) beats the CRM's benchmark fallback
    const meas = { BR: (c.E.booked || {}).rate || null, SUR: (c.E.live || {}).rate || null };
    const proj = k => st[k] && st[k].projected && !meas[k];
    const used = (k, d) => { const s = st[k]; if (meas[k]) return meas[k]; const v = s ? (s.used != null ? s.used : s.live) : null; return v || d; };
    const src = k => proj(k) ? 'benchmark, not measured yet' : 'measured';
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
      if (!r0) { set(x, [[0, 'Registrations planned from here', null, 'No registrations measured from this channel yet', r0], saves(100)].filter(Boolean)); continue; }
      const rows = [[need, 'Registrations a month', null, `New registrations ${full(Rn)} × ${pct(share)} share (measured)`, r0]];
      if (rate) { const n = Math.ceil(need / rate); if (id === 'cold_cal') coldNeed = n;
        rows.push([n, `${cap(UNIT[id])}s to send a month`, null, `${full(need)} ÷ ${pc2(rate)} registered per ${UNIT[id]} (measured)`, reach], [Math.ceil(n / WPM), `${cap(UNIT[id])}s per webinar`, null, `${full(n)} ÷ ${WPM} webinars a month`]);
        if (/cal$/.test(id)) rows.push([Math.ceil(n / 30 / 200), 'Sending accounts at 200 a day', null, `${full(n)} ÷ 30 days ÷ 200 invites a day`, (c.CH.calendar || {}).done]); }
      set(x, rows);
    }
    set('ln_untagged', [[0, 'Registrations planned', null, 'Untagged sign-ups count toward R but cannot be planned: put a tracked link on every channel', reg('untagged')]]);
    for (const x of tiles.filter(t => t.stage === 1 && (t.nc || /^net_|^ln_(content|cold_email|paid_ads|newsletter)$/.test(t.id)) && !t.tgt)) set(x, [[0, 'Registrations planned from here', null, 'No registrations measured from this channel yet', 0], saves(100), saves(1000)].filter(Boolean));
    set('tgt', [[coldNeed, 'New people to invite a month', null, 'The cold invites the plan needs; each person is invited once', T.invites]]);
    { const PL = c.P.lists || [], fresh = PL.filter(l => l.channel === 'calendar' && l.temp === 'cold' && !(l.used_by || []).length).reduce((s, l) => s + (l.count || 0), 0);
      set('pr_lists', [[coldNeed, 'Fresh people needed on cold lists a month', null, `The cold invites the plan needs; on cold calendar lists not invited yet: ${full(fresh)}`, fresh], [coldNeed, 'People invited from the lists a month', null, 'Each person is invited once', T.invites]]); }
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
      set(x, visitsN ? [[Math.ceil(visitsN * s), 'Landing visits a month', null, `${full(visitsN)} visits × ${pct(s)} that land on this host (measured)`, v], [Math.round(pageN * s), 'Page sign-ups a month', null, `${full(pageN)} × ${pct(s)}`, (c.RH[h.host] || {}).n || 0]] : [[0, 'Visits', null, 'No page visits measured yet']]); }
    set('h_webinar.sellwithtantra.com', [[0, 'Visits planned', null, 'Blocklisted host: the plan sends nothing here']]);
    // Stage 3, 5, 6: channel boxes from the sequences
    const per = x => { const v = (x.versions || [])[0]; return v ? v.rows.reduce((s, r) => s + (r.vals[0] || 0), 0) : 0; };
    const steps = x => { const v = (x.versions || [])[0]; return v ? v.rows.length : 0; };
    for (const x of tiles.filter(t => /^sq3_/.test(t.id))) { const sent = per(x), k = T.reg ? sent / T.reg : 0;
      set(x, [[R, 'Registrants to nurture a month', null, 'Every registrant gets this channel'], k ? [Math.ceil(R * k), 'Messages to send a month', null, `${full(R)} × ${k.toFixed(2)} sent per registrant (measured)`, sent] : [R * Math.max(1, steps(x)), 'Messages to send a month', null, `${full(R)} × ${Math.max(1, steps(x))} steps`], [A, 'Show-ups the nurture must produce', null, `R × SUR ${pct(SUR)} (${p.src('SUR')})`, T.live]]); }
    set('nu_wjm', [[R, 'Room confirmation emails a month', null, 'One per registrant', null], [A, 'Show-ups needed', null, `R × SUR ${pct(SUR)}`, T.live]]);
    set('seq', [[A, 'Show-ups needed a month', null, `R ${full(R)} × SUR ${pct(SUR)}`, T.live], [B, 'Calls the follow-ups must book', null, `A × BR ${pct(BR)}`, T.booked]]);
    for (const x of tiles.filter(t => /^sq5_/.test(t.id))) set(x, [[B, 'People in sales follow-up a month', null, 'Everyone who books a call'], [B * Math.max(1, steps(x)), 'Messages to send a month', null, `${full(B)} × ${Math.max(1, steps(x))} steps`], [D, 'Deals the follow-ups must close', null, `B × CR ${pct(CR)} (${p.src('CR')})`, T.bought]]);
    for (const x of tiles.filter(t => /^sq6_/.test(t.id))) set(x, [[R - D, 'New people into long-term nurture a month', null, `R ${full(R)} − ${D} customers`], [(R - D) * Math.max(1, steps(x)), 'Messages over their 52 weeks', null, `${full(R - D)} × ${Math.max(1, steps(x))} steps`]]);
    // Stage 4 and 5
    const repR = T.missed ? T.replay / T.missed : 0;
    set('cv_live', [[A, 'Attend live a month (A)', null, `R ${full(R)} × SUR ${pct(SUR)} (${p.src('SUR')})`, T.live], [Math.ceil(A / WPM), 'Attendees per webinar', null, `${full(A)} ÷ ${WPM}`]]);
    set('cv_replay', [[Math.round((R - A) * repR), 'Replay watchers a month', null, `${full(R - A)} who miss × ${pct(repR)} who watch the replay (measured)`, T.replay]]);
    set('cv_att', [[A, 'Attendance records to sync a month', null, 'Every attendee, so booking follow-ups fire']]);
    set('cv_book', [[B, 'Calls booked a month (B)', null, `A ${full(A)} × BR ${pct(BR)} (${p.src('BR')})`, T.booked], [Math.ceil(B / WPM), 'Calls per webinar', null, `${full(B)} ÷ ${WPM}`]]);
    set('cv_buy', [[D, 'Purchases a month', null, `B ${full(B)} × CR ${pct(CR)}`, T.bought]]);
    set('cv_test', [[WPM, 'End-to-end test runs a month', null, 'One before every webinar']]);
    set('pl_web', [[R, 'Deals on the webinar board a month', null, 'One per registrant', T.reg]]);
    set('pl_sales', [[B, 'Strategy calls a month', null, `A × BR ${pct(BR)}`, T.booked], [D, 'Deals won a month', null, `B ${full(B)} × CR ${pct(CR)} (${p.src('CR')})`, T.bought]]);
    set('pl_plans', [[B, 'Revenue plans to send a month', null, 'One after every strategy call']]);
    set('pl_pay', [[D, 'Payments a month', null, `${D} deals`, T.bought], [D * ACV, 'Collected a month', 'money', `${D} × ACV ${usd(ACV)}`, (c.PAY || {}).usd || 0]]);
    set('pl_rev', [[G, 'Revenue goal a month', 'money', `D ${D} deals × ACV ${usd(ACV)} = ${usd(D * ACV)}`, T.revenue], [D, 'Deals a month (D)', null, `B ${full(B)} × CR ${pct(CR)}`, T.bought], [ACV, 'Average contract value (ACV)', 'money', offerPick() === 'mix' ? 'Average of the three club offers: $5,999, $17,999 and $25,999' : `The ${offerName()} price`]]);
    // Stage 6
    const wr = lane('warm_cal').reach ? reg('warm_cal') / lane('warm_cal').reach : null;
    set('gr_reinvite', [[R - A, 'Missed people to re-invite a month', null, `R ${full(R)} − A ${full(A)}`, T.missed], wr ? [Math.round((R - A) * wr), 'Registrations back from re-invites', null, `${full(R - A)} × ${pct(wr)} re-invite to registration (measured)`, reg('warm_cal')] : null].filter(Boolean));
    set('gr_bee', [[R - D, 'Subscribers to add a month', null, `R ${full(R)} − ${D} customers`]]);
    set('gr_post', [[D, 'New customers into post-sale growth a month', null, `${D} deals`]]);
    return p;
  }
  const tv = (v, k) => v == null ? '·' : k === 'money' ? usd(v) : full(v);
  function targetHtml(x) {
    const t = x.tgt; if (!t || !t.rows.length) return `<p class="nt">No target for this box: it is not a step the revenue math counts.</p>`;
    return `<div class="tgs">${t.rows.map(r => `<div class="tg"><span class="tg-v"><b>${esc(tv(r[0], r[2]))}</b>${r[4] != null ? `<i>${ONE() ? 'This webinar' : `Last ${CTX ? CTX.N4 : 4} webinars`} ${esc(tv(r[4], r[2]))}</i>` : ''}</span><span class="tg-l">${esc(r[1])}</span>${r[3] ? `<small>${esc(r[3])}</small>` : ''}</div>`).join('')}</div>${t.note ? `<p class="nt">${esc(t.note)}</p>` : ''}`;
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
    const a = chanOf(x), nt = 'Not tracked';
    const b = (l, v, kind) => `<div class="${a ? '' : 'nc'}"><b>${esc(a ? fmt(v, kind, 'USD') : nt)}</b><span>${esc(l)}</span></div>`;
    return `<div class="mx-sub">From this channel${a ? '' : ': sign-ups are not tagged to this network yet'}</div>
      <div class="tk ch">${b('Registered', a && a.reg)}${b('Attended live', a && a.live)}${b('Show-up rate', a && rate(a.live || 0, a.due || 0), 'pct')}${b('Calls booked', a && a.booked)}${b('Deals won', a && a.bought)}${b('Revenue (won × offer)', a && (a.bought || 0) * offerAcv(), 'money')}${b('By calendar RSVP', a && a.rsvp)}${b('By landing page form', a && a.page)}${b('Straight into WebinarJam', a && a.direct)}${b('Watched the replay', a && a.replay)}${b('Missed it', a && a.missed)}${b('Surveys done', a && a.survey)}</div>`;
  }
  const shareOf = (n, tot) => tot ? Math.round(n / tot * 100) + '%' : '';
  function srcHtml(sr) {
    const tot = sr.rows.reduce((s2, r) => s2 + r[1], 0);
    return `<div class="mx-sub">${esc(sr.title)}</div>${sr.rows.length ? `<div class="kbs src">${sr.rows.map((r, i) => `<div class="kb${i === 0 ? ' top' : ''}"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${shareOf(r[1], tot)}</em><i class="kb-bar" style="--w:${tot ? Math.round(r[1] / tot * 100) : 0}%"></i></div>`).join('')}</div>` : `<p class="nt">Nothing from any source yet.</p>`}`;
  }
  const KPI_HEAD = { 1: 'Channel KPIs', 2: 'Page and registration KPIs', 3: 'Reminder KPIs', 4: 'Session KPIs', 5: 'Sales KPIs', 6: 'Nurture KPIs' };
  const sizeSpan = a => { const n = (a || []).flatMap(x => String(x).replace(/,/g, '').match(/\d+/g) || []).map(Number); return n.length ? `${full(Math.min(...n))} to ${full(Math.max(...n))}${(a || []).some(x => /\+\s*$/.test(String(x))) ? '+' : ''} staff` : '·'; };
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
      <div class="kb"><span>Fit score to qualify</span><b>${i.min_score == null ? 'Not set' : esc(i.min_score) + '+'}</b><em>out of 100</em></div>
      <div class="kb nc"><span>Registered, attended, calls</span><b>Not measured</b><em>registrants carry no job title yet</em></div></div></div>`; }).join('')}</div>`;
  }
  // Prospect lists: every list on its own row with its size, link and what it produced.
  function listsHtml(PL) {
    const rows = [...PL].sort((a, b) => ((b.res || {}).reg || 0) - ((a.res || {}).reg || 0) || (b.count || 0) - (a.count || 0));
    const c = v => v == null ? '·' : full(v);
    return `<div class="mx-sub">Each prospect list, best first</div><div class="lcs">${rows.map(l => { const r = l.res || {}; const used = r.campaigns > 0, part = used && r.matched < r.campaigns;
      const v = (n, lab) => `<div><b>${lab === 'Prospects' || (used && (!/Registered|Attended|Calls/.test(lab) || r.matched)) ? c(n) : '·'}</b><span>${lab}${part && /Registered|Attended|Calls/.test(lab) ? ' (some waves not matched)' : ''}</span></div>`;
      return `<div class="lc${used ? '' : ' fresh'}"><a class="lc-n" href="https://usetantra.com/contacts/lists" target="_blank" rel="noopener" title="Open the prospect lists in the main app">${esc(l.name)}</a><small>${esc(l.label || '')}${l.channel === 'linkedin' ? ' · LinkedIn' : ''} · ${used ? `${c(r.campaigns)} campaign${r.campaigns === 1 ? '' : 's'}` : 'not used by a calendar campaign'}</small>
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
    if (x.att) { const A = x.att; out.push(`<div class="mx-sub">Live room, every session (WebinarJam)</div><div class="kbs">${[['Registered in WebinarJam', full(A.registered)], ['Attended live', full(A.attended)], ['Show-up rate', pct(rate(A.attended, A.registered))], ['Watched the replay', full(A.replay)], ['Missed it', full(A.missed)], ['Average watch time', A.avg_min == null ? '·' : A.avg_min + ' min'], ['Median watch time', A.median_min == null ? '·' : A.median_min + ' min'], ['Attendees with a watch time', full(A.with_minutes)], ...(A.bands || []).map(b => ['Watched ' + b[0].toLowerCase(), full(b[1])])].map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div>`); }
    if (x.sess && x.sess.length) { const dd = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      out.push(`<div class="mx-sub">Per session</div><div class="kt-w"><table class="kt"><thead><tr><th>Session</th><th>Reg.</th><th>Live</th><th>Show-up</th><th title="Left early">Left</th><th>Replay</th><th>Missed</th><th title="Calls booked">Calls</th></tr></thead><tbody>${x.sess.map(r => `<tr class="${r.next ? 'nx' : ''}"><td>${esc(dd(r.date))}${r.next ? ' <em>next</em>' : ''}</td><td>${full(r.registered)}</td><td>${r.next ? '·' : full(r.attended)}</td><td class="${r.show_up_verdict || ''}">${r.show_up == null ? '·' : pct(r.show_up)}</td><td>${r.next ? '·' : full(r.left_early)}</td><td>${r.next ? '·' : full(r.replay)}</td><td>${r.next ? '·' : full(r.missed)}</td><td>${r.next ? '·' : full(r.calls_booked)}</td></tr>`).join('')}</tbody></table></div>`); }
    if (x.routes) { const tot = x.routes.reduce((s2, r) => s2 + r[1], 0); out.push(`<div class="mx-sub">How people registered</div><div class="kbs src">${x.routes.map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${shareOf(r[1], tot)}</em><i class="kb-bar" style="--w:${tot ? Math.round(r[1] / tot * 100) : 0}%"></i></div>`).join('')}</div>`); }
    for (const sr of x.srcs || []) out.push(srcHtml(sr));
    if (x.dest) out.push(`<div class="mx-sub">Where the link clicks went</div>${x.dest.length ? `<div class="kbs">${x.dest.map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${full(r[2])} people</em></div>`).join('')}<div class="kb nc"><span>New registrations from these clicks</span><b>Not tracked</b><em>reminders go to people already registered</em></div></div>` : `<p class="nt">No tracked link in these messages yet.</p>`}`);
    if (x.steps && x.steps.length) out.push(`<div class="mx-sub">Link clicks by message</div><div class="kbs">${x.steps.map(r => `<div class="kb"><span>${esc(r[0])}</span><b>${full(r[1])}</b><em>${pct(rate(r[1], r[2]))} of ${full(r[2])} sent</em></div>`).join('')}</div>`);
    const L2 = linkItems(x).filter(l => l.counted);
    if (L2.length) { const cl = L2.reduce((s2, l) => s2 + (l.clicks || 0), 0), pp = L2.reduce((s2, l) => s2 + (l.people || 0), 0), hit = L2.filter(l => l.clicks).sort((p, q) => q.clicks - p.clicks), zero = L2.length - hit.length;
      out.push(`<div class="mx-sub">Tracked link clicks</div><div class="kbs">${[`<div class="kb main"><span>Clicks</span><b>${full(cl)}</b></div>`, `<div class="kb main"><span>People who clicked</span><b>${full(pp)}</b></div>`,
        ...hit.map(l => `<div class="kb"><span>${esc([l.el, l.channel, l.step].filter(Boolean).join(' · ') || l.note || shortUrl(l.short || l.url))}</span><b>${full(l.clicks)}</b>${l.people != null ? `<em>${full(l.people)} people</em>` : ''}</div>`),
        zero ? `<div class="kb nc"><span>Links with no click yet</span><b>${zero}</b></div>` : ''].join('')}</div>`); }
    if (x.personas) out.push(personasHtml(x.personas));
    if (x.plists) out.push(listsHtml(x.plists));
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
    const cell = ([l, v]) => `<div class="kb${v == null || typeof v === 'string' ? ' mu2' : ''}"><span>${esc(l)}</span><b>${esc(v == null ? 'not measured' : typeof v === 'string' ? v : full(v))}</b></div>`;
    return `<div class="mx-sub">Trackers on this page</div><div class="trf2">${x.traffic.map(r => `<div class="tr2${r.log ? ' log' : ''}"><div class="tr2-h">${logo(r.k, 'xs')}<span><em>${esc(r.name)}</em><small>${esc(r.range)}</small></span></div>
      ${r.warn ? `<div class="tr2-w">${esc(r.warn)}</div>` : ''}${r.note ? `<small class="tr2-n">${esc(r.note)}</small>` : ''}<div class="kbs">${r.cells.map(cell).join('')}</div></div>`).join('')}</div>`;
  }
  function metricsHtml(x, big) {
    if (x.nc) return `<div class="sec mx"><div class="mx-h"><span>Metrics vs target</span></div><p class="nt no">${NC}: nothing to measure yet.</p>${chanHtml(x)}</div>`;
    const k = (x.kpis || []).map(v => `<div class="${v[0] == null ? 'nc' : ''}"><b>${esc(fmt(v[0], v[2], x.cur))}</b><span>${esc(v[1])}</span></div>`).join('');
    const trf = trfHtml(x);
    const one = ONE(), W = one ? ((ctx().plan || {}).WPM || 4) : 1, per = one ? 'This webinar vs per-webinar target' : `Last ${CTX ? CTX.N4 : 4} webinars vs monthly target`;
    const T = x.tgt && x.tgt.rows ? x.tgt.rows.filter(r => r && r[0] != null) : [];
    const row = r => { const tgt = r[0] / W, has = r[4] != null && tgt > 0, q = has ? r[4] / tgt : null, cl = q == null ? '' : q >= 1 ? 'ok' : q >= 0.7 ? 'mid' : 'lo';
      return `<div class="mt ${cl}"><div class="mt-l"><span>${esc(r[1])}</span>${big && r[3] ? `<small>${esc(r[3])}</small>` : ''}</div><div class="mt-v"><b>${esc(r[4] == null ? '·' : tv(r[4], r[2]))}</b><i>of ${esc(tv(one ? Math.ceil(tgt) : tgt, r[2]))}</i></div>${has ? `<div class="mt-b" aria-hidden="true"><i style="--w:${Math.min(100, Math.round(q * 100))}%"></i></div><em>${pct(q)}</em>` : `<div class="mt-b none" aria-hidden="true"></div><em class="mu">${r[4] == null ? 'not measured' : 'no target'}</em>`}</div>`; };
    const shown = T;
    const why = !k ? `<p class="${x.state === 'done' ? 'twy' : 'ncx'}">${esc(x.why || 'No numbers read yet')}</p>` : '';
    return `<div class="sec mx"><div class="mx-h"><span>Metrics vs target</span><small>${esc(per)}</small></div>${k ? `<div class="tk">${k}</div>` : why}${chanHtml(x)}${trf}
      ${shown.length ? `<div class="mts">${shown.map(row).join('')}</div>${T.length > shown.length ? `<small class="mu mx-more">${T.length - shown.length} more targets inside</small>` : ''}` : `<p class="nt">No target for this box: it is not a step the revenue math counts.</p>`}${big && x.tgt && x.tgt.note ? `<p class="nt">${esc(x.tgt.note)}</p>` : ''}</div>`;
  }
  function kpiSec(x) {
    const md = TMODE[x.id] || MODE;
    const k = (x.kpis || []).slice(0, 3).map(v => `<div class="${v[0] == null ? 'nc' : ''}"><b>${esc(fmt(v[0], v[2], x.cur))}</b><span>${esc(v[1])}</span></div>`).join('');
    const trf = trfHtml(x);
    const kb = x.nc ? `<p class="nt no">${NC}: nothing to measure yet.</p>` : k ? `<div class="tk">${k}</div>${trf}` : `<p class="${x.state === 'done' ? 'twy' : 'ncx'}">${esc(x.why || 'No numbers read yet')}</p>${trf}`;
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
      <table class="lan"><thead><tr><th>Link</th><th>Clicks</th><th>People</th><th>Last click</th></tr></thead><tbody>${[...counted].sort((a, b) => (b.clicks || 0) - (a.clicks || 0)).slice(0, 8).map(l => `<tr><td><span class="lan-u">${esc(shortUrl(l.short || l.url).replace(/^[^/]+/, ''))}</span><small>${esc([l.el, l.channel, l.step].filter(Boolean).join(' · ') || l.note || '')}</small></td><td>${full(l.clicks)}</td><td>${l.people == null ? '·' : full(l.people)}</td><td>${l.last ? esc(dshort(l.last)) : '·'}</td></tr>`).join('')}</tbody></table>${counted.length > 8 ? `<small class="mu">${counted.length - 8} more with fewer clicks</small>` : ''}`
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

  // ---------------------------------------------------------------- rendering
  const STAGES = [
    [1, 'traffic', 'Traffic engine', 'Who we target, who sends on each channel, and the tracked link each one carries'],
    [2, 'landing', 'Registration engine', 'Where each flow lands, its traffic, and every way people register'],
    [3, 'nurture', 'Reminder engine', 'Confirmations and reminders on every channel, with their templates'],
    [4, 'conversion', 'Conversion engine', 'The session, the replay and the strategy call'],
    [5, 'revenue', 'Sales engine', 'Deals, payments, revenue and the sales follow-ups on every channel'],
    [6, 'growth', 'Nurture engine', 'Re-invites, long-term nurture and the newsletter'],
  ];
  function tileHtml(x) {
    const warn = (x.warn || []).map(w => `<div class="wn">${esc(w)}</div>`).join('');
    return `<div class="tl ${x.state === 'done' ? 'ok' : 'no'}${x.nc ? ' ncb' : ''}${x.flow ? ' f-' + x.flow : ''}" data-t="${esc(x.id)}" tabindex="0" role="button" aria-label="${esc(x.title)}">
      <div class="tl-logo">${logo(x.logo, 'big')}</div>
      <div class="tl-h"><span class="tt">${esc(x.title)}</span>${x.pill || ''}</div>${x.stage === 2 && x.flow ? `<span class="fl-tag ${x.flow}">${x.flow === 'cold' ? 'Cold traffic flow' : 'Warm traffic flow'}</span>` : ''}
      ${metricsHtml(x)}${numsHtml(x)}${warn}${x.nc ? `<p class="ncx">${esc(x.why || '')}</p>` : ''}${accountsHtml(x)}${domainsHtml(x)}${tplInline(x)}${linksSec(x)}</div>`;
  }
  const SHUT = new Set((() => { try { const v = JSON.parse(localStorage.getItem('cp-shut') || '[]'); return Array.isArray(v) ? v.filter(k => typeof k === 'string') : []; } catch (e) { return []; } })());
  const sx = (key, shut) => `<button type="button" class="sx" data-sx="${esc(key)}" aria-expanded="${!shut}" aria-label="${shut ? 'Expand' : 'Collapse'} this stage"><i></i>${shut ? 'Expand' : 'Collapse'}</button>`;
  function stageHead(key, n, title, sub, c, ok, todo, shut) {
    const s = c.KS[key]; const terms = s ? s.terms.filter(t => t.value != null).slice(0, 4) : [];
    if (c.plan) { const p = c.plan; const TG = { traffic: [[p.R, 'Registrations a month (R)', `A ÷ SUR ${pct(p.SUR)}`], [Math.ceil(p.R / p.WPM), 'Registrations per webinar', `R ÷ ${p.WPM}`]], landing: [[p.R, 'Registrations a month (R)', 'RSVP, page and room together']], nurture: [[p.A, 'Show-ups a month (A)', `R × SUR ${pct(p.SUR)}`]], conversion: [[p.B, 'Calls booked a month (B)', `A × BR ${pct(p.BR)}`], [p.A, 'Attend live (A)', `R × SUR ${pct(p.SUR)}`]], revenue: [[p.D, 'Deals a month (D)', `B × CR ${pct(p.CR)}`], [p.G, 'Revenue a month', `D × ACV ${usd(p.ACV)}`, 'money']], growth: [[p.R - p.A, 'Missed people to re-invite', 'R − A'], [p.R - p.D, 'Into the 52-week nurture', 'R − D']] }[key] || [];
      const tr0 = terms.map(t => `<div class="rt"><span>${esc(t.name)} (${esc(t.short)})</span><b>${esc(fmt(t.value, t.unit === 'rate' ? 'pct' : t.unit === 'money' ? 'money' : null))}</b>${chip(t.verdict)}</div>`).join('');
      return `<div class="sth${shut ? ' shut' : ''}" id="st-${key}" data-sxh="${esc(key)}">${sx(key, shut)}<span class="rn">${n}</span><div class="sth-t"><h3>${esc(title)}</h3><p>${esc(sub)}</p><span class="rc"><i class="ok"></i>${ok} live <i class="no"></i>${todo} to do</span></div><div class="sth-k">${tr0}${TG.map(t => `<div class="rt tg"><span>Target: ${esc(t[1])}</span><b>${esc(tv(t[0], t[3]))}</b><small>${esc(t[2])}</small></div>`).join('')}</div>${s ? `<button type="button" class="rb" data-stage="${esc(key)}">All ${s.terms.length} KPIs</button>` : ''}</div>`; }
    const tr = terms.map(t => `<div class="rt"><span>${esc(t.name)} (${esc(t.short)})</span><b>${esc(fmt(t.value, t.unit === 'rate' ? 'pct' : t.unit === 'money' ? 'money' : null))}</b>${chip(t.verdict)}</div>`).join('');
    return `<div class="sth${shut ? ' shut' : ''}" id="st-${key}" data-sxh="${esc(key)}">${sx(key, shut)}<span class="rn">${n}</span><div class="sth-t"><h3>${esc(title)}</h3><p>${esc(sub)}</p><span class="rc"><i class="ok"></i>${ok} live <i class="no"></i>${todo} to do</span></div><div class="sth-k">${tr}</div>${s ? `<button type="button" class="rb" data-stage="${esc(key)}">All ${s.terms.length} KPIs</button>` : ''}</div>`;
  }
  // The status bar: every number in its own outlined KPI box, grouped by stage (Adi, 5 Dec 2026: no sub-lines of extra numbers).
  function statusHtml(c) {
    const { T, E, TR } = c;
    const raw = (TR.cf || []).reduce((s, h) => s + h.views, 0), loads = (TR.hosts || []).filter(h => FUNNEL_HOSTS.includes(h.host)).reduce((s, h) => s + ((h.ev || {}).landing_page_viewed || 0), 0);
    const usd0 = v => '$' + Math.round(v || 0).toLocaleString('en-US');
    const k = (v, l, kind, vd, main) => `<div class="kb${main ? ' main' : ''}"><span>${esc(l)}</span><b>${esc(kind === 'usd' ? usd0(v) : kind === 'big' ? big(v) : fmt(v, kind))}</b>${vd ? chip(vd) : ''}</div>`;
    const g = (t, boxes) => `<section class="kg"><h4>${esc(t)}</h4><div class="kg-b">${boxes.join('')}</div></section>`;
    return `<div class="sbar2">
      ${g('Reach', [k(T.reached, 'People reached', null, null, true), k(T.invites, 'Calendar invites sent'), k(T.prospects, 'LinkedIn prospects messaged')])}
      ${g('Landing pages', [k(T.page_visits, 'Visits by unique people', null, null, true), k(loads, 'Page loads (Tantra tracking)', 'big'), k(raw, 'Raw page loads (Cloudflare)', 'big')])}
      ${g('Registration', [k(T.reg, 'Registrations', null, null, true), k(rate(T.reg, T.reached), 'Registered of people reached', 'pct'), k(rate(T.page_signups, T.page_visits), 'Page visit to sign-up', 'pct')])}
      ${g('Show-up', [k((E.live || {}).rate, named('SUR'), 'pct', verdictOf((E.live || {}).rate, (E.live || {}).bench), true), k(T.live, 'Attended live'), k(T.due, 'Registered for held sessions')])}
      ${g('Booking', [k(T.booked, 'Calls booked', null, null, true), k(rate(T.booked, T.live), named('BR'), 'pct', verdictOf((E.booked || {}).rate, (E.booked || {}).bench))])}
      ${g('Revenue', [k(Math.max(T.revenue || 0, c.PAY.usd || 0), 'Revenue', 'usd', null, true), k(Math.max(T.bought || 0, c.PAY.n || 0), 'Club payments'), k(offerAcv(), offerPick() === 'mix' ? 'Average offer (ACV)' : 'Offer (ACV)', 'usd')])}</div>`;
  }
  function goalHtml(p) {
    return `<div class="goal">
      <label class="goal-in"><span>Monthly revenue goal</span><b>$</b><input id="goal" inputmode="numeric" value="${esc(Math.round(p.G).toLocaleString('en-US'))}" aria-label="Monthly revenue goal in US dollars"></label>
      <div class="eq"><span><b>${usd(p.G)}</b><small>a month</small></span><i>=</i><span><b>${full(p.D)}</b><small>deals (D)</small></span><i>×</i><span><b>${usd(p.ACV)}</b><small>ACV</small></span><i>←</i><span><b>${full(p.B)}</b><small>calls at CR ${pct(p.CR)}</small></span><i>←</i><span><b>${full(p.A)}</b><small>attend at BR ${pct(p.BR)}</small></span><i>←</i><span><b>${full(p.R)}</b><small>registrants at SUR ${pct(p.SUR)}</small></span></div>
      <small class="goal-n">REV = R × SUR × BR × CR × ACV, run backwards from the goal over ${p.WPM} webinars a month. Show-up rate is ${p.src('SUR')}, booking rate ${p.src('BR')}, close rate ${p.src('CR')}; ACV ${usd(p.ACV)} ${offerPick() === 'mix' ? 'is the average of the three club offers' : 'is the ' + offerName() + ' price'}. Every box shows its numbers against its share of this plan.</small></div>`;
  }
  const colStyle = col => `grid-column:${COLI[col] + 1}`;
  function render() {
    // /studio (the node design variations) reuses these exact nodes and draws them itself
    if (window.CP_HEADLESS) { const c = ctx(); CTX = c; const tiles = buildTiles(c); c.plan = assignTargets(c, tiles); window.CP = { OFFERS, offerPick, M, c, tiles, plan: c.plan, STAGES, COLS, fmt, pct, full, usd, verdictOf, LG, logo, acct, face, phone, tplRows, linkItems, linkChip, esc, ONE, WL, reload: () => load(W) }; window.dispatchEvent(new Event('cp:data')); return; }
    const c = ctx(), m = c.m; CTX = c;
    $('#built').textContent = 'Updated ' + ago(M.built_at);
    const sel = $('#webinar');
    sel.innerHTML = `<option value="all">All webinars (total)</option>` + (M.webinars || []).map(x => `<option value="${esc(x.date)}">${esc(x.label)} webinar · ${full(x.reg)} registered</option>`).join('');
    sel.value = M.webinar || 'all';
    const tiles = buildTiles(c); c.plan = assignTargets(c, tiles); TILES = Object.fromEntries(tiles.map(t => [t.id, t])); EDGES = buildEdges(tiles);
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
      return stageHead(key, n, title, sub, c, ok, ts.length - ok, shut) + `<div class="stb${shut ? ' col' : ''}" data-stb="${key}">${body}</div>`;
    }).join('');
    $('#app').innerHTML = `<div class="hd"><div><span class="k">Control Panel · ${ONE() ? esc(WL()) + ' webinar' : 'all webinars'}</span><h1>${esc(m.funnel.name)}</h1></div>
        <div class="hs"><button type="button" class="cp-btn" id="revm">Revenue method</button><span class="pl on">${done} live</span><span class="pl off">${todo} to do or not configured</span>${alerts.length ? `<button type="button" class="pl off al" id="alerts">${alerts.length} alert${alerts.length > 1 ? 's' : ''}</button>` : ''}</div></div>
      ${ONE() ? `<p class="scope">Every number is for the <b>${esc(WL())} webinar</b>: its invites, its registrants and what they did at it; page traffic from the day after the previous session up to this one. Senders, LinkedIn, content, sequences and the CRM's KPI terms cover all webinars. <a href="?webinar=all" data-w="all">Show all webinars</a></p>` : ''}
      ${statusHtml(c)}${goalHtml(c.plan)}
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
    let out = '<defs>' + ['cold', 'warm', 'n', 'x'].map(k => `<marker id="ah-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" class="ah-${k}"/></marker>`).join('') + '</defs>';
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
      out += `<path class="w w-${k}" data-f="${esc(ed.a)}" data-t="${esc(ed.b)}" d="${d}" marker-end="url(#ah-${k})"/><path class="wf w-${k}" data-f="${esc(ed.a)}" data-t="${esc(ed.b)}" d="${d}"/>`;
    }
    svg.innerHTML = out;
  }

  // ---------------------------------------------------------------- iPhone previews of every template
  const tok = s => esc(s).replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, k) => `<span class="tok">${esc(k.replace(/_/g, ' '))}</span>`).replace(/(https?:\/\/[^\s<]+)/g, '<u>$1</u>');
  const para = s => tok(s).replace(/([.!?])\s+(?=[A-Z0-9])/g, '$1<br><br>');
  function phone(pv, sender) {
    const sb = `<div class="ip-sb"><b>9:41</b><span class="ip-isl"></span><span class="ip-ic">▮▮▮ ◔</span></div>`;
    const when = pv.when ? String(pv.when).replace('T', ' ').replace(/:00 Europe\/London$/, ' UK time') : 'Thursday 11:00 UK time';
    let body = '';
    if (pv.kind === 'email') body = `<div class="ip-mail"><div class="ip-nav"><span>‹ Inbox</span><span>⌃ ⌄</span></div><div class="ip-from"><span class="ip-av">${esc(initials(sender || 'Tantra'))}</span><div><b>${esc(sender || 'Adithya Murali')}</b><small>To: you · 9:41</small></div></div><h5>${tok(pv.subject || '(no subject)')}</h5><div class="ip-txt">${para(pv.text)}</div></div>`;
    else if (pv.kind === 'sms') body = `<div class="ip-msg sms"><div class="ip-chat-h"><span class="ip-av">T</span><b>${esc(sender || 'Tantra')}</b><small>Text Message · Today 9:41</small></div><div class="ip-bub in">${tok(pv.text)}</div></div>`;
    else if (pv.kind === 'whatsapp') body = `<div class="ip-msg wa"><div class="ip-chat-h wa"><span>‹</span><span class="ip-av">T</span><b>${esc(sender || 'Tantra')}</b><small>Business account</small></div><div class="ip-wabg"><div class="ip-bub in">${pv.image ? `<img class="ip-waimg" src="${esc(pv.image)}" alt="" loading="lazy">` : ''}${para(pv.text)}<i>9:41</i></div>${pv.template ? `<span class="ip-tname">Template ${esc(pv.template)}</span>` : ''}${pv.sms ? `<div class="ip-twin"><span>If WhatsApp does not deliver, SMS twin</span>${tok(pv.sms)}</div>` : ''}</div></div>`;
    else if (pv.kind === 'calendar') body = `<div class="ip-cal"><div class="ip-nav"><span>‹ Inbox</span><span>Edit</span></div><h5>${tok(pv.subject || 'Invitation')}</h5><p class="ip-when">${esc(when)}</p><div class="ip-row"><span>Calendar</span><b>Work</b></div><div class="ip-row"><span>Invitation from</span><b>${esc(sender || 'Tantra team')}</b></div><div class="ip-notes"><span>Notes</span><div class="ip-txt">${para(pv.text)}</div></div><div class="ip-rsvp"><span>Accept</span><span>Maybe</span><span>Decline</span></div></div>`;
    else if (pv.kind === 'linkedin') body = `<div class="ip-msg li"><div class="ip-chat-h li"><span>‹</span><span class="ip-av">${esc(initials(sender || 'AM'))}</span><b>${esc(sender || 'Adithya Murali')}</b><small>Founder, Tantra</small></div><div class="ip-bub li">${tok(pv.text)}</div></div>`;
    else if (pv.kind === 'call') body = `<div class="ip-call"><small>Tantra AI</small><h5>${esc(sender || 'Tantra')}</h5><p>calling…</p><div class="ip-script"><span>What the AI says</span><div class="ip-txt">${para(pv.text)}</div></div><div class="ip-cbtn"><span class="no">✕</span><span class="ok">✆</span></div></div>`;
    else if (pv.kind === 'post') { const ph = pv.avatar || acct({ name: pv.account || '' }, pv.net).photo;
      body = `<div class="ip-post"><div class="ip-nav"><span>${logo(pv.net || 'linkedin', 'xs')}</span><span>Feed</span></div><div class="ip-from"><span class="ip-av${ph ? ' ph' : ''}">${ph ? `<img src="${esc(ph)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : esc(initials(pv.account))}</span><div><b>${esc(pv.account || '')}</b><small>${esc(dshort(pv.at))}</small></div></div><div class="ip-txt full">${para(pv.text)}</div>${postMedia(pv.media)}</div>`; }
    return `<div class="ip"><div class="ip-scr">${sb}${body}<span class="ip-home"></span></div></div>`;
  }
  function templatesHtml(x) {
    const { CH } = ctx();
    const sender = k => { const i = ((CH[k] || {}).identities || []).find(z => z.state === 'done') || ((CH[k] || {}).identities || [])[0]; return i ? person(i.name) : null; };
    const S = { email: sender('reminder'), sms: 'Tantra', whatsapp: 'Tantra', calendar: 'Tantra team', call: 'Tantra AI', linkedin: x.senders && x.senders[0] ? person(x.senders[0].name) : null };
    const SX = {}; for (const s of Array.isArray(M.model.sequences) ? M.model.sequences : []) for (const st of s.steps || []) SX[`${s.name} · step ${st.n}`] = st;
    const stepOf = n => { const m = String(n || '').match(/^(.*? · step \d+)(?::|$)/); return m && SX[m[1]]; };
    for (const v of (x.versions || []).filter(Boolean)) for (const r of v.rows) if (r.pv && /^(whatsapp|sms|call)$/.test(r.pv.kind)) { const st = stepOf(r.name); if (st) r.pv = { ...r.pv, text: r.pv.text || st.text || '', image: st.image || null, sms: st.sms || null, template: st.template || null }; }
    return (x.versions || []).filter(v => v && v.rows.some(r => r.pv)).map(v => `<h4>${esc(v.what)} (${v.rows.filter(r => r.pv).length}), best first</h4>${v.note ? `<p class="mu sm">${esc(v.note)}</p>` : ''}
      <div class="phones">${v.rows.filter(r => r.pv).map(r => `<figure class="pf${r.best ? ' win' : ''}">${phone(r.pv, S[r.pv.kind])}<figcaption>${r.best ? '<span class="wb">Best</span>' : ''}<b>${esc(r.name)}</b><small>${esc(r.sub || '')}</small><span class="pf-k">${v.cols.map((col, i) => `<span class="${i === v.rank ? 'rk' : ''}"><em>${esc(col[0])}</em>${esc(vfmt(r.vals[i], col[1]))}</span>`).join('')}</span></figcaption></figure>`).join('')}</div>`).join('');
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
  function drawer(html) { hideTip(); $('#drawer').innerHTML = `<button class="x" id="dx" aria-label="Close">×</button>${html}`; $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); $('#drawer').scrollTop = 0; $('#dx').focus(); }
  const head = (x, sub) => `<span class="cp-badge ${x.state === 'done' ? 'ok' : 'no'}">${x.state === 'done' ? '✓ Live' : x.nc ? '✕ Not configured' : '✕ To do'}</span><div class="dh">${logo(x.logo, 'mid')}<h3>${esc(x.title)}</h3></div>${sub ? `<div class="dsub">${esc(sub)}</div>` : ''}${x.why ? `<div class="cp-why">${esc(x.why)}</div>` : ''}${x.id ? metricsHtml(x, true) + numsHtml(x) : ''}${x.id ? accountsHtml(x) : sendersHtml(x.senders, null, x.sendersLabel)}`;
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
    if (x.detail && !toTemplates) return x.detail(x);
    const n = (M.model.nodes || []).find(z => z.id === x.node) || {};
    drawer(head(x, n.sub) + (toTemplates ? versionsFull(x) : '') + `${linksBlock(x)}${toTemplates ? '' : versionsFull(x)}${(n.list || []).length ? `<h4>Details</h4>${li(n.list)}` : ''}`);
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
    drawer(`<div class="dh">${logo('money', 'mid')}<h3>Revenue method</h3></div><div class="cp-why">${esc(named('REV'))} = ${['R', 'SUR', 'BR', 'CR', 'ACV'].map(k => esc(named(k, (st[k] || {}).name))).join(' × ')}</div>${TILES.pl_rev ? metricsHtml(TILES.pl_rev, true) : ''}
      <div class="eqv">${parts}<i>=</i><div class="eqt res"><span>${esc(named('REV'))}, projected</span><b>${esc(fmt(proj, 'money', CUR))}</b><small>${esc(fmt(closed, 'money', CUR))} closed so far</small></div></div>
      <h4>Every step</h4>${kv((re.steps || []).filter(s => s.short !== 'REV').map(s => [named(s.short, s.name), s.short === 'ACV' ? fmt(live.ACV, 'money', CUR) : fmt(s.used, s.short === 'R' ? null : 'pct', CUR) + (s.projected ? ' (benchmark)' : '')]))}`);
  }
  function detailTargeting(x) {
    const { P } = ctx();
    const icps = (P.icps || []).map(i => `<details class="icp"><summary>${onChip({ on: i.active })}<b>${esc(i.name)}</b><small>fit ${esc(i.min_score)}+ · ${i.titles.length} titles</small></summary><dl class="crit"><dt>Seniority</dt><dd>${tags(i.seniority)}</dd><dt>Functions</dt><dd>${tags(i.functions)}</dd><dt>Company size</dt><dd>${tags(i.sizes)}</dd><dt>Countries</dt><dd>${tags(i.geos)}</dd><dt>Industries</dt><dd>${tags(i.industries, 10)}</dd><dt>Titles</dt><dd>${tags(i.titles, 14)}</dd><dt>Headline words</dt><dd>${tags(i.keywords)}</dd><dt>Keep out</dt><dd>${tags(i.exclude)}</dd></dl></details>`).join('');
    const lists = (P.lists || []).map(l => `<tr><td class="wr">${esc(l.name)}<small>${esc(l.label)}</small></td><td>${full(l.count)}</td><td>${esc(dshort(l.created))}</td></tr>`).join('');
    drawer(head(x) + `<h4>Target personas</h4><div class="icps">${icps}</div><p class="sm">The ${(P.lists || []).length} prospect lists built from these personas have their own node: <a href="#" data-open="pr_lists">Prospect lists</a>.</p>`);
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
    drawer(head(x) + versionsFull(x) + `<h4>Last 90 days</h4>${kv([['Posts made', full((ct.totals || {}).posts)], ['Published', full((ct.totals || {}).published)], ['Failed', full((ct.totals || {}).failed)], ['Impressions', full((ct.totals || {}).impressions)], ['Engagements', full((ct.totals || {}).engagements)], ['Engagement rate', (ct.totals || {}).rate || '·'], ['Visits to our pages', full(tr.visits)], ['Link clicks', full(tr.clicks)], ['Sign-ups', full(tr.signups)]])}
      <h4>By network</h4>${kv((ct.networks || []).map(n => [n.network, `${n.posts} posts · ${n.impressions == null ? 'impressions not configured' : full(n.impressions) + ' impressions'}${n.rate ? ' · ' + n.rate : ''}`, n.impressions == null ? 'below' : null]))}
      <h4>By account</h4>${kv((ct.profiles || []).map(p => [`${p.network}: ${person(p.name)}`, `${p.posts} posts${p.impressions != null ? ' · ' + full(p.impressions) + ' impressions' : ''}${p.note ? ' · ' + p.note : ''}`]))}
      <h4>Where the traffic went</h4>${kv((tr.links || []).map(l => [l.to, `${full(l.clicks)} clicks from ${l.network}`]))}${linksBlock(x)}
      ${pubs.some(p => /adi suja/i.test(p.name)) ? '<p class="mu sm">Some social profiles still show the name "Adi Suja". Rename them to Adithya Murali on the network.</p>' : ''}`);
  }
  function detailLane(id, list) {
    const x = TILES['ln_' + id]; const l = ctx().L[id];
    const steps = l.steps.map((s, i) => `<details class="stp ${s.state === 'done' ? 'ok' : 'no'}"${i < 2 ? ' open' : ''}><summary><i></i><b>${i + 1}. ${esc(s.title)}</b><small>${esc(s.sub || '')}</small></summary>
      ${(s.kpis || []).length ? kv(s.kpis.map(k => [k[1], fmt(k[0], k[2]), k[3] ? verdictOf(k[0], k[3]) : null])) : ''}${s.why ? `<p class="sw2">${esc(s.why)}</p>` : ''}${(s.branches || []).length ? li(s.branches.map(b => ({ name: `${b.title}: ${full(b.n)}`, state: b.state, note: b.note }))) : ''}${(s.list || []).length ? li(s.list.slice(0, 60)) : ''}</details>`).join('');
    const camp = list.length ? `<h4>Campaigns (${list.length})</h4><div class="cp-scroll"><table class="cp-tbl"><thead><tr><th>State</th><th>Campaign</th><th>Sent</th><th>Yes</th><th>Registrations</th><th>Starts</th></tr></thead><tbody>${list.map(c => `<tr><td>${onChip(c)}</td><td class="wr">${esc(c.name)}<small>${esc(c.state_words)}${c.event ? ' · "' + esc(c.event) + '"' : ''}${c.utm ? ' · utm_content=' + esc(c.utm) : ''}${c.landing ? ' · ' + esc(shortUrl(c.landing)) : ''}</small></td><td>${c.sent == null ? '·' : full(c.sent)}${c.queued ? `<small>${full(c.queued)} queued</small>` : ''}</td><td>${c.yes != null ? full((c.yes || 0) + (c.maybe || 0)) : full(c.replied)}</td><td>${c.reg == null ? '·' : full(c.reg)}</td><td>${esc(dshort(c.scheduledAt || c.created || c.last))}</td></tr>`).join('')}</tbody></table></div>` : '';
    drawer(head(x || { title: l.title, logo: 'unknown', state: 'todo' }, l.link ? 'Link: ' + l.link : '') + `${x ? linksBlock(x) + versionsFull(x) : ''}<h4>The flow, step by step</h4>${steps}${camp}`);
  }
  function detailHost(host) {
    const x = TILES['h_' + host]; const { TR, AN } = ctx();
    const h = (TR.hosts || []).find(z => z.host === host) || { ev: {}, pages: {}, src: {} }; const cf = (TR.cf || []).find(z => z.host === host); const g = (TR.ga || []).find(z => z.host === host) || {}; const an = AN[host] || {};
    const ga = an.ga || {}, cl = an.clarity;
    drawer(head(x, 'https://' + host) + `${linksBlock(x)}<h4>Visits by people (Tantra tracking)</h4>${kv(Object.entries(h.ev).map(([k, v]) => [k.replace(/_/g, ' '), full(v)]))}
      <h4>Google Analytics 4 ${esc(an.ga_id || '')}</h4>${ga.all ? kv([['Sessions since 1 Nov', full(ga.all.sessions)], ['Users', full(ga.all.activeUsers)], ['Page views', full(ga.all.screenPageViews)], ['Engagement rate', pct(ga.all.engagementRate)], ['Average session', fmt(ga.all.averageSessionDuration, 'sec')], ['Key events', full(ga.all.keyEvents)], ['Sessions in the last 7 days', full((ga.week || {}).sessions)], ...((ga.sources || []).map(s => [`Sessions from ${s.source}`, full(s.sessions)]))]) : `<p class="mu sm">${esc(an.ga_error || 'Tag live since 5 Dec; numbers appear as visits come in.')}</p>`}
      <h4>Microsoft Clarity ${esc(an.clarity_id || '')}</h4>${cl ? kv([['Sessions (last 3 days)', full(cl.sessions)], ['Bot sessions left out', full(cl.bot_sessions)], ['Users', full(cl.users)], ['Average scroll depth', Math.round(cl.scroll_depth || 0) + '%'], ['Active time', fmt(cl.active_time, 'sec')], ['Sessions with rage clicks', pct((cl.rage_click_pct || 0) / 100)], ['Sessions with dead clicks', pct((cl.dead_click_pct || 0) / 100)], ['Sessions that bounced back fast', pct((cl.quick_back_pct || 0) / 100)], ['Read at', dshort(an.clarity_at)]]) + `<p class="sm"><a href="https://clarity.microsoft.com/projects/view/${esc(an.clarity_id)}/heatmaps" target="_blank" rel="noopener">Open the heatmaps and recordings</a></p>` : `<p class="mu sm">${esc(an.clarity_error || 'Recording since 5 Dec; numbers appear as visits come in.')}</p>`}
      <h4>Raw page loads (Cloudflare)</h4>${kv([['HTML page loads, including link scanners and previews', cf ? full(cf.views) : NC], ['Visits by Cloudflare\'s count (sampled)', cf ? full(cf.visits) : NC]])}
      <h4>Landing visits by source</h4>${kv(Object.entries(h.src).sort((a, b) => b[1] - a[1]).map(([s, n]) => [s, full(n)]))}
      ${versionsFull(x)}
      <h4>Tags on the page</h4>${kv([['Tantra tracking (t.js)', g.tantra ? 'on' : 'not found', g.tantra ? 'above' : 'below'], ['Google Analytics 4', g.ga4 || 'not installed', g.ga4 ? 'above' : 'below'], ['Microsoft Clarity', g.clarity || 'not installed', g.clarity ? 'above' : 'below']])}`);
  }
  function detailMatrix(x) {
    const { SQ } = ctx();
    drawer(head(x) + versionsFull(x) + SQ.map(s => `<details class="icp"><summary>${onChip({ on: s.status === 'active', state: s.status === 'active' ? '' : 'off' })}<b>${esc(s.name)}</b><small>${esc(s.pipeline)} board · ${s.steps.length} steps · ${esc(s.status)}</small></summary>
      <table class="cp-tbl dmt"><thead><tr><th>Step</th><th>Sent</th><th>Failed</th><th>Clicks</th></tr></thead><tbody>${s.steps.map(st => `<tr><td class="wr"><b>${st.n}. ${esc(st.channel)}</b>${st.subject ? ': ' + esc(st.subject) : ''}<small>${esc((st.text || '').slice(0, 200))}${st.wait ? ' · wait ' + esc(st.wait) : ''}</small></td><td>${full(st.sent)}</td><td>${full(st.failed)}</td><td>${full(st.clicks)}</td></tr>`).join('')}</tbody></table></details>`).join(''));
  }
  // ---------------------------------------------------------------- the WebinarJam room: pick the webinar, see every session, watch minutes
  const CRM_INT = 'https://usetantra.com/funnels/pf_9e439686a47f4938917a?tab=integrations&connect=WebinarJam';
  let WJW = null, WJBUSY = false, WJMSG = '', SFILT = 'held';
  const dday = d => d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '·';
  const dtime = d => d ? new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '·';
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
    const rows = shown.map(s => `<tr${s.next ? ' class="nx"' : ''}><td class="wr"><b>${esc(dday(s.date))}</b>${s.next ? '<small>next session</small>' : ''}</td><td>${full(s.registered)}</td><td>${s.next ? '·' : full(s.attended)}</td><td>${s.show_up == null ? '·' : pct(s.show_up)}</td><td>${s.next ? '·' : full(s.left_early)}</td><td>${full(s.replay)}</td><td>${full(s.calls_booked)}</td><td>${s.source === 'webinarjam' ? 'WebinarJam' : 'CRM'}</td></tr>`).join('');
    const st = rm.live_error === 'key_refused' ? 'WebinarJam refused the saved key' : WJW && WJW.error ? WJW.error : '';
    drawer(head(x) + `<div class="rmx">
      <h4>Webinar this funnel runs on</h4>${rm.api_key_saved ? `<div class="rmx-p">${sel}<button type="button" class="sb" id="wjrel"${WJBUSY ? ' disabled' : ''}>${WJBUSY ? 'Loading…' : 'Reload list'}</button></div>` : `<p class="sm">WebinarJam is not connected. Save its API key on <a href="${CRM_INT}" target="_blank" rel="noopener">the funnel's Integrations tab in the CRM</a> (WebinarJam: your name at the top right, Advanced, API), then come back here.</p>`}
      ${WJMSG ? `<p class="rmx-m">${esc(WJMSG)}</p>` : ''}${st ? `<p class="rmx-m no">${esc(st)}</p>` : ''}
      ${up.length ? `<h4>Upcoming sessions in WebinarJam (${up.length})</h4><div class="rmx-up">${up.slice(0, 8).map(s => `<span class="tg2">${esc(dtime(s.starts_at))}</span>`).join('')}</div>` : ''}
      ${AT ? `<h4>Live attendance from WebinarJam, every session</h4>${boxes([['Registered in WebinarJam', full(AT.registered)], ['Attended live', full(AT.attended)], ['Show-up rate', pct(AT.registered ? AT.attended / AT.registered : null)], ['Watched the replay', full(AT.replay)], ['Missed it', full(AT.missed)], ['Average watch time', AT.avg_min == null ? '·' : AT.avg_min + ' min'], ['Median watch time', AT.median_min == null ? '·' : AT.median_min + ' min'], ['Attendees with a watch time', full(AT.with_minutes)]])}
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
      ${(s.boxes || []).length ? `<h4>Measurement boxes</h4>${li(s.boxes.map(b => ({ name: b.title, state: b.wired ? 'done' : 'todo', note: (b.metrics || []).map(m => `${m.label}: ${m.value == null ? NC : m.value}`).join(' · ') + (b.reason ? ' · ' + b.reason : '') })))}` : ''}${ONE() ? '<p class="mu sm">These come from the CRM for all webinars together.</p>' : ''}`);
  }
  function close() { $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); }

  // ---------------------------------------------------------------- events
  async function copy(el) {
    const v = el.dataset.copy; try { await navigator.clipboard.writeText(v); } catch (e) { const ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    el.classList.add('done'); const b = el.querySelector('.cpy-b'); if (b) b.textContent = 'Copied'; setTimeout(() => { el.classList.remove('done'); if (b) b.textContent = 'Copy'; }, 1400);
  }
  document.addEventListener('click', e => {
    const cp = e.target.closest('.cpy'); if (cp) { e.preventDefault(); e.stopPropagation(); return copy(cp); }
    const oc = e.target.closest('.ofx-c'); if (oc) { const t = oc.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => {}).finally(() => { oc.classList.add('done'); oc.textContent = 'Copied'; setTimeout(() => { oc.classList.remove('done'); oc.textContent = 'Copy link'; }, 1400); }); return; }
    const lf = e.target.closest('[data-lfilt]'); if (lf) { LFILT = lf.dataset.lfilt; return detailLists(TILES.pr_lists); }
    const lc = e.target.closest('[data-lch]'); if (lc) { LCH = lc.dataset.lch; return detailLists(TILES.pr_lists); }
    const of = e.target.closest('[data-offer]'); if (of) { try { localStorage.setItem('cp-offer', of.dataset.offer); } catch (x) {} render(); return detailOffers(TILES.pl_pay); }
    const sf = e.target.closest('[data-sfilt]'); if (sf) { SFILT = sf.dataset.sfilt; return detailRoom(TILES.cv_att); }
    if (e.target.closest('#wjrel')) { WJW = null; return loadWebinars(true).then(() => detailRoom(TILES.cv_att)); }
    const gm = e.target.closest('.gm'); if (gm) { MODE = gm.dataset.gmode; for (const k in TMODE) delete TMODE[k]; try { localStorage.setItem('cp-view', MODE); } catch (x) {} return render(); }
    const sg = e.target.closest('.sg'); if (sg) { e.stopPropagation(); TMODE[sg.dataset.for] = sg.dataset.mode; return retile(sg.dataset.for); }
    const tn = e.target.closest('.tpn'); if (tn) { e.stopPropagation(); const id = tn.dataset.for, n = tplRows(TILES[id]).length; TPLI[id] = ((TPLI[id] || 0) + +tn.dataset.d + n) % n; return retile(id); }
    const lt = e.target.closest('.ltab'); if (lt) { e.stopPropagation(); LTAB[lt.dataset.for] = lt.dataset.tab; return retile(lt.dataset.for); }
    const ln = e.target.closest('.lk-new'); if (ln) { e.stopPropagation(); LFORM[ln.dataset.for] = true; retile(ln.dataset.for); const f = document.querySelector(`.lkf[data-for="${CSS.escape(ln.dataset.for)}"] select`); if (f) f.focus(); return; }
    const lx = e.target.closest('.lk-x'); if (lx) { e.stopPropagation(); LFORM[lx.dataset.for] = false; return retile(lx.dataset.for); }
    if (e.target.closest('#grid .tl .sec details, #grid .tl .lkf, #grid .tl summary, .goal')) return;
    const a = e.target.closest('a[data-w]'); if (a) { e.preventDefault(); return load(a.dataset.w); }
    const tp = e.target.closest('.tpl'); if (tp) { e.stopPropagation(); return openTile(tp.dataset.tpl, true); }
    const t = e.target.closest('.tl'); if (t && !e.target.closest('#drawer')) return openTile(t.dataset.t);
    const op = e.target.closest('[data-open]'); if (op) { e.preventDefault(); return openTile(op.dataset.open); }
    const r = e.target.closest('.rb'); if (r) return openStage(r.dataset.stage);
    const sh = e.target.closest('[data-sxh]'); if (sh && !e.target.closest('.rt, a')) { const k = sh.dataset.sxh; if (SHUT.has(k)) SHUT.delete(k); else SHUT.add(k); try { localStorage.setItem('cp-shut', JSON.stringify([...SHUT])); } catch (x) {}
      const open = !SHUT.has(k); sh.classList.toggle('shut', !open); const b = sh.querySelector('.sx'); if (b) { b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', `${open ? 'Collapse' : 'Expand'} this stage`); b.lastChild.textContent = open ? 'Collapse' : 'Expand'; }
      const bd = document.querySelector(`.stb[data-stb="${CSS.escape(k)}"]`); if (bd) bd.classList.toggle('col', !open); return redraw(); }
    if (e.target.closest('#revm')) return openRevenue();
    if (e.target.closest('#alerts')) return drawer(`<h3>Alerts</h3>${li((M.model.alerts || []).map(x => ({ name: x.title, state: 'todo', note: (x.fix || '') + (x.url ? ' ' + x.url : '') })))}`);
    if (e.target.closest('#dx') || e.target.id === 'scrim') return close();
  });
  document.addEventListener('submit', async e => {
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
    try { M = await api('/api/control/refresh' + q(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); render(); } catch (err) { alert(err.message); }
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
  api('/api/control' + q()).then(b => { M = b; render(); if (document.fonts) document.fonts.ready.then(draw); setTimeout(draw, 600); })
    .catch(err => { $('#app').innerHTML = `<p class="cp-load">Could not load the Control Panel: ${esc(err.message)}</p>`; });
})();
