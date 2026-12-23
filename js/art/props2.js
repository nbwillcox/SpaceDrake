// Props for the "wood burns, metal gets charged" language, missions, secrets and the lost dragons.
// WOOD: warm brown planks, rope, round and soft shapes, a painted orange flame mark.
// METAL: blue-grey plates, bands and rivets, hard angular shapes, a cyan double-chevron mark.
// The marks and silhouettes carry the meaning as well as the colour.
import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o));
const B = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
const tor = (r, t, a = 5, b = 12, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
const hash = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

export const WOOD = { plank: 0xc98a4b, plank2: 0xb0763c, dark: 0x6b4423, pale: 0xdda766, rope: 0xe2cf9f, straw: 0xe8c95a, leaf: 0x4f8f3a, thorn: 0xd9c08a };
export const METAL = { plate: 0x7f8fa8, plate2: 0x66758e, dark: 0x3c4558, rivet: 0xd3deee, glow: 0x7ff0ff };

let _glow = null;
function glowTex() {
  if (_glow) return _glow;
  // a long, smooth falloff that really reaches zero, so halos have no visible rim in dark places
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.min(1, Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2)), k = (1 - r) * (1 - r), v = 255 * Math.min(1, k * k * 0.85 + k * k * k * k * 0.6), o = (j * n + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = v; }
  x.putImageData(im, 0, 0);
  return (_glow = new THREE.CanvasTexture(c));
}
export const glow = (color, scale, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity })); s.material.userData.glow = true; s.scale.setScalar(scale); return s; };

// a big wooden waterwheel: two rims, spokes and a hub, turning about the z axis (scenery; the paddles are separate platforms)
export function makeWheel(r = 5, w = 5) {
  const g = new THREE.Group(), rot = new THREE.Group(); g.add(rot);
  const dark = M(WOOD.dark), wood = M(WOOD.plank2);
  for (const z of [-w / 2, w / 2]) { rot.add(mesh(tor(r, 0.2, 6, 28), dark, 0, 0, z), mesh(tor(r * 0.55, 0.12, 5, 20), wood, 0, 0, z)); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, s = mesh(box(r * 2, 0.18, 0.18), wood, 0, 0, z); s.rotation.z = a; if (i < 4) rot.add(s); } }
  rot.add(mesh(cyl(0.45, 0.45, w + 1.6, 10).rotateX(Math.PI / 2), dark));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39, b = mesh(box(0.14, 0.5, w), wood, Math.cos(a) * r, Math.sin(a) * r, 0); b.rotation.z = a; rot.add(b); }
  g.userData.turn = (a) => { rot.rotation.z = a; };
  return g;
}

// ---- the two marks
// painted flame: an orange teardrop with a yellow heart
export function flameMark(s = 1) {
  const g = new THREE.Group();
  const a = mesh(cone(0.11 * s, 0.3 * s, 5), B(0xff7a1a), 0, 0.06 * s, 0), b = mesh(ico(0.11 * s, 0), B(0xff7a1a), 0, -0.06 * s, 0), c = mesh(cone(0.055 * s, 0.16 * s, 4), B(0xffe27a), 0, 0, 0.02 * s);
  for (const m of [a, b, c]) m.scale.z = 0.25;
  g.add(a, b, c); return g;
}
// stamped chevrons: two cyan arrowheads, the "ram this" sign
export function chargeMark(s = 1) {
  const g = new THREE.Group(), mat = B(METAL.glow);
  for (const dx of [-0.07, 0.09]) for (const sy of [-1, 1]) { const b = mesh(box(0.2 * s, 0.055 * s, 0.02), mat, dx * s, sy * 0.06 * s, 0); b.rotation.z = -sy * 0.75; g.add(b); }
  return g;
}
function rivets(g, pts, r = 0.035, mat) { mat = mat || M(METAL.rivet); for (const [x, y, z] of pts) g.add(mesh(ico(r, 0), mat, x, y, z)); }

// ================================================================ wooden breakables
// barrel: bulging staves, two rope hoops, a bung
export function makeBarrel() {
  const g = new THREE.Group(), st = M(WOOD.plank), st2 = M(WOOD.plank2), rope = M(WOOD.rope), dark = M(WOOD.dark);
  const prof = [[0.3, 0], [0.4, 0.2], [0.44, 0.5], [0.4, 0.8], [0.3, 1.0]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 10), st));
  for (let i = 0; i < 10; i += 2) { const a = (i / 10) * 6.283; g.add(mesh(box(0.04, 0.96, 0.12), st2, Math.cos(a) * 0.41, 0.5, Math.sin(a) * 0.41).rotateY(-a)); }
  for (const y of [0.24, 0.76]) g.add(mesh(tor(0.43, 0.035, 5, 12).rotateX(Math.PI / 2), rope, 0, y, 0));
  g.add(mesh(cyl(0.3, 0.3, 0.04, 10), dark, 0, 1.0, 0), mesh(cyl(0.3, 0.3, 0.04, 10), dark, 0, 0.02, 0), mesh(cyl(0.05, 0.05, 0.06, 6), dark, 0.12, 1.03, 0.08));
  const f = flameMark(1.1); f.position.set(0, 0.5, 0.455); g.add(f);
  g.rotation.y = Math.random() * 6.28;
  return g;
}
// hay bale: a fat straw roll bound with rope, loose wisps
export function makeHay() {
  const g = new THREE.Group(), straw = M(WOOD.straw), straw2 = M(0xd4b344), rope = M(WOOD.dark);
  const roll = mesh(cyl(0.52, 0.52, 1.0, 12).rotateZ(Math.PI / 2), straw, 0, 0.52, 0); g.add(roll);
  for (const x of [-0.5, 0.5]) g.add(mesh(cyl(0.46, 0.46, 0.03, 12).rotateZ(Math.PI / 2), straw2, x, 0.52, 0), mesh(tor(0.2, 0.03, 4, 10).rotateY(Math.PI / 2), straw, x * 1.03, 0.52, 0));
  for (const x of [-0.25, 0.25]) g.add(mesh(tor(0.535, 0.03, 5, 14).rotateY(Math.PI / 2), rope, x, 0.52, 0));
  for (let i = 0; i < 7; i++) { const w = mesh(cone(0.03, 0.3, 3), straw2, (hash(i) - 0.5) * 0.9, 0.95 + hash(i + 3) * 0.12, (hash(i + 7) - 0.5) * 0.5); w.rotation.set(hash(i) - 0.5, 0, hash(i + 1) - 0.5); g.add(w); }
  const f = flameMark(1.1); f.position.set(0, 0.52, 0.535); g.add(f);
  g.rotation.y = Math.random() * 6.28;
  return g;
}
// powder keg: small red barrel, rope hoops, a fuse stub that sparks when lit
export function makeKeg() {
  const g = new THREE.Group(), body = M(0xa8402e), rope = M(WOOD.rope), dark = M(0x2a2228);
  const prof = [[0.26, 0], [0.36, 0.2], [0.38, 0.42], [0.36, 0.62], [0.26, 0.8]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 9), body));
  for (const y of [0.18, 0.62]) g.add(mesh(tor(0.37, 0.03, 5, 12).rotateX(Math.PI / 2), rope, 0, y, 0));
  g.add(mesh(cyl(0.26, 0.26, 0.04, 9), dark, 0, 0.8, 0));
  const fuse = mesh(cyl(0.02, 0.02, 0.26, 4), rope, 0, 0.93, 0); fuse.rotation.z = 0.4; g.add(fuse);
  const mark = mesh(ico(0.13, 0), B(0xffd23e), 0, 0.42, 0.37); mark.scale.z = 0.2; g.add(mark, mesh(ico(0.07, 0), B(0x2a2228), 0, 0.42, 0.385));
  const spark = glow(0xffc040, 0.1, 0); spark.position.set(0.06, 1.08, 0); g.add(spark);
  g.userData.flash = (k, t) => { spark.material.opacity = k > 0 ? 0.6 + Math.sin(t * 50) * 0.4 : 0; spark.scale.setScalar(k > 0 ? 0.5 + Math.sin(t * 37) * 0.2 : 0.1); body.emissive.setRGB(k * (0.5 + Math.sin(t * 30) * 0.5) * 0.8, k * 0.1, 0); };
  return g;
}
// a fuse along the ground: pale rope that turns to ash behind a travelling spark
export function makeFuse(pts) {
  const g = new THREE.Group(), segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const m = mesh(cyl(0.045, 0.045, len, 5), M(WOOD.rope), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.06, (a[2] + b[2]) / 2);
    m.lookAt(b[0], b[1] + 0.06, b[2]); m.rotateX(Math.PI / 2); g.add(m); segs.push({ m, a, b, len });
  }
  const total = segs.reduce((s, q) => s + q.len, 0);
  const spark = glow(0xffc040, 0.9, 0); g.add(spark);
  const tip = glow(0xff9a3a, 0.7, 0.5); tip.position.set(pts[0][0], pts[0][1] + 0.25, pts[0][2]); g.add(tip);
  const knot = mesh(ico(0.11, 0), M(WOOD.rope), pts[0][0], pts[0][1] + 0.12, pts[0][2]); g.add(knot);
  g.userData.length = total;
  // u = burnt fraction 0..1 (or -1 for untouched)
  g.userData.setBurn = (u, t) => {
    tip.visible = u < 0; if (u < 0) { tip.material.opacity = 0.3 + Math.sin(t * 3) * 0.2; spark.material.opacity = 0; return; }
    let d = u * total;
    for (const q of segs) { if (d >= q.len) { q.m.material.color.setHex(0x2a2420); d -= q.len; continue; } const f = d / q.len; if (u < 1) { spark.position.set(q.a[0] + (q.b[0] - q.a[0]) * f, q.a[1] + (q.b[1] - q.a[1]) * f + 0.15, q.a[2] + (q.b[2] - q.a[2]) * f); spark.material.opacity = 0.7 + Math.sin(t * 60) * 0.3; spark.scale.setScalar(0.7 + Math.sin(t * 43) * 0.25); } d = -1; break; }
    if (u >= 1) spark.material.opacity = 0;
  };
  return g;
}

// ================================================================ metal breakables
// steel crate: riveted plates, corner guards, a banded lid, chevrons front and back
export function makeSteelCrate() {
  const g = new THREE.Group(), pl = M(METAL.plate), pl2 = M(METAL.plate2), dk = M(METAL.dark);
  g.add(mesh(box(0.92, 0.84, 0.92), pl, 0, 0.44, 0), mesh(box(1.0, 0.1, 1.0), dk, 0, 0.05, 0), mesh(box(1.0, 0.12, 1.0), dk, 0, 0.88, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(box(0.14, 0.86, 0.14), pl2, 0.44 * sx, 0.45, 0.44 * sz));
  g.add(mesh(box(0.9, 0.06, 0.9), M(0xa9b8d0), 0, 0.95, 0));   // a pale lid plate, so it reads as steel from above
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(ico(0.06, 0), M(METAL.rivet), 0.36 * sx, 1.0, 0.36 * sz));
  { const c = chargeMark(2.0); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.99, 0); g.add(c); }
  const pts = []; for (const sx of [-1, 1]) for (const y of [0.2, 0.7]) for (const sz of [-1, 1]) { pts.push([0.3 * sx, y, 0.47 * sz], [0.47 * sz, y, 0.3 * sx]); }
  rivets(g, pts, 0.032);
  for (const sz of [-1, 1]) { const c = chargeMark(1.5); c.position.set(0, 0.45, 0.475 * sz); if (sz < 0) c.rotation.y = Math.PI; g.add(c); }
  const slit = mesh(box(0.5, 0.03, 0.94), B(METAL.glow), 0, 0.82, 0); g.add(slit);
  g.userData.glowMat = pl;
  g.rotation.y = (Math.random() - 0.5) * 0.5;
  return g;
}
// iron chest: a strongbox with a domed riveted lid and a padlock; the lid flies open when rammed
export function makeIronChest() {
  const g = new THREE.Group(), pl = M(METAL.plate), pl2 = M(METAL.plate2), dk = M(METAL.dark), gold = M(0xffd23e);
  g.add(mesh(box(1.2, 0.12, 0.8), dk, 0, 0.06, 0), mesh(box(1.14, 0.46, 0.74), pl, 0, 0.34, 0));
  for (const x of [-0.42, 0, 0.42]) g.add(mesh(box(0.1, 0.5, 0.8), dk, x, 0.33, 0));
  const pts = []; for (const x of [-0.42, 0, 0.42]) for (const sz of [-1, 1]) pts.push([x, 0.2, 0.41 * sz], [x, 0.46, 0.41 * sz]); rivets(g, pts, 0.035);
  const inner = mesh(box(1.0, 0.04, 0.6), B(0xffd23e), 0, 0.57, 0); g.add(inner);
  const lid = new THREE.Group(); lid.position.set(0, 0.58, -0.37); g.add(lid);
  lid.add(mesh(new THREE.CylinderGeometry(0.39, 0.39, 1.16, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), pl2, 0, 0, 0.37));
  for (const x of [-0.42, 0, 0.42]) lid.add(mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.1, 8, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(x, 0, 0), dk, 0, 0, 0.37));
  lid.add(mesh(box(0.22, 0.24, 0.08), gold, 0, -0.02, 0.77), mesh(tor(0.08, 0.025, 4, 8, Math.PI), gold, 0, 0.12, 0.77));
  const c = chargeMark(1.6); c.position.set(0, 0.32, 0.38); g.add(c);
  const gl = glow(0xffd860, 0.1, 0); gl.position.y = 0.8; g.add(gl);
  g.userData.setOpen = (k, t) => { const e = 1 - Math.pow(1 - k, 3); lid.rotation.x = -(2.0 * e + (k < 1 ? Math.sin(k * Math.PI) * 0.15 : Math.sin(t * 5) * 0.02)); gl.material.opacity = Math.min(0.9, k * 1.2); gl.scale.setScalar(0.5 + e * 2.4); };
  g.userData.shimmer = (t) => { gl.material.opacity = 0.1 + Math.sin(t * 2.4) * 0.05; gl.scale.setScalar(1.2); };
  g.userData.glowMat = pl;
  return g;
}

// ================================================================ blockers (built along x, `w` wide, `h` tall, `d` thick)
function oriented(w, d) { const g = new THREE.Group(), root = new THREE.Group(); g.add(root); const along = w >= d; if (!along) root.rotation.y = Math.PI / 2; return { g, root, span: along ? w : d, thick: along ? d : w }; }
// wood: plank wall, thorn thicket, braced door, log dam
export function makeWoodWall(w, h, d, skin = 'plank') {
  const { g, root, span, thick } = oriented(w, d);
  const pk = [M(WOOD.plank), M(WOOD.plank2), M(WOOD.pale)], dark = M(WOOD.dark), rope = M(WOOD.rope);
  if (skin === 'thicket') {
    // a tangle of dark stems with pale thorns and a few leaves; no straight line anywhere
    const stem = M(0x6f4a2a), stem2 = M(0x85592f), thorn = M(WOOD.thorn), leaf = M(WOOD.leaf);
    const n = Math.max(6, Math.round(span * 2.2));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5, hh = h * (0.6 + 0.4 * hash(i)), r = 0.45 + 0.25 * hash(i + 9);
      const b = mesh(ico(r, 0), i % 2 ? stem : stem2, u * span + (hash(i + 2) - 0.5) * 0.3, hh * (0.3 + 0.5 * hash(i + 4)), (hash(i + 5) - 0.5) * thick * 0.7); b.scale.set(1.1, 1.3, 1.1); b.rotation.set(hash(i) * 3, hash(i + 1) * 3, 0); root.add(b);
      for (let k = 0; k < 5; k++) { const a = hash(i * 7 + k) * 6.283, e = (hash(i * 3 + k) - 0.3) * 2, t = mesh(cone(0.06, 0.42, 4), thorn, b.position.x + Math.cos(a) * r * Math.cos(e), b.position.y + Math.sin(e) * r * 1.1, b.position.z + Math.sin(a) * r * Math.cos(e)); t.lookAt(b.position.x + Math.cos(a) * 3 * Math.cos(e), b.position.y + Math.sin(e) * 3, b.position.z + Math.sin(a) * 3 * Math.cos(e)); t.rotateX(Math.PI / 2); root.add(t); }
      if (i % 2 === 0) { const l = mesh(ico(0.16, 0), leaf, b.position.x, b.position.y + r * 0.9, b.position.z + 0.2); l.scale.set(1.3, 0.4, 1); root.add(l); }
    }
    for (let i = 0; i < Math.round(span * 0.8); i++) { const s = mesh(cyl(0.05, 0.07, h * 1.1, 5), stem, (hash(i + 30) - 0.5) * span * 0.9, h * 0.5, (hash(i + 31) - 0.5) * thick * 0.5); s.rotation.z = (hash(i + 32) - 0.5) * 0.9; s.rotation.x = (hash(i + 33) - 0.5) * 0.6; root.add(s); }
    for (const s of [1, -1]) { const f = flameMark(1.5); f.position.set(0, h * 0.5, s * (thick * 0.5 + 0.35)); root.add(f); }
    return g;
  }
  if (skin === 'dam') {
    // stacked logs with sawn pale ends, lashed with rope
    const rows = Math.max(2, Math.round(h / 0.62));
    for (let r = 0; r < rows; r++) { const y = 0.3 + r * (h / rows), lg = mesh(cyl(0.3, 0.3, span + 0.3 * (r % 2), 8).rotateZ(Math.PI / 2), r % 2 ? M(0x8e5e36) : M(0x7a4f2e), (r % 2 ? 0.12 : -0.1), y, (r % 2 ? 0.06 : -0.06)); root.add(lg); for (const sx of [-1, 1]) root.add(mesh(cyl(0.27, 0.27, 0.04, 8).rotateZ(Math.PI / 2), M(WOOD.pale), lg.position.x + sx * (span / 2 + 0.15 * (r % 2) + 0.01), y, lg.position.z)); }
    for (const x of [-span * 0.3, span * 0.3]) { root.add(mesh(cyl(0.12, 0.14, h + 0.5, 6), dark, x, h / 2 + 0.2, thick * 0.5 + 0.22), mesh(cyl(0.12, 0.14, h + 0.5, 6), dark, x, h / 2 + 0.2, -thick * 0.5 - 0.22)); root.add(mesh(tor(0.38, 0.04, 4, 10).rotateY(Math.PI / 2), rope, x, h * 0.6, 0)); }
    for (const s of [1, -1]) { const f = flameMark(1.5); f.position.set(0, h * 0.5, s * (thick * 0.5 + 0.34)); root.add(f); }
    return g;
  }
  // plank wall / door: upright boards of uneven height, cross braces, rope lashings at the posts
  const n = Math.max(3, Math.round(span / 0.42)), bw = span / n;
  for (let i = 0; i < n; i++) { const hh = skin === 'door' ? h : h * (0.86 + 0.14 * hash(i + 3)), b = mesh(box(bw - 0.04, hh, thick * 0.45), pk[i % 3], -span / 2 + bw * (i + 0.5), hh / 2, 0); b.rotation.z = (hash(i) - 0.5) * 0.03; root.add(b); if (skin !== 'door') root.add(mesh(cone(bw * 0.5, 0.22, 4).rotateY(Math.PI / 4), pk[i % 3], b.position.x, hh + 0.1, 0)); }
  for (const s of [1, -1]) {
    const z = s * thick * 0.28;
    for (const y of [h * 0.25, h * 0.75]) root.add(mesh(box(span, 0.16, 0.08), dark, 0, y, z));
    const br = mesh(box(Math.hypot(span, h * 0.5), 0.14, 0.07), dark, 0, h * 0.5, z); br.rotation.z = Math.atan2(h * 0.5, span) * s; root.add(br);
    const f = flameMark(1.6); f.position.set(0, h * 0.5, s * (thick * 0.3 + 0.08)); root.add(f);
  }
  for (const sx of [-1, 1]) { root.add(mesh(cyl(0.16, 0.19, h + 0.5, 7), dark, sx * (span / 2 + 0.1), (h + 0.5) / 2, 0)); for (const y of [h * 0.25, h * 0.75]) root.add(mesh(tor(0.2, 0.045, 4, 10).rotateX(Math.PI / 2), rope, sx * (span / 2 + 0.1), y, 0)); root.add(mesh(ico(0.2, 0), M(WOOD.pale), sx * (span / 2 + 0.1), h + 0.55, 0)); }
  if (skin === 'door') { root.add(mesh(tor(0.16, 0.035, 4, 10), rope, span * 0.28, h * 0.5, thick * 0.3 + 0.06), mesh(box(span + 0.6, 0.3, thick + 0.3), dark, 0, h + 0.15, 0)); }
  return g;
}
// metal: barred grate or a bolted plate door, set in a heavy riveted frame
export function makeMetalWall(w, h, d, skin = 'grate') {
  const { g, root, span, thick } = oriented(w, d);
  const pl = M(METAL.plate), pl2 = M(METAL.plate2), dk = M(METAL.dark), rv = M(METAL.rivet);
  for (const sx of [-1, 1]) { root.add(mesh(box(0.42, h + 0.4, thick + 0.3), dk, sx * (span / 2 + 0.05), (h + 0.4) / 2, 0)); const pts = []; for (let y = 0.3; y < h; y += 0.6) for (const sz of [-1, 1]) pts.push([sx * (span / 2 + 0.05), y, sz * (thick / 2 + 0.16)]); rivets(root, pts, 0.05, rv); }
  root.add(mesh(box(span + 0.5, 0.36, thick + 0.34), dk, 0, h + 0.3, 0), mesh(box(span + 0.2, 0.16, thick + 0.2), dk, 0, 0.08, 0));
  if (skin === 'door') {
    root.add(mesh(box(span - 0.3, h, thick * 0.5), pl, 0, h / 2 + 0.1, 0));
    for (const y of [h * 0.2, h * 0.5, h * 0.8]) { root.add(mesh(box(span - 0.26, 0.2, thick * 0.5 + 0.1), pl2, 0, y + 0.1, 0)); const pts = []; for (let x = -span / 2 + 0.4; x < span / 2 - 0.2; x += 0.5) for (const sz of [-1, 1]) pts.push([x, y + 0.1, sz * (thick * 0.25 + 0.06)]); rivets(root, pts, 0.055, rv); }
  } else {
    const bars = Math.max(4, Math.round((span - 0.4) / 0.38));
    for (let i = 0; i <= bars; i++) { const x = (i / bars - 0.5) * (span - 0.5); root.add(mesh(box(0.11, h, 0.11), pl, x, h / 2 + 0.1, 0).rotateY(Math.PI / 4)); }
    for (const y of [h * 0.3, h * 0.7]) root.add(mesh(box(span - 0.3, 0.14, 0.2), pl2, 0, y + 0.1, 0));
  }
  const plate = mesh(box(1.0, 0.7, thick * 0.5 + 0.16), dk, 0, h * 0.5 + 0.1, 0); root.add(plate);
  for (const s of [1, -1]) { const c = chargeMark(2.4); c.position.set(0, h * 0.5 + 0.1, s * (thick * 0.25 + 0.1)); if (s < 0) c.rotation.y = Math.PI; root.add(c); }
  g.userData.glowMat = pl;
  return g;
}
// stone: a heap of boulders with a scorched seam (only a keg shifts it)
export function makeRubble(w, h, d) {
  const { g, root, span, thick } = oriented(w, d), st = [M(0x8e8480), M(0x9a908a), M(0x7f7672)];
  const n = Math.max(6, Math.round(span * 2));
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, lay = i % 3, r = 0.55 + 0.3 * hash(i); const b = mesh(ico(r, 0), st[i % 3], u * span, r * 0.7 + lay * h * 0.3, (hash(i + 4) - 0.5) * thick * 0.5); b.scale.set(1.2, 0.9 + hash(i + 2) * 0.4, 1.1); b.rotation.set(hash(i) * 3, hash(i + 1) * 3, hash(i + 2) * 3); root.add(b); }
  for (const s of [1, -1]) { const m = mesh(ico(0.2, 0), B(0x2a2228), 0, h * 0.45, s * (thick * 0.5 + 0.5)); m.scale.set(1, 1, 0.2); root.add(m, mesh(ico(0.1, 0), B(0xffd23e), 0, h * 0.45, s * (thick * 0.5 + 0.52))); }
  return g;
}

// ================================================================ triggers
// rope tie: a knot of rope on a wooden post, with the taut line running up and away (burn it)
export function makeRopeTie(dx = 0, dz = -1, len = 4) {
  const g = new THREE.Group(), dark = M(WOOD.dark), rope = M(WOOD.rope);
  g.add(mesh(cyl(0.16, 0.2, 1.3, 7), dark, 0, 0.65, 0), mesh(ico(0.2, 0), M(WOOD.pale), 0, 1.35, 0));
  const coil = new THREE.Group(); coil.position.y = 0.9; g.add(coil);
  for (let i = 0; i < 4; i++) coil.add(mesh(tor(0.21, 0.05, 5, 12).rotateX(Math.PI / 2), rope, 0, i * 0.09 - 0.14, 0));
  coil.add(mesh(ico(0.12, 0), rope, 0.22, 0.05, 0));
  const line = mesh(cyl(0.035, 0.035, len, 5), rope, dx * len * 0.5 * 0.8, 0.95 + len * 0.3, dz * len * 0.5 * 0.8);
  line.lookAt(dx * len, 0.95 + len * 0.6, dz * len); line.rotateX(Math.PI / 2); g.add(line);
  const f = flameMark(1.5); f.position.set(0, 0.45, 0.2); g.add(f);
  const hint = glow(0xff9a4a, 1.3, 0.3); hint.position.y = 0.95; g.add(hint);
  g.userData.burnParts = [coil, line];
  g.userData.tick = (t, burnt) => { hint.visible = !burnt; hint.material.opacity = 0.2 + Math.sin(t * 2.5) * 0.15; };
  g.userData.setBurnt = () => { coil.visible = false; line.visible = false; f.visible = false; };
  return g;
}
// lever: a riveted floor plate with a heavy arm and ball handle; ram it and it slams over
export function makeLever(skin = 'lever') {
  const g = new THREE.Group(), pl = M(METAL.plate), dk = M(METAL.dark), rv = M(METAL.rivet);
  g.add(mesh(box(1.5, 0.14, 1.1), dk, 0, 0.07, 0), mesh(box(1.2, 0.5, 0.5), pl, 0, 0.38, 0));
  rivets(g, [[-0.62, 0.15, 0.42], [0.62, 0.15, 0.42], [-0.62, 0.15, -0.42], [0.62, 0.15, -0.42], [-0.45, 0.45, 0.26], [0.45, 0.45, 0.26]], 0.05, rv);
  const arm = new THREE.Group(); arm.position.y = 0.5; g.add(arm);
  if (skin === 'vane') { arm.add(mesh(cyl(0.07, 0.09, 2.6, 6), dk, 0, 1.3, 0), mesh(box(1.5, 0.5, 0.06), pl, 0.2, 2.35, 0), mesh(cone(0.3, 0.6, 4).rotateZ(-Math.PI / 2), pl, 1.15, 2.35, 0)); }
  else if (skin === 'mirror') { arm.add(mesh(cyl(0.07, 0.09, 1.3, 6), dk, 0, 0.65, 0), mesh(box(1.1, 1.1, 0.08), pl, 0, 1.75, 0), mesh(box(0.92, 0.92, 0.1), B(0xcfefff), 0, 1.75, 0.02)); }
  else { arm.add(mesh(cyl(0.07, 0.09, 1.25, 6), dk, 0, 0.62, 0), mesh(ico(0.2, 1), B(METAL.glow), 0, 1.3, 0)); arm.rotation.z = 0.6; }
  for (const s of [1, -1]) { const c = chargeMark(1.6); c.position.set(0, 0.38, s * 0.26); if (s < 0) c.rotation.y = Math.PI; g.add(c); }
  const hint = glow(METAL.glow, 1.4, 0.3); hint.position.y = 1.5; g.add(hint);
  g.userData.setOn = (k) => { if (skin === 'lever') arm.rotation.z = 0.6 - 1.2 * k; else arm.rotation.y = k * Math.PI / 2; hint.visible = k < 1; };
  g.userData.tick = (t) => { hint.material.opacity = 0.2 + Math.sin(t * 2.5) * 0.15; };
  g.userData.glowMat = pl;
  return g;
}
// bell: a steel bell under an iron arch. Ram it: it swings and rings (or, for alarm bells, cracks and drops)
export function makeBell() {
  const g = new THREE.Group(), pl = M(METAL.plate), dk = M(METAL.dark), rv = M(METAL.rivet);
  for (const sx of [-1, 1]) { g.add(mesh(box(0.22, 2.5, 0.22), dk, sx * 0.75, 1.25, 0), mesh(box(0.5, 0.16, 0.5), dk, sx * 0.75, 0.08, 0)); rivets(g, [[sx * 0.75, 0.6, 0.12], [sx * 0.75, 1.4, 0.12], [sx * 0.75, 2.2, 0.12]], 0.045, rv); }
  g.add(mesh(box(1.9, 0.24, 0.3), dk, 0, 2.55, 0));
  const sw = new THREE.Group(); sw.position.y = 2.42; g.add(sw);
  const prof = [[0.12, 0], [0.2, -0.1], [0.3, -0.45], [0.42, -0.78], [0.5, -0.86], [0.44, -0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  sw.add(mesh(new THREE.LatheGeometry(prof, 10), pl), mesh(tor(0.47, 0.04, 5, 14).rotateX(Math.PI / 2), M(0xffd23e), 0, -0.84, 0), mesh(ico(0.1, 0), dk, 0, -0.92, 0), mesh(cyl(0.05, 0.05, 0.2, 5), dk, 0, 0.06, 0));
  const c = chargeMark(1.6); c.position.set(0, -0.5, 0.36); sw.add(c);
  const hint = glow(METAL.glow, 1.5, 0.3); hint.position.y = 1.9; g.add(hint);
  let rung = -9, dead = false;
  g.userData.ring = (t) => { rung = t; };
  g.userData.setDone = () => { dead = true; hint.visible = false; };
  g.userData.tick = (t) => { const k = Math.max(0, 1 - (t - rung) / 2.2); sw.rotation.z = Math.sin((t - rung) * 9) * 0.5 * k; if (!dead) hint.material.opacity = 0.2 + Math.sin(t * 2.5) * 0.15; };
  g.userData.glowMat = pl;
  return g;
}
// cage: steel bars under a riveted dome; the bars burst apart when rammed
export function makeCage(r = 1.1, h = 1.9) {
  const g = new THREE.Group(), pl = M(METAL.plate), dk = M(METAL.dark), rv = M(METAL.rivet);
  g.add(mesh(cyl(r + 0.12, r + 0.2, 0.2, 10), dk, 0, 0.1, 0));
  const bars = new THREE.Group(); g.add(bars); const list = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, b = mesh(box(0.09, h, 0.09), pl, Math.cos(a) * r, h / 2 + 0.2, Math.sin(a) * r); bars.add(b); list.push({ b, a }); }
  for (const y of [0.7, 1.35]) bars.add(mesh(tor(r, 0.05, 4, 14).rotateX(Math.PI / 2), dk, 0, y, 0));
  const top = mesh(new THREE.SphereGeometry(r + 0.1, 10, 5, 0, 6.283, 0, Math.PI / 2), dk, 0, h + 0.2, 0); top.scale.y = 0.5; bars.add(top);
  bars.add(mesh(tor(0.18, 0.05, 4, 8), dk, 0, h + 0.2 + (r + 0.1) * 0.5 + 0.14, 0));
  const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; pts.push([Math.cos(a) * (r + 0.15), 0.2, Math.sin(a) * (r + 0.15)]); } rivets(g, pts, 0.05, rv);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3, c = chargeMark(1.5); c.position.set(Math.cos(a) * (r + 0.06), 1.0, Math.sin(a) * (r + 0.06)); c.rotation.y = Math.PI / 2 - a; bars.add(c); }
  let open = -1;
  g.userData.open = (t) => { open = t; };
  g.userData.tick = (t) => { if (open < 0) return; const k = Math.min(1, (t - open) / 0.5); for (const q of list) { q.b.position.set(Math.cos(q.a) * (r + k * 2.2), h / 2 + 0.2 + Math.sin(k * Math.PI) * 0.8 - k * 0.9, Math.sin(q.a) * (r + k * 2.2)); q.b.rotation.z = k * 2 * Math.cos(q.a); q.b.rotation.x = k * 2 * Math.sin(q.a); } top.position.y = h + 0.2 + k * 3; top.material.transparent = true; top.material.opacity = 1 - k; if (k >= 1) bars.visible = false; };
  g.userData.glowMat = pl;
  return g;
}
// an anvil weight hung from a wooden gallows; when its rope burns it drops straight down
export function makeWeight(h = 5) {
  const g = new THREE.Group(), dark = M(WOOD.dark), wood = M(WOOD.plank), rope = M(WOOD.rope), pl = M(METAL.plate), dk = M(METAL.dark);
  g.add(mesh(cyl(0.2, 0.26, h + 1.2, 7), dark, -1.6, (h + 1.2) / 2, 0), mesh(box(2.4, 0.26, 0.26), wood, -0.5, h + 1.0, 0));
  const br = mesh(box(1.5, 0.16, 0.16), dark, -1.1, h + 0.45, 0); br.rotation.z = 0.8; g.add(br);
  const line = mesh(cyl(0.035, 0.035, 1.0, 5), rope, 0.5, h + 0.45, 0); g.add(line);
  const w = new THREE.Group(); w.position.set(0.5, h - 0.2, 0); g.add(w);
  w.add(mesh(box(1.3, 0.5, 0.8), pl, 0, 0, 0), mesh(box(0.8, 0.34, 0.6), dk, 0, -0.4, 0), mesh(box(1.1, 0.24, 0.9), pl, 0, -0.68, 0), mesh(tor(0.14, 0.04, 4, 8), dk, 0, 0.36, 0));
  w.add(mesh(cone(0.26, 0.5, 4).rotateZ(-Math.PI / 2), pl, 0.85, 0.05, 0));
  rivets(w, [[-0.5, 0.1, 0.41], [0.5, 0.1, 0.41], [-0.5, 0.1, -0.41], [0.5, 0.1, -0.41]], 0.05);
  g.userData.drop = (k) => { w.position.y = (h - 0.2) * (1 - k * k) + 0.8 * k * k; line.visible = k <= 0; };
  return g;
}

// ================================================================ missions
// a Bramblekin: round, fuzzy, leaf-capped villager holding a signboard. The bubble shows "!" (has a job) or a tick (done).
function bubbleTex(ch, color) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = 'rgba(12,18,40,.85)'; x.beginPath(); x.arc(48, 44, 38, 0, 7); x.fill(); x.strokeStyle = color; x.lineWidth = 6; x.stroke(); x.fillStyle = color; x.font = 'bold 60px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 48, 48); return new THREE.CanvasTexture(c); }
let _bub = null;
export function makeGiver(color = 0xf2a65a) {
  const g = new THREE.Group(), fur = M(color), fur2 = M(new THREE.Color(color).multiplyScalar(0.8).getHex()), leaf = M(0x4fae5a), wood = M(WOOD.plank), dark = M(WOOD.dark);
  const body = new THREE.Group(); g.add(body);
  const b = mesh(ico(0.42, 1), fur, 0, 0.48, 0); b.scale.set(1, 1.08, 0.95); body.add(b);
  body.add(mesh(ico(0.26, 1), M(0xfff1d6), 0, 0.4, 0.26));
  for (const s of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(0.085, 8, 6), B(0xffffff), 0.15 * s, 0.62, 0.34), mesh(new THREE.SphereGeometry(0.045, 6, 5), B(0x1a1a2a), 0.155 * s, 0.62, 0.41), mesh(ico(0.1, 0), fur2, 0.36 * s, 0.4, 0.1), mesh(ico(0.11, 0), fur2, 0.18 * s, 0.07, 0.08)); const e = mesh(cone(0.09, 0.26, 4), fur2, 0.26 * s, 0.9, -0.02); e.rotation.z = -0.5 * s; body.add(e); }
  body.add(mesh(ico(0.05, 0), B(0x3a2a1a), 0, 0.52, 0.42));
  const cap = mesh(cone(0.34, 0.36, 6), leaf, 0, 1.02, 0); cap.rotation.z = 0.15; body.add(cap, mesh(cyl(0.02, 0.02, 0.16, 4), M(0x3b7a3a), 0.04, 1.24, 0));
  g.add(mesh(cyl(0.05, 0.06, 1.7, 5), dark, 0.62, 0.85, 0.1), mesh(box(0.9, 0.55, 0.07), wood, 0.62, 1.5, 0.12), mesh(box(0.96, 0.08, 0.1), dark, 0.62, 1.8, 0.12));
  _bub = _bub || { a: bubbleTex('!', '#ffd23e'), d: bubbleTex('✓', '#7fff9a'), g: bubbleTex('…', '#7ff0ff') };
  const sm = new THREE.SpriteMaterial({ map: _bub.a, transparent: true, depthWrite: false }), spr = new THREE.Sprite(sm); spr.scale.setScalar(0.9); spr.position.set(0, 2.1, 0); g.add(spr);
  const halo = glow(0xffd23e, 2.2, 0.3); halo.position.y = 2.1; g.add(halo);
  // state: 0 has a job, 1 job running, 2 done
  g.userData.tick = (t, state) => { body.position.y = Math.abs(Math.sin(t * (state === 1 ? 6 : 3))) * (state === 2 ? 0.05 : 0.12); spr.position.y = 2.1 + Math.sin(t * 3) * 0.08; sm.map = state === 2 ? _bub.d : state === 1 ? _bub.g : _bub.a; halo.material.color.setHex(state === 2 ? 0x7fff9a : state === 1 ? 0x7ff0ff : 0xffd23e); halo.material.opacity = state === 2 ? 0.12 : 0.25 + Math.sin(t * 4) * 0.1; };
  return g;
}
// a Wooly: a small cloud of fleece on four stubby legs, dark face, floppy ears
export function makeWooly() {
  const g = new THREE.Group(), fl = M(0xfdf8ee), fl2 = M(0xe9e0d0), face = M(0x4a3c44);
  const body = new THREE.Group(); g.add(body);
  for (const [x, y, z, r] of [[0, 0.5, 0, 0.36], [0.2, 0.56, 0.12, 0.24], [-0.2, 0.56, 0.1, 0.24], [0, 0.62, -0.22, 0.27], [0.16, 0.46, -0.2, 0.22], [-0.16, 0.46, -0.2, 0.22], [0, 0.74, 0.02, 0.22]]) body.add(mesh(ico(r, 1), r > 0.25 ? fl : fl2, x, y, z));
  const head = mesh(ico(0.17, 1), face, 0, 0.56, 0.38); head.scale.set(0.9, 1, 1.1); body.add(head, mesh(ico(0.13, 0), fl, 0, 0.72, 0.3));
  for (const s of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(0.045, 6, 5), B(0xffffff), 0.08 * s, 0.6, 0.52), mesh(new THREE.SphereGeometry(0.022, 5, 4), B(0x111118), 0.08 * s, 0.6, 0.56)); const e = mesh(ico(0.07, 0), face, 0.19 * s, 0.6, 0.34); e.scale.set(1.5, 0.5, 0.8); body.add(e); }
  const legs = []; for (const [x, z] of [[-0.16, 0.16], [0.16, 0.16], [-0.16, -0.16], [0.16, -0.16]]) { const l = mesh(cyl(0.05, 0.05, 0.26, 5), face, x, 0.13, z); g.add(l); legs.push(l); }
  g.userData.body = body; g.userData.legs = legs;
  return g;
}
// low wooden pen: a ring of fence with a gap, and a signboard arrow
export function makePen(r = 5, gapAng = 0) {
  const g = new THREE.Group(), wood = M(WOOD.plank), dark = M(WOOD.dark), n = Math.round(r * 2.2);
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; if (Math.abs(Math.atan2(Math.sin(a - gapAng), Math.cos(a - gapAng))) < 0.42) continue; const x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(mesh(cyl(0.09, 0.11, 1.0, 5), dark, x, 0.5, z)); const b = mesh(box(r * 6.283 / n + 0.1, 0.12, 0.06), wood, x, 0.72, z); b.rotation.y = -a + Math.PI / 2; const b2 = mesh(box(r * 6.283 / n + 0.1, 0.12, 0.06), wood, x, 0.38, z); b2.rotation.y = b.rotation.y; g.add(b, b2); }
  const ring = mesh(new THREE.RingGeometry(r - 0.5, r - 0.2, 40).rotateX(-Math.PI / 2), B(0x7fff9a, { transparent: true, opacity: 0.25, depthWrite: false }), 0, 0.06, 0); g.add(ring);
  g.userData.tick = (t) => { ring.material.opacity = 0.18 + Math.sin(t * 2) * 0.08; };
  return g;
}
// mission pickups: a brass gear, a toy ball, a sack of goods
export function makePart(kind = 'gear') {
  const g = new THREE.Group(), spin = new THREE.Group(); spin.position.y = 0.9; g.add(spin);
  if (kind === 'toy') { spin.add(mesh(ico(0.3, 1), B(0xff5a8f)), mesh(tor(0.3, 0.05, 5, 14), B(0xffffff)), mesh(tor(0.3, 0.05, 5, 14).rotateY(Math.PI / 2), B(0x7ff0ff))); }
  else if (kind === 'goods') { const s = mesh(ico(0.32, 1), M(0xc9a55c)); s.scale.set(1, 1.1, 1); spin.add(s, mesh(cone(0.1, 0.22, 5), M(0xa8863f), 0, 0.4, 0), mesh(tor(0.1, 0.03, 4, 8).rotateX(Math.PI / 2), M(WOOD.rope), 0, 0.3, 0)); }
  else { const br = B(0xffc23e); spin.add(mesh(cyl(0.3, 0.3, 0.1, 12).rotateX(Math.PI / 2), br), mesh(cyl(0.1, 0.1, 0.14, 8).rotateX(Math.PI / 2), B(0x8a5a1a))); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, t = mesh(box(0.12, 0.14, 0.1), br, Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0); t.rotation.z = a; spin.add(t); } }
  const halo = glow(kind === 'toy' ? 0xff8ab0 : 0xffd860, 2.0, 0.5); halo.position.y = 0.9; g.add(halo);
  const beam = mesh(cyl(0.06, 0.14, 3, 6, 1, true), B(0xffe9a8, { transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 2.4, 0); g.add(beam);
  g.userData.tick = (t) => { spin.rotation.y = t * 2; spin.position.y = 0.9 + Math.sin(t * 2.5) * 0.12; halo.material.opacity = 0.4 + Math.sin(t * 4) * 0.12; };
  return g;
}
// a course ring: stands in the air on nothing, bright when it is the next one
export function makeCourseRing(r = 1.5) {
  const g = new THREE.Group(), mat = B(0x7ff0ff), t1 = mesh(tor(r, 0.13, 6, 28), mat); g.add(t1);
  const disc = mesh(new THREE.CircleGeometry(r, 24), B(0x7ff0ff, { transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })); g.add(disc);
  const halo = glow(0x7ff0ff, r * 3, 0.25); g.add(halo);
  // state: 0 waiting, 1 next, 2 taken
  g.userData.tick = (t, state) => { const c = state === 2 ? 0xffd23e : state === 1 ? 0x9fffe0 : 0x4f8fb0; mat.color.setHex(c); disc.material.color.setHex(c); halo.material.color.setHex(c); const p = state === 1 ? 1 + Math.sin(t * 6) * 0.08 : 1; t1.scale.setScalar(p); disc.material.opacity = state === 1 ? 0.16 : 0.05; halo.material.opacity = state === 1 ? 0.4 : state === 2 ? 0.2 : 0.08; g.visible = !(state === 2 && Math.sin(t * 20) > 2); };
  return g;
}
// market stall: plank counter under a striped awning; a ribbon appears when its goods are back
export function makeStall(color = 0xe0507a) {
  const g = new THREE.Group(), wood = M(WOOD.plank), dark = M(WOOD.dark), cloth = M(color), cloth2 = M(0xfff1d6);
  g.add(mesh(box(2.2, 0.9, 1.0), wood, 0, 0.45, 0), mesh(box(2.4, 0.1, 1.2), dark, 0, 0.95, 0));
  for (const sx of [-1, 1]) g.add(mesh(cyl(0.06, 0.06, 2.3, 5), dark, sx * 1.1, 1.15, -0.5), mesh(cyl(0.06, 0.06, 2.0, 5), dark, sx * 1.1, 1.0, 0.55));
  for (let i = 0; i < 6; i++) { const s = mesh(box(0.4, 0.06, 1.5), i % 2 ? cloth : cloth2, -1.0 + i * 0.4, 2.15, 0.02); s.rotation.x = 0.25; g.add(s); }
  const tick = glow(0x7fff9a, 1.6, 0); tick.position.y = 1.5; g.add(tick);
  const want = glow(0xffd23e, 1.4, 0.3); want.position.y = 1.4; g.add(want);
  const goods = makePart('goods'); goods.scale.setScalar(0.7); goods.position.set(0, 0.5, 0); goods.visible = false; g.add(goods);
  g.userData.tick = (t, done) => { tick.material.opacity = done ? 0.5 + Math.sin(t * 3) * 0.1 : 0; want.visible = !done; want.material.opacity = 0.2 + Math.sin(t * 3) * 0.12; goods.visible = done; if (done) goods.userData.tick(t); };
  return g;
}
// the rival: Zip, a cheeky swift with a red scarf
export function makeRival() {
  const g = new THREE.Group(), body = M(0x3a4a8a), belly = M(0xf4f0e0), scarf = M(0xe0403a), beak = M(0xffb23e);
  const b = mesh(ico(0.32, 1), body, 0, 0, 0); b.scale.set(0.8, 0.8, 1.4); g.add(b, mesh(ico(0.24, 1), belly, 0, -0.08, 0.08), mesh(ico(0.2, 1), body, 0, 0.14, 0.4));
  const bk = mesh(cone(0.06, 0.24, 4).rotateX(Math.PI / 2), beak, 0, 0.12, 0.64); g.add(bk);
  for (const s of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.05, 6, 5), B(0xffffff), 0.1 * s, 0.2, 0.52), mesh(new THREE.SphereGeometry(0.025, 5, 4), B(0x111118), 0.105 * s, 0.2, 0.56));
  g.add(mesh(tor(0.2, 0.05, 4, 10).rotateX(Math.PI / 2), scarf, 0, 0.02, 0.3)); const tail = mesh(box(0.1, 0.03, 0.5), scarf, 0.12, 0.02, 0.0); g.add(tail);
  const wg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 1.1, 0.05, -0.1, 0, 0, -0.3, 0, 0, -0.3, 1.1, 0.05, -0.1, 0.5, 0, -0.5], 3)); wg.computeVertexNormals();
  const wm = M(0x2c3a70, { side: THREE.DoubleSide }), wl = new THREE.Group(), wr = new THREE.Group(); wl.add(new THREE.Mesh(wg, wm)); const mw = new THREE.Mesh(wg, wm); mw.scale.x = -1; wr.add(mw); g.add(wl, wr);
  for (const s of [-1, 1]) { const f = mesh(cone(0.08, 0.5, 3).rotateX(-Math.PI / 2), body, 0.08 * s, 0, -0.6); g.add(f); }
  g.userData.tick = (t, moving) => { const f = Math.sin(t * (moving ? 18 : 6)) * (moving ? 0.7 : 0.25); wl.rotation.z = f; wr.rotation.z = -f; tail.rotation.y = Math.sin(t * 9) * 0.3; };
  return g;
}

// ================================================================ puzzle links and secrets
// A trail of rune studs along the ground from a trigger to what it opens. Dull until the trigger fires.
export function makeLinkTrail(pts) {
  const g = new THREE.Group(), mat = B(0x4a5a78), geo = new THREE.CylinderGeometry(0.16, 0.2, 0.07, 6);
  const im = new THREE.InstancedMesh(geo, mat, pts.length), m = new THREE.Matrix4();
  pts.forEach((p, i) => { m.makeTranslation(p[0], p[1] + 0.05, p[2]); im.setMatrixAt(i, m); });
  im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im);
  const glows = []; for (let i = 0; i < pts.length; i += 3) { const s = glow(0x7ff0ff, 0.9, 0); s.position.set(pts[i][0], pts[i][1] + 0.25, pts[i][2]); g.add(s); glows.push(s); }
  let lit = false, at = 0;
  g.userData.setLit = (t) => { if (!lit) { lit = true; at = t; mat.color.setHex(0x7ff0ff); } };
  g.userData.tick = (t) => { if (!lit) return; glows.forEach((s, i) => { const k = Math.min(1, Math.max(0, (t - at) * 6 - i * 0.6)); s.material.opacity = k * (0.35 + Math.sin(t * 3 - i * 0.7) * 0.2); }); };
  return g;
}
// the faint sparkle that marks a secret from a fair distance
export function makeSparkle(color = 0xfff2b0) {
  const g = new THREE.Group(), list = [];
  for (let i = 0; i < 5; i++) { const s = glow(color, 0.3, 0); g.add(s); list.push({ s, o: i / 5, a: i * 2.4 }); }
  g.userData.tick = (t) => { for (const q of list) { const f = (t * 0.45 + q.o) % 1; q.s.position.set(Math.cos(q.a + t * 0.6) * 0.5, 0.3 + f * 1.5, Math.sin(q.a + t * 0.6) * 0.5); q.s.material.opacity = Math.sin(f * Math.PI) * 0.8; q.s.scale.setScalar(0.18 + Math.sin(f * Math.PI) * 0.22); } };
  return g;
}

// ================================================================ platforms with a job
// chevrons sliding along a conveyor's surface
export function makeConveyorArrows(w, d, vx, vz) {
  const g = new THREE.Group(), along = Math.abs(vx) >= Math.abs(vz), len = along ? w : d, wid = along ? d : w, dir = along ? Math.sign(vx) : Math.sign(vz), mat = B(0xffc23e), list = [];
  const n = Math.max(2, Math.round(len / 1.6));
  for (let i = 0; i < n; i++) { const a = new THREE.Group(); for (const s of [-1, 1]) { const b = mesh(box(wid * 0.34, 0.03, 0.16), mat, s * wid * 0.13, 0, 0); b.rotation.y = s * 0.7 * dir; a.add(b); } if (!along) a.rotation.y = 0; else a.rotation.y = Math.PI / 2; g.add(a); list.push(a); }
  const sp = Math.hypot(vx, vz);
  g.userData.tick = (t) => { list.forEach((a, i) => { const f = ((t * sp / len + i / n) % 1 + 1) % 1, p = (f - 0.5) * len * dir; if (along) a.position.set(p, 0.02, 0); else a.position.set(0, 0.02, p); }); };
  return g;
}
// spring skins: a fat spotted mushroom, and a striped awning stretched on poles
export function makeMushroomPad(color = 0xff7ad8) {
  const g = new THREE.Group(), stem = M(0xf3ead0), cap = M(color);
  g.add(mesh(cyl(0.34, 0.46, 0.7, 8), stem, 0, 0.35, 0));
  const top = new THREE.Group(); top.position.y = 0.72; g.add(top);
  const c = mesh(new THREE.SphereGeometry(1.0, 12, 6, 0, 6.283, 0, Math.PI / 2), cap); c.scale.y = 0.5; top.add(c, mesh(cyl(0.98, 0.9, 0.08, 12), M(0xfff1d6), 0, -0.02, 0));
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 0.45 + (i % 2) * 0.25; const d = mesh(ico(0.13, 0), B(0xffffff), Math.cos(a) * r, 0.5 * Math.sqrt(1 - r * r) + 0.02, Math.sin(a) * r); d.scale.y = 0.3; top.add(d); }
  const gl = glow(color, 2.6, 0.3); gl.position.y = 1.0; g.add(gl);
  g.userData.setSquash = (sq, t = 0) => { top.scale.set(1 + sq * 0.25, 1 - sq * 0.6, 1 + sq * 0.25); gl.material.opacity = 0.25 + sq * 0.5 + Math.sin(t * 3) * 0.06; };
  return g;
}
export function makeAwning(color = 0xe0507a) {
  const g = new THREE.Group(), dark = M(WOOD.dark), a = M(color), b = M(0xfff1d6);
  for (const [x, z] of [[-1, -0.9], [1, -0.9], [-1, 0.9], [1, 0.9]]) g.add(mesh(cyl(0.06, 0.07, 1.0, 5), dark, x, 0.5, z));
  const top = new THREE.Group(); top.position.y = 1.0; g.add(top);
  for (let i = 0; i < 6; i++) top.add(mesh(box(0.37, 0.1, 2.0), i % 2 ? a : b, -0.92 + i * 0.37, 0, 0));
  for (const z of [-1, 1]) for (let i = 0; i < 6; i++) top.add(mesh(cone(0.18, 0.24, 3).rotateX(Math.PI), i % 2 ? a : b, -0.92 + i * 0.37, -0.16, z));
  g.userData.setSquash = (sq) => { top.position.y = 1.0 - sq * 0.4; top.scale.y = 1 - sq * 0.3; };
  return g;
}
// brazier skins: a crystal that kindles from within, and a paper market lantern on a pole
export function makeCrystalLamp() {
  const g = new THREE.Group(), rock = M(0x5a5a8a), cm = new THREE.MeshLambertMaterial({ color: 0x4a5a80, flatShading: true, emissive: 0x000000 });
  g.add(mesh(ico(0.5, 0), rock, 0, 0.22, 0));
  for (const [x, z, h, r, tz] of [[0, 0, 1.9, 0.3, 0.05], [0.34, 0.1, 1.2, 0.2, -0.35], [-0.3, -0.12, 1.0, 0.18, 0.4], [0.05, 0.3, 0.8, 0.15, 0.1]]) { const c = mesh(cone(r, h, 5), cm, x, h / 2 + 0.2, z); c.rotation.z = tz; g.add(c); }
  const halo = glow(0x7fe8ff, 5.5, 0), hint = glow(0xff9a4a, 1.4, 0.3); halo.position.y = 1.2; hint.position.y = 1.3; g.add(halo, hint);
  g.userData.setLit = (on) => { cm.color.setHex(on ? 0x9ff4ff : 0x4a5a80); cm.emissive.setHex(on ? 0x3aa8c8 : 0); hint.visible = !on; };
  g.userData.tick = (t, lit) => { halo.material.opacity = lit ? 0.5 + Math.sin(t * 2.2) * 0.08 : 0; hint.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.15; };
  return g;
}
export function makeMarketLantern() {
  const g = new THREE.Group(), dark = M(0x3a3048), pm = new THREE.MeshLambertMaterial({ color: 0x7a5a52, flatShading: true, emissive: 0x000000 });
  g.add(mesh(cyl(0.2, 0.26, 0.2, 7), dark, 0, 0.1, 0), mesh(cyl(0.05, 0.06, 2.2, 6), dark, 0, 1.2, 0), mesh(box(0.7, 0.06, 0.06), dark, 0.3, 2.3, 0));
  const l = mesh(ico(0.34, 1), pm, 0.6, 1.9, 0); l.scale.y = 1.25; g.add(l, mesh(cyl(0.16, 0.16, 0.08, 8), M(0xffd36a), 0.6, 2.32, 0), mesh(cyl(0.14, 0.14, 0.08, 8), M(0xffd36a), 0.6, 1.48, 0), mesh(cone(0.06, 0.24, 4).rotateX(Math.PI), M(0xe0403a), 0.6, 1.3, 0));
  const halo = glow(0xffb060, 5, 0), hint = glow(0xff9a4a, 1.3, 0.3); halo.position.set(0.6, 1.9, 0); hint.position.set(0.6, 1.9, 0); g.add(halo, hint);
  g.userData.setLit = (on) => { pm.color.setHex(on ? 0xff8a3a : 0x7a5a52); pm.emissive.setHex(on ? 0xa84a10 : 0); hint.visible = !on; };
  g.userData.tick = (t, lit) => { halo.material.opacity = lit ? 0.55 + Math.sin(t * 9) * 0.05 : 0; hint.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.15; };
  return g;
}

// ================================================================ the lost young dragons
// spec: { body, belly, wing, horn, feature } - feature gives each one a different outline:
//   frill (neck fan) | crest (tall back sail) | curl (ram horns) | tuft (feathery ears) | club (tail club) | fan (tail fan) | spots | stripes | antlers | whiskers
export function makeYoungDragon(s) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const bm = M(s.body), be = M(s.belly), wm = M(s.wing, { side: THREE.DoubleSide }), hm = M(s.horn), f = s.feature;
  const torso = mesh(ico(0.34, 1), bm, 0, 0.44, 0); torso.scale.set(1, 0.88, 1.3); rig.add(torso);
  const bel = mesh(ico(0.28, 1), be, 0, 0.36, 0.1); bel.scale.set(0.9, 0.62, 1.15); rig.add(bel);
  const head = new THREE.Group(); head.position.set(0, 0.8, 0.44); rig.add(head);
  head.add(mesh(ico(0.27, 1), bm)); const sn = mesh(ico(0.15, 1), be, 0, -0.07, 0.22); sn.scale.set(1, 0.75, 1.15); head.add(sn);
  for (const k of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.085, 8, 6), B(0xffffff), 0.12 * k, 0.07, 0.17), mesh(new THREE.SphereGeometry(0.05, 6, 5), B(0x1a1a2a), 0.125 * k, 0.07, 0.235), mesh(new THREE.SphereGeometry(0.018, 4, 3), B(0xffffff), 0.14 * k, 0.1, 0.275));
    if (f === 'curl') { const h = mesh(tor(0.11, 0.045, 5, 10, Math.PI * 1.4), hm, 0.2 * k, 0.16, -0.04); h.rotation.y = Math.PI / 2 * k; head.add(h); }
    else if (f === 'antlers') { const h = mesh(cyl(0.025, 0.035, 0.34, 4), hm, 0.12 * k, 0.36, -0.04); h.rotation.z = -0.3 * k; head.add(h); for (const yy of [0.34, 0.44]) { const t = mesh(cyl(0.018, 0.022, 0.16, 4), hm, (0.17 + (yy - 0.34)) * k, yy, -0.04); t.rotation.z = -1.1 * k; head.add(t); } }
    else if (f === 'tuft') { for (let i = 0; i < 3; i++) { const t = mesh(cone(0.045, 0.26, 4), hm, (0.18 + i * 0.03) * k, 0.2 - i * 0.07, -0.06); t.rotation.z = (-1.0 - i * 0.25) * k; t.scale.z = 0.4; head.add(t); } }
    else { const h = mesh(cone(0.055, f === 'crest' ? 0.16 : 0.28, 5), hm, 0.11 * k, 0.27, -0.05); h.rotation.x = -0.5; h.rotation.z = -0.2 * k; head.add(h); }
    if (f === 'whiskers') { const w = mesh(cyl(0.012, 0.012, 0.36, 3), hm, 0.2 * k, -0.1, 0.26); w.rotation.z = (1.2) * k; w.rotation.y = -0.4 * k; head.add(w); }
    const wing = mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.7, 0.3, -0.15, 0.55, 0, -0.55, 0, 0, 0, 0.55, 0, -0.55, 0.15, 0, -0.42], 3)), wm, 0.2 * k, 0.68, -0.04); wing.geometry.computeVertexNormals(); wing.scale.x = k; wing.rotation.z = 0.3 * k; rig.add(wing); (g.userData.wings = g.userData.wings || []).push({ w: wing, k });
    for (const z of [-0.2, 0.26]) rig.add(mesh(cyl(0.075, 0.09, 0.26, 5), bm, 0.21 * k, 0.13, z), mesh(ico(0.09, 0), be, 0.21 * k, 0.04, z + 0.04));
  }
  if (f === 'frill') for (let i = -2; i <= 2; i++) { const t = mesh(cone(0.09, 0.34, 4), hm, i * 0.1, 0.12 + (2 - Math.abs(i)) * 0.03, -0.22); t.rotation.x = -1.2; t.rotation.z = -i * 0.35; t.scale.z = 0.3; head.add(t); }
  if (f === 'crest') for (let i = 0; i < 4; i++) { const t = mesh(cone(0.07, 0.36 - i * 0.05, 4), hm, 0, 0.82 - i * 0.06, 0.1 - i * 0.18); t.scale.x = 0.3; t.rotation.x = -0.3; rig.add(t); }
  if (f === 'spots') for (let i = 0; i < 6; i++) { const a = i * 1.1, d = mesh(ico(0.06, 0), hm, Math.cos(a) * 0.26, 0.56 + Math.sin(i * 2) * 0.08, Math.sin(a) * 0.3 - 0.05); d.scale.y = 0.4; rig.add(d); }
  if (f === 'stripes') for (let i = 0; i < 3; i++) rig.add(mesh(tor(0.33 - i * 0.02, 0.03, 4, 10, Math.PI).rotateY(Math.PI / 2), hm, 0, 0.46, 0.24 - i * 0.22));
  let y = 0.4, z = -0.44, r = 0.19; const tail = [];
  for (let i = 0; i < 4; i++) { const t = mesh(ico(r, 1), i % 2 ? be : bm, 0, y, z); rig.add(t); tail.push(t); z -= r * 1.1; y += 0.02 + i * 0.03; r *= 0.78; }
  if (f === 'club') rig.add(mesh(ico(0.16, 0), hm, 0, y + 0.02, z - 0.04));
  else if (f === 'fan') for (let i = -1; i <= 1; i++) { const t = mesh(cone(0.08, 0.3, 4), hm, i * 0.1, y + 0.04, z - 0.1); t.rotation.x = -Math.PI / 2; t.rotation.z = -i * 0.5; t.scale.y = 1; rig.add(t); }
  else rig.add(mesh(ico(0.075, 0), B(0xffd36a), 0, y + 0.02, z - 0.03));
  g.scale.setScalar(s.size || 1);
  g.userData.rig = rig; g.userData.head = head;
  // phase offsets make a nest full of them move out of step
  g.userData.tick = (t, mood = 0) => { const hop = Math.abs(Math.sin(t * (3 + mood * 3))) * (0.08 + mood * 0.3); rig.position.y = hop; head.rotation.z = Math.sin(t * 2.1) * 0.12; head.rotation.x = Math.sin(t * 1.3) * 0.1 - mood * 0.2; for (const q of g.userData.wings) q.w.rotation.z = (0.3 + Math.sin(t * (6 + mood * 10)) * (0.15 + mood * 0.5)) * q.k; };
  return g;
}
// the nest: a woven ring of sticks that gains layers, cushions, flowers and flags as dragons come home (tier 0..4)
export function makeNest(tier = 0) {
  const g = new THREE.Group(), stick = [M(0x8a6238), M(0x7a5230), M(0xa07444)], R = 4.2 + tier * 0.45;
  const layers = 2 + tier;
  for (let l = 0; l < layers; l++) { const n = 26, rr = R - l * 0.12; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + l * 0.2, s = mesh(cyl(0.11, 0.13, 1.9, 5), stick[(i + l) % 3], Math.cos(a) * rr, 0.22 + l * 0.26, Math.sin(a) * rr); s.rotation.z = Math.PI / 2 + (hash(i + l * 9) - 0.5) * 0.5; s.rotation.y = -a + Math.PI / 2 + (hash(i * 3 + l) - 0.5) * 0.5; g.add(s); } }
  g.add(mesh(cyl(R - 0.3, R - 0.1, 0.16, 18), M(0xd8c47a), 0, 0.08, 0));
  for (let i = 0; i < 4 + tier * 3; i++) { const a = hash(i + 50) * 6.283, r = hash(i + 60) * (R - 1.2), c = mesh(ico(0.5, 1), M([0xff8fa6, 0x7fd8ff, 0xffe27a, 0xb39bff][i % 4]), Math.cos(a) * r, 0.22, Math.sin(a) * r); c.scale.y = 0.35; g.add(c); }
  if (tier >= 1) for (let i = 0; i < 8 * tier; i++) { const a = (i / (8 * tier)) * 6.283, x = Math.cos(a) * (R + 0.25), z = Math.sin(a) * (R + 0.25); g.add(mesh(cyl(0.025, 0.03, 0.5, 4), M(0x3b9b4d), x, 0.25 + layers * 0.26, z), mesh(ico(0.13, 0), M([0xff7ab8, 0xffd23e, 0x7ff0ff][i % 3]), x, 0.55 + layers * 0.26, z)); }
  const flags = [];
  if (tier >= 2) for (let i = 0; i < 4 + (tier - 2) * 2; i++) { const a = (i / (4 + (tier - 2) * 2)) * 6.283 + 0.4, x = Math.cos(a) * (R + 0.5), z = Math.sin(a) * (R + 0.5); g.add(mesh(cyl(0.05, 0.06, 3.2, 5), M(0x6b4423), x, 1.6, z)); const f = mesh(new THREE.PlaneGeometry(0.9, 0.5, 3, 1), B([0xff6fb0, 0x6fd8ff, 0xffd23e, 0x6ff58a][i % 4], { side: THREE.DoubleSide }), x + 0.45, 2.9, z); g.add(f); flags.push(f); }
  if (tier >= 4) { const arch = mesh(tor(R * 0.55, 0.12, 6, 20, Math.PI), M(0xffd23e), 0, 0.2, -R - 0.3); g.add(arch); for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; g.add(glow([0xff6fb0, 0x6fd8ff, 0xffd23e][i % 3], 1.0, 0.8).translateX(Math.cos(a) * R * 0.55).translateY(0.2 + Math.sin(a) * R * 0.55).translateZ(-R - 0.3)); } }
  const halo = glow(0xffe9a8, R * 3, 0.12 + tier * 0.04); halo.position.y = 1.2; g.add(halo);
  g.userData.radius = R;
  g.userData.tick = (t) => { flags.forEach((f, i) => { const p = f.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(t * 5 + p.getX(k) * 4 + i) * 0.08 * (p.getX(k) + 0.45)); p.needsUpdate = true; }); halo.material.opacity = 0.12 + tier * 0.04 + Math.sin(t * 1.5) * 0.03; };
  return g;
}
// a brood pot: a riveted iron pot with glowing vents that keeps hatching pests until it is rammed
export function makeBroodPot() {
  const g = new THREE.Group(), pl = M(METAL.plate2), dk = M(METAL.dark), rv = M(METAL.rivet);
  const prof = [[0.5, 0], [0.8, 0.3], [0.86, 0.7], [0.66, 1.05], [0.5, 1.15], [0.56, 1.25]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 9), pl), mesh(tor(0.84, 0.07, 5, 14).rotateX(Math.PI / 2), dk, 0, 0.55, 0), mesh(tor(0.6, 0.06, 5, 14).rotateX(Math.PI / 2), dk, 0, 1.12, 0));
  const pts = [], vents = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; pts.push([Math.cos(a) * 0.9, 0.55, Math.sin(a) * 0.9]); } rivets(g, pts, 0.055, rv);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, v = mesh(box(0.3, 0.12, 0.06), B(0xff5a8f), Math.cos(a) * 0.82, 0.86, Math.sin(a) * 0.82); v.rotation.y = -a + Math.PI / 2; g.add(v); vents.push(v); const c = chargeMark(1.5); c.position.set(Math.cos(a + 1) * 0.87, 0.32, Math.sin(a + 1) * 0.87); c.rotation.y = Math.PI / 2 - (a + 1); g.add(c); }
  const gl = glow(0xff5a8f, 2.6, 0.4); gl.position.y = 1.3; g.add(gl);
  g.userData.tick = (t, k) => { gl.material.opacity = 0.25 + k * 0.5 + Math.sin(t * 5) * 0.08; g.scale.set(1 + k * 0.08, 1 - k * 0.06, 1 + k * 0.08); };
  g.userData.glowMat = pl;
  return g;
}
// ground marker for an attack that is about to land (dive, toss): a shrinking red ring
export function makeWarnRing() {
  const g = new THREE.Group(), m = B(0xff5a4a, { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const r = mesh(new THREE.RingGeometry(0.85, 1.1, 24).rotateX(-Math.PI / 2), m, 0, 0.08, 0), d = mesh(new THREE.CircleGeometry(1.0, 20).rotateX(-Math.PI / 2), B(0xff5a4a, { transparent: true, opacity: 0.15, depthWrite: false }), 0, 0.07, 0);
  g.add(r, d);
  g.userData.set = (k, t) => { r.scale.setScalar(1.6 - k * 0.6); m.opacity = 0.35 + k * 0.5 + Math.sin(t * 30) * 0.1; };
  return g;
}

// Gloam's catapult: a wooden frame on iron wheels with a long throwing arm. userData.swing(k): 0 = wound down, 1 = thrown.
// It points along +x. userData.load is the keg sitting in the cup.
export function makeCatapult() {
  const g = new THREE.Group(), dark = M(WOOD.dark), wood = M(WOOD.plank), pl = M(METAL.plate), dk = M(METAL.dark);
  for (const s of [-1, 1]) {
    g.add(mesh(box(4.6, 0.36, 0.4), dark, 0, 0.5, 0.9 * s), mesh(box(0.34, 2.6, 0.34), wood, 0.6, 1.8, 0.9 * s));
    const br = mesh(box(2.6, 0.22, 0.22), dark, -0.5, 1.6, 0.9 * s); br.rotation.z = 0.75; g.add(br);
    for (const x of [-1.7, 1.7]) g.add(mesh(cyl(0.5, 0.5, 0.26, 10).rotateX(Math.PI / 2), dk, x, 0.5, 1.2 * s));
  }
  g.add(mesh(cyl(0.12, 0.12, 2.2, 6).rotateX(Math.PI / 2), pl, 0.6, 2.9, 0), mesh(box(0.4, 0.4, 2.0), dark, -2.1, 0.5, 0), mesh(box(0.4, 0.4, 2.0), dark, 2.1, 0.5, 0));
  const arm = new THREE.Group(); arm.position.set(0.6, 2.9, 0); g.add(arm);
  arm.add(mesh(box(4.4, 0.26, 0.3), wood, -1.6, 0, 0), mesh(box(0.9, 0.7, 0.9), dk, 0.75, -0.1, 0), mesh(cyl(0.55, 0.4, 0.4, 8), pl, -3.6, 0.1, 0));
  const load = makeKeg(); load.position.set(-3.6, 0.3, 0); load.scale.setScalar(0.8); arm.add(load);
  g.userData.swing = (k) => { arm.rotation.z = 0.55 - k * 1.5; };
  g.userData.load = load; g.userData.swing(0);
  return g;
}
