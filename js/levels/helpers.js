// Level-authoring helpers: plain entity and box builders, so a level file reads like a description of the place.
// Rule of the game: WOOD burns (crate, barrel, hay, thicket, plank wall, rope, keg) and METAL gets charged
// (steel crate, iron chest, cage, grate, lever, bell).

// ---- gems
export const gem = (x, z, v = 1, y) => ({ t: 'gem', x, z, v, y });
export function gemLine(x0, z0, x1, z1, n, v = 1, y) {
  const o = []; for (let i = 0; i < n; i++) { const f = n === 1 ? 0 : i / (n - 1); o.push(gem(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, v, y)); } return o;
}
export function gemRing(cx, cz, r, n, v = 1, y) {
  const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push(gem(cx + Math.cos(a) * r, cz + Math.sin(a) * r, v, y)); } return o;
}
export function gemPile(cx, cz, v = 1, n = 3) {
  const o = []; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.5 * Math.sqrt(i); o.push(gem(cx + Math.cos(a) * r, cz + Math.sin(a) * r, v)); } return o;
}
// a breadcrumb: n gems 1.7 m apart from (x0,z0) heading for (x1,z1); the last one can be worth more
export function trail(x0, z0, x1, z1, n = 4, v = 1, tip) {
  const d = Math.hypot(x1 - x0, z1 - z0) || 1, o = [];
  for (let i = 0; i < n; i++) o.push(gem(x0 + (x1 - x0) / d * i * 1.7, z0 + (z1 - z0) / d * i * 1.7, i === n - 1 && tip ? tip : v));
  return o;
}
// gems hung in the air along a jump or glide line
export function arc(x0, y0, z0, x1, y1, z1, n = 3, v = 2, lift = 1.2) {
  const o = []; for (let i = 1; i <= n; i++) { const u = i / (n + 1); o.push(gem(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u, v, y0 + (y1 - y0) * u + 0.9 + Math.sin(u * Math.PI) * lift)); } return o;
}

// ---- breakables
export const crate = (x, z, gems = [2, 2], o) => ({ t: 'crate', x, z, gems, ...o });
export const barrel = (x, z, gems = [2, 5], o) => ({ t: 'barrel', x, z, gems, ...o });
export const hay = (x, z, gems = [2], o) => ({ t: 'hay', x, z, gems, ...o });
export const steel = (x, z, gems = [5, 5], o) => ({ t: 'steelcrate', x, z, gems, ...o });
export const vase = (x, z, gems = [2], o) => ({ t: 'vase', x, z, gems, ...o });
export const chest = (x, z, gems = [5, 5, 10], yaw = 0, o) => ({ t: 'chest', x, z, gems, yaw, ...o });
export const ironchest = (x, z, gems = [10, 10, 25], yaw = 0, o) => ({ t: 'ironchest', x, z, gems, yaw, ...o });
export const keg = (x, z, id, o) => ({ t: 'keg', x, z, id, ...o });
export const fuse = (pts, to, o) => ({ t: 'fuse', pts, to, ...o });
export const cage = (x, z, gems = [10, 10], o) => ({ t: 'cage', x, z, gems, ...o });

// ---- blockers: wall(by, ...) where by = 'flame' (wood) | 'charge' (metal) | 'blast' (stone, kegs only)
export const wall = (by, x, z, w, d, o) => ({ t: 'barrier', by, x, z, w, d, h: 3.2, ...o });
export const thicket = (x, z, w, d, o) => wall('flame', x, z, w, d, { skin: 'thicket', h: 2.6, ...o });
export const planks = (x, z, w, d, o) => wall('flame', x, z, w, d, { skin: 'plank', ...o });
export const logdam = (x, z, w, d, o) => wall('flame', x, z, w, d, { skin: 'dam', h: 2.4, ...o });
export const grate = (x, z, w, d, o) => wall('charge', x, z, w, d, { skin: 'grate', ...o });
export const irondoor = (x, z, w, d, o) => wall('charge', x, z, w, d, { skin: 'door', ...o });
export const rubble = (x, z, w, d, o) => wall('blast', x, z, w, d, { skin: 'rubble', h: 2.8, ...o });
// a plank lid over a pit (burn it, or drop a weight through it). y = the rim height
export const hatch = (x, y, z, w, d, o) => ({ t: 'barrier', by: 'flame', flat: true, x, y, z, w, d, ...o });

// ---- puzzle pieces
export const brazier = (x, z, group, o) => ({ t: 'brazier', x, z, group, ...o });
export const lever = (x, z, group, o) => ({ t: 'lever', x, z, group, ...o });
export const bell = (x, z, o) => ({ t: 'bell', x, z, ...o });
export const rope = (x, z, group, o) => ({ t: 'rope', x, z, group, ...o });
export const gate = (x, z, w, d, group, o) => ({ t: 'gate', x, z, w, d, group, h: 3.4, ...o });
export const weight = (x, z, group, breaks, o) => ({ t: 'weight', x, z, group, breaks, ...o });
// a platform entity (top at y). Add wait:'group' for one that appears when a puzzle is solved.
export const plat = (x, y, z, w, d, o) => ({ t: 'plat', x, y, z, w, d, ...o });

// ---- missions, secrets, dragons
export const giver = (m, x, z, o) => ({ t: 'giver', m, x, z, ...o });
export const sign = (x, z, text, o) => ({ t: 'sign', x, z, text, ...o });
export const part = (m, x, z, look = 'gear', o) => ({ t: 'part', m, x, z, look, ...o });
export const ring = (m, i, x, y, z, yaw = 0, o) => ({ t: 'ring', m, i, x, y, z, yaw, ...o });
export const wooly = (m, x, z) => ({ t: 'wooly', m, x, z });
export const pen = (m, x, z, r = 5, gap = 0) => ({ t: 'pen', m, x, z, r, gap });
export const stall = (m, x, z, o) => ({ t: 'stall', m, x, z, ...o });
export const zone = (m, x, z, o) => ({ t: 'zone', m, x, z, ...o });
export const secret = (id, x, z, r = 3, o) => ({ t: 'secret', id, x, z, r, ...o });
export const dragon = (id, x, z, how = 'free', o) => ({ t: 'dragon', id, x, z, how, ...o });

// ---- creatures and furniture
export const enemy = (kind, x, z, patrol = 5, extra = {}) => ({ t: 'enemy', kind, x, z, patrol, ...extra });
// an encounter: a gang in a ring around (x,z). kinds = [['brute', 1], ['stroller', 3]]
export function camp(x, z, kinds, o = {}) {
  const out = [], tot = kinds.reduce((a, q) => a + q[1], 0); let k = 0;
  for (const [kind, n] of kinds) for (let i = 0; i < n; i++, k++) { const a = (k / tot) * Math.PI * 2 + (o.turn || 0.4); out.push({ t: 'enemy', kind, x: x + Math.cos(a) * (o.r || 3.2), z: z + Math.sin(a) * (o.r || 3.2), patrol: kind === 'spitter' || kind === 'totem' ? 0 : (o.patrol || 4.5), m: o.m, wait: o.wait, wave: o.wave, classic: o.classic && k % 2 === 1 ? true : undefined }); }
  return out;
}
export const nest = (x, z, o) => ({ t: 'nest', x, z, ...o });
export const moth = (x, z, h = 1.6, o) => ({ t: 'moth', x, z, h, ...o });
export const lantern = (x, z, yaw = 0) => ({ t: 'lantern', x, z, yaw });
export const elder = (x, z, tip, yaw = 0) => ({ t: 'elder', x, z, tip, yaw });
export const spring = (x, z, o) => ({ t: 'spring', x, z, ...o });
export const vent = (x, z, h = 10, o) => ({ t: 'vent', x, z, h, r: 2.4, power: 8.5, ...o });

// ---- structures (collision boxes with a skin). Heights are absolute.
export const block = (x, z, w, d, y0, y1, skin = 'stone', o) => ({ min: [x - w / 2, y0, z - d / 2], max: [x + w / 2, y1, z + d / 2], skin, ...o });
// a square tower with a ring of ledges spiralling up it, each an easy hop above the last. Returns boxes;
// `top` in the result names the height you end on.
export function tower(x, z, size, y0, y1, skin = 'stone', o = {}) {
  const s = size / 2, rise = o.rise || 1.2, lw = o.ledge || 3.2, out = [block(x, z, size, size, y0 - 1, y1, skin)];
  const ring = [[1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];
  const n = Math.ceil((y1 - y0) / rise) - 1, start = o.start || 0, dir = o.ccw ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const q = ring[(((start + i * dir) % 8) + 8) % 8], top = y0 + (i + 1) * rise, off = s + lw / 2 - 0.25;
    out.push(block(x + q[0] * off, z + q[1] * off, lw, lw, top - 0.5, top, o.ledgeSkin || 'wood'));
  }
  return out;
}
// a flight of walkable steps from (x0,z0) at y0 up to (x1,z1) at y1
export function stairs(x0, z0, x1, z1, y0, y1, w = 3, skin = 'stone') {
  const n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.4)), out = [], dx = (x1 - x0) / n, dz = (z1 - z0) / n, len = Math.hypot(dx, dz), ax = Math.abs(dx) >= Math.abs(dz);
  for (let i = 0; i < n; i++) { const top = y0 + (y1 - y0) * (i + 1) / n; out.push(block(x0 + dx * (i + 0.5), z0 + dz * (i + 0.5), ax ? len + 0.05 : w, ax ? w : len + 0.05, Math.min(y0, y1) - 1, top, skin)); }
  return out;
}
// three walls and a roof: a cave mouth or cellar open on one side ('n' 's' 'e' 'w' = the open side)
export function alcove(x, z, w, d, y0, h, open = 's', skin = 'stone') {
  const t = 0.8, out = [];
  if (open !== 'n') out.push(block(x, z - d / 2 - t / 2, w + t * 2, t, y0 - 1, y0 + h, skin));
  if (open !== 's') out.push(block(x, z + d / 2 + t / 2, w + t * 2, t, y0 - 1, y0 + h, skin));
  if (open !== 'w') out.push(block(x - w / 2 - t / 2, z, t, d, y0 - 1, y0 + h, skin));
  if (open !== 'e') out.push(block(x + w / 2 + t / 2, z, t, d, y0 - 1, y0 + h, skin));
  out.push(block(x, z, w + t * 2, d + t * 2, y0 + h, y0 + h + 0.7, skin));
  return out;
}
