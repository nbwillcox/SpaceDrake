// Ground: the same height grid the physics uses, drawn smooth-shaded with four blended PBR ground textures.
//   a / b : two grasses mixed by large soft noise    path : worn along every link and in the middle of every plateau
//   rock  : cliffs, projected from the side so it never stretches    sand : shores and low ground
// The triangle layout matches collide.js World.sample exactly.
import * as THREE from 'three';
import { U, shareUniforms } from './env.js';
import { Q } from './quality.js';
import { tex } from './assets.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// world: { n, cs, H }; spec (optional) supplies nodes and links for the paths
export function hdTerrain(world, theme, look, spec) {
  const T = look.tex, need = ['a', 'b', 'path', 'rock', 'sand'].map((k) => T[k]);
  if (!need.every((k) => tex('g_' + k + '_c'))) return null;
  const n = world.n, cs = world.cs, W = n + 1, H = world.H, N = W * W;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), wt = new Uint8Array(N * 4);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, l = H[j * W + Math.max(0, i - 1)], r = H[j * W + Math.min(n, i + 1)], u = H[Math.max(0, j - 1) * W + i], d = H[Math.min(n, j + 1) * W + i];
    pos[k * 3] = i * cs; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = j * cs;
    const nx = l - r, ny = 2 * cs, nz = u - d, q = Math.hypot(nx, ny, nz); nor[k * 3] = nx / q; nor[k * 3 + 1] = ny / q; nor[k * 3 + 2] = nz / q;
    // concavity: hollows are darker and wetter, crests lighter (a cheap, stable ambient occlusion)
    const lap = (l + r + u + d) / 4 - H[k]; let far = 0, c = 0; for (const s of [3, 6]) { for (const [a, b] of [[s, 0], [-s, 0], [0, s], [0, -s]]) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii <= n && jj <= n) { far += Math.max(0, (H[jj * W + ii] - H[k]) / (s * cs)); c++; } } }
    wt[k * 4 + 1] = 255 * Math.min(1, Math.max(0, 0.5 + lap * 0.5)); wt[k * 4 + 2] = 255 * Math.max(0.25, 1 - (c ? far / c : 0) * 1.15);
  }
  if (spec && spec.segs) paint(wt, W, cs, spec);
  const idx = new Uint32Array(n * n * 6); let o = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx[o++] = a; idx[o++] = d; idx[o++] = b; idx[o++] = a; idx[o++] = c; idx[o++] = d; }
  // split into tiles so off-screen ground is skipped
  const group = new THREE.Group(), mat = groundMat(look, theme), G = 4, per = Math.ceil(n / G);
  const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3), wa = new THREE.BufferAttribute(wt, 4, true);
  for (let gj = 0; gj < G; gj++) for (let gi = 0; gi < G; gi++) {
    const i0 = gi * per, i1 = Math.min(n, i0 + per), j0 = gj * per, j1 = Math.min(n, j0 + per); if (i1 <= i0 || j1 <= j0) continue;
    const sub = new Uint32Array((i1 - i0) * (j1 - j0) * 6); let q = 0, y0 = 1e9, y1 = -1e9;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const s = (j * n + i) * 6; for (let k = 0; k < 6; k++) { const v = idx[s + k]; sub[q++] = v; if (H[v] < y0) y0 = H[v]; if (H[v] > y1) y1 = H[v]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('wt', wa); g.setIndex(new THREE.BufferAttribute(sub, 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(i0 * cs, y0, j0 * cs), new THREE.Vector3(i1 * cs, y1, j1 * cs)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = y1 - y0 > 4; group.add(m);
  }
  group.userData.wt = wt; group.userData.W = W;
  return group;
}

// worn paths: strong along the middle of each link, fading patches on plateaus
function paint(wt, W, cs, spec) {
  const put = (i, j, v) => { const k = (j * W + i) * 4; if (v * 255 > wt[k]) wt[k] = v * 255; };
  const h = (x, z) => { const v = Math.sin(x * 0.37 + Math.sin(z * 0.23) * 2.1) * Math.cos(z * 0.31 + Math.sin(x * 0.19) * 1.7); return v * 0.5 + 0.5; };
  for (const s of spec.segs) {
    if (s.type === 'gap' || s.type === 'ferry') continue;
    const w = s.w * 0.42, x0 = Math.min(s.A.x, s.B.x) - w - 3, x1 = Math.max(s.A.x, s.B.x) + w + 3, z0 = Math.min(s.A.z, s.B.z) - w - 3, z1 = Math.max(s.A.z, s.B.z) + w + 3;
    for (let j = Math.max(0, Math.floor(z0 / cs)); j <= Math.min(W - 1, z1 / cs); j++) for (let i = Math.max(0, Math.floor(x0 / cs)); i <= Math.min(W - 1, x1 / cs); i++) {
      const x = i * cs - s.A.x, z = j * cs - s.A.z, a = x * s.dx + z * s.dz, l = Math.abs(x * s.dz - z * s.dx) + (h(i * cs, j * cs) - 0.5) * 1.6; if (a < -1 || a > s.len + 1) continue;
      put(i, j, sm(w + 1.4, w * 0.35, l) * (0.72 + 0.28 * h(j * 1.7, i * 1.3)));
    }
  }
  for (const nd of Object.values(spec.nodes || {})) {
    const r = (nd.w ? Math.min(nd.w, nd.d || nd.w) / 2 : nd.r) * 0.5;
    for (let j = Math.max(0, Math.floor((nd.z - r) / cs)); j <= Math.min(W - 1, (nd.z + r) / cs); j++) for (let i = Math.max(0, Math.floor((nd.x - r) / cs)); i <= Math.min(W - 1, (nd.x + r) / cs); i++) { const d = Math.hypot(i * cs - nd.x, j * cs - nd.z) / r; put(i, j, sm(1, 0.25, d) * 0.6 * h(i * 1.9, j * 2.1)); }
  }
}

function groundMat(look, theme) {
  const T = look.tex, t = (k, s) => tex('g_' + T[k] + '_' + s);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  const u = {}; for (const k of ['a', 'b', 'path', 'rock', 'sand']) { u['t_' + k] = { value: t(k, 'c') }; if (Q.normals) u['n_' + k] = { value: t(k, 'n') }; }
  u.uSand = { value: theme.sandBelow === undefined ? -99 : theme.sandBelow }; u.uWet = { value: look.water.lava ? 0 : 1 };
  m.defines = {}; if (Q.normals) m.defines.GN = 1; if (Q.tri) m.defines.GTRI = 1;
  m.onBeforeCompile = (sh) => {
    shareUniforms(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wt; varying vec4 vWt; varying vec3 vW; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWt = wt; vW = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vWt; varying vec3 vW; varying vec3 vWN; uniform sampler2D t_a, t_b, t_path, t_rock, t_sand; uniform float uSand, uWet; uniform vec3 uRim;
#ifdef GN
uniform sampler2D n_a, n_b, n_path, n_rock, n_sand; vec3 gN = vec3(0.0); float gR = 0.95;
#endif
float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1., 0.)), f.x), mix(gh(i + vec2(0., 1.)), gh(i + 1.0), f.x), f.y); }
float lumi(vec3 c){ return dot(c, vec3(0.33, 0.5, 0.17)); }`)
      .replace('#include <map_fragment>', `
  vec3 wn = normalize(vWN); vec2 uv = vW.xz;
  float n1 = gn(uv * 0.045), n2 = gn(uv * 0.21 + 7.0), n3 = gn(uv * 1.3);
  float slope = 1.0 - wn.y;
  // the same texture at two scales, mixed, hides the tiling
  float far = smoothstep(22.0, 90.0, length(vViewPosition));
  vec3 cA = mix(texture2D(t_a, uv * 0.24).rgb, texture2D(t_a, uv.yx * 0.085 + 0.37).rgb, 0.38), cB = texture2D(t_b, uv * 0.21 + 0.13).rgb;
  // from far away (and from the air) only the broad patches are left
  cA = mix(cA, texture2D(t_a, mat2(0.8, 0.6, -0.6, 0.8) * uv * 0.031).rgb, far * 0.8); cB = mix(cB, texture2D(t_b, mat2(0.6, 0.8, -0.8, 0.6) * uv * 0.027).rgb, far * 0.8);
  float wB = smoothstep(0.42, 0.68, n1 * 0.7 + n2 * 0.3 + (lumi(cB) - lumi(cA)) * 0.4);
  vec3 c = mix(cA, cB, wB);
  vec3 cP = texture2D(t_path, uv * 0.2).rgb; float wP = smoothstep(0.38, 0.58, vWt.x + (lumi(cP) - lumi(c)) * 0.35 + (n3 - 0.5) * 0.22); c = mix(c, cP, wP);
  vec3 cS = texture2D(t_sand, uv * 0.23).rgb; float wS = smoothstep(0.55, -0.35, vW.y - uSand + (n2 - 0.5) * 0.9 + (n3 - 0.5) * 0.3); c = mix(c, cS, wS);
  #ifdef GTRI
    vec3 bw = pow(abs(wn), vec3(4.0)); bw.y *= 0.4; bw /= bw.x + bw.y + bw.z;
    vec3 cR = texture2D(t_rock, vW.zy * 0.14).rgb * bw.x + texture2D(t_rock, vW.xy * 0.14).rgb * bw.z + texture2D(t_rock, uv * 0.14).rgb * bw.y;
    // a second, much larger copy takes over with distance, so far cliffs never show a grid
    vec3 cR2 = texture2D(t_rock, vW.zy * vec2(0.037, 0.045) + 0.31).rgb * bw.x + texture2D(t_rock, vW.xy * vec2(0.037, 0.045) + 0.17).rgb * bw.z + texture2D(t_rock, uv * 0.04).rgb * bw.y; cR = mix(cR, cR2, 0.3 + 0.6 * smoothstep(18.0, 60.0, length(vViewPosition)));
  #else
    vec3 bw = abs(wn.x) > abs(wn.z) ? vec3(1., 0., 0.) : vec3(0., 0., 1.); vec3 cR = texture2D(t_rock, abs(wn.x) > abs(wn.z) ? vW.zy * 0.14 : vW.xy * 0.14).rgb; cR = mix(cR, texture2D(t_rock, (abs(wn.x) > abs(wn.z) ? vW.zy : vW.xy) * vec2(0.037, 0.045) + 0.23).rgb, 0.3 + 0.6 * smoothstep(18.0, 60.0, length(vViewPosition)));
  #endif
  float wR = smoothstep(0.23, 0.36, slope + (lumi(cR) - 0.35) * 0.14 + (n2 - 0.5) * 0.1); float str = gn(vec2(vW.y * 0.55 + n1 * 3.0, n1 * 2.0)); cR *= 0.92 + 0.34 * str + 0.22 * (n1 - 0.5); cR = mix(cR, cA * 0.9, smoothstep(0.6, 0.9, n2 + (0.55 - slope) * 0.9) * 0.75); c = mix(c, cR, wR);
  c *= 0.86 + 0.3 * n1 * n2 + 0.12 * vWt.y;
  #ifdef GN
    vec3 q; vec2 nA = texture2D(n_a, uv * 0.24).xy * 2.0 - 1.0, nB = texture2D(n_b, uv * 0.21 + 0.13).xy * 2.0 - 1.0, nP = texture2D(n_path, uv * 0.2).xy * 2.0 - 1.0, nS = texture2D(n_sand, uv * 0.23).xy * 2.0 - 1.0;
    vec2 fl = mix(mix(mix(nA, nB, wB), nP, wP), nS, wS); vec3 dN = vec3(fl.x, 0.0, -fl.y);
    vec2 rx = texture2D(n_rock, vW.zy * 0.14).xy * 2.0 - 1.0, rz = texture2D(n_rock, vW.xy * 0.14).xy * 2.0 - 1.0;
    vec3 dR = vec3(0.0, -rx.y, rx.x) * bw.x + vec3(rz.x, -rz.y, 0.0) * bw.z; gN = mix(dN, dR * 1.3, wR);
    gR = mix(mix(0.96, 0.82, wP), 0.78, wR);
  #endif
  // the waterline: darker, shinier
  float wet = uWet * smoothstep(0.5, -0.05, vW.y - uSand); c *= 1.0 - wet * 0.35;
  diffuseColor.rgb *= c;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
  #ifdef GN
    roughnessFactor = gR;
  #endif
  roughnessFactor = mix(roughnessFactor, 0.35, wet);`)
      .replace('#include <normal_fragment_maps>', `#ifdef GN
    normal = normalize(normal + (viewMatrix * vec4(gN, 0.0)).xyz * 0.9);
  #endif`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vWt.z; reflectedLight.directDiffuse *= 0.6 + 0.4 * vWt.z; reflectedLight.indirectSpecular *= vWt.z * 0.6;');
  };
  m.customProgramCacheKey = () => 'ground' + (Q.normals ? 1 : 0) + (Q.tri ? 1 : 0);
  return m;
}

// ---- grass: wind-blown blades in tiles around the player; bends away from Cinder's feet
export class Grass {
  constructor(scene, world, terrain, look, theme, spec) {
    this.on = false; const L = look.grass; if (!L || !Q.grass || !terrain) return;
    this.w = world; this.wt = terrain.userData.wt; this.W = terrain.userData.W; this.theme = theme; this.L = L; this.spec = spec; this.size = 9; this.tiles = new Map(); this.free = []; this.group = new THREE.Group(); scene.add(this.group); this.on = true;
    this.q0 = Q.grass; this.per = Math.round(860 * Q.grass * L.n);
    this.geos = [blade(Q.name === 'high' ? 3 : 2, 5, 1), blade(2, 4, 1.25), blade(1, 3, 1.9)];   // close, middle, far: the eye cannot tell, the graphics card can
    this.keep = [1, 0.78, 0.6]; this.geo = this.geos[2]; this.mat = grassMat(L);
    this.boxes = (spec && spec.boxes ? spec.boxes : []).filter((b) => !b.move && !b.plank && b.min[1] < 60);
    this.t = 0;
  }
  // may a blade stand here?
  _ok(x, z) {
    const w = this.w, n = w.n, i = Math.floor(x / w.cs), j = Math.floor(z / w.cs); if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) return -1;
    const s = w.sample(x, z, this._s || (this._s = {})); if (s.ny < 0.86) return -1;
    if (s.h < (this.theme.sandBelow === undefined ? -99 : this.theme.sandBelow) + 0.55 || (w.liquid && s.h < w.liquid.y + 0.35)) return -1;
    if (this.wt[(j * this.W + i) * 4] > 92) return -1;
    return s.h;
  }
  _fill(tx, tz) {
    const im = this.free.pop() || new THREE.InstancedMesh(this.geo, this.mat, this.per), S = this.size, m = this._m || (this._m = new THREE.Matrix4()), e = m.elements; im.receiveShadow = true; im.castShadow = false; im.frustumCulled = true;
    let k = 0, seed = (tx * 73856093) ^ (tz * 19349663); const r = () => { seed = (seed * 1664525 + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
    let y0 = 1e9, y1 = -1e9;
    const near = this.boxes.filter((b) => b.max[0] > tx * S - 1 && b.min[0] < tx * S + S + 1 && b.max[2] > tz * S - 1 && b.min[2] < tz * S + S + 1);
    let cx = 0, cz = 0;
    for (let i = 0; i < this.per; i++) {
      if (i % 5 === 0) { cx = r() * S; cz = r() * S; }                     // blades grow in clumps
      const x = tx * S + cx + (r() - 0.5) * 1.5, z = tz * S + cz + (r() - 0.5) * 1.5, h = this._ok(x, z), a = r() * 6.283, sc = 0.65 + r() * 0.75; if (h < -90 || h === -1) continue;
      let bad = false; for (const b of near) if (x > b.min[0] - 0.1 && x < b.max[0] + 0.1 && z > b.min[2] - 0.1 && z < b.max[2] + 0.1 && b.max[1] > h + 0.05 && b.min[1] < h + 0.6) { bad = true; break; } if (bad) continue;
      const c = Math.cos(a) * sc, s = Math.sin(a) * sc, hh = this.L.h * sc * (0.8 + r() * 0.5) / 0.42;
      e[0] = c; e[1] = 0; e[2] = -s; e[3] = 0; e[4] = 0; e[5] = hh; e[6] = 0; e[7] = 0; e[8] = s; e[9] = 0; e[10] = c; e[11] = 0; e[12] = x; e[13] = h - 0.03; e[14] = z; e[15] = 1;
      im.setMatrixAt(k++, m); if (h < y0) y0 = h; if (h > y1) y1 = h;
    }
    im.count = k; im.userData.n = k; im.userData.lod = -1; im.visible = k > 0; im.instanceMatrix.needsUpdate = true;
    im.boundingSphere = new THREE.Sphere(new THREE.Vector3((tx + 0.5) * S, (y0 + y1) / 2 || 0, (tz + 0.5) * S), S * 0.75 + (y1 - y0 || 0) / 2 + 1); return im;
  }
  update(p) {
    if (!this.on || (this.t++ % 6 && this.tiles.size)) return;
    const dens = Math.min(1, Q.grass / this.q0); this.mat.userData.gFar.value = Q.grassDist;   // a lower graphics level thins the grass at once
    const S = this.size, R = Q.grassDist, a = Math.floor(p.x / S), b = Math.floor(p.z / S), n = Math.ceil(R / S); let made = 0;
    for (const [k, im] of this.tiles) { const d = Math.hypot((im.userData.x + 0.5) * S - p.x, (im.userData.z + 0.5) * S - p.z); if (d > R + S * 1.5) { this.group.remove(im); this.free.push(im); this.tiles.delete(k); } }
    const want = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = a + i, z = b + j, d = Math.hypot((x + 0.5) * S - p.x, (z + 0.5) * S - p.z); if (d < R && !this.tiles.has(x + ',' + z)) want.push([d, x, z]); }
    want.sort((q, w) => q[0] - w[0]);
    for (const [, x, z] of want) { if (made++ > (this.tiles.size < 20 ? 60 : 3)) break; const im = this._fill(x, z); im.userData.x = x; im.userData.z = z; this.tiles.set(x + ',' + z, im); this.group.add(im); }
    for (const im of this.tiles.values()) { const d = Math.hypot((im.userData.x + 0.5) * S - p.x, (im.userData.z + 0.5) * S - p.z), l = d < 15 ? 0 : d < 28 ? 1 : 2; if (l !== im.userData.lod || dens !== im.userData.dens) { im.userData.lod = l; im.userData.dens = dens; im.geometry = this.geos[l]; im.count = Math.ceil(im.userData.n * this.keep[l] * dens); } }
  }
}
function blade(seg, count, fat) {
  // three crossed tufts of tapering blades, in one small mesh
  let left = count; const P = [], I = [], D = [], add = (ox, oz, a, h, w, bend) => { if (left-- <= 0) return; w *= fat; const b = P.length / 3, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i <= seg; i++) { const t = i / seg, ww = w * (1 - t * t * 0.92), y = h * t, off = bend * t * t; for (const q of i === seg ? [0] : [-1, 1]) { P.push(ox + c * ww * q + s * off, y, oz - s * ww * q + c * off); D.push(c * ww * q, -s * ww * q); } } for (let i = 0; i < seg - 1; i++) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } const k = b + (seg - 1) * 2; I.push(k, k + 1, k + 2); };
  add(0, 0, 0.2, 0.42, 0.02, 0.14); add(0.1, 0.05, 2.1, 0.33, 0.018, 0.17); add(-0.09, 0.07, 4.0, 0.38, 0.019, 0.12); add(0.03, -0.11, 5.4, 0.29, 0.017, 0.18); add(-0.12, -0.06, 1.1, 0.25, 0.017, 0.13);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(D, 2)); const N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); return g;
}
function grassMat(L) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), u = { g0: { value: new THREE.Color(L.c0) }, g1: { value: new THREE.Color(L.c1) }, g2: { value: new THREE.Color(L.c2) }, gGlow: { value: L.glow || 0 }, gFar: { value: Q.grassDist } };
  m.onBeforeCompile = (sh) => {
    shareUniforms(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, gFar, uPix; uniform vec3 uWind, uPlayer; attribute vec2 sd; varying float vT; varying float vV; varying float vF;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vec3 ip = instanceMatrix[3].xyz; float t = clamp(position.y / 0.42, 0.0, 1.0); vT = t;
        float gd = max(-(viewMatrix * vec4(ip, 1.0)).z, 0.5), gw = length(sd) * 2.0 * length(instanceMatrix[0].xyz) / (uPix * gd); vF = smoothstep(9.0, 32.0, gd);
        if (gw > 0.0) transformed.xz += sd * (clamp(1.1 / gw, 1.0, 5.0) - 1.0);
        vV = fract(sin(dot(floor(ip.xz * 0.6), vec2(12.98, 78.23))) * 43758.5) * 0.6 + 0.4 * sin(ip.x * 0.09 + ip.z * 0.07) * 0.5 + 0.2;
        float fade = 1.0 - smoothstep(gFar * 0.72, gFar, distance(ip.xz, uPlayer.xz)); transformed.y *= fade; transformed.xz *= mix(0.4, 1.0, fade);`)
      .replace('#include <project_vertex>', `vec4 wp = instanceMatrix * vec4(transformed, 1.0);
        float gust = sin(uTime * 1.6 + ip.x * 0.22 + ip.z * 0.16) * 0.5 + sin(uTime * 3.7 + ip.x * 0.9 + ip.z * 0.7) * 0.22 + 0.25; wp.xz += uWind.xz * gust * t * t * 0.2;
        vec2 away = ip.xz - uPlayer.xz; float pd = length(away), push = (1.0 - smoothstep(0.25, 1.15, pd)) * step(abs(ip.y - uPlayer.y), 0.9); wp.xz += away / max(pd, 0.05) * push * t * 0.34; wp.y -= push * t * 0.2;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n vec4 worldPosition = wp;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#ifndef SD_SUN\n#define SD_SUN\nuniform vec3 uSunDir, uFogSun;\n#endif\nuniform vec3 g0, g1, g2; uniform float gGlow; varying float vT; varying float vV; varying float vF;')
      .replace('#include <map_fragment>', 'diffuseColor.rgb = mix(g0, mix(g1, g2, clamp(vV, 0.0, 1.0) * 0.55), mix(vT * 0.85 + 0.1, 0.6, vF * 0.75));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * gGlow * vT * vT;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);')
      .replace('#include <opaque_fragment>', `{ float back = pow(clamp(dot(normalize(vViewPosition), -(viewMatrix * vec4(uSunDir, 0.0)).xyz) * 0.5 + 0.5, 0.0, 1.0), 3.0); outgoingLight += diffuseColor.rgb * uFogSun * back * mix(vT, 0.55, vF * 0.75) * 0.55; outgoingLight *= 0.78 + 0.32 * mix(vT, 0.6, vF * 0.75); }
      #include <opaque_fragment>`);
  };
  m.userData.gFar = u.gFar; m.customProgramCacheKey = () => 'grass'; return m;
}
