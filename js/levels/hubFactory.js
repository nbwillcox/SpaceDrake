// Hub factory: a plaza, a landmark hill, up to 8 portal pads and some water or lava. Every realm has a ground plan of its own (PLANS).
import { elder, lantern, dragon, crate, block } from './helpers.js';
import { SCATTER } from './themes.js';

const PADS = ['padA', 'padB', 'padC', 'padD', 'padE', 'padF', 'padG', 'padH'];

// Landmark: a decor mesh (see art/landmarks.js) plus simple hidden collision boxes. Offsets are relative to the hill centre.
const LANDMARKS = {
  anvil: { k: 'anvil', anim: 'anvil_anim', s: 1, boxes: [[-4.6, -3.3, 4.6, 3.3, 6], [-7.4, -2.9, -5.0, -0.7, 12]] },
  wind: { k: 'windtower', anim: 'windtower_anim', s: 1, boxes: [[-2.8, -2.8, 2.8, 2.8, 11]] },
  obelisk: { k: 'obeliskhub', anim: 'obeliskhub_anim', s: 1, boxes: [[-2.3, -2.3, 2.3, 2.3, 12]] },
  clock: { k: 'clocktower', anim: 'clocktower_anim', s: 1, boxes: [[-3.7, -3.7, 3.7, 3.7, 17]] },
  gate: { k: 'archgate', s: 1.6, boxes: [[-8.5, -1.6, -5.9, 1.6, 12], [5.9, -1.6, 8.5, 1.6, 12]] },
};
function landmark(kind, n) {
  const L = LANDMARKS[kind];
  return {
    boxes: L.boxes.map(([x0, z0, x1, z1, h]) => ({ min: [n.x + x0, n.h - 0.5, n.z + z0], max: [n.x + x1, n.h + h, n.z + z1], hidden: true })),
    decor: [{ k: L.k, x: n.x, y: n.h, z: n.z, s: L.s, ry: 0, v: 0.5 }, ...(L.anim ? [{ k: L.anim, x: n.x, y: n.h, z: n.z, s: L.s, ry: 0, v: 0.5 }] : [])],
  };
}

// The ground plans. pads: [x, z, height] in the order of the realm's portals (four levels, flight, guardian, next realm, last realm).
// links: [from, to, width]. wet(x, z): how far into the water or lava a spot is, in metres; roads and rooms always stay dry.
// face(x, z): what a portal there looks at. elder: where the second Elder stands. more: extra blocks.
const ring = (cx, cz, r0, r1) => (x, z) => { const d = Math.hypot(x - cx, z - cz); return Math.min(d - r0, r1 - d); };
const PLANS = {
  // a horseshoe of forges that climbs round the anvil, with a moat of lava between
  b_hub: { plaza: [100, 160, 17, 0.5], hill: [100, 98, 13, 7], pads: [[52, 146, 1], [34, 104, 2.6], [50, 60, 4.2], [100, 38, 5.6], [150, 60, 4.2], [166, 104, 2.6], [148, 146, 1], [136, 174, 0.5]],
    links: [['plaza', 'padA', 6], ['padA', 'padB', 6], ['padB', 'padC', 6], ['padC', 'padD', 6], ['padD', 'padE', 6], ['padE', 'padF', 6], ['padF', 'padG', 6], ['padG', 'plaza', 6], ['plaza', 'landHill', 7], ['landHill', 'padD', 5], ['plaza', 'padH', 5]],
    wet: ring(100, 98, 21, 38), face: () => [100, 98], elder: [60, 124] },
  // a stair of landings that winds up round the wind tower; the way on is at the very top
  c_hub: { plaza: [100, 168, 16, 0.5], hill: [100, 100, 13, 10], pads: [[50, 154, 1], [30, 108, 2.6], [48, 56, 4.4], [100, 32, 6], [152, 56, 7.4], [168, 104, 8.8], [66, 88, 9], [150, 158, 0.6]],
    links: [['plaza', 'padA', 6], ['padA', 'padB', 6], ['padB', 'padC', 6], ['padC', 'padD', 6], ['padD', 'padE', 6], ['padE', 'padF', 6], ['padF', 'landHill', 6], ['landHill', 'padG', 5], ['plaza', 'landHill', 6], ['plaza', 'padH', 5]],
    wet: ring(100, 100, 12, 48), face: () => [100, 100], elder: [66, 132], cloud: [124, 122, 6] },
  // everything stands round the lake; stepping stones go out to the island in the middle
  d_hub: { plaza: [100, 170, 16, 0.5], hill: [100, 34, 12, 6.5], pads: [[50, 152, 0.8], [30, 108, 0.8], [46, 62, 1.4], [154, 62, 1.4], [170, 108, 0.8], [150, 152, 0.8], [130, 180, 0.6], [70, 180, 0.6]],
    links: [['plaza', 'padA', 6], ['padA', 'padB', 6], ['padB', 'padC', 6], ['padC', 'landHill', 6], ['landHill', 'padD', 6], ['padD', 'padE', 6], ['padE', 'padF', 6], ['padF', 'plaza', 6], ['plaza', 'padG', 5], ['plaza', 'padH', 5]],
    wet: (x, z) => Math.min(40 - Math.hypot((x - 100) * 0.86, z - 104), Math.hypot(x - 100, z - 104) - 7), face: () => [100, 104], elder: [60, 86], isle: [100, 104], more: [0, 1, 2, 3].map((i) => block(100 + (i % 2 ? 1.6 : -1.6), 138.4 - i * 6.6, 3.4, 3.4, -3, 0.5, 'stone')) },
  // a boulevard from the gate to the clock, with a canal down each side and a bridge to every doorway
  e_hub: { plaza: [100, 168, 16, 0.5], hill: [100, 40, 13, 6.5], pads: [[50, 146, 0.6], [150, 146, 0.6], [46, 108, 0.6], [154, 108, 0.6], [50, 70, 1], [150, 70, 1], [150, 32, 2.4], [58, 180, 0.6]], extra: { mid1: [100, 126, 12, 0.6], mid2: [100, 88, 12, 1] },
    links: [['plaza', 'mid1', 9], ['mid1', 'mid2', 9], ['mid2', 'landHill', 8], ['plaza', 'padA', 6], ['plaza', 'padB', 6], ['mid1', 'padC', 6], ['mid1', 'padD', 6], ['mid2', 'padE', 6], ['mid2', 'padF', 6], ['padA', 'padC', 5], ['padC', 'padE', 5], ['padB', 'padD', 5], ['padD', 'padF', 5], ['landHill', 'padG', 5], ['plaza', 'padH', 5]],
    wet: (x, z) => Math.min(5.5 - Math.abs(Math.abs(x - 100) - 24), z - 52, 176 - z), face: (x, z) => [100, z + (100 - z) * 0.2], elder: [66, 90],
    more: [[82, 107], [118, 107], [82, 68], [118, 68]].flatMap(([x, z]) => [block(x, z, 8, 9, -4, 6.4, 'house'), block(x, z, 9, 10, 6.4, 6.9, 'roof')]) },
  // one straight road between two rivers of lava, up to the gate; what is behind the gate can be seen from the first step
  f_hub: { plaza: [100, 172, 14, 0.5], hill: [100, 78, 13, 4], pads: [[56, 138, 0.6], [144, 128, 0.8], [56, 92, 1.4], [100, 34, 5.5], [140, 176, 0.6]], extra: { road: [100, 128, 11, 0.8] },
    links: [['plaza', 'road', 9], ['road', 'landHill', 9], ['landHill', 'padD', 8], ['plaza', 'padA', 5], ['road', 'padA', 5], ['road', 'padB', 5], ['road', 'padC', 5], ['landHill', 'padC', 5], ['plaza', 'padE', 5]],
    wet: (x, z) => Math.min(9 - Math.abs(Math.abs(x - 100) - 26 - Math.sin(z * 0.06) * 4), 182 - z, z - 16), face: (x, z) => (z < 60 ? [100, 100] : [100, z]), elder: [92, 135] },
};

export function makeHub(o) {
  const P = PLANS[o.id], node = ([x, z, r, h], q) => ({ x, z, r, h, ...q }), nodes = { plaza: node(P.plaza), landHill: node(P.hill) }, pads = [];
  for (const k in P.extra || {}) nodes[k] = node(P.extra[k]);
  o.portals.forEach((p, i) => { const [x, z, h] = P.pads[i]; nodes[PADS[i]] = { x, z, r: 8, h, keepClear: 1 }; pads.push(PADS[i]); });
  const links = P.links.map(([a, b, w]) => ({ a, b, type: 'ramp', w }));
  // how far a spot is from the nearest road or room: those stay dry
  const dry = (x, z) => { let d = 1e9; for (const k in nodes) d = Math.min(d, Math.hypot(x - nodes[k].x, z - nodes[k].z) - nodes[k].r); for (const l of links) { const A = nodes[l.a], B = nodes[l.b], dx = B.x - A.x, dz = B.z - A.z, t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - A.x - dx * t, z - A.z - dz * t) - l.w / 2); } return d; };
  const bed = o.liquid && o.liquid.y < -1 ? -4.4 : -3;
  return {
    id: o.id, name: o.name, world: o.world, kind: 'hub', seed: o.seed, size: 200, theme: o.theme, music: o.music || 'hub',
    low: { h: 0.4, amp: 0.35, scale: 0.05 }, liquid: o.liquid || { kind: 'water', y: -0.5 }, rim: 10, rimH: 20,
    shape(x, z, h) { const w = P.wet(x, z); if (P.isle && Math.hypot(x - P.isle[0], z - P.isle[1]) < 7) return 0.6; if (w <= 0) return h; const t = Math.min(1, w / 4, Math.max(0, (dry(x, z) - 1.6) / 3.4)); return h + (bed - h) * (t * t * (3 - 2 * t)); },
    nodes, links, spawn: 'plaza', spawnOff: [0, 6], spawnYaw: Math.PI,
    entities: (c) => {
      const out = [];
      o.portals.forEach((p, i) => { const id = pads[i], n = nodes[id]; out.push({ t: 'portal', x: n.x, z: n.z, target: p.target, label: p.label, need: p.need || null, color: p.color || 0xffc86b, yaw: (([fx, fz]) => Math.atan2(fx - n.x, fz - n.z))(P.face(n.x, n.z)) }); });
      out.push(lantern(...c.at('plaza', 90, 14), Math.PI));
      out.push(elder(...c.at('landHill', 110, 8.5), o.tips ? o.tips[0] : 'This is a hub. Every portal is a new adventure!'));
      // each realm's hub hides one lost dragon, the way its hint in the tracker says
      if (o.dragon === 'bh') out.push(dragon('bh', ...c.at('landHill', 270, 8), 'cage'));
      if (o.dragon === 'ch') out.push(dragon('ch', P.cloud[0], P.cloud[1], 'free', { y: P.cloud[2] }));
      if (o.dragon === 'dh') out.push(dragon('dh', ...P.isle, 'bramble'));
      if (o.dragon === 'eh') { const [dx, dz] = c.at('landHill', 60, 8.5); out.push(dragon('eh', dx, dz, 'free'), crate(dx - 1.4, dz + 1.2, [5, 5]), crate(dx + 1.3, dz + 1.3, [5, 5]), crate(dx, dz + 2.2, [5])); }
      out.push(elder(...P.elder, o.tips ? o.tips[1] : 'Gems you find stay yours. Come back anytime to get the rest.'));
      out.push({ t: 'sunstone', id: 0, x: nodes.landHill.x, z: nodes.landHill.z + 4, h: 1.4 });
      return out;
    },
    boxes: () => [...landmark(o.landmark, nodes.landHill).boxes, ...(P.cloud ? [block(P.cloud[0], P.cloud[1], 7, 7, P.cloud[2] - 1.4, P.cloud[2], 'cloud')] : []), ...(P.more || [])],
    fill: [
      { t: 'trail', n: 4, count: 3, v: 2, tip: 5 }, { t: 'cluster', n: 3, v: 5, where: 'corner' }, { t: 'single', n: 3, v: 10, where: 'corner', off: 12 },
      { t: 'hide', n: 3, kind: 'crate', gems: [5, 5] }, { t: 'hide', n: 2, kind: 'barrel', gems: [5, 10] }, { t: 'hide', n: 2, kind: 'steelcrate', gems: [10, 10] }, { t: 'moth', n: 4 },
    ],
    decor: () => landmark(o.landmark, nodes.landHill).decor,
    trails: 1, scatter: o.scatter || SCATTER[o.themeKey] || [],
  };
}
