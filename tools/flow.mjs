// Flow audit: what does a level actually ask of the player? node tools/flow.mjs [--json] [levelId ...]
//   must      things that have to be done before the exit can be reached (burn, ram, light, ride ...), found by forbidding each in turn
//   skip      the exit can be walked to at once, so every puzzle is optional
//   route     length of the main route in metres, how straight it is (1 = a ruler), its climb, and the longest stretch with nothing to do
//   empty     share of the walkable ground more than 12 m from anything
//   far       puzzles whose effect is further than 45 m from the trigger, or out of its sight
//   dead      side arms that end in a walk back the same way
import { LEVELS } from '../js/levels/index.js'; import { buildSpec } from '../js/levelgen.js'; import { makeWorld } from '../js/levelfill.js'; import { solve } from './validate.js';
const T = new Set(['brazier', 'lever', 'bell', 'rope', 'keg', 'fuse', 'turn', 'part', 'stall', 'thief']);
const TR = (e) => (e.group ? 'g:' + e.group + (e.t === 'brazier' ? e.x : '') : e.m ? 'm:' + e.m + e.x : e.t + e.x);
export function flow(id) {
  const def = LEVELS[id], spec = buildSpec(def), world = makeWorld(spec), exit = spec.entities.find((e) => e.t === 'exit'); if (!exit) return null;
  const E = spec.entities, yE = exit.y !== undefined ? exit.y : world.groundAt(exit.x, exit.z, 999, 0.4, {}).y, atExit = (s) => s.R.near(s.F, exit.x, exit.z, yE, 1.8, 2, 2);
  // every test here is made with the best possible jump (STRONG in reach.js)
  const run = () => solve(spec, world, { strong: true }), full = run(), out = { id, name: def.name, sig: def.signature && def.signature.key, ok: atExit(full) };
  const gates = new Set(E.filter((e) => e.wait || e.t === 'gate').map((e) => e.wait || e.group)), counts = (e) => T.has(e.t) && (!e.m || e.group || gates.has('mission:' + e.m));
  // take things away: a trigger that is gone can never fire, a door that is stuck never opens, a part that is lost is never found
  const tryWithout = (drop) => { const keep = spec.entities; spec.entities = keep.map((e) => (!drop.includes(e) ? e : e.t === 'barrier' || e.t === 'gate' ? { ...e, by: 'never', id: undefined, group: undefined } : e.t === 'fuse' ? { ...e, pts: [[1, 1], [1, 2]] } : { ...e, y: 900 })); try { return atExit(run()); } finally { spec.entities = keep; } };
  const blockers = E.filter((e) => (e.t === 'barrier' || e.t === 'gate') && !e.shortcut), trig = E.filter((e) => counts(e) || e.fires);
  // --why=<group or x,z>: how can the exit be reached without this one?
  const W = (process.argv.find((a) => a.startsWith('--why=')) || '').slice(6); if (W) { const keep = spec.entities; spec.entities = keep.map((e) => (e.group === W || e.x + ',' + e.z === W ? { ...e, ...(e.t === 'barrier' || e.t === 'gate' ? { by: 'never', id: undefined, group: undefined } : { y: 900 }) } : e)); const s = run(); spec.entities = keep; console.log(atExit(s) ? 'reached by: ' + s.R.trace(exit.x, exit.z, yE).reverse().map((p) => p.join(',')).join('  ') : 'cannot be reached without it'); }
  out.skip = tryWithout([...blockers, ...trig]); out.must = []; const mustE = [];
  if (!out.skip) for (const e of [...trig, ...blockers]) if (!tryWithout([e])) { mustE.push(e); out.must.push(e.t + (e.by ? ':' + e.by : '') + (e.group ? '=' + e.group : e.m ? '=' + e.m : '')); }
  // locks: things that have to be done, not counting a gate and its own trigger twice
  out.locks = new Set(mustE.map((e) => (e.t === 'gate' ? 'g:' + e.group : e.t === 'barrier' ? 'b:' + e.x + ',' + e.z : TR(e)))).size;
  const order = [...full.on, ...full.open].filter((e) => mustE.some((m) => m.x === e.x && m.z === e.z && m.t === e.t) && e.t !== 'gate');
  // the main route over the node graph
  const N = spec.nodes, adj = {}, late = new Set(E.filter((e) => e.shortcut).map((e) => e.group || e.wait)); for (const l of spec.links) { if (l.needs && late.has(l.needs)) continue; const d = Math.hypot(N[l.a].x - N[l.b].x, N[l.a].z - N[l.b].z); (adj[l.a] = adj[l.a] || []).push([l.b, d, l]); if (!l.oneWay) (adj[l.b] = adj[l.b] || []).push([l.a, d, l]); }
  const exN = Object.keys(N).sort((a, b) => Math.hypot(N[a].x - exit.x, N[a].z - exit.z) - Math.hypot(N[b].x - exit.x, N[b].z - exit.z))[0], D = { [def.spawn]: 0 }, P = {}, open = new Set(Object.keys(N));
  while (open.size) { let u = null; for (const k of open) if (D[k] !== undefined && (u === null || D[k] < D[u])) u = k; if (u === null) break; open.delete(u); for (const [v, d] of adj[u] || []) if (D[v] === undefined || D[u] + d < D[v]) { D[v] = D[u] + d; P[v] = u; } }
  const path = []; for (let k = exN; k; k = P[k]) path.unshift(k); const S = N[def.spawn], X = N[exN]; out.route = Math.round(D[exN]); out.rooms = path.length; { let px = S.x, pz = S.z, tour = 0; const left = mustE.filter((e) => e.t !== 'gate' && e.x !== undefined); while (left.length) { left.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)); const e = left.shift(); tour += Math.hypot(e.x - px, e.z - pz); px = e.x; pz = e.z; } tour += Math.hypot(X.x - px, X.z - pz); out.tour = Math.round(tour); out.straight = +(Math.hypot(S.x - X.x, S.z - X.z) / Math.max(tour, D[exN])).toFixed(2); } void order; out.climb = +(Math.max(...path.map((k) => N[k].h)) - Math.min(...path.map((k) => N[k].h))).toFixed(1);
  const act = E.filter((e) => e.x !== undefined && !['gem', 'lantern', 'glow', 'moth', 'secret', 'exit'].includes(e.t)), near = (x, z, L) => L.reduce((a, e) => Math.min(a, Math.hypot(e.x - x, e.z - z)), 1e9);
  let stretch = 0, worst = 0, where = ''; for (let i = 1; i < path.length; i++) { const a = N[path[i - 1]], b = N[path[i]], L = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 0; s < L; s++) { const q = near(a.x + (b.x - a.x) * s / L, a.z + (b.z - a.z) * s / L, act); if (q > 8) { stretch++; if (stretch > worst) { worst = stretch; where = Math.round(a.x + (b.x - a.x) * s / L) + ',' + Math.round(a.z + (b.z - a.z) * s / L); } } else stretch = 0; } } out.idle = worst; out.idleEnd = where;
  const all = E.filter((e) => e.x !== undefined); let tot = 0, emp = 0; const R = full.R, F = full.F; for (let c = 0; c < R.n * R.n; c += 3) { let on = false; for (let k = 0; k < R.cnt[c]; k++) if (F[c * 5 + k] && !R.sl[c * 5 + k]) on = true; if (!on) continue; tot++; if (near((c % R.n) + 0.5, ((c / R.n) | 0) + 0.5, all) > 12) emp++; } out.empty = Math.round(emp / tot * 100); out.area = Math.round(tot * 3);
  out.far = []; const sees = (a, b) => { const ya = (a.y !== undefined ? a.y : world.sample(a.x, a.z, {}).h) + 2.6, yb = (b.y !== undefined ? b.y : world.sample(b.x, b.z, {}).h) + 1.5, L = Math.hypot(a.x - b.x, a.z - b.z); for (let s = 2; s < L - 3; s += 1) if (world.sample(a.x + (b.x - a.x) * s / L, a.z + (b.z - a.z) * s / L, {}).h > ya + (yb - ya) * s / L) return false; return true; };
  for (const t of trig) { const g = t.group || t.fires; if (!g || g === 'ambush' || t.t === 'chest' || E.some((q) => q.shortcut && (q.group === g || q.wait === g))) continue; if (trig.filter((o) => (o.group || o.fires) === g).length > 1) continue; let b = null, bd = 1e9; for (const q of E) if ((q.group === g && q.t === 'gate') || q.wait === g) { const d = Math.hypot(t.x - q.x, t.z - q.z); if (d < bd) { bd = d; b = q; } } if (b && bd > (sees(t, b) ? 60 : 48)) out.far.push(`${t.t}->${b.t} ${Math.round(bd)}m${sees(t, b) ? '' : ' unseen'}`); }
  const deg = {}; for (const l of spec.links) { deg[l.a] = (deg[l.a] || 0) + 1; deg[l.b] = (deg[l.b] || 0) + 1; } out.dead = Object.keys(N).filter((k) => deg[k] === 1 && k !== def.spawn && k !== exN);
  out.start = [Math.round(S.x), Math.round(S.z)]; out.dir = Math.round(Math.atan2(X.z - S.z, X.x - S.x) * 180 / Math.PI); out.enemies = E.filter((e) => e.t === 'enemy').length; return out;
}
// the rules of DESIGN.md section 18: what is wrong with this level? (an empty list = nothing)
export function broken(r) {
  const b = []; if (!r.ok) b.push('the exit cannot be reached'); if (r.skip) b.push('the exit can be reached with nothing solved'); else if (r.locks < 3) b.push(`only ${r.locks} locks that have to be opened (3 or more)`);
  if (r.straight > 0.75) b.push(`runs in a straight line (${r.straight}, at most 0.75)`); if (r.empty > 25) b.push(`${r.empty}% of the ground is empty (at most 25%)`); if (r.idle > 35) b.push(`${r.idle} m of road with nothing on it, up to ${r.idleEnd} (at most 35 m)`);
  if (r.far.length) b.push('a trigger works something too far away: ' + r.far.join(', ')); return b;
}
if (process.argv[1] && process.argv[1].endsWith('flow.mjs')) {
  const ids = process.argv.slice(2).filter((a) => !a.startsWith('--')), list = ids.length ? ids : Object.keys(LEVELS).filter((k) => LEVELS[k].bar);
  for (const id of list) { const r = flow(id); if (!r) continue; if (process.argv.includes('--json')) console.log(JSON.stringify(r)); else console.log(`${r.id.padEnd(14)} ${!r.ok ? 'EXIT NOT REACHED' : r.skip ? 'SKIPPABLE' : r.locks + ' locks: ' + r.must.join(' ')}\n    route ${r.route} m, ${r.rooms} rooms, tour ${r.tour} m, straight ${r.straight}, climb ${r.climb}, idle ${r.idle} m to ${r.idleEnd} | start ${r.start} heading ${r.dir} | empty ${r.empty}% of ${r.area} m2 | dead ends ${r.dead.join(' ') || '-'} | far ${r.far.join(', ') || '-'}`); }
}
