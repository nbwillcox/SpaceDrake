// Level validator: node tools/validate.js [--fast] [levelId ...]
//
// 1. Puzzle solve (static, box-aware): starting from the spawn, repeatedly open whatever can be opened from where
//    Cinder can stand (burn wood, charge metal, light braziers, pull levers, set off kegs, finish missions) until
//    nothing changes. Then every gem, breakable, secret, mission target, Elder, lost dragon and the exit must be
//    reachable, every trigger must have opened something, and every gate must have opened (no softlock).
// 2. Traps: nowhere reachable may be a one-way pit with no way back to the start.
// 3. Blockers: every barrier and gate must actually seal something off (it cannot simply be walked round).
// 4. Design bar (rebuilt levels): landmark in sight from the start, loops, a signature mechanic, breakables of both
//    kinds, secrets, missions, a lost dragon, enemies kept away from checkpoints, no gem carpets.
// 5. Dynamic: the real controller, driven by the bot, crosses every jump/bridge/spring/vent link and walks the main
//    route from the spawn to the exit.
import { LEVELS } from '../js/levels/index.js';
import { buildSpec, nodeRadius, LIMITS } from '../js/levelgen.js';
import { makeWorld, flood } from '../js/levelfill.js';
import { World, buildHeights } from '../js/collide.js';
import { Player } from '../js/controller.js';
import { Bot } from '../js/bot.js';
import { Reach, STRONG } from '../js/reach.js';
import { Groups } from '../js/rules.js';
import { DRAGON } from '../js/dragons.js';

const DT = 1 / 120;
let bad = 0, QUIET = false;
const out = (...a) => { if (!QUIET) console.log(...a); };
const fail = (id, msg) => { bad++; out(`  FAIL ${msg}`); };

const TRIGGERS = new Set(['brazier', 'lever', 'bell', 'rope']);
const WOOD = new Set(['crate', 'barrel', 'hay', 'keg', 'rope', 'fuse']), METAL = new Set(['steelcrate', 'ironchest', 'cage', 'lever', 'bell', 'nest']);
const BREAKS = new Set(['crate', 'barrel', 'hay', 'keg', 'steelcrate', 'ironchest', 'cage', 'vase', 'chest']);
const at = (e) => `${e.t}${e.id ? '#' + e.id : ''} at ${Math.round(e.x)},${Math.round(e.z)}`;

// collision box an entity adds while it is closed / present (mirrors game.js)
export function entBox(e, y) {
  if (e.t === 'plat') { const w = e.w || 4, d = e.d || 4, h = e.h || 0.5; return { min: [e.x - w / 2, e.y - h, e.z - d / 2], max: [e.x + w / 2, e.y, e.z + d / 2], move: e.move, conv: e.conv }; }
  if (e.t === 'barrier' && e.flat) { const w = e.w || 3, d = e.d || 1.2; return { min: [e.x - w / 2, y - 0.3, e.z - d / 2], max: [e.x + w / 2, y, e.z + d / 2] }; }
  if (e.t === 'barrier') { const w = e.w || 3, d = e.d || 1.2, h = e.h || 3; return { min: [e.x - w / 2, y - 0.5, e.z - d / 2], max: [e.x + w / 2, y + h, e.z + d / 2] }; }
  if (e.t === 'gate') { const w = e.w || 4, d = e.d || 0.5, h = e.h || 3.2; return { min: [e.x - w / 2, y - 0.5, e.z - d / 2], max: [e.x + w / 2, y + h, e.z + d / 2] }; }
  return null;
}
const boxDist = (b, x, z) => Math.hypot(x - Math.min(b.max[0], Math.max(b.min[0], x)), z - Math.min(b.max[2], Math.max(b.min[2], z)));

// ---- the puzzle solve
export function solve(spec, world, opts = {}) {
  const E = spec.entities.filter((e) => !e.classic), notes = [];
  const yOf = new Map();
  for (const e of E) if (e.x !== undefined) yOf.set(e, e.y !== undefined ? e.y : world.groundAt(e.x, e.z, 999, 0.4, {}).y);
  const present = new Set(E.filter((e) => !e.wait && e.wave === undefined));
  const open = new Set(), on = new Set(), firedG = new Set(), doneM = new Set(), boomed = new Set();
  const byId = {}; for (const e of E) if (e.id !== undefined && e.t !== 'sunstone') byId[e.id] = e;
  const G = new Groups();
  for (const e of E) { if (e.group) { if (TRIGGERS.has(e.t)) G.addTrigger(e.group, e); else G.addTarget(e.group, e); } if (e.fires) G.addTrigger(e.fires, e); if (e.wait) G.addTarget(e.wait, e); }
  const missions = spec.missions || [];
  const isBlocker = (e) => e.t === 'barrier' || e.t === 'gate';
  const tide = spec.liquid && spec.liquid.tide;
  let liquidY = spec.liquid ? spec.liquid.y - (tide ? tide.amp : 0) : undefined;
  const closedExcept = opts.keepClosed;     // one blocker forced shut (for the "does it block anything" test)
  const later = (e) => opts.noShort && e.shortcut;                    // shortcuts opened from the far side do not count as another way in
  let R = null, F = null;
  const build = () => {
    const boxes = spec.boxes.slice();
    for (const e of present) { if ((isBlocker(e) && !open.has(e)) || e.t === 'plat') boxes.push(entBox(e, yOf.get(e))); }
    const nd = (k) => { const q = spec.nodes[k]; return [q.x, q.z, q.h]; };
    // jumps and bridges are proven by the bot below, so the solve may trust them. Rides (ferries, wheels) are NOT
    // trusted: the solve has to find its own way across on the moving platforms.
    const links = opts.strong ? spec.links.filter((l) => l.needs && firedG.has(l.needs)).map((l) => ({ a: nd(l.a), b: nd(l.b), oneWay: l.oneWay })) : spec.links.filter((l) => (l.type === 'gap' || l.type === 'bridge' || l.type === 'walk') && !l.ride && !l.solve && (!l.needs || firedG.has(l.needs))).map((l) => ({ a: nd(l.a), b: nd(l.b), oneWay: l.oneWay }));
    R = new Reach(spec, world, { cap: opts.strong ? STRONG : undefined, boxes, liquidY, links, springs: [...present].filter((e) => e.t === 'spring').map((e) => ({ x: e.x, z: e.z, y: yOf.get(e), power: e.power || 19 })), vents: [...present].filter((e) => e.t === 'vent' && !e.pulse || e.t === 'vent').map((e) => ({ x: e.x, z: e.z, y: yOf.get(e), h: e.h || 12 })) });
    F = R.flood([[spec.spawn[0], spec.spawn[2]]]);
    return boxes;
  };
  // how close Cinder must stand to use a thing (walls stop fire and horns, so these are kept tight)
  const near = (e, rad = 1.7, up = 1.6, down = 1.6) => R.near(F, e.x, e.z, yOf.get(e), rad, up, down);
  // a thing floating in the air (ring, gem over a jump): some reachable ledge must be high and close enough to glide through it
  // (also: anything a spring or vent launch can carry her through)
  const nearAir = (x, z, y) => { for (const [u, apexH] of R.boost) { if (!F[u]) continue; const c = (u / 5) | 0, d = Math.hypot((c % R.n) + 0.5 - x, ((c / R.n) | 0) + 0.5 - z); if (y <= apexH + 1.2 && d <= 3 + 0.8 * 4.5 * Math.max(0, apexH - y + 1)) return true; } const n = R.n, cs = R.cs, i0 = Math.floor(x / cs), j0 = Math.floor(z / cs), rr = 22; for (let dj = -rr; dj <= rr; dj++) for (let di = -rr; di <= rr; di++) { const i = i0 + di, j = j0 + dj; if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) continue; const c = j * n + i, d = Math.hypot(di, dj) * cs; for (let k = 0; k < R.cnt[c]; k++) { const u = c * 5 + k; if (!F[u]) continue; const h = R.H[u]; if (!R.sl[u] && h + 2.8 >= y && d <= 5 + 0.8 * 4.5 * Math.max(0, h + 2 - y)) return true; } } return false; };
  const reachable = (e) => {
    if (e.t === 'gem' || e.t === 'ring') return e.y !== undefined ? (R.near(F, e.x, e.z, e.y, e.t === 'ring' ? 2.2 : 1.9, 3.0, 1.6) || nearAir(e.x, e.z, e.y)) : near(e, 1.8, 3.0, 1.6);
    if (e.t === 'fuse') return R.near(F, e.pts[0][0], e.pts[0][1], world.sample(e.pts[0][0], e.pts[0][1]).h, 2.6, 1.6, 1.6);
    if (e.t === 'barrier' || e.t === 'gate') { const b = entBox(e, yOf.get(e)); return R.near(F, e.x, e.z, yOf.get(e), Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]) / 2 + 2.4, 3, 3); }
    if (e.t === 'moth') return near(e, 3.2, 3.5, 2);
    if (e.t === 'sunstone' || e.t === 'part' || e.t === 'zone') return near(e, 2.2, 2.8, 1.6);
    if (e.t === 'plat' || e.t === 'tide' || e.t === 'turn' || e.t === 'smash' || e.t === 'weight' || e.t === 'catapult' || e.t === 'gust' || e.t === 'rival' || e.t === 'roost' || e.t === 'wheel' || e.t === 'party' || e.t === 'beam' || e.t === 'glow') return true;
    if (e.t === 'enemy' && e.kind === 'diver') return near(e, 6, 6, 6);
    return near(e);
  };
  const mTargets = (m) => E.filter((e) => e.m === m.id);
  let boxes = null, guard = 0, changed = true;
  while (changed && guard++ < 24) {
    changed = false; boxes = build();
    const flip = (set, e) => { if (!set.has(e)) { set.add(e); changed = true; } };
    for (const e of present) {
      if (e === closedExcept) continue;
      if (e.t === 'barrier' && !open.has(e) && (e.by === 'flame' || e.by === 'charge' || e.by === undefined) && reachable(e)) flip(open, e);
    }
    // powder kegs: lit directly, or by a fuse whose near end can be reached
    for (const k of present) {
      if (k.t !== 'keg' || boomed.has(k)) continue;
      const lit = near(k, 2.2) || E.some((f) => f.t === 'fuse' && present.has(f) && f.to === k.id && reachable(f));
      if (!lit) continue;
      flip(boomed, k); if (k.fires) flip(on, k);
      for (const b of present) if (b.t === 'barrier' && b !== closedExcept && !open.has(b) && boxDist(entBox(b, yOf.get(b)), k.x, k.z) <= (k.r || 5)) flip(open, b);
    }
    for (const e of present) {
      if (on.has(e)) continue;
      if (TRIGGERS.has(e.t) && e.group && (reachable(e) || (e.t === 'brazier' && E.some((f) => f.t === 'fuse' && present.has(f) && f.to === e.id && reachable(f))))) flip(on, e);
      else if (e.fires && e.t !== 'keg' && reachable(e)) flip(on, e);
    }
    for (const g of Object.values(G.g)) {
      if (firedG.has(g.id) || !g.triggers.length || !g.triggers.every((t) => on.has(t))) continue;
      firedG.add(g.id); changed = true;
      for (const t of g.targets) {
        if (t === closedExcept || later(t)) continue;
        if (t.t === 'gate') open.add(t);
        else if (t.t === 'tide') liquidY = Math.min(liquidY, t.y - (tide ? tide.amp : 0));
        else if (t.t === 'smash' || t.t === 'weight' || t.t === 'catapult') { const o = byId[t.breaks]; if (o && o !== closedExcept) open.add(o); }
        else if (t.wait === g.id) present.add(t);
      }
    }
    for (const m of missions) {
      if (doneM.has(m.id)) continue;
      const tg = mTargets(m).filter((e) => e.t !== 'giver' || true);
      if (tg.length && tg.every((e) => (e.wave !== undefined ? R.near(F, e.x, e.z, yOf.get(e), 4, 2, 2) : !present.has(e) ? false : reachable(e)))) {
        doneM.add(m.id); changed = true;
        for (const t of E) if (t.wait === 'mission:' + m.id) present.add(t); else if (t.t === 'gate' && t.group === 'mission:' + m.id && t !== closedExcept && !later(t)) open.add(t);
        for (const t of tg) if (t.wave !== undefined) present.add(t);
      }
    }
  }
  return { E, R, F, boxes, present, open, on, firedG, doneM, G, yOf, reachable, liquidY, notes, missions, isBlocker };
}

// ---- dynamic helpers (the real controller)
function applyGusts(world, spec, p, dt) {
  if (p.onGround) return;
  for (const e of spec.entities) {
    if (e.t !== 'gust') continue;
    const turn = spec.entities.find((t) => t.t === 'turn' && t.gust === e.id), dx = turn ? turn.dx : (e.dx === undefined ? 1 : e.dx), dz = turn ? turn.dz : (e.dz || 0);
    const by = e.y !== undefined ? e.y : world.groundAt(e.x, e.z, 999, 0, {}).y;
    if (Math.hypot(p.x - e.x, p.z - e.z) < (e.r || 6) && p.y > by - 1 && p.y < by + (e.h || 14)) { p.vx += dx * (e.force || 26) * dt; p.vz += dz * (e.force || 26) * dt; p.carryT = Math.max(p.carryT, 0.25); }
  }
}
function applyVents(world, spec, p) {
  for (const e of spec.entities) {
    if (e.t !== 'vent') continue;
    const by = world.groundAt(e.x, e.z, 999, 0, {}).y;
    if (Math.hypot(p.x - e.x, p.z - e.z) < e.r && p.y > by - 0.5 && p.y < by + e.h) p.updraft = e.power * Math.min(1, (by + e.h - p.y) / 2.5);
  }
}
function springHop(world, spec, from, to, link) {
  const A = spec.nodes[from], B = spec.nodes[to], sp = link.spring;
  const p = new Player(world, A.x, world.groundAt(A.x, A.z, 999, 0.4, {}).y + 0.1, A.z, 0);
  for (let i = 0; i < 40; i++) p.step(DT, { mx: 0, mz: 0 });
  const bot = new Bot(world, p);
  const by = world.groundAt(sp.x, sp.z, 999, 0, {}).y;
  let t = 0, phase = 0;
  while (t < 40) {
    world.updateBoxes(DT);
    let inp;
    if (phase === 0) {
      inp = bot.think(DT, sp.x, sp.z, 'walk', 0);
      if (Math.hypot(p.x - sp.x, p.z - sp.z) < 0.7 && p.y <= by + 0.9 && p.vy <= 2) { p.bounce(sp.power || 21); phase = 1; bot.hasJumped = true; }
    } else { inp = bot.think(DT, B.x, B.z, 'gap', B.h); inp.jumpHeld = true; }
    p.step(DT, inp); t += DT;
    if (p.dead) return { ok: false, why: 'fell', t, x: p.x, z: p.z };
    if (phase === 1 && Math.hypot(p.x - B.x, p.z - B.z) < 1.8 && p.onGround && Math.abs(p.y - B.h) < 1.3) return { ok: true, t };
  }
  return { ok: false, why: 'timeout', t, x: p.x, z: p.z };
}
function ventHop(world, spec, from, to, link) {
  const A = spec.nodes[from], B = spec.nodes[to], v = link.vent;
  const p = new Player(world, A.x, world.groundAt(A.x, A.z, 999, 0.4, {}).y + 0.1, A.z, 0);
  for (let i = 0; i < 40; i++) p.step(DT, { mx: 0, mz: 0 });
  const bot = new Bot(world, p);
  let t = 0, phase = 0;
  while (t < 40) {
    world.updateBoxes(DT); applyVents(world, spec, p);
    let inp;
    if (phase === 0) { inp = bot.think(DT, v.x, v.z, 'walk', 0); if (Math.hypot(p.x - v.x, p.z - v.z) < 0.8) phase = 1; }
    else if (phase === 1) { inp = { mx: (v.x - p.x) * 0.5, mz: (v.z - p.z) * 0.5, jumpPressed: false, jumpHeld: true }; if (p.y > B.h + 1.2) { phase = 2; bot.hasJumped = true; } }
    else inp = bot.think(DT, B.x, B.z, 'gap', B.h);
    p.step(DT, inp); t += DT;
    if (p.dead) return { ok: false, why: 'fell', t, x: p.x, z: p.z };
    if (phase === 2 && Math.hypot(p.x - B.x, p.z - B.z) < 1.8 && p.onGround && Math.abs(p.y - B.h) < 1.3) return { ok: true, t };
  }
  return { ok: false, why: 'timeout', t, x: p.x, z: p.z };
}
function hop(world, spec, from, to, link, mode) {
  const A = spec.nodes[from], B = spec.nodes[to];
  const p = new Player(world, A.x, world.groundAt(A.x, A.z, 999, 0.4, {}).y + 0.1, A.z, 0);
  return runBot(world, p, [[B.x, B.z, B.h]], mode, link ? 35 : 40, from, A, B);
}
let SPEC = null;
function runBot(world, p, targets, mode, maxT, from, A, B) {
  const bot = new Bot(world, p);
  let t = 0, ti = 0, lastD = 1e9, stall = 0;
  const dx0 = B.x - A.x, dz0 = B.z - A.z, l0 = Math.hypot(dx0, dz0);
  if (mode !== 'walk') {
    const e = nodeRadius(A) * 0.85;
    p.x = A.x + dx0 / l0 * e; p.z = A.z + dz0 / l0 * e; p.y = world.groundAt(p.x, p.z, 999, 0.4, {}).y + 0.05;
    p.yaw = Math.atan2(dx0, dz0);
    for (let i = 0; i < 60; i++) p.step(DT, { mx: 0, mz: 0 });
    p.x = A.x + dx0 / l0 * (e - 3); p.z = A.z + dz0 / l0 * (e - 3);
    for (let i = 0; i < 30; i++) p.step(DT, { mx: 0, mz: 0 });
  }
  while (t < maxT) {
    world.updateBoxes(DT);
    const [tx, tz, th] = targets[ti];
    const inp = bot.think(DT, tx, tz, mode, th);
    if (SPEC) applyGusts(world, SPEC, p, DT);
    p.step(DT, inp); t += DT;
    const d = Math.hypot(p.x - tx, p.z - tz);
    if (d < 1.6 && p.onGround && Math.abs(p.y - th) < 1.2) { if (++ti >= targets.length) return { ok: true, t }; }
    if (p.dead) return { ok: false, why: 'fell', t, x: p.x, z: p.z };
    if (Math.floor(t * 2) !== Math.floor((t - DT) * 2)) { if (d > lastD - 0.2 && p.onGround) stall++; else stall = 0; lastD = d; if (stall > 14) return { ok: false, why: 'stuck', t, x: p.x, z: p.z }; }
  }
  return { ok: false, why: 'timeout', t, x: p.x, z: p.z };
}

export function validateDef(id, def, quiet, fast) {
  QUIET = !!quiet; bad = 0;
  out(`\n== ${id}`);
  if (def.kind === 'flight' || def.kind === 'boss') { out(`  ${def.kind} level: no node graph, checked in the browser`); return 0; }
  const spec = buildSpec(def);
  const world = makeWorld(spec);
  SPEC = spec;
  for (const s of spec.segs) if (s.type !== 'cliff' && s.type !== 'gap' && s.type !== 'bridge' && s.type !== 'walk' && s.type !== 'ferry' && s.slope > LIMITS.rampSlope) fail(id, `ramp ${s.L.a}->${s.L.b} slope ${s.slope.toFixed(2)} > ${LIMITS.rampSlope}`);

  // ---- 1. puzzle solve and reachability
  const S = solve(spec, world), { E, R, F, G } = S;
  for (const l of G.lint()) if (!/^group mission:/.test(l)) fail(id, l);
  for (const g of Object.values(G.g)) if (g.triggers.length && g.targets.length && !S.firedG.has(g.id)) { const miss = g.triggers.filter((t) => !S.on.has(t)); fail(id, `group ${g.id} can never fire (softlock): ${miss.map(at).join('; ')} cannot be reached`); }
  for (const e of E) {
    if (TRIGGERS.has(e.t) && !e.group && !e.m) fail(id, `${at(e)} looks interactive but does nothing (no group, no mission)`);
    if (e.t === 'gate' && !S.open.has(e)) fail(id, `${at(e)} never opens`);
    if (e.t === 'barrier' && !S.open.has(e)) fail(id, `${at(e)} can never be opened (${e.by || 'charge'})`);
  }
  for (const m of S.missions) { if (!E.some((e) => e.m === m.id && e.t !== 'giver')) fail(id, `mission ${m.id} has no targets`); else if (!S.doneM.has(m.id)) fail(id, `mission ${m.id} cannot be completed: ${E.filter((e) => e.m === m.id && !(S.present.has(e) && S.reachable(e)) && e.wave === undefined).slice(0, 3).map(at).join('; ')}`); if (!E.some((e) => e.m === m.id && e.t === 'giver')) fail(id, `mission ${m.id} has no giver (nobody tells the player about it)`); }
  let lost = 0; const kinds = {};
  for (const e of E) {
    if (e.x === undefined && e.t !== 'fuse') continue;
    kinds[e.t] = (kinds[e.t] || 0) + 1;
    if (!S.present.has(e)) { fail(id, `${at(e)} waits on "${e.wait || 'wave'}" which never happens`); continue; }
    if (!S.reachable(e)) { lost++; if (lost <= 6) fail(id, `${at(e)}${e.y !== undefined ? ' y=' + e.y.toFixed(1) : ''} cannot be reached`); }
  }
  if (lost > 6) fail(id, `...and ${lost - 6} more unreachable things`);
  for (const nd of Object.values(spec.nodes)) if (!R.near(F, nd.x, nd.z, nd.h, Math.max(2.5, nodeRadius(nd) * 0.9), 2, 2)) fail(id, `node ${nd.id} not reachable`);

  // ---- 2. one-way traps (in the fully opened level)
  if (!fast) {
    // (a pocket at the water's edge is not a trap: wading in puts Cinder back on her last safe ground, free of charge)
    const wet = spec.liquid && spec.liquid.kind !== 'lava' ? S.liquidY + 0.9 : -1e9;
    const Bk = R.back(F, [[spec.spawn[0], spec.spawn[2]]]), tr = R.diff(F, Bk, 3, wet);
    if (tr.count > 25) fail(id, `one-way trap: ${tr.count} m2 of ground has no way back to the start, e.g. ${tr.at.map((p) => p.join(',')).join(' | ')}`);
    // ---- 3. every blocker must seal something
    for (const b of E) {
      if (!S.isBlocker(b) || b.deco) continue;
      const test = (full, o) => { const S2 = solve(spec, world, { keepClosed: b, ...o }); return [full.R.count(full.F) - S2.R.count(S2.F), E.filter((e) => e !== b && e.x !== undefined && full.present.has(e) && full.reachable(e) && !(S2.present.has(e) && S2.reachable(e))), S2]; };
      let [lostN, cut, S2] = test(S, {});
      if (lostN < 25 && !cut.length && !b.shortcut && E.some((e) => e.shortcut)) [lostN, cut, S2] = test(S.plain = S.plain || solve(spec, world, { noShort: true }), { noShort: true });
      const k2 = {}; for (const e of cut) k2[e.t] = (k2[e.t] || 0) + 1;
      if (lostN < 25 && !cut.length && b.shortcut) { out(`  ${b.t} at ${Math.round(b.x)},${Math.round(b.z)}: a shortcut, opened from the far side`); continue; }
      if (lostN < 25 && !cut.length && process.env.TRACE) { const [tx, tz, ty] = process.env.TRACE.split(',').map(Number); out('  trace: ' + JSON.stringify(S2.R.trace(tx, tz, ty))); }
      if (lostN < 25 && !cut.length) fail(id, `${at(b)} blocks nothing: everything behind it can be reached another way`);
      else out(`  ${b.t}${b.by ? '(' + b.by + ')' : ''}${b.group ? '[' + b.group + ']' : ''} at ${Math.round(b.x)},${Math.round(b.z)} seals ${lostN} m2: ${Object.entries(k2).map(([k, v]) => v + ' ' + k).join(', ') || 'open ground'}`);
    }
  }

  // ---- 4. the design bar, for rebuilt adventure levels
  if (def.bar) {
    const n = (f) => E.filter(f).length;
    const wood = n((e) => WOOD.has(e.t) || (e.t === 'barrier' && e.by === 'flame') || (e.t === 'dragon' && e.how === 'bramble'));
    const metal = n((e) => METAL.has(e.t) || (e.t === 'barrier' && (e.by === 'charge' || !e.by)) || (e.t === 'dragon' && e.how === 'cage'));
    if (wood + metal < 12) fail(id, `only ${wood + metal} wood/metal things (need 12 or more)`);
    if (wood < 4 || metal < 4) fail(id, `needs a real mix of both materials (wood ${wood}, metal ${metal})`);
    const sec = n((e) => e.t === 'secret'); if (sec < 3) fail(id, `only ${sec} secrets (need 3 or more)`);
    if (S.missions.length < 1 || S.missions.length > 2) fail(id, `${S.missions.length} side missions (need 1 or 2)`);
    const dr = E.filter((e) => e.t === 'dragon'); if (dr.length !== 1) fail(id, `${dr.length} lost dragons (need exactly 1)`); else if (!DRAGON[dr[0].id] || DRAGON[dr[0].id].level !== id) fail(id, `dragon ${dr[0].id} is not this level's dragon`);
    if (n((e) => e.t === 'elder') !== 3) fail(id, `${n((e) => e.t === 'elder')} Elders (saves expect 3)`);
    if (!def.premise) fail(id, 'no premise');
    if (!def.signature) fail(id, 'no signature mechanic named');
    else for (const [oid, od] of Object.entries(LEVELS)) if (oid !== id && od.world === def.world && od.signature && od.signature.key === def.signature.key) fail(id, `signature "${def.signature.key}" is also used by ${oid}`);
    if (!E.some((e) => e.shortcut)) fail(id, 'no shortcut that opens behind the player');
    // landmark: a named point that can be seen from where the player starts
    if (!def.landmark) fail(id, 'no landmark');
    else { const L = def.landmark, fn = Array.isArray(L.from) ? { x: L.from[0], z: L.from[1], h: world.sample(L.from[0], L.from[1], {}).h } : L.from && spec.nodes[L.from], ex = fn ? fn.x : spec.spawn[0], ey = (fn ? fn.h : spec.spawn[1]) + 1.6, ez = fn ? fn.z : spec.spawn[2]; const t = world.raycast(ex, ey, ez, L.x, L.y, L.z, 0); if (t < 0.97) fail(id, `landmark "${L.name}" is hidden from ${L.from || 'the start'} (view blocked ${(t * 100).toFixed(0)}% of the way)`); else out(`  landmark "${L.name}" in sight from ${L.from || 'the start'}, ${Math.hypot(L.x - ex, L.z - ez).toFixed(0)} m away, top at y=${L.y}`); }
    // loops: at least two independent circuits in the route graph, so side paths come back round
    const comp = Object.keys(spec.nodes).length, loops = spec.links.length - comp + 1;
    if (loops < 2) fail(id, `route graph has ${loops} loop(s): side paths must loop back (need 2)`);
    // vertical play: the reachable world must span real height, with standable ground on several levels
    let lo = 1e9, hi = -1e9; for (let u = 0; u < F.length; u++) if (F[u]) { lo = Math.min(lo, R.H[u]); hi = Math.max(hi, R.H[u]); }
    if (hi - lo < 9) fail(id, `reachable height range is only ${(hi - lo).toFixed(1)} m (need 9 or more)`);
    // encounters, kept clear of checkpoints
    const foes = E.filter((e) => e.t === 'enemy' || e.t === 'nest');
    if (foes.length < 14) fail(id, `only ${foes.length} enemies (need 14 or more, placed as encounters)`);
    for (const f of foes) { if (Math.hypot(f.x - spec.spawn[0], f.z - spec.spawn[2]) < 12) fail(id, `${at(f)} is too close to the start`); for (const l of E) if (l.t === 'lantern' && Math.hypot(f.x - l.x, f.z - l.z) < 6) fail(id, `${at(f)} sits at a checkpoint`); }
    out(`  bar: wood ${wood}, metal ${metal}, secrets ${sec}, missions ${S.missions.length}, enemies ${foes.length}, loops ${loops}, height ${lo.toFixed(0)}..${hi.toFixed(0)} m`);
  }
  // gem carpets (every ground level): no 12 m square may hold more than 9 gems
  {
    const gems = E.filter((e) => e.t === 'gem'), grid = new Map(); let worst = 0, wx = 0, wz = 0;
    for (const g of gems) for (const [ox, oz] of [[0, 0], [6, 0], [0, 6], [6, 6]]) { const k = Math.floor((g.x + ox) / 12) + ',' + Math.floor((g.z + oz) / 12) + ',' + ox + oz; const v = (grid.get(k) || 0) + 1; grid.set(k, v); if (v > worst) { worst = v; wx = g.x; wz = g.z; } }
    if (worst > 9) fail(id, `gem carpet: ${worst} gems within 12 m near ${wx.toFixed(0)},${wz.toFixed(0)}`);
  }

  // ---- 5. dynamic: the bot with the real controller, in the fully opened level
  const dynWorld = new World({ n: spec.n, cs: spec.cs, heights: buildHeights(spec.n, spec.cs, spec.height), boxes: S.boxes.map((b) => ({ ...b, min: (b.min0 || b.min).slice(), max: (b.max0 || b.max).slice() })), killY: spec.killY, liquid: spec.liquid ? { ...spec.liquid } : null });
  for (const l of spec.links) {
    if (l.type !== 'gap' && l.type !== 'bridge' && l.type !== 'ferry' && l.type !== 'walk' && l.type !== 'cliff') continue;
    const dirs = l.oneWay ? [[l.a, l.b]] : [[l.a, l.b], [l.b, l.a]];
    for (const [a, b] of dirs) {
      if (l.type === 'ferry' || l.type === 'cliff' || l.ride) { out(`  ${l.type} ${a}->${b}: moving platform, covered by the static ride check`); continue; }
      if (l.solve) { out(`  ${l.type} ${a}->${b}: a route over set pieces (roofs, pads): proven by the static solve, not assumed`); continue; }
      if (l.spring && a === l.a) { const r = springHop(dynWorld, spec, a, b, l); out(`  spring ${a}->${b}: ${r.ok ? 'ok (' + r.t.toFixed(1) + 's)' : 'FAILED ' + r.why + ' at ' + (r.x || 0).toFixed(1) + ',' + (r.z || 0).toFixed(1)}`); if (!r.ok) bad++; continue; }
      if (l.vent && a === l.a) { const r = ventHop(dynWorld, spec, a, b, l); out(`  vent ${a}->${b}: ${r.ok ? 'ok (' + r.t.toFixed(1) + 's)' : 'FAILED ' + r.why + ' at ' + (r.x || 0).toFixed(1) + ',' + (r.z || 0).toFixed(1)}`); if (!r.ok) bad++; continue; }
      if (l.noBot) { out(`  ${l.type} ${a}->${b}: checked by the static solve only`); continue; }
      const walk = l.type === 'bridge' || l.type === 'walk';
      let r = hop(dynWorld, spec, a, b, l, walk ? 'walk' : 'gap');
      let how = walk ? 'walk' : 'jump+glide';
      if (!r.ok && l.type === 'gap') { r = hop(dynWorld, spec, a, b, l, 'charge'); how = 'jump+charge+glide'; }
      out(`  ${l.type} ${a}->${b}: ${r.ok ? 'ok (' + how + ', ' + r.t.toFixed(1) + 's)' : 'FAILED ' + r.why + ' at ' + (r.x || 0).toFixed(1) + ',' + (r.z || 0).toFixed(1)}`);
      if (!r.ok) bad++;
    }
  }
  // full route: spawn -> exit over the link graph (respecting one-way)
  const adj = {};
  for (const nd of Object.keys(spec.nodes)) adj[nd] = [];
  for (const l of spec.links) { adj[l.a].push({ to: l.b, l }); if (!l.oneWay) adj[l.b].push({ to: l.a, l }); }
  const start = Object.keys(spec.nodes).find((k) => Math.hypot(spec.nodes[k].x - spec.spawn[0], spec.nodes[k].z - spec.spawn[2]) < nodeRadius(spec.nodes[k]) + 1);
  const prev = { [start]: null }, order = [start];
  for (let i = 0; i < order.length; i++) for (const e of adj[order[i]]) if (!(e.to in prev)) { prev[e.to] = { from: order[i], l: e.l }; order.push(e.to); }
  for (const k of Object.keys(spec.nodes)) if (!(k in prev)) fail(id, `node ${k} not in route graph`);
  const ex = spec.entities.find((e) => e.t === 'exit');
  const target = ex ? Object.keys(spec.nodes).find((k) => Math.hypot(spec.nodes[k].x - ex.x, spec.nodes[k].z - ex.z) <= nodeRadius(spec.nodes[k]) + 0.5) : null;
  if (ex && !target) fail(id, 'exit is not on a node, so the route cannot be walked');
  if (target) {
    const path = []; for (let k = target; prev[k]; k = prev[k].from) path.unshift(prev[k]);
    const p = new Player(dynWorld, spec.spawn[0], spec.spawn[1], spec.spawn[2], spec.spawnYaw);
    let total = 0, ok = true;
    for (let i = 0; i < 40; i++) p.step(DT, { mx: 0, mz: 0 });
    for (const hopE of path) {
      const A = spec.nodes[hopE.from], B = spec.nodes[hopE.l.a === hopE.from ? hopE.l.b : hopE.l.a];
      const mode = hopE.l.type === 'gap' ? 'gap' : 'walk';
      if (hopE.l.type === 'ferry' || hopE.l.type === 'cliff' || hopE.l.ride || hopE.l.solve || hopE.l.noBot || ((hopE.l.vent || hopE.l.spring) && hopE.from === hopE.l.a)) { p.x = B.x; p.z = B.z; p.y = dynWorld.groundAt(B.x, B.z, B.h + 1, 0.6, {}).y + 0.1; p.vx = p.vz = 0; continue; }
      const r = runBot(dynWorld, p, [[B.x, B.z, B.h]], mode, 60, hopE.from, A, B);
      total += r.t || 0;
      if (!r.ok) { fail(id, `route hop ${A.id}->${B.id} ${r.why} at ${(r.x || 0).toFixed(1)},${(r.z || 0).toFixed(1)}`); ok = false; break; }
    }
    if (ok) out(`  route spawn -> exit: ok in ${total.toFixed(0)}s of play (${path.length} hops)`);
  }
  out(`  entities: ${spec.entities.length} (${Object.entries(kinds).map(([k, v]) => k + ' ' + v).join(', ')}), decor: ${spec.decor.length}, boxes: ${spec.boxes.length}`);
  return bad;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const argv = process.argv.slice(2), fast = argv.includes('--fast'), ids = argv.filter((a) => !a.startsWith('--'));
  const list = ids.length ? ids : Object.keys(LEVELS);
  let total = 0; const t0 = Date.now();
  for (const id of list) total += validateDef(id, LEVELS[id], false, fast);
  console.log(total ? `\n${total} problem(s)` : `\nall levels valid (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  process.exit(total ? 1 : 0);
}
