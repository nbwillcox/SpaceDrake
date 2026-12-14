// Run: node tests/rules.test.js
// Materials and verbs, trigger groups, missions, save migration, and lost-dragon persistence.
import { strike, isWrong, hintFor, hitEnemy, Groups, Mission, gemRev, MATERIAL, BARRIER_MAT, ENEMY_MAT, newMilestone, milestonesReached } from '../js/rules.js';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

// ---- the rule: wood burns, metal gets charged
for (const k of ['crate', 'barrel', 'hay', 'thicket', 'plank', 'wooddoor', 'logdam', 'rope', 'fuse', 'keg']) {
  ok(MATERIAL[k] === 'wood' && strike(MATERIAL[k], 'flame') === 'burn' && strike(MATERIAL[k], 'charge') === 'thud', `${k}: flame burns it, charge only thuds`);
}
for (const k of ['steelcrate', 'ironchest', 'cage', 'grate', 'irondoor', 'lever', 'bell', 'vane', 'mirror']) {
  ok(MATERIAL[k] === 'metal' && strike(MATERIAL[k], 'charge') === 'smash' && strike(MATERIAL[k], 'flame') === 'glance', `${k}: charge smashes it, flame slides off`);
}
ok(strike('clay', 'flame') === 'break' && strike('clay', 'charge') === 'break', 'clay pots break to either verb');
ok(strike('treasure', 'flame') === 'open' && strike('treasure', 'charge') === 'open', 'treasure chests open to anything');
ok(strike('stone', 'flame') === 'heavy' && strike('stone', 'charge') === 'heavy' && strike('stone', 'blast') === 'blast', 'rubble only yields to a powder keg');
ok(strike('gate', 'charge') === 'chained' && strike('gate', 'blast') === 'none', 'a gate opens only from its triggers');
ok(BARRIER_MAT.flame === 'wood' && BARRIER_MAT.charge === 'metal' && BARRIER_MAT.blast === 'stone', 'barriers take their material from the verb that opens them');
ok(isWrong('thud') && isWrong('glance') && !isWrong('burn') && !isWrong('smash'), 'wrong-verb outcomes are flagged for feedback');
// hints: shown the first three times only
{ const seen = {}; const got = []; for (let i = 0; i < 5; i++) got.push(hintFor('thud', seen)); ok(got.slice(0, 3).every((t) => /burn/i.test(t)) && got[3] === null && got[4] === null, 'wrong-verb hint shows three times, then stays quiet'); ok(hintFor('glance', seen) && /charge/i.test(hintFor('glance', seen)), 'each wrong verb has its own hint and counter'); ok(hintFor('burn', seen) === null, 'right verbs never hint'); }

// ---- enemies follow the same language
ok(ENEMY_MAT.shield === 'metal' && hitEnemy('shield', 'charge') === 'kill' && hitEnemy('shield', 'flame') === 'block', 'shielded enemy: metal, charge only');
ok(ENEMY_MAT.spiked === 'wood' && hitEnemy('spiked', 'flame') === 'kill' && hitEnemy('spiked', 'charge') === 'prick', 'thorned enemy: burns; charging it pricks');
ok(hitEnemy('totem', 'flame') === 'kill' && hitEnemy('totem', 'charge') === 'block', 'wooden totem: burns, charge is blocked');
ok(hitEnemy('roller', 'charge', { rolling: true, facing: -1 }) === 'bounce', 'shell roller head-on while rolling: bounces off');
ok(hitEnemy('roller', 'charge', { rolling: true, facing: 0 }) === 'kill' && hitEnemy('roller', 'charge', { rolling: false, facing: -1 }) === 'kill', 'shell roller side-on, or at rest: cracked');
ok(hitEnemy('roller', 'flame', { rolling: false }) === 'block', 'shell roller: flame slides off');
ok(hitEnemy('diver', 'flame', { low: false }) === 'block' && hitEnemy('diver', 'flame', { low: true }) === 'kill', 'diving flyer: only reachable after it dives');
ok(hitEnemy('burrower', 'charge', { up: false }) === 'block' && hitEnemy('burrower', 'charge', { up: true }) === 'kill', 'burrower: only while it is up');
ok(hitEnemy('stroller', 'flame') === 'kill' && hitEnemy('stroller', 'charge') === 'kill' && hitEnemy('brute', 'charge') === 'hurt', 'plain enemies fall to either verb; brutes take several hits');

// ---- trigger groups
{
  const G = new Groups(); const b1 = {}, b2 = {}, gate = { t: 'gate' }, br = { t: 'bridge' };
  G.addTrigger('a', b1); G.addTrigger('a', b2); G.addTarget('a', gate); G.addTarget('a', br);
  let r = G.fire('a', b1); ok(r.lit === 1 && r.total === 2 && !r.done && r.targets.length === 0, 'first of two triggers: progress 1 of 2, nothing opens');
  r = G.fire('a', b1); ok(r.lit === 1 && !r.done, 'the same trigger twice does not count twice');
  r = G.fire('a', b2); ok(r.done && r.targets.length === 2, 'last trigger opens every target of the group');
  r = G.fire('a', b2); ok(!r.done && r.targets.length === 0, 'a finished group does not fire again');
  ok(G.lint().length === 0, 'a complete group has no lint');
  G.addTrigger('c', {}); G.addTarget('d', {});
  const L = G.lint(); ok(L.length === 2 && /open nothing/.test(L[0]) && /no trigger/.test(L[1]), 'lint catches triggers that open nothing and targets nothing can open');
}

// ---- missions
{
  const m = new Mission({ id: 'b', kind: 'beacons', title: 'Light the beacons', total: 3 });
  ok(m.state === 'idle' && m.add() && m.active && m.count === 1 && m.label() === '1 / 3', 'a count mission starts itself on first progress');
  m.add(); m.add(); ok(m.done && m.drain().some((e) => e.type === 'done'), 'reaching the total completes it');
  ok(!m.add() && m.count === 3, 'a finished mission ignores further progress');
  const r = new Mission({ id: 'r', kind: 'rings', title: 'Ring run', total: 5, time: 10, needStart: true });
  ok(!r.add() && r.state === 'idle', 'a timed course needs to be started');
  r.start(); r.add(); r.add(); for (let i = 0; i < 1300; i++) r.tick(1 / 120);
  ok(r.state === 'idle' && r.count === 0 && r.drain().some((e) => e.type === 'miss'), 'running out of time resets it (never failed for good)');
  ok(r.start() && r.tries === 2, 'retry is instant');
  for (let i = 0; i < 5; i++) r.add(); ok(r.done, 'second try can finish');
  const d = new Mission({ id: 'x', kind: 'camp', total: 4 }, true); ok(d.done && d.wasDone && !d.start(), 'a mission finished on an earlier visit stays finished');
}

// ---- gem layout checksum
{
  const a = [{ x: 1, z: 2, v: 1 }, { x: 5, z: 6, v: 10 }], b = [{ x: 1, z: 2, v: 1 }, { x: 5, z: 6.5, v: 10 }];
  ok(gemRev(a) === gemRev(a.map((g) => ({ ...g }))) && gemRev(a) !== gemRev(b) && gemRev(a) !== gemRev(a.slice(0, 1)), 'gem checksum changes when the layout does');
}

// ---- save: migration and persistence, through a fake localStorage
{
  const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  // a version-1 save as the live game wrote it
  const v1 = { slots: [{ levels: {
    m_hub: { gemSlots: [0, 1, 2, 300], gems: 120, gemsTotal: 361, elders: [0, 1], eldersTotal: 2, done: false, time: 0, sunstones: [0] },
    m1_brookside: { gemSlots: [5, 9, 400, 401], gems: 588, gemsTotal: 588, elders: [0, 1, 2], eldersTotal: 3, done: true, time: 512, sunstones: [] },
    m6_golem: { gemSlots: [], gems: 0, gemsTotal: 0, elders: [0], eldersTotal: 1, done: true, time: 90, sunstones: [] },
  }, totals: { gems: 708, elders: 6, sunstones: 1, done: ['m1_brookside', 'm6_golem'] }, settings: { cozy: false }, created: 1, playtime: 4321, hub: 'b_hub' }, null, null], last: 0, settings: { sens: 1.3, invertY: true, hudScale: 1.15, volume: 0.4, music: 0.2, rumble: false, glideToggle: true, bindings: { jump: ['KeyL'] } } };
  mem['spacedrake.save.v1'] = JSON.stringify(v1);
  const { Save, migrate, SAVE_VERSION } = await import('../js/save.js?first');
  const s = Save.slots()[0];
  ok(JSON.parse(mem['spacedrake.save.v1']).version === SAVE_VERSION && SAVE_VERSION === 2, 'old save is upgraded to version 2 on load');
  ok(mem['spacedrake.save.v1.bak'] === JSON.stringify(v1), 'the untouched old save is kept as a backup');
  ok(Object.values(s.levels).every((r) => r.gemSlots.length === 0 && r.gems === 0), 'per-level gem progress is reset (old indices would point at the wrong gems)');
  ok(s.totals.gems === 0, 'gem total is recomputed, so it can never exceed what the new levels hold');
  ok(s.levels.m_hub.elders.length === 2 && s.levels.m1_brookside.elders.length === 3 && s.totals.elders === 6, 'rescued Elders are kept');
  ok(s.levels.m_hub.sunstones.length === 1 && s.totals.sunstones === 1, 'Sunstones are kept');
  ok(s.levels.m1_brookside.done && s.totals.done.includes('m6_golem') && s.totals.done.length === 2, 'finished levels and the beaten boss are kept (world progress)');
  ok(s.settings.cozy === false && s.playtime === 4321 && s.hub === 'b_hub', 'difficulty, play time and current hub are kept');
  ok(Save.settings.sens === 1.3 && Save.settings.invertY === true && Save.settings.bindings.jump[0] === 'KeyL', 'settings and key bindings are kept');
  ok(Array.isArray(s.dragons) && s.dragons.length === 0 && s.cosmetic.skin === 'teal', 'new fields (dragons, cosmetics) are added');
  ok(Save.migratedFrom === 1, 'the game can tell the player their save was upgraded');
  const twice = migrate(JSON.parse(mem['spacedrake.save.v1'])); ok(twice.slots[0].totals.elders === 6 && !twice.migratedFrom2, 'migrating an already current save changes nothing');
  ok(migrate({ slots: [null, { levels: null }, null] }).slots[1].dragons.length === 0, 'a damaged slot is healed, not crashed on');

  // lost dragons persist, with milestones
  Save.start(0);
  ok(Save.addDragon('m1') === null && Save.hasDragon('m1') && Save.dragons().length === 1, 'a rescue is recorded');
  ok(Save.addDragon('m1') === null && Save.dragons().length === 1, 'the same dragon is never counted twice');
  let ms = null; for (let i = 2; i <= 10; i++) ms = Save.addDragon('d' + i) || ms;
  ok(ms && ms.at === 10 && Save.unlocked().includes('ember'), 'the tenth rescue reaches the first milestone and unlocks its cosmetics');
  Save.setCosmetic('skin', 'ember');
  // "reload the page": a fresh module instance reads what was written
  const again = await import('../js/save.js?second');
  again.Save.start(0);
  ok(again.Save.dragons().length === 10 && again.Save.hasDragon('m1') && again.Save.hasDragon('d10'), 'rescued dragons survive a reload');
  ok(again.Save.unlocked().includes('ember') && again.Save.cosmetic().skin === 'ember', 'unlocked cosmetics and the chosen colours survive a reload');
  ok(again.Save.totals().elders === 6, 'Elders still there after the reload');
  // per-level record round trip with the new fields
  again.Save.commitLevel('m1_brookside', { gemSlots: [1, 2], gems: 15, gemsTotal: 240, gemRev: 77, elders: [0, 1, 2], eldersTotal: 3, done: true, time: 300, sunstones: [], secrets: ['well', 'loft'], missions: ['herd'], kills: 9 });
  const third = await import('../js/save.js?third'); third.Save.start(0);
  const r = third.Save.level('m1_brookside');
  ok(r.gemRev === 77 && r.secrets.length === 2 && r.missions[0] === 'herd' && third.Save.totals().gems === 15, 'secrets, missions and the gem checksum persist per level');
  ok(third.Save.level('nope').gemSlots.length === 0 && third.Save.level('nope').secrets.length === 0, 'an unvisited level reads as empty');
  ok(newMilestone(9, 10).id === 'ember' && newMilestone(10, 11) === null && milestonesReached(30).length === 3, 'milestones at 10, 20 and 30');
  // a brand new slot
  third.Save.start(2, true); ok(third.Save.dragons().length === 0 && third.Save.totals().gems === 0, 'a new slot starts clean');
}

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
