// The funnel lotus (8 Dec 2026). Five rings from the chakra table (central rule, memory chakra-attributes-central-rule):
// Muladhara 4, Svadhisthana 6, Manipura 10, Anahata 12, Vishuddha 16, always all shown. Muladhara's four petals are the
// four engines (Traffic left, Reminder top, Sales right, Nurture bottom); each fills block by block (four blocks, 25% each)
// from the funnel's real setup in the CRM, and glows brighter with every block. A petal opens like a paper fortune teller;
// each flap is one block and opens the sidebar with all its settings and current outputs. The outer rings are the
// optimisation tasks for the four engines, shown inactive (faded by degree, further out is fainter) until the ring inside is lit.
import * as THREE from '/lotus/vendor/three.module.js';

const CHAKRAS = [
  { key:'mul', name:'Muladhara', petals:4,  bija:'LAM', hz:396, note:'C / Sa',  element:'Earth', modern:'#E0182D', classical:'#9B0D2E', yantra:'yellow square',      len:1.28, ws:1.00, tilt:36, r:0.10, y:0.58 },
  { key:'sva', name:'Svadhisthana', petals:6, bija:'VAM', hz:417, note:'D / Re', element:'Water', modern:'#FF7A00', classical:'#E34234', yantra:'white crescent',  len:1.56, ws:0.88, tilt:30, r:0.15, y:0.32 },
  { key:'man', name:'Manipura', petals:10, bija:'RAM', hz:528, note:'E / Ga',   element:'Fire',  modern:'#FFC20E', classical:'#1F2A7A', yantra:'fiery red triangle', len:1.88, ws:0.76, tilt:21, r:0.21, y:0.18 },
  { key:'ana', name:'Anahata', petals:12, bija:'YAM', hz:639, note:'F / Ma',    element:'Air',   modern:'#1FA34A', classical:'#FF2400', yantra:'smoky grey star',  len:2.22, ws:0.68, tilt:13, r:0.27, y:0.08 },
  { key:'vis', name:'Vishuddha', petals:16, bija:'HAM', hz:741, note:'G / Pa',  element:'Ether', modern:'#1E63D6', classical:'#6E5A7E', yantra:'white circle',     len:2.56, ws:0.58, tilt:6,  r:0.33, y:0.02 },
];
const OUTER = ['sva', 'man', 'ana', 'vis'];
const FADE = [0, 0.34, 0.52, 0.66, 0.76];     // inactive rings: further from the lit ring, fainter
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

// ---------- state, hash ----------
const H = new URLSearchParams(location.hash.slice(1));
const state = { palette: H.get('p') === 'classical' ? 'classical' : 'modern', funnel: H.get('f') || '', model: null, snap: null };
function writeHash(extra = {}) {
  const h = new URLSearchParams(); if (state.funnel) h.set('f', state.funnel); if (state.palette !== 'modern') h.set('p', state.palette);
  for (const [k, v] of Object.entries(extra)) if (v != null) h.set(k, v);
  history.replaceState(null, '', '#' + h.toString());
}

// ---------- renderer, scene, camera ----------
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, preserveDrawingBuffer:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap; renderer.setClearColor(0xfbfdfd, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100); camera.up.set(0, 0, -1);
const key = new THREE.DirectionalLight(0xffffff, 2.9); key.position.set(-4.6, 9.5, -5.2); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left:-7, right:7, top:7, bottom:-7, near:1, far:30 });
key.shadow.radius = 22; key.shadow.blurSamples = 32; key.shadow.bias = -0.0004; scene.add(key);
scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe4ee, 0.95));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color:0x4a5470, opacity:0.2 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const tl = new THREE.TextureLoader();
const load = (u, srgb) => new Promise((res, rej) => tl.load(u, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }, undefined, rej));
const [texBase, texMaps, texCore] = await Promise.all([load('/lotus/tex/petal_base.webp', true), load('/lotus/tex/petal_maps.webp', false), load('/lotus/tex/core.webp', true)]);
const ASPECT = 1024 / 1754;

function petalGeometry(c) {
  const len = c.len, w = len * ASPECT * c.ws, g = new THREE.PlaneGeometry(w, len, 28, 56), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + len / 2, s = x / (w / 2), t = y / len;
    const cup = 0.24 * w * s * s * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
    const lift = 0.20 * len * t * t * t, pinch = 1 - 0.06 * Math.max(0, t - 0.75) / 0.25;
    p.setXYZ(i, x * pinch, cup + lift, y);
  }
  g.computeVertexNormals(); return g;
}
function petalMaterial(tint) {
  const m = new THREE.MeshStandardMaterial({ map:texBase, roughness:0.62, metalness:0, side:THREE.DoubleSide, alphaTest:0.04, transparent:true, depthWrite:true });
  m.userData.u = { uTint:{ value:new THREE.Color(tint) }, uFill:{ value:0 }, uMaps:{ value:texMaps }, uGlow:{ value:0 }, uOcc:{ value:0 }, uFade:{ value:0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uTint; uniform float uFill; uniform sampler2D uMaps; uniform float uGlow; uniform float uOcc; uniform float uFade;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 mp = texture2D(uMaps, vMapUv).rgb;
        float u = vMapUv.x*2.0-1.0, v = vMapUv.y;
        float vv = v + u*u*0.08 + (mp.g-0.5)*0.10;
        float edge = uFill*1.12 - 0.06;
        float front = clamp((edge - vv)/0.14, 0.0, 1.0);
        float reach = clamp(mp.r*0.6 + v*0.6 + abs(u)*0.18 - 0.24, 0.0, 1.0);
        float amt = front * pow(smoothstep(0.0, 1.0, reach), 1.1);
        float lum = dot(diffuseColor.rgb, vec3(0.299,0.587,0.114));
        vec3 tinted = uTint * clamp(lum/0.86, 0.0, 1.15);
        diffuseColor.rgb = mix(diffuseColor.rgb, tinted, amt);
        float aSoft = texture2D(map, vMapUv, 3.0).a;
        float rim = clamp((0.97 - aSoft)/0.35, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint*0.85, rim*mix(0.75*front, 0.35, uFade));
        diffuseColor.rgb *= 1.0 - uOcc*(1.0 - smoothstep(0.0, 0.42, v));
        float wet = exp(-pow((vv-edge)/0.03, 2.0)) * step(0.001,uFill) * step(uFill,0.999) * 0.35;
        diffuseColor.rgb += wet*(uTint*0.6+0.4)*mp.r;
        // inactive: faded toward the paper, keeping a faint hint of the chakra colour
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.985,0.99,0.99), uTint, 0.07), uFade);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * (0.13 + 0.10*(1.0-vMapUv.y)) * (1.0 - uFade*0.6) + uGlow*uTint*0.42*(0.4+0.6*front);`);
  };
  return m;
}
const depthMat = new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking, map:texBase, alphaTest:0.5, side:THREE.DoubleSide });

// each ring is turned so none of its petals sits under a petal of a ring inside it (every petal shows)
const D2R = THREE.MathUtils.degToRad;
const placed = [];
for (const c of CHAKRAS) {
  const step = 360 / c.petals; let best = 0, bestD = -1;
  for (let ph = 0; ph < step; ph += 0.5) {
    let d = 999; for (const a0 of placed) for (let i = 0; i < c.petals; i++) { const a = (ph + i * step) % 360, x = Math.abs(((a - a0) % 360 + 540) % 360 - 180); d = Math.min(d, x); }
    if (!placed.length) { best = 0; break; } if (d > bestD + 0.01) { bestD = d; best = ph; }
  }
  c.phase = best; for (let i = 0; i < c.petals; i++) placed.push((best + i * step) % 360);
}
const flower = new THREE.Group(); scene.add(flower);
const rings = CHAKRAS.map((c, ri) => {
  const geo = petalGeometry(c), petals = [];
  for (let i = 0; i < c.petals; i++) {
    const mat = petalMaterial(c[state.palette]); mat.userData.u.uOcc.value = ri === 0 ? 0 : 0.2;
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = depthMat;
    const hi = (c.petals % 2 === 0) ? (i % 2) : (i % 2 && i !== c.petals - 1 ? 1 : 0);
    const tiltG = new THREE.Group(); tiltG.add(mesh); const arm = new THREE.Group();
    mesh.renderOrder = (CHAKRAS.length - 1 - ri) * 10 + hi; tiltG.position.z = c.r; arm.add(tiltG);
    arm.rotation.y = -D2R(c.phase + i * 360 / c.petals) + Math.PI; flower.add(arm);
    const pt = { ri, i, mesh, mat, tiltG, arm, baseTilt:c.tilt + hi * 4, baseY:c.y + hi * 0.06, fill:0, target:0, lift:0, liftTarget:0, glow:0, glowT:-1, pulse:0, fade:0, fadeT:0, active:0, activeT:0 };
    mesh.userData.pt = pt; petals.push(pt);
  }
  return { c, petals };
});
// the seed head, much smaller than in V2 so the rings carry the screen
const core = new THREE.Mesh(new THREE.CircleGeometry(0.36, 96), new THREE.MeshStandardMaterial({ map:texCore, transparent:true, alphaTest:0.25, roughness:0.7 }));
core.rotation.x = -Math.PI / 2; core.rotation.z = Math.PI; core.position.y = 0.62; core.renderOrder = 100; core.castShadow = true;
core.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*0.12;`); };
flower.add(core);
const cupGlow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 96), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uA:{ value:0.5 } },
  vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader:`uniform float uA; varying vec2 vUv; void main(){ float d=distance(vUv,vec2(0.5))*2.0; gl_FragColor=vec4(vec3(1.0,0.48,0.12), pow(clamp(1.0-d,0.0,1.0),1.6)*uA); }` }));
cupGlow.rotation.x = -Math.PI / 2; cupGlow.position.y = 0.58; cupGlow.renderOrder = 90; flower.add(cupGlow);

// ---------- sound: bija chant on the table note over the table frequency; off until turned on ----------
let soundOn = false, actx = null;
const chants = Object.fromEntries(CHAKRAS.map(c => [c.key, Object.assign(new Audio(`/lotus/audio/chant_${c.bija.toLowerCase()}.mp3`), { preload:'none', volume:0.85 })]));
function playLayer(c) {
  if (!soundOn) return; actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.type = 'sine'; o.frequency.value = c.hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 4.8);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 5); const a = chants[c.key]; a.currentTime = 0; a.play().catch(() => {});
}

// ---------- yantra over the seed head for the highest lit ring ----------
const YANTRA = {
  mul:`<rect x="22" y="22" width="56" height="56" fill="none" stroke="#F2C200" stroke-width="4"/>`,
  sva:`<path d="M24 38 A30 30 0 0 0 76 38 A26 22 0 0 1 24 38 Z" fill="none" stroke="#ffffff" stroke-width="4"/>`,
  man:`<path d="M20 30 L80 30 L50 82 Z" fill="none" stroke="#E0261B" stroke-width="4" stroke-linejoin="round"/>`,
  ana:`<path d="M50 14 L81 68 L19 68 Z M50 86 L19 32 L81 32 Z" fill="none" stroke="#8a8f99" stroke-width="3.5" stroke-linejoin="round"/>`,
  vis:`<circle cx="50" cy="50" r="30" fill="none" stroke="#ffffff" stroke-width="4"/>`,
};
const yEl = $('#yantra');
function drawYantra(c, animate) {
  yEl.innerHTML = `<svg viewBox="0 0 100 100">${YANTRA[c.key]}</svg>`; const el = yEl.querySelector('rect,path,circle');
  const L = el.getTotalLength ? el.getTotalLength() : 240; el.style.strokeDasharray = L; el.style.strokeDashoffset = animate ? L : 0; yEl.style.opacity = 1;
  if (animate) { el.getBoundingClientRect(); el.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.6,0,.2,1)'; el.style.strokeDashoffset = 0; }
  clearTimeout(drawYantra.t); drawYantra.t = setTimeout(() => yEl.style.opacity = 0.55, 2600);
}

// ---------- numbers ----------
const cur = () => (state.model && state.model.currency) || 'USD';
function fmt(v, unit) {
  if (v == null || (typeof v === 'number' && !isFinite(v))) return 'Not measured';
  if (typeof v !== 'number') return String(v);
  if (unit === 'pct') return `${(Math.round(v * 1000) / 10).toLocaleString('en-US')}%`;
  if (unit === 'pct100') return `${(Math.round(v * 10) / 10).toLocaleString('en-US')}%`;
  if (unit === 'min') return `${Math.round(v)} min`;
  if (unit === 'money') { try { return new Intl.NumberFormat('en-US', { style:'currency', currency:cur(), maximumFractionDigits:0 }).format(v); } catch { return `${Math.round(v).toLocaleString('en-US')} ${cur()}`; } }
  return Math.abs(v) >= 100000 ? new Intl.NumberFormat('en-US', { notation:'compact', maximumFractionDigits:1 }).format(v) : Math.round(v).toLocaleString('en-US');
}
const benchTxt = k => k.bench && k.bench.typical != null ? `Benchmark ${fmt(k.bench.typical, 'pct')}` : '';

// ---------- the model on the flower ----------
const mulPetal = i => state.model && state.model.petals[i];
const ringTasks = ri => ri === 0 ? [] : ((state.model && state.model.outer[OUTER[ri - 1]]) || []);
function ringLit(ri) { // a ring is lit when every petal in it is complete
  if (!state.model) return false;
  return ri === 0 ? state.model.petals.every(p => p.blocks >= 4) : ringTasks(ri).every(t => t.done);
}
const activeRing = () => { for (let ri = 0; ri < rings.length; ri++) if (!ringLit(ri)) return ri; return rings.length - 1; };
const litBlocks = () => state.model ? state.model.petals.reduce((s, p) => s + p.blocks, 0) : 0;
function applyModel(first) {
  const a = activeRing();
  rings.forEach((r, ri) => r.petals.forEach((pt, i) => {
    let target;
    if (ri === 0) { const p = mulPetal(i); const nb = p ? p.blocks : 0; if (!first && pt.blocks != null && nb > pt.blocks) pt.pulse = 1; pt.blocks = nb; target = nb / 4; }
    else { const t = ringTasks(ri)[i]; target = t ? (t.done ? 1 : Math.max(0, Math.min(1, t.progress || 0))) : 0; }
    pt.target = target; if (first) pt.fill = 0;
    pt.fadeT = ri <= a ? 0 : FADE[Math.min(FADE.length - 1, ri - a)];
    pt.activeT = ri === a ? 1 : 0;
  }));
  const lit = [...CHAKRAS].reverse().find((c, k) => ringLit(CHAKRAS.length - 1 - k));
  if (lit) drawYantra(lit, !first); else yEl.style.opacity = 0;
  const frac = litBlocks() / 16, c0 = CHAKRAS[a][state.palette];
  $('#aura').style.background = `radial-gradient(circle at var(--ax,50%) 50%, ${hexA(c0, 0.05 + 0.22 * frac)} 0%, ${hexA(c0, 0.02 + 0.08 * frac)} 34%, transparent 62%)`;
  renderRail(); renderCards();
}
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a.toFixed(3)})`; };

// ---------- Control Panel nodes for the main webinar funnel (control.js, headless) ----------
const SNAP = {
  traffic: { target:[/^tgt$/], lists:[/^pr_lists$/], domains:[/^h_/], channels:[/^ln_/, /^nc_1_/, /^net_/, /^rg_/] },
  reminder: { flow:[/^sq3_email$/, /^nu_wjm$/, /^ai3$/, /^seq$/], channels:[/^sq3_wa$/, /^sq3_sms$/], rsvp:[/^rg_rsvp$/, /^rg_wj$/, /^cv_att$/], live:[/^cv_live$/, /^cv_replay$/, /^sq7_/] },
  sales: { offer:[/^cv_buy$/], booking:[/^cv_book$/], pipeline:[/^pl_board$/], revenue:[/^sq5_/, /^ai5$/] },
  nurture: { reinvite:[/^gr_reinvite$/, /^ai6$/], sequences:[/^sq6_/], newsletter:[/^gr_bee$/], ops:[/^gr_post$/] },
};
const SNAP_DONE = { traffic: { target:'tgt', lists:'pr_lists' } }; // the Control Panel's personas and master list count for these blocks
function loadSnapshot() {
  if (window.CP) return Promise.resolve(window.CP);
  return new Promise(res => {
    window.CP_HEADLESS = true; addEventListener('cp:data', () => res(window.CP), { once:true });
    const s = document.createElement('script'); s.src = '/control.js?v=lotus'; s.onerror = () => res(null); document.body.appendChild(s);
    setTimeout(() => res(null), 30000);
  });
}
function mergeSnapshot(m, CP) {
  if (!CP || !m || !m.main) return;
  const tiles = CP.tiles || [];
  for (const p of m.petals) for (const f of p.flaps) {
    const res = (SNAP[p.key] || {})[f.key] || []; f.snap = tiles.filter(t => res.some(re => re.test(t.id)));
    const req = (SNAP_DONE[p.key] || {})[f.key]; if (req && !f.done) { const t = tiles.find(x => x.id === req); if (t && t.state === 'done') { f.done = true; f.status += ' · set in the Control Panel'; } }
  }
  for (const p of m.petals) p.blocks = p.flaps.filter(f => f.done).length;
  const T = (CP.c && CP.c.T4) || {}; const tr = m.petals.find(p => p.key === 'traffic');
  if (tr && T.reached) tr.kpis = [{ label:'People reached', value:T.reached, unit:'count' }, { label:'Registrations', value:T.reg, unit:'count' }, { label:'Registration rate', value:T.reached ? T.reg / T.reached : null, unit:'pct' }, { label:'Page visits', value:T.page_visits, unit:'count' }];
}

// ---------- loading ----------
const statusEl = $('#status');
const setStatus = (t, err) => { statusEl.textContent = t; statusEl.classList.toggle('err', !!err); };
async function api(path, opt) { const r = await fetch(path, { credentials:'same-origin', headers:{ 'content-type':'application/json' }, ...opt }); const j = await r.json().catch(() => ({})); if (r.status === 401) { location.reload(); throw new Error('signed out'); } return { ok:r.ok, status:r.status, j }; }
async function loadFunnels() {
  const { ok, j } = await api('/api/lotus/funnels');
  const sel = $('#funnel'); if (!ok) { sel.innerHTML = '<option>Funnels did not load</option>'; return; }
  if (!state.funnel) state.funnel = j.main;
  const fs = j.funnels || []; fs.sort((a, b) => (a.id === j.main ? -1 : b.id === j.main ? 1 : (a.status === 'live') === (b.status === 'live') ? 0 : a.status === 'live' ? -1 : 1));
  sel.innerHTML = fs.map(f => `<option value="${esc(f.id)}">${esc(f.name)}${f.status && f.status !== 'live' ? ` (${esc(f.status)})` : ''}</option>`).join('');
  sel.value = state.funnel;
}
let loadSeq = 0;
async function loadModel(fresh) {
  const my = ++loadSeq; setStatus('Reading the funnel from the CRM');
  const { ok, j } = await api(`/api/lotus?funnel=${encodeURIComponent(state.funnel)}${fresh ? '&fresh=1' : ''}`);
  if (my !== loadSeq) return;
  if (!ok || j.error) { setStatus(`The CRM did not answer: ${j.error || 'try Refresh'}`, true); return; }
  const first = !state.model || state.model.funnel.id !== j.funnel.id;
  state.model = j; applyModel(first); setStatus(hintText());
  if (j.main) loadSnapshot().then(CP => { if (my !== loadSeq || !CP) return; state.snap = CP; mergeSnapshot(state.model, CP); applyModel(false); setStatus(hintText()); refreshOpen(); });
  refreshOpen();
}
function hintText() {
  const m = state.model; if (!m) return '';
  const left = 16 - litBlocks();
  return left ? `${m.funnel.name}: ${16 - left} of 16 Muladhara blocks lit. Tap a petal to open it.` : `${m.funnel.name}: Muladhara is lit. The ${CHAKRAS[activeRing()].name} tasks are next.`;
}

// ---------- rail: one button per ring ----------
function renderRail() {
  const lit = litBlocks();
  $('#rail').innerHTML = `<span class="lit">${Math.round(lit / 16 * 100)}% lit</span>` + CHAKRAS.map((c, ri) => {
    const n = ri === 0 ? `${lit}/16` : `${ringTasks(ri).filter(t => t.done).length}/${c.petals}`;
    return `<button type="button" data-ring="${ri}" title="${esc(c.name)}: ${c.petals} petals, ${c.bija}, ${c.hz} Hz"><i style="background:${c[state.palette]}"></i>${esc(c.name)}<small>${n}</small></button>`;
  }).join('');
}
$('#rail').addEventListener('click', e => { const b = e.target.closest('button[data-ring]'); if (b) openRing(+b.dataset.ring); });

// ---------- KPI cards in the corners, one per engine, tied to its petal by a line ----------
const CORNER = ['tl', 'tr', 'br', 'bl']; // Reminder (top petal), Sales (right), Nurture (bottom), Traffic (left), clockwise
function renderCards() {
  const m = state.model; if (!m) return;
  $('#cards').innerHTML = m.petals.map((p, i) => `<button type="button" class="card" data-petal="${i}" data-c="${CORNER[i]}">
    <div class="k"><i></i>${esc(p.name)}<em>${p.blocks * 25}%</em></div>
    <div class="bar">${[0, 1, 2, 3].map(k => `<s class="${k < p.blocks ? 'on' : ''}"></s>`).join('')}</div>
    ${p.kpis.slice(0, 3).map(k => `<div class="row"><span>${esc(k.label)}</span><b>${esc(fmt(k.value, k.unit))}</b></div>`).join('')}</button>`).join('');
  $('#halos').innerHTML = m.petals.map(() => '<i class="halo"></i>').join('');
  $('#labels').innerHTML = m.petals.map(p => `<div class="plabel"><b>${esc(p.short)}</b><i>${p.blocks}/4</i></div>`).join('');
}
$('#cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) openTeller(+b.dataset.petal); });
const tv = new THREE.Vector3();
function screenOf(pt, along) { // a point along a petal's centre line, in page pixels
  const len = rings[pt.ri].c.len; tv.set(0, 0.2 * len * along ** 3 + 0.03, len * along); pt.mesh.localToWorld(tv); tv.project(camera);
  return [(tv.x + 1) / 2 * innerWidth, (1 - tv.y) / 2 * innerHeight];
}
function placeOverlay() {
  const m = state.model; if (!m) return;
  const cards = [...document.querySelectorAll('#cards .card')], labels = [...document.querySelectorAll('#labels .plabel')];
  const W = innerWidth - sideW(), pad = 18, top = 70, bot = 76; let lines = '';
  const halos = [...document.querySelectorAll('#halos .halo')], col0 = CHAKRAS[0][state.palette];
  rings[0].petals.forEach((pt, i) => {
    const [lx, ly] = screenOf(pt, 1.13); if (labels[i]) { labels[i].style.left = lx + 'px'; labels[i].style.top = ly + 'px'; }
    const hl = halos[i]; if (hl) { const [bx, by] = screenOf(pt, 0.08), [ex, ey] = screenOf(pt, 1), [mx, my] = screenOf(pt, 0.55), L = Math.hypot(ex - bx, ey - by) * 1.7, f = Math.floor(pt.fill * 4 + 1e-3) / 4;
      hl.style.cssText = `left:${mx}px;top:${my}px;width:${L}px;height:${L}px;opacity:${(f * (0.85 + 0.15 * Math.sin(clock * 2 + i))).toFixed(3)};background:radial-gradient(circle, ${hexA(col0, 0.55)} 0%, ${hexA(col0, 0.22)} 38%, transparent 70%)`; }
    const el = cards[i]; if (!el) return; const w = el.offsetWidth, h = el.offsetHeight, c = CORNER[i];
    const x = c[1] === 'l' ? pad : W - w - pad, y = c[0] === 't' ? top : innerHeight - h - bot;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    const [tx, ty] = screenOf(pt, 0.98), ax = c[1] === 'l' ? x + w : x, ay = c[0] === 't' ? y + h : y;
    const col = CHAKRAS[0][state.palette];
    lines += `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)} C ${((ax + tx) / 2).toFixed(1)} ${ay.toFixed(1)}, ${((ax + tx) / 2).toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width="1.2"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3.2" fill="${col}" fill-opacity=".8"/>`;
  });
  $('#leaders').innerHTML = lines;
  tv.set(0, 0.62, 0).project(camera); yEl.style.left = (tv.x + 1) / 2 * innerWidth + 'px'; yEl.style.top = (1 - tv.y) / 2 * innerHeight + 'px';
  document.documentElement.style.setProperty('--ax', `${(((tv.x + 1) / 2) * 100).toFixed(1)}%`);
}

// ---------- the fortune teller ----------
const teller = $('#teller');
let tellerPetal = null;
function tint(i0) { const c = CHAKRAS[0][state.palette]; document.documentElement.style.setProperty('--tint', c); document.documentElement.style.setProperty('--soft', hexA(c, 0.1)); }
function openTeller(i) {
  const p = mulPetal(i); if (!p) return; tellerPetal = i; tint(); closeSide(true);
  const c = CHAKRAS[0];
  $('#ft-centre').innerHTML = `<div class="bija">${c.name.toUpperCase()} · ${c.bija} · ${c.hz} Hz</div><h2 id="ft-title">${esc(p.name)}</h2>
    <div class="segs">${[0, 1, 2, 3].map(k => `<s class="${k < p.blocks ? 'on' : ''}"></s>`).join('')}</div>
    <div class="bija">${p.blocks} of 4 blocks lit · ${p.blocks * 25}% glow</div>
    <div class="kp">${p.kpis.slice(0, 4).map(k => `<div><span>${esc(k.label)}</span><b>${esc(fmt(k.value, k.unit))}</b></div>`).join('')}</div>
    <button type="button" data-all="1">All settings</button>`;
  document.querySelectorAll('#ft .flap').forEach((el, k) => {
    const f = p.flaps[k]; el.classList.toggle('done', !!f.done); el.classList.add('shut');
    el.innerHTML = `<div class="face front"><div class="t"><b>${esc(f.title)}</b><span>${esc(f.status)}</span><em>${f.done ? 'Lit' : 'To do'}</em></div></div><div class="face back">${k + 1}</div>`;
    el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', `${f.title}: ${f.done ? 'done' : 'to do'}`);
  });
  teller.hidden = false; void teller.offsetWidth;
  document.querySelectorAll('#ft .flap').forEach((el, k) => setTimeout(() => el.classList.remove('shut'), 260 + k * 140));
  writeHash({ open:p.key }); playLayer(CHAKRAS[0]);
}
function closeTeller() { teller.hidden = true; tellerPetal = null; writeHash(); }
teller.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) return closeTeller();
  const fl = e.target.closest('.flap'); if (fl && !fl.classList.contains('shut')) { const i = tellerPetal; closeTeller(); return openSide(i, +fl.dataset.i); }
  if (e.target.closest('[data-all]')) { const i = tellerPetal; closeTeller(); openSide(i, 0); }
});
teller.addEventListener('keydown', e => { const fl = e.target.closest('.flap'); if (fl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fl.click(); } });

// ---------- sidebar ----------
const side = $('#side');
let open = null; // { kind:'petal', i, tab } | { kind:'task', ri, ti } | { kind:'ring', ri }
const sideW = () => (side.hidden || innerWidth <= 760 ? 0 : 440);
function openSide(i, tab) { open = { kind:'petal', i, tab }; renderSide(); writeHash({ open:mulPetal(i).key, tab:mulPetal(i).flaps[tab].key }); }
function openTask(ri, ti) { open = { kind:'task', ri, ti }; renderSide(); writeHash({ ring:CHAKRAS[ri].key, task:ti }); }
function openRing(ri) { if (ri === 0) return openTeller(0); open = { kind:'ring', ri }; renderSide(); writeHash({ ring:CHAKRAS[ri].key }); }
function closeSide(keepHash) { side.hidden = true; open = null; resize(); if (!keepHash) writeHash(); }
function refreshOpen() { if (open) renderSide(); if (tellerPetal != null) openTeller(tellerPetal); }
function headHtml(c, title, sub, blocks, of) {
  return `<div class="sh"><div class="r1"><i style="background:${c[state.palette]}"></i><h2>${esc(title)}</h2><button type="button" class="x" data-x="1" aria-label="Close">×</button></div>
    <div class="sub">${esc(sub)}</div>${blocks != null ? `<div class="segs">${Array.from({ length:of }, (_, k) => `<s class="${k < blocks ? 'on' : ''}"></s>`).join('')}</div>` : ''}`;
}
function renderSide() {
  if (!open || !state.model) return; const wasHidden = side.hidden; side.hidden = false;
  if (open.kind === 'petal') {
    const p = mulPetal(open.i), c = CHAKRAS[0]; tint();
    const f = p.flaps[open.tab];
    side.innerHTML = headHtml(c, p.name, `${c.name} · ${c.bija} · ${c.hz} Hz · ${p.blocks} of 4 blocks lit`, p.blocks, 4) +
      `<div class="kgrid">${p.kpis.map(k => `<div><span>${esc(k.label)}</span><b>${esc(fmt(k.value, k.unit))}</b>${benchTxt(k) ? `<small>${esc(benchTxt(k))}</small>` : ''}</div>`).join('')}</div></div>
      <div class="tabs" role="tablist">${p.flaps.map((x, k) => `<button type="button" role="tab" aria-selected="${k === open.tab}" class="${k === open.tab ? 'on' : ''}" data-tab="${k}"><span class="${x.done ? 'ok' : 'no'}">${x.done ? '✓' : '○'}</span>${esc(x.title)}</button>`).join('')}</div>
      <div class="sb">${flapHtml(p, f)}</div>`;
  } else if (open.kind === 'task') {
    const c = CHAKRAS[open.ri], t = ringTasks(open.ri)[open.ti]; tintRing(open.ri);
    const eng = state.model.petals.find(p => p.key === t.engine);
    side.innerHTML = headHtml(c, `${c.name}, petal ${open.ti + 1} of ${c.petals}`, `${c.bija} · ${c.hz} Hz · ${c.element} · optimisation task`, null) + `</div>
      <div class="sb task"><h3>Task</h3><p style="margin:0;font-size:15px;font-weight:600">${esc(t.title)}</p>
      <p><span class="state ${t.done ? 'done' : ''}">${t.done ? 'Done' : 'To do'}</span></p>
      ${t.metric ? `<h3>The number it moves</h3><table class="kv"><tr><td>${esc(t.metric.label)}</td><td><b>${esc(fmt(t.metric.value, t.metric.unit))}</b></td></tr><tr><td>Target</td><td>${esc(fmt(t.metric.target, t.metric.unit))}</td></tr></table>
        <div class="prog"><s style="width:${Math.round((t.progress || 0) * 100)}%"></s></div>` : ''}
      ${t.why ? `<h3>Why</h3><p style="margin:0;color:var(--mute)">${esc(t.why)}</p>` : ''}
      <h3>Improves</h3><div class="tlist"><button type="button" data-goto="${state.model.petals.indexOf(eng)}"><span>${esc(eng ? eng.name : t.engine)}</span><em>Open its petal</em></button></div>
      <a class="crm" href="${esc(state.model.crm)}" target="_blank" rel="noopener">Do it in the CRM ↗</a></div>`;
  } else {
    const c = CHAKRAS[open.ri], ts = ringTasks(open.ri); tintRing(open.ri);
    side.innerHTML = headHtml(c, c.name, `${c.petals} petals · ${c.bija} · ${c.hz} Hz · ${c.note} · ${c.element}`, ts.filter(t => t.done).length, c.petals) + `</div>
      <div class="sb"><h3>${ts.filter(t => t.done).length} of ${c.petals} tasks done</h3><div class="tlist">${ts.map((t, k) => `<button type="button" data-task="${k}"><span>${t.done ? '✓ ' : ''}${esc(t.title)}</span><em>${esc((state.model.petals.find(p => p.key === t.engine) || {}).short || '')}</em></button>`).join('')}</div></div>`;
  }
  if (wasHidden) resize();
}
function tintRing(ri) { const c = CHAKRAS[ri][state.palette]; document.documentElement.style.setProperty('--tint', c); document.documentElement.style.setProperty('--soft', hexA(c, 0.1)); }
function flapHtml(p, f) {
  let h = `<h3>${esc(f.title)}</h3><span class="state ${f.done ? 'done' : ''}">${esc(f.status)}</span>`;
  if (f.outputs.length) h += `<h3>Current outputs</h3><table class="kv">${f.outputs.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>`;
  if (f.items.length) h += `<h3>Parts</h3>` + f.items.map(itemHtml).join('');
  if (f.snap && f.snap.length) h += `<h3>From the Control Panel</h3>` + f.snap.map(snapHtml).join('');
  if (f.fields.length || f.extra.length) {
    h += `<h3>Settings</h3><form class="act" data-action="${esc(f.action ? f.action.id : '')}">` + f.fields.map(fieldHtml).join('') +
      (f.action ? `<button class="go" type="submit">${esc(f.action.label)}</button>` : '') +
      f.extra.map(x => `<button class="go alt" type="button" data-extra="${esc(x.id)}" data-args='${esc(JSON.stringify(x.args || {}))}'>${esc(x.label)}</button>`).join('') + `</form>`;
  }
  h += `<a class="crm" href="${esc(f.open || state.model.crm)}" target="_blank" rel="noopener">Open in the CRM ↗</a>`;
  return h;
}
function itemHtml(it) {
  if (it.kind === 'note') return `<div class="item"><div class="ih"><b>${esc(it.title)}</b></div>${it.text ? `<div class="why">${esc(it.text)}</div>` : ''}</div>`;
  if (it.kind === 'seq') return `<div class="item"><div class="ih"><span class="dot ${it.status === 'active' ? 'on' : ''}"></span><b>${esc(it.title)}</b><span class="state">${esc(it.status)}</span></div><div class="ms"><span>Stage <b>${esc(it.stage || '')}</b></span>${it.people != null ? `<span>In it now <b>${esc(fmt(it.people))}</b></span>` : ''}<a href="${esc(it.open)}" target="_blank" rel="noopener">Open ↗</a></div></div>`;
  if (it.kind === 'campaign') return `<div class="item"><div class="ih"><span class="dot ${it.on ? 'on' : ''}"></span><b>${esc(it.title)}</b>
    <button type="button" class="sw ${it.on ? 'on' : ''}" data-camp="${esc(it.key)}" data-on="${it.on ? 0 : 1}" ${it.can_switch && !(it.off_only && !it.on) ? '' : 'disabled'} title="${esc(it.why)}">${it.on ? 'On' : 'Off'}</button></div>
    <div class="ms"><span>${esc(it.channel)}</span>${it.sent != null ? `<span>Sent <b>${esc(fmt(it.sent))}</b></span>` : ''}${it.result != null ? `<span>${esc(it.result_label || 'Results')} <b>${esc(fmt(it.result))}</b></span>` : ''}${it.rate != null ? `<span>Rate <b>${esc(fmt(it.rate, 'pct100'))}</b>${it.target_rate != null ? ` of ${esc(fmt(it.target_rate, 'pct100'))}` : ''}</span>` : ''}</div></div>`;
  return `<div class="item"><div class="ih"><span class="dot ${it.wired && it.on ? 'on' : ''}"></span><b>${esc(it.title)}</b>
    <button type="button" class="sw ${it.on ? 'on' : ''}" data-box="${esc(it.key)}" data-on="${it.on ? 0 : 1}" ${it.can_switch ? '' : 'disabled'} title="${esc(it.can_switch ? 'Switch it' : it.reason)}">${it.on ? 'On' : 'Off'}</button></div>
    ${it.reason ? `<div class="why">${esc(it.reason)}</div>` : ''}
    <div class="ms">${it.metrics.map(m => `<span>${esc(m.label)} <b>${esc(fmt(m.value, m.unit))}</b></span>`).join('')}${it.stack ? `<span>${esc(it.stack)}</span>` : ''}</div></div>`;
}
function snapHtml(t) {
  const CP = state.snap; const pill = typeof t.pill === 'string' ? t.pill.replace(/<[^>]+>/g, '') : '';
  const kp = (t.kpis || []).slice(0, 4).map(k => { const v = k[0], kind = k[2]; const txt = typeof v === 'number' ? (kind === 'pct' ? fmt(v, 'pct') : kind === 'money' ? fmt(v, 'money') : kind === 'minutes' ? fmt(v, 'min') : fmt(v)) : (v == null ? 'Not measured' : String(v)); return `<span>${esc(k[1])} <b>${esc(txt)}</b></span>`; }).join('');
  return `<div class="item snap"><div class="ih"><span class="dot ${t.state === 'done' ? 'on' : ''}"></span><b>${esc(t.title)}</b><span class="state">${esc(pill)}</span></div><div class="ms">${kp}</div></div>`;
}
function fieldHtml(fd) {
  const id = 'f_' + fd.name.replace(/\W/g, '_');
  if (fd.type === 'select') return `<label class="fld"><span>${esc(fd.label)}</span><select name="${esc(fd.name)}" id="${id}">${fd.options.map(([v, l]) => `<option value="${esc(v)}" ${v === fd.value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  if (fd.type === 'checks') return `<div class="fld checks"><span>${esc(fd.label)}</span>${fd.options.map(([v, l]) => `<label><input type="checkbox" name="${esc(fd.name)}" value="${esc(v)}" ${(fd.value || []).includes(v) ? 'checked' : ''}>${esc(l)}</label>`).join('')}</div>`;
  if (fd.type === 'textarea') return `<label class="fld"><span>${esc(fd.label)}</span>${fd.help ? `<small>${esc(fd.help)}</small>` : ''}<textarea name="${esc(fd.name)}" id="${id}" placeholder="${esc(fd.placeholder || '')}"></textarea></label>`;
  return `<label class="fld"><span>${esc(fd.label)}</span><input name="${esc(fd.name)}" id="${id}" type="${fd.type === 'number' ? 'number' : 'text'}" inputmode="${fd.type === 'number' ? 'numeric' : 'text'}" placeholder="${esc(fd.placeholder || '')}" value="${esc(fd.value || '')}"></label>`;
}
side.addEventListener('click', e => {
  if (e.target.closest('[data-x]')) return closeSide();
  const tb = e.target.closest('[data-tab]'); if (tb) { open.tab = +tb.dataset.tab; renderSide(); const p = mulPetal(open.i); writeHash({ open:p.key, tab:p.flaps[open.tab].key }); return; }
  const tk = e.target.closest('[data-task]'); if (tk) return openTask(open.ri, +tk.dataset.task);
  const gt = e.target.closest('[data-goto]'); if (gt && +gt.dataset.goto >= 0) return openTeller(+gt.dataset.goto);
  const bx = e.target.closest('[data-box]'); if (bx) return act('box_switch', { box:bx.dataset.box, on:bx.dataset.on === '1' }, bx);
  const cp = e.target.closest('[data-camp]'); if (cp) return act('campaign_switch', { key:cp.dataset.camp, on:cp.dataset.on === '1' }, cp);
  const ex = e.target.closest('[data-extra]'); if (ex) return act(ex.dataset.extra, JSON.parse(ex.dataset.args || '{}'), ex);
});
side.addEventListener('submit', e => {
  e.preventDefault(); const form = e.target, id = form.dataset.action; if (!id) return;
  const fd = new FormData(form), args = {};
  for (const [k, v] of fd.entries()) { if (k in args) args[k] = [].concat(args[k], v); else args[k] = v; }
  form.querySelectorAll('.checks').forEach(g => { const n = g.querySelector('input') && g.querySelector('input').name; if (n) args[n] = fd.getAll(n); });
  const p = open && open.kind === 'petal' ? mulPetal(open.i) : null, f = p && p.flaps[open.tab];
  if (f && f.action && f.action.args) Object.assign(args, f.action.args);
  act(id, args, form.querySelector('button[type=submit]'));
});
async function act(action, args, btn) {
  if (btn) btn.disabled = true;
  const { ok, j } = await api('/api/lotus/act', { method:'POST', body:JSON.stringify({ funnel:state.funnel, action, args }) }).catch(e => ({ ok:false, j:{ error:String(e.message || e) } }));
  if (btn) btn.disabled = false;
  if (ok) { toast('Saved in the CRM. Reading the funnel again.'); await loadModel(true); }
  else toast(`${j.error || 'The CRM refused that change'}${j.crm ? ` <a href="${esc(j.crm)}" target="_blank" rel="noopener">Confirm it in the CRM ↗</a>` : ''}`, true);
}
function toast(html, err) { const t = $('#toast'); t.innerHTML = html; t.classList.toggle('err', !!err); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, err ? 9000 : 3500); }

// ---------- header ----------
$('#funnel').addEventListener('change', e => { state.funnel = e.target.value; closeSide(); closeTeller(); state.snap = null; writeHash(); loadModel(); });
$('#lrefresh').addEventListener('click', () => loadModel(true));
$('#palette').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.palette = b.dataset.p; applyPalette(); writeHash(); });
const sBtn = $('#sound');
sBtn.addEventListener('click', () => { soundOn = !soundOn; sBtn.classList.toggle('on', soundOn); sBtn.textContent = soundOn ? 'Sound on' : 'Sound off'; sBtn.setAttribute('aria-pressed', soundOn);
  if (soundOn) { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } });
function applyPalette() {
  rings.forEach(r => r.petals.forEach(pt => pt.mat.userData.u.uTint.value.set(r.c[state.palette])));
  document.querySelectorAll('#palette button').forEach(b => b.classList.toggle('on', b.dataset.p === state.palette));
  document.documentElement.style.setProperty('--mt', CHAKRAS[0][state.palette]);
  tint(); if (state.model) applyModel(false); if (open) renderSide();
}
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!teller.hidden) closeTeller(); else if (!side.hidden) closeSide(); } });

// ---------- picking: exact petal shape from the texture's alpha ----------
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let hover = null;
const aCan = document.createElement('canvas'), AW = 128, AH = Math.round(128 / ASPECT); aCan.width = AW; aCan.height = AH;
const aCtx = aCan.getContext('2d', { willReadFrequently:true }); aCtx.drawImage(texBase.image, 0, 0, AW, AH); const aData = aCtx.getImageData(0, 0, AW, AH).data;
const alphaAt = uv => aData[(Math.min(AH - 1, Math.floor((1 - uv.y) * AH)) * AW + Math.min(AW - 1, Math.floor(uv.x * AW))) * 4 + 3] / 255;
const allMeshes = rings.flatMap(r => r.petals.map(p => p.mesh));
function pickAt(x, y) {
  mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera);
  for (const h of ray.intersectObjects(allMeshes, false)) { if (!h.uv || alphaAt(h.uv) < 0.5) continue; return h.object.userData.pt; }
  return null;
}
canvas.addEventListener('pointermove', e => { const p = pickAt(e.clientX, e.clientY); if (hover && hover !== p) hover.liftTarget = 0; hover = p; if (p) p.liftTarget = 1; canvas.style.cursor = p ? 'pointer' : 'default'; });
canvas.addEventListener('pointerleave', () => { if (hover) hover.liftTarget = 0; hover = null; });
canvas.addEventListener('click', e => { const p = pickAt(e.clientX, e.clientY); if (!p || !state.model) return; clickPetal(p); });
function clickPetal(p) { if (p.ri === 0) openTeller(p.i); else { openTask(p.ri, p.i); playLayer(CHAKRAS[p.ri]); } }

// ---------- size: the whole flower always fits beside the sidebar ----------
const EXTENT = Math.max(...CHAKRAS.map(c => c.r + c.len * Math.cos(D2R(c.tilt)))) * 1.04;
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
  document.documentElement.style.setProperty("--sw", sideW() + "px");
  const sw = sideW(), cardRoom = w > 1100 ? 0 : 0, availW = w - sw - cardRoom - 40, availH = h - 150;
  const px = Math.min(availW, availH) / 2, fov = D2R(camera.fov), dist = EXTENT * (h / 2) / (px * Math.tan(fov / 2));
  camera.position.set(0, dist, 0.001); camera.lookAt(0, 0, 0);
  camera.setViewOffset(w, h, sw / 2, -8, w, h); camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- loop ----------
const approach = (v, t, rate, dt) => v + (t - v) * (1 - Math.exp(-rate * dt));
let last = performance.now(), clock = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now; clock += dt;
  const b = 1 + 0.005 * Math.sin(clock * Math.PI * 2 / 6); flower.scale.set(b, 1, b);
  const frac = litBlocks() / 16; cupGlow.material.uniforms.uA.value = 0.32 + 0.4 * frac + 0.05 * Math.sin(clock * 2);
  rings.forEach((r, ri) => r.petals.forEach((pt, pi) => {
    const d = pt.target - pt.fill; pt.fill = Math.abs(d) < 0.001 ? pt.target : pt.fill + Math.sign(d) * Math.min(Math.abs(d), dt * 0.6 * (1 - 0.3 * pi / r.petals.length));
    pt.fade = approach(pt.fade, pt.fadeT, 3, dt); pt.active = approach(pt.active, pt.activeT, 3, dt); pt.lift = approach(pt.lift, pt.liftTarget, 14, dt);
    pt.pulse = Math.max(0, pt.pulse - dt * 0.7);
    const u = pt.mat.userData.u;
    // glow grows with every lit block (25% each), the active ring breathes a little, a new block pulses
    const base = ri === 0 ? 0.3 * pt.fill + 0.3 * Math.floor(pt.fill * 4 + 1e-3) / 4 : 0.18 * pt.fill * (1 - pt.fade);
    u.uGlow.value = base + pt.active * 0.06 * (1 + Math.sin(clock * 2.2 + pi)) + pt.pulse * 0.8 + pt.lift * 0.15;
    u.uFill.value = pt.fill; u.uFade.value = pt.fade;
    pt.tiltG.rotation.x = -D2R(pt.baseTilt - pt.lift * 5 - pt.active * 2);
    pt.arm.position.y = pt.baseY + pt.lift * 0.05 + pt.active * 0.02;
    pt.mesh.scale.setScalar(1 + pt.active * 0.03 + pt.lift * 0.02);
  }));
  renderer.render(scene, camera); placeOverlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
applyPalette(); renderRail();

// ---------- start ----------
await loadFunnels(); writeHash(); await loadModel();
// deep links for review: #open=traffic, #open=traffic&tab=domains, #ring=ana, #ring=ana&task=3
{ const o = H.get('open'), tb = H.get('tab'), rg = H.get('ring'), tk = H.get('task');
  const pi = state.model ? state.model.petals.findIndex(p => p.key === o) : -1;
  if (pi >= 0 && tb) { const ti = state.model.petals[pi].flaps.findIndex(f => f.key === tb); openSide(pi, Math.max(0, ti)); }
  else if (pi >= 0) openTeller(pi);
  else if (rg) { const ri = CHAKRAS.findIndex(c => c.key === rg); if (ri > 0 && tk != null) openTask(ri, +tk); else if (ri >= 0) openRing(ri); } }
window.__lotus = { rings, state, CHAKRAS, pickAt, screenOf, openTeller, openSide, openTask, openRing, clickPetal, activeRing, litBlocks };
