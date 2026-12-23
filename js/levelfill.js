// Reachability flood-fill and automatic entity filling (pure).
import { World, buildHeights } from './collide.js';
import { P } from './controller.js';
import { rng, nodeRadius } from './levelgen.js';

export function makeWorld(spec) {
  const heights = buildHeights(spec.n, spec.cs, spec.height);
  // the world gets its own copy of the liquid: tides and levers move it, and the level definition must not change
  return new World({ n: spec.n, cs: spec.cs, heights, boxes: spec.boxes, killY: spec.killY, liquid: spec.liquid ? { ...spec.liquid } : null });
}

// Cells (1 m) reachable on foot from (sx,sz), plus virtual edges (gap/bridge links) supplied as pairs of node ids.
export function flood(spec, world, starts, opts = {}) {
  const n = spec.n, cs = spec.cs;
  const seen = new Uint8Array(n * n);
  const liq = spec.liquid ? spec.liquid.y + 0.25 : -1e9;
  const q = [];
  const push = (i, j) => { if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) return; const k = j * n + i; if (seen[k]) return; seen[k] = 1; q.push(i, j); };
  const hAt = (i, j) => world.sample((i + 0.5) * cs, (j + 0.5) * cs).h;
  // opts.blockers: closed gates / barriers as boxes; cells under them cannot be walked through
  const blk = opts.blockers || [];
  const blocked = (x, z, h) => { for (const b of blk) if (x > b.min[0] - 0.45 && x < b.max[0] + 0.45 && z > b.min[2] - 0.45 && z < b.max[2] + 0.45 && h < b.max[1] - 0.6 && h > b.min[1] - 1.5) return true; return false; };
  const ok = (i, j) => { const x = (i + 0.5) * cs, z = (j + 0.5) * cs, s = world.sample(x, z); return s.h > liq && s.ny >= P.walkN && !(blk.length && blocked(x, z, s.h)); };
  const run = () => {
    while (q.length) {
      const j = q.pop(), i = q.pop(), h = hAt(i, j);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (ni < 1 || nj < 1 || ni >= n - 1 || nj >= n - 1 || seen[nj * n + ni]) continue;
        const step = Math.hypot(di, dj) * cs;
        if (!ok(ni, nj)) continue;
        if (Math.abs(hAt(ni, nj) - h) > 0.62 * step) continue;
        seen[nj * n + ni] = 1; q.push(ni, nj);
      }
    }
  };
  for (const [x, z] of starts) push(Math.floor(x / cs), Math.floor(z / cs));
  run();
  // virtual links: iterate until stable
  const vlinks = (spec.links || []).filter((l) => l.type === 'gap' || l.type === 'bridge' || l.type === 'ferry' || l.type === 'walk' || l.type === 'cliff');
  let changed = true;
  while (changed) {
    changed = false;
    for (const l of vlinks) {
      for (const [a, b] of (l.oneWay ? [[l.a, l.b]] : [[l.a, l.b], [l.b, l.a]])) {
        const A = spec.nodes[a], B = spec.nodes[b];
        if (seen[Math.floor(A.z / cs) * n + Math.floor(A.x / cs)] && !seen[Math.floor(B.z / cs) * n + Math.floor(B.x / cs)]) {
          push(Math.floor(B.x / cs), Math.floor(B.z / cs)); run(); changed = true;
        }
      }
    }
  }
  return seen;
}

// ---- route knowledge: which links carry the main route, and how far a spot is from any path
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}
export function mainRoute(spec) {
  const nodes = spec.nodes, ids = Object.keys(nodes), adj = {};
  for (const k of ids) adj[k] = [];
  for (const l of spec.links) { adj[l.a].push([l.b, l]); if (!l.oneWay) adj[l.b].push([l.a, l]); }
  const start = ids.find((k) => Math.hypot(nodes[k].x - spec.spawn[0], nodes[k].z - spec.spawn[2]) < nodeRadius(nodes[k]) + 1) || ids[0];
  const ex = spec.entities.find((e) => e.t === 'exit');
  const goal = ex ? ids.find((k) => Math.hypot(nodes[k].x - ex.x, nodes[k].z - ex.z) <= nodeRadius(nodes[k]) + 0.5) : null;
  const prev = { [start]: null }, q = [start];
  for (let i = 0; i < q.length; i++) for (const [to, l] of adj[q[i]]) if (!(to in prev)) { prev[to] = [q[i], l]; q.push(to); }
  const links = new Set(), path = [];
  for (let k = goal; k && prev[k]; k = prev[k][0]) { links.add(prev[k][1]); path.unshift(k); }
  if (goal) path.unshift(start);
  return { start, goal, links, path };
}
// distance from (x,z) to the nearest link line or node centre: small = on a path, large = a quiet corner
export function routeDist(spec, x, z) {
  let d = 1e9;
  for (const s of spec.segs) d = Math.min(d, segDist(x, z, s.A.x, s.A.z, s.B.x, s.B.z));
  for (const nd of Object.values(spec.nodes)) d = Math.min(d, Math.hypot(x - nd.x, z - nd.z));
  return d;
}

export const GEM_GROUP_GAP = 9;     // metres between any two groups of gems: no carpets
const BREAKS = new Set(['crate', 'barrel', 'hay', 'steelcrate', 'ironchest', 'vase', 'chest', 'keg']);

// Turn def.fill rules into entities placed on reachable cells.
// Gem rules:   trail (a short breadcrumb that points somewhere), cluster (3 in a quiet corner), single (one valuable gem)
// Hiding:      hide (a breakable tucked behind cover with one gem peeking out), stash (a hidden cache that counts as a secret)
// Encounters:  camp (a gang around a point), guard (at a crossing), enemy (loose, but never by a checkpoint or a small landing)
export function applyFill(spec, rules) {
  const world = makeWorld(spec);
  const seen = flood(spec, world, [[spec.spawn[0], spec.spawn[2]]]);
  spec.reach = seen;
  const r = rng(spec.seed * 104729 + 3), n = spec.n, cs = spec.cs;
  const cellOk = (x, z) => x > 2 && z > 2 && x < spec.size - 2 && z < spec.size - 2 && !!seen[Math.floor(z / cs) * n + Math.floor(x / cs)];
  const taken = [], groups = [], covers = [];
  for (const e of spec.entities) { if (e.x === undefined) continue; taken.push([e.x, e.z, e.t === 'gem' ? 0.6 : 1.3]); if (e.t === 'gem') groups.push([e.x, e.z]); }
  for (const b of spec.boxes) {
    const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, hw = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]) / 2;
    taken.push([cx, cz, hw + 1.2]);
    if (hw < 2.6 && b.max[1] - b.min[1] > 1.6 && !b.move) covers.push([cx, cz, hw]);
  }
  for (const nd of Object.values(spec.nodes)) if (nd.noFill) taken.push([nd.x, nd.z, nodeRadius(nd)]);
  for (const c of spec.def.clear || []) if (c[2] < 9) taken.push(c);      // rooms and set pieces a level keeps free
  const low = spec.def.low.h;
  // places an enemy may never be put: the start, checkpoints, and the small landings of jumps
  const calm = [[spec.spawn[0], spec.spawn[2], 18]];
  for (const e of spec.entities) if (e.t === 'lantern' || e.t === 'portal' || e.t === 'giver') calm.push([e.x, e.z, 8]);
  for (const l of spec.links) if (l.type === 'gap' || l.type === 'bridge' || l.type === 'ferry') for (const k of [l.a, l.b]) { const nd = spec.nodes[k], rr = nodeRadius(nd); if (rr < 7.5) calm.push([nd.x, nd.z, rr + 1.5]); }
  const isCalm = (x, z) => calm.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2]);

  const cellsFor = (rule) => {
    const out = [];
    for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
      if (!seen[j * n + i]) continue;
      const x = (i + 0.5) * cs, z = (j + 0.5) * cs, h = world.sample(x, z).h;
      if (rule.where === 'low' && h > low + 1.5) continue;
      if (rule.where === 'high' && h <= low + 1.5) continue;
      if (rule.node) { const nd = spec.nodes[rule.node]; if (Math.hypot(x - nd.x, z - nd.z) > nodeRadius(nd) * (rule.frac || 1)) continue; }
      if (rule.near) { const [nx, nz, nr] = rule.near; if (Math.hypot(x - nx, z - nz) > nr) continue; }
      if (rule.where === 'corner' && routeDist(spec, x, z) < (rule.off || 9)) continue;
      if (rule.where === 'path' && routeDist(spec, x, z) > 3.5) continue;
      // keep 3 m clear of cliff edges so nothing dangles
      const e = Math.max(Math.abs(world.sample(x + 2.5, z).h - h), Math.abs(world.sample(x - 2.5, z).h - h), Math.abs(world.sample(x, z + 2.5).h - h), Math.abs(world.sample(x, z - 2.5).h - h));
      if (e > 1.4) continue;
      out.push([x, z]);
    }
    return out;
  };
  const free = (x, z, rad) => { for (const t of taken) if (Math.hypot(x - t[0], z - t[1]) < Math.max(rad, t[2])) return false; return true; };
  const farFromGems = (x, z, gap = GEM_GROUP_GAP) => groups.every((g) => Math.hypot(x - g[0], z - g[1]) >= gap);
  const put = (add, x, z, rad) => { for (const e of add) spec.entities.push(e); taken.push([x, z, rad]); };
  const cornerCells = cellsFor({ where: 'corner', off: 8 });
  let secretN = spec.entities.filter((e) => e.t === 'secret').length;

  for (const rule of rules) {
    const want = rule.n || 1; let placed = 0, tries = 0;
    // ---- tucked behind cover: a tree, rock or pillar between it and the path, one gem peeking round the side
    if (rule.t === 'hide' || rule.t === 'stash') {
      const order = covers.map((c, i) => [c, r()]).sort((a, b) => a[1] - b[1]).map((q) => q[0]);
      for (const c of order) {
        if (placed >= want) break;
        // direction away from the nearest path
        let best = 1e9, ax = 0, az = 0;
        for (const s of spec.segs) { const dx = s.B.x - s.A.x, dz = s.B.z - s.A.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((c[0] - s.A.x) * dx + (c[1] - s.A.z) * dz) / l2)), qx = s.A.x + dx * t, qz = s.A.z + dz * t, d = Math.hypot(c[0] - qx, c[1] - qz); if (d < best) { best = d; ax = c[0] - qx; az = c[1] - qz; } }
        if (best < 3 || best > 26) continue;
        const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
        const x = c[0] + ax * (c[2] + 1.25), z = c[1] + az * (c[2] + 1.25);
        if (!cellOk(x, z) || !free(x, z, 1.6) || (rule.where === 'low' && world.sample(x, z).h > low + 1.5)) continue;
        const gx = c[0] - az * (c[2] + 1.0) + ax * 0.5, gz = c[1] + ax * (c[2] + 1.0) + az * 0.5;   // the clue: a gem at the side of the cover
        const add = [];
        if (rule.t === 'stash') { add.push({ t: rule.kind || 'ironchest', x, z, gems: rule.gems || [10, 10, 25], yaw: Math.atan2(-ax, -az) }, { t: 'secret', id: 's' + (++secretN), x, z, r: 2.6 }); }
        else add.push({ t: rule.kind || 'crate', x, z, gems: rule.gems || [5, 5], yaw: r() * 6.283 });
        if (cellOk(gx, gz) && free(gx, gz, 0.8) && farFromGems(gx, gz, 4)) { add.push({ t: 'gem', x: gx, z: gz, v: rule.clue || 2 }); groups.push([gx, gz]); }
        put(add, x, z, 2.2); placed++;
      }
      // not enough cover: fall back to quiet corners, still with a clue gem a step toward the path
      while (placed < want && tries++ < want * 60 && cornerCells.length) {
        const [x, z] = cornerCells[Math.floor(r() * cornerCells.length)];
        if (!free(x, z, 2.6)) continue;
        const add = rule.t === 'stash' ? [{ t: rule.kind || 'ironchest', x, z, gems: rule.gems || [10, 10, 25], yaw: r() * 6.283 }, { t: 'secret', id: 's' + (++secretN), x, z, r: 2.6 }] : [{ t: rule.kind || 'crate', x, z, gems: rule.gems || [5, 5], yaw: r() * 6.283 }];
        put(add, x, z, 2.6); placed++;
      }
      continue;
    }
    const cells = cellsFor(rule);
    if (!cells.length) continue;
    while (placed < want && tries++ < want * 80) {
      const [x, z] = cells[Math.floor(r() * cells.length)];
      const sd = Math.hypot(x - spec.spawn[0], z - spec.spawn[2]);
      if (sd < 3) continue;
      const add = []; let rad = rule.gap || 2.5, gem = false;
      switch (rule.t) {
        // a breadcrumb of 3-5 gems, 1.7 m apart, heading for the nearest quiet corner (or rule.to): it leads somewhere
        case 'trail': {
          let tx, tz;
          if (rule.to) [tx, tz] = rule.to; else { let bd = 1e9; for (let k = 0; k < 24 && cornerCells.length; k++) { const c = cornerCells[Math.floor(r() * cornerCells.length)], d = Math.hypot(c[0] - x, c[1] - z); if (d > 6 && d < bd) { bd = d; tx = c[0]; tz = c[1]; } } }
          if (tx === undefined) { const a = r() * 6.283; tx = x + Math.cos(a) * 10; tz = z + Math.sin(a) * 10; }
          const dl = Math.hypot(tx - x, tz - z) || 1, cnt = rule.count || 4;
          for (let i = 0; i < cnt; i++) add.push({ t: 'gem', x: x + (tx - x) / dl * i * 1.7, z: z + (tz - z) / dl * i * 1.7, v: i === cnt - 1 && rule.tip ? rule.tip : rule.v || 1 });
          gem = true; rad = 1; break;
        }
        case 'cluster': for (let i = 0; i < (rule.count || 3); i++) { const a = i * 2.094 + r(); add.push({ t: 'gem', x: x + Math.cos(a) * 0.7, z: z + Math.sin(a) * 0.7, v: rule.v || 5 }); } gem = true; rad = 1.4; break;
        case 'single': add.push({ t: 'gem', x, z, v: rule.v || 10 }); gem = true; rad = 1; break;
        // legacy shapes, kept small: a pile is 3 gems, and a ring is allowed only where a rule says it teaches something
        case 'pile': for (let i = 0; i < Math.min(3, rule.count || 3); i++) { const a = i * 2.4, rr = 0.5 * Math.sqrt(i); add.push({ t: 'gem', x: x + Math.cos(a) * rr, z: z + Math.sin(a) * rr, v: rule.v || 1 }); } gem = true; rad = 1.2; break;
        case 'ring': if (!rule.teach) { placed = want; break; } for (let i = 0; i < (rule.count || 6); i++) { const a = (i / (rule.count || 6)) * 6.283; add.push({ t: 'gem', x: x + Math.cos(a) * (rule.r || 2), z: z + Math.sin(a) * (rule.r || 2), v: rule.v || 1 }); } gem = true; rad = (rule.r || 2) + 0.5; break;
        case 'line': { const a = r() * 6.283, cnt = Math.min(4, rule.count || 4); for (let i = 0; i < cnt; i++) add.push({ t: 'gem', x: x + Math.cos(a) * i * 1.7, z: z + Math.sin(a) * i * 1.7, v: rule.v || 1 }); gem = true; rad = 1; break; }
        case 'crate': case 'vase': case 'chest': case 'barrel': case 'hay': case 'steelcrate': case 'ironchest': case 'keg':
          add.push({ t: rule.t, x, z, gems: rule.gems || (rule.t === 'keg' ? undefined : [2, 2]), yaw: r() * 6.283 }); break;
        case 'enemy': if (isCalm(x, z)) continue; add.push({ t: 'enemy', kind: rule.kind, x, z, patrol: rule.patrol === undefined ? 5 : rule.patrol, m: rule.m }); break;
        case 'nest': if (isCalm(x, z)) continue; add.push({ t: 'nest', x, z, spawn: rule.spawn, m: rule.m }); rad = 5; break;
        // an encounter: a gang of mixed enemies around one spot, with something worth having in the middle
        case 'camp': {
          if (isCalm(x, z) || !free(x, z, 5)) continue;
          if (rule.prize !== false) add.push({ t: rule.prize || 'ironchest', x, z, gems: rule.gems || [10, 10, 25], yaw: r() * 6.283 });
          let k = 0; const tot = rule.kinds.reduce((a, q) => a + q[1], 0);
          for (const [kind, cnt] of rule.kinds) for (let i = 0; i < cnt; i++, k++) { const a = (k / tot) * 6.283 + 0.4; add.push({ t: 'enemy', kind, x: x + Math.cos(a) * 3.2, z: z + Math.sin(a) * 3.2, patrol: kind === 'spitter' || kind === 'totem' ? 0 : 4.5, m: rule.m }); }
          rad = 6; break;
        }
        case 'moth': add.push({ t: 'moth', x, z, h: 1.4 + r() * 0.8 }); break;
        case 'lantern': add.push({ t: 'lantern', x, z, yaw: rule.yaw || 0 }); break;
        default: break;
      }
      if (!add.length) continue;
      if (gem ? !farFromGems(x, z, rule.gap || GEM_GROUP_GAP) || !free(x, z, 1) : !free(x, z, rad)) continue;
      if (gem && add.some((e) => !free(e.x, e.z, 0.6))) continue;      // no crumb in a wall or in a place the level keeps free
      // reject anything that would sit off reachable ground
      if (add.some((e) => !cellOk(e.x, e.z))) continue;
      put(add, x, z, rad); if (gem) groups.push([x, z], [add[add.length - 1].x, add[add.length - 1].z]);
      placed++;
    }
  }
}

// Gems along links, sparingly: an arc of three over every jump (it shows the way across), and a short breadcrumb
// at the mouth of every side path (it draws the eye off the main route). Nothing along the main road.
export function linkTrails(spec, v = 1) {
  const main = mainRoute(spec).links;
  for (const s of spec.segs) {
    if (s.L.gems === false) continue;
    if (s.type === 'cliff') continue; const air = s.type === 'gap' || s.type === 'bridge' || s.type === 'ferry' || s.type === 'walk';
    if (air) {
      if (s.type !== 'gap') continue;
      for (let i = 1; i <= 3; i++) { const u = i / 4, along = s.ra + s.run * u; spec.entities.push({ t: 'gem', x: s.A.x + s.dx * along, z: s.A.z + s.dz * along, y: s.A.h + (s.B.h - s.A.h) * u + 0.9 + Math.sin(u * Math.PI) * Math.min(1.4, s.run * 0.2), v: Math.max(2, v) }); }
    } else if (!main.has(s.L) && s.run > 7) {
      for (let i = 0; i < 3; i++) { const along = s.ra + 1.5 + i * 1.8; spec.entities.push({ t: 'gem', x: s.A.x + s.dx * along, z: s.A.z + s.dz * along, v: i === 2 ? Math.max(2, v) : v }); }
    }
  }
}
