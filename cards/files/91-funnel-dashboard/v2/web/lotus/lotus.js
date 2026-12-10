// The funnel lotus (8 Dec 2026). Five rings from the chakra table (central rule, memory chakra-attributes-central-rule):
// Muladhara 4, Svadhisthana 6, Manipura 10, Anahata 12, Vishuddha 16, always all shown. Muladhara's four petals are the
// four engines (Traffic left, Reminder top, Sales right, Nurture bottom); each fills block by block (four blocks, 25% each)
// from the funnel's real setup in the CRM, and glows brighter with every block. Tapping a petal opens its full page on the
// left (one section per block: why it matters, current outputs, the form that saves to the CRM, gaps) while the lotus docks
// top right and the open petal blinks; Done returns the lotus to the centre, glows the petal and says what was saved.
// The HUD on top shows level, XP and the funnel's money numbers; Funnel and Daily views show the stages and Tantri's leaks.
// The outer rings are the optimisation tasks, faded by distance until the ring inside is lit.
// 11 Dec (team review): only the ring being built shows, its petals numbered in funnel order and only the current one coloured;
// a finished petal opens on a white backing disc with its KPI menu (an item turns the left side into that KPI's page while the
// lotus glides to the top right); a lit ring plays its chant and title, turns, compresses and reveals the next ring.
import * as THREE from '/lotus/vendor/three.module.js';

const CHAKRAS = [
  { key:'mul', name:'Muladhara', petals:4,  bija:'LAM', hz:396, note:'C / Sa',  element:'Earth', sense:'Smell', modern:'#E0182D', classical:'#9B0D2E', yantra:'yellow square',      len:1.28, ws:1.00, tilt:36, r:0.10, y:0.58 },
  { key:'sva', name:'Svadhisthana', petals:6, bija:'VAM', hz:417, note:'D / Re', element:'Water', sense:'Taste', modern:'#FF7A00', classical:'#E34234', yantra:'white crescent',  len:1.56, ws:0.88, tilt:30, r:0.15, y:0.32 },
  { key:'man', name:'Manipura', petals:10, bija:'RAM', hz:528, note:'E / Ga',   element:'Fire', sense:'Sight',  modern:'#FFC20E', classical:'#1F2A7A', yantra:'fiery red triangle', len:1.88, ws:0.76, tilt:21, r:0.21, y:0.18 },
  { key:'ana', name:'Anahata', petals:12, bija:'YAM', hz:639, note:'F / Ma',    element:'Air', sense:'Touch',   modern:'#1FA34A', classical:'#FF2400', yantra:'smoky grey star',  len:2.22, ws:0.68, tilt:13, r:0.27, y:0.08 },
  { key:'vis', name:'Vishuddha', petals:16, bija:'HAM', hz:741, note:'G / Pa',  element:'Ether', sense:'Sound', modern:'#1E63D6', classical:'#6E5A7E', yantra:'white circle',     len:2.56, ws:0.58, tilt:6,  r:0.33, y:0.02 },
];
const OUTER = ['sva', 'man', 'ana', 'vis'];
const ENGINE_ORDER = ['traffic', 'reminder', 'sales', 'nurture']; // the order a lead moves through the funnel, and the petal numbers
const FADE = [0, 0.34, 0.52, 0.66, 0.76];     // inactive rings: further from the lit ring, fainter
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

// ---------- state, hash ----------
const H = new URLSearchParams(location.hash.slice(1));
const state = { palette: H.get('p') === 'classical' ? 'classical' : 'modern', funnel: H.get('f') || '', model: null, snap: null };
let pushNext = false; // the next hash write starts a new history entry (a petal, ring or view was opened)
function writeHash(extra = {}) {
  const h = new URLSearchParams(); if (state.funnel) h.set('f', state.funnel); if (state.palette !== 'modern') h.set('p', state.palette);
  for (const [k, v] of Object.entries(extra)) if (v != null) h.set(k, v);
  const url = '#' + h.toString(); if (url === location.hash) { pushNext = false; return; }
  if (pushNext) history.pushState(null, '', url); else history.replaceState(null, '', url); pushNext = false;
}

// ---------- renderer, scene, camera ----------
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, preserveDrawingBuffer:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap; renderer.setClearColor(0xfbfdfd, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100); camera.up.set(0, 0, -1);
const key = new THREE.DirectionalLight(0xffffff, 2.9); key.position.set(-4.6, 9.5, -5.2); key.castShadow = true;
key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left:-7, right:7, top:7, bottom:-7, near:1, far:30 });
key.shadow.radius = 9; key.shadow.blurSamples = 24; key.shadow.bias = -0.0004; scene.add(key);
scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe4ee, 0.95));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color:0x4a5470, opacity:0.2 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const tl = new THREE.TextureLoader();
const load = (u, srgb) => new Promise((res, rej) => tl.load(u, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); res(t); }, undefined, rej));
const HI = innerWidth * Math.min(devicePixelRatio || 1, 2.5) >= 1800 && renderer.capabilities.maxTextureSize >= 8192; // native resolution set (2688 x 4604) on big screens
const TX = n => HI ? `/lotus/tex/${n}_hi.webp?v=n1` : `/lotus/tex/${n}.webp?v=2k2`;
const [texBase, texMaps, texCore, texNorm] = await Promise.all([load(TX('petal_base'), true), load(TX('petal_maps'), false), load('/lotus/tex/core.webp', true), load(TX('petal_normal'), false)]);
const ASPECT = 1024 / 1754; // both texture sets (2048 x 3508 and 2688 x 4604) keep this crop

function petalGeometry(c) {
  const len = c.len, w = len * ASPECT * c.ws, g = new THREE.PlaneGeometry(w, len, 48, 112), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + len / 2, s = x / (w / 2), t = y / len;
    const cup = 0.24 * w * s * s * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
    const lift = 0.20 * len * t * t * t, pinch = 1 - 0.06 * Math.max(0, t - 0.75) / 0.25;
    p.setXYZ(i, x * pinch, cup + lift, y);
  }
  g.computeVertexNormals(); return g;
}
const blankTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blankTex.needsUpdate = true;
function petalMaterial(tint) {
  const m = new THREE.MeshPhysicalMaterial({ map:texBase, normalMap:texNorm, normalScale:new THREE.Vector2(0.9, 0.9), roughness:0.5, metalness:0, sheen:0.55, sheenRoughness:0.45, sheenColor:new THREE.Color(0xffffff), side:THREE.DoubleSide, alphaTest:0.02, transparent:true, depthWrite:true });
  m.userData.u = { uTint:{ value:new THREE.Color(tint) }, uFill:{ value:0 }, uMaps:{ value:texMaps }, uGlow:{ value:0 }, uOcc:{ value:0 }, uFade:{ value:0 }, uInfo:{ value:blankTex }, uInfoA:{ value:0 }, uSel:{ value:0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy -= grain.yz * vec2(0.028, 0.017);'))
      .replace('#include <common>', `#include <common>
        uniform vec3 uTint; uniform float uFill; uniform sampler2D uMaps; uniform float uGlow; uniform float uOcc; uniform float uFade; uniform sampler2D uInfo; uniform float uInfoA; uniform float uSel;
        // the petal's surface grain (central rule: grain visible on every petal up close). A lotus petal's skin is a field of tiny
        // conical cells, longer than wide along the petal, with faint striations along the veins. Built procedurally so it stays
        // sharp at any zoom, and faded out (anti aliased) once a cell is smaller than about two pixels.
        vec2 gHash(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
        float gCell(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 r = g + gHash(i + g) * 0.8 + 0.1 - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
          return smoothstep(0.0, 0.4, sqrt(d2) - sqrt(d1)) * (1.0 - 0.55 * d1); }
        float gStria(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i).x, gHash(i + vec2(1, 0)).x, f.x), mix(gHash(i + vec2(0, 1)).x, gHash(i + vec2(1, 1)).x, f.x), f.y); }
        // returns (height, d/du, d/dv) in petal units, already faded by screen size
        vec3 cellOctave(vec2 uv, vec2 k, float w){ // one octave of cells, faded when a cell drops under about two pixels
          vec2 p = uv * k; float fw = max(length(dFdx(p)), length(dFdy(p))); float amp = (1.0 - smoothstep(0.22, 0.6, fw)) * w;
          if (amp < 0.001) return vec3(0.0); const float e = 0.12;
          float h = gCell(p), hu = (gCell(p + vec2(e, 0.0)) - gCell(p - vec2(e, 0.0))) / (2.0 * e), hv = (gCell(p + vec2(0.0, e)) - gCell(p - vec2(0.0, e))) / (2.0 * e);
          return amp * vec3(h, hu * k.x / 250.0, hv * k.y / 250.0); }
        vec3 stria(vec2 uv, vec2 k, float w){ vec2 q = uv * k; float fq = max(length(dFdx(q)), length(dFdy(q))); float a = (1.0 - smoothstep(0.25, 0.7, fq)) * w;
          if (a < 0.001) return vec3(0.0); float s0 = gStria(q), s1 = gStria(q + vec2(0.15, 0.0)); return a * vec3(s0 - 0.5, (s1 - s0) / 0.15 * k.x / 900.0, 0.0); }
        // returns (height, d/du, d/dv): fine cells, a coarser cell layer that still reads at full-flower size, and striations along the veins
        vec3 petalGrain(vec2 uv){
          return cellOctave(uv, vec2(250.0, 245.0), 1.0) + cellOctave(uv, vec2(95.0, 93.0), 0.55) + stria(uv, vec2(900.0, 40.0), 0.35) + stria(uv, vec2(320.0, 14.0), 0.5); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float a0 = diffuseColor.a; float fw = max(fwidth(a0), 1e-4); diffuseColor.a = smoothstep(0.5 - fw, 0.5 + fw, a0); } // crisp one pixel anti aliased edge
        vec3 grain = petalGrain(vMapUv);
        diffuseColor.rgb *= 1.0 + 0.085 * (grain.x - 0.4); // each cell catches a little more light at its tip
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
        diffuseColor.rgb = mix(diffuseColor.rgb, tinted, uSel * 0.5 * (1.0 - amt)); // the current petal: coloured before its first block is lit
        float aSoft = texture2D(map, vMapUv, 3.0).a;
        float rim = clamp((0.97 - aSoft)/0.35, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint*0.92, rim*mix(0.32*front, 0.22, uFade));
        diffuseColor.rgb *= 1.0 - uOcc*(1.0 - smoothstep(0.0, 0.42, v));
        float wet = exp(-pow((vv-edge)/0.03, 2.0)) * step(0.001,uFill) * step(uFill,0.999) * 0.35;
        diffuseColor.rgb += wet*(uTint*0.6+0.4)*mp.r;
        // inactive: faded toward the paper, keeping a faint hint of the chakra colour
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.985,0.99,0.99), uTint, 0.07), uFade);
        // the opened petal carries its own numbers, printed on the petal
        vec4 inf = texture2D(uInfo, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, inf.rgb, inf.a * uInfoA);`)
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
    const pt = { ri, i, mesh, mat, tiltG, arm, baseTilt:c.tilt + hi * 4, baseY:c.y + hi * 0.06, fill:0, target:0, lift:0, liftTarget:0, glow:0, glowT:-1, pulse:0, fade:0, fadeT:0, active:0, activeT:0, open:0, openT:0, show: ri === 0 ? 1 : 0, showT: ri === 0 ? 1 : 0, comp:0, compT:0, sel:0, selT:0, complete:false, infoS:null, infoL:null, infoKeyS:'', infoKeyL:'', genS:0 };
    pt.baseOrder = mesh.renderOrder; mesh.userData.pt = pt; petals.push(pt);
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
// the menu backing: a big white translucent disc behind a finished petal that was clicked, so it comes to the front and its KPI
// menu reads on the disc around it (11 Dec review). Parented to the petal's arm, so it sits on the petal's own axis.
const backing = new THREE.Mesh(new THREE.CircleGeometry(1, 160), new THREE.ShaderMaterial({ transparent:true, depthTest:false, depthWrite:false, uniforms:{ uA:{ value:0 }, uTint:{ value:new THREE.Color(0xffffff) } },
  vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader:`uniform float uA; uniform vec3 uTint; varying vec2 vUv; void main(){ float d=distance(vUv,vec2(0.5))*2.0; float fw=max(fwidth(d),1e-4); float body=1.0-smoothstep(1.0-fw*1.5,1.0,d);
    float rim=smoothstep(0.955,0.99,d)*body; vec3 col=mix(vec3(1.0), uTint, 0.05*(1.0-d)+0.6*rim); gl_FragColor=vec4(col, uA*(0.9*body+0.1*rim)); }` }));
backing.rotation.x = -Math.PI / 2; backing.renderOrder = 110; backing.visible = false;

// ---------- sound: bija chant on the table note over the table frequency; off until turned on ----------
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
let soundOn = store.get('lotus.sound') !== 'off', actx = null; // on unless turned off: the chant plays when a ring is lit
const chants = Object.fromEntries(CHAKRAS.map(c => [c.key, Object.assign(new Audio(`/lotus/audio/chant_${c.bija.toLowerCase()}.mp3`), { preload:'none', volume:0.85 })]));
function playLayer(c) {
  if (!soundOn) return; actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.type = 'sine'; o.frequency.value = c.hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 4.8);
  o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 5);
}
function chantFor(c) { if (!soundOn) return; playLayer(c); const a = chants[c.key]; a.preload = 'auto'; a.currentTime = 0; a.play().catch(() => {}); }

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
const cur = () => (state.model && state.model.currency) || 'INR';
function fmt(v, unit, currency) {
  if (v == null || (typeof v === 'number' && !isFinite(v))) return 'Not measured';
  if (typeof v !== 'number') return String(v);
  if (unit === 'pct') return `${(Math.round(v * 1000) / 10).toLocaleString('en-US')}%`;
  if (unit === 'pct100') return `${(Math.round(v * 10) / 10).toLocaleString('en-US')}%`;
  if (unit === 'min') return `${Math.round(v)} min`;
  if (unit === 'money') {
    const compact = Math.abs(v) >= 100000;
    try { return new Intl.NumberFormat('en-US', { style:'currency', currency:currency || cur(), maximumFractionDigits: compact ? 1 : 0, notation: compact ? 'compact' : 'standard' }).format(v); }
    catch { return `${Math.round(v).toLocaleString('en-US')} ${currency || cur()}`; }
  }
  if (unit === 'credits') return `${Math.round(v).toLocaleString('en-US')} cr`;
  return Math.abs(v) >= 100000 ? new Intl.NumberFormat('en-US', { notation:'compact', maximumFractionDigits:1 }).format(v) : Math.round(v).toLocaleString('en-US');
}
const benchTxt = k => k.bench && k.bench.typical != null ? `Benchmark ${fmt(k.bench.typical, k.unit === 'pct100' ? 'pct100' : 'pct')}`
  : k.benchmark && k.benchmark.typical != null ? `Benchmark ${fmt(k.benchmark.typical, k.benchmark.unit || k.unit, k.benchmark.currency || k.currency)}`
  : (k.target != null ? `Target ${fmt(k.target, k.unit)}` : '');

// ---------- the model on the flower ----------
const mulPetal = i => state.model && state.model.petals[i];
const ringTasks = ri => ri === 0 ? [] : ((state.model && state.model.outer[OUTER[ri - 1]]) || []);
function ringLit(ri) { // a ring is lit when every petal in it is complete
  if (!state.model) return false;
  return ri === 0 ? state.model.petals.every(p => p.blocks >= 4) : ringTasks(ri).length > 0 && ringTasks(ri).every(t => t.done);
}
const activeRing = () => { for (let ri = 0; ri < rings.length; ri++) if (!ringLit(ri)) return ri; return rings.length - 1; };
const litBlocks = () => state.model ? state.model.petals.reduce((s, p) => s + p.blocks, 0) : 0;
let prevActive = null, momentArmed = 0; // a ring moment plays when a save in this tab lights a ring (a counter: overlapping saves)
function applyModel(first) {
  decalGen++;
  if (first && moment) { moment = null; momentRot = 0; $('#moment').hidden = true; } // a new funnel: no moment carries over
  const a = activeRing(), cur = nextOpen();
  rings.forEach((r, ri) => r.petals.forEach((pt, i) => {
    let target;
    if (ri === 0) { const p = mulPetal(i); const nb = p ? p.blocks : 0; if (!first && pt.blocks != null && nb > pt.blocks) pt.pulse = 1; pt.blocks = nb; target = nb / 4; }
    else { const t = ringTasks(ri)[i]; target = t ? (t.done ? 1 : Math.max(0, Math.min(1, t.progress || 0))) : 0; }
    pt.target = target; if (first) pt.fill = 0;
    pt.complete = ri === 0 ? (mulPetal(i) || {}).blocks >= 4 : !!(ringTasks(ri)[i] || {}).done;
    const isCur = !!cur && ((cur.kind === 'petal' && ri === 0 && cur.i === i) || (cur.kind === 'ring' && cur.ri === ri && cur.task === i));
    pt.selT = isCur ? 1 : 0; pt.cur = isCur;
    // only the ring being built shows: inner lit rings rest compressed, outer rings stay hidden until the ring inside is lit
    pt.showT = ri <= a ? 1 : 0; pt.compT = ri < a ? 1 : 0;
    pt.fadeT = ri === a && !pt.complete && !isCur ? 0.42 * (1 - target) : ri <= a ? 0 : FADE[Math.min(FADE.length - 1, ri - a)];
    if (first) { pt.show = pt.showT; pt.comp = pt.compT; }
    pt.activeT = ri === a ? 1 : 0;
  }));
  if (first || prevActive == null) ext.v = extOf(a);
  else if (a > prevActive && momentArmed > 0) startMoment(prevActive, a);
  prevActive = a;
  // the menu and KPI page are for finished, visible petals only (completeness can change when the Control Panel merges)
  const mo = route.open && (route.open.menu || route.open.kind === 'kpi') ? openedPetal() : null;
  if (mo && (!mo.complete || !mo.showT)) setTimeout(() => go({ view:'lotus', open: mo.ri === 0 ? { kind:'petal', i:mo.i } : { kind:'ring', ri:mo.ri, task:mo.i } }), 0);
  const lit = [...CHAKRAS].reverse().find((c, k) => ringLit(CHAKRAS.length - 1 - k));
  if (lit) drawYantra(lit, !first); else yEl.style.opacity = 0;
  const frac = litBlocks() / 16, c0 = CHAKRAS[a][state.palette];
  $('#aura').style.background = `radial-gradient(circle at var(--ax,50%) var(--ay,50%), ${hexA(c0, 0.05 + 0.22 * frac)} 0%, ${hexA(c0, 0.02 + 0.08 * frac)} 34%, transparent 62%)`;
  renderRail(); renderCards(); renderHud(); renderMega();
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
    const res = ((SNAP[p.key] || {})[f.key] || []).concat((f.snap_ids || []).map(id => new RegExp(`^${id}$`)));
    f.snap = tiles.filter(t => res.some(re => re.test(t.id)));
    const req = (SNAP_DONE[p.key] || {})[f.key]; if (req && !f.done) { const t = tiles.find(x => x.id === req); if (t && t.state === 'done') { f.done = true; f.status += ' · set in the Control Panel'; } }
  }
  for (const p of m.petals) p.blocks = p.flaps.filter(f => f.done).length;
  const T = (CP.c && CP.c.T4) || {}; const tr = m.petals.find(p => p.key === 'traffic');
  if (tr && T.reached) {
    const over = [{ label:'People reached', value:T.reached, unit:'count' }, { label:'Registrations', value:T.reg, unit:'count' }, { label:'Registration rate', value:T.reached ? T.reg / T.reached : null, unit:'pct' }, { label:'Page visits', value:T.page_visits, unit:'count' }];
    tr.kpis = over.concat(tr.kpis.filter(k => !over.some(o => o.label === k.label)));
  }
  // costs: the Control Panel's cost model (USD). Per lead and per call use the same rule as its boxes: cost of one webinar over the average per webinar of the last 4.
  const C0 = CP.M && CP.M.model && CP.M.model.costs, tot = C0 && C0.total, hs = (m.hud && m.hud.stats) || [];
  if (tot && hs.length) {
    const per = k => { const n = ((CP.c && CP.c.T4) || {})[k] / ((CP.c && CP.c.N4) || 1); return n && tot.webinar != null ? tot.webinar / n : null; };
    const un = tot.unpriced ? ` · ${tot.unpriced} price${tot.unpriced === 1 ? '' : 's'} not entered` : '';
    const set = (key, v, sub) => { const st = hs.find(x => x.key === key); if (st && v != null) Object.assign(st, { value:v, currency:'USD', sub:sub + un }); };
    set('cost_month', tot.month, C0.month_label || 'this month');
    set('cost_per_call', per('booked'), 'per call booked');
    set('cost_per_lead', per('reg'), 'per registration');
  }
}

// ---------- loading ----------
async function api(path, opt) { const r = await fetch(path, { credentials:'same-origin', headers:{ 'content-type':'application/json' }, ...opt }); const j = await r.json().catch(() => ({})); if (r.status === 401) { location.reload(); throw new Error('signed out'); } return { ok:r.ok, status:r.status, j }; }
let statusText = 'Reading the funnel from the CRM', statusErr = false;
const setStatus = (t, err) => { statusText = t; statusErr = !!err; renderCrumbs(); };
async function loadFunnels() {
  const { ok, j } = await api('/api/lotus/funnels');
  const sel = $('#funnel'); if (!ok) { sel.innerHTML = '<option>Funnels did not load</option>'; return; }
  if (!state.funnel) state.funnel = j.main;
  const fs = j.funnels || []; fs.sort((a, b) => (a.id === j.main ? -1 : b.id === j.main ? 1 : (a.status === 'live') === (b.status === 'live') ? 0 : a.status === 'live' ? -1 : 1));
  sel.innerHTML = fs.map(f => `<option value="${esc(f.id)}">${esc(f.name)}${f.status && f.status !== 'live' ? ` (${esc(f.status)})` : ''}</option>`).join('')
    + '<option value="__new">+ Start a new funnel (webinar, VSL, book a call) in the CRM</option>';
  sel.value = state.funnel;
}
let loadSeq = 0;
async function loadModel(fresh) {
  const my = ++loadSeq; setStatus('Reading the funnel from the CRM');
  const { ok, j } = await api(`/api/lotus?funnel=${encodeURIComponent(state.funnel)}${fresh ? '&fresh=1' : ''}`);
  if (my !== loadSeq) return;
  if (!ok || j.error) { setStatus(`The CRM did not answer: ${j.error || 'try Refresh'}`, true); return; }
  const first = !state.model || state.model.funnel.id !== j.funnel.id;
  if (j.main && state.snap) mergeSnapshot(j, state.snap); // lit state includes the Control Panel before applyModel, so a save that lights a ring is seen once, armed
  state.model = j; applyModel(first); setStatus(hintText());
  const ft = $('#ftype'); ft.hidden = !j.type; if (j.type) ft.textContent = j.type.label;
  if (j.main) loadSnapshot().then(CP => { if (my !== loadSeq || !CP) return; state.snap = CP; mergeSnapshot(state.model, CP); applyModel(false); setStatus(hintText()); renderPage(true); });
  renderPage(true);
}
function hintText() {
  const m = state.model; if (!m) return '';
  const left = 16 - litBlocks();
  const nx = nextOpen(), nm = nx && (nx.kind === 'petal' ? `petal ${petalNum(rings[0].petals[nx.i])}, ${mulPetal(nx.i).name}` : `petal ${nx.task + 1} of ${CHAKRAS[nx.ri].name}`);
  return (left ? `${16 - left} of 16 Muladhara blocks lit.` : `Muladhara is lit.`) + (nm ? ` Next: ${nm}. Tap a petal to open it.` : ' Every ring is lit.');
}

// ---------- the game bar: the funnel's main stats, always on top ----------
const shown = {}; // last shown value per stat, so a change counts up and flashes
const BIZ = [ // the CRM map's stats strip, same order, labels and icons; each tile opens the petal that owns the number
  ['pipeline_value', 'cols', 'sales'], ['leads', 'users', 'traffic'], ['calls_booked', 'cal', 'sales'], ['rev_growth', 'chart', 'sales'],
  ['value_per_call', 'phone', 'sales'], ['value_per_lead', 'users', 'traffic'], ['cost_month', 'dollar', 'traffic'], ['credits_month', 'spark', null]];
function renderHud() {
  const m = state.model; if (!m) return;
  const lit = litBlocks(), a = activeRing(), c = CHAKRAS[a];
  const tasksDone = OUTER.reduce((s, k, i) => s + ringTasks(i + 1).filter(t => t.done).length, 0);
  const xp = lit * 25 + tasksDone * 10, xpMax = 16 * 25 + 44 * 10;
  const leaks = (m.leaks || []).filter(l => !l.ok).length;
  const stats = (m.hud && m.hud.stats) || [], S = k => stats.find(s => s.key === k);
  const tip = s => esc([s.sub, s.how].filter(Boolean).join('. '));
  $('#hud').innerHTML = BIZ.map(([k, ic, pk]) => {
    let s = S(k); if (!s) return '';
    if (k === 'cost_month') { const cc = S('cost_per_call'), cl = S('cost_per_lead'); s = { ...s, how: [s.how, cc && cc.value != null ? `${fmt(cc.value, 'money', cc.currency)} per call` : '', cl && cl.value != null ? `${fmt(cl.value, 'money', cl.currency)} per lead` : ''].filter(Boolean).join('. ') }; }
    const prev = shown[k]; const up = prev != null && s.value != null && s.value !== prev; shown[k] = s.value;
    const none = s.value == null, pi = pk ? m.petals.findIndex(p => p.key === pk) : -1;
    const val = none ? (k === 'rev_growth' ? 'Not connected yet' : (s.sub || 'Not measured')) : k === 'credits_month' ? `${Math.round(s.value).toLocaleString('en-US')} credits` : (k === 'rev_growth' && s.value > 0 ? '+' : '') + fmt(s.value, s.unit, s.currency);
    return `<div class="bz ${none ? 'none' : ''} ${up ? 'flash' : ''}" data-biz="${k}" data-petal="${pi >= 0 ? pi : ''}" title="${tip(s)}"><span class="bl2"><svg class="i s12"><use href="#i-${ic}"/></svg>${esc(s.label)}</span><b ${up && k !== 'credits_month' ? `data-from="${prev}" data-v="${s.value}" data-u="${esc(s.unit || '')}" data-c="${esc(s.currency || '')}"` : ''}>${esc(val)}</b></div>`;
  }).join('');
  $('#hud').querySelectorAll('b[data-from]').forEach(el => countUp(el, +el.dataset.from, +el.dataset.v, el.dataset.u, el.dataset.c));
  // the top pill: revenue this month and what the equation works out to, then setup progress
  const rv = S('revenue_month'), eq = m.equation || {};
  $('#revpill').textContent = rv && rv.value != null ? fmt(rv.value, 'money', rv.currency) : fmt(0, 'money', m.currency);
  $('#revsub').textContent = eq.projected != null ? `${fmt(eq.projected, 'money', eq.currency || m.currency)} worked out` : '';
  $('#revseg').title = `Revenue ${rv ? rv.sub || '' : ''}. Worked out = ${eq.formula || 'the funnel equation'} at today's rates.`;
  const doneN = lit + tasksDone; $('#setpct').textContent = Math.round(doneN / 60 * 100) + '%'; $('#setn').textContent = `${doneN} of 60`;
  $('#lvtxt').textContent = `Level ${a + 1} · ${c.name}`; $('#xpbar').style.width = (xp / xpMax * 100).toFixed(1) + '%';
  $('#lvlseg').dataset.ring = a; $('#lvlseg').title = `${xp.toLocaleString('en-US')} XP. ${lit} of 16 blocks lit, ${tasksDone} of 44 tasks done. Every lit block is 25 XP, every done task 10 XP.`;
  $('#leakn').textContent = leaks; $('#tantri').classList.toggle('hot', !!leaks); $('#tantri').title = leaks ? `Tantri found ${leaks} leak${leaks === 1 ? '' : 's'}` : 'Tantri found no leaks';
  measureTop();
}
function countUp(el, a, b, unit, c) {
  const t0 = performance.now(), D = 900;
  const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(a + (b - a) * e, unit, c); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
$('#hud').addEventListener('click', e => { const t = e.target.closest('.bz'); if (!t) return; if (t.dataset.petal !== '') go({ view:route.view, open:{ kind:'petal', i:+t.dataset.petal } }); else go({ view:'daily', open:null }); });
$('#lvlseg').addEventListener('click', () => { const ri = +$('#lvlseg').dataset.ring || 0; go({ view:route.view, open: ri === 0 ? { kind:'petal', i:3 } : { kind:'ring', ri } }); });
$('#setupseg').addEventListener('click', () => go({ view:'daily', open:null }));
[$('#tantri'), $('#outl')].forEach(b => b.addEventListener('click', () => go({ view:'daily', open:null })));

// ---------- rail: one button per ring ----------
function renderRail() {
  const lit = litBlocks();
  $('#rail').innerHTML = `<span class="lit">${Math.round(lit / 16 * 100)}% lit</span>` + CHAKRAS.map((c, ri) => {
    const n = ri === 0 ? `${lit}/16` : `${ringTasks(ri).filter(t => t.done).length}/${c.petals}`;
    return `<button type="button" data-ring="${ri}" title="${esc(c.name)}: ${c.petals} petals, ${c.bija}, ${c.hz} Hz"><i style="background:${c[state.palette]}"></i>${esc(c.name)}<small>${n}</small></button>`;
  }).join('');
}
$('#rail').addEventListener('click', e => { const b = e.target.closest('button[data-ring]'); if (!b) return; const ri = +b.dataset.ring; go({ view:route.view, open: ri === 0 ? { kind:'petal', i:3 } : { kind:'ring', ri } }); });

// ---------- KPI cards in the corners, one per engine, tied to its petal by a line ----------
const petalNum = pt => pt.ri === 0 ? (ENGINE_ORDER.indexOf((mulPetal(pt.i) || {}).key) + 1 || pt.i + 1) : pt.i + 1; // Traffic 1, Reminder 2, Sales 3, Nurture 4
const CORNER = ['tl', 'tr', 'br', 'bl']; // Reminder (top petal), Sales (right), Nurture (bottom), Traffic (left), clockwise
function renderCards() {
  const m = state.model; if (!m) return;
  $('#cards').innerHTML = m.petals.map((p, i) => `<button type="button" class="card" data-petal="${i}" data-c="${CORNER[i]}">
    <div class="k"><i></i>${esc(p.name)}<em>${p.blocks * 25}%</em></div>
    <div class="bar">${[0, 1, 2, 3].map(k => `<s class="${k < p.blocks ? 'on' : ''}"></s>`).join('')}</div>
    ${p.kpis.slice(0, 3).map(k => `<div class="row"><span>${esc(k.label)}</span><b>${esc(fmt(k.value, k.unit))}</b></div>`).join('')}</button>`).join('');
  $('#halos').innerHTML = m.petals.map(() => '<i class="halo"></i>').join('');
  // no names on the lotus: every petal of the ring being built carries its number in funnel order (11 Dec review)
  $('#labels').innerHTML = rings.flatMap((r, ri) => r.petals.map((pt, i) => `<b class="pnum ${pt.complete ? 'done' : ''} ${pt.cur ? 'cur' : ''}" data-r="${ri}" data-i="${i}" style="--c:${r.c[state.palette]}">${petalNum(pt)}</b>`)).join('');
}
$('#cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) go({ view:route.view, open:{ kind:'petal', i:+b.dataset.petal } }); });
const tv = new THREE.Vector3();
// ---------- every petal's numbers, printed on the petal as boxes styled like the Control Panel's node boxes ----------
// Collapsed: the node's 3 main metrics. Opened: title, status and the same 3 boxes larger; every other metric unfolds out of
// the petal as paper squares (the fortune teller, below). Central rule: no pop-ups, all of it lives on the lotus or the sidebar.
const ICW = 1536, ICH = Math.round(1536 / ASPECT), iv = new THREE.Vector3();
const kbox = (k, block) => {
  const v = k.value, none = v == null;
  const box = { l:k.label, v: none ? 'Not measured' : fmt(v, k.unit, k.currency), none, block: block || k.block || null };
  if (!none && k.target != null && k.target > 0) { const q = v / k.target; box.q = q; box.of = `of ${fmt(k.target, k.unit, k.currency)} · ${Math.round(q * 100)}%`; }
  return box;
};
function infoOf(pt) {
  if (pt.ri === 0) { const p = mulPetal(pt.i); if (!p) return null;
    const ks = (p.kpis || []).map(k => kbox(k)), seen = new Set(ks.map(b => b.l));
    const flapKs = (p.flaps || []).flatMap(f => (f.kpis || []).filter(k => !seen.has(k.label) && seen.add(k.label)).map(k => ({ ...kbox(k, f.key), ctx:f.title })));
    return { title:p.name, sub:`${p.blocks} of 4 blocks lit`, main:ks.slice(0, 3), rest:[...ks.slice(3), ...flapKs], dark:pt.target >= 0.45 }; }
  const t = ringTasks(pt.ri)[pt.i]; if (!t) return null; const locked = pt.ri > activeRing(), mt = t.metric;
  const status = locked ? `Locked until ${CHAKRAS[pt.ri - 1].name} is lit` : t.done ? 'Done' : 'To do';
  const main = mt ? [kbox({ label:mt.label, value:mt.value, unit:mt.unit, target:mt.target }), { l:'Target', v:fmt(mt.target, mt.unit) }, { l:'Progress', v: t.done ? 'Done' : `${Math.round((t.progress || 0) * 100)}%` }]
    : [{ l:'Status', v: t.done ? 'Done' : 'To do' }, { l:'Progress', v:`${Math.round((t.progress || 0) * 100)}%` }];
  const eng = state.model.petals.find(p => p.key === t.engine);
  const rest = [{ l:'Status', v: locked ? 'Locked' : t.done ? 'Done' : 'To do' }, { l:'Engine', v: eng ? eng.name : (t.engine || 'Funnel') }, { l:'Chakra', v:`${CHAKRAS[pt.ri].name} · ${CHAKRAS[pt.ri].bija}` }];
  return { title:t.title, sub:status, main, rest, dark:pt.target >= 0.6 && !locked };
}
function uvScreen(pt, u, v) { // a point on the petal surface by its texture position, in page pixels
  const c = rings[pt.ri].c, len = c.len, w = len * ASPECT * c.ws;
  iv.set((u - 0.5) * w, 0.2 * len * v ** 3 + 0.02, v * len); pt.mesh.localToWorld(iv); iv.project(camera);
  return [(iv.x + 1) / 2 * innerWidth, (1 - iv.y) / 2 * innerHeight];
}
const FONT = '"Inter", "SF Pro Text", system-ui, sans-serif';
const BOXC = { bg:'rgba(239,237,248,.94)', line:'rgba(20,16,60,.16)', ink:'#16142a', mut:'#5d5a74', dim:'#8a87a0', ok:'#139a5f', mid:'#e0a43a', lo:'#d6334a' }; // the Control Panel's light tokens
function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function fitText(x, t, w) { t = String(t); if (x.measureText(t).width <= w) return t; const ab = t.match(/\(([^)]{1,8})\)\s*$/); if (ab && x.measureText(ab[1]).width <= w) return ab[1]; while (t.length > 2 && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
function drawBox(x, b, X, Y, W, H, k) { // one node box: value over label, and a target bar when the metric has a target
  x.save(); x.shadowColor = 'rgba(30,20,90,.10)'; x.shadowBlur = 6 * k; x.shadowOffsetY = 1.5 * k;
  rr(x, X, Y, W, H, 10); x.fillStyle = BOXC.bg; x.fill(); x.restore();
  rr(x, X + .5, Y + .5, W - 1, H - 1, 9.5); x.strokeStyle = BOXC.line; x.lineWidth = 1; x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  x.fillStyle = b.none ? BOXC.dim : BOXC.ink; x.font = `${b.none ? 600 : 750} ${b.none ? 13 : 17}px ${FONT}`; x.fillText(fitText(x, b.v, W - 16), X + 8, Y + 23);
  x.fillStyle = BOXC.mut; x.font = `500 11px ${FONT}`; x.fillText(fitText(x, b.l, W - 16), X + 8, Y + 39);
  if (b.q != null) { const c = b.q >= 1 ? BOXC.ok : b.q >= 0.7 ? BOXC.mid : BOXC.lo;
    x.fillStyle = c; x.font = `600 10.5px ${FONT}`; x.fillText(fitText(x, b.of, W - 16), X + 8, Y + 54);
    rr(x, X + 8, Y + H - 11, W - 16, 4, 2); x.fillStyle = 'rgba(20,16,60,.09)'; x.fill();
    rr(x, X + 8, Y + H - 11, Math.max(4, (W - 16) * Math.min(1, b.q)), 4, 2); x.fillStyle = c; x.fill(); }
}
// big: the opened petal (title, status, 3 boxes, 1536 wide canvas). Small: a collapsed petal (3 boxes only, smaller canvas).
function drawInfo(pt, big) {
  const inf = pt.inf || infoOf(pt); if (!inf) return;
  const key = JSON.stringify([inf.title, inf.sub, inf.main, inf.dark]) + innerWidth + 'x' + innerHeight + ':' + rotKey + (big ? ':' + Math.round(view.t * 20) : '');
  const kk = big ? 'infoKeyL' : 'infoKeyS'; if (pt[kk] === key) return; pt[kk] = key;
  const cw = big ? ICW : pt.ri === 0 ? 1024 : 512, ch = Math.round(cw / ASPECT);
  const CV = big ? (pt.leaf ? 0.64 : pt.ri === 0 ? 0.46 : 0.6) : (pt.ri === 0 ? 0.42 : 0.79), C = uvScreen(pt, 0.5, CV), U = uvScreen(pt, 0.6, CV), V = uvScreen(pt, 0.5, CV + 0.1);
  // canvas to screen: +x along the petal's width, up the canvas toward the tip; invert it so the boxes are drawn in screen pixels, upright
  const m00 = (U[0] - C[0]) / (0.1 * cw), m10 = (U[1] - C[1]) / (0.1 * cw), m01 = (V[0] - C[0]) / (-0.1 * ch), m11 = (V[1] - C[1]) / (-0.1 * ch);
  const det = m00 * m11 - m01 * m10; if (!isFinite(det) || Math.abs(det) < 1e-9) return;
  const a = m11 / det, b = -m10 / det, c = -m01 / det, d = m00 / det;
  const WF = big ? (pt.leaf ? 0.62 : 0.74) : pt.ri === 0 ? 0.72 : 0.5, LF = big ? (pt.leaf ? 0.5 : 0.6) : pt.ri === 0 ? 0.6 : 0.34; // collapsed outer petals print near the tip, the part the inner rings leave visible
  const wPx = Math.hypot(U[0] - C[0], U[1] - C[1]) * 10 * WF, lPx = Math.hypot(V[0] - C[0], V[1] - C[1]) * 10 * LF;
  const vertical = Math.abs(V[1] - C[1]) >= Math.abs(V[0] - C[0]);
  const maxW = vertical ? wPx : lPx, maxH = vertical ? lPx : wPx;
  const tex = big ? 'infoL' : 'infoS';
  const cv = pt[tex] ? pt[tex].image : Object.assign(document.createElement('canvas'), { width:cw, height:ch });
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cw, ch);
  const boxes = inf.main, n = boxes.length, BW = 118, BH = boxes.some(o => o.q != null) ? 66 : 50, G = 8;
  const head = 0; // no text on the petals (11 Dec review): the number badge and the menu carry the name
  // pick the grid (a row of 3, or a column of 3) that prints the boxes biggest while staying inside the petal
  const lay = cols => { const rows = Math.ceil(n / cols), w0 = cols * BW + (cols - 1) * G, h0 = head + rows * BH + (rows - 1) * G; return { cols, w0, h0, k:Math.min(big ? 2.4 : 1.6, maxW / w0, maxH / h0) }; };
  const best = [lay(n), lay(1), lay(2), lay(3)].filter(o => o.cols <= n).sort((p, q) => q.k - p.k)[0], k = Math.max(0.25, best.k);
  x.setTransform(a * k, b * k, c * k, d * k, cw / 2, ch * (1 - CV));
  let y = -best.h0 / 2;
  boxes.forEach((o, i) => { const col = i % best.cols, row = Math.floor(i / best.cols); drawBox(x, o, -best.w0 / 2 + col * (BW + G), y + row * (BH + G), BW, BH, k); });
  if (!pt[tex]) { pt[tex] = new THREE.CanvasTexture(cv); pt[tex].colorSpace = THREE.SRGBColorSpace; pt[tex].anisotropy = renderer.capabilities.getMaxAnisotropy(); }
  pt[tex].needsUpdate = true;
}
let decalGen = 1, rotKey = 0; // rotKey: the lotus's resting turn; boxes redraw upright once a turn settles, never during it // bumped when the model or the screen changes: collapsed petals redraw their boxes a few per frame
function drawCollapsed() {
  let budget = 4;
  for (const r of rings) for (const pt of r.petals) { if (budget <= 0) return; if (pt.genS === decalGen || pt.open > 0.01) continue; pt.genS = decalGen; const was = pt.infoKeyS; drawInfo(pt, false); if (pt.infoKeyS !== was) budget--; }
}

// ---------- the fortune teller, in petals: the opened petal grows and petal-shaped leaves fan out behind it ----------
// One leaf per block of the node (plus one for the node's other numbers). Each leaf is the same petal, hinged at the petal's
// base and turned out in the petal's own plane, one after another, like a paper fortune teller opening; each carries that
// block's metrics as boxes. Click a leaf to jump to its block in the sidebar.
const LEAVES = [], LEAF_N = 6;
function leafGroups(pt) {
  if (pt.ri === 0) { const p = mulPetal(pt.i); if (!p) return [];
    const ks = (p.kpis || []).map(k => kbox(k)), gs = [];
    if (ks.length > 3) gs.push({ title:'More numbers', sub:p.name, main:ks.slice(3, 9), block:null, done:true });
    for (const f of p.flaps || []) gs.push({ title:f.title, sub: f.done ? 'Lit' : (f.status || 'To do'), main:(f.kpis || []).slice(0, 6).map(k => kbox(k, f.key)), block:f.key, done:!!f.done });
    return gs.filter(g => g.main.length).slice(0, LEAF_N); }
  const inf = infoOf(pt); return inf && inf.rest.length ? [{ title:'Details', sub:inf.title, main:inf.rest, block:null, done:false }] : [];
}
function leafFor(k) {
  if (LEAVES[k]) return LEAVES[k];
  const mat = petalMaterial(0xffffff), g = new THREE.Group(), mesh = new THREE.Mesh(rings[0].petals[0].mesh.geometry, mat);
  mesh.castShadow = true; mesh.customDepthMaterial = depthMat; mat.depthTest = false; g.add(mesh); g.visible = false;
  const lf = { k, g, mesh, mat, t:0, ri:0, i:-1, infoL:null, infoKeyL:'', inf:null, owner:null, leaf:true }; mesh.userData.pt = lf;
  return (LEAVES[k] = lf);
}
let leafOwner = null;
function syncLeaves(dt) {
  const op = openedPetal(), want = op && view.side && route.open.kind !== 'kpi' && op.openT === 1 ? op : null;
  if (want !== leafOwner) { // fold the old fan away at once, then grow a new one on the opened petal
    LEAVES.forEach(l => { l.g.visible = false; l.t = 0; if (l.g.parent) l.g.parent.remove(l.g); l.inf = null; l.infoKeyL = ''; });
    leafOwner = want;
    if (want) leafGroups(want).forEach((gr, k) => { const l = leafFor(k); l.inf = gr; l.ri = want.ri; l.owner = want; l.mesh.geometry = want.mesh.geometry; l.infoKeyL = '';
      const c = rings[want.ri].c, u = l.mat.userData.u; u.uTint.value.set(c[state.palette]); u.uFill.value = gr.done ? 0.9 : 0.18; u.uFade.value = 0; u.uOcc.value = 0; u.uGlow.value = 0.05;
      want.tiltG.add(l.g); l.g.visible = true; l.g.rotation.set(0, 0, 0); });
  }
  if (!leafOwner) return;
  const o = leafOwner.open, n = LEAVES.filter(l => l.inf).length, step = leafOwner.ri === 0 ? 0.5 : 0.34;
  LEAVES.forEach(l => { if (!l.inf) return;
    // fan order: right, left, then further out on each side; the main petal stays on top of all of them
    const side = l.k % 2 ? -1 : 1, ring = Math.floor(l.k / 2) + 1, target = side * ring * step * (n === 1 ? 1 : 1);
    const go = o > 0.85 ? 1 : 0; l.t = approach(l.t, go, 5.5 - l.k * 0.45, dt);
    const e = l.t * l.t * (3 - 2 * l.t), ek = Math.max(0, Math.min(1, (e - l.k * 0.06) / (1 - l.k * 0.06)));
    l.g.rotation.y = target * ek; l.g.position.y = -0.012 * (l.k + 1);
    const ms = leafOwner.mesh.scale, lsc = 0.98 - 0.02 * ring; l.mesh.scale.set(ms.x * lsc, ms.y * lsc, ms.z * lsc);
    l.mesh.renderOrder = leafOwner.baseOrder - (leafOwner.baseOrder % 10) - 2 - l.k; l.mat.depthTest = false; l.mat.depthWrite = false; // leaves fan out behind: under the petal's own ring and the rings in front, over the rings behind
    if (ek > 0.95) drawInfo(l, true);
    const u = l.mat.userData.u; u.uInfo.value = l.infoL || blankTex; u.uInfoA.value = approach(u.uInfoA.value, ek > 0.95 && l.infoL ? 1 : 0, 7, dt);
  });
}

function screenOf(pt, along) { // a point along a petal's centre line, in page pixels
  const len = rings[pt.ri].c.len; tv.set(0, 0.2 * len * along ** 3 + 0.03, len * along); pt.mesh.localToWorld(tv); tv.project(camera);
  return [(tv.x + 1) / 2 * innerWidth, (1 - tv.y) / 2 * innerHeight];
}
function placeOverlay() {
  const m = state.model; if (!m) return;
  tv.set(0, 0.62, 0).project(camera); const cx = (tv.x + 1) / 2 * innerWidth, cy = (1 - tv.y) / 2 * innerHeight;
  yEl.style.left = cx + 'px'; yEl.style.top = cy + 'px'; yEl.style.transform = `translate(-50%,-50%) scale(${(cam.px / cam.pxHome).toFixed(3)})`;
  document.documentElement.style.setProperty('--ax', `${(cx / innerWidth * 100).toFixed(1)}%`); document.documentElement.style.setProperty('--ay', `${(cy / innerHeight * 100).toFixed(1)}%`);
  placeNums(); placeMega();
  if (view.t > 0.02) return; // the corner cards and lines only show on the open stage
  const cards = [...document.querySelectorAll('#cards .card')], labels = [];
  const W = innerWidth, pad = 18, top = topH + 8, bot = 76; let lines = '';
  const halos = [...document.querySelectorAll('#halos .halo')], col0 = CHAKRAS[0][state.palette];
  rings[0].petals.forEach((pt, i) => {
    const [lx, ly] = screenOf(pt, 1.13); if (labels[i]) { labels[i].style.left = lx + 'px'; labels[i].style.top = ly + 'px'; }
    const hl = halos[i]; if (hl) { const [bx, by] = screenOf(pt, 0.08), [ex, ey] = screenOf(pt, 1), [mx, my] = screenOf(pt, 0.55), L = Math.hypot(ex - bx, ey - by) * 1.7, f = Math.floor(pt.fill * 4 + 1e-3) / 4;
      hl.style.cssText = `left:${mx}px;top:${my}px;width:${L}px;height:${L}px;opacity:${(f * (0.85 + 0.15 * Math.sin(clock * 2 + i))).toFixed(3)};background:radial-gradient(circle, ${hexA(col0, 0.55)} 0%, ${hexA(col0, 0.22)} 38%, transparent 70%)`; }
    const el = cards[i]; if (!el) return; const w = el.offsetWidth, h = el.offsetHeight, c = CORNER[i];
    const x = c[1] === 'l' ? pad : W - w - pad, y = c[0] === 't' ? top : innerHeight - h - bot;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    const [tx, ty] = screenOf(pt, 0.98), ax = c[1] === 'l' ? x + w : x, ay = c[0] === 't' ? y + h : y;
    lines += `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)} C ${((ax + tx) / 2).toFixed(1)} ${ay.toFixed(1)}, ${((ax + tx) / 2).toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="${col0}" stroke-opacity=".35" stroke-width="1.2"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3.2" fill="${col0}" fill-opacity=".8"/>`;
  });
  $('#leaders').innerHTML = lines;
}
function placeNums() { // each petal's number just past its tip, for the ring being built (and the petal on the menu)
  const numRing = moment ? moment.to : activeRing(), mp = menuPt(), show = !view.target || view.side;
  document.querySelectorAll('#labels .pnum').forEach(el => {
    const pt = rings[+el.dataset.r].petals[+el.dataset.i], on = show && pt.show > 0.6 && !mp && +el.dataset.r === numRing; // on the menu the number sits in its header
    if (!on) { if (el.style.opacity !== '0') el.style.opacity = 0; return; }
    const [x, y] = screenOf(pt, 1.07); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; el.style.opacity = 1;
  });
}
function placeMega() { // the two menu panels sit on the disc, either side of the petal, upright; the lotus pans so the disc fits
  const pt = menuPt(), A = $('#mpA'), B = $('#mpB'); if (!pt || !A || !B) return;
  backing.getWorldPosition(iv); const cw = iv.clone(); iv.project(camera); const C = [(iv.x + 1) / 2 * innerWidth, (1 - iv.y) / 2 * innerHeight];
  cw.x += backing.scale.x * flower.scale.x; cw.project(camera); const Rs = Math.hypot((cw.x + 1) / 2 * innerWidth - C[0], (1 - cw.y) / 2 * innerHeight - C[1]);
  const Bs = screenOf(pt, 0.05), Ts = screenOf(pt, 1), L = uvScreen(pt, 0.1, 0.55), Rr = uvScreen(pt, 0.9, 0.55), pw = Math.hypot(Rr[0] - L[0], Rr[1] - L[1]) / 2 + 14;
  const vertical = Math.abs(Ts[1] - Bs[1]) >= Math.abs(Ts[0] - Bs[0]); let a, b;
  if (innerWidth < 700) { const w = (innerWidth - 36) / 2, t = Math.max(Bs[1], Ts[1]) + 14, h = Math.max(160, innerHeight - t - 18); a = { l:12, t, w, h }; b = { l:24 + w, t, w, h }; } // phones: under the petal, side by side
  else if (vertical) { const w = Math.max(176, Rs * 0.86 - pw), hh = Math.min(Rs * 0.7, (innerHeight - topH - 40) / 2); a = { l:C[0] - pw - w, t:C[1] - hh, w, h:hh * 2 }; b = { l:C[0] + pw, t:C[1] - hh, w, h:hh * 2 }; }
  else { const h = Math.max(150, Math.min(Rs * 0.86 - pw, (innerHeight - topH - 40) / 2 - pw)), ww = Math.min(Rs * 0.8, innerWidth / 2 - 24); a = { l:C[0] - ww, t:C[1] - pw - h, w:ww * 2, h }; b = { l:C[0] - ww, t:C[1] + pw, w:ww * 2, h }; }
  for (const [el, r] of [[A, a], [B, b]]) el.style.cssText = `left:${r.l.toFixed(0)}px;top:${r.t.toFixed(0)}px;width:${r.w.toFixed(0)}px;height:${r.h.toFixed(0)}px`;
  const key = `${Math.round(a.w / 8)}x${Math.round(a.h / 8)}`; // short screens: tighter rows, then the top 2 KPIs per group, never clipped
  for (const el of [A, B]) if (el.dataset.k !== key) { el.dataset.k = key; el.classList.remove('dense', 'denser'); for (const c of ['dense', 'denser']) if (el.scrollHeight > el.clientHeight + 2) el.classList.add(c); }
  const tip = screenOf(pt, 1.1), l = Math.min(a.l, b.l, tip[0] - 20), rgt = Math.max(a.l + a.w, b.l + b.w, tip[0] + 20), top = Math.min(a.t, b.t, tip[1] - 20), bot = Math.max(a.t + a.h, b.t + b.h, tip[1] + 20);
  const l0 = l - pan.x, r0 = rgt - pan.x, t0 = top - pan.y, b0 = bot - pan.y;
  pan.tx = l0 < 14 ? 14 - l0 : r0 > innerWidth - 14 ? innerWidth - 14 - r0 : 0; pan.ty = t0 < topH + 10 ? topH + 10 - t0 : b0 > innerHeight - 14 ? innerHeight - 14 - b0 : 0;
}
const tint = ri => { const c = CHAKRAS[ri || 0][state.palette]; document.documentElement.style.setProperty('--tint', c); document.documentElement.style.setProperty('--soft', hexA(c, 0.1)); };

// ---------- routes: the lotus, the funnel, the daily view, and a petal or ring opened as a whole page ----------
// Opening anything moves the lotus to a floating dock at the top right; the opened petal blinks there while you work.
// Done brings the lotus back to the centre, the petal glows, and a note says what was saved.
const route = { view: ['funnel', 'daily'].includes(H.get('v')) ? H.get('v') : 'lotus', open: null };
const page = $('#page'), pgmain = $('#pgmain'), pgside = $('#pgside');
let session = { saved:[], failed:[] }; // writes made since the page opened, for the note on Done
function go(next, opt = {}) {
  const was = route.open, wasView = route.view;
  route.view = next.view || route.view; route.open = next.open || null;
  if (!sameOpen(was, route.open)) { session = { saved:[], failed:[] }; WZ = {}; }
  document.querySelectorAll('#views button').forEach(b => b.classList.toggle('on', b.dataset.v === route.view));
  const o = route.open, paged = (!!o && !o.menu) || route.view !== 'lotus';
  view.target = paged ? 1 : 0; document.body.classList.toggle('paged', paged);
  view.side = !!o && !o.menu && o.kind !== 'kpi'; document.body.classList.toggle('side', view.side);
  rings.forEach(r => r.petals.forEach(pt => { pt.blinkT = 0; pt.openT = 0; }));
  const op = openedPetal(); if (op) { op.blinkT = 1; op.openT = 1; op.infoKeyL = ''; }
  if (route.open && !sameOpen(was, route.open)) playLayer(CHAKRAS[route.open.kind === 'petal' ? 0 : route.open.ri]);
  pushNext = !opt.fromHash && (!sameOpen(was, route.open) || wasView !== route.view); // set before the page renders: its section tracker writes the hash first
  renderPage(false, opt.block ?? (route.open && route.open.block), opt.keepScroll || (sameOpen(was, route.open) && wasView === route.view));
  renderMega(); writeRouteHash();
}
function openedPetal() {
  const o = route.open; if (!o) return null;
  if (o.kind === 'petal') return (rings[0].petals[o.i]) || null;
  if (o.kind === 'ring' && o.task != null) return (rings[o.ri] && rings[o.ri].petals[o.task]) || null;
  if (o.kind === 'kpi') return (rings[o.ri] && rings[o.ri].petals[o.i]) || null;
  return null;
}
const sameOpen = (a, b) => (!a && !b) || (a && b && a.kind === b.kind && a.i === b.i && a.ri === b.ri && !!a.menu === !!b.menu);
const menuOf = pt => pt.ri === 0 ? { kind:'petal', i:pt.i, menu:true } : { kind:'ring', ri:pt.ri, task:pt.i, menu:true };
const menuPt = () => route.open && route.open.menu && route.view === 'lotus' ? openedPetal() : null;
function writeRouteHash(block) {
  const o = route.open, x = { v: route.view !== 'lotus' ? route.view : null };
  if (o && o.kind === 'petal') { x.open = mulPetal(o.i) && mulPetal(o.i).key; if (block) x.tab = block; }
  if (o && o.kind === 'ring') { x.ring = CHAKRAS[o.ri].key; if (o.task != null) x.task = o.task; }
  if (o && o.kind === 'kpi') { if (o.ri === 0) x.open = mulPetal(o.i) && mulPetal(o.i).key; else { x.ring = CHAKRAS[o.ri].key; x.task = o.i; } x.kpi = `${o.g}.${o.k}`; }
  if (o && o.menu) x.menu = 1;
  writeHash(x);
}
function done() { // back to the lotus: the petal glows and a note says what happened
  const o = route.open, s = session; if (!o) return go({ view:'lotus', open:null });
  if (o.kind === 'kpi') { const pt = openedPetal(); return go({ view:'lotus', open: pt ? menuOf(pt) : null }); }
  go({ view:route.view, open:null });
  setTimeout(() => {
    if (o.kind === 'petal') { const pt = rings[0].petals[o.i]; pt.pulse = 1; pt.glowBoost = 1; }
    if (!s.saved.length && !s.failed.length) return;
    const p = o.kind === 'petal' ? mulPetal(o.i) : null;
    const where = p ? `${p.name}: ${p.blocks} of 4 blocks lit` : CHAKRAS[o.ri].name;
    if (s.failed.length) note(`<b>${s.failed.length} change${s.failed.length === 1 ? '' : 's'} did not save.</b> ${esc(s.failed[s.failed.length - 1])}${s.saved.length ? ` ${s.saved.length} other change${s.saved.length === 1 ? '' : 's'} saved.` : ''}`, true);
    else note(`<b>Your updates are done.</b> ${esc(s.saved.join(', '))} saved in the CRM. ${esc(where)}.`);
  }, route.view === 'lotus' ? 650 : 60);
}
function note(html, err) { const n = $('#note'); n.innerHTML = `<i>${err ? '!' : '✓'}</i><div>${html}</div>`; n.classList.toggle('err', !!err); n.hidden = false; n.classList.remove('in'); void n.offsetWidth; n.classList.add('in'); clearTimeout(note.t); note.t = setTimeout(() => n.hidden = true, err ? 10000 : 6000); }
$('#note').addEventListener('click', () => $('#note').hidden = true);
$('#views').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) go({ view:b.dataset.v, open:null }); });

// breadcrumb route map: funnel > ring > petal > block, drawn like the branches of the Tantra mark
function renderCrumbs() {
  const m = state.model, o = route.open, el = $('#crumbs'); const parts = [];
  if (!o && route.view === 'lotus') { el.innerHTML = `<span class="status ${statusErr ? 'err' : ''}">${esc(statusText)}</span>`; return; }
  parts.push({ t: m ? m.funnel.name : 'Funnel', go:'home' });
  if (!o) parts.push({ t: route.view === 'funnel' ? 'Whole funnel' : 'Daily view' });
  else if (o.kind === 'petal') { const p = mulPetal(o.i); parts.push({ t:'Muladhara', go:'ring0' }, { t: p ? p.name : '', go:'top' }); if (crumbBlock) parts.push({ t: crumbBlock }); }
  else if (o.kind === 'kpi') { const pt = openedPetal(), gr = megaGroups(pt)[o.g], k = gr && gr.items[o.k]; parts.push({ t: CHAKRAS[o.ri].name, go:'ring0' }, { t: petalName(pt), go:'menu' }); if (k) parts.push({ t: k.label }); }
  else { parts.push({ t: CHAKRAS[o.ri].name, go:'top' }); if (o.task != null) { const t = ringTasks(o.ri)[o.task]; parts.push({ t: t ? t.title : `Task ${o.task + 1}` }); } }
  el.innerHTML = `<span class="status ${statusErr ? 'err' : ''}">${esc(statusText)}</span>`;
  const bar = $('#crumbbar'); if (!bar) return;
  bar.innerHTML = parts.map((p, k) => `${k ? '<s></s>' : ''}<button type="button" ${p.go ? `data-go="${p.go}"` : 'disabled'} class="${k === parts.length - 1 ? 'here' : ''}"><i></i>${esc(p.t)}</button>`).join('');
}
let crumbBlock = '';
page.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  if (b.dataset.go === 'home') return go({ view:'lotus', open:null });
  if (b.dataset.go === 'ring0') return go({ view:'lotus', open:null });
  if (b.dataset.go === 'top') page.scrollTo({ top:0, behavior:'smooth' });
  if (b.dataset.go === 'menu') return done();
});

// ---------- the page on the left ----------
function renderPage(fromData, block, keepScroll) {
  renderCrumbs();
  const m = state.model, o = route.open, paged = (!!o && !o.menu) || route.view !== 'lotus';
  if (!paged) { page.classList.remove('in'); clearTimeout(renderPage.t); renderPage.t = setTimeout(() => { if (!document.body.classList.contains('paged')) page.hidden = true; }, 320); return; }
  if (!m) { pgmain.innerHTML = '<p class="muted">Reading the funnel from the CRM</p>'; pgside.innerHTML = ''; page.hidden = false; return; }
  const y = page.scrollTop, focusName = document.activeElement && page.contains(document.activeElement) ? document.activeElement.name : null;
  if (fromData && pgmain.querySelector('form.dirty')) { renderHud(); return; } // never wipe what someone is typing
  if (o && o.kind === 'petal') petalPage(o.i);
  else if (o && o.kind === 'kpi') kpiPage(o);
  else if (o && o.kind === 'ring') ringPage(o.ri, o.task);
  else if (route.view === 'funnel') funnelPage();
  else dailyPage();
  const wasHidden = page.hidden; page.hidden = false;
  if (wasHidden) { void page.offsetWidth; page.classList.add('in'); }
  if (keepScroll || fromData) page.scrollTop = y; else page.scrollTop = 0;
  if (!(o && o.kind === 'petal')) page.classList.toggle('wizmode', !!(o && o.kind === 'ring' && view.side));
  page.classList.toggle('kpimode', !!(o && o.kind === 'kpi'));
  if (block) jumpBlock(block);
  if (focusName) { const f = pgmain.querySelector(`[name="${CSS.escape(focusName)}"]`); if (f) f.focus(); }
  watchSections();
}
const eyebrow = (c, extra) => `<div class="eyebrow"><i style="background:${c[state.palette]}"></i>${esc(c.name.toUpperCase())} · ${c.bija} · ${c.note} · ${c.hz} Hz · ${c.element}, ${c.sense}${extra && extra !== c.element ? ` · ${esc(extra)}` : ''}</div>`;
const segs = (n, of) => `<div class="segs">${Array.from({ length:of }, (_, k) => `<s class="${k < n ? 'on' : ''}"></s>`).join('')}</div>`;
const kpiGrid = ks => ks.length ? `<div class="kpis">${ks.map(k => `<div class="kpi ${k.value == null ? 'none' : ''}"><span>${esc(k.label)}</span><b>${esc(fmt(k.value, k.unit))}</b>${benchTxt(k) ? `<small>${esc(benchTxt(k))}</small>` : ''}</div>`).join('')}</div>` : '';

// ---------- the node setup, one question at a time: an animated progress bar on top, Back and Next below ----------
let WZ = {}; // the current step per node, kept while the node stays open
function wizSteps(p) { const st = []; (p.flaps || []).forEach((f, b) => { const n = f.fields.length; if (n) for (let j = 0; j < n; j++) st.push({ b, key:f.key, j, last:j === n - 1, done:f.done }); else st.push({ b, key:f.key, j:0, last:true, done:f.done }); }); return st; }
const wizOn = () => view.side && route.open && route.open.kind === 'petal';
let wzLast = 0;
function wizBar(done, total, label, sub) {
  const pct = total ? Math.round(done / total * 100) : 0, fill = $('#wzfill');
  $('#wzstep').textContent = label; $('#wzpct').textContent = `${pct}%`; $('#wzsub').textContent = sub;
  if (fill) { fill.style.transition = 'none'; fill.style.width = wzLast + '%'; void fill.offsetWidth; fill.style.transition = ''; fill.style.width = pct + '%'; wzLast = pct; }
}
function applyWizard() {
  if (!wizOn()) return; const p = mulPetal(route.open.i); if (!p) return;
  const st = wizSteps(p); if (!st.length) return; let i = WZ[p.key];
  if (i == null || i >= st.length) { i = st.findIndex(x => !x.done); if (i < 0) i = 0; WZ[p.key] = i; }
  const s = st[i], f = p.flaps[s.b];
  page.classList.add('wizmode');
  pgmain.querySelectorAll('section.blk').forEach(sec => { const on = sec.dataset.k === s.key; sec.hidden = !on; if (!on) return;
    sec.classList.toggle('wz-first', s.j === 0); sec.classList.toggle('wz-last', s.last); sec.classList.toggle('wz-q', !!sec.querySelector('form.act > .fld'));
    sec.querySelectorAll('form.act > .fld').forEach((el, j) => el.classList.toggle('wz-off', j !== s.j)); });
  const doneN = st.filter((x, k) => x.done || k < i).length, inBlock = st.filter(x => x.key === s.key).length;
  wizBar(doneN, st.length, `Step ${i + 1} of ${st.length}`, `${f.title}${inBlock > 1 ? `, question ${s.j + 1} of ${inBlock}` : ''}`);
  pgmain.querySelectorAll('.wzchips button').forEach(b => { const k = b.dataset.jump; b.classList.toggle('cur', k === s.key); });
  const form = pgmain.querySelector(`section.blk[data-k="${CSS.escape(s.key)}"] form.act`), canSave = s.last && form && form.dataset.action;
  $('#wzback').disabled = i === 0;
  $('#wznext').textContent = canSave ? 'Save and continue' : i === st.length - 1 ? 'Finish this node' : 'Next';
  $('#wzskip').hidden = !canSave;
  const q = pgmain.querySelector(`section.blk[data-k="${CSS.escape(s.key)}"] form.act > .fld:not(.wz-off) input, section.blk[data-k="${CSS.escape(s.key)}"] form.act > .fld:not(.wz-off) select, section.blk[data-k="${CSS.escape(s.key)}"] form.act > .fld:not(.wz-off) textarea`);
  if (q && !q.readOnly && document.activeElement !== q && !wizOn.noFocus) requestAnimationFrame(() => q.focus({ preventScroll:true }));
}
function wizMove(d) {
  const p = mulPetal(route.open.i), st = wizSteps(p), i = WZ[p.key] ?? 0, n = i + d;
  if (n >= st.length) { const nx = nextOpen(); if (nx && !(nx.kind === 'petal' && nx.i === route.open.i)) return go({ view:route.view, open: nx.kind === 'petal' ? { kind:'petal', i:nx.i } : { kind:'ring', ri:nx.ri, task:nx.task } }, { block:nx.block || null }); return done(); }
  WZ[p.key] = Math.max(0, n); page.scrollTop = 0; applyWizard();
}
function nextBlockStep(p, key) { const st = wizSteps(p), b = st.findIndex(x => x.key === key); const cur = st[b] ? st[b].b : -1; const i = st.findIndex(x => x.b > cur); return i < 0 ? st.length - 1 : i; }
function jumpBlock(key, smooth) { // to a block: the wizard turns to its first question; elsewhere the page scrolls to it
  if (wizOn()) { const p = mulPetal(route.open.i), i = wizSteps(p).findIndex(x => x.key === key); if (i >= 0) { WZ[p.key] = i; page.scrollTop = 0; applyWizard(); return; } }
  const sec = $(`#blk-${CSS.escape(key)}`); if (sec) sec.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block:'start' });
}
const wizTop = chips => `<div class="wz" id="wz"><div class="wzt"><span id="wzstep"></span><b id="wzpct"></b></div><div class="wztrack"><s id="wzfill" style="width:${wzLast}%"></s></div><p id="wzsub"></p>${chips}</div>`;
const wizNav = () => `<nav class="wznav"><button type="button" class="go alt" id="wzback">Back</button><button type="button" class="lnk" id="wzskip" hidden>Skip for now</button><button type="button" class="go" id="wznext">Next</button></nav>`;
function petalPage(i) {
  const p = mulPetal(i), c = CHAKRAS[0]; tint(0);
  pgmain.innerHTML = `${wizTop(`<div class="wzchips">${p.flaps.map((f, k) => `<button type="button" data-jump="${esc(f.key)}" class="${f.done ? 'on' : ''}" title="${esc(f.title)}"><i>${f.done ? '✓' : k + 1}</i><span>${esc(f.title)}</span></button>`).join('')}</div>`)}<header class="ph">${eyebrow(c, 'Earth')}<h1>${esc(p.name)}</h1>
      <p class="lede">${esc(p.about || `${p.blocks} of 4 blocks set up. Each block you finish lights a quarter of the petal.`)}</p>${segs(p.blocks, 4)}${kpiGrid(p.kpis)}</header>
    ${p.flaps.map((f, k) => blockHtml(p, f, k)).join('')}${wizNav()}
    <footer class="pf"><button type="button" class="go big" data-done="1">Done, back to the lotus</button><a class="crm" href="${esc(state.model.crm)}" target="_blank" rel="noopener">Open the funnel in the CRM ↗</a></footer>`;
  pgside.innerHTML = `<div class="sidecard"><h4>${esc(p.short)} blocks</h4><ol class="bnav">${p.flaps.map((f, k) => `<li><button type="button" data-jump="${esc(f.key)}"><span class="ck ${f.done ? 'on' : ''}">${f.done ? '✓' : k + 1}</span>${esc(f.title)}</button></li>`).join('')}</ol>
    <div class="glowmeter"><span>Petal glow</span><b>${p.blocks * 25}%</b>${segs(p.blocks, 4)}</div>
    <button type="button" class="go big" data-done="1">Done</button>
    <p class="hint">Other engines: ${state.model.petals.map((q, k) => k === i ? '' : `<button type="button" class="lnk" data-petal="${k}">${esc(q.short)}</button>`).filter(Boolean).join(' · ')}</p></div>`;
  page.classList.toggle('wizmode', wizOn()); applyWizard();
}
function blockHtml(p, f, k) {
  let h = `<section class="blk ${f.done ? 'is-done' : ''}" id="blk-${esc(f.key)}" data-k="${esc(f.key)}" data-title="${esc(f.title)}">
    <div class="bh"><span class="num">${String(k + 1).padStart(2, '0')}</span><div class="bt"><h2>${esc(f.title)}</h2>${f.why ? `<p class="why">${esc(f.why)}</p>` : ''}</div>
      <span class="state ${f.done ? 'done' : ''}">${f.done ? 'Lit' : 'To do'}</span></div>
    <p class="stat">${esc(f.status)}</p>`;
  if (f.kpis && f.kpis.length) h += kpiGrid(f.kpis);
  if (f.outputs.length) h += `<h3>Current outputs</h3><dl class="kv">${f.outputs.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
  if (f.items.length) h += `<h3>${esc(f.items_title || 'Parts')}</h3><div class="items">${f.items.map(itemHtml).join('')}</div>`;
  if (f.snap && f.snap.length) h += `<h3>From the Control Panel</h3><div class="items">${f.snap.map(snapHtml).join('')}</div>`;
  if (f.empty && !f.done) h += `<div class="empty"><b>Starting from zero?</b> ${esc(f.empty)}</div>`;
  if (f.fields.length || f.extra.length) {
    h += `<h3>Settings</h3><form class="act" data-pkey="${esc(p.key)}" data-block="${esc(f.key)}" data-rk="${esc(p.key + '.' + f.key)}" data-action="${esc(f.action ? f.action.id : '')}" novalidate>${f.fields.map(fieldHtml).join('')}
      <div class="btns">${f.action ? `<button class="go" type="submit">${esc(f.action.label)}</button>` : ''}${f.extra.map(x => `<button class="go alt" type="button" data-extra="${esc(x.id)}" data-args='${esc(JSON.stringify(x.args || {}))}' ${x.risk && x.risk !== 'change' ? `data-risk="${esc(x.risk)}"` : ''}>${esc(x.label)}</button>`).join('')}</div>
      ${resHtml(p.key + '.' + f.key)}</form>`;
  }
  if (f.gaps && f.gaps.length) h += `<p class="gap">Only in the CRM for now: ${esc(f.gaps.join('; '))}.</p>`;
  h += `<a class="crm" href="${esc(f.open || state.model.crm)}" target="_blank" rel="noopener">Open ${esc(f.title.toLowerCase())} in the CRM ↗</a></section>`;
  return h;
}
function itemHtml(it) {
  if (it.kind === 'note') return `<div class="item"><div class="ih"><b>${esc(it.title)}</b>${it.state ? `<span class="tag">${esc(it.state)}</span>` : ''}</div>${it.text ? `<div class="why">${esc(it.text)}</div>` : ''}</div>`;
  if (it.kind === 'seq') return `<div class="item"><div class="ih"><span class="dot ${it.status === 'active' ? 'on' : ''}"></span><b>${esc(it.title)}</b><span class="tag">${esc(it.status)}</span></div><div class="ms"><span>Stage <b>${esc(it.stage || '')}</b></span>${it.people != null ? `<span>In it now <b>${esc(fmt(it.people))}</b></span>` : ''}${it.steps != null ? `<span>Steps <b>${esc(fmt(it.steps))}</b></span>` : ''}<a href="${esc(it.open)}" target="_blank" rel="noopener">Open ↗</a></div></div>`;
  if (it.kind === 'campaign') return `<div class="item"><div class="ih"><span class="dot ${it.on ? 'on' : ''}"></span><b>${esc(it.title)}</b>
    <button type="button" class="sw ${it.on ? 'on' : ''}" data-camp="${esc(it.key)}" data-on="${it.on ? 0 : 1}" ${it.can_switch && !(it.off_only && !it.on) ? '' : 'disabled'} title="${esc(it.why)}" aria-pressed="${it.on}"><span></span></button></div>
    <div class="ms"><span>${esc(it.channel)}</span>${it.sent != null ? `<span>Sent <b>${esc(fmt(it.sent))}</b></span>` : ''}${it.result != null ? `<span>${esc(it.result_label || 'Results')} <b>${esc(fmt(it.result))}</b></span>` : ''}${it.rate != null ? `<span>Rate <b>${esc(fmt(it.rate, 'pct100'))}</b>${it.target_rate != null ? ` of ${esc(fmt(it.target_rate, 'pct100'))}` : ''}</span>` : ''}</div></div>`;
  return `<div class="item"><div class="ih"><span class="dot ${it.wired && it.on ? 'on' : ''}"></span><b>${esc(it.title)}</b>
    <button type="button" class="sw ${it.on ? 'on' : ''}" data-box="${esc(it.key)}" data-on="${it.on ? 0 : 1}" ${it.can_switch ? '' : 'disabled'} title="${esc(it.can_switch ? 'Switch it' : it.reason)}" aria-pressed="${it.on}"><span></span></button></div>
    ${it.reason ? `<div class="why">${esc(it.reason)}</div>` : ''}
    <div class="ms">${it.metrics.map(m => `<span>${esc(m.label)} <b>${esc(fmt(m.value, m.unit))}</b></span>`).join('')}${it.stack ? `<span>${esc(it.stack)}</span>` : ''}</div></div>`;
}
function snapHtml(t) {
  const pill = typeof t.pill === 'string' ? t.pill.replace(/<[^>]+>/g, '') : '';
  const kp = (t.kpis || []).slice(0, 4).map(k => { const v = k[0], kind = k[2]; const txt = typeof v === 'number' ? (kind === 'pct' ? fmt(v, 'pct') : kind === 'money' ? fmt(v, 'money') : kind === 'minutes' ? fmt(v, 'min') : fmt(v)) : (v == null ? 'Not measured' : String(v)); return `<span>${esc(k[1])} <b>${esc(txt)}</b></span>`; }).join('');
  return `<div class="item snap"><div class="ih"><span class="dot ${t.state === 'done' ? 'on' : ''}"></span><b>${esc(t.title)}</b><span class="tag">${esc(pill)}</span></div><div class="ms">${kp}</div></div>`;
}
function fieldHtml(fd) {
  const id = 'f_' + fd.name.replace(/\W/g, '_'), help = fd.help ? `<small>${esc(fd.help)}</small>` : '', ro = fd.readonly ? 'readonly' : '';
  const lab = `<span>${esc(fd.label)}</span>`;
  if (fd.type === 'select') return `<label class="fld">${lab}${help}<select name="${esc(fd.name)}" id="${id}" ${fd.readonly ? 'disabled' : ''}>${fd.options.map(([v, l]) => `<option value="${esc(v)}" ${v === fd.value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  if (fd.type === 'checks') return `<fieldset class="fld checks"><legend>${esc(fd.label)}</legend>${help}<div class="chips">${fd.options.map(([v, l]) => `<label><input type="checkbox" name="${esc(fd.name)}" value="${esc(v)}" ${(fd.value || []).includes(v) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>`;
  if (fd.type === 'toggle') return `<label class="fld tog">${lab}${help}<input type="checkbox" name="${esc(fd.name)}" id="${id}" value="1" ${fd.value ? 'checked' : ''} ${fd.readonly ? 'disabled' : ''}><i></i></label>`;
  if (fd.type === 'textarea' || fd.type === 'list') return `<label class="fld">${lab}${help}<textarea name="${esc(fd.name)}" id="${id}" placeholder="${esc(fd.placeholder || (fd.type === 'list' ? 'One per line' : ''))}" ${ro}>${esc(Array.isArray(fd.value) ? fd.value.join('\n') : fd.value || '')}</textarea></label>`;
  const type = { number:'number', money:'text', url:'url', date:'date', time:'time', email:'email' }[fd.type] || 'text';
  return `<label class="fld ${fd.type === 'money' ? 'money' : ''}">${lab}${help}<input name="${esc(fd.name)}" id="${id}" type="${type}" ${fd.type === 'number' || fd.type === 'money' ? 'inputmode="decimal"' : ''} placeholder="${esc(fd.placeholder || '')}" value="${esc(fd.value ?? '')}" ${ro}></label>`;
}

function ringPage(ri, task) {
  page.classList.remove('wizmode');
  const c = CHAKRAS[ri], ts = ringTasks(ri), nd = ts.filter(t => t.done).length; tint(ri);
  const TITLE = { sva:'Stage benchmarks', man:'Still to wire', ana:'Channel targets', vis:'Levers and experiments' }[c.key];
  pgmain.innerHTML = `<header class="ph">${eyebrow(c, c.element)}<h1>${esc(TITLE)}</h1><p class="lede">${c.petals} optimisation tasks. Each one moves a number in one of the four engines. This ring lights when all ${c.petals} are done.</p>${segs(nd, c.petals)}</header>
    ${ts.map((t, k) => taskHtml(t, k)).join('')}
    <footer class="pf"><button type="button" class="go big" data-done="1">Done, back to the lotus</button></footer>`;
  pgside.innerHTML = `<div class="sidecard"><h4>${esc(c.name)}: ${nd} of ${c.petals} done</h4><ol class="bnav">${ts.map((t, k) => `<li><button type="button" data-jump="t${k}"><span class="ck ${t.done ? 'on' : ''}">${t.done ? '✓' : k + 1}</span>${esc(t.title)}</button></li>`).join('')}</ol><button type="button" class="go big" data-done="1">Done</button></div>`;
  if (ri > activeRing()) { // a locked ring: everything is visible, nothing can be pressed yet
    pgmain.querySelector('.lede').insertAdjacentHTML('afterend', `<p class="locked"><b>Locked.</b> This ring opens when ${esc(CHAKRAS[ri - 1].name)} is lit. You can see every task now; its buttons switch on then.</p>`);
    pgmain.querySelectorAll('section.blk').forEach(b => b.classList.add('is-locked'));
  }
  if (view.side) { // one task at a time, the ring's progress on top, Back and Next walk the ring petal by petal
    const k = task != null ? task : Math.max(0, ts.findIndex(t => !t.done));
    pgmain.insertAdjacentHTML('afterbegin', wizTop(`<div class="wzdots">${ts.map((t, n) => `<button type="button" class="${t.done ? 'on' : ''} ${n === k ? 'cur' : ''}" data-task="${n}" title="${esc(t.title)}"></button>`).join('')}</div>`));
    pgmain.querySelector('footer.pf').insertAdjacentHTML('beforebegin', wizNav());
    pgmain.querySelectorAll('section.blk').forEach(sec => { sec.hidden = sec.id !== `blk-t${k}`; sec.classList.add('wz-first', 'wz-last', 'wz-task'); });
    page.classList.add('wizmode');
    wizBar(nd, ts.length, `Task ${k + 1} of ${ts.length}`, `${nd} of ${ts.length} done in ${c.name}`);
    $('#wzback').disabled = k === 0; $('#wznext').textContent = k === ts.length - 1 ? 'Finish this ring' : 'Next task'; $('#wzback').dataset.task = k - 1; $('#wznext').dataset.task = k + 1;
  } else if (task != null) requestAnimationFrame(() => { const s = $(`#blk-t${task}`); if (s) s.scrollIntoView({ block:'start' }); });
}
// ---------- a finished petal: its KPI menu on the backing disc, and one KPI as a whole page ----------
const petalName = pt => !pt ? '' : pt.ri === 0 ? (mulPetal(pt.i) || {}).name || '' : (ringTasks(pt.ri)[pt.i] || {}).title || `Petal ${pt.i + 1}`;
function megaGroups(pt) { // the menu: the petal's main numbers, then one group per block (KPI 1, KPI 2, KPI 3 ...)
  if (!pt || !state.model) return [];
  if (pt.ri === 0) { const p = mulPetal(pt.i); if (!p) return [];
    const gs = [{ title:'Main numbers', block:null, items:(p.kpis || []).slice(0, 3) }];
    for (const f of p.flaps || []) gs.push({ title:f.title, block:f.key, items:(f.kpis || []).slice(0, 3) });
    return gs.filter(g => g.items.length).slice(0, 6); }
  const t = ringTasks(pt.ri)[pt.i]; if (!t) return [];
  const items = t.metric ? [{ label:t.metric.label, value:t.metric.value, unit:t.metric.unit, target:t.metric.target }] : [];
  items.push({ label:'Progress', value: t.done ? 1 : (t.progress || 0), unit:'pct' });
  return [{ title:t.title, block:t.block || null, items }];
}
function renderMega() {
  const el = $('#mega'), pt = menuPt(); document.body.classList.toggle('menu', !!pt);
  if (!pt) { clearTimeout(renderMega.t); renderMega.t = setTimeout(() => { if (!menuPt()) { el.hidden = true; el.innerHTML = ''; } }, 360); return; }
  clearTimeout(renderMega.t);
  const gs = megaGroups(pt), c = rings[pt.ri].c, cost = g => g.items.length + 1, total = gs.reduce((n, g) => n + cost(g), 3); // balance the two panels by rows (the header counts as 3)
  let half = 0, acc = 3; while (half < gs.length && acc + cost(gs[half]) <= total / 2 + 1) acc += cost(gs[half++]); half = Math.max(1, half) + 1;
  const grp = (g, gi) => `<div class="mg"><h5>${esc(g.title)}</h5>${g.items.map((k, ki) => `<button type="button" data-kpi="${gi}.${ki}"><span>${esc(k.label)}</span><b>${esc(fmt(k.value, k.unit, k.currency))}</b></button>`).join('')}</div>`;
  const head = `<div class="mhead"><i>${petalNum(pt)}</i><div><b>${esc(petalName(pt))}</b><small>${esc(c.name)} · ${pt.ri === 0 ? 'all 4 blocks lit' : 'done'}</small></div></div>`;
  const acts = `<div class="mact"><button type="button" class="go alt" data-medit="1">Edit the setup</button><button type="button" class="go alt" data-mclose="1">Close</button></div>`;
  el.style.setProperty('--c', c[state.palette]);
  el.innerHTML = `<div class="mp" id="mpA">${head}${gs.slice(0, half - 1).map((g, k) => grp(g, k)).join('')}</div><div class="mp" id="mpB">${gs.slice(half - 1).map((g, k) => grp(g, k + half - 1)).join('')}${acts}</div>`;
  el.hidden = false;
}
$('#mega').addEventListener('click', e => {
  const pt = menuPt(); if (!pt) return;
  const k = e.target.closest('[data-kpi]'); if (k) return openKpi(k.dataset.kpi);
  if (e.target.closest('[data-medit]')) return go({ view:'lotus', open: pt.ri === 0 ? { kind:'petal', i:pt.i } : { kind:'ring', ri:pt.ri, task:pt.i } });
  if (e.target.closest('[data-mclose]')) return go({ view:'lotus', open:null });
});
function openKpi(s) { const pt = openedPetal(); if (!pt) return; const [g, k] = String(s).split('.').map(Number); go({ view:'lotus', open:{ kind:'kpi', ri:pt.ri, i:pt.i, g:g || 0, k:k || 0 } }, { keepScroll:false }); }
function kpiPage(o) {
  const pt = openedPetal(), gs = megaGroups(pt), gi = gs[o.g] ? o.g : 0, gr = gs[gi], ki = gr && gr.items[o.k] ? o.k : 0, k = gr && gr.items[ki], c = CHAKRAS[o.ri]; tint(o.ri);
  const name = petalName(pt), p = o.ri === 0 ? mulPetal(o.i) : null, f = p && gr && gr.block ? (p.flaps || []).find(x => x.key === gr.block) : null, t = o.ri ? ringTasks(o.ri)[o.i] : null;
  if (!k) { pgmain.innerHTML = `<header class="ph">${eyebrow(c)}<h1>${esc(name)}</h1><p class="lede">The CRM has no numbers for this petal yet.</p></header><footer class="pf"><button type="button" class="go big" data-done="1">Back to the petal</button></footer>`; pgside.innerHTML = ''; return; }
  const b = kbox(k), bt = benchTxt(k);
  pgmain.innerHTML = `<header class="ph">${eyebrow(c)}<p class="kfrom"><i>${petalNum(pt)}</i>${esc(name)} · ${esc(gr.title)}</p><h1>${esc(k.label)}</h1>
      <div class="kbig ${b.none ? 'none' : ''}"><b>${esc(b.v)}</b>${bt ? `<small>${esc(bt)}</small>` : ''}</div>
      ${b.q != null ? `<div class="prog"><s style="width:${Math.min(100, b.q * 100).toFixed(0)}%"></s></div><p class="kof">${esc(b.of)}</p>` : ''}
      <nav class="ktabs" aria-label="${esc(gr.title)}">${gr.items.map((x, n) => `<button type="button" data-kpi="${gi}.${n}" class="${n === ki ? 'on' : ''}"><span>${esc(x.label)}</span><b>${esc(fmt(x.value, x.unit, x.currency))}</b></button>`).join('')}</nav></header>
    ${f ? `<section class="blk ${f.done ? 'is-done' : ''}"><div class="bh"><div class="bt"><h2>${esc(f.title)}</h2>${f.why ? `<p class="why">${esc(f.why)}</p>` : ''}</div><span class="state ${f.done ? 'done' : ''}">${f.done ? 'Lit' : 'To do'}</span></div>
      <p class="stat">${esc(f.status)}</p>${f.outputs && f.outputs.length ? `<h3>Current outputs</h3><dl class="kv">${f.outputs.map(([x, y]) => `<dt>${esc(x)}</dt><dd>${esc(y)}</dd>`).join('')}</dl>` : ''}
      ${f.items && f.items.length ? `<h3>${esc(f.items_title || 'Parts')}</h3><div class="items">${f.items.map(itemHtml).join('')}</div>` : ''}</section>` : ''}
    ${t ? taskHtml(t, o.i) : ''}
    <footer class="pf"><button type="button" class="go big" data-done="1">Back to the petal</button>${p ? `<button type="button" class="go alt" data-petal="${o.i}" data-block="${esc(gr.block || '')}">Edit ${esc(f ? f.title.toLowerCase() : 'the setup')}</button>` : ''}<a class="crm" href="${esc((f && f.open) || state.model.crm)}" target="_blank" rel="noopener">Open in the CRM ↗</a></footer>`;
  pgside.innerHTML = `<div class="sidecard kmenu"><h4><i style="background:${c[state.palette]}">${petalNum(pt)}</i>${esc(name)}</h4>${gs.map((g2, a) => `<h5>${esc(g2.title)}</h5><ol class="bnav">${g2.items.map((x, n) => `<li><button type="button" data-kpi="${a}.${n}" class="${a === gi && n === ki ? 'here' : ''}"><span>${esc(x.label)}</span><b>${esc(fmt(x.value, x.unit, x.currency))}</b></button></li>`).join('')}</ol>`).join('')}<button type="button" class="go big" data-done="1">Back to the petal</button></div>`;
}
function taskHtml(t, k) {
  const eng = state.model.petals.find(p => p.key === t.engine), ei = state.model.petals.indexOf(eng);
  return `<section class="blk ${t.done ? 'is-done' : ''}" id="blk-t${k}" data-k="t${k}" data-rk="t.${esc(t.key || t.title)}" data-title="${esc(t.title)}"><div class="bh"><span class="num">${String(k + 1).padStart(2, '0')}</span><div class="bt"><h2>${esc(t.title)}</h2>${t.why ? `<p class="why">${esc(t.why)}</p>` : ''}</div><span class="state ${t.done ? 'done' : ''}">${t.done ? 'Done' : 'To do'}</span></div>
    ${t.metric ? `<div class="meter"><div class="mrow"><span>${esc(t.metric.label)}</span><b>${esc(fmt(t.metric.value, t.metric.unit))}</b><em>Target ${esc(fmt(t.metric.target, t.metric.unit))}</em></div><div class="prog"><s style="width:${Math.round((t.progress || 0) * 100)}%"></s></div></div>` : ''}
    <div class="btns">${t.action ? `<button type="button" class="go" data-extra="${esc(t.action.id)}" data-args='${esc(JSON.stringify(t.action.args || {}))}'>${esc(t.action.label)}</button>` : ''}${ei >= 0 ? `<button type="button" class="go alt" data-petal="${ei}" data-block="${esc(t.block || '')}">Open ${esc(eng.short)}</button>` : ''}<a class="crm" href="${esc(t.open || state.model.crm)}" target="_blank" rel="noopener">Do it in the CRM ↗</a></div>${resHtml('t.' + (t.key || t.title))}</section>`;
}

// the whole funnel as one shape: traffic at the top narrowing to revenue in the bank; a stage opens its petal
function funnelPage() {
  const m = state.model, st = m.stages || []; tint(0);
  const max = Math.max(1, ...st.map(s => s.value || 0)), W = 880, BH = 86, GAP = 10;
  const wOf = v => v ? 0.30 + 0.70 * (Math.log10(1 + v) / Math.log10(1 + max)) : 0.26;
  const bands = st.map((s, k) => {
    const w0 = wOf(s.value) * W, w1 = (k < st.length - 1 ? wOf(st[k + 1].value) : wOf(s.value) * 0.9) * W, y = k * (BH + GAP);
    const l0 = (W - w0) / 2, l1 = (W - w1) / 2, leak = s.conv != null && s.bench != null && s.conv < s.bench * 0.8;
    return `<g class="band ${leak ? 'leak' : ''}" data-petal="${s.petal_i ?? ''}" data-block="${esc(s.block || '')}" tabindex="0" role="button" aria-label="${esc(s.label)}">
      <path d="M${l0} ${y} L${l0 + w0} ${y} L${l1 + w1} ${y + BH} L${l1} ${y + BH} Z"/>
      <text x="${W / 2}" y="${y + 36}" class="bv">${esc(fmt(s.value, s.unit))}</text><text x="${W / 2}" y="${y + 60}" class="bl">${esc(s.label)}</text>
      ${s.conv != null ? `<text x="${W + 18}" y="${y + BH + 4}" class="bc">${esc(fmt(s.conv, 'pct'))}${s.bench != null ? ` · benchmark ${esc(fmt(s.bench, 'pct'))}` : ''}</text>` : ''}
      ${s.channels ? `<text x="${W + 18}" y="${y + 40}" class="bx">${esc(s.channels)}</text>` : ''}</g>`;
  }).join('');
  pgmain.innerHTML = `<header class="ph"><div class="eyebrow"><i style="background:${CHAKRAS[0][state.palette]}"></i>THE WHOLE FUNNEL</div><h1>${esc(m.funnel.name)}</h1><p class="lede">From the first person reached to revenue in the bank. Tap a stage to open the engine that runs it. Red stages convert under 80% of the benchmark.</p></header>
    ${st.length ? `<svg class="tornado" viewBox="-4 -4 ${W + 330} ${st.length * (BH + GAP) + 8}" role="list">${bands}</svg>` : '<p class="muted">The CRM has no stage numbers for this funnel yet.</p>'}`;
  pgside.innerHTML = `<div class="sidecard"><h4>Revenue equation</h4>${(m.equation && m.equation.steps || []).map(s => `<div class="eqr"><span>${esc(s.name || s.short)}</span><b>${esc(s.live == null ? 'Not measured' : fmt(s.live, s.unit || (/^(ACV|REV|AOV|LTV)$/.test(s.short) ? 'money' : /^(R|D|A|B|N|L)$/.test(s.short) || s.live > 1 ? 'count' : 'pct')))}</b></div>`).join('') || '<p class="muted">Not set</p>'}
    <button type="button" class="go alt big" data-v="daily">See the leaks</button></div>`;
}

// the everyday view: revenue impact first, then what Tantri found this week, then every stage, like an inbox
function dailyPage() {
  const m = state.model, leaks = m.leaks || [], st = m.stages || []; tint(0);
  const hud = (m.hud && m.hud.stats) || [], pick = k => hud.find(s => s.key === k);
  const rev = ['revenue_month', 'pipeline_value', 'calls_booked', 'value_per_call', 'cost_per_lead'].map(pick).filter(Boolean);
  pgmain.innerHTML = `<header class="ph"><div class="eyebrow"><i style="background:${CHAKRAS[0][state.palette]}"></i>DAILY VIEW</div><h1>Revenue impact</h1><p class="lede">What the funnel made, what it is about to make, and where it is leaking.</p></header>
    <ul class="inbox">${rev.map(s => `<li><span class="lbl">${esc(s.label)}</span><b>${esc(fmt(s.value, s.unit, s.currency))}</b><small class="${s.trend > 0 ? 'up' : s.trend < 0 ? 'down' : ''}">${esc(s.sub || '')}</small></li>`).join('')}</ul>
    <h2 class="sec">Tantri found ${leaks.filter(l => !l.ok).length || 'no'} leak${leaks.filter(l => !l.ok).length === 1 ? '' : 's'} this week</h2>
    <ul class="inbox leaks">${leaks.map((l, k) => `<li class="${l.ok ? 'ok' : l.severity || 'mid'}" id="leak-${k}" data-rk="leak.${esc(l.id || k)}"><span class="sev"></span><div class="lt"><b>${esc(l.title)}</b><p>${esc(l.evidence || '')}</p>${l.fix ? `<p class="fix">Fix: ${esc(l.fix)}</p>` : ''}</div>
      <div class="la">${l.worth ? `<em>${esc(l.worth)}</em>` : ''}${l.action && !l.ok ? `<button type="button" class="go" data-extra="${esc(l.action.id)}" data-args='${esc(JSON.stringify(l.action.args || {}))}'>${esc(l.action.label || 'Approve the fix')}</button>` : ''}${l.petal_i != null ? `<button type="button" class="go alt" data-petal="${l.petal_i}" data-block="${esc(l.block || '')}">Open</button>` : ''}</div>${resHtml('leak.' + (l.id || k))}</li>`).join('') || '<li class="ok"><span class="sev"></span><div class="lt"><b>Nothing leaking against the benchmarks.</b></div></li>'}</ul>
    <h2 class="sec">Every stage</h2>
    <ul class="inbox">${st.map(s => `<li class="row" data-petal="${s.petal_i ?? ''}" data-block="${esc(s.block || '')}"><span class="lbl">${esc(s.label)}</span><b>${esc(fmt(s.value, s.unit))}</b><small>${s.conv != null ? `${esc(fmt(s.conv, 'pct'))} to the next stage` : ''}</small></li>`).join('')}</ul>`;
  pgside.innerHTML = `<div class="sidecard"><h4>This week</h4><p class="hint">Tantri reads every stage against the benchmarks and the setup behind it. Approve a fix and it is made in the CRM. Anything that sends, spends or launches still asks in the CRM first.</p><button type="button" class="go alt big" data-v="funnel">See the whole funnel</button></div>`;
}

// page clicks, toggles and saves
let saveCount = 0;
page.addEventListener('click', e => {
  if (e.target.closest('[data-done]')) return done();
  const kq = e.target.closest('[data-kpi]'); if (kq) { const [g, k] = kq.dataset.kpi.split('.').map(Number); return go({ view:'lotus', open:{ ...route.open, g, k } }); }
  const v = e.target.closest('[data-v]'); if (v && !v.closest('#views')) return go({ view:v.dataset.v, open:null });
  const j = e.target.closest('[data-jump]'); if (j) { jumpBlock(j.dataset.jump, true); return; }
  if (e.target.closest('#wzskip')) return wizMove(1);
  const wn = e.target.closest('#wznext, #wzback, .wzdots [data-task]');
  if (wn) { const o = route.open;
    if (o && o.kind === 'ring') { const t = +wn.dataset.task, n = CHAKRAS[o.ri].petals; if (t >= n) return done(); if (t >= 0) go({ view:route.view, open:{ kind:'ring', ri:o.ri, task:t } }); return; }
    if (wn.id === 'wzback') return wizMove(-1);
    const sec = pgmain.querySelector('section.blk:not([hidden])'), form = sec && sec.querySelector('form.act'), cur = form && form.querySelector('.fld:not(.wz-off) input, .fld:not(.wz-off) select, .fld:not(.wz-off) textarea');
    if (cur && !cur.checkValidity()) { cur.reportValidity(); return; }
    if (sec && sec.classList.contains('wz-last') && form && form.dataset.action) { const nb = $('#wznext'); nb.disabled = true; nb.classList.add('busy'); nb.textContent = 'Saving'; setTimeout(() => { if (nb.isConnected && nb.classList.contains('busy')) { nb.disabled = false; nb.classList.remove('busy'); applyWizard(); } }, 8000); return form.requestSubmit(); }
    return wizMove(1); }
  const pp = e.target.closest('[data-petal]'); if (pp && pp.dataset.petal !== '' && !pp.matches('form')) return go({ view:route.view, open:{ kind:'petal', i:+pp.dataset.petal } }, { block: pp.dataset.block || null });
  const bx = e.target.closest('[data-box]'); if (bx) return act('box_switch', { box:bx.dataset.box, on:bx.dataset.on === '1' }, bx, bx.closest('.item').querySelector('b').textContent);
  const cp = e.target.closest('[data-camp]'); if (cp) return act('campaign_switch', { key:cp.dataset.camp, on:cp.dataset.on === '1' }, cp, cp.closest('.item').querySelector('b').textContent);
  const ex = e.target.closest('[data-extra]'); if (ex) return act(ex.dataset.extra, JSON.parse(ex.dataset.args || '{}'), ex, ex.textContent.trim());
});
page.addEventListener('keydown', e => { const g = e.target.closest('g.band'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles:true })); } });
page.addEventListener('input', e => { const f = e.target.closest('form.act'); if (f) f.classList.add('dirty'); });
page.addEventListener('submit', e => {
  e.preventDefault(); const form = e.target, id = form.dataset.action; if (!id) return;
  const fd = new FormData(form), args = {};
  for (const [k, v] of fd.entries()) { if (k in args) args[k] = [].concat(args[k], v); else args[k] = v; }
  form.querySelectorAll('.checks').forEach(g => { const n = g.querySelector('input') && g.querySelector('input').name; if (n) args[n] = fd.getAll(n); });
  form.querySelectorAll('.tog input').forEach(t => { args[t.name] = t.checked; });
  const p = state.model.petals.find(x => x.key === form.dataset.pkey), f = p && p.flaps.find(x => x.key === form.dataset.block);
  if (f && f.action && f.action.args) for (const [k, v] of Object.entries(f.action.args)) if (!(k in args)) args[k] = v;
  act(id, args, form.querySelector('button[type=submit]'), f ? f.title : 'Settings');
});
const resMsg = {}; // the last save result per block, kept across re-renders
const resHtml = rk => { const r = resMsg[rk]; return `<p class="res ${r ? r.cls : ''}" aria-live="polite">${r ? r.html : ''}</p>`; };
// ---------- one petal after another: when a save completes a block or a petal, the next one opens by itself ----------
function progressOf(o) {
  if (!o || !state.model) return null;
  if (o.kind === 'petal') { const p = mulPetal(o.i); return p ? { blocks:p.blocks, done:(p.flaps || []).filter(f => f.done).map(f => f.key) } : null; }
  if (o.kind === 'ring' && o.task != null) { const t = ringTasks(o.ri)[o.task]; return t ? { done:!!t.done } : null; }
  return null;
}
function nextOpen() { // the first petal, in funnel order, that is not complete yet
  const m = state.model; if (!m) return null;
  for (const k of ENGINE_ORDER) { const i = m.petals.findIndex(p => p.key === k); if (i >= 0 && m.petals[i].blocks < 4) return { kind:'petal', i, block:((m.petals[i].flaps || []).find(f => !f.done) || {}).key || null }; }
  for (let ri = 1; ri < rings.length; ri++) { const n = ringTasks(ri).findIndex(t => !t.done); if (n >= 0) return { kind:'ring', ri, task:n }; }
  return null;
}
function autoNext(o, before) {
  const after = progressOf(o); if (!o || !before || !after || !sameOpen(o, route.open)) return;
  let next = null, msg = '';
  if (o.kind === 'petal') {
    const p = mulPetal(o.i), newly = after.done.filter(k => !before.done.includes(k));
    if (!newly.length && after.blocks <= before.blocks) return; // nothing new lit: stay on this block
    if (after.blocks >= 4) { next = nextOpen(); msg = next && next.kind === 'ring' ? `${esc(p.name)} is lit, and with it all of Muladhara.` : `${esc(p.name)} is fully lit.`; }
    else { const f = (p.flaps || []).find(x => !x.done); if (f) { next = { kind:'petal', i:o.i, block:f.key }; msg = `Block lit. Next: ${esc(f.title)}.`; } }
  } else if (after.done && !before.done) { next = nextOpen(); msg = 'Task done.'; }
  if (!next) { if (msg) note(`${msg} Every petal is lit.`); return; }
  const nm = next.kind === 'petal' ? mulPetal(next.i).name : `${CHAKRAS[next.ri].name} petal ${next.task + 1}: ${ringTasks(next.ri)[next.task].title}`;
  note(next.kind === 'petal' && next.i === o.i ? msg : `${msg} Opening ${esc(nm)} next.`);
  const wait = moment ? Math.max(700, (MOMENT_END - moment.t) * 1000 + 200) : 1400; // a lit ring finishes its moment first
  setTimeout(() => { if (!sameOpen(o, route.open)) return; // the person moved on themselves
    if (next.kind === 'petal' && next.i === o.i) { jumpBlock(next.block, true); return; }
    go({ view:route.view, open: next.kind === 'petal' ? { kind:'petal', i:next.i } : { kind:'ring', ri:next.ri, task:next.task } }, { block: next.block || null });
  }, wait);
}
async function act(action, args, btn, what) {
  const box = btn && btn.closest('[data-rk]'), rk = box && box.dataset.rk, res = box && box.querySelector(':scope > .res, .res');
  if (btn) { btn.disabled = true; btn.classList.add('busy'); } if (res) { res.textContent = 'Saving in the CRM'; res.className = 'res'; }
  const { ok, j } = await api('/api/lotus/act', { method:'POST', body:JSON.stringify({ funnel:state.funnel, action, args }) }).catch(e => ({ ok:false, j:{ error:String(e.message || e) } }));
  if (btn) { btn.disabled = false; btn.classList.remove('busy'); }
  const o = route.open;
  if (ok) {
    session.saved.push(what || 'Change'); saveCount++;
    const okTxt = j && j.note ? String(j.note) : 'Saved in the CRM.';
    if (rk) resMsg[rk] = { cls:'ok', html:esc(okTxt) };
    if (res) { res.textContent = okTxt; res.className = 'res ok'; }
    if (box) box.classList.remove('dirty');
    if (o && o.kind === 'petal') { rings[0].petals[o.i].pulse = 1; }
    const before = progressOf(o);
    if (o && o.kind === 'petal' && wizOn() && box && box.matches('form.act')) { const p = mulPetal(o.i); WZ[p.key] = nextBlockStep(p, box.dataset.block);
      const nb = $('#wznext'); if (nb) { nb.disabled = false; nb.classList.remove('busy'); } applyWizard(); } // the next question shows as soon as the CRM confirms; the reload follows
    momentArmed++; try { await loadModel(true); } finally { momentArmed--; }
    autoNext(o, before);
  } else {
    const msg = j.error || 'The CRM refused that change';
    const nb = $('#wznext'); if (nb && nb.classList.contains('busy')) { nb.disabled = false; nb.classList.remove('busy'); applyWizard(); }
    session.failed.push(msg);
    const html = `${esc(msg)}${j.crm ? ` <a href="${esc(j.crm)}" target="_blank" rel="noopener">Confirm it in the CRM ↗</a>` : ''}`;
    if (rk) resMsg[rk] = { cls:'err', html };
    if (res) { res.innerHTML = html; res.className = 'res err'; }
    else note(esc(msg), true);
  }
}

// which block is on screen: the breadcrumb follows it
let io = null;
function watchSections() {
  if (io) io.disconnect(); crumbBlock = '';
  const pick = () => { const secs = [...pgmain.querySelectorAll('section.blk')]; if (!secs.length) return;
    const line = page.getBoundingClientRect().top + page.clientHeight * 0.3; let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top <= line) cur = s;
    const t = cur.dataset.title; if (t && t !== crumbBlock) { crumbBlock = t; renderCrumbs(); if (route.open && route.open.kind === 'petal') writeRouteHash(cur.dataset.k); }
    document.querySelectorAll('.bnav button[data-jump]').forEach(b => b.classList.toggle('here', b.dataset.jump === cur.dataset.k)); };
  let raf = 0; const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; pick(); }); };
  page.removeEventListener('scroll', page._onScroll || onScroll); page._onScroll = onScroll; page.addEventListener('scroll', onScroll, { passive:true });
  io = { disconnect() {} }; pick();
}

// ---------- header ----------
$('#funnel').addEventListener('change', e => { if (e.target.value === '__new') { e.target.value = state.funnel; window.open('https://crm.usetantra.com/funnels', '_blank', 'noopener'); return; } state.funnel = e.target.value; state.snap = null; window.CP = null; go({ view:route.view, open:null }); loadModel(); });
$('#lrefresh').addEventListener('click', () => { pgmain.querySelectorAll('.dirty').forEach(f => f.classList.remove('dirty')); loadModel(true); }); // Refresh always shows the CRM again
$('#palette').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.palette = b.dataset.p; applyPalette(); writeRouteHash(); });
const sBtn = $('#sound');
const syncSound = () => { sBtn.classList.toggle('on', soundOn); sBtn.textContent = soundOn ? 'Sound on' : 'Sound off'; sBtn.setAttribute('aria-pressed', soundOn); }; syncSound();
sBtn.addEventListener('click', () => { soundOn = !soundOn; store.set('lotus.sound', soundOn ? 'on' : 'off'); syncSound();
  if (soundOn) { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } });
function applyPalette() {
  rings.forEach(r => r.petals.forEach(pt => pt.mat.userData.u.uTint.value.set(r.c[state.palette])));
  document.querySelectorAll('#palette button').forEach(b => b.classList.toggle('on', b.dataset.p === state.palette));
  document.documentElement.style.setProperty('--mt', CHAKRAS[0][state.palette]);
  tint(route.open && route.open.kind === 'ring' ? route.open.ri : 0); if (state.model) { applyModel(false); renderPage(true); }
}
addEventListener('keydown', e => { if (e.key === 'Escape' && (route.open || route.view !== 'lotus')) { if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return document.activeElement.blur(); done(); } });

// ---------- picking: exact petal shape from the texture's alpha ----------
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let hover = null;
const aCan = document.createElement('canvas'), AW = 128, AH = Math.round(128 / ASPECT); aCan.width = AW; aCan.height = AH;
const aCtx = aCan.getContext('2d', { willReadFrequently:true }); aCtx.drawImage(texBase.image, 0, 0, AW, AH); const aData = aCtx.getImageData(0, 0, AW, AH).data;
const alphaAt = uv => aData[(Math.min(AH - 1, Math.floor((1 - uv.y) * AH)) * AW + Math.min(AW - 1, Math.floor(uv.x * AW))) * 4 + 3] / 255;
const allMeshes = rings.flatMap(r => r.petals.map(p => p.mesh));
function pickAt(x, y) {
  mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mouse, camera);
  const op = openedPetal(), live = LEAVES.filter(l => l.inf && l.t > 0.6).map(l => l.mesh);
  for (const set of [op && op.mesh.visible ? [op.mesh] : [], live, allMeshes.filter(m => m.visible)]) for (const h of ray.intersectObjects(set, false)) { if (!h.uv || alphaAt(h.uv) < 0.5) continue; return h.object.userData.pt; }
  return null;
}
function hoverAt(e, el) { let p = pickAt(e.clientX, e.clientY); if (p && p.leaf) { el.style.cursor = p.inf.block ? 'pointer' : 'default'; el.title = p.inf.title; if (hover) hover.liftTarget = 0; hover = null; return; } if (hover && hover !== p) hover.liftTarget = 0; hover = p; if (p) p.liftTarget = 1; el.style.cursor = p ? 'pointer' : 'default';
  el.title = p ? (p.ri === 0 ? (mulPetal(p.i) || {}).name || '' : `${CHAKRAS[p.ri].name}: ${(ringTasks(p.ri)[p.i] || {}).title || ''}`) : ''; }
const unhover = () => { if (hover) hover.liftTarget = 0; hover = null; };
for (const el of [canvas, $('#dock')]) {
  el.addEventListener('pointermove', e => hoverAt(e, el)); el.addEventListener('pointerleave', unhover);
  el.addEventListener('click', e => { const p = pickAt(e.clientX, e.clientY); if (!p || !state.model) { if ((el.id === 'dock' && !p) || menuPt()) done(); return; } clickPetal(p); });
}
function clickPetal(p) {
  if (p.leaf) { if (p.inf && p.inf.block) jumpBlock(p.inf.block, true); return; }
  // a finished petal opens its KPI menu on the lotus (the fortune teller); an unfinished one opens its setup in the sidebar
  if (p.complete && !(view.side && openedPetal() === p)) { if (menuPt() === p) return go({ view:'lotus', open:null }); return go({ view:'lotus', open:menuOf(p) }); }
  if (p.ri === 0) go({ view:route.view, open:{ kind:'petal', i:p.i } }); else go({ view:route.view, open:{ kind:'ring', ri:p.ri, task:p.i } }); }

// ---------- camera: the lotus in the middle, or small in the floating dock at the top right ----------
// the rings that show fill the screen; upright inner petals rise toward the camera and draw larger, so they get more room (tips and numbers stay clear of the bars)
const extOf = a => Math.max(...CHAKRAS.slice(0, a + 1).map(c => (c.r + c.len * Math.cos(D2R(c.tilt))) * (1.04 + 0.72 * Math.sin(D2R(c.tilt)))));
const ext = { v:extOf(0) }, pan = { x:0, y:0, tx:0, ty:0 }; let menuT = 0;
const view = { t:0, target:0, side:false }, cam = { px:1, pxHome:1 };
let topH = 120;
function measureTop() { const r = $('#hud').getBoundingClientRect(); topH = r.height ? r.bottom : 72; document.documentElement.style.setProperty('--trw', $('#tools').offsetWidth + 'px'); document.documentElement.style.setProperty('--top', topH + 'px'); }
const sideW = () => Math.round(Math.min(640, Math.max(340, innerWidth * 0.25))); // the lotus keeps at least 75% of the screen
const dockSize = () => innerWidth < 860 ? 112 : Math.round(Math.min(460, Math.max(230, innerWidth * 0.19)));
function placeCamera() {
  const w = innerWidth, h = innerHeight, e = view.t < 0.5 ? 4 * view.t ** 3 : 1 - (-2 * view.t + 2) ** 3 / 2;
  const homeX = w / 2, homeY = (topH + h) / 2 - 4, homePx = Math.max(120, Math.min(w - 40, h - topH - 24) / 2); // the lotus is the screen: the pills float on it
  let D = dockSize(), dockX = w - 24 - D / 2, dockY = topH + 16 + D / 2, dockPx = D / 2 * 0.72; // petals rise toward the camera, so the flower draws larger than EXTENT
  if (view.side && w >= 860) { const S = sideW(); dockX = (w - S) / 2; dockY = (topH + h) / 2; dockPx = Math.max(140, Math.min(w - S - 40, h - topH - 16) / 2 * 0.94); } // open petal: the lotus stays big beside the sidebar
  const cx = homeX + (dockX - homeX) * e + pan.x, cy = homeY + (dockY - homeY) * e + pan.y, px = (homePx + (dockPx - homePx) * e) * (1 - 0.1 * menuT); // the menu steps back a little so its disc fits
  cam.px = px; cam.pxHome = homePx;
  const fov = D2R(camera.fov), dist = ext.v * (h / 2) / (px * Math.tan(fov / 2));
  camera.position.set(0, dist, 0.001); camera.lookAt(0, 0, 0);
  camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); camera.updateProjectionMatrix();
  const dk = document.documentElement.style; dk.setProperty('--dock', D + 'px');
}
function resize() { const w = innerWidth, h = innerHeight; decalGen++; renderer.setSize(w, h, false); camera.aspect = w / h; measureTop(); placeCamera(); }
addEventListener('resize', resize); resize();

// ---------- the ring moment: a save lights a ring; its chant and title play, the lotus turns, the lit ring compresses and the next one grows in ----------
let moment = null, momentRot = 0, menuRot = 0; const MOMENT_END = 4.1;
const wrapPi = a => ((a % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
function startMoment(from, to, demo) {
  moment = { t:0, from, to, demo:!!demo };
  const c = CHAKRAS[from], n = CHAKRAS[to], el = $('#moment');
  el.innerHTML = `<i style="background:${c[state.palette]}"></i><b>${esc(c.name)}</b><span>${c.bija} · ${c.hz} Hz · ${esc(c.element)} · lit</span><small>${esc(n.name)} opens next: ${n.petals} petals</small>`;
  el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  clearTimeout(startMoment.t); startMoment.t = setTimeout(() => { el.hidden = true; el.classList.remove('in'); }, MOMENT_END * 1000 + 300);
  drawYantra(c, true); chantFor(c);
}
function stepMoment(dt) {
  const m = moment; m.t += dt; const t = m.t, k = Math.min(1, Math.max(0, (t - 0.35) / 2.5)), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  momentRot = e * Math.PI * 2; // one full turn, so the engines end where they started
  rings[m.from].petals.forEach(pt => { pt.compT = t > 0.8 ? 1 : 0; });
  rings[m.to].petals.forEach((pt, i) => { pt.showT = t > 1.9 + i * 0.09 ? 1 : 0; });
  if (t >= MOMENT_END) { momentRot = 0; moment = null; if (state.model) applyModel(false); } // back to what the data says
}

// ---------- loop ----------
const approach = (v, t, rate, dt) => v + (t - v) * (1 - Math.exp(-rate * dt));
let last = performance.now(), clock = 0;
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now; clock += dt;
  const dv = view.target - view.t; view.t = Math.abs(dv) < 0.002 ? view.target : view.t + Math.sign(dv) * Math.min(Math.abs(dv), dt / 0.75);
  if (moment) stepMoment(dt);
  ext.v = approach(ext.v, extOf(moment ? (moment.t > 1.5 ? moment.to : moment.from) : (state.model ? activeRing() : 0)), 2.4, dt);
  const mp = menuPt(); menuT = approach(menuT, mp ? 1 : 0, 7, dt); if (!mp) { pan.tx = 0; pan.ty = 0; }
  // the clicked petal comes to the top: the lotus turns until it points up (and stays turned on its KPI page)
  const up = mp || (route.open && route.open.kind === 'kpi' ? openedPetal() : null);
  if (!up) menuRot = wrapPi(menuRot); // never unwinds more than half a turn
  const rotTo = up ? menuRot + wrapPi(Math.PI - up.arm.rotation.y - menuRot) : 0;
  menuRot = approach(menuRot, rotTo, 3.4, dt); flower.rotation.y = momentRot + menuRot;
  if (!moment && Math.abs(rotTo - menuRot) < 0.01) { const rk = Math.round(wrapPi(menuRot) * 30); if (rk !== rotKey) { rotKey = rk; decalGen++; } }
  pan.x = approach(pan.x, pan.tx, 4, dt); pan.y = approach(pan.y, pan.ty, 4, dt);
  placeCamera();
  const b = 1 + 0.005 * Math.sin(clock * Math.PI * 2 / 6); flower.scale.set(b, 1, b);
  if (mp) { const c = rings[mp.ri].c; if (backing.parent !== mp.arm) mp.arm.add(backing); backing.position.set(0, 0, c.r + 0.56 * c.len * Math.cos(D2R(c.tilt))); backing.scale.setScalar((innerWidth < 700 ? 2.6 : 1.2) * c.len); backing.material.uniforms.uTint.value.set(c[state.palette]); } // phones: the disc covers the screen
  backing.material.uniforms.uA.value = menuT; backing.visible = menuT > 0.01;
  const frac = litBlocks() / 16; cupGlow.material.uniforms.uA.value = 0.32 + 0.4 * frac + 0.05 * Math.sin(clock * 2);
  rings.forEach((r, ri) => r.petals.forEach((pt, pi) => {
    const d = pt.target - pt.fill; pt.fill = Math.abs(d) < 0.001 ? pt.target : pt.fill + Math.sign(d) * Math.min(Math.abs(d), dt * 0.6 * (1 - 0.3 * pi / r.petals.length));
    pt.show = approach(pt.show, pt.showT, 4.2, dt); pt.comp = approach(pt.comp, up === pt ? 0 : pt.compT, 2.6, dt); pt.sel = approach(pt.sel, Math.max(pt.selT, pt.openT), 3, dt);
    pt.mesh.visible = pt.show > 0.01;
    pt.fade = approach(pt.fade, pt.fadeT, 3, dt); pt.active = approach(pt.active, pt.activeT, 3, dt); pt.lift = approach(pt.lift, pt.liftTarget, 14, dt); pt.open = approach(pt.open, pt.openT, 4.5, dt);
    pt.blink = approach(pt.blink || 0, pt.blinkT || 0, 6, dt); pt.glowBoost = Math.max(0, (pt.glowBoost || 0) - dt * 0.4);
    pt.pulse = Math.max(0, pt.pulse - dt * 0.7);
    const u = pt.mat.userData.u;
    // glow grows with every lit block (25% each), the active ring breathes, a new block pulses, the opened petal blinks in the dock
    const base = ri === 0 ? 0.3 * pt.fill + 0.3 * Math.floor(pt.fill * 4 + 1e-3) / 4 : 0.18 * pt.fill * (1 - pt.fade);
    const blink = pt.blink * (0.5 + 0.5 * Math.sin(clock * 5.2)) * (0.75 - 0.5 * pt.open);
    u.uGlow.value = base + pt.active * 0.06 * (1 + Math.sin(clock * 2.2 + pi)) + pt.pulse * 0.8 + pt.lift * 0.15 + blink + pt.glowBoost * 0.5;
    u.uFill.value = pt.fill; u.uFade.value = Math.max(0, pt.fade - pt.blink * pt.fade - pt.sel * pt.fade); u.uSel.value = pt.sel * (1 - pt.fill) * (0.85 + 0.15 * Math.sin(clock * 2.4));
    // the opened petal expands in place: it flattens toward the viewer, rises over its neighbours and grows (outer petals also widen to hold their numbers)
    const o = pt.open, eo = o * o * (3 - 2 * o);
    pt.tiltG.rotation.x = -D2R((pt.baseTilt - pt.lift * 5 - pt.active * 2 - pt.blink * 2) * (1 - 0.12 * eo) + 26 * pt.comp); // turns a little toward the viewer around its own base; a lit ring closes up
    pt.arm.position.y = pt.baseY + pt.lift * 0.05 + pt.active * 0.02 + pt.blink * 0.02; // the base never moves: the petal grows out of its own foundation point
    const sc = 1 + pt.active * 0.03 + pt.lift * 0.02 + eo * (ri === 0 ? 0.19 : 0.19); // at most 1.75x the petal's area (checked on screen)
    const sh = pt.show < 1 ? 1 - Math.pow(1 - pt.show, 3) : 1, cm = (1 - 0.3 * pt.comp) * sh; // grows in from its base when its ring is revealed; compresses once lit
    pt.mesh.scale.set(sc * (1 + eo * (ri === 0 ? 0 : 0.08)) * cm, sc * cm, sc * cm);
    // the opened petal paints over its own ring and every ring behind it, and stays under the inner rings in front of it
    pt.mesh.renderOrder = mp === pt && o > 0.01 ? 120 : o > 0.01 ? pt.baseOrder - (pt.baseOrder % 10) + 9 : pt.baseOrder; pt.mat.depthTest = !(o > 0.35); pt.mat.depthWrite = !(o > 0.35); pt.mesh.receiveShadow = !(o > 0.35); // on the menu the petal comes to the very front, over its disc
    if (o > 0.96 && pt.openT === 1) drawInfo(pt, true);
    // the collapsed boxes fade out while the petal opens, then the opened petal's larger boxes fade in (and back on close)
    const useL = pt.openT === 1 && o > 0.5;
    u.uInfo.value = useL ? (pt.infoL || blankTex) : (pt.infoS || blankTex);
    const tgt = (pt.openT === 1 ? (o > 0.96 && pt.infoL ? 1 : 0) : (o < 0.05 && pt.infoS ? 1 - 0.45 * pt.fade : 0)) * (1 - pt.comp); // a lit, compressed ring drops its boxes
    u.uInfoA.value = approach(u.uInfoA.value, tgt, 7, dt);
  }));
  drawCollapsed(); syncLeaves(dt); renderer.render(scene, camera); placeOverlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
applyPalette(); renderRail();

// ---------- start ----------
await loadFunnels(); await loadModel();
// deep links for review: #open=traffic, #open=traffic&tab=domains, #ring=ana, #ring=ana&task=3, #v=funnel, #v=daily
function routeFromHash(H, fromHash) {
  const o = H.get('open'), tb = H.get('tab'), rg = H.get('ring'), tk = H.get('task'), v = H.get('v'), opt = { fromHash }, mn = H.get('menu') === '1', kp = /^\d+\.\d+$/.test(H.get('kpi') || '') ? H.get('kpi').split('.').map(Number) : null;
  const view = v === 'funnel' || v === 'daily' ? v : 'lotus';
  const pi = state.model ? state.model.petals.findIndex(p => p.key === o) : -1;
  const fin = (ri, i) => { const pt = rings[ri] && rings[ri].petals[i]; return !!pt && pt.complete && pt.showT === 1; };
  if (pi >= 0 && kp && fin(0, pi)) go({ view:'lotus', open:{ kind:'kpi', ri:0, i:pi, g:kp[0], k:kp[1] } }, opt);
  else if (pi >= 0 && mn && fin(0, pi)) go({ view:'lotus', open:{ kind:'petal', i:pi, menu:true } }, opt);
  else if (pi >= 0) go({ view, open:{ kind:'petal', i:pi } }, { ...opt, block: tb || null });
  else if (rg) { const ri = CHAKRAS.findIndex(c => c.key === rg); if (ri === 0) go({ view, open:{ kind:'petal', i:3 } }, opt); else if (ri > 0) { const n = tk != null && /^\d+$/.test(tk) && +tk < CHAKRAS[ri].petals ? +tk : null; if (n != null && kp && fin(ri, n)) go({ view:'lotus', open:{ kind:'kpi', ri, i:n, g:kp[0], k:kp[1] } }, opt); else if (n != null && mn && fin(ri, n)) go({ view:'lotus', open:{ kind:'ring', ri, task:n, menu:true } }, opt); else go({ view, open:{ kind:'ring', ri, task:n } }, opt); } else go({ view, open:null }, opt); }
  else go({ view, open:null }, opt);
}
routeFromHash(H, true);
if (H.get('demo') === 'ring') setTimeout(() => { const a = activeRing(); if (a < rings.length - 1) startMoment(a, a + 1, true); }, 1200); // review link: plays the ring moment without changing the funnel
addEventListener('popstate', () => { if (state.model) routeFromHash(new URLSearchParams(location.hash.slice(1)), true); });
window.__lotus = { rings, state, CHAKRAS, pickAt, screenOf, go, done, route, view, clickPetal, activeRing, litBlocks, act, autoNext, progressOf, nextOpen, uvScreen, applyModel, startMoment, megaGroups, menuPt, openKpi, ext, get moment() { return moment; }, arm() { momentArmed++; setTimeout(() => momentArmed--, 0); } };
