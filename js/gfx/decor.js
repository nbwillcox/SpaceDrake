// Plants, rocks and landmarks. Instanced, with a detailed version up close and a light one further away; only what the
// camera can see is drawn. Landmarks are single models with their moving parts (sails, smoke, embers) added here.
import * as THREE from 'three';
import { model, has, tex } from './assets.js';
import { pbr } from './mat.js';
import { Q } from './quality.js';
import { pick, rule } from './detail.js';
import { still } from './rig.js';
import { STRUCTURES, plantFor } from './looks.js';
import { glow } from '../art/props2.js';

const FOLIAGE = { pine: { wind: 0.16, windH: 5.4, trans: 0.35 }, oak: { wind: 0.13, windH: 4.3, trans: 0.4 }, blossom: { wind: 0.14, windH: 4.5, trans: 0.5 }, charred: { wind: 0.05, windH: 4.6, glow: 3 }, gnarled: { wind: 0.06, windH: 4.8 }, glowtree: { wind: 0.12, windH: 4.8, glow: 2.6, trans: 0.3 }, fern: { wind: 0.09, windH: 0.8, trans: 0.4 }, flowers: { wind: 0.08, windH: 0.6, trans: 0.4 }, mushroom: { wind: 0.02, windH: 1.1 }, lavarock: { glow: 3 }, embercrystals: { glow: 2.6, rough: 0.35 }, crystals: { glow: 2.0, rough: 0.3 }, lamppost: { glow: 3.4, glowC: 0xffb860 } };
const FAR = { fern: 38, flowers: 42, mushroom: 60 };   // small things vanish early

export function hdDecor(spec, theme, look) {
  if (!tex('s_blocks_c')) return null;
  const group = new THREE.Group(), kinds = new Map(), anims = [], lights = [];
  for (const d of spec.decor) {
    if (STRUCTURES[d.k] && d.k !== 'lamppost' && d.k !== 'archgate') { const L = landmark(d); if (L) { group.add(L.obj); if (L.update) anims.push(L.update); if (L.lights) lights.push(...L.lights); } continue; }
    if (d.k.endsWith('_anim')) continue;                        // moving parts come with the landmark itself
    const id = plantFor(d.k, look); if (id === null) continue; if (!id || !has(id)) return null;
    let a = kinds.get(id); if (!a) kinds.set(id, (a = [])); a.push(d);
  }
  const fields = [];
  for (const [id, list] of kinds) fields.push(new Field(group, id, list, look));
  for (const d of kinds.get('lamppost') || []) lights.push({ x: d.x, y: d.y + 2.2 * d.s, z: d.z, color: 0xffb860, i: 14, d: 11 });
  // every lamp gets a warm halo and a pool of light on the ground (only the nearest few are real lights)
  const lamps = kinds.get('lamppost') || []; if (lamps.length) {
    const night = look.stars > 0.5 || look.plantGlow ? 1 : 0.45;
    for (const d of lamps) {
      const c = Math.cos(d.ry), s = Math.sin(d.ry), lx = 0.05, h = glow(0xffb45a, 4.4 * d.s, 0.75 * night + 0.1); h.position.set(d.x + lx * c, d.y + 1.86 * d.s, d.z - lx * s); group.add(h);
    }
    // all pools in one mesh
    const P = [], T = [], I = []; for (const d of lamps) { const k = 3.9 * d.s, b = P.length / 3; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.push(d.x + x * k, d.y + 0.14, d.z + z * k); T.push(x * 0.5 + 0.5, z * 0.5 + 0.5); } I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); const p = new THREE.Mesh(g, poolMat()); p.frustumCulled = false; p.material.opacity = 0.5 * night; p.renderOrder = 2; group.add(p);
  }
  let n = 0;
  group.userData.update = (t) => { for (const a of anims) a(t); };
  group.userData.view = (sight, hero) => { const force = n++ < 2; for (const f of fields) f.view(sight, force || (n + f.k) % 5 === 0, hero); };
  group.userData.regrade = () => { for (const f of fields) f.grade(); };
  group.userData.lights = lights;
  return group;
}

let poolM = null;
function poolMat() {
  if (!poolM) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,190,110,.9)'); g.addColorStop(0.35, 'rgba(255,165,80,.45)'); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = true; poolM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); poolM.userData.keep = true; }
  return poolM;
}
let fk = 0; const GHOSTS = 12;   // see-through plants of one kind at a time (the size of uFade in mat.js)
// every version of a plant from the finest to the lightest, leaving out any that is heavier than one just as good
function chain(M) {
  const p0 = M.parts.find((p) => !/^lod/.test(p.name || '')) || M.parts[0], p1 = M.parts.find((p) => p.name === 'lod1'), size = p0.geo.boundingSphere.radius * 2, all = (p0.geo.userData.lods || [{ geo: p0.geo, err: 0, n: 1e9 }]).slice();
  if (p1) for (const l of p1.geo.userData.lods || [{ geo: p1.geo, err: 0, n: 1e6 }]) all.push({ geo: l.geo, err: l.err + size * 0.03, n: l.n });
  all.sort((a, b) => a.err - b.err || b.n - a.n); const out = []; for (const l of all) if (!out.length || l.n < out[out.length - 1].n * 0.8) out.push(l); return { p0, out };
}
class Field {
  constructor(group, id, list, look) {
    this.k = fk++ % 5; const M = model(id), o = Object.assign({}, FOLIAGE[id]); const tint = look.tint && look.tint[id]; if (tint) o.tint = tint; if (look.plantGlow && !o.glow) o.glow = 2.2;
    const { p0, out } = chain(M), mat = pbr(p0.mat, o), n = list.length; this.lods = out; this.small = !!FAR[id];
    const inst = (geo, m, cap) => { const q = new THREE.InstancedMesh(geo, m, cap); q.frustumCulled = false; q.count = 0; q.visible = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.setColorAt(0, new THREE.Color(1, 1, 1)); q.userData.h = 0; group.add(q); return q; };
    this.m = out.map((l) => { const q = inst(l.geo, mat, n); q.receiveShadow = true; return q; });
    // shadows come from one light version, drawn into the shadow map only
    this.sh = inst((out.find((l) => l.n <= 800) || out[out.length - 1]).geo, mat, n); this.sh.instanceColor = null; this.sh.castShadow = true; this.sh.userData.shadowOnly = true;
    // plants that stand between the camera and Cinder are drawn apart, see-through: first their depth, then their colour
    // once, so only the front leaves show and nothing looks grainy
    if (o.wind) {
      this.gd = inst(p0.geo, pbr(p0.mat, Object.assign({}, o, { ghost: 'depth' })), GHOSTS); this.gc = inst(p0.geo, pbr(p0.mat, Object.assign({}, o, { ghost: 'colour' })), GHOSTS);
      this.gc.instanceMatrix = this.gd.instanceMatrix; this.gc.instanceColor = this.gd.instanceColor; this.gc.receiveShadow = true; this.gd.renderOrder = 960; this.gc.renderOrder = 961; this.act = 0; this.t0 = 0;
    }
    if (!p0.geo.boundingBox) p0.geo.computeBoundingBox(); const bb = p0.geo.boundingBox, bw = (bb.max.x - bb.min.x + bb.max.z - bb.min.z) / 4;
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), r = p0.geo.boundingSphere.radius, cy = p0.geo.boundingSphere.center.y;
    this.it = list.map((d, i) => { q.setFromAxisAngle(up, d.ry); P.set(d.x, d.y - 0.06, d.z); S.set(d.s * (0.92 + d.v * 0.16), d.s * (0.9 + d.v * 0.25), d.s * (0.92 + d.v * 0.16)); const w = (d.v * 7.13) % 1; return { i, s: d.s, f: 0, w: bw * S.x, y0: P.y, y1: P.y + bb.max.y * S.y, m: new THREE.Matrix4().compose(P, q, S), x: d.x, y: d.y + cy * d.s, z: d.z, r: r * d.s * 1.2, c: new THREE.Color().setRGB(0.88 + w * 0.2, 0.9 + d.v * 0.16, 0.86 + (1 - w) * 0.18) }; });
    this.id = id; this.grade();
  }
  grade() { this.maxD = (FAR[this.id] || 190) * Q.cull; this.shadows = !this.small || Q.name === 'high'; if (this.gd) this.gd.geometry = this.gc.geometry = this.lods[Q.name === 'high' ? 0 : Math.min(1, this.lods.length - 1)].geo; }
  // which plants hide Cinder (or swallow the camera)? Fades them in and out; true when the solid set changed
  ghosts(c, p) {
    const now = performance.now(), k = 1 - Math.exp(-Math.min(0.1, (now - this.t0) / 1000) * 10); this.t0 = now;
    const ax = p.x - c.x, ay = p.y + 0.7 - c.y, az = p.z - c.z, L = ax * ax + az * az, fade = [this.gd.material.userData.u.uFade.value, this.gc.material.userData.u.uFade.value]; let n = 0, changed = false;
    for (const t of this.it) {
      const dx = t.x - c.x, dz = t.z - c.z; if (!t.f && dx * dx + dz * dz > 900) continue;
      const u = L > 0.01 && L < 900 ? Math.min(1, Math.max(0, (dx * ax + dz * az) / L)) : 0, ex = dx - ax * u, ez = dz - az * u, y = c.y + ay * u, tall = t.y1 - t.y0;
      const r = tall > 2.5 && y < t.y0 + tall * 0.3 ? t.w * 0.3 + 0.3 : t.w * 0.9 + 0.2, want = u < 0.93 && y > t.y0 - 0.3 && y < t.y1 + 0.4 && ex * ex + ez * ez < r * r ? 1 : 0;
      if (want !== t.f) { if (!t.f) { if (this.act >= GHOSTS) continue; this.act++; changed = true; } t.f += (want - t.f) * k; if (Math.abs(want - t.f) < 0.02) t.f = want; if (!t.f) { this.act--; changed = true; } }
      if (t.f) { this.gd.setMatrixAt(n, t.m); this.gd.setColorAt(n, t.c); fade[0][n] = fade[1][n] = 1 - 0.8 * t.f; n++; }
    }
    this.gd.count = this.gc.count = n; this.gd.visible = this.gc.visible = n > 0; if (n) this.gd.instanceMatrix.needsUpdate = this.gd.instanceColor.needsUpdate = true;
    return changed;
  }
  view(S, now, hero) {
    if (this.gd && hero && this.ghosts(S.eye, hero)) now = true;
    if (!now) return; const c = S.eye, room = rule()[0] * S.k, L = this.lods, N = this.m.map(() => 0), H = this.m.map(() => 7); let sn = 0, sh = 7;
    for (const t of this.it) {
      const d = Math.hypot(t.x - c.x, t.y - c.y, t.z - c.z); if (d - t.r > this.maxD) continue;
      if (this.shadows && S.casts(t.x, t.y, t.z, t.r)) { this.sh.setMatrixAt(sn++, t.m); sh = (sh * 31 + t.i + 1) | 0; }
      if (t.f || !S.sees(t.x, t.y, t.z, t.r + 3)) continue; const j = pick(L, room * Math.max(0.5, d - t.r) / t.s), q = this.m[j]; q.setMatrixAt(N[j], t.m); q.setColorAt(N[j]++, t.c); H[j] = (H[j] * 31 + t.i + 1) | 0;
    }
    // only lists that changed are sent to the card
    const send = (q, n, h) => { q.count = n; if (!q.userData.shadowOnly) q.visible = n > 0; if (!n || q.userData.h === h) return; q.userData.h = h; for (const [b, k] of [[q.instanceMatrix, 16], [q.instanceColor, 3]]) { if (!b) continue; b.clearUpdateRanges(); b.addUpdateRange(0, n * k); b.needsUpdate = true; } };
    this.m.forEach((q, j) => send(q, N[j], H[j])); send(this.sh, sn, sh);
  }
}

// ---- landmarks
function smoke(n, size, c = 0x9a9aa8) {
  const g = new THREE.Group(), p = []; for (let i = 0; i < n; i++) { const s = glow(c, size, 0.4); s.material.blending = THREE.NormalBlending; g.add(s); p.push({ s, o: i / n }); }
  return [g, (t) => p.forEach((q) => { const f = (t * 0.13 + q.o) % 1; q.s.position.set(Math.sin(t * 0.6 + q.o * 9) * 0.6 * f + f * 2.2, f * 7.5, Math.cos(t * 0.5 + q.o * 7) * 0.5 * f); q.s.scale.setScalar(size * (1.1 + f * 3.6)); q.s.material.opacity = 0.7 * Math.sin(f * Math.PI) * (1 - f * 0.4); })];
}
// a flat wheel-like model, centred so it can spin about z
function wheel(id) { const s = still(id), b = s.geometry.boundingBox, r = new THREE.Group(); s.position.set(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0); r.add(s); r.userData.w = b.max.x - b.min.x; return r; }
function landmark(d) {
  const id = STRUCTURES[d.k]; if (!has(id)) return null; const base = still(id, { glow: 2.4 }); if (!base) return null;
  const h = new THREE.Group(); h.position.set(d.x, d.y - 0.15, d.z); h.rotation.y = d.ry; h.scale.setScalar(d.s); h.add(base); const X = model(id).extras, up = [], lights = [];
  const L = (x, y, z, color, i, dd) => { const c = Math.cos(d.ry), s = Math.sin(d.ry); lights.push({ x: d.x + (x * c + z * s) * d.s, y: d.y + y * d.s, z: d.z + (-x * s + z * c) * d.s, color, i, d: dd }); };
  const S = new THREE.Box3().setFromObject(base).getSize(new THREE.Vector3()).divideScalar(1);
  if (id === 'windmill' && has('sails')) { const r = wheel('sails'); r.position.set(...(X.axle || [0, S.y * 0.7, S.z * 0.42])); h.add(r); if (X.shaft) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, X.shaft, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a3620, roughness: 0.75 })); m.position.copy(r.position); m.position.z -= X.shaft / 2; m.castShadow = true; h.add(m); } up.push((t) => { r.rotation.z = -t * 0.42; }); L(0, 3, S.z * 0.5 + 0.5, 0xffc070, 8, 9); }
  if (id === 'millhouse' && has('waterwheel')) { const r = wheel('waterwheel'), w = new THREE.Group(); r.scale.setScalar(6 / r.userData.w); w.position.set(...(X.wheel || [S.x * 0.5 + 0.7, 2.9, 0])); w.rotation.y = Math.PI / 2; w.add(r); h.add(w); { const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a3620, roughness: 0.75 })); ax.position.copy(w.position); ax.position.x -= 1.2; ax.castShadow = true; h.add(ax); } up.push((t) => { r.rotation.z = t * 0.8; }); const [g, u] = smoke(7, 1.2); g.position.set(...(X.chimney || [-S.x * 0.28, S.y * 0.98, 0])); h.add(g); up.push(u); }
  if (id === 'anvilhall') { const c = X.chimney || [-S.x * 0.32, S.y * 0.98, -S.z * 0.2], [g, u] = smoke(8, 1.9, 0x6a5a5a); g.position.set(...c); h.add(g); up.push(u); const f = glow(0xff7a20, 5, 0.5); f.position.set(...c); h.add(f); up.push((t) => { f.material.opacity = 0.42 + Math.sin(t * 13) * 0.08; }); L(c[0], c[1] + 1, c[2], 0xff7020, 60, 26); L(0, 2, S.z * 0.6, 0xff7a20, 30, 16); }
  if (id === 'obelisk') { const f = glow(0x7fe0ff, 9, 0.3); f.position.y = S.y * 0.72; h.add(f); up.push((t) => { f.material.opacity = 0.26 + Math.sin(t * 1.8) * 0.08; }); const sh = []; for (let i = 0; i < 7; i++) { const c = still('crystals', { glow: 3, rough: 0.2 }); if (!c) break; c.scale.setScalar(0.5); h.add(c); sh.push(c); } up.push((t) => sh.forEach((c, i) => { const a = t * 0.5 + i * 0.9; c.position.set(Math.cos(a) * 4.2, S.y * 0.6 + Math.sin(t * 1.2 + i * 1.7) * 1.2, Math.sin(a) * 4.2); c.rotation.set(t * 0.4 + i, t, 0); })); L(0, S.y * 0.5, 3, 0x6ad0ff, 60, 26); }
  if (id === 'clocktower') { L(0, S.y * 0.62, S.z * 0.6, 0xffd080, 60, 26); L(0, 2.6, S.z * 0.6 + 0.6, 0xffb050, 26, 14); const f = glow(0xffd890, 7, 0.22); f.position.set(0, S.y * 0.62, S.z * 0.5); h.add(f); }
  if (id === 'windtower') { const f = glow(0xffffff, 8, 0.12); f.position.y = S.y * 0.86; h.add(f); }
  if (id === 'mine') L(0, 3.6, S.z * 0.35, 0xffb050, 26, 14);
  if (id === 'gravitywell') L(0, S.y * 0.5, S.z * 0.6, 0xff4a5a, 40, 22);
  h.userData.moves = up.length > 0; return { obj: h, update: up.length ? (t) => up.forEach((f) => f(t)) : null, lights };
}
