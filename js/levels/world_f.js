// Gloam's Keep: three hand-built levels. The realm's own words: the warlord's machines turned against him
// (his catapult, his alarm bells, his battering ram), iron knights, and both of Cinder's verbs used together.
import { level, FILL, VALLEY } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'keep', theme: THEMES.keep, scatter: SCATTER.keep, music: 'keep', fill: FILL };
const LAVA = { low: { h: -3.2, amp: 0.4, scale: 0.05 }, liquid: { kind: 'lava', y: -0.4 } };
const GATE = { h: 11, wing: 16, deep: 9 };      // a gate in a wall too wide to jump round, over the lava

// ---------------------------------------------------------------- Outer Wall: his own catapult
// Shape: an S that goes through the wall in the middle. The catapult stands off to one side, looking straight at the door.
export const f1_wall = level({
  ...W, id: 'f1_wall', name: 'Outer Wall', seed: 601, low: { ...VALLEY, h: 7 },
  premise: "Gloam's wall has no way in on this side. It does have Gloam's own catapult, left pointing at it.",
  signature: { key: 'catapult', text: "Ram the winch to wind the catapult down, then burn the rope: it throws a keg at Gloam's own door." },
  landmark: { name: "Gloam's gate", x: 96, y: 12, z: 91, from: 'front' },
  nodes: {
    start: { x: 36, z: 164, r: 11, h: 2 }, camp: { x: 96, z: 164, r: 15, h: 2, bump: 0.05 }, yard: { x: 152, z: 126, r: 16, h: 2, bump: 0.05 }, front: { x: 96, z: 112, r: 12, h: 2, bump: 0.05 }, hill: { x: 36, z: 112, r: 12, h: 9, bump: 0.05 },
    bailey: { x: 96, z: 52, r: 20, h: 3, bump: 0.05 }, armoury: { x: 158, z: 52, r: 12, h: 3, bump: 0.05 }, court: { x: 36, z: 52, r: 11, h: 4, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 'camp', type: 'ramp', w: 7 }, { a: 'camp', b: 'yard', type: 'ramp', w: 6 }, { a: 'yard', b: 'front', type: 'ramp', w: 6 }, { a: 'camp', b: 'front', type: 'ramp', w: 6 },   // loop: by the siege yard
    { a: 'start', b: 'hill', type: 'ramp', w: 5 }, { a: 'hill', b: 'front', type: 'ramp', w: 5 },                                                                                              // loop: over the lookout hill
    { a: 'front', b: 'bailey', type: 'ramp', w: 8 }, { a: 'bailey', b: 'court', type: 'ramp', w: 6 }, { a: 'bailey', b: 'armoury', type: 'ramp', w: 6 }, { a: 'hill', b: 'court', type: 'ramp', w: 5 },   // loop: the postern
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[36, 164, 11], [156, 130, 8], [164, 121, 6], [106, 44, 8], [158, 43, 6], [30, 118, 5]],
  missions: [
    { id: 'signal', kind: 'beacons', title: 'Signal fires', goal: 'Light the three signal fires so the meadow knows the wall has fallen', reward: 'A Sunstone!', thanks: 'They can see it from Mossgate!' },
    { id: 'guard', kind: 'arena', title: 'Hold the bailey', goal: 'Stand your ground against the iron knights', needStart: true, reward: 'The inner gate opens!', thanks: 'The bailey is ours.' },
  ],
}, (k, H) => {
  const fire = (x, z) => H.brazier(x, z, null, { m: 'signal' });
  k.add(H.sign(41, 157, 'No callers. No hawkers. No dragons. By order of Gloam.'), H.barrel(30, 158), H.crate(42, 170));
  // the siege camp
  k.camp0('camp', 180, 12, Math.PI / 2).add(H.elder(90, 174, 'Knights are iron from helm to boot. Fire slides off them: hold charge and ram, twice.'), H.giver('signal', 102, 175), ...H.camp(100, 158, [['knight', 1], ['shield', 2]], { r: 3.2 }), H.barrel(88, 155), H.crate(108, 168, [5, 5]), H.hay(98, 176));
  // the siege yard: the winch is locked in the winding house; once it is wound the rope can be burned
  k.camp0('yard', 200, 12, 0).room(164, 121, 4.6, 4.6, 'w', 'charge', { h: 5 })(H.lever(164.6, 121, 'load', { skin: 'winch' })).add({ t: 'catapult', x: 157, z: 131, group: 'shot', breaks: 'door', rope: 'crope', yaw: 2.53 }, H.rope(152.6, 135, 'shot', { id: 'crope', wait: 'load', dx: 0.6, dz: -0.8, len: 3 }), H.elder(146, 137, "That catapult is Gloam's. It would be a shame if somebody wound it up and burned the rope."), fire(160, 113), ...H.camp(154, 122, [['spiked', 2], ['shield', 1]], { r: 3.2 }), H.enemy('spitter', 150, 113, 0), H.steel(142, 116, [5, 10]), H.barrel(140, 131, [5, 5]));
  // the lookout hill
  k.camp0('hill', 270, 9, 0).add(fire(42, 119), ...H.camp(36, 114, [['hopper', 3]], { r: 3 }), H.hay(28, 108), H.crate(44, 107, [5, 5]), H.thicket(29, 118, 3.8, 3.8, { h: 2.4 }), H.steel(29, 118, [10, 10]), H.secret('lookout', 29, 118, 2.6));
  // the wall, and the door in it
  k.camp0('front', 90, 9, Math.PI).add(H.sign(89, 105, 'DOOR. Solid stone. Not to be opened, burned, rammed or leaned on.'), H.enemy('brute', 102, 108, 3), H.enemy('knight', 90, 112, 3), H.crate(104, 116), H.steel(87, 117));
  k.arch('front', 'bailey', { by: 'blast', id: 'door', f: 0.45, h: 13, wing: 32, t: 4, dh: 6, door: 'door' });
  // the bailey: Bolt just inside, the knights, the tower, the armoury
  k.camp0('bailey', 60, 17, Math.PI).add(H.dragon('f1', 86, 66, 'cage'), H.giver('guard', 84, 58), fire(82, 42), H.barrel(112, 54, [5, 5]), H.crate(90, 36), H.hay(100, 70));
  k.camp('bailey', [['knight', 2], ['shield', 1]], { m: 'guard', wave: 0, r: 4 }).camp('bailey', [['knight', 1], ['brute', 1], ['spiked', 1]], { m: 'guard', wave: 1, r: 5, turn: 1.3 });
  k.box(H.tower(106, 43, 5, 3, 13, 'stone', { start: 1 }), H.block(106, 43, 2, 2, 13, 20, 'stone')).add(H.ironchest(107.8, 44.8, [10, 25, 25], 0.8, { y: 13 }), H.secret('watch', 106, 43, 3, { y: 13 }));
  k.arch('bailey', 'armoury', { by: 'flame', f: 0.5, h: 18, door: 'door' }).camp0('armoury', 180, 9, Math.PI / 2).add(...H.camp(160, 56, [['knight', 1], ['shield', 2]], { r: 3 }), H.steel(166, 50, [5, 10]), H.barrel(150, 60, [5, 5])).room(158, 43, 5, 3.6, 's', 'charge', { h: 4.6 })(H.ironchest(158, 42.6, [10, 10, 25], 0), H.secret('armoury', 158, 43, 2.2));
  k.arch('bailey', 'court', { group: 'mission:guard', f: 0.5, h: 18 });
  // the inner court, and the postern back to the hill
  k.camp0('court', 0, 8, -Math.PI / 2).add(H.elder(30, 45, 'One wall down. He has two more, and they are taller.'), H.enemy('totem', 28, 58, 0), H.nest(40, 44), H.lever(42, 60, 'postern'), { t: 'exit', x: 31, z: 52 }, { t: 'sunstone', id: 0, x: 106, z: 170, h: 1.3, wait: 'mission:signal' }).arch('hill', 'court', { group: 'postern', f: 0.6, h: 12, shortcut: true });
  k.moths([[96, 160], [150, 122], [38, 110], [98, 110], [96, 48], [156, 54]], [[36, 168], [104, 172], [36, 50]]);
});

// ---------------------------------------------------------------- Dungeon Stairs: ring his alarm
// Shape: a square spiral that climbs out of the lava. Every landing is shut in; every gate is opened by the guards on the far side of it.
export const f2_stairs = level({
  ...W, ...LAVA, id: 'f2_stairs', name: 'Dungeon Stairs', seed: 607,
  premise: 'The dungeon climbs out of the lava one guarded landing at a time, and every gate is locked from the far side.',
  signature: { key: 'alarm', text: 'Ram an alarm bell: the knights throw open their own gate to see what the noise is.' },
  landmark: { name: 'the furnace chimney', x: 171, y: 41, z: 35.6, from: 'hall3' },
  nodes: {
    start: { x: 34, z: 166, r: 10, h: 2 }, hall1: { x: 98, z: 166, r: 13, h: 4, bump: 0.05 }, hall2: { x: 162, z: 166, r: 14, h: 7, bump: 0.05 }, hall3: { x: 162, z: 104, r: 13, h: 10, bump: 0.05 }, cells: { x: 162, z: 42, r: 13, h: 12, bump: 0.05, noFill: true },
    gallery: { x: 98, z: 42, r: 12, h: 14.4, bump: 0.05 }, guard: { x: 98, z: 104, r: 14, h: 13, bump: 0.05, noFill: true }, stairs: { x: 34, z: 104, r: 12, h: 16, bump: 0.05 }, top: { x: 34, z: 42, r: 11, h: 19, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 'hall1', type: 'ramp', w: 6 }, { a: 'hall1', b: 'hall2', type: 'ramp', w: 6 }, { a: 'hall2', b: 'hall3', type: 'ramp', w: 6 }, { a: 'hall3', b: 'guard', type: 'ramp', w: 6 }, { a: 'guard', b: 'stairs', type: 'ramp', w: 6 }, { a: 'stairs', b: 'top', type: 'ramp', w: 6 },
    { a: 'hall3', b: 'cells', type: 'ramp', w: 6 }, { a: 'cells', b: 'gallery', type: 'ramp', w: 5 }, { a: 'gallery', b: 'guard', type: 'ramp', w: 5 }, { a: 'gallery', b: 'top', type: 'ramp', w: 5 },      // loops: round by the cells, and a last gate at the top
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[34, 166, 10], [98, 176, 6], [169, 172, 7], [170, 104, 5], [168, 36, 7], [98, 33, 6]],
  missions: [
    { id: 'keys', kind: 'collect', title: 'Three cell keys', goal: 'Find the three keys the jailers dropped', reward: 'A Sunstone!', thanks: 'Every cell in the place is open.' },
    { id: 'guardroom', kind: 'camp', title: 'The guardroom', goal: 'Clear the knights out of the guardroom', reward: 'The stair gate opens!', thanks: 'Not so tough without a gate to hide behind.' },
  ],
}, (k, H) => {
  k.add(H.sign(39, 159, 'In case of dragons, ring the bell. The guard will open the gate and deal with it.'), H.barrel(28, 160), H.crate(38, 172), H.hay(60, 164), H.enemy('stroller', 66, 167, 3));
  // first landing: the lesson. One bell, one gate, two knights come running
  k.camp0('hall1', 180, 10, Math.PI / 2).add(H.bell(105, 158, { group: 'alarmA' }), H.elder(92, 175, 'Knights cannot leave an alarm alone. Ram the bell and they will open the gate themselves.'), ...H.camp(99, 170, [['shield', 2], ['spiked', 1]], { r: 2.8 }), H.barrel(92, 157), H.crate(106, 174, [5, 5]));
  k.room(99, 176.4, 4.6, 3, 'n', 'flame', { h: 4.4 })(H.ironchest(99, 176.6, [10, 10, 25], Math.PI), H.secret('oubliette', 99, 176.4, 2)); k.arch('hall1', 'hall2', { group: 'alarmA', f: 0.5, ...GATE }).add(...H.camp(136, 166, [['knight', 2]], { r: 1.8, wait: 'alarmA' }));
  // second landing: the bell hangs at the top of the watch post
  k.camp0('hall2', 200, 11, Math.PI).box(H.tower(169, 172, 4.4, 7, 12, 'stone', { start: 3, ledge: 2.8 })).add(H.bell(169, 172, { group: 'alarmB', y: 12 }), H.giver('keys', 162, 178), H.part('keys', 172, 160, 'gear'), ...H.camp(160, 168, [['knight', 1], ['shield', 1], ['spitter', 1]], { r: 3 }), H.steel(152, 172, [5, 10]), H.hay(156, 156)).arch('hall2', 'hall3', { group: 'alarmB', f: 0.5, ...GATE }).add(...H.camp(162, 128, [['knight', 2]], { r: 1.8, wait: 'alarmB' }));
  // third landing: this gate wants two bells. The other one is down among the cells
  k.camp0('hall3', 90, 10, Math.PI).add(H.bell(170, 104, { group: 'alarmC' }), H.sign(168, 112, 'Guardroom gate: TWO bells, please. One could be anybody.'), ...H.camp(158, 99, [['brute', 1], ['spiked', 2]], { r: 3 }), H.steel(170, 96, [5, 5]), H.crate(153, 111, [5, 5]), H.barrel(168, 97)).arch('hall3', 'guard', { group: 'alarmC', f: 0.5, ...GATE }).arch('hall3', 'cells', { by: 'flame', f: 0.5, door: 'plank', ...GATE });
  k.camp0('cells', 120, 10, Math.PI).box(H.alcove(169.4, 42, 4.6, 5, 11.9, 5, 'w', 'stone'), H.block(171, 33, 5, 5, -4, 43, 'stone')).add(H.gate(166.7, 42, 0.8, 6.4, 'alarmC', { y: 12, h: 4.8 }), H.dragon('f2', 170, 42, 'cage', { y: 12 }), H.bell(162, 34, { group: 'alarmC' }), H.part('keys', 154, 36, 'gear'), ...H.camp(159, 42, [['knight', 1], ['brute', 1]], { r: 2.6 }), H.barrel(152, 48, [5, 5]), H.steel(169, 50), H.elder(155, 50, 'Ring for service, that is what I say. They have never once brought tea.'));
  // the gallery: a dead-end treasure round, until the guardroom is yours
  k.camp0('gallery', 20, 9, -Math.PI / 2).add(H.part('keys', 91, 37, 'gear'), H.enemy('totem', 104, 36, 0), H.enemy('spiked', 96, 47, 3), H.enemy('shield', 92, 43, 3), H.crate(105, 49, [5, 5]), H.hay(90, 49), H.hay(131, 40.4), H.enemy('stroller', 126, 42, 3)).room(98, 33, 4.6, 3, 's', 'charge', { h: 4.6 })(H.ironchest(98, 32.8, [10, 10, 25], 0), H.secret('warden', 98, 33, 2)).arch('gallery', 'guard', { group: 'pay', f: 0.5, shortcut: true, ...GATE });
  // the guardroom
  k.camp0('guard', 0, 11, -Math.PI / 2).add(H.giver('guardroom', 106, 113)).camp('guard', [['brute', 1], ['knight', 2], ['shield', 1]], { r: 3.6, m: 'guardroom', ang: 180, rad: 3 }).add(H.lever(98, 94, 'pay'), H.chest(94, 113, [25, 25, 10, 10], Math.PI, { wait: 'mission:guardroom' }), H.steel(89, 110, [5, 10]), H.barrel(106, 96, [5, 5])).arch('guard', 'stairs', { group: 'mission:guardroom', f: 0.5, ...GATE });
  // the last flight
  k.camp0('stairs', 0, 9, -Math.PI / 2).add(...H.camp(32, 107, [['knight', 1], ['shield', 1], ['spitter', 1]], { r: 3 }), H.crate(26, 98, [5, 5]), H.hay(41, 112), H.steel(27, 111)).arch('stairs', 'top', { by: 'charge', f: 0.5, ...GATE });
  k.camp0('top', 90, 8, Math.PI).add(H.elder(27, 36, 'Daylight! Well, Gloam-light. One more climb to go.'), H.lever(42, 35, 'round'), H.enemy('totem', 26, 47, 0), H.thicket(34, 34.6, 3.8, 3.8, { h: 2.4 }), H.steel(34, 34.6, [10, 10]), H.secret('flue', 34, 34.6, 2.4), { t: 'exit', x: 30, z: 42 }, { t: 'sunstone', id: 0, x: 156, z: 177, h: 1.3, wait: 'mission:keys' }).arch('gallery', 'top', { group: 'round', f: 0.5, shortcut: true, ...GATE });
  k.moths([[96, 162], [160, 162], [160, 108], [158, 46], [100, 44], [36, 106]], [[34, 170], [100, 108], [36, 44]]);
});

// ---------------------------------------------------------------- Throne Spire: his own battering ram
// Shape: an arrow. Three rocks on this side hold the ram back; it flies across the lava, and from the point of the spire so do you.
export const f3_spire = level({
  ...W, ...LAVA, id: 'f3_spire', name: 'Throne Spire', seed: 603,
  premise: "Gloam's battering ram sits on its rail, aimed across the lava at his own gate. A brake, a rope and a chain are all that hold it.",
  signature: { key: 'ram', text: "Let go everything that holds Gloam's battering ram and it rolls through his own gate. Then ride it across." },
  landmark: { name: 'the Throne Spire', x: 138, y: 34, z: 36, from: 'yard' },
  nodes: {
    start: { x: 22, z: 100, r: 10, h: 4 }, yard: { x: 64, z: 100, r: 15, h: 4, bump: 0.05 }, north: { x: 64, z: 40, r: 13, h: 7, bump: 0.05 }, south: { x: 64, z: 160, r: 13, h: 7, bump: 0.05 },
    gateIsle: { x: 128, z: 100, r: 15, h: 4, bump: 0.05, noFill: true }, spire: { x: 128, z: 42, r: 20, h: 8, bump: 0.05 }, exitRock: { x: 180, z: 36, r: 9, h: 10.4, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 'yard', type: 'ramp', w: 7 }, { a: 'yard', b: 'north', type: 'ramp', w: 6 }, { a: 'yard', b: 'south', type: 'ramp', w: 6 }, { a: 'start', b: 'north', type: 'ramp', w: 5 }, { a: 'start', b: 'south', type: 'ramp', w: 5 },   // loops: the north rock and the south rock
    { a: 'yard', b: 'gateIsle', type: 'gap', solve: true, gems: false }, { a: 'gateIsle', b: 'spire', type: 'ramp', w: 7 }, { a: 'spire', b: 'exitRock', type: 'gap', solve: true, noBot: true, oneWay: true, gems: false },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[22, 100, 10], [96, 100, 26], [57, 34, 6], [71, 166, 7], [138, 36, 9], [120, 30, 6]],
  missions: [
    { id: 'jewels', kind: 'collect', title: "Gloam's crown jewels", goal: 'Take back the four jewels he stole from the realms', reward: 'A Sunstone!', thanks: 'One from every realm he robbed.' },
    { id: 'honour', kind: 'arena', title: 'The honour guard', goal: "Beat Gloam's honour guard behind the broken gate", needStart: true, reward: 'The spire gate opens!', thanks: 'Nobody left between you and him.' },
  ],
}, (k, H) => {
  const jewel = (x, z) => H.part('jewels', x, z, 'toy');
  k.add(H.sign(27, 93, 'Beware of the ram. It is on a brake, a rope and a chain. Do not touch the brake, the rope or the chain.'), H.barrel(17, 94), H.crate(26, 107));
  // the yard: the brake
  k.camp0('yard', 180, 12, Math.PI / 2).add(H.lever(74, 95, 'brake', { skin: 'brake' }), H.elder(70, 109, 'That ram weighs more than a house. Brake here, rope on the north rock, chain up on the south one.'), H.giver('jewels', 58, 110), ...H.camp(66, 101, [['knight', 1], ['shield', 2]], { r: 3.2 }), H.barrel(58, 90), H.crate(74, 106, [5, 5]));
  // north: the rope, behind iron
  k.camp0('north', 90, 10, Math.PI).room(57, 34, 4.6, 4.6, 'e', 'charge', { h: 5 })(H.rope(56.4, 34, 'brake', { dx: 0, dz: 1, len: 2 })).add(jewel(72, 34), ...H.camp(68, 42, [['spiked', 2], ['spitter', 1]], { r: 3 }), H.hay(62, 29.6), H.steel(74, 44, [5, 10]), H.barrel(54, 45));
  // south: the chain, at the top of the winch tower
  k.camp0('south', 270, 10, 0).box(H.tower(71, 166, 4.6, 7, 13, 'stone', { start: 3, ledge: 2.8 })).add(H.lever(71, 166, 'brake', { y: 13, skin: 'winch' }), jewel(57, 168), ...H.camp(60, 160, [['hopper', 2], ['knight', 1]], { r: 3 }), H.crate(74, 156, [5, 5]), H.barrel(54, 154), H.thicket(63, 170, 3.8, 3.4, { h: 2.4 }), H.steel(63, 170, [10, 10]), H.secret('brambles', 63, 170, 2.4));
  // the rail: the ram goes through the gate, and then it is a ferry
  k.box(H.block(119, 90.5, 3, 11, -2, 15, 'stone'), H.block(119, 109.5, 3, 11, -2, 15, 'stone'), H.block(119, 100, 3, 8, 9, 15, 'stone'));
  k.add(H.gate(119, 100, 1.4, 8, 'brake', { y: 4, h: 5 }), H.plat(97.4, 4, 98.2, 6, 3.6, { wait: 'brake', skin: 'metal', h: 1.2, move: { amp: [16.8, 0, 0], period: 19, hold: 0.5 } }), H.plat(97.4, 4, 102, 41, 3.2, { wait: 'drawbridge', skin: 'wood', shortcut: true, h: 0.8 }));
  // behind the gate: the honour guard
  k.camp0('gateIsle', 250, 12, Math.PI / 2).add(H.giver('honour', 136, 109), H.lever(122, 109, 'drawbridge'), jewel(136, 88.6), H.steel(131, 87), H.barrel(139, 104, [5, 5]));
  k.camp('gateIsle', [['knight', 2], ['shield', 1]], { m: 'honour', wave: 0, r: 4, ang: 0, rad: 4 }).camp('gateIsle', [['knight', 2], ['brute', 1]], { m: 'honour', wave: 1, r: 5, turn: 1.3, ang: 0, rad: 4 }).arch('gateIsle', 'spire', { group: 'mission:honour', f: 0.5, ...GATE });
  // the spire: Vesper at the top, and the only way on is to jump off it
  k.camp0('spire', 90, 17, Math.PI).box(H.tower(138, 36, 7, 8, 27, 'stone', { start: 1 }), H.block(136.4, 34.4, 3, 3, 27, 36, 'stone'));
  k.add(H.dragon('f3', 140, 34, 'free', { y: 27 }), H.secret('throne', 138, 36, 4.4, { y: 27 }), H.gem(136, 38.6, 25, 27.65), H.elder(120, 55, 'Up there somebody small is waiting for you. And from up there, little dragon, there is only one way on: jump.'), jewel(114, 38), ...H.camp(122, 46, [['knight', 1], ['shield', 1], ['spiked', 1]], { r: 3.4 }), H.enemy('totem', 134, 54, 0), H.crate(112, 48, [5, 5]), H.hay(141, 52), H.steel(124, 58, [5, 10])).room(120, 29, 4.6, 3.6, 's', 'flame', { h: 4.6, door: { skin: 'door' } })(H.steel(119, 28.8, [10, 10]), H.steel(121.2, 28.8, [10, 5]), H.secret('larder', 120, 29, 2.2));
  k.add(H.lantern(176, 40, Math.PI / 2), H.elder(186, 32, 'You flew! Did you see your face? I did. Go on, he is right through there.'), H.nest(184, 42), { t: 'exit', x: 181, z: 34 }, { t: 'sunstone', id: 0, x: 60, z: 90, h: 1.3, wait: 'mission:jewels' }, ...H.arc(142, 28, 36, 160, 20, 36, 2, 5, 1), H.lever(174, 32, 'back'), H.plat(159.5, 9.2, 38, 25, 3.6, { wait: 'back', skin: 'wood', shortcut: true, h: 0.8 }));
  k.moths([[66, 104], [66, 44], [62, 156], [130, 96], [124, 40], [112, 52]], [[22, 104], [70, 92], [182, 40]]);
});
