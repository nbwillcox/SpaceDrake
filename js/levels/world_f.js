// Gloam's Keep: three hand-built levels. The realm's own words: the warlord's machines turned against him
// (his catapult, his alarm bells, his battering ram), iron knights, and both of Cinder's verbs used together.
import { level, FILL } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'keep', theme: THEMES.keep, scatter: SCATTER.keep, music: 'keep', fill: FILL };

// ---------------------------------------------------------------- Outer Wall: his own catapult
export const f1_wall = level({
  ...W, id: 'f1_wall', name: 'Outer Wall', seed: 601,
  premise: "Gloam's wall has no way in on this side. It does have Gloam's own catapult, left pointing at it.",
  signature: { key: 'catapult', text: "Ram the winch to wind the catapult down, then burn the rope: it throws a keg at Gloam's own door." },
  landmark: { name: 'the gate tower', x: 134, y: 26.5, z: 84 },
  low: { h: 2, amp: 0.25, scale: 0.05 },
  nodes: {
    start: { x: 30, z: 100, r: 10, h: 2 }, camp: { x: 64, z: 100, r: 12, h: 2 }, yard: { x: 76, z: 56, r: 11, h: 3.5, noFill: true }, hill: { x: 74, z: 146, r: 10, h: 8 },
    front: { x: 103, z: 100, r: 9, h: 2 }, bailey: { x: 146, z: 100, r: 13, h: 2, noFill: true }, court: { x: 172, z: 142, r: 9, h: 3 },
  },
  links: [
    { a: 'start', b: 'camp', type: 'ramp', w: 7 }, { a: 'camp', b: 'yard', type: 'ramp', w: 6 }, { a: 'yard', b: 'front', type: 'ramp', w: 6 }, { a: 'camp', b: 'front', type: 'ramp', w: 6 },   // loop: by the siege yard
    { a: 'camp', b: 'hill', type: 'ramp', w: 5 }, { a: 'hill', b: 'front', type: 'ramp', w: 5 },                                                                                         // loop: over the lookout hill
    { a: 'front', b: 'bailey', type: 'ramp', w: 6 }, { a: 'bailey', b: 'court', type: 'ramp', w: 6 },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 100, 13], [122, 100, 16], [134, 84, 11], [76, 56, 9], [122, 150, 8], [150, 86, 7]],
  missions: [
    { id: 'signal', kind: 'beacons', title: 'Signal fires', goal: 'Light the three signal fires so the meadow knows the wall has fallen', reward: 'A Sunstone!', thanks: 'They can see it from Mossgate!' },
    { id: 'guard', kind: 'arena', title: 'Hold the bailey', goal: 'Stand your ground against the iron knights', needStart: true, reward: 'The armoury chest opens!', thanks: 'The bailey is ours.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  // the wall, from rim to rim, with a blast door, a postern, and a walk along the top
  k.box(H.block(122, 46, 4, 92, -1, 12, 'stone'), H.block(122, 94, 4, 4, -1, 7, 'stone'), H.block(122, 106, 4, 4, -1, 7, 'stone'), H.block(122, 100, 4, 16, 7, 12, 'stone'),
    H.block(122, 127.5, 4, 39, -1, 12, 'stone'), H.block(122, 150, 4, 6, 6.6, 12, 'stone'), H.block(122, 176.5, 4, 47, -1, 12, 'stone'));
  k.add(H.wall('blast', 122, 100, 4, 8, { id: 'door', y: k.h(122, 100), h: 7 - k.h(122, 100), skin: 'door' }), H.gate(122, 150, 4, 6, 'postern', { y: k.h(122, 150), h: 6.6 - k.h(122, 150), shortcut: true }), H.lever(140, 114, 'postern'));
  // the siege camp
  k.add(H.lantern(...k.P('camp', 180, 8), Math.PI / 2), H.elder(60, 108, 'Knights are iron from helm to boot. Fire slides off them: hold charge and ram, twice.'), H.giver('signal', 68, 108), ...H.camp(70, 94, [['knight', 1], ['shield', 2]], { r: 3.2 }), H.barrel(58, 94), H.crate(70, 106, [5, 5]), H.hay(56, 104));
  // the siege yard: winch (metal), rope (wood), catapult
  k.add({ t: 'catapult', x: 76, z: 56, group: 'shot', breaks: 'door', rope: 'crope', yaw: -0.76 }, H.lever(72.5, 61.5, 'load', { skin: 'winch' }), H.rope(78.6, 52.2, 'shot', { id: 'crope', wait: 'load', dx: -0.6, dz: 0.8, len: 3 }));
  k.add(H.elder(82, 62, "That catapult is Gloam's. It would be a shame if somebody wound it up and pointed it at his door."), H.brazier(...k.P('yard', 200, 8), null, { m: 'signal' }), H.enemy('spiked', 70, 50, 4), H.enemy('spiked', 82, 50, 4, { classic: true }), H.enemy('spitter', 84, 58, 0), H.steel(68, 54, [5, 10]), H.barrel(80, 64, [5, 5]));
  // the lookout hill
  k.add(H.brazier(...k.P('hill', 300, 6), null, { m: 'signal' }), ...H.camp(72, 150, [['hopper', 2]], { r: 3 }), H.hay(80, 144), H.crate(68, 142, [5, 5]));
  k.add(H.thicket(74, 155.4, 5, 4, { h: 2.2 }), H.steel(74, 155.4, [10, 10]), H.secret('lookout', 74, 155.4, 3));
  // in front of the door
  k.add(H.lantern(...k.P('front', 200, 6), 0), H.enemy('brute', 106, 96, 4), H.enemy('knight', 100, 106, 4), H.crate(98, 94), H.steel(108, 106));
  // the bailey: Bolt in a cage just inside, the knights, the armoury, the tower up to the wall walk
  k.add(H.dragon('f1', 130, 106, 'cage'), H.lantern(...k.P('bailey', 160, 11), 0), H.giver('guard', 138, 92), H.brazier(...k.P('bailey', 300, 10), null, { m: 'signal' }), H.barrel(154, 108, [5, 5]), H.crate(156, 96));
  k.camp('bailey', [['knight', 2], ['shield', 1]], { m: 'guard', wave: 0, r: 4 }).camp('bailey', [['knight', 1], ['brute', 1], ['spiked', 1]], { m: 'guard', wave: 1, r: 5, turn: 1.3 });
  k.add(H.ironchest(146, 100, [25, 25, 10], 0, { wait: 'mission:guard' }));
  k.room(152, 84.6, 5, 4, 's', 'charge')(H.ironchest(152, 84.2, [10, 10, 25], 0), H.secret('armoury', 152, 84.6, 2.4));
  k.box(H.tower(134, 84, 6, 2, 12, 'stone', { start: 1 }), H.block(134, 84, 3, 3, 12, 24, 'stone'));
  k.add(H.gem(122, 80, 5, 12.65), H.gem(122, 68, 5, 12.65), H.gem(122, 56, 10, 12.65), H.ironchest(122, 44, [10, 25, 25], 0, { y: 12 }), H.secret('wallwalk', 122, 44, 3, { y: 12 }), H.gem(122, 120, 5, 12.65), H.gem(122, 134, 10, 12.65));
  // the inner court and the way on
  k.add(H.elder(168, 136, 'One wall down. He has two more, and they are taller.'), H.enemy('totem', 176, 146, 0), H.enemy('shield', 166, 146, 4), H.nest(176, 138), { t: 'exit', x: 172, z: 142 }, { t: 'sunstone', id: 0, x: 62, z: 104, h: 1.3, wait: 'mission:signal' });
  k.corners([[26, 30], [26, 172], [176, 30]], [['stroller', 2], ['knight', 1]]);
  k.moths([[64, 100], [76, 60], [74, 144], [103, 100], [146, 104], [170, 140]], [[30, 100], [90, 100], [134, 100]]);
});

// ---------------------------------------------------------------- Dungeon Stairs: ring his alarm
export const f2_stairs = level({
  ...W, id: 'f2_stairs', name: 'Dungeon Stairs', seed: 602,
  premise: 'The dungeon climbs out of the lava one guarded landing at a time, and every gate is locked from the far side.',
  signature: { key: 'alarm', text: 'Ram an alarm bell: the knights throw open their own gate to see what the noise is.' },
  landmark: { name: 'the furnace chimney', x: 152, y: 33, z: 70 },
  low: { h: -3.2, amp: 0.4, scale: 0.05 }, liquid: { kind: 'lava', y: -0.4 },
  nodes: {
    start: { x: 30, z: 104, r: 10, h: 2 }, hall1: { x: 66, z: 112, r: 12, h: 3 }, side: { x: 70, z: 156, r: 9, h: 4 }, hall2: { x: 106, z: 140, r: 11, h: 5 },
    hall3: { x: 146, z: 128, r: 12, h: 9 }, mid: { x: 112, z: 100, r: 9, h: 10.5, noFill: true }, cells: { x: 156, z: 80, r: 11, h: 12, noFill: true }, gallery: { x: 112, z: 62, r: 11, h: 13.5 },
    top: { x: 36, z: 62, r: 8, h: 15, noFill: true },
  },
  links: [
    { a: 'start', b: 'hall1', type: 'ramp', w: 6 }, { a: 'hall1', b: 'side', type: 'ramp', w: 5 }, { a: 'side', b: 'hall2', type: 'ramp', w: 5 }, { a: 'hall1', b: 'hall2', type: 'ramp', w: 6 },   // loop: the lower landings
    { a: 'hall2', b: 'hall3', type: 'ramp', w: 6 },
    { a: 'hall3', b: 'cells', type: 'ramp', w: 6 }, { a: 'cells', b: 'gallery', type: 'ramp', w: 5 }, { a: 'hall3', b: 'mid', type: 'ramp', w: 5 }, { a: 'mid', b: 'gallery', type: 'ramp', w: 5 },  // loop: the upper landings
    { a: 'gallery', b: 'top', type: 'ramp', w: 5 },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 104, 13], [152, 70, 10], [162, 86, 6], [70, 164, 6], [112, 53, 6]],
  missions: [
    { id: 'keys', kind: 'collect', title: 'Three cell keys', goal: 'Find the three keys the jailers dropped', reward: 'A Sunstone!', thanks: 'Every cell in the place is open.' },
    { id: 'guardroom', kind: 'camp', title: 'The guardroom', goal: 'Clear the knights out of the guardroom', reward: 'Their pay chest is yours!', thanks: 'Not so tough without a gate to hide behind.' },
  ],
}, (k, H) => {
  k.teach(27, 108);
  k.add(H.lantern(...k.P('hall1', 180, 8), Math.PI / 2), H.elder(62, 120, 'Knights cannot leave an alarm alone. Ram the bell and they will open the gate themselves.'), H.giver('keys', 70, 120), ...H.camp(70, 106, [['knight', 1], ['shield', 1]], { r: 3 }), H.barrel(60, 106), H.crate(72, 116, [5, 5]));
  // the side landing
  k.add(H.part('keys', 72, 154, 'gear'), ...H.camp(66, 154, [['hopper', 2]], { r: 2.8 }), H.hay(76, 158));
  k.room(70, 164.2, 4.6, 3.6, 'n', 'flame')(H.steel(70, 164.6, [10, 10]), H.secret('oubliette', 70, 164.2, 2.2));
  // first alarm: the gate to the upper dungeon
  k.add(H.bell(...k.P('hall2', 200, 7), { group: 'alarmA' }), H.lantern(...k.P('hall2', 0, 8), 0), H.enemy('spiked', 102, 144, 4), H.enemy('spitter', 110, 146, 0), H.steel(100, 136, [5, 10]), H.barrel(110, 134, [5, 5]));
  k.gateOn('hall2', 'hall3', 'alarmA', { f: 0.6 }).add(...H.camp(...k.P('hall3', 190, 7), [['knight', 2]], { r: 2.4, wait: 'alarmA' }));
  k.add(H.lantern(...k.P('hall3', 300, 9), 0), H.part('keys', 150, 134, 'gear'), H.elder(142, 136, 'They came running, did they not? Do it again further up.'), H.enemy('shield', 140, 130, 4), H.steel(140, 122), H.crate(152, 130, [5, 5]), H.hay(144, 120));
  // the guardroom
  k.add(H.giver('guardroom', ...k.P('mid', 320, 7)));
  k.camp('mid', [['brute', 1], ['knight', 2], ['shield', 1]], { r: 3.6, m: 'guardroom' });
  k.add(H.chest(112, 100, [25, 25, 10, 10], 0, { wait: 'mission:guardroom' }));
  // the cells: second alarm, Ash's cell, the furnace chimney
  k.box(H.alcove(162, 86, 5, 5.4, 11.9, 5, 'w', 'stone'), H.tower(152, 70, 6, 12, 24, 'stone', { start: 1 }), H.block(152, 70, 3, 3, 24, 31, 'stone'));
  k.add(H.gate(159.1, 86, 0.8, 6.8, 'alarmB', { y: 12, h: 4.6 }), H.dragon('f2', 163, 86.6, 'cage', { y: 12 }), H.bell(...k.P('cells', 150, 7), { group: 'alarmB' }), ...H.camp(...k.P('cells', 230, 5), [['knight', 1], ['brute', 1]], { r: 2.4, wait: 'alarmB' }));
  k.add(H.lantern(...k.P('cells', 110, 8), 0), H.barrel(150, 84, [5, 5]), H.steel(160, 76));
  k.cache('chimney', 154.2, 72.2, 'ironchest', [10, 25, 25]);
  // the gallery
  k.add(H.part('keys', 116, 66, 'gear'), H.enemy('totem', 106, 58, 0), H.enemy('spiked', 116, 58, 4), H.enemy('spiked', 108, 68, 4, { classic: true }), H.crate(118, 70, [5, 5]), H.hay(104, 66));
  k.room(112, 52.8, 4.6, 3.6, 's', 'charge')(H.ironchest(112, 52.4, [10, 10, 25], 0), H.secret('warden', 112, 52.8, 2.2));
  // the top of the stairs, and the old flue that drops straight back to the start (shortcut)
  k.add(H.elder(32, 58, 'Daylight! Well, Gloam-light. One more climb to go.'), H.nest(40, 58), { t: 'exit', x: 36, z: 62 }, H.lever(40, 66, 'flue'), H.vent(...k.P('start', 280, 8), 24, { wait: 'flue', shortcut: true, r: 2.4 }));
  k.add({ t: 'sunstone', id: 0, x: 64, z: 116, h: 1.3, wait: 'mission:keys' });
  k.moths([[66, 112], [70, 154], [106, 140], [146, 128], [156, 82], [112, 64]], [[30, 104], [112, 100], [40, 62]]);
});

// ---------------------------------------------------------------- Throne Spire: his own battering ram
export const f3_spire = level({
  ...W, id: 'f3_spire', name: 'Throne Spire', seed: 603,
  premise: "Gloam's battering ram sits on its rail, aimed across the lava at his own gate. Only the brake is holding it.",
  signature: { key: 'ram', text: "Ram the brake off and Gloam's battering ram rolls through his own gate. Then ride it across." },
  landmark: { name: 'the Throne Spire', x: 172, y: 36, z: 146 },
  low: { h: -3.2, amp: 0.4, scale: 0.05 }, liquid: { kind: 'lava', y: -0.4 },
  nodes: {
    start: { x: 30, z: 100, r: 10, h: 4 }, yard: { x: 66, z: 100, r: 12, h: 4 }, north: { x: 84, z: 56, r: 10, h: 7 }, south: { x: 84, z: 146, r: 10, h: 5 },
    railTop: { x: 104, z: 100, r: 9, h: 6, noFill: true }, gateIsle: { x: 148, z: 100, r: 11, h: 6, noFill: true }, eastN: { x: 172, z: 60, r: 9, h: 8 }, spire: { x: 168, z: 140, r: 13, h: 9, noFill: true },
  },
  links: [
    { a: 'start', b: 'yard', type: 'ramp', w: 7 }, { a: 'yard', b: 'north', type: 'ramp', w: 5 }, { a: 'north', b: 'railTop', type: 'ramp', w: 5 }, { a: 'yard', b: 'railTop', type: 'ramp', w: 6 },   // loop: the north rock
    { a: 'yard', b: 'south', type: 'ramp', w: 5 }, { a: 'south', b: 'railTop', type: 'ramp', w: 5 },                                                                                       // loop: the south rock
    { a: 'railTop', b: 'gateIsle', type: 'gap', solve: true }, { a: 'gateIsle', b: 'eastN', type: 'ramp', w: 5 }, { a: 'gateIsle', b: 'spire', type: 'ramp', w: 6 },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 100, 13], [126, 100, 26], [172, 146, 11], [84, 47, 6], [172, 51, 6]],
  missions: [
    { id: 'jewels', kind: 'collect', title: "Gloam's crown jewels", goal: 'Take back the four jewels he stole from the realms', reward: 'A Sunstone!', thanks: 'One from every realm he robbed.' },
    { id: 'honour', kind: 'arena', title: 'The honour guard', goal: "Beat Gloam's honour guard at the foot of the spire", needStart: true, reward: 'The war chest opens!', thanks: 'Nobody left between you and him.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('yard', 180, 8), Math.PI / 2), H.elder(62, 108, 'Everything Gloam built can be made to work for you. Look for the brake.'), H.giver('jewels', 70, 108), ...H.camp(70, 94, [['knight', 1], ['shield', 2]], { r: 3.2 }), H.barrel(58, 94), H.crate(72, 106, [5, 5]));
  // the two rocks
  k.add(H.part('jewels', 86, 58, 'toy'), ...H.camp(80, 60, [['spiked', 2], ['spitter', 1]], { r: 3 }), H.hay(90, 52), H.steel(78, 52, [5, 10]));
  k.room(84, 46.8, 4.6, 3.6, 's', 'charge')(H.ironchest(84, 46.4, [10, 10, 25], 0), H.secret('powder', 84, 46.8, 2.2));
  k.add(H.part('jewels', 86, 148, 'toy'), ...H.camp(80, 142, [['hopper', 2], ['knight', 1]], { r: 3 }), H.crate(90, 150, [5, 5]), H.barrel(78, 150));
  k.add(H.thicket(84, 154.6, 5, 4, { h: 2.2 }), H.steel(84, 154.6, [10, 10]), H.secret('brambles', 84, 154.6, 3));
  // the rail: brake, ram, gate
  k.add(H.lantern(...k.P('railTop', 200, 6), 0), H.lever(100, 96, 'brake', { skin: 'brake' }), H.elder(100, 105, "That ram weighs more than a house. All that stops it rolling is one iron brake."), H.enemy('brute', 106, 104, 3));
  k.box(H.block(141, 90, 3, 8, -1, 16, 'stone'), H.block(141, 110, 3, 8, -1, 16, 'stone'), H.block(141, 100, 3, 12, 10.6, 16, 'stone'));
  k.add(H.gate(141, 100, 3, 12, 'brake', { y: 6, h: 4.6 }), H.plat(125.5, 6, 97, 6, 4, { wait: 'brake', skin: 'metal', h: 1.2, move: { amp: [9.5, 0, 0], period: 8 } }));
  // behind the gate
  k.add(H.lantern(...k.P('gateIsle', 0, 9), 0), H.enemy('knight', 150, 96, 4), H.enemy('shield', 152, 106, 4), H.steel(146, 94), H.barrel(154, 100, [5, 5]), H.lever(150, 108, 'drawbridge'), H.plat(125, 6, 103, 25, 3, { wait: 'drawbridge', skin: 'wood', shortcut: true, h: 0.8 }));
  k.add(H.part('jewels', 174, 62, 'toy'), H.enemy('totem', 176, 56, 0), H.enemy('spiked', 168, 64, 4), H.hay(166, 58), H.crate(176, 66, [5, 5]));
  k.room(172, 50.8, 4.6, 3.6, 's', 'flame')(H.steel(172, 50.4, [10, 10]), H.secret('larder', 172, 50.8, 2.2));
  // the foot of the spire: the honour guard, the last jewel, Vesper at the very top
  k.add(H.lantern(...k.P('spire', 320, 11), 0), H.giver('honour', 160, 132), H.part('jewels', 162, 146, 'toy'), H.elder(158, 140, 'Up there he sits. And up there somebody small is waiting for you.'));
  k.camp('spire', [['knight', 2], ['shield', 1]], { m: 'honour', wave: 0, r: 4, ang: 230, rad: 4 }).camp('spire', [['knight', 2], ['brute', 1]], { m: 'honour', wave: 1, r: 5, turn: 1.3, ang: 230, rad: 4 });
  k.add(H.ironchest(...k.P('spire', 230, 4), [25, 25, 10], 0, { wait: 'mission:honour' }));
  k.box(H.tower(172, 146, 7, 9, 27, 'stone', { start: 1 }), H.block(172, 146, 3, 3, 27, 34, 'stone'));
  k.add(H.dragon('f3', 174.4, 148.4, 'free'), H.secret('throne', 172, 146, 4.4, { y: 27 }), H.gem(169.8, 143.8, 25, 27.65), { t: 'exit', x: 160, z: 148 }, { t: 'sunstone', id: 0, x: 64, z: 104, h: 1.3, wait: 'mission:jewels' });
  k.moths([[66, 100], [84, 58], [84, 144], [104, 100], [150, 100], [166, 136]], [[30, 100], [172, 62], [160, 144]]);
});
