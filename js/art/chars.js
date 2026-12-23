// High-detail characters: skinned models moved by small procedural animation rigs. The game drives the same handles it always
// did (body, legs, arm, head...), and everything else here is added life: follow-through, breathing, blinks of light.
import * as THREE from 'three';
import { still, rigged, own } from '../gfx/rig.js';
import { has, model } from '../gfx/assets.js';
import { glow } from './props2.js';
import { SKINS } from './dragon.js';
import { G, at, sizeOf } from './hd.js';

const TAU = Math.PI * 2, { sin, cos, max, min, abs, exp, PI } = Math;
const ease = (a, b, r, dt) => a + (b - a) * (1 - exp(-r * dt));

// ================================================================ Cinder
const HERO_COL = { ember: { body: 0xe0452e, wing: 0xffb84a }, frost: { body: 0x6fc0ff, wing: 0xdff2ff }, royal: { body: 0x2a50d8, wing: 0xffc830 } };
export function hdDragon(skin = 'teal') {
  const o = HERO_COL[skin] && SKINS[skin] ? { remap: 'hero', colors: HERO_COL[skin], rim: 0.5 } : { rim: 0.5 };
  const c = rigged('cinder', o); if (!c) return null;
  const root = new THREE.Group(), b = c.bones, R = c.rest; root.add(c.root);
  // wings are their own models, hung on the shoulders and folded by three joints each
  const wings = []; const W = model('cinder').extras.shoulder || [0.13, 0.62, 0.02];
  for (const s of [1, -1]) {
    const w = rigged('cinderwing', Object.assign({ double: true, trans: 0.7 }, o)); if (!w) break;
    const pivot = new THREE.Group(), mir = new THREE.Group(); pivot.position.set(W[0] * s - R.chest.x, W[1] - R.chest.y, W[2] - R.chest.z); mir.scale.x = s; mir.add(w.root); pivot.add(mir); b.chest.add(pivot); wings.push({ p: pivot, b: w.bones, s });
  }
  const tail = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'].map((n) => b[n]).filter(Boolean), legs = [['legFL', 'shinFL', 0, 1], ['legFR', 'shinFR', PI, 1], ['legBL', 'shinBL', PI, 0], ['legBR', 'shinBR', 0, 0]];
  const mouth = at(glow(0xffa040, 0.5, 0), 0, 0, 0.32); b.head.add(mouth);
  const st = { ph: 0, t: 0, sq: 0, sqv: 0, lean: 0, roll: 0, flap: 0, flapA: 0, run: 0, gal: 0, look: 0, lift: 0, tw: tail.map(() => [0, 0]), idle: 0, hy: 0, breath: 0 };

  function update(dt, p) {
    dt = max(0, min(dt, 0.05)); st.t += dt; const t = st.t, sp = Math.hypot(p.vx, p.vz), g = p.onGround && !p.sliding, yr = max(-8, min(8, p.yawRate || 0));
    st.run = ease(st.run, g ? min(1, sp / 5.5) : 0, 12, dt); st.gal = ease(st.gal, g && (p.charging || sp > 9.5) ? 1 : 0, 9, dt); const run = st.run, gal = st.gal;
    st.ph += dt * (g ? 5.5 + sp * (1.12 - gal * 0.22) : 3); const ph = st.ph;
    // squash and stretch on a spring
    st.sqv += (-st.sq * 190 - st.sqv * 15) * dt; st.sq += st.sqv * dt;
    st.idle = run < 0.05 && g ? st.idle + dt : 0; const idle = min(1, st.idle * 1.5);
    // ---- legs: trot (diagonal pairs) blending into a bounding gallop (front pair, back pair)
    for (const [hip, shin, trot, front] of legs) {
      const h = b[hip], k = b[shin]; if (!h) continue; const side = h.name.endsWith('L') ? 0.25 : -0.25, a = ph + trot * (1 - gal) + gal * ((front ? 0 : 2.5) + side);
      let u = -sin(a) * (0.62 + gal * 0.5) * run, l = max(0, cos(a)) * (1.0 + gal * 0.3) * run * (front ? -1 : 1) * (front ? -0.9 : 0.75);
      if (!g) { const up = p.vy > 0 && !p.gliding; u = p.gliding ? (front ? 0.55 : 0.95) + sin(t * 3 + side * 4) * 0.05 : up ? (front ? -0.75 : 0.7) : (front ? -0.35 : 0.3) + sin(t * 9 + trot) * 0.12; l = p.gliding ? (front ? 0.7 : 0.35) : up ? (front ? 0.9 : 0.3) : 0.35; }
      h.rotation.x = ease(h.rotation.x, u, 20, dt); if (k) k.rotation.x = ease(k.rotation.x, l, 20, dt);
    }
    // ---- body: bob, pitch, bank
    const bob = (abs(sin(ph)) * 0.03 * (1 - gal) + max(0, sin(ph + 0.6)) * 0.09 * gal) * run, br = sin(t * 2.1) * 0.5 + 0.5;
    const pitch = p.charging ? 0.17 : p.gliding ? 0.1 + (p.vy < -3 ? 0.12 : 0) : !g ? max(-0.42, min(0.32, -p.vy * 0.045)) : 0.05 * run;
    st.lean = ease(st.lean, pitch, 10, dt); st.roll = ease(st.roll, -yr * (g ? 0.045 : 0.085), 8, dt);
    b.body.rotation.x = st.lean + sin(ph * 1) * 0.13 * gal * run; b.body.rotation.z = st.roll; b.body.position.y = bob - st.sq * 0.09 - (p.charging ? 0.05 : 0);
    b.body.scale.set(1 + st.sq * 0.12, 1 - st.sq * 0.2, 1 + st.sq * 0.08); b.chest.rotation.y = ease(b.chest.rotation.y, yr * 0.035 + sin(ph) * 0.05 * run * (1 - gal), 10, dt); b.chest.rotation.x = -sin(ph) * 0.12 * gal * run; b.chest.scale.setScalar(1 + br * 0.012 * idle);
    // ---- neck and head lead the turn, stay level, and glance about when idle
    const look = idle > 0.9 ? sin(t * 0.63) * sin(t * 0.37 + 1) * 0.6 : yr * 0.09; st.look = ease(st.look, look, 5, dt);
    const nk = p.charging ? 0.62 : p.flaming ? -0.12 : p.gliding ? 0.2 : !g ? st.lean * -0.5 : 0; b.neck.rotation.x = ease(b.neck.rotation.x, nk - st.lean * 0.5 + sin(ph * 2 + 0.5) * 0.035 * run, 12, dt); b.neck.rotation.y = st.look * 0.45; b.neck.rotation.z = -st.roll * 0.4;
    b.head.rotation.x = ease(b.head.rotation.x, p.charging ? 0.42 : p.flaming ? -0.14 + sin(t * 41) * 0.02 : (p.gliding ? -0.22 : 0) - st.lean * 0.3 + sin(t * 2.1 - 0.7) * 0.02 * idle, p.flaming ? 26 : 11, dt); b.head.rotation.y = st.look * 0.55; b.head.rotation.z = -st.roll * 0.35 + (idle > 0.9 ? sin(t * 0.41) * 0.08 : 0);
    if (b.jaw) b.jaw.rotation.x = ease(b.jaw.rotation.x, p.flaming ? 0.5 + sin(t * 37) * 0.05 : p.charging ? 0.1 : idle * max(0, sin(t * 0.9) - 0.93) * 3, p.flaming ? 40 : 14, dt);
    mouth.material.opacity = ease(mouth.material.opacity, p.flaming ? 0.9 : 0, 25, dt); mouth.scale.setScalar(0.45 + sin(t * 50) * 0.08);
    // ---- tail: each joint chases the one before it, so turns ripple down it
    let ty = -yr * 0.05 + sin(t * 1.7) * 0.13 * (1 - run * 0.5) + sin(ph) * 0.1 * run * (1 - gal), tx = -st.lean * 0.6 + (g ? 0.02 + sin(ph + 1.5) * 0.12 * gal * run : p.gliding ? 0.03 : -p.vy * 0.018);
    tail.forEach((s, i) => { const q = st.tw[i]; q[0] = ease(q[0], ty, 11 - i * 1.4, dt); q[1] = ease(q[1], tx, 11 - i * 1.4, dt); s.rotation.y = q[0]; s.rotation.x = q[1] + sin(t * 1.9 - i * 0.7) * 0.035; ty = q[0] * 1.08 + sin(t * 1.7 - (i + 1) * 0.8) * 0.05; tx = q[1] * 0.9; });
    // ---- wings: [sweep back, lift, twist (leading edge up), wrist fold, finger fold]
    const pose = p.gliding ? [0.04, 0.12, 0.02, 0, 0] : !g ? [0.16, 0.2, -0.05, 0.12, 0.08] : p.charging ? [1.32, 0.16, -0.72, 0.62, 0.4]
      : [0.78 + run * 0.32, 0.62 - run * 0.22 + br * 0.05 * idle + abs(sin(ph)) * 0.07 * run, -0.98 + run * 0.12, 0.42 + run * 0.12, 0.26 + run * 0.1];
    st.wp = st.wp || pose.slice(); pose.forEach((v, i) => { st.wp[i] = ease(st.wp[i], v, p.gliding ? 13 : 10, dt); }); const [wy, wz, wx, f2y, f3y] = st.wp;
    st.flapA = ease(st.flapA, p.gliding ? 0.07 : !g ? (p.vy > 0 ? 1 : 0.5) : 0, 12, dt); st.flap += dt * (p.gliding ? 5 : p.vy > 0 ? 19 : 12); const f = sin(st.flap), f2 = sin(st.flap - 0.8), f3 = sin(st.flap - 1.5), A = st.flapA;
    for (const w of wings) {
      const s = w.s, B = w.b; w.p.rotation.set(wx + cos(st.flap) * 0.22 * A, s * wy, s * (wz + f * 0.75 * A + (p.gliding ? sin(t * 1.3 + s) * 0.025 - st.roll * s * 0.25 : 0)), 'YZX');
      if (B.w2) { B.w2.rotation.y = f2y; B.w2.rotation.z = f2 * 0.42 * A; } if (B.w3) { B.w3.rotation.y = f3y; B.w3.rotation.z = f3 * 0.5 * A; }
    }
  }
  update(0.016, { vx: 0, vy: 0, vz: 0, onGround: true });
  return { root, update, hd: true, pulse(type) { if (type === 'land') st.sqv += 9; else if (type === 'jump') st.sqv -= 9; }, snoutWorld(out, yaw) { out.x = sin(yaw) * 0.95; out.z = cos(yaw) * 0.95; out.y = 0.78; } };
}

// ================================================================ lost hatchlings (one sculpt per outline, recoloured)
const YD = { frill: 'yd_frill', crest: 'yd_crest', curl: 'yd_curl', tuft: 'yd_tuft', club: 'yd_club', antlers: 'yd_antlers', fan: 'yd_frill', spots: 'yd_crest', stripes: 'yd_club', whiskers: 'yd_tuft' };
export function hdYoungDragon(s) {
  const c = rigged(YD[s.feature] || 'yd_club', { remap: 'baby', colors: { body: s.body, wing: s.wing, horn: s.horn, belly: s.belly }, rim: 0.45 }); if (!c) return null;
  const g = G(c.root), b = c.bones; g.scale.setScalar(s.size || 1); g.userData.rig = b.body; g.userData.head = b.head;
  g.userData.tick = (t, mood = 0) => {
    const w = 3 + mood * 3, j = abs(sin(t * w)); b.body.position.y = j * (0.03 + mood * 0.26); b.body.scale.y = 1 + (j - 0.5) * (0.04 + mood * 0.12); b.body.scale.x = b.body.scale.z = 1 - (j - 0.5) * (0.03 + mood * 0.06);
    b.head.rotation.set(sin(t * 1.3) * 0.1 - mood * 0.25, sin(t * 0.9) * 0.25 * (1 - mood), sin(t * 2.1) * 0.12); for (const k of ['wl', 'wr']) if (b[k]) b[k].rotation.z = (0.15 + sin(t * (6 + mood * 12)) * (0.14 + mood * 0.5)) * (k === 'wl' ? 1 : -1);
    ['tail1', 'tail2', 'tail3'].forEach((k, i) => { if (b[k]) b[k].rotation.y = sin(t * (2.4 + mood * 5) - i * 0.8) * (0.18 + mood * 0.2); }); for (const k of ['legFL', 'legFR', 'legBL', 'legBR']) if (b[k]) b[k].rotation.x = mood > 0.3 ? sin(t * w * 2 + (/[RL]$/.exec(k)[0] === 'L' ? 0 : PI)) * 0.3 * mood : 0;
  };
  return g;
}

// something held: grip at the hand, following that arm. side 'L' or 'R', tilt = lean forward from upright
function hold(c, id, side, tilt, opts) {
  const w = still(id, opts), H = c.M.extras['hand' + side], k = c.bones['fore' + side] ? 'fore' + side : 'arm' + side, b = c.bones[k], r = c.rest[k]; if (!w || !H || !b) return null;
  const g = G(w); at(g, H[0] - r.x, H[1] - r.y, H[2] - r.z); g.rotation.x = tilt; b.add(g); return g;
}

// ================================================================ monsters
const GLOWY = { shield: 3, spiked: 3.5, spitter: 0.6, thief: 3.5, masker: 4, knight: 4, roller: 4, totem: 3.5 };
export function hdEnemy(kind) {
  const c = rigged(kind, { glow: GLOWY[kind] || 0, rim: 0.42 }); if (!c) return null;
  const g = G(c.root), b = c.bones, u = g.userData, seed = Math.random() * TAU; u.bones = b; let ph = seed, lastT = 0;
  const leg = () => ({ position: { z: 0.1 }, visible: true });
  const step = (t) => { const dt = min(0.05, max(0, t - lastT)); lastT = t; return dt; };
  if (kind === 'spitter') {
    u.head = b.head; u.body = b.body || new THREE.Group();
    u.anim = (t) => { const s = t * 1.7 + seed, big = b.head.scale.x - 1; if (b.stalk1) { b.stalk1.rotation.z = sin(s) * 0.09; b.stalk1.rotation.x = -big * 0.5 + sin(s * 0.7) * 0.05; } if (b.stalk2) { b.stalk2.rotation.z = sin(s - 0.7) * 0.12; b.stalk2.rotation.x = -big * 0.7; } b.head.rotation.x = big * 0.6 + sin(s * 1.3) * 0.05; b.head.rotation.z = sin(s - 1.3) * 0.1; };
  } else if (kind === 'roller') {
    const ball = still('rollerball', { glow: 3 }), sh = new THREE.Group(); if (!ball) return null; const S = sizeOf('rollerball'); ball.position.y = -S.y / 2; ball.scale.setScalar(1); sh.position.y = 0.58; sh.add(ball); g.add(sh); u.shell = sh; let rk = 0; u.face = { visible: true }; u.legs = [leg(), leg()]; u.body = b.body;
    u.anim = (t) => { const r = u.face.visible; c.root.visible = r; sh.visible = !r; if (!r) return; const dt = step(t), mv = abs(u.legs[0].position.z - 0.1) > 0.0001 ? 1 : 0; rk = ease(rk, mv, 8, dt); ph += dt * 9; const q = sin(ph);
      b.body.rotation.z = sh.rotation.z + q * 0.06 * rk; b.body.position.y = sin(t * 2 + seed) * 0.02 + abs(q) * 0.03 * rk; b.body.scale.y = 1 + sin(t * 2 + seed) * 0.015;
      if (b.legL) { b.legL.rotation.x = q * 0.6 * rk; b.legR.rotation.x = -q * 0.6 * rk; } if (b.armL) { b.armL.rotation.x = -q * 0.6 * rk; b.armR.rotation.x = q * 0.6 * rk; b.armL.rotation.z = sin(t * 2.3 + seed) * 0.06; b.armR.rotation.z = -b.armL.rotation.z; } };
  } else if (kind === 'totem') {
    u.body = b.body; u.arm = b.armR || new THREE.Group(); u.anim = (t) => { const s = t * 1.6 + seed, wind = -u.arm.rotation.x; if (b.head2) { b.head2.rotation.y = sin(s) * 0.16; b.head3.rotation.y = sin(s - 0.9) * 0.24; b.head3.rotation.z = sin(s * 1.4) * 0.05; b.head3.rotation.x = -wind * 0.1; } if (b.armL) b.armL.rotation.z = sin(s * 1.2) * 0.16 + wind * 0.25; };
  } else if (kind === 'diver') {
    u.wl = new THREE.Object3D(); u.wr = new THREE.Object3D(); u.body = b.body; c.root.position.y = -sizeOf('diver').y * 0.45; let pf = 0;
    u.anim = () => { const f = u.wl.rotation.z, d = f - pf; pf = f; if (b.wl) { b.wl.rotation.z = f; b.wr.rotation.z = -f; if (b.wl2) { const k = max(-0.7, min(0.7, -d * 3.2)); b.wl2.rotation.z = ease(b.wl2.rotation.z, k, 16, 0.016); b.wr2.rotation.z = -b.wl2.rotation.z; } } b.body.position.y = -f * 0.08; if (b.head) b.head.rotation.x = f * 0.12; if (b.tail) b.tail.rotation.x = f * 0.2; };
  } else if (kind === 'burrower') {
    const m = still('mound'); if (!m) return null; const mound = G(m), rise = new THREE.Group(); g.remove(c.root); rise.add(c.root); g.add(mound, rise); u.mound = mound; u.rise = rise; u.body = b.body;
    u.anim = (t) => { rise.visible = rise.position.y > -1.35; if (!rise.visible) return; const s = t * 7 + seed; if (b.armL) { b.armL.rotation.x = -0.4 + sin(s) * 0.45; b.armR.rotation.x = -0.4 - sin(s) * 0.45; } if (b.head) { b.head.rotation.y = sin(t * 2.4 + seed) * 0.25; b.head.rotation.x = sin(t * 4) * 0.06; } b.body.scale.y = 1 + sin(t * 6) * 0.02; };
  } else if (kind === 'hopper') {
    u.body = b.body; u.anim = (t) => { const k = b.body.scale.y, stretch = max(0, k - 1) * 3; if (b.legL) { b.legL.rotation.x = stretch * 0.9; b.legR.rotation.x = stretch * 0.9; } if (b.head) { b.head.rotation.x = -stretch * 0.2 + sin(t * 2 + seed) * 0.03; b.head.scale.x = 1 + max(0, sin(t * 3.2 + seed)) * 0.03; } };
  } else {
    // walkers: the game sets body lean / squash and leg z; steps, arm swing, head bob and follow-through are worked out here
    u.body = b.body; u.legs = [leg(), leg()]; if (kind === 'masker') hold(c, 'w_staff', 'R', 0.12, { glow: 3.2 }); const heavy = kind === 'brute' || kind === 'knight', fast = kind === 'thief';
    u.anim = (t) => {
      const dt = step(t), sw = (u.legs[0].position.z - 0.1) / 0.12, moving = abs(sw) > 0.001; ph += dt * (heavy ? 6 : fast ? 14 : 9); const s = sin(ph), k = moving ? 1 : 0; st.k = ease(st.k, k, 8, dt); st.lean = b.body.rotation.x;
      if (b.legL) { b.legL.rotation.x = s * 0.7 * st.k; b.legR.rotation.x = -s * 0.7 * st.k; } const atk = st.lean < -0.12 ? 1 : 0, lunge = st.lean > 0.16 ? 1 : 0; st.a = ease(st.a, atk, 9, dt); st.l = ease(st.l, lunge, 16, dt);
      const idle = sin(t * 2.2 + seed); if (b.armL) { b.armL.rotation.x = -s * 0.55 * st.k + st.a * 0.75 - st.l * 1.05; b.armR.rotation.x = s * 0.55 * st.k + st.a * 0.75 - st.l * 1.05; b.armL.rotation.z = idle * 0.05 + st.a * 0.22; b.armR.rotation.z = -idle * 0.05 - st.a * 0.22; if (kind === 'shield') { b.armL.rotation.x *= 0.3; b.armR.rotation.x *= 0.3; } }
      if (b.head) { b.head.rotation.x = -st.lean * 0.6 + abs(s) * 0.05 * st.k + idle * 0.02; b.head.rotation.y = sin(t * 0.9 + seed) * 0.22 * (1 - st.k) * (1 - st.a); b.head.rotation.z = s * 0.05 * st.k; } b.body.rotation.z = s * (heavy ? 0.07 : 0.05) * st.k; if (b.tail) b.tail.rotation.y = sin(ph * 0.7) * 0.4;
    }; const st = { k: 0, a: 0, l: 0, lean: 0 };
  }
  u.anim(0); return g;
}

// ================================================================ bosses
const BOSS = {
  golem: { c: 0xffb030, r: 0.6 }, smith: { c: 0xff7a20, r: 0.75 }, roc: { c: 0xffe060, r: 0.4, li: 18 }, glowmaw: { c: 0x5fefff, r: 0.7 }, queen: { c: 0xff60e8, r: 0.3, li: 16 }, gloam: { c: 0xff2838, r: 0.42, li: 24 },
};
// a ball of moving fire you can partly see through; solid and bright only while the boss is dizzy
function emberMat(c) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { c: { value: c.clone() }, k: { value: 0.3 }, t: { value: 0 } },
    vertexShader: 'varying vec3 n, v, p; void main(){ p = position; vec4 m = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 n, v, p; uniform vec3 c; uniform float k, t; float h(vec3 q){ return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); } float ns(vec3 q){ vec3 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){ float f = clamp(dot(normalize(n), normalize(v)), 0.0, 1.0), q = ns(p * 4.0 + vec3(0.0, -t * 1.6, 0.0)) * 0.6 + ns(p * 9.0 + vec3(0.0, -t * 2.6, t)) * 0.4; float a = pow(f, 1.4) * (0.35 + q); gl_FragColor = vec4(mix(c, vec3(1.0, 0.95, 0.8), smoothstep(0.75, 1.15, a) * 0.7) * a * (0.7 + 2.6 * k), 1.0); }` });
}
export function hdBoss(name) {
  const c = rigged(name, { glow: 3, rim: 0.55 }); if (!c) return null; const D = BOSS[name], X = c.M.extras, b = c.bones, R = c.rest, root = new THREE.Group(); root.add(c.root); const body = b.body, head = b.head || new THREE.Group();
  // the weak point: a hot core that swells when the boss is dizzy
  const P = X.core || [0, sizeOf(name).y * 0.5, sizeOf(name).z * 0.42], holder = b[X.coreBone || 'body'], hr = R[X.coreBone || 'body'], col = new THREE.Color(D.c);
  const core = new THREE.Mesh(new THREE.SphereGeometry(D.r, 24, 16), emberMat(col)), halo = new THREE.Group(), hg = glow(D.c, D.r * 5.5, 0.4); halo.add(hg); at(core, P[0] - hr.x, P[1] - hr.y, P[2] - hr.z); halo.position.copy(core.position); holder.add(core, halo); core.scale.setScalar(0.9);
  root.userData.light = { color: D.c, i: D.li || 40, d: 20, y: P[1], z: P[2] + 2.4 };
  const arms = name === 'glowmaw' ? [b.jaw] : name === 'roc' ? [b.wr, b.wl] : [b.armR, b.armL]; const back = [b.armR, b.armL], fore = [b.foreR, b.foreL], tl = ['tail1', 'tail2', 'tail3'].map((k) => b[k]).filter(Boolean); let px = 0, pz = 0, walk = 0;
  for (let i = 0; i < arms.length; i++) if (!arms[i]) arms[i] = new THREE.Group();
  const extra = {}; if (name === 'smith') hold(c, 'w_hammer', 'L', 1.2, { glow: 3 }); if (name === 'gloam') hold(c, 'w_sword', 'L', 1.15, { glow: 3 });
  const animate = (B, dt, k, st) => {
    const t = B.t_ || 0, diz = st === 'dizzy'; hg.material.opacity = diz ? 0.75 : 0.32 + sin(t * 4) * 0.06; core.material.uniforms.k.value = diz ? 1 : 0.3; core.material.uniforms.t.value = t;
    const v = Math.hypot((B.x || 0) - px, (B.z || 0) - pz) / max(dt, 0.001); px = B.x || 0; pz = B.z || 0; walk = ease(walk, v > 0.6 && v < 60 ? 1 : 0, 6, dt); const s = sin(t * 5.2);
    if (b.legL) { b.legL.rotation.x = s * 0.5 * walk; b.legR.rotation.x = -s * 0.5 * walk; } if (b.chest) { b.chest.scale.setScalar(1 + sin(t * 1.9) * 0.012); b.chest.rotation.y = sin(t * 0.8) * 0.05 + s * 0.06 * walk; b.chest.rotation.z = diz ? sin(t * 3) * 0.1 : 0; }
    if (!diz && st !== 'roar') { head.rotation.y = sin(t * 0.9) * 0.14; head.rotation.z = 0; } else head.rotation.z = sin(t * 3.4) * 0.16;
    fore.forEach((f, i) => { if (f) f.rotation.x = -0.12 - max(0, -(back[i] ? back[i].rotation.x : 0)) * 0.3 + sin(t * 1.6 + i) * 0.05; }); tl.forEach((q, i) => { q.rotation.y = sin(t * 1.7 - i * 0.8) * 0.16; });
    if (name === 'smith' || name === 'gloam') { if (st === 'atk') arms[1].rotation.x = -2.3 * k; else if (!diz) arms[1].rotation.x *= 0.9; }
    if (name === 'gloam' && b.cape) b.cape.rotation.x = 0.06 + sin(t * 3) * 0.05 + walk * 0.25;
    if (name === 'roc') { const a = diz ? 0.15 : 0.5 + (st === 'atk' ? 0.25 : 0), w = t * (diz ? 3 : 5.5), f = sin(w) * a, f2 = sin(w - 0.9) * a * 0.8; b.wl.rotation.z = f + (diz ? -0.35 : 0); b.wr.rotation.z = -b.wl.rotation.z; if (b.wl2) { b.wl2.rotation.z = f2; b.wr2.rotation.z = -f2; } if (!diz) body.position.y += -f * 0.35; }
    if (name === 'glowmaw') { if (b.jaw) b.jaw.rotation.x = diz ? 0.45 : st === 'atk' ? 0.4 * k : 0.05 + sin(t * 2) * 0.05; if (b.lure) { b.lure.rotation.x = sin(t * 1.4) * 0.14; b.lure.rotation.z = sin(t * 1.1) * 0.16; } if (b.finL) { b.finL.rotation.z = sin(t * 2.2) * 0.22; b.finR.rotation.z = -b.finL.rotation.z; } }
    if (name === 'queen') { arms.forEach((a, i) => { a.rotation.x = st === 'atk' ? -1.5 * k : sin(t * 1.7 + i) * 0.12; a.rotation.z = (i ? 1 : -1) * (0.1 + sin(t * 1.3) * 0.08); }); body.rotation.y = sin(t * 0.7) * 0.06; if (b.skirt) { b.skirt.rotation.x = sin(t * 1.5) * 0.05; b.skirt.rotation.z = sin(t * 1.2) * 0.05; } }
  };
  return { root, body, head, arms, core, halo, extra, animate, hd: true };
}
void own; void has;
