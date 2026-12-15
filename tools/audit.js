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
    secrets: count((e) => e.t === 'secret'),
    mechanic: def.signature ? def.signature.key : '', landmark: def.landmark ? def.landmark.name : '',
    enemies: count((e) => e.t === 'enemy' || e.t === 'nest'),
    missions: (spec.missions || def.missions || []).length,
    dragons: count((e) => e.t === 'dragon'),
    elders: count((e) => e.t === 'elder'),
  };
  // Puzzles, gates and reachability are proved by tools/validate.js (it prints what every blocker seals).
  const notes = [];
  return { row, notes };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const list = ids.length ? ids : Object.keys(LEVELS);
  const rows = [], all = [];
  for (const id of list) { const r = auditLevel(id); if (!r) continue; rows.push(r.row); all.push(r); }
  const cols = ['id', 'name', 'mechanic', 'landmark', 'looseGems', 'gemValue', 'wood', 'metal', 'secrets', 'enemies', 'missions', 'dragons', 'elders'];
  if (md) {
    console.log('| ' + cols.join(' | ') + ' |'); console.log('|' + cols.map(() => '---').join('|') + '|');
    for (const r of rows) console.log('| ' + cols.map((c) => r[c]).join(' | ') + ' |');
  } else {
    const wd = (c) => (c === 'id' ? 14 : c === 'name' || c === 'landmark' ? 22 : c === 'mechanic' ? 14 : 9);
    console.log(cols.map((c) => c.padEnd(wd(c))).join(''));
    for (const r of rows) console.log(cols.map((c) => String(r[c]).padEnd(wd(c))).join(''));
  }
  console.log('\nPuzzles, gates and reachability: run node tools/validate.js');
}
