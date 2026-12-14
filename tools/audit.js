// Level audit: node tools/audit.js [--md] [levelId ...]
// Per-level table (gems, breakables, secrets, enemies, missions, dragons) and a puzzle/gate audit:
// what every trigger opens, and whether every blocker actually blocks something.
import { LEVELS } from '../js/levels/index.js';
import { buildSpec } from '../js/levelgen.js';
import { makeWorld, flood } from '../js/levelfill.js';

const args = process.argv.slice(2);
const md = args.includes('--md');
const ids = args.filter((a) => !a.startsWith('--'));
const WOOD = new Set(['crate', 'barrel', 'hay', 'thicket', 'fence', 'plankwall', 'woodgate', 'rope', 'scaffold', 'logdam', 'keg', 'fuse']);
const METAL = new Set(['chest', 'steelcrate', 'cage', 'grate', 'irondoor', 'bell', 'gong', 'lever', 'anvil', 'ironchest']);

export function blockerBox(e, y) {
  const w = e.w || 3, d = e.d || 1.2, h = e.h || 3;
  return { min: [e.x - w / 2, y - 0.5, e.z - d / 2], max: [e.x + w / 2, y + h, e.z + d / 2] };
}
const isBlocker = (e) => e.t === 'barrier' || e.t === 'gate' || (e.block && e.w);

export function auditLevel(id) {
  const def = LEVELS[id];
  if (!def || def.kind === 'flight' || def.kind === 'boss') return null;
  const spec = buildSpec(def), world = makeWorld(spec);
  const E = spec.entities;
  const count = (f) => E.filter(f).length;
  const gems = E.filter((e) => e.t === 'gem');
  let gemVal = gems.reduce((a, g) => a + (g.v || 1), 0), hidden = 0;
  for (const e of E) if (e.gems) { hidden += e.gems.reduce((a, b) => a + b, 0); }
  const row = {
    id, name: def.name, looseGems: gems.length, gemValue: gemVal + hidden,
    wood: count((e) => WOOD.has(e.t) || (e.t === 'barrier' && e.by === 'flame') || e.mat === 'wood'),
    metal: count((e) => METAL.has(e.t) || (e.t === 'barrier' && e.by === 'charge') || e.mat === 'metal'),
    vases: count((e) => e.t === 'vase'),
    secrets: count((e) => e.secret),
    enemies: count((e) => e.t === 'enemy' || e.t === 'nest'),
    missions: (spec.missions || def.missions || []).length,
    dragons: count((e) => e.t === 'dragon'),
    elders: count((e) => e.t === 'elder'),
  };
  // ---- puzzle audit
  const notes = [];
  const groups = {};
  for (const e of E) if (e.group && (e.t === 'brazier' || e.t === 'gate' || e.t === 'lever' || e.t === 'bell' || e.opens)) (groups[e.group] = groups[e.group] || []).push(e);
  for (const e of E) if (e.t === 'brazier' || e.t === 'gate') { const g = e.group || 'a'; (groups[g] = groups[g] || []); if (!groups[g].includes(e)) groups[g].push(e); }
  for (const [g, list] of Object.entries(groups)) {
    const trig = list.filter((e) => e.t !== 'gate' && !e.target), tgt = list.filter((e) => e.t === 'gate' || e.target);
    if (trig.length && !tgt.length) notes.push(`group ${g}: ${trig.length} trigger(s) (${trig.map((e) => e.t).join(',')}) open NOTHING`);
    else if (!trig.length && tgt.length) notes.push(`group ${g}: ${tgt.length} gate(s) with NO trigger (softlock)`);
    else notes.push(`group ${g}: ${trig.length} ${trig[0].t}(s) -> ${tgt.length} ${tgt[0].t}(s)`);
  }
  // does each blocker block anything? compare reachability with only that blocker closed vs open
  const blockers = E.filter(isBlocker);
  if (blockers.length) {
    const start = [[spec.spawn[0], spec.spawn[2]]];
    const open = flood(spec, world, start);
    const total = open.reduce((a, b) => a + b, 0);
    for (const b of blockers) {
      const y = b.y !== undefined ? b.y : world.sample(b.x, b.z).h;
      const closed = flood(spec, world, start, { blockers: [blockerBox(b, y)] });
      const lost = total - closed.reduce((a, c) => a + c, 0);
      const what = E.filter((e) => e !== b && e.x !== undefined && !isBlocker(e) && open[Math.floor(e.z / spec.cs) * spec.n + Math.floor(e.x / spec.cs)] && !closed[Math.floor(e.z / spec.cs) * spec.n + Math.floor(e.x / spec.cs)]);
      const kinds = {}; for (const e of what) kinds[e.t] = (kinds[e.t] || 0) + 1;
      const exitCut = what.some((e) => e.t === 'exit');
      notes.push(`${b.t}${b.by ? '(' + b.by + ')' : ''}${b.group ? '[' + b.group + ']' : ''} at ${b.x.toFixed(0)},${b.z.toFixed(0)}: ` + (lost < 30 ? 'BLOCKS NOTHING (can be walked around)' : `seals ${lost} m2 holding ${Object.entries(kinds).map(([k, v]) => v + ' ' + k).join(', ') || 'nothing of value'}${exitCut ? ' [EXIT behind it]' : ''}`));
    }
  }
  return { row, notes };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const list = ids.length ? ids : Object.keys(LEVELS);
  const rows = [], all = [];
  for (const id of list) { const r = auditLevel(id); if (!r) continue; rows.push(r.row); all.push(r); }
  const cols = ['id', 'looseGems', 'gemValue', 'wood', 'metal', 'vases', 'secrets', 'enemies', 'missions', 'dragons', 'elders'];
  if (md) {
    console.log('| ' + cols.join(' | ') + ' |'); console.log('|' + cols.map(() => '---').join('|') + '|');
    for (const r of rows) console.log('| ' + cols.map((c) => r[c]).join(' | ') + ' |');
  } else {
    console.log(cols.map((c) => c.padEnd(c === 'id' ? 14 : 9)).join(''));
    for (const r of rows) console.log(cols.map((c) => String(r[c]).padEnd(c === 'id' ? 14 : 9)).join(''));
  }
  console.log('\nPuzzle and gate audit');
  for (const r of all) { if (!r.notes.length) continue; console.log(`\n${r.row.id}  (${r.row.name})`); for (const n of r.notes) console.log('  - ' + n); }
}
