// The high-detail version of every prop: sculpted models with PBR textures, plus the light, flame and glass effects around
// them. Each factory answers to exactly the same userData hooks as its procedural twin in props.js / props2.js, and returns
// null when its model is not loaded, in which case the procedural twin is used (see all.js).
import * as THREE from 'three';
import { still, part, rigged, burnable, heatable, own } from '../gfx/rig.js';
import { has, model } from '../gfx/assets.js';
import { pbr } from '../gfx/mat.js';
import { U, shareUniforms } from '../gfx/env.js';
import { glow } from './props2.js';
import { hdStruct } from '../gfx/struct.js';

const TAU = Math.PI * 2, R = Math.random;
const G = (...k) => { const g = new THREE.Group(); for (const q of k) if (q) g.add(q); return g; };
const at = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); return o; };
const hash = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
const box = (id) => { const M = model(id); if (!M) return null; if (!M.bb) { M.bb = new THREE.Box3(); for (const p of M.parts) M.bb.union(p.geo.boundingBox); } return M.bb; };
const sizeOf = (id) => box(id).getSize(new THREE.Vector3());
const add = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, o));

// ---------------------------------------------------------------- shared effects
// a living flame: two crossed noise-shaped cards that always face the camera around the vertical axis
const flameMats = new Map();
function flameMat(c0, c1) {
  const k = c0 + '/' + c1; let m = flameMats.get(k); if (m) return m;
  m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false,
    uniforms: { uTime: U.uTime, c0: { value: new THREE.Color(c0) }, c1: { value: new THREE.Color(c1) } },
    vertexShader: 'varying vec2 vUv; varying float vS; void main(){ vUv = uv; vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vS = fract(o.x * 0.37 + o.z * 0.73) * 20.0; vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0); vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); vec3 w = o.xyz + r * position.x * s.x + vec3(0.0, position.y * s.y, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
    fragmentShader: `varying vec2 vUv; varying float vS; uniform float uTime; uniform vec3 c0, c1;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.0), f.x), f.y); }
      void main(){ vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y); float t = uTime * 1.6 + vS;
        p.x += (n(vec2(p.y * 2.2 - t * 1.3, vS)) - 0.5) * 0.85 * p.y; float f = n(vec2(p.x * 2.6 + vS, p.y * 2.4 - t * 2.2)) * 0.62 + n(vec2(p.x * 6.0, p.y * 5.0 - t * 3.7)) * 0.38;
        float w = mix(0.72, 0.05, pow(p.y, 0.75)) * smoothstep(-0.02, 0.16, p.y); float d = 1.0 - abs(p.x) / max(w, 0.01); float a = smoothstep(0.0, 0.5, d + (f - 0.55) * (0.6 + p.y * 1.3)); a *= smoothstep(1.0, 0.65, p.y);
        float core = smoothstep(0.45, 1.05, d * (1.15 - p.y * 0.8) + (f - 0.5) * 0.3); vec3 c = mix(c0 * 2.4, c1 * 4.6, core); gl_FragColor = vec4(c * a, a * 0.35); }` });
  flameMats.set(k, m); return m;
}
const flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
export function flameCard(w, h, c0 = 0xff5a10, c1 = 0xffd070) { const m = new THREE.Mesh(flameGeo, flameMat(c0, c1)); m.scale.set(w, h, 1); m.frustumCulled = false; m.renderOrder = 941; m.userData.keep = true; return m; }

// ---------------------------------------------------------------- treasure
const GEM_ID = { 1: 'gem1', 2: 'gem2', 5: 'gem5', 10: 'gem10', 25: 'gem25' };
// a holder that behaves like the old single InstancedMesh but draws one real cut per value
export function makeGemInstances(count) {
  if (!Object.values(GEM_ID).every(has)) return null;
  const g = new THREE.Group(), ims = {}, val = new Int16Array(count), slot = new Int32Array(count).fill(-1); g.count = 0; g.frustumCulled = false;
  const COL = { 0xff4d6a: 1, 0x3ee07f: 2, 0x4da6ff: 5, 0xffd23e: 10, 0xd36bff: 25 };
  for (const [v, id] of Object.entries(GEM_ID)) { const M = model(id), p = M.parts[0], im = new THREE.InstancedMesh(p.geo, gemMat(v), count); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = true; ims[v] = im; g.add(im); }
  g.setColorAt = (i, c) => { val[i] = COL[c.getHex()] || 1; };
  g.setMatrixAt = (i, m) => { const e = m.elements; if (e[13] < -900 || (e[0] === 0 && e[10] === 0)) return; const im = ims[val[i]] || ims[1]; if (im.n === undefined || im.f !== g.f) { im.n = 0; im.f = g.f; } im.setMatrixAt(im.n++, m); };
  g.instanceMatrix = { set needsUpdate(v) { for (const im of g.children) { im.count = im.f === g.f ? im.n || 0 : 0; im.instanceMatrix.needsUpdate = true; } g.f = (g.f || 0) + 1; }, setUsage() {} };
  g.instanceColor = { needsUpdate: false }; g.f = 1;
  return g;
}
const gemMats = {};
const GEM_COL = { 1: [0xff1838, 0xff8090], 2: [0x10d860, 0xa0ffb8], 5: [0x1a78ff, 0x9fd8ff], 10: [0xffa808, 0xfff0a0], 25: [0xa028ff, 0xe8b0ff] };
function gemMat(v) {
  if (gemMats[v]) return gemMats[v]; const [a, b] = GEM_COL[v];
  const m = new THREE.MeshPhysicalMaterial({ color: a, roughness: 0.07, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.05, flatShading: true, ior: 2.0, specularIntensity: 1 }); m.userData.keep = true;
  m.onBeforeCompile = (sh) => { shareUniforms(sh); sh.uniforms.gA = { value: new THREE.Color(a) }; sh.uniforms.gB = { value: new THREE.Color(b) };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 gA, gB; uniform float uTime;')
      // light bouncing about inside: facets flash as the stone turns
      .replace('#include <emissivemap_fragment>', `{ vec3 V = normalize(vViewPosition), rf = refract(-V, normal, 0.62), r2 = reflect(rf, -normal); float fa = pow(max(dot(normalize(r2 + vec3(0.2, 0.5, 0.3)), vec3(0.3, 0.8, 0.52)), 0.0), 3.0), fr = 1.0 - max(dot(normal, V), 0.0);
        float tw = pow(abs(sin(dot(normal, vec3(7.0, 11.0, 5.0)) + uTime * 1.4)), 26.0); totalEmissiveRadiance += gA * (0.16 + 0.8 * fa) + gB * (pow(fr, 4.0) * 0.22 + tw * 1.3); }`); };
  m.customProgramCacheKey = () => 'gem'; return (gemMats[v] = m);
}

export function makeSunstone() {
  const s = still('sunstone', { glow: 3 }); if (!s) return null; const g = G(s); at(s, 0, -sizeOf('sunstone').y / 2, 0);
  const halo = glow(0xffb040, 3.0, 0.4), rays = []; g.add(halo);
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1.7), add(0xffd070, { opacity: 0.35 })); g.add(r); rays.push(r); }
  g.scale.setScalar(1.15); g.userData.light = { color: 0xffb040, i: 16, d: 9, y: 0.4 };
  g.userData.spin = (t) => { s.rotation.y = t * 1.3; halo.scale.setScalar(2.8 + Math.sin(t * 3) * 0.3); rays.forEach((r, i) => { r.rotation.set(0, t * 0.4, i * TAU / 10 + t * 0.25); r.material.opacity = 0.2 + 0.18 * Math.sin(t * 2.4 + i * 2); }); };
  return g;
}

const spinR = (g) => { g.rotation.y = R() * TAU; return g; };
export function makeCrate() { const s = still('crate'); if (!s) return null; const g = burnable(G(s)); g.rotation.y = (R() - 0.5) * 0.4; return g; }
export function makeBarrel() { const s = still('barrel'); return s ? burnable(spinR(G(s))) : null; }
export function makeHay() { const s = still('hay'); return s ? burnable(spinR(G(s))) : null; }
export function makeSteelCrate() { const s = still('steelcrate'); if (!s) return null; const g = heatable(G(s)); g.rotation.y = (R() - 0.5) * 0.5; return g; }
export function makeVase() {
  const s = still('vase', { tint: [0xffffff, 0xffc8b0, 0xb8ffe0, 0xf0c8ff][Math.floor(R() * 4)] }); return s ? spinR(G(s)) : null;
}
export function makeKeg() {
  const s = still('keg'); if (!s) return null; const g = G(s), h = sizeOf('keg').y, sp = glow(0xffc040, 0.1, 0); sp.position.y = h + 0.04; g.add(sp); let u = null;
  g.userData.flash = (k, t) => { sp.material.opacity = k > 0 ? 0.7 + Math.sin(t * 50) * 0.3 : 0; sp.scale.setScalar(k > 0 ? 0.6 + Math.sin(t * 37) * 0.25 : 0.1); if (k > 0) u = u || own(g); if (u) for (const q of u) q.uHeat.value = k * (0.35 + 0.35 * Math.sin(t * 30)); };
  return g;
}

// chests: the lid is its own part, hinged at the back edge
function chest(id, metal) {
  const b = part(id, 'base', { double: true }), l = part(id, 'lid', { double: true }); if (!b || !l) return null;
  const S = sizeOf(id), M = model(id), hy = M.extras.hinge ? M.extras.hinge[0] : S.y * 0.55, hz = M.extras.hinge ? M.extras.hinge[1] : -S.z / 2 + 0.03;
  const lid = at(new THREE.Group(), 0, hy, hz); l.position.set(0, -hy, -hz); lid.add(l);
  const g = G(b, lid), gold = new THREE.Group(); g.add(gold); gold.visible = false;
  // dark timber lining, so an open chest has an inside
  const lin = new THREE.Mesh(new THREE.BoxGeometry(S.x * 0.9, hy * 0.94, S.z * 0.74), new THREE.MeshStandardMaterial({ color: metal ? 0x2a3040 : 0x3a2114, roughness: 0.9 })); at(lin, 0, hy * 0.47, metal ? -0.05 : -0.02); g.add(lin);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(S.x * 0.84, S.z * 0.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffb030, metalness: 1, roughness: 0.35, emissive: 0xff9010, emissiveIntensity: 0.9 })); at(inner, 0, hy - 0.05, 0); g.add(inner);
  const coin = new THREE.CylinderGeometry(0.075, 0.075, 0.022, 14), cm = inner.material, im = new THREE.InstancedMesh(coin, cm, 34), o = new THREE.Object3D();
  for (let i = 0; i < 34; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + 40)); o.position.set(Math.cos(a) * r * S.x * 0.36, hy - 0.03 + (1 - r) * 0.12 + hash(i + 9) * 0.03, Math.sin(a) * r * S.z * 0.32); o.rotation.set(hash(i + 3) * 1.2 - 0.6, hash(i + 5) * 6, hash(i + 7) * 1.2 - 0.6); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } gold.add(im);
  const gl = at(glow(0xffc850, 0.1, 0), 0, hy + 0.25, 0), shaft = new THREE.Mesh(new THREE.CylinderGeometry(S.x * 0.75, S.x * 0.36, 2.2, 20, 1, true), add(0xffd070, { opacity: 0 })); at(shaft, 0, hy + 1.05, 0); shaft.visible = false; g.add(gl, shaft);
  if (metal) heatable(g);
  let open = 0; g.userData.lid = lid; g.userData.light = { color: 0xffc050, i: 14, d: 8, y: 1.0, on: () => open > 0.1 };
  g.userData.setOpen = (k, t) => { open = k; const e = 1 - Math.pow(1 - k, 3), over = k >= 1 ? Math.sin(t * 5) * 0.015 : Math.sin(k * Math.PI) * 0.16; lid.rotation.x = -(1.85 * e + over); gold.visible = k > 0.05; if (k > 0) { gl.material.opacity = Math.min(0.55, k * 0.8); gl.scale.setScalar(0.6 + e * 2.0); shaft.visible = true; shaft.material.opacity = 0.16 * e * (0.8 + 0.2 * Math.sin(t * 3)); } };
  g.userData.shimmer = (t) => { gl.material.opacity = 0.1 + Math.sin(t * 2.4) * 0.05; gl.scale.setScalar(1.3); };
  return g;
}
export const makeChest = () => chest('chest', false);
export const makeIronChest = () => chest('ironchest', true);

// ---------------------------------------------------------------- lights and magic
export function makeLantern() {
  const s = still('lantern', { glow: 0, glowC: 0xffb050 }); if (!s) return null; const g = G(s), H = sizeOf('lantern').y, ly = H * 0.8; let lit = false;
  const mats = own(g), fl = at(flameCard(0.26, 0.42), 0, ly - 0.2, 0); fl.visible = false; g.add(fl);
  const halo = at(glow(0xffb850, 2.0, 0), 0, ly, 0), hint = at(glow(0x9ab4ff, 0.9, 0.3), 0, ly, 0), pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32).rotateX(-Math.PI / 2), poolMat(0xffb850)); at(pool, 0, 0.06, 0); pool.visible = false;
  const beam = new THREE.Mesh(beamGeo, beamMat(0x9ab4ff)); beam.scale.set(0.22, 4.2, 0.22); at(beam, 0, ly + 0.2, 0); g.add(halo, hint, pool, beam);
  g.userData.light = { color: 0xffb050, i: 22, d: 12, y: ly, on: () => lit };
  g.userData.setLit = (on) => { lit = on; fl.visible = pool.visible = on; hint.visible = beam.visible = !on; for (const u of mats) u.uGlow.value = on ? 11 : 0; };
  g.userData.tick = (t, l, seed = 0) => { if (!l) { const p = 0.5 + Math.sin(t * 2 + seed) * 0.5; hint.material.opacity = 0.12 + p * 0.25; halo.material.opacity = 0; return; } if (!lit) g.userData.setLit(true); halo.material.opacity = 0.42 + Math.sin(t * 9 + seed) * 0.05; };
  return g;
}
const beamGeo = new THREE.CylinderGeometry(0.5, 1, 1, 16, 1, true).translate(0, 0.5, 0);
const gradMats = new Map();
// a shaft of light that fades out upward and at its silhouette
function beamMat(c, k = 0.5) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { c: { value: new THREE.Color(c) }, opacity: { value: k }, uTime: U.uTime },
    vertexShader: 'varying float y; varying float e; void main(){ y = position.y; vec4 m = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * vec3(normal.x, 0.0, normal.z)); e = abs(dot(n, normalize(-m.xyz))); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying float y; varying float e; uniform vec3 c; uniform float opacity, uTime; void main(){ float a = pow(1.0 - y, 1.6) * pow(e, 1.5) * opacity * (0.85 + 0.15 * sin(uTime * 1.7 + y * 9.0)); gl_FragColor = vec4(c * 1.6, a); }' });
  m.color = m.uniforms.c.value; return m;
}
function poolMat(c) { let m = gradMats.get(c); if (m) return m; m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { c: { value: new THREE.Color(c) }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float uTime; void main(){ float r = length(v); gl_FragColor = vec4(c, pow(max(1.0 - r, 0.0), 1.8) * 0.42 * (0.94 + 0.06 * sin(uTime * 11.0))); }' }); m.userData.keep = true; gradMats.set(c, m); return m; }

export function makeBrazier() {
  const s = still('brazier'); if (!s) return null; const g = G(s), H = sizeOf('brazier').y, y = H * 0.86; let lit = false;
  const fl = new THREE.Group(); fl.position.y = y; fl.visible = false; g.add(fl); fl.add(flameCard(1.15, 1.7), at(flameCard(0.8, 1.2, 0xff7a18, 0xfff0a0), 0.12, 0, 0.05), at(flameCard(0.7, 1.0, 0xff4a08, 0xffc050), -0.15, 0, -0.05));
  const gl = at(glow(0xff9030, 3.4, 0.4), 0, 0.6, 0); fl.add(gl); const hint = at(glow(0xff8a3a, 1.5, 0.3), 0, y, 0), pool = at(new THREE.Mesh(new THREE.CircleGeometry(3.6, 32).rotateX(-Math.PI / 2), poolMat(0xff8a30)), 0, 0.06, 0); pool.visible = false; g.add(hint, pool);
  const em = []; for (let i = 0; i < 6; i++) { const e = glow(0xffa040, 0.1, 0.9); fl.add(e); em.push({ e, p: R(), x: (R() - 0.5) * 0.6, z: (R() - 0.5) * 0.6, s: 0.35 + R() * 0.4 }); }
  g.userData.flame = fl; g.userData.light = { color: 0xff8a30, i: 40, d: 16, y: y + 0.7, on: () => lit };
  g.userData.setLit = (on) => { lit = on; fl.visible = pool.visible = on; hint.visible = !on; };
  g.userData.tick = (t, l) => { if (!l) { const p = 0.5 + Math.sin(t * 2.2) * 0.5; hint.material.opacity = 0.14 + p * 0.24; hint.scale.setScalar(1.3 + p * 0.3); return; } gl.material.opacity = 0.36 + Math.sin(t * 17) * 0.05; for (const q of em) { const f = (t * q.s + q.p) % 1; q.e.position.set(q.x * (1 + f) + Math.sin(t * 3 + q.p * 9) * 0.15 * f, 0.4 + f * 2.6, q.z * (1 + f)); q.e.material.opacity = 1 - f; } };
  return g;
}
export function makeCrystalLamp() {
  const s = still('crystallamp', { glow: 0, rough: 0.25 }); if (!s) return null; const g = G(s), H = sizeOf('crystallamp').y; let lit = false; const u = own(g), halo = at(glow(0x7fe8ff, 4.6, 0), 0, H * 0.55, 0), hint = at(glow(0xff9a4a, 1.4, 0.3), 0, H * 0.6, 0); g.add(halo, hint); tintGlow(g, 0x4ac8ff);
  g.userData.light = { color: 0x6ad8ff, i: 46, d: 20, y: H * 0.7, steady: 1, on: () => lit };
  g.userData.setLit = (on) => { lit = on; hint.visible = !on; for (const q of u) q.uCore.value = on ? 1.6 : 0; };
  for (const q of u) q.uCore = q.uCore || { value: 0 };
  g.userData.tick = (t, l) => { halo.material.opacity = l ? 0.34 + Math.sin(t * 2.2) * 0.06 : 0; hint.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.15; };
  return g;
}
// crystals lit from within: an emissive term on top of the shared material
function tintGlow(g, color) {
  g.traverse((o) => { if (!o.isMesh || !o.material.userData.u) return; const m = o.material, prev = m.onBeforeCompile, c = new THREE.Color(color); m.userData.u.uCore = { value: 0 };
    m.onBeforeCompile = (sh) => { prev(sh); sh.uniforms.uCore = m.userData.u.uCore; sh.uniforms.uCoreC = { value: c }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCore; uniform vec3 uCoreC;').replace('#include <opaque_fragment>', '{ float f = pow(clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 1.5); outgoingLight += (uCoreC * 0.8 + diffuseColor.rgb * 0.6) * uCore * (0.25 + f * 0.9); }\n#include <opaque_fragment>'); };
    const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + '|core'; });
}
export function makeMarketLantern() {
  const s = still('marketlantern', { glow: 0 }); if (!s) return null; const S = sizeOf('marketlantern'), bb = box('marketlantern'), g = G(s); let lit = false; const L = model('marketlantern').extras.lamp || [bb.max.x * 0.6, S.y * 0.62, 0]; const u = own(g);
  const halo = at(glow(0xffa050, 3.6, 0), ...L), hint = at(glow(0xff9a4a, 1.3, 0.3), ...L), pool = at(new THREE.Mesh(new THREE.CircleGeometry(3, 28).rotateX(-Math.PI / 2), poolMat(0xff9a40)), L[0], 0.06, L[2]); pool.visible = false; g.add(halo, hint, pool);
  g.userData.light = { color: 0xff9040, i: 30, d: 14, x: L[0], y: L[1], z: L[2], on: () => lit };
  g.userData.setLit = (on) => { lit = on; hint.visible = !on; pool.visible = on; for (const q of u) q.uGlow.value = on ? 3.4 : 0; };
  g.userData.tick = (t, l) => { halo.material.opacity = l ? 0.42 + Math.sin(t * 9) * 0.04 : 0; hint.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.15; };
  return g;
}

// the portal: a stone ring filled with a swirling window, locked by chains of light
export function makePortal(color, label, sub = '') {
  const s = still('portal', { glow: 1.6 }); if (!s) return null; const S = sizeOf('portal'), M = model('portal'), hole = M.extras.hole || [S.y * 0.52, S.y * 0.33], cy = hole[0], RR = hole[1];
  const g = G(s), col = new THREE.Color(color), u = { c: { value: col.clone() }, k: { value: 1 }, uTime: U.uTime };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(RR, 56), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v = uv * 2.0 - 1.0; vec4 m = modelViewMatrix * vec4(position, 1.0); w = m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 v; varying vec3 w; uniform vec3 c; uniform float k, uTime; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.0), f.x), f.y); }
      void main(){ float r = length(v), a = atan(v.y, v.x); float t = uTime * (0.3 + 0.7 * k); float sw = a * 3.0 / 6.2831853 * 2.0 + log(r + 0.08) * 2.6 - t * 0.9; vec2 q = vec2(cos(a - t * 0.5 + (1.0 - r) * 3.2), sin(a - t * 0.5 + (1.0 - r) * 3.2)) * r * 3.0; float f = n(q * 1.6 + t * 0.2) * 0.6 + n(q * 3.7 - t * 0.35) * 0.4;
        float arm = 0.5 + 0.5 * sin(sw * 6.2831853 * 0.5 + f * 4.0); float rim = smoothstep(0.72, 1.0, r); float mid = exp(-r * r * 6.0); float st = step(0.985, h(floor(q * 14.0))) * (0.5 + 0.5 * sin(uTime * 5.0 + q.x * 30.0));
        vec3 o = c * (0.14 + 0.85 * arm * f + rim * 1.5) + mix(c, vec3(1.0), 0.6) * mid * 1.5 + st * 1.6; gl_FragColor = vec4(o * mix(0.25, 1.15, k), mix(0.72, 0.93, max(rim, arm * f))); }` })); at(disc, 0, cy, 0); disc.renderOrder = 3; g.add(disc);
  const halo = at(glow(color, RR * 3.4, 0.3), 0, cy, 0), beam = new THREE.Mesh(beamGeo, beamMat(color, 0.28)); beam.scale.set(1.5, 17, 1.5); at(beam, 0, cy + RR * 0.6, 0); g.add(halo, beam);
  const motes = []; for (let i = 0; i < 10; i++) { const m = glow(color, 0.14, 0.9); g.add(m); motes.push({ m, a: R() * TAU, o: R(), r: RR * (0.3 + R() * 0.7) }); }
  // locked: two crossed chains and a padlock of iron
  const lock = new THREE.Group(); lock.visible = false; g.add(lock); const iron = new THREE.MeshStandardMaterial({ color: 0x3a3a48, metalness: 0.95, roughness: 0.42 }), brass = new THREE.MeshStandardMaterial({ color: 0xd8a040, metalness: 1, roughness: 0.32 }), lk = new THREE.TorusGeometry(0.13, 0.036, 8, 14).scale(1, 1.45, 1), nl = Math.round(RR * 2 / 0.27), chain = new THREE.InstancedMesh(lk, iron, nl * 2), o = new THREE.Object3D(); let ci = 0;
  for (const d of [0.62, -0.62]) for (let i = 0; i < nl; i++) { const f = (i + 0.5) / nl * 2 - 1; o.position.set(Math.cos(d) * f * RR, cy + Math.sin(d) * f * RR - (1 - f * f) * 0.18, 0.16); o.rotation.set(0, 0, d - Math.PI / 2); o.rotateY(i % 2 ? Math.PI / 2 : 0); o.updateMatrix(); chain.setMatrixAt(ci++, o.matrix); } chain.castShadow = true; lock.add(chain);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 24).rotateX(Math.PI / 2), brass), sh = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.065, 10, 20, Math.PI), iron); at(body, 0, cy - 0.28, 0.3); at(sh, 0, cy + 0.08, 0.3); const kh = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), new THREE.MeshBasicMaterial({ color: 0x140c04 })); at(kh, 0, cy - 0.28, 0.43); lock.add(body, sh, kh);
  const spr = sign(label, sub); spr.position.y = S.y + 1.0; g.add(spr);
  const grey = new THREE.Color(0x4a4a62); let locked = false; g.userData.light = { color, i: 26, d: 14, y: cy, z: 1.2, steady: 1, on: () => !locked };
  g.userData.setLocked = (v) => { if (v === locked) return; locked = v; lock.visible = v; u.k.value = v ? 0 : 1; const c = v ? grey : col; u.c.value.copy(c); halo.material.color.copy(c); halo.material.opacity = v ? 0.1 : 0.3; beam.visible = !v; };
  g.userData.spin = (t) => { if (!locked) halo.material.opacity = 0.26 + Math.sin(t * 2.2) * 0.06; for (const m of motes) { const f = (t * 0.35 + m.o) % 1, a = m.a + t * 0.8; m.m.position.set(Math.cos(a) * m.r, cy - RR + f * RR * 2, Math.sin(a) * 0.5); m.m.material.opacity = (locked ? 0.12 : 0.9) * Math.sin(f * Math.PI); } };
  g.userData.label = spr; return g;
}
export function sign(label, sub) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 240; const x = c.getContext('2d'); x.textAlign = 'center';
  const w = Math.min(740, Math.max(300, x.measureText('').width + label.length * 40 + 90)), h = sub ? 190 : 116, x0 = 384 - w / 2, y0 = 14;
  x.fillStyle = 'rgba(14,16,34,.72)'; x.strokeStyle = 'rgba(255,214,130,.85)'; x.lineWidth = 5; x.beginPath(); x.roundRect(x0, y0, w, h, 30); x.fill(); x.stroke();
  let fs = 70; x.font = `800 ${fs}px "Baloo 2","Trebuchet MS",system-ui,sans-serif`; while (x.measureText(label).width > w - 50 && fs > 30) { fs -= 4; x.font = `800 ${fs}px "Baloo 2","Trebuchet MS",system-ui,sans-serif`; }
  x.fillStyle = '#fff'; x.fillText(label, 384, 96); if (sub) { x.font = '700 46px "Trebuchet MS",system-ui,sans-serif'; x.fillStyle = '#ffdf80'; x.fillText(sub, 384, 164); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(5.8, 1.81, 1); s.renderOrder = 960; return s;
}

export function makeElder() {
  const e0 = rigged('elder'), cr = still('eldercrystal', { alpha: 0.62, rough: 0.12, metal: 0, glow: 0.4, rim: 1.4, tint: 0xc8f4ff }); if (!e0 || !cr) return null;
  const g = new THREE.Group(), crystal = new THREE.Group(), free = new THREE.Group(); g.add(crystal, free); free.visible = false; cr.renderOrder = 2; cr.castShadow = true;
  const ice = rigged('elder', { tint: 0x6a9ac8, metal: 0, rough: 0.5 }); ice.root.scale.setScalar(0.9); ice.root.position.y = 0.2; crystal.add(ice.root, cr, at(glow(0x9feaff, 4.2, 0.22), 0, 1.6, 0));
  e0.root.scale.setScalar(1.15); free.add(e0.root, at(glow(0xffd070, 4.6, 0.24), 0, 1.5, 0)); const b = e0.bones;
  g.userData.crystal = crystal; g.userData.free = free; g.userData.light = { color: 0x8fe8ff, i: 14, d: 9, y: 1.6, z: 1, steady: 1, on: () => crystal.visible };
  g.userData.anim = (t) => { if (!free.visible) return; if (b.head) { b.head.rotation.y = Math.sin(t * 0.9) * 0.22; b.head.rotation.x = Math.sin(t * 1.4) * 0.07; } if (b.body) b.body.scale.y = 1 + Math.sin(t * 1.8) * 0.012; if (b.wl) { b.wl.rotation.z = Math.sin(t * 2.1) * 0.12 + 0.1; b.wr.rotation.z = -b.wl.rotation.z; } };
  return g;
}

export function makeVent(r, h) {
  const s = still('vent'); if (!s) return null; const k = r * 2.2 / sizeOf('vent').x; s.scale.set(k, Math.min(k, 1.4), k); const g = G(s), top = sizeOf('vent').y * Math.min(k, 1.4);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime: U.uTime, H: { value: h } }, vertexShader: 'varying vec2 v; varying float e; void main(){ v = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); e = abs(dot(normalize(normalMatrix * normal), normalize(-m.xyz))); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 v; varying float e; uniform float uTime, H; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float w = 12.0; return mix(mix(h(vec2(mod(i.x, w), i.y)), h(vec2(mod(i.x + 1.0, w), i.y)), f.x), mix(h(vec2(mod(i.x, w), i.y + 1.0)), h(vec2(mod(i.x + 1.0, w), i.y + 1.0)), f.x), f.y); }
      void main(){ float y = v.y * H; float s = n(vec2(v.x * 12.0 + y * 0.35, y * 0.45 - uTime * 2.6)); float l = smoothstep(0.56, 0.9, s); float a = (l * 0.5 + 0.06) * smoothstep(0.0, 0.05, v.y) * smoothstep(1.0, 0.55, v.y) * pow(e, 1.2); gl_FragColor = vec4(vec3(0.78, 0.95, 1.0) * 1.3, a); }` });
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 0.86, h, 28, 1, true), m), c2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.5, h, 22, 1, true), m); at(c1, 0, h / 2 + top, 0); at(c2, 0, h / 2 + top, 0); g.add(c1, c2, at(glow(0xbff4ff, r * 2.4, 0.22), 0, top + 0.4, 0));
  g.userData.spin = (t) => { c1.rotation.y = t * 0.9; c2.rotation.y = -t * 1.3; }; return g;
}
export function makeGust(r, h, dx, dz) {
  if (!has('crate')) return null; const g = new THREE.Group(), n = 26, geo = new THREE.InstancedBufferGeometry(), sd = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) sd[i] = R();
  geo.setAttribute('position', new THREE.PlaneGeometry(1, 1, 16, 1).attributes.position); geo.setIndex(new THREE.PlaneGeometry(1, 1, 16, 1).index); geo.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 4)); geo.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { uTime: U.uTime, R: { value: r }, H: { value: h }, d: { value: new THREE.Vector2(dx, dz) } },
    vertexShader: 'attribute vec4 sd; uniform float uTime, R, H; uniform vec2 d; varying vec2 v; varying float a; void main(){ v = position.xy + 0.5; float f = fract(uTime * (0.22 + sd.w * 0.3) + sd.z); float L = 3.0 + sd.w * 4.0; float s = (f - 0.5) * R * 2.0 + position.x * L; vec2 side = vec2(-d.y, d.x); float w = (sd.x - 0.5) * R * 1.8; float y = sd.y * H + sin(s * 0.55 + sd.z * 20.0) * 0.45; vec3 p = vec3(d.x * s + side.x * w, y + position.y * 0.16 * sin(v.x * 3.14), d.y * s + side.y * w); a = sin(f * 3.14159); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying vec2 v; varying float a; void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, sin(v.x * 3.14159) * a * (1.0 - abs(v.y * 2.0 - 1.0)) * 0.55); }' });
  const me = new THREE.Mesh(geo, m); me.frustumCulled = false; g.add(me); g.userData.spin = () => {}; return g;
}

// ---------------------------------------------------------------- springs
export function makeSpring() {
  const b = part('spring', 'base'), c = part('spring', 'coil'), t = part('spring', 'top'); if (!b || !c || !t) return null; const M = model('spring'), y0 = M.extras.coilY || 0.25, y1 = M.extras.topY || 0.85, g = G(b), coil = at(new THREE.Group(), 0, y0, 0), top = at(new THREE.Group(), 0, y1, 0); c.position.y = -y0; t.position.y = -y1; coil.add(c); top.add(t); g.add(coil, top); const gl = at(glow(0xff7aa8, 1.8, 0.2), 0, y1 + 0.1, 0); g.add(gl);
  g.userData.top = top; g.userData.setSquash = (sq, tm = 0) => { const k = sq * 0.62 * Math.cos(sq * 5); coil.scale.y = 1 - k; top.position.y = y0 + (y1 - y0) * (1 - k); gl.material.opacity = 0.16 + sq * 0.5 + Math.sin(tm * 4) * 0.04; }; return g;
}
export function makeMushroomPad(color) {
  const s = still('mushroompad'); if (!s) return null; const g = new THREE.Group(), top = G(s); g.add(top); const gl = at(glow(color || 0xff7ad8, 2.6, 0.16), 0, 1, 0); g.add(gl);
  g.userData.setSquash = (sq, t = 0) => { const k = sq * Math.cos(sq * 6); top.scale.set(1 + k * 0.22, 1 - k * 0.42, 1 + k * 0.22); gl.material.opacity = 0.14 + sq * 0.4 + Math.sin(t * 3) * 0.03; }; return g;
}
export function makeAwning() {
  const s = still('awningpad'); if (!s) return null; const g = new THREE.Group(), top = G(s); g.add(top); g.userData.setSquash = (sq) => { const k = sq * Math.cos(sq * 6); top.scale.set(1 + k * 0.06, 1 - k * 0.35, 1 + k * 0.06); }; return g;
}

// ---------------------------------------------------------------- walls and gates: real pieces repeated to fill the span
function span(id, w, h, d, o = {}) {
  if (!has(id)) return null; const S = sizeOf(id), along = w >= d, L = along ? w : d, T = along ? d : w, g = new THREE.Group(), root = new THREE.Group(); g.add(root); if (!along) root.rotation.y = Math.PI / 2;
  const unit = S.x * (h / S.y) * (o.wide || 1), n = Math.max(1, Math.round(L / unit)), sx = (L + (o.over || 0.1)) / n / S.x, sy = h / S.y * (o.tall || 1), sz = Math.max(Math.min(sx, sy) * (o.thick || 1), Math.min(T / S.z, sy * 1.5));
  for (let i = 0; i < n; i++) { const m = still(id, o.mat || {}); m.scale.set(sx * (o.flip && i % 2 ? -1 : 1), sy * (o.vary ? 0.92 + 0.16 * hash(i + L) : 1), sz); if (o.flip && i % 2) m.rotation.y = 0; m.position.x = -L / 2 + (i + 0.5) * L / n; root.add(m); }
  g.userData.root = root; return g;
}
const WOODW = { plank: 'plankwall', thicket: 'thicket', dam: 'logdam', door: 'wooddoor' }, METALW = { grate: 'grate', door: 'metaldoor' };
export function makeWoodWall(w, h, d, skin = 'plank') { const g = span(WOODW[skin] || 'plankwall', w, h, d, skin === 'thicket' ? { wide: 0.86, over: 0.6, vary: 1, tall: 1.06, mat: { wind: 0.03, windH: 3 } } : skin === 'door' ? { wide: 1.25 } : {}); return g ? burnable(g) : null; }
export function makeMetalWall(w, h, d, skin = 'grate') { const g = span(METALW[skin] || 'grate', w, h, d, { wide: 1.15 }); return g ? heatable(g) : null; }
export function makeRubble(w, h, d) { return span('rubble', w, h, d, { over: 0.6, tall: 1.05 }); }
export function makeBarrier(w, h, d, by, skin) { return by === 'flame' ? makeWoodWall(w, h, d, skin || 'plank') : by === 'charge' ? makeMetalWall(w, h, d, skin || 'grate') : skin === 'rubble' ? makeRubble(w, h, d) : span('crackedwall', w, h, d, { mat: { glow: 3 } }); }

export function makeGate(w, h, d) {
  if (!has('gatepillar') || !has('portcullis')) return null; const along = w >= d, L = along ? w : d, g = new THREE.Group(), root = new THREE.Group(); g.add(root); if (!along) root.rotation.y = Math.PI / 2; const P = sizeOf('gatepillar'), k = (h + 1.4) / P.y;
  for (const s of [-1, 1]) { const p = still('gatepillar'); p.scale.setScalar(k); p.position.x = s * (L / 2 - 0.4); p.rotation.y = s > 0 ? 0 : Math.PI; root.add(p); }
  const inner = L - P.x * k * 0.75, C = sizeOf('portcullis'), n = Math.max(1, Math.round(inner / (C.x * h / C.y))), port = new THREE.Group(); root.add(port);
  for (let i = 0; i < n; i++) { const m = still('portcullis'); m.scale.set(inner / n / C.x, (h + 0.2) / C.y, h / C.y); m.position.x = -inner / 2 + (i + 0.5) * inner / n; port.add(m); }
  // a carved beam over the opening hides the raised bars
const beam = hdStruct(L - 0.2, 0.7, 0.95, 'stone', 3, 0x8f97ad) || new THREE.Mesh(new THREE.BoxGeometry(L - 0.2, 0.7, 0.95), new THREE.MeshStandardMaterial({ color: 0x7a7490, roughness: 0.9 })); beam.position.y = h + 0.62; beam.castShadow = beam.receiveShadow = true; root.add(beam);
  g.userData.stoneMesh = beam; g.userData.setOpen = (q) => { const e = q * q * (3 - 2 * q); port.position.y = e * (h + 0.25); port.scale.y = Math.max(0.02, 1 - e * 0.98); port.position.y = e * (h + 0.2); port.visible = q < 1; }; return g;
}

// ---------------------------------------------------------------- triggers
export function makeRopeTie(dx = 0, dz = -1, len = 4) {
  const s = still('ropepost'); if (!s) return null; const H = sizeOf('ropepost').y, g = burnable(G(s)), mat = new THREE.MeshStandardMaterial({ color: 0xcdb480, roughness: 0.95 });
  const a = new THREE.Vector3(0, H * 0.7, 0), b = new THREE.Vector3(dx * len, H * 0.7 + len * 0.6, dz * len), mid = a.clone().lerp(b, 0.5); mid.y -= 0.25; const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 14, 0.045, 7), mat); line.castShadow = true; g.add(line); const hint = at(glow(0xff9a4a, 1.3, 0.25), 0, H * 0.65, 0); g.add(hint);
  g.userData.burnParts = [line]; g.userData.tick = (t, burnt) => { hint.visible = !burnt; hint.material.opacity = 0.16 + Math.sin(t * 2.5) * 0.12; }; g.userData.setBurnt = () => { line.visible = false; hint.visible = false; g.userData.burn(0.7); }; return g;
}
export function makeLever(skin = 'lever') {
  const id = skin === 'vane' ? 'vane' : skin === 'mirror' ? 'mirror' : 'lever', b = part(id, 'base'), a = part(id, 'arm'); if (!b || !a) return null; const M = model(id), y = M.extras.pivot || 0.45, g = heatable(G(b)), arm = at(new THREE.Group(), 0, y, 0); a.position.y = -y; arm.add(a); g.add(arm); const S = sizeOf(id), hint = at(glow(0x7ff0ff, 1.5, 0.25), 0, S.y * 0.8, 0); g.add(hint); if (id === 'lever') arm.rotation.z = 0.6;
  g.userData.setOn = (k) => { const e = 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI * 3) * 0.08 * (1 - k); if (id === 'lever') arm.rotation.z = 0.6 - 1.2 * e; else arm.rotation.y = e * Math.PI / 2; hint.visible = k < 1; }; g.userData.tick = (t) => { hint.material.opacity = 0.16 + Math.sin(t * 2.5) * 0.12; if (id === 'vane') arm.rotation.z = Math.sin(t * 2.2) * 0.02; }; return g;
}
export function makeBell() {
  const f = still('bellframe'), b = still('bell'); if (!f || !b) return null; const H = sizeOf('bellframe').y, B = sizeOf('bell'), g = heatable(G(f)), sw = at(new THREE.Group(), 0, H * 0.86, 0); b.position.y = -B.y; sw.add(b); g.add(sw); const hint = at(glow(0x7ff0ff, 1.6, 0.25), 0, H * 0.6, 0); g.add(hint); let rung = -9, dead = false;
  g.userData.ring = (t) => { rung = t; }; g.userData.setDone = () => { dead = true; hint.visible = false; }; g.userData.tick = (t) => { const k = Math.max(0, 1 - (t - rung) / 2.6); sw.rotation.z = Math.sin((t - rung) * 7.5) * 0.55 * k * k; if (!dead) hint.material.opacity = 0.16 + Math.sin(t * 2.5) * 0.12; }; return g;
}
export function makeCage(r = 1.1, h = 1.9) {
  const s = still('cage'); if (!s) return null; const S = sizeOf('cage'), g = heatable(new THREE.Group()), c = G(s); c.scale.set(r * 2.3 / S.x, (h + 0.6) / S.y, r * 2.3 / S.z); g.add(c); let open = -1, u = null;
  g.userData.open = (t) => { open = t; }; g.userData.tick = (t) => { if (open < 0) return; const k = Math.min(1, (t - open) / 0.55); if (!u) { u = own(g); g.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.castShadow = false; } }); } c.position.y = Math.sin(k * Math.PI * 0.5) * 2.4; c.rotation.set(k * 0.9, k * 2, k * 0.5); g.traverse((o) => { if (o.isMesh) o.material.opacity = 1 - k * k; }); if (k >= 1) c.visible = false; }; return g;
}
export function makeWeight(h = 5) {
  const p = still('gallows'), a = still('anvilweight'); if (!p || !a) return null; const P = sizeOf('gallows'), bb = box('gallows'), k = (h + 1.2) / P.y; p.scale.setScalar(k); p.position.x = -1.6 - bb.min.x * k - 0.25; const g = G(p), A = sizeOf('anvilweight'), w = at(new THREE.Group(), 0.5, h - 0.2, 0); a.position.y = -A.y * 0.7; w.add(a); g.add(w);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 7), new THREE.MeshStandardMaterial({ color: 0xcdb480, roughness: 0.95 })); at(line, 0.5, h + 0.45, 0); g.add(line); g.userData.drop = (q) => { w.position.y = (h - 0.2) * (1 - q * q) + A.y * 0.7 * q * q; line.visible = q <= 0; }; return g;
}
export function makeCatapult() {
  const b = still('catapultbase'); if (!b) return null; const S = sizeOf('catapultbase'), g = new THREE.Group(); if (S.z > S.x) b.rotation.y = Math.PI / 2; g.add(b); const wood = pbr(model('plankwall') ? model('plankwall').parts[0].mat : null, {}), iron = new THREE.MeshStandardMaterial({ color: 0x545e70, metalness: 0.9, roughness: 0.45 }), beamM = new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: 0.85 }); void wood;
  const arm = at(new THREE.Group(), 0.6, Math.max(1.7, S.y * 0.95), 0); g.add(arm); const bar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 0.34), beamM); bar.position.x = -1.6; const cw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.95), iron); at(cw, 0.8, -0.15, 0); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.38, 0.42, 18, 1, false), iron); at(cup, -3.65, 0.12, 0); for (const m of [bar, cw, cup]) { m.castShadow = m.receiveShadow = true; arm.add(m); } for (const x of [-3, -1.8, -0.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.42), iron); r.position.x = x; arm.add(r); }
  const load = makeKeg(); load.position.set(-3.65, 0.3, 0); load.scale.setScalar(0.85); arm.add(load); g.userData.swing = (k) => { arm.rotation.z = 0.55 - k * 1.5; }; g.userData.load = load; g.userData.swing(0); return g;
}

// ---------------------------------------------------------------- village life
function bubble(ch, color) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,252,240,.96)'; x.strokeStyle = color; x.lineWidth = 9; x.beginPath(); x.arc(64, 56, 46, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(50, 98); x.lineTo(64, 122); x.lineTo(78, 98); x.fill(); x.fillStyle = color; x.font = '900 74px "Trebuchet MS",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = true; return t; }
let bub = null;
export function makeGiver(color) {
  const c = rigged('giver', color === 0x8fd8ff ? { tint: 0xb8d8ff } : {}); if (!c) return null; const H = 1.35, g = G(c.root), b = c.bones; bub = bub || { a: bubble('!', '#e08a10'), d: bubble('✓', '#20a050'), g: bubble('…', '#2080c0') };
  const sm = new THREE.SpriteMaterial({ map: bub.a, transparent: true, depthWrite: false, toneMapped: false }), sp = new THREE.Sprite(sm); sp.scale.setScalar(0.8); sp.position.y = H + 0.75; g.add(sp);
  g.userData.tick = (t, state) => { const w = state === 1 ? 7 : 3, j = Math.abs(Math.sin(t * w * 0.5)); b.body.position.y = j * (state === 2 ? 0.03 : 0.09); b.body.scale.y = 1 + (j - 0.5) * 0.05; if (b.armL) { b.armL.rotation.z = 0.25 + Math.sin(t * w) * 0.35; b.armR.rotation.z = -0.25 - Math.sin(t * w + 1) * 0.35; } if (b.head) { b.head.rotation.z = Math.sin(t * 1.7) * 0.09; b.head.rotation.y = Math.sin(t * 0.8) * 0.2; } sp.position.y = H + 0.75 + Math.sin(t * 3) * 0.06; sm.map = state === 2 ? bub.d : state === 1 ? bub.g : bub.a; sp.visible = state !== 2 || Math.sin(t * 0.7) > 0; };
  return g;
}
export function makeWooly() {
  const c = rigged('wooly'); if (!c) return null; const g = G(c.root), b = c.bones, legs = [b.legFL, b.legFR, b.legBL, b.legBR].filter(Boolean); g.userData.body = b.body;
  // game.js swings legs[i].rotation / position directly
  g.userData.legs = legs; return g;
}
export function makeRival() {
  const c = rigged('rival'); if (!c) return null; const g = G(c.root), b = c.bones; c.root.position.y = -sizeOf('rival').y / 2;
  g.userData.tick = (t, mv) => { const f = Math.sin(t * (mv ? 16 : 6)) * (mv ? 0.65 : 0.25); if (b.wl) { b.wl.rotation.z = f; b.wr.rotation.z = -f; if (b.wl2) { const q = Math.sin(t * (mv ? 16 : 6) - 0.9) * (mv ? 0.5 : 0.2); b.wl2.rotation.z = q; b.wr2.rotation.z = -q; } } if (b.head) b.head.rotation.x = -f * 0.08; }; return g;
}
export function makePen(r = 5, gap = 0) {
  if (!has('fence')) return null; const g = new THREE.Group(), S = sizeOf('fence'), n = Math.max(6, Math.round(r * TAU / S.x)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.42) continue; const f = still('fence'); f.scale.x = r * TAU / n / S.x * 1.04; f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.rotation.y = -a + Math.PI / 2; g.add(f); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.6, r - 0.25, 64).rotateX(-Math.PI / 2), add(0x7fff9a, { opacity: 0.3 })); ring.position.y = 0.08; g.add(ring); g.userData.tick = (t) => { ring.material.opacity = 0.2 + Math.sin(t * 2) * 0.09; }; return g;
}
export function makePart(kind = 'gear') {
  const id = 'part_' + kind, s = still(id); if (!s) return null; const g = new THREE.Group(), sp = at(new THREE.Group(), 0, 0.9, 0); s.position.y = -sizeOf(id).y / 2; sp.add(s); g.add(sp); const halo = at(glow(kind === 'toy' ? 0xff8ab0 : 0xffc860, 1.9, 0.3), 0, 0.9, 0), beam = new THREE.Mesh(beamGeo, beamMat(0xffe9a8, 0.4)); beam.scale.set(0.2, 3.4, 0.2); beam.position.y = 0.9; g.add(halo, beam);
  g.userData.tick = (t) => { sp.rotation.y = t * 1.8; sp.position.y = 0.9 + Math.sin(t * 2.5) * 0.12; halo.material.opacity = 0.26 + Math.sin(t * 4) * 0.08; }; return g;
}
export function makeStall(color) {
  const s = still('stall', color && color !== 0xe0507a ? { tint: new THREE.Color(0xffffff).lerp(new THREE.Color(color), 0.35).getHex() } : {}); if (!s) return null; const g = G(s), tick = at(glow(0x7fff9a, 1.6, 0), 0, 1.5, 0.6), want = at(glow(0xffd23e, 1.4, 0.3), 0, 1.5, 0.6), goods = makePart('goods'); g.add(tick, want); if (goods) { goods.scale.setScalar(0.75); goods.position.set(0, 0.75, 0.3); goods.visible = false; g.add(goods); }
  g.userData.tick = (t, done) => { tick.material.opacity = done ? 0.35 + Math.sin(t * 3) * 0.08 : 0; want.visible = !done; want.material.opacity = 0.18 + Math.sin(t * 3) * 0.1; if (goods) { goods.visible = done; if (done) goods.userData.tick(t); } }; return g;
}
export function makeBroodPot() {
  const s = still('broodpot', { glow: 3 }); if (!s) return null; const g = heatable(G(s)), gl = at(glow(0xff4a8f, 2.6, 0.3), 0, 1.2, 0); g.add(gl); g.userData.light = { color: 0xff4a8f, i: 16, d: 9, y: 1.2 }; g.userData.tick = (t, k) => { gl.material.opacity = 0.18 + k * 0.4 + Math.sin(t * 5) * 0.06; s.scale.set(1 + k * 0.09, 1 - k * 0.07 + Math.sin(t * 6) * 0.01, 1 + k * 0.09); }; return g;
}
export function makeNest(tier = 0) {
  const s = still('nest'); if (!s) return null; const RR = 4.2 + tier * 0.45, k = RR * 2.15 / sizeOf('nest').x; s.scale.set(k, k * (0.85 + tier * 0.08), k); const g = G(s), flags = [];
  if (tier >= 1 && has('flowers')) for (let i = 0; i < 6 * tier; i++) { const a = i / (6 * tier) * TAU, f = still('flowers', { wind: 0.05, windH: 0.6 }); f.position.set(Math.cos(a) * (RR + 0.7), 0, Math.sin(a) * (RR + 0.7)); f.rotation.y = a * 3; g.add(f); }
  if (tier >= 2) for (let i = 0; i < 4 + (tier - 2) * 2; i++) { const a = i / (4 + (tier - 2) * 2) * TAU + 0.4, x = Math.cos(a) * (RR + 0.9), z = Math.sin(a) * (RR + 0.9), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 })); at(pole, x, 1.7, z); pole.castShadow = true; const f = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6, 8, 1), new THREE.MeshStandardMaterial({ color: [0xff5a9f, 0x4ac0ff, 0xffc020, 0x50e070][i % 4], side: THREE.DoubleSide, roughness: 0.8 })); at(f, x + 0.5, 3.05, z); g.add(pole, f); flags.push(f); }
  const halo = at(glow(0xffe0a0, RR * 2.6, 0.1 + tier * 0.03), 0, 1.4, 0); g.add(halo); g.userData.radius = RR; g.userData.light = tier >= 2 ? { color: 0xffd080, i: 30, d: 16, y: 3 } : null;
  g.userData.tick = (t) => { flags.forEach((f, i) => { const p = f.geometry.attributes.position; for (let q = 0; q < p.count; q++) p.setZ(q, Math.sin(t * 5 + p.getX(q) * 5 + i) * 0.12 * (p.getX(q) + 0.5)); p.needsUpdate = true; f.geometry.computeVertexNormals(); }); }; return g;
}
export function makeWheel(r = 5, w = 5) {
  if (!has('waterwheel')) return null; const g = new THREE.Group(), rot = new THREE.Group(); g.add(rot); const S = sizeOf('waterwheel'), n = Math.max(1, Math.round(w / (S.z * r * 2 / S.x) * 0.7)); for (let i = 0; i < n; i++) { const m = still('waterwheel'), k = r * 2.06 / S.x, h = new THREE.Group(); h.scale.set(k, k, n > 1 ? w / n / S.z : Math.max(k, w * 0.8 / S.z)); m.position.y = -S.y / 2; h.add(m); h.position.z = n > 1 ? -w / 2 + (i + 0.5) * w / n : 0; h.rotation.z = i * 0.2; rot.add(h); } g.userData.turn = (a) => { rot.rotation.z = a; }; return g;
}
export function makeSpikes(w, d) {
  if (!has('spikes')) return null; const S = sizeOf('spikes'), nx = Math.max(1, Math.round(w / S.x)), nz = Math.max(1, Math.round(d / S.z)), g = new THREE.Group(); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const s = still('spikes', { glow: 3 }); s.scale.set((w + 0.4) / nx / S.x, 1, (d + 0.4) / nz / S.z); s.position.set((i + 0.5) / nx * (w + 0.4) - (w + 0.4) / 2, 0, (j + 0.5) / nz * (d + 0.4) - (d + 0.4) / 2); g.add(s); } return g;
}

// ---------------------------------------------------------------- sky course
export function makeFlightRing(r) {
  const s = still('flightring', { glow: 1.6 }); if (!s) return null; const S = sizeOf('flightring'), k = r * 2.25 / S.x, h = new THREE.Group(); s.position.y = -S.y / 2; h.add(s); h.scale.setScalar(k); const g = G(h), u = own(h);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime: U.uTime, c: { value: new THREE.Color(0x5fe8ff) }, k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float uTime, k; void main(){ float r = length(v), a = atan(v.y, v.x); float w = 0.5 + 0.5 * sin(a * 6.0 + r * 9.0 - uTime * 3.0); gl_FragColor = vec4(c * 1.6, (smoothstep(0.55, 1.0, r) * 0.55 + w * 0.1 * r) * k); }' }), disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.96, 48), m), halo = glow(0x5fe8ff, r * 3, 0.16); g.add(disc, halo); let st = 0;
  g.userData.tick = (t) => { h.rotation.z = Math.sin(t * 0.8) * 0.05; if (st === 1) m.uniforms.k.value *= 0.96; }; g.userData.hit = () => { st = 1; m.uniforms.c.value.setHex(0xffc030); m.uniforms.k.value = 2; halo.material.color.setHex(0xffc030); for (const q of u) q.uGlow.value = 4; }; g.userData.miss = () => { st = 2; disc.visible = halo.visible = false; for (const q of u) q.uGlow.value = 0; }; return g;
}
export function makeCourseRing(r = 1.5) {
  const g = makeFlightRing(r); if (!g) return null; const halo = g.children[2], disc = g.children[1]; g.userData.tick = (t, state) => { const c = state === 2 ? 0xffc030 : state === 1 ? 0x7fffd0 : 0x3f7fb0; disc.material.uniforms.c.value.setHex(c); halo.material.color.setHex(c); disc.material.uniforms.k.value = state === 1 ? 1.1 + Math.sin(t * 6) * 0.3 : 0.35; halo.material.opacity = state === 1 ? 0.3 : 0.06; g.children[0].scale.setScalar(r * 2.25 / sizeOf('flightring').x * (state === 1 ? 1 + Math.sin(t * 6) * 0.05 : 1)); }; return g;
}
export function makeFlightTarget(heavy) {
  const id = heavy ? 'heavylantern' : 'skylantern', s = still(id, { glow: heavy ? 3 : 1.5 }); if (!s) return null; const S = sizeOf(id); s.position.y = -S.y * (heavy ? 0.5 : 0.62); const g = G(s, glow(heavy ? 0xff7a2a : 0xff9a40, heavy ? 3.6 : 4.0, heavy ? 0.2 : 0.34)); g.userData.light = { color: 0xff9040, i: 20, d: 12, y: 0 }; g.userData.spin = (t) => { s.rotation.y = t * 0.7; s.rotation.z = Math.sin(t * 1.3) * 0.06; }; return g;
}
export function makeFlightRock(r) { const s = still('skyisland'); if (!s) return null; const S = sizeOf('skyisland'), k = r * 2.3 / Math.max(S.x, S.z); s.scale.setScalar(k); s.position.y = -S.y * k * 0.55; const g = G(s); g.rotation.y = R() * TAU; return g; }

// ---------------------------------------------------------------- little lights and creatures
// a clear insect wing: veined, iridescent at the rim, drawn on a leaf-shaped card
let _iw = null;
function insectWing(w, h, c = 0xdff4ff) {
  _iw = _iw || new THREE.PlaneGeometry(1, 1, 6, 2).translate(0.5, 0, 0);
  const m = new THREE.Mesh(_iw, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec2 v; varying vec3 n; void main(){ v = uv; vec3 p = position; p.z += sin(uv.x * 2.6) * 0.06; vec4 m = modelViewMatrix * vec4(p, 1.0); n = m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec2 v; varying vec3 n; uniform vec3 c; void main(){ float x = v.x, y = (v.y - 0.5) * 2.0; float w = pow(x, 0.45) * pow(max(1.0 - x, 0.0), 0.32) * 1.22; float d = w - abs(y); if (d < 0.0) discard; float vein = smoothstep(0.05, 0.0, abs(fract((y / max(w, 0.05)) * 2.5 + 0.5) - 0.5)) * 0.5 + smoothstep(0.03, 0.0, abs(fract(x * 5.0 + y * 0.6) - 0.5)) * 0.25; float rim = smoothstep(0.14, 0.0, d); vec3 ir = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + x * 1.2 + y * 0.4)); gl_FragColor = vec4(mix(c, ir * 1.3, 0.3) * (1.0 + rim), 0.26 + vein * 0.35 + rim * 0.5); }' }));
  m.scale.set(w, h, w); return m;
}
export function makeWick() {
  const b = still('wick', { glow: 1.6, rim: 0.6 }); if (!b) return null; const S = sizeOf('wick'), g = new THREE.Group(), k = 0.5 / S.y, body = G(b); b.position.y = -S.y * 0.42; body.scale.setScalar(k); g.add(body);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); core.position.set(0, -0.08, 0.02); core.scale.set(1.05, 1, 0.95); const halo = glow(0xffd860, 0.9, 1); halo.position.z = -0.05; g.add(core, halo);
  const wl = at(new THREE.Group(), 0.03, 0.04, -0.07), wr = at(new THREE.Group(), -0.03, 0.04, -0.07); for (const [q, s] of [[wl, 1], [wr, -1]]) { const up = insectWing(0.34, 0.17), lo = insectWing(0.24, 0.13); up.rotation.z = 0.32; lo.rotation.z = -0.42; const f = new THREE.Group(); f.scale.x = s; f.add(up, lo); q.add(f); } g.add(wl, wr);
  g.userData = { core, halo, wl, wr }; g.userData.light = { color: 0xffd070, i: 5, d: 6, y: 0 }; g.userData.anim = (t) => { body.rotation.z = Math.sin(t * 2.3) * 0.09; body.position.y = Math.sin(t * 5) * 0.012; }; return g;
}
export function makeMoth() {
  const c = rigged('moth', { glow: 1.4, rim: 0.8 }); if (!c) return null; const g = G(c.root, glow(0x9fe8ff, 0.8, 0.2)), b = c.bones; c.root.position.y = -sizeOf('moth').y / 2; g.userData.wl = b.wl || new THREE.Group(); g.userData.wr = b.wr || new THREE.Group(); return g;
}
export function makeBolt() { if (!has('crate')) return null; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 0.7, 2.2) })); m.add(glow(0xff4ab0, 1.1, 0.7)); return m; }
export { G, at, sizeOf, box, beamGeo, beamMat, poolMat, hash };
