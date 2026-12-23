// Authoring kit for hand-built levels: a small builder that places things relative to the node graph, so a level
// file stays a description (what is where, and why) instead of a page of coordinates.
//
//   export default level({ id, name, ..., nodes, links }, (k) => { k.teach(...); k.wallOn('a', 'b', 'flame'); ... });
import * as H from './helpers.js';
import { nodeRadius } from '../levelgen.js';

class Kit {
  constructor(c, def) { this.c = c; this.def = def; this.E = []; this.B = []; this.n = 0; }
  // position on a node: angle in degrees (0 = +x, 90 = +z), distance from its centre
  P(id, ang = 0, rad = 0) { return this.c.at(id, ang, rad); }
  h(x, z) { return this.c.height(x, z); }
  add(...e) { for (const q of e.flat(3)) if (q) this.E.push(q); return this; }
  box(...b) { for (const q of b.flat(3)) if (q) this.B.push(q); return this; }
  // a point part-way along the ramp from node a to node b, and the size of a wall that spans it
  ramp(a, b, f = 0.55) {
    const A = this.c.node(a), B = this.c.node(b), L = this.def.links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)) || {};
    let dx = B.x - A.x, dz = B.z - A.z; const len = Math.hypot(dx, dz); dx /= len; dz /= len;
    const ra = nodeRadius(A) * 0.9, rb = nodeRadius(B) * 0.9, s = ra + (len - ra - rb) * f, wide = (L.w || 5) + 3.8, alongX = Math.abs(dx) >= Math.abs(dz);
    const span = Math.min(wide * 1.5, wide / Math.max(0.6, alongX ? Math.abs(dx) : Math.abs(dz)));
    return { x: A.x + dx * s, z: A.z + dz * s, w: alongX ? 1.3 : span, d: alongX ? span : 1.3, dx, dz, y: A.h + (B.h - A.h) * f };
  }
  // a breakable wall across a ramp: by = 'flame' (wood) | 'charge' (metal) | 'blast'
  wallOn(a, b, by, o = {}) { const p = this.ramp(a, b, o.f); return this.add(H.wall(by, p.x, p.z, p.w, p.d, { skin: by === 'flame' ? 'thicket' : by === 'charge' ? 'grate' : 'rubble', ...o })); }
  gateOn(a, b, group, o = {}) { const p = this.ramp(a, b, o.f); return this.add(H.gate(p.x, p.z, Math.max(p.w, 0.6), Math.max(p.d, 0.6), group, o)); }
  // the first lesson, by the start: one wooden crate, one steel crate, and a Bramblekin to say the rule
  teach(x, z, dx = 1, dz = 0) {
    return this.add(H.sign(x - dz * 4, z + dx * 4, 'Wood burns: breathe fire on it. Metal is tough: hold charge and ram it!'),
      H.crate(x, z), H.steel(x + dx * 2.6 - dz * 1.2, z + dz * 2.6 + dx * 1.2), H.barrel(x + dx * 5 + dz * 1, z + dz * 5 - dx * 1), ...H.trail(x - dx * 5, z - dz * 5, x, z, 3));
  }
  // a stone room with one doorway ('n','s','e','w') closed by a door of the given material; returns a function
  // that drops things inside at floor level
  room(x, z, w, d, open, by, o = {}) {
    const y0 = o.y === undefined ? this.h(x, z) : o.y, hh = o.h || 4.8;
    this.box(H.alcove(x, z, w, d, y0 - 0.1, hh, open, o.skin || 'stone'));
    const dxz = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[open], ns = open === 'n' || open === 's';
    const px = x + dxz[0] * (w / 2 + 0.45), pz = z + dxz[1] * (d / 2 + 0.45);
    if (by) this.add(H.wall(by, px, pz, ns ? w + 1.4 : 1.0, ns ? 1.0 : d + 1.4, { y: y0, h: hh - 0.2, skin: by === 'flame' ? 'door' : by === 'charge' ? 'door' : 'rubble', ...(o.door || {}) }));
    return (...ents) => this.add(ents.flat(3).map((e) => ({ ...e, y: e.t === 'gem' ? y0 + 0.65 : y0 })));
  }
  // A wall right across the way from a to b with one doorway in it, too high to jump and closed by a gate (o.group) or by a door
  // that burns or breaks (o.by). The way must run square to the map. o: { f (where along it), h (height), y (floor there, if it is not on the slope between the two), wing (wall beyond the
  // doorway on each side: a little in a valley, 16 or more over open lava or sky), skin, door, shortcut }
  arch(a, b, o = {}) {
    const p = this.ramp(a, b, o.f === undefined ? 0.5 : o.f), L = this.def.links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)) || {}, ax = Math.abs(p.dx) > 0.5, dw = (L.w || 5) + 1.2, wing = o.wing === undefined ? 3.4 : o.wing, py = o.y === undefined ? p.y : o.y, hh = o.h || 9, skin = o.skin || 'stone', t = o.t || 1.8, dh = o.dh || 4.2;
    if (Math.min(Math.abs(p.dx), Math.abs(p.dz)) > 0.03) throw new Error(`${this.def.id}: arch ${a}-${b} is not square to the map`);
    const wall = (off, len, y0, y1) => (ax ? H.block(p.x, p.z + off, t, len, y0, y1, skin) : H.block(p.x + off, p.z, len, t, y0, y1, skin)), deep = o.deep === undefined ? 3 : o.deep;
    this.box(wall(-(dw + wing) / 2, wing, py - deep, py + hh), wall((dw + wing) / 2, wing, py - deep, py + hh), wall(0, dw, py + dh, py + hh));
    // piers beside the doorway (and along a long wall), and battlements along the top
    const pier = (off) => (ax ? H.block(p.x, p.z + off, t + 1.1, 1.3, py - deep, py + hh - 1.1, skin) : H.block(p.x + off, p.z, 1.3, t + 1.1, py - deep, py + hh - 1.1, skin)), full = dw + wing * 2, nm = Math.floor(full / 2.7);
    for (const s of [-1, 1]) { this.box(pier(s * (dw / 2 + 0.9))); if (wing > 10) this.box(pier(s * (dw / 2 + wing * 0.5)), pier(s * (dw / 2 + wing - 0.9))); }
    for (let i = 0; i < nm; i++) { const off = (i + 0.5) / nm * full - full / 2, ml = full / nm * 0.52; this.box(ax ? H.block(p.x, p.z + off, t, ml, py + hh, py + hh + 1.1, skin) : H.block(p.x + off, p.z, ml, t, py + hh, py + hh + 1.1, skin)); }
    const w = ax ? 0.8 : dw, d = ax ? dw : 0.8;
    if (o.group) this.add(H.gate(p.x, p.z, w, d, o.group, { y: py, h: dh, shortcut: o.shortcut }));
    if (o.by) this.add(H.wall(o.by, p.x, p.z, ax ? 1.1 : dw, ax ? dw : 1.1, { y: py, h: dh, id: o.id, skin: o.door || (o.by === 'flame' ? 'thicket' : o.by === 'charge' ? 'door' : 'rubble'), gems: o.gems }));
    return this;
  }
  // a platform that rides up and down between two heights. o: { wait, w, period, skin, shortcut }
  lift(x, z, y0, y1, o = {}) { return this.add(H.plat(x, (y0 + y1) / 2, z, o.w || 4.4, o.w || 4.4, { h: 0.8, skin: o.skin || 'metal', wait: o.wait, shortcut: o.shortcut, move: { amp: [0, (y1 - y0) / 2, 0], period: o.period || 8, hold: 0.6, phase: o.phase || 0.75 } })); }
  // light on the floor of a room: a checkpoint by its entrance
  camp0(where, ang, rad, yaw = 0) { return this.add(H.lantern(...this.P(where, ang, rad), yaw)); }
  // a deck from the edge of node a to the edge of node b: one long slab if the line is square to the map, otherwise
  // a chain of square pads. o: { y (top), w, skin, wait, conv (belt speed, + = toward b), crumble, shortcut, lap }
  // Without wait / conv / crumble it is plain static stone; with them it is a platform entity.
  span(a, b, o = {}) {
    const A = this.c.node(a), B = this.c.node(b); let dx = B.x - A.x, dz = B.z - A.z; const len = Math.hypot(dx, dz); dx /= len; dz /= len;
    const lap = o.lap === undefined ? 1 : o.lap, s0 = nodeRadius(A) - lap, s1 = len - nodeRadius(B) + lap, w = o.w || 4, y = o.y === undefined ? Math.min(A.h, B.h) : o.y, th = o.th || 1.8;
    const dyn = o.wait || o.conv || o.crumble || o.move, extra = { skin: o.skin || 'stone', wait: o.wait, crumble: o.crumble, shortcut: o.shortcut, conv: o.conv ? [dx * o.conv, dz * o.conv] : undefined };
    const piece = (cx, cz, pw, pd) => (dyn ? this.add(H.plat(cx, y, cz, pw, pd, { h: th, ...extra })) : this.box(H.block(cx, cz, pw, pd, y - th, y, o.skin || 'stone')));
    if (!o.pads && (Math.abs(dx) > 0.995 || Math.abs(dz) > 0.995)) { const cx = A.x + dx * (s0 + s1) / 2, cz = A.z + dz * (s0 + s1) / 2; piece(cx, cz, Math.abs(dx) > 0.5 ? s1 - s0 : w, Math.abs(dx) > 0.5 ? w : s1 - s0); }
    else { const n = Math.max(1, Math.ceil((s1 - s0) / (w * 0.8))); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; piece(A.x + dx * s, A.z + dz * s, w, w); } }
    return this;
  }
  // A low road between two islands, with steps down to it at both ends. o: { y (its top), w, skin, wait, conv ... as in span }
  road(a, b, o = {}) {
    const A = this.c.node(a), B = this.c.node(b); let dx = B.x - A.x, dz = B.z - A.z; const len = Math.hypot(dx, dz); dx /= len; dz /= len; const w = o.w || 4.4, cut = [0, 0];
    [[A, 1, 0], [B, -1, 1]].forEach(([n, s, i]) => { const drop = n.h - o.y; if (drop < 1) return; const r0 = nodeRadius(n) - 1.2, L = Math.ceil(drop / 0.4) * 0.75, x = n.x + dx * s * r0, z = n.z + dz * s * r0; this.box(H.stairs(x, z, x + dx * s * L, z + dz * s * L, n.h, o.y, w, o.skin || 'stone')); cut[i] = L - 1.2; });
    const s0 = nodeRadius(A) + (cut[0] || -1), s1 = len - nodeRadius(B) - (cut[1] || -1), m = (s0 + s1) / 2, ax = Math.abs(dx) > 0.5; if (Math.min(Math.abs(dx), Math.abs(dz)) > 0.03) throw new Error(`${this.def.id}: road ${a}-${b} is not square to the map`);
    const cx = A.x + dx * m, cz = A.z + dz * m, pw = ax ? s1 - s0 : w, pd = ax ? w : s1 - s0;
    if (o.wait || o.conv) this.add(H.plat(cx, o.y, cz, pw, pd, { h: o.th || 1.4, skin: o.skin || 'stone', wait: o.wait, shortcut: o.shortcut, conv: o.conv ? [dx * o.conv, dz * o.conv] : undefined })); else this.box(H.block(cx, cz, pw, pd, o.y - (o.th || 1.4), o.y, o.skin || 'stone'));
    return this;
  }
  // a gang around a spot (a node id or [x, z]) with an optional prize in the middle
  camp(where, kinds, o = {}) {
    const [x, z] = Array.isArray(where) ? where : this.P(where, o.ang || 0, o.rad || 0);
    if (o.prize) this.add({ t: o.prize, x, z, gems: o.gems || [10, 10, 25], yaw: o.yaw || 0, fires: o.fires });
    return this.add(H.camp(x, z, kinds, o));
  }
  // a hidden cache with one gem as the clue
  cache(id, x, z, kind = 'ironchest', gems = [10, 10, 25], o = {}) { return this.add({ t: kind, x, z, gems, yaw: o.yaw || 0, y: o.y }, H.secret(id, x, z, o.r || 2.6, o.y === undefined ? {} : { y: o.y }), o.clue ? H.gem(o.clue[0], o.clue[1], 2) : null); }
  // gems in three far corners, one of them guarded
  corners(pts, gang) {
    pts.forEach(([x, z], i) => { this.add(H.gem(x, z, 10), H.gem(x - 1.4, z + 1.4, 5), H.gem(x + 1.4, z + 1.4, 5)); if (gang && i === 0) this.add(H.camp(x, z, gang, { r: 3 })); });
    return this;
  }
  moths(pts, cozy = []) { return this.add(pts.map(([x, z]) => H.moth(x, z)), cozy.map(([x, z]) => H.moth(x, z, 1.6, { cozy: true }))); }
}

// Wrap a level definition. `fn(k)` fills the kit; the result supplies both entities and boxes.
export function level(def, fn) {
  let made = null, ctx = null;
  const make = (c) => { if (ctx !== c) { ctx = c; const k = new Kit(c, def); fn(k, H); made = k; } return made; };
  // every landmark carries a beacon that shines through the haze, so it can be picked out from the start
  const beacon = (E) => (def.landmark && !E.some((e) => e.t === 'glow') ? [...E, { t: 'glow', x: def.landmark.x, y: def.landmark.y, z: def.landmark.z, color: (def.theme.palette && def.theme.palette.lamp) || 0xfff2c0, size: 15, opacity: 0.6 }] : E);
  return Object.assign({ size: 200, rim: 10, rimH: 20, bar: true, trails: 1 }, def, { entities: (c) => beacon(make(c).E), boxes: (c) => make(c).B });
}
// valley walls for levels that are not over water, lava or sky
// (h: how far the walls rise at once beside a room; then they go on up at `ridge`, by `top` metres at most)
export const VALLEY = { h: 5.5, amp: 0.6, scale: 0.06, ridge: 2.5, top: 24 };   // 2.5: steep enough that even the corner where two walls meet cannot be stood on
export const FILL = [
  { t: 'trail', n: 10, count: 4, v: 1, tip: 2 },
  { t: 'cluster', n: 4, v: 5, where: 'corner' },
  { t: 'single', n: 6, v: 10, where: 'corner', off: 12 },
  { t: 'hide', n: 3, kind: 'crate', gems: [5, 5] }, { t: 'hide', n: 2, kind: 'barrel', gems: [5, 10] }, { t: 'hide', n: 2, kind: 'steelcrate', gems: [10, 10] },
];
