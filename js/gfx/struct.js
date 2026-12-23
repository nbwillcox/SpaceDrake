// Built things of any size (platforms, towers, decks, roofs, walls, bridges, rafts): bevelled geometry with PBR surfaces
// projected in object space, so a block of any proportions shows bricks, boards and tiles at their true size.
import * as THREE from 'three';
import { U, shareUniforms } from './env.js';
import { NOISE_GLSL, tierKey } from './light.js';
import { tex, has } from './assets.js';
import { still } from './rig.js';

const hash = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- geometry: a growing buffer of bevelled boxes
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  // centre, size, bevel, colour multiplier, rotation (Matrix4, optional)
  box(cx, cy, cz, w, h, d, b = 0.04, col = 1, M = null) {
    b = Math.min(b, w * 0.45, h * 0.45, d * 0.45); const hx = w / 2, hy = h / 2, hz = d / 2, base = this.p.length / 3, v = new THREE.Vector3(), nn = new THREE.Vector3();
    const H = [hx, hy, hz], put = (ax, s, u, t) => { const q = [0, 0, 0]; q[ax] = s * H[ax]; const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3; q[a1] = u * (H[a1] - b); q[a2] = t * (H[a2] - b); v.set(q[0], q[1], q[2]); const m = [0, 0, 0]; m[ax] = s; nn.set(m[0], m[1], m[2]); if (M) { v.applyMatrix4(M); nn.transformDirection(M); } this.p.push(v.x + cx, v.y + cy, v.z + cz); this.n.push(nn.x, nn.y, nn.z); this.c.push(col, col, col); };
    // 24 corners: axis, sign, u, t
    const id = (ax, s, u, t) => base + ax * 8 + (s > 0 ? 4 : 0) + (u > 0 ? 2 : 0) + (t > 0 ? 1 : 0);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const t of [-1, 1]) put(ax, s, u, t);
    const quad = (a, b2, c, d2) => this._q(a, b2, c, d2);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) quad(id(ax, s, -1, -1), id(ax, s, 1, -1), id(ax, s, 1, 1), id(ax, s, -1, 1));
    if (b > 0.001) {
      for (let ax = 0; ax < 3; ax++) { const a1 = (ax + 1) % 3; for (const s of [-1, 1]) for (const r of [-1, 1]) { // edge between +-ax and +-a1, running along a2
        // on face ax: u = a1 sign r, t = a2 ; on face a1: u = a2, t = ax sign s
        quad(id(ax, s, r, -1), id(ax, s, r, 1), id(a1, r, 1, s), id(a1, r, -1, s)); } }
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) this._t(id(0, x, y, z), id(1, y, z, x), id(2, z, x, y));
    }
    return this;
  }
  _nrm(a, b, c) { const P = this.p, ax = P[b * 3] - P[a * 3], ay = P[b * 3 + 1] - P[a * 3 + 1], az = P[b * 3 + 2] - P[a * 3 + 2], bx = P[c * 3] - P[a * 3], by = P[c * 3 + 1] - P[a * 3 + 1], bz = P[c * 3 + 2] - P[a * 3 + 2]; const N = this.n; return (ay * bz - az * by) * (N[a * 3] + N[b * 3] + N[c * 3]) + (az * bx - ax * bz) * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) + (ax * by - ay * bx) * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]); }
  _t(a, b, c) { if (this._nrm(a, b, c) >= 0) this.i.push(a, b, c); else this.i.push(a, c, b); }
  _q(a, b, c, d) { this._t(a, b, c); this._t(a, c, d); }
  // round post along y (or any axis through M)
  cyl(cx, cy, cz, r0, r1, h, seg = 10, col = 1, M = null) {
    const base = this.p.length / 3, v = new THREE.Vector3(), nn = new THREE.Vector3(), put = (x, y, z, a, b, c) => { v.set(x, y, z); nn.set(a, b, c); if (M) { v.applyMatrix4(M); nn.transformDirection(M); } this.p.push(v.x + cx, v.y + cy, v.z + cz); this.n.push(nn.x, nn.y, nn.z); this.c.push(col, col, col); };
    for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, x = Math.cos(a), z = Math.sin(a); put(x * r1, -h / 2, z * r1, x, 0, z); put(x * r0, h / 2, z * r0, x, 0, z); put(x * r0, h / 2, z * r0, 0, 1, 0); put(x * r1, -h / 2, z * r1, 0, -1, 0); }
    put(0, h / 2, 0, 0, 1, 0); put(0, -h / 2, 0, 0, -1, 0); const ct = base + seg * 4;
    for (let i = 0; i < seg; i++) { const a = base + i * 4, b = base + ((i + 1) % seg) * 4; this._q(a, a + 1, b + 1, b); this._t(a + 2, b + 2, ct); this._t(a + 3, b + 3, ct + 1); }
    return this;
  }
  get empty() { return !this.i.length; }
  // move everything added since `from` (a vertex index)
  shift(x, y, z, from = 0) { for (let k = from * 3; k < this.p.length; k += 3) { this.p[k] += x; this.p[k + 1] += y; this.p[k + 2] += z; } return this; }
  make() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}

// ---------------------------------------------------------------- surfaces
// texture, metres per repeat, tint, roughness, metalness
const SURF = {
  stone: ['blocks', 2.6], brick: ['brick', 2.2], wood: ['planks', 2.0], beam: ['planks', 1.6, 0x9a7a60], roof: ['rooftiles', 2.4], metal: ['plates', 2.4, 0xffffff, 0.55, 0.75], metaldark: ['plates', 2.0, 0x7a8294, 0.5, 0.8], dark: ['darkblocks', 2.8], hay: ['straw', 1.8], ingot: ['plates', 2.0, 0xffa040, 0.4, 0.9], slate: ['slates', 2.4], moss: ['mossblocks', 2.6], sand: ['sandstone', 2.8], crystal: ['crystalface', 5, 0xffffff, 0.24, 0.2], awning: ['cloth', 1.6], books: ['books', 3, 0xffffff, 0.62], rope: ['straw', 0.7, 0xd8c090], cloud: [null, 1], plain: [null, 1], window: [null, 1, 0xffc890, 0.35],
};
const mats = new Map();
export function surf(name, o = {}) {
  const S = SURF[name] || SURF.stone, key = name + JSON.stringify(o); let m = mats.get(key); if (m) return m;
  const c = S[0] && tex('s_' + S[0] + '_c'), n = S[0] && tex('s_' + S[0] + '_n');
  m = new THREE.MeshStandardMaterial({ color: o.color !== undefined ? o.color : S[2] === undefined ? 0xffffff : S[2], roughness: S[3] === undefined ? 0.88 : S[3], metalness: S[4] || 0, vertexColors: true });
  if (name === 'crystal') { m.emissive.set(0x0a1c50); m.emissiveIntensity = 0.3; } if (name === 'window') { m.emissive.set(0xff9c38); m.emissiveIntensity = 1.15; } if (name === 'ingot') { m.emissive.set(0xff5a10); m.emissiveIntensity = 0.7; }
  m.userData.keep = true; const u = { tC: { value: c || null }, tN: { value: n || null }, uS: { value: 1 / S[1] } };
  m.onBeforeCompile = (sh) => {
    shareUniforms(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position; vON = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOP; varying vec3 vON; uniform sampler2D tC, tN; uniform float uS; uniform vec3 uRim;
      ${NOISE_GLSL}`)
      .replace('#include <map_fragment>', `// blocks have flat sides: each pixel takes its picture from the one side it lies on
        vec3 on = abs(vON), sp = vOP * uS, gx = dFdx(sp), gy = dFdy(sp); int side = on.x > on.y ? (on.x > on.z ? 0 : 2) : (on.y > on.z ? 1 : 2);
        vec2 sUv = side == 0 ? sp.zy : side == 1 ? sp.xz : sp.xy, sGx = side == 0 ? gx.zy : side == 1 ? gx.xz : gx.xy, sGy = side == 0 ? gy.zy : side == 1 ? gy.xz : gy.xy;
        ${c ? 'diffuseColor.rgb *= textureGrad(tC, sUv, sGx, sGy).rgb;' : ''}
        ${name === 'crystal' ? '{ float k = diffuseColor.r; diffuseColor.rgb = mix(vec3(0.025, 0.05, 0.2), vec3(0.3, 0.62, 0.95), smoothstep(0.16, 0.62, k)); totalEmissiveRadiance += vec3(0.12, 0.3, 0.5) * smoothstep(0.42, 0.7, k); }' : ''}
        diffuseColor.rgb *= 0.84 + 0.32 * sdNoise((vOP.xz + vOP.y * 0.7) * 0.45);`)
      .replace('#include <normal_fragment_maps>', n ? `
        #if SD_TIER > 0
        { vec2 a = textureGrad(tN, sUv, sGx, sGy).xy * 2.0 - 1.0; vec3 d = side == 0 ? vec3(0.0, -a.y, a.x) : side == 1 ? vec3(a.x, 0.0, -a.y) : vec3(a.x, -a.y, 0.0); normal = normalize(normal + mat3(vNM0, vNM1, vNM2) * d * 0.95); }
        #endif
` : '')
      .replace('#include <opaque_fragment>', '{ float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.5); outgoingLight += uRim * fr * 0.22 * (0.3 + diffuseColor.rgb); }\n#include <opaque_fragment>');
    if (n) { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNM0, vNM1, vNM2;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vNM0 = normalMatrix[0]; vNM1 = normalMatrix[1]; vNM2 = normalMatrix[2];'); sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vOP;', 'varying vec3 vNM0, vNM1, vNM2; varying vec3 vOP;'); }
  };
  const ck = 'surf' + (c ? 1 : 0) + (n ? 1 : 0) + (name === 'crystal' ? 'c' : ''); m.customProgramCacheKey = () => tierKey() + ck; mats.set(key, m); return m;
}
// between levels: the pictures may leave the graphics card, so the surfaces are made afresh
export function dropSurf() { for (const m of mats.values()) m.dispose(); mats.clear(); }

// ---------------------------------------------------------------- shapes
// Adds a w x h x d block (centred on x,y,z) in the given skin to a map of Geo buffers: { surfaceName: Geo }
export function addStruct(B, x, y, z, w, h, d, skin = 'stone', seed = 1) {
  const S = (k) => B[k] || (B[k] = new Geo()), top = y + h / 2, bot = y - h / 2, r = (i) => hash(seed * 7.3 + i);
  if (skin === 'wood' || skin === 'hay') {
    const deck = S(skin === 'hay' ? 'hay' : 'wood'), beam = S('beam'), along = w >= d, L = along ? w : d, W = along ? d : w, n = Math.max(2, Math.round(L / 0.55)), th = Math.min(0.16, h * 0.6);
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * L - L / 2, bw = L / n - 0.035, over = (r(i) - 0.5) * 0.14, tone = 0.78 + r(i + 40) * 0.34, dy = (r(i + 80) - 0.5) * 0.03; const M = new THREE.Matrix4().makeRotationY((r(i + 9) - 0.5) * 0.02); if (along) deck.box(x + u, top - th / 2 + dy, z + over, bw, th, W + 0.14, 0.022, tone, M); else deck.box(x + over, top - th / 2 + dy, z + u, W + 0.14, th, bw, 0.022, tone, M); }
    const bh = Math.min(0.26, h * 0.7); for (const s of [-1, 1]) { beam.box(x, top - th - bh / 2, z + s * (d / 2 - 0.14), w + 0.1, bh, 0.22, 0.03, 0.8); beam.box(x + s * (w / 2 - 0.14), top - th - bh / 2, z, 0.22, bh, d + 0.1, 0.03, 0.75); }
    if (h > 1.2) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) beam.cyl(x + sx * (w / 2 - 0.24), y - th, z + sz * (d / 2 - 0.24), 0.17, 0.21, h, 10, 0.85); const M = new THREE.Matrix4(); if (h > 2 && w > 1.6) for (const s of [-1, 1]) { const a = Math.atan2(h * 0.7, w * 0.8); M.makeRotationZ(a * s); beam.box(x, y - 0.1, z + s * (d / 2 - 0.24), Math.hypot(w * 0.8, h * 0.7), 0.13, 0.1, 0.02, 0.7, M); } if (skin === 'hay' || h > 3.2) S(skin === 'hay' ? 'hay' : 'wood').box(x, y - 0.2, z, w - 0.5, h - 0.4, d - 0.5, 0.06, 0.62); }
    else if (h > 0.5) deck.box(x, y - th, z, w - 0.2, h - th, d - 0.2, 0.05, 0.6);
    return;
  }
  if (skin === 'books') {                                        // a giant bookcase: books set back between boards every 1.5 m, posts, plinth and cornice
    const bk = S('books'), wd = S('beam'), deck = S('wood'), th = 0.14, n = Math.max(2, Math.round(w / 0.6)); bk.box(x, y - 0.1, z, w - 0.44, h - 0.2, d - 0.44, 0.02, 1);
    for (let i = 0; i < n; i++) deck.box(x + (i + 0.5) / n * w - w / 2, top - th / 2, z, w / n - 0.02, th, d, 0.02, 0.86 + r(i + 40) * 0.26);
    wd.box(x, top - th - 0.16, z, w + 0.2, 0.32, d + 0.2, 0.06, 1.05); wd.box(x, top - th - 0.4, z, w + 0.06, 0.18, d + 0.06, 0.05, 0.85);
    for (let yy = Math.ceil((bot + 0.2) / 1.5) * 1.5; yy < top - 0.9; yy += 1.5) wd.box(x, yy, z, w - 0.06, 0.13, d - 0.06, 0.025, 0.95);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) wd.box(x + sx * (w / 2 - 0.22), y - 0.15, z + sz * (d / 2 - 0.22), 0.46, h - 0.3, 0.46, 0.05, 0.9);
    for (const [L, ax] of [[w, 0], [d, 1]]) { const c = Math.max(1, Math.round(L / 3.4)); for (let i = 1; i < c; i++) for (const s of [-1, 1]) { const u = i / c * L - L / 2; wd.box(ax ? x + s * (w / 2 - 0.17) : x + u, y - 0.15, ax ? z + u : z + s * (d / 2 - 0.17), ax ? 0.3 : 0.24, h - 0.3, ax ? 0.24 : 0.3, 0.035, 0.88); } }
    return;
  }
  if (skin === 'roof') {
    const g = S('roof'), wd = S('beam'); g.box(x, y - 0.05, z, w, h - 0.1, d, 0.05, 0.75); const rows = Math.max(2, Math.round(d / 0.62)); for (let i = 0; i < rows; i++) { const n = Math.max(2, Math.round((w + 0.3) / 0.62)); for (let k = 0; k < n; k++) { const M = new THREE.Matrix4().makeRotationX(0.12); g.box(x - (w + 0.3) / 2 + (k + 0.5) * (w + 0.3) / n, top - 0.02 + r(i * 13 + k) * 0.03, z + (i + 0.5) / rows * d - d / 2, (w + 0.3) / n - 0.02, 0.09, d / rows + 0.14, 0.035, 0.75 + r(i * 7 + k) * 0.4, M); } }
    for (const s of [-1, 1]) wd.box(x + s * (w / 2 + 0.12), top - 0.1, z, 0.14, 0.24, d + 0.25, 0.03, 0.8); return;
  }
  if (skin === 'metal' || skin === 'slate' || skin === 'ingot') {
    const k = skin === 'slate' ? 'slate' : skin, g = S(k), dk = S(skin === 'slate' ? 'beam' : 'metaldark'); g.box(x, y, z, w, h, d, 0.05, 0.9); const rim = Math.min(0.24, h * 0.8);
    for (const s of [-1, 1]) { dk.box(x, top - rim / 2 + 0.02, z + s * (d / 2 - 0.07), w + 0.14, rim, 0.26, 0.035, 1); dk.box(x + s * (w / 2 - 0.07), top - rim / 2 + 0.02, z, 0.26, rim, d + 0.14, 0.035, 1); }
    for (const [L, ax] of [[w, 0], [d, 1]]) { const n = Math.max(2, Math.round(L / 0.8)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i + 0.5) / n * L - L / 2, px = ax ? x + s * (w / 2 + 0.06) : x + u, pz = ax ? z + u : z + s * (d / 2 + 0.06); g.box(px, top - rim / 2, pz, 0.1, 0.1, 0.1, 0.045, 1.25); } }
    if (h > 1.3) for (let yy = bot + 0.6; yy < top - 0.6; yy += 1.4) dk.box(x, yy, z, w + 0.08, 0.14, d + 0.08, 0.03, 0.95); return;
  }
  if (skin === 'crystal') { const g = S('crystal'); g.box(x, y, z, w, h, d, Math.min(0.22, h * 0.3), 1); return; }
  // a town house: brick, with shuttered windows in rows below the eaves, most of them lit
  if (skin === 'house') {
    const fr = S('beam'), lit = S('window'), dk = S('metaldark'); addStruct(B, x, y, z, w, h, d, 'brick', seed);
    for (let row = 0, yy = top - 1.75; row < 3 && yy > bot + 1.6; row++, yy -= 3.4) for (const [L, ax] of [[w, 0], [d, 1]]) { const n = Math.max(1, Math.floor((L - 1.6) / 2.5)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const u = (i + 0.5) / n * (L - 1.4) - (L - 1.4) / 2, B2 = (g, du, dy, bw, bh, out, th, tone) => g.box(ax ? x + s * (w / 2 + out) : x + u + du, yy + dy, ax ? z + u + du : z + s * (d / 2 + out), ax ? th : bw, bh, ax ? bw : th, 0, tone), q = row * 31 + i * 7 + ax * 3 + s;
      B2(r(q) > 0.3 ? lit : dk, 0, 0, 0.92, 1.3, 0.02, 0.08, 1); B2(fr, 0, 0, 0.07, 1.3, 0.05, 0.08, 0.7); B2(fr, 0, 0.12, 0.92, 0.07, 0.05, 0.08, 0.7); B2(fr, 0, 0.72, 1.16, 0.14, 0.06, 0.16, 0.85); B2(fr, 0, -0.72, 1.3, 0.14, 0.1, 0.26, 0.95);
      for (const e of [-1, 1]) B2(fr, e * 0.76, 0, 0.42, 1.36, 0.05, 0.09, 1.1 + r(q + 5) * 0.2);
    } }
    return;
  }
  // masonry: body, bevelled cap course, plinth and proud quoins on the corners
  const k = SURF[skin] ? skin : 'stone', g = S(k); g.box(x, y, z, w, h, d, 0.05, 0.94); const cap = Math.min(0.3, h * 0.7);
  g.box(x, top - cap / 2 + 0.015, z, w + 0.26, cap, d + 0.26, 0.07, 1.1);
  if (h > 1.4) {
    g.box(x, bot + 0.2, z, w + 0.24, 0.42, d + 0.24, 0.08, 0.82); const n = Math.min(w, d) < 1.5 ? 0 : Math.min(14, Math.floor((h - 0.8) / 0.62));   // a slim pier has no corner stones
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < n; i++) { const lg = i % 2 ? 0.62 : 0.38, sh = i % 2 ? 0.38 : 0.62; g.box(x + sx * (w / 2 - lg / 2 + 0.05), bot + 0.75 + i * ((h - 1.2) / Math.max(1, n)), z + sz * (d / 2 - sh / 2 + 0.05), lg, 0.5, sh, 0.05, 0.9 + r(i * 3 + sx + sz * 2) * 0.24); }
    if (h > 5) for (let yy = bot + 3.4; yy < top - 1.6; yy += 3.4) g.box(x, yy, z, w + 0.18, 0.24, d + 0.18, 0.05, 1.05);
  }
}
export function meshes(B, tint) { const out = []; for (const [k, g] of Object.entries(B)) { if (g.empty) continue; const m = new THREE.Mesh(g.make(), surf(k, tint && !/beam|metaldark/.test(k) ? { color: tint } : {})); m.castShadow = m.receiveShadow = true; out.push(m); } return out; }

// soft cumulus platforms and light bridges are special: their own look, their own mesh
function cloudMesh(w, h, d, seed) {
  const g = new THREE.Group(), geo = [], n = Math.max(7, Math.round((w + d) * 1.1)), base = new THREE.IcosahedronGeometry(1, 3), pos = [], nor = [], idx = [], bp = base.attributes.position; void geo;
  const puff = (x, y, z, r, sy, flat) => { for (let i = 0; i < bp.count; i++) { let a = bp.getX(i), b = bp.getY(i), c = bp.getZ(i); const nn = 1 + 0.1 * Math.sin(a * 5 + seed) * Math.sin(b * 6 + x) + 0.06 * Math.sin(c * 9 + z); let yy = y + b * r * sy * nn; if (yy > flat) yy = flat - (yy - flat) * 0.05; idx.push(pos.length / 3); pos.push(x + a * r * nn, yy, z + c * r * nn); nor.push(a, b, c); } };
  const top = h / 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = 0.8 + hash(seed + i) * 0.55; puff(Math.cos(a) * (w / 2 - 0.55), top - r * 0.62, Math.sin(a) * (d / 2 - 0.55), r, 0.8, top + 0.02); } const m2 = Math.max(2, Math.round(w * d / 3.2)); for (let i = 0; i < m2; i++) puff((hash(seed + i * 3) - 0.5) * (w - 1.4), top - 0.75, (hash(seed + i * 5) - 0.5) * (d - 1.4), 1.15 + hash(i) * 0.4, 0.75, top + 0.02);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const m = new THREE.Mesh(q, cloudMat()); m.receiveShadow = true; m.castShadow = true; g.add(m); return g;
}
let _cm = null;
export function cloudMat() {
  if (_cm) return _cm; _cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }); _cm.userData.keep = true;
  _cm.onBeforeCompile = (sh) => { shareUniforms(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#ifndef SD_SUN\n#define SD_SUN\nuniform vec3 uSunDir, uFogSun;\n#endif\n').replace('#include <opaque_fragment>', '{ vec3 V = normalize(vViewPosition); float fr = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 2.0); outgoingLight = outgoingLight * 0.8 + vec3(0.16, 0.19, 0.25) + uFogSun * fr * 0.35; }\n#include <opaque_fragment>'); };
  _cm.customProgramCacheKey = () => tierKey() + 'cloud'; return _cm;
}
function lightMesh(w, h, d, tint) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { uTime: U.uTime, c: { value: new THREE.Color(tint || 0x7fe8ff) }, s: { value: new THREE.Vector3(w, h, d) } }, vertexShader: 'varying vec3 p; varying vec3 n; void main(){ p = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 p; varying vec3 n; uniform vec3 c, s; uniform float uTime; void main(){ vec2 q = abs(n.y) > 0.5 ? p.xz : abs(n.x) > 0.5 ? p.zy : p.xy; vec3 e = smoothstep(s * 0.5 - 0.16, s * 0.5, abs(p)); float ed = max(e.x * e.y, max(e.y * e.z, e.x * e.z)); vec2 g = abs(fract(q * 0.9 + 0.5) - 0.5); float gr = smoothstep(0.05, 0.0, min(g.x, g.y)); float w = 0.5 + 0.5 * sin((p.x + p.z) * 2.2 - uTime * 3.0); gl_FragColor = vec4(c * 1.7, 0.2 + gr * 0.28 + ed * 0.9 + w * 0.12); }' });
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.renderOrder = 4; g.add(b); return g;   // after the water, which would paint over it
}
function mushMesh(w, h, d, tint) {
  if (!has('mushroompad')) return null; const m = still('mushroompad', tint ? { tint: new THREE.Color(0xffffff).lerp(new THREE.Color(tint), 0.3).getHex() } : {}); m.geometry.computeBoundingBox(); const S = m.geometry.boundingBox.getSize(new THREE.Vector3()), g = new THREE.Group(), kx = Math.min(w, d) * 1.1 / S.x, hh = 4.5; m.scale.set(kx, hh / S.y, kx); m.position.y = h / 2 - hh + 0.06; g.add(m); return g;
}
export function hdStruct(w, h, d, skin = 'stone', seed = 1, tint) {
  if (!tex('s_blocks_c')) return null;
  if (skin === 'cloud') return cloudMesh(w, h, d, seed); if (skin === 'light') return lightMesh(w, h, d, tint); if (skin === 'mushroom') return mushMesh(w, h, d, tint);
  const B = {}, g = new THREE.Group(); addStruct(B, 0, 0, 0, w, h, d, skin === 'awning' ? 'wood' : skin, seed); g.add(...meshes(B, tint)); return g;
}

// every static box of a level, merged by surface and by area: hundreds of blocks in a few dozen draw calls
export function hdBoxes(world, group) {
  if (!tex('s_blocks_c')) return null; const cells = new Map(), rest = [];
  for (const b of world.boxes) {
    if (b.hidden) continue; const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1], d = b.max[2] - b.min[2], x = b.min[0] + w / 2, y = b.min[1] + h / 2, z = b.min[2] + d / 2, sk = b.skin || 'stone';
    if (b.move || b.raft || b.crumble || /cloud|light|mushroom/.test(sk)) { const m = b.raft ? hdRaft(w, d, h) : hdStruct(w, h, d, sk, b.id || 1, b.skin ? b.color : undefined); if (!m) { rest.push(b); continue; } m.position.set(x, y, z); b.mesh = m; group.add(m); continue; }
    const key = Math.floor(x / 40) + ',' + Math.floor(z / 40) + (b.skin && b.color ? '#' + b.color : ''); let c = cells.get(key); if (!c) { c = { B: {}, tint: b.skin ? b.color : undefined }; cells.set(key, c); } addStruct(c.B, x, y, z, w, h, d, sk, (b.id || 1) + 1);
  }
  for (const c of cells.values()) group.add(...meshes(c.B, c.tint)); return rest;
}

export function hdRaft(w, d, h) {
  if (has('raft')) { const m = still('raft'), g = new THREE.Group(); m.geometry.computeBoundingBox(); const S = m.geometry.boundingBox.getSize(new THREE.Vector3()), deck = 0.559; m.scale.set(w * 1.04 / S.x, Math.min(w / S.x, d / S.z) * 1.0, d * 1.04 / S.z); m.position.y = h / 2 - S.y * m.scale.y * deck; void deck; g.add(m); g.userData.raft = m; return g; }
  return null;
}

// rope bridge: sagging boards, posts, two rope rails each side
export function hdBridges(spec) {
  if (!tex('s_planks_c')) return null; const group = new THREE.Group();
  for (const sg of spec.segs) {
    if (sg.type !== 'bridge') continue; const A = sg.A, C = sg.B, w = sg.w, len = sg.run, B = { wood: new Geo(), beam: new Geo(), rope: new Geo() }, y = (u) => A.h + (C.h - A.h) * u, root = new THREE.Group(); root.rotation.y = Math.atan2(sg.dx, sg.dz); root.position.set(A.x + sg.dx * sg.ra, 0, A.z + sg.dz * sg.ra); group.add(root);
    const nb = Math.max(2, Math.round(len / 0.44)), sl = Math.atan2(C.h - A.h, len), M = new THREE.Matrix4(), R = new THREE.Matrix4();
    for (let i = 0; i <= nb; i++) { const u = i / nb; M.makeRotationX(-sl).multiply(R.makeRotationY((hash(i + 7) - 0.5) * 0.06)); B.wood.box((hash(i) - 0.5) * 0.1, y(u) - 0.06 + (hash(i + 3) - 0.5) * 0.02, u * len, w + 0.12 * Math.sin(i * 2.3), 0.12, len / nb - 0.035, 0.025, 0.74 + hash(i + 20) * 0.4, M); }
    M.makeRotationX(-sl); for (const s of [-1, 1]) B.beam.box(s * (w / 2 - 0.2), (A.h + C.h) / 2 - 0.27, len / 2, 0.2, 0.26, Math.hypot(len, C.h - A.h), 0.03, 0.8, M);
    const np = Math.max(2, Math.round(len / 2.3)); for (const s of [-1, 1]) for (let i = 0; i <= np; i++) { const u = i / np; B.beam.cyl(s * (w / 2 + 0.02), y(u) + 0.48, u * len, 0.075, 0.1, 1.3, 9, 0.9); B.beam.cyl(s * (w / 2 + 0.02), y(u) + 1.15, u * len, 0.03, 0.11, 0.12, 9, 1.1); }
    root.add(...meshes(B)); const rm = surf('rope');
    for (const s of [-1, 1]) for (const [hh, r] of [[1.02, 0.042], [0.55, 0.034]]) { const pts = []; for (let i = 0; i <= np * 6; i++) { const u = i / (np * 6), f = (u * np) % 1; pts.push(new THREE.Vector3(s * (w / 2 + 0.03), y(u) + hh - Math.sin(f * Math.PI) * 0.13, u * len)); } const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), np * 10, r, 6, false); t.setAttribute('color', new THREE.BufferAttribute(new Float32Array(t.attributes.position.count * 3).fill(1), 3)); const m = new THREE.Mesh(t, rm); m.castShadow = true; root.add(m); }
  }
  return group;
}
