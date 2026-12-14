// Skins for collision boxes: towers, decks, roofs, ledges, cloud rafts, mushrooms. One mesh group per box,
// built around the box centre (the caller positions it). Unskinned boxes keep the old plain look.
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o));
const B = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const hash = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

const PAL = {
  stone: [0x9a94a8, 0x857f96, 0xb4aec2], brick: [0xb86a4a, 0x9a563c, 0xd08a62], wood: [0xc98a4b, 0xb0763c, 0x6b4423], roof: [0xc0503e, 0xa04030, 0xe07050],
  metal: [0x7f8fa8, 0x66758e, 0x3c4558], cloud: [0xffffff, 0xe8f0ff, 0xd0dcf4], crystal: [0x7fe8ff, 0xb7a8ff, 0x4aa8d8], dark: [0x5a4a6a, 0x4a3a5a, 0x7a6a8a],
  hay: [0xe8c95a, 0xd4b344, 0x8a6238], ingot: [0xffb23e, 0xff7a2a, 0xfff0a0], light: [0x9ff4ff, 0x7fe8ff, 0xffffff], slate: [0x5a6a8a, 0x4a5878, 0x7a8aaa],
  moss: [0x7d9a6a, 0x6a8658, 0x98b482], sand: [0xd8c08a, 0xc0a870, 0xe8d4a4], awning: [0xe0507a, 0xfff1d6, 0x6b4423],
};

export function makeStruct(w, h, d, skin = 'stone', seed = 1, tint) {
  const g = new THREE.Group(), p = PAL[skin] || PAL.stone, c0 = tint || p[0];
  const top = h / 2;
  if (skin === 'cloud') {
    // a raft of puffs with a flat, readable top
    g.add(mesh(box(w * 0.96, h * 0.5, d * 0.96), M(p[0], { emissive: 0x8a9ab8 }), 0, top - h * 0.25, 0));
    const n = Math.max(6, Math.round((w + d) * 1.1));
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, r = 0.55 + hash(seed + i) * 0.5; const b = mesh(new THREE.IcosahedronGeometry(r, 1), M(p[i % 3], { emissive: 0x7a8aa8 }), Math.cos(a) * (w / 2 - 0.2), top - h * 0.5 - hash(seed + i * 3) * 0.3, Math.sin(a) * (d / 2 - 0.2)); b.scale.y = 0.7; g.add(b); }
    return g;
  }
  if (skin === 'light') {
    const m = mesh(box(w, h, d), B(p[0], { transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(m, mesh(box(w * 0.94, h * 0.3, d * 0.94), B(p[2], { transparent: true, opacity: 0.6 }), 0, top - h * 0.15, 0));
    g.userData.tick = (t) => { m.material.opacity = 0.45 + Math.sin(t * 3 + seed) * 0.1; };
    return g;
  }
  if (skin === 'mushroom') {
    const r = Math.min(w, d) / 2, cap = mesh(new THREE.SphereGeometry(r * 1.08, 12, 6, 0, 6.283, 0, Math.PI / 2), M(tint || 0xff7ad8)); cap.scale.y = Math.min(1, (h * 0.9) / r); cap.position.y = top - h * 0.9 + 0.02; g.add(cap);
    g.add(mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.8, 0.14, 12), M(0xfff1d6), 0, top - h * 0.9, 0), mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.42, 6, 8), M(0xf3ead0), 0, top - h * 0.9 - 3, 0));
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + seed, rr = r * (0.35 + (i % 2) * 0.3); const s = mesh(new THREE.IcosahedronGeometry(r * 0.13, 0), B(0xffffff), Math.cos(a) * rr, top - 0.12 - (rr / r) * h * 0.3, Math.sin(a) * rr); s.scale.y = 0.3; g.add(s); }
    return g;
  }
  // body
  g.add(mesh(box(w, h, d), M(c0)));
  const lip = M(shade(c0, 1.15)), dk = M(shade(c0, 0.72)), alt = M(p[1]);
  if (skin === 'wood' || skin === 'hay') {
    // plank deck: boards across the short side, dark beams under the rim
    const along = w >= d, n = Math.max(2, Math.round((along ? w : d) / 0.6));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, b = along ? mesh(box(w / n - 0.05, 0.08, d + 0.12), i % 2 ? alt : M(c0), u * w, top + 0.02, 0) : mesh(box(w + 0.12, 0.08, d / n - 0.05), i % 2 ? alt : M(c0), 0, top + 0.02, u * d); g.add(b); }
    g.add(mesh(box(w + 0.16, 0.2, 0.2), M(p[2]), 0, top - 0.16, d / 2), mesh(box(w + 0.16, 0.2, 0.2), M(p[2]), 0, top - 0.16, -d / 2), mesh(box(0.2, 0.2, d + 0.16), M(p[2]), w / 2, top - 0.16, 0), mesh(box(0.2, 0.2, d + 0.16), M(p[2]), -w / 2, top - 0.16, 0));
    if (h > 1.2) for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, h, 6), M(p[2]), sx * (w / 2 - 0.2), 0, sz * (d / 2 - 0.2)));
    return g;
  }
  if (skin === 'roof') {
    // overlapping tile rows and a ridge beam
    const rows = Math.max(2, Math.round(d / 0.8));
    for (let i = 0; i < rows; i++) g.add(mesh(box(w + 0.3, 0.12, d / rows + 0.1), i % 2 ? alt : M(c0), 0, top + 0.04 + (i % 2) * 0.03, (i + 0.5) / rows * d - d / 2));
    g.add(mesh(box(w + 0.4, 0.16, 0.24), M(p[2]), 0, top + 0.14, 0));
    return g;
  }
  if (skin === 'metal' || skin === 'slate') {
    g.add(mesh(box(w + 0.1, 0.12, d + 0.1), dk, 0, top - 0.02, 0), mesh(box(w - 0.3, 0.06, d - 0.3), alt, 0, top + 0.05, 0));
    const rv = M(0xd3deee); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.IcosahedronGeometry(0.07, 0), rv, sx * (w / 2 - 0.2), top + 0.08, sz * (d / 2 - 0.2)));
    if (h > 1) for (let y = -h / 2 + 0.5; y < h / 2 - 0.2; y += 1.1) g.add(mesh(box(w + 0.06, 0.1, d + 0.06), dk, 0, y, 0));
    return g;
  }
  if (skin === 'crystal' || skin === 'ingot') {
    const em = skin === 'ingot' ? 0x8a3a00 : 0x1a5a7a; g.children[0].material = M(c0, { emissive: em });
    g.add(mesh(box(w * 0.9, 0.08, d * 0.9), B(p[2], { transparent: true, opacity: 0.5 }), 0, top + 0.02, 0));
    return g;
  }
  // stone / brick / dark / moss / sand: courses of blocks, a lighter cap slab, a darker foot
  g.add(mesh(box(w + 0.24, 0.22, d + 0.24), lip, 0, top - 0.06, 0));
  if (h > 1.4) {
    g.add(mesh(box(w + 0.2, 0.3, d + 0.2), dk, 0, -h / 2 + 0.15, 0));
    const rows = Math.min(10, Math.round(h / 1.1));
    for (let r = 1; r < rows; r++) g.add(mesh(box(w + 0.05, 0.06, d + 0.05), dk, 0, -h / 2 + (r / rows) * h, 0));
    // a few proud blocks so big faces are not flat
    const n = Math.min(14, Math.round((w + d) * h * 0.08));
    for (let i = 0; i < n; i++) { const side = i % 4, u = hash(seed + i * 5) - 0.5, v = hash(seed + i * 7) - 0.5, bw = 0.7 + hash(seed + i) * 0.5; const b = side < 2 ? mesh(box(bw, 0.5, 0.12), alt, u * (w - 1), v * (h - 1), (side ? 1 : -1) * d / 2) : mesh(box(0.12, 0.5, bw), alt, (side === 2 ? 1 : -1) * w / 2, v * (h - 1), u * (d - 1)); g.add(b); }
  }
  return g;
}
