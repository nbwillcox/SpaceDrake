// Duskmarket: four hand-built levels in a town at night. The realm's own words: rooftops and awnings to bounce on,
// lanterns that light a way, a thief in the alleys, stolen goods to carry home, a great clock, and masked lamp bandits.
import { level, FILL } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'duskmarket', theme: THEMES.night, scatter: SCATTER.night.filter((q) => q.k !== 'ruin'), music: 'night', fill: FILL };
const AWN = (x, z, o = {}) => ({ t: 'spring', x, z, skin: 'awning', power: 22, ...o });

// ---------------------------------------------------------------- Rooftop Run: up the awnings, over the canal
export const e1_rooftop = level({
  ...W, id: 'e1_rooftop', name: 'Rooftop Run', seed: 501,
  premise: 'The canal bridge is down. The only way across town tonight is over the roofs.',
  signature: { key: 'awning', text: 'Bounce on a striped awning to reach the roofs, then hop from house to house.' },
  landmark: { name: 'the bell tower', x: 150, y: 24.5, z: 60 },
  low: { h: 1.0, amp: 0.25, scale: 0.05 }, liquid: { kind: 'water', y: -0.4 },
  shape(x, z, h) { const d = Math.abs(x - 100), t = 1 - Math.min(1, Math.max(0, (d - 8) / 1.5)); return h + (-3.2 - h) * (t * t * (3 - 2 * t)); },
  nodes: {
    start: { x: 28, z: 100, r: 10, h: 1 }, squareW: { x: 66, z: 100, r: 12, h: 1 }, alleyW: { x: 66, z: 144, r: 10, h: 1 },
    squareE: { x: 134, z: 100, r: 12, h: 1 }, alleyE: { x: 134, z: 144, r: 10, h: 1 }, exitSq: { x: 172, z: 100, r: 9, h: 2, noFill: true },
  },
  links: [
    { a: 'start', b: 'squareW', type: 'ramp', w: 7 }, { a: 'squareW', b: 'squareE', type: 'gap', solve: true }, { a: 'squareE', b: 'exitSq', type: 'ramp', w: 6 },
    { a: 'squareW', b: 'alleyW', type: 'ramp', w: 6 }, { a: 'alleyW', b: 'start', type: 'ramp', w: 5 },      // loop: the back alley
    { a: 'alleyW', b: 'alleyE', type: 'gap', solve: true }, { a: 'alleyE', b: 'squareE', type: 'ramp', w: 6 },   // loop: the second crossing, by the south roofs
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[28, 100, 13], [100, 100, 60], [150, 60, 10]],
  missions: [
    { id: 'dash', kind: 'rings', title: 'Rooftop dash', goal: 'Run the roofs through every ring before the bell stops', time: 45, reward: 'The chimney-sweep left a prize!', thanks: 'Fleet as a cat!' },
    { id: 'gang', kind: 'camp', title: 'The lamp gang', goal: 'Break up the masked gang in the east square', reward: 'A Sunstone!', thanks: 'The square is safe to shop in.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('squareW', 180, 8), Math.PI / 2), H.elder(62, 108, 'Striped awnings are springy. Bounce up to the roof, and the whole town is your road.'), H.giver('dash', 70, 108), ...H.camp(72, 96, [['masker', 2]], { r: 3 }), H.barrel(60, 94), H.steel(74, 106));
  // north row: house, taller house, an awning barge in the canal, and the same again on the far bank
  k.box(H.block(62, 84, 12, 10, -1, 6, 'brick'), H.block(62, 84, 13, 11, 6, 6.5, 'roof'), H.block(82, 83, 14, 10, -1, 6, 'brick'), H.block(82, 83, 15, 11, 6, 6.5, 'roof'), H.block(100, 83, 5, 6, -4, 3, 'wood'));
  k.box(H.block(118, 83, 14, 10, -1, 6, 'brick'), H.block(118, 83, 15, 11, 6, 6.5, 'roof'), H.block(138, 84, 12, 10, -1, 6, 'brick'), H.block(138, 84, 13, 11, 6, 6.5, 'roof'));
  k.add(AWN(62, 91.6), AWN(138, 91.6), AWN(100, 83, { y: 3 }), H.gem(62, 84, 5, 7.15), H.gem(82, 83, 5, 7.15), H.gem(118, 83, 5, 7.15), H.gem(138, 86, 5, 7.15), H.crate(84, 81, [5, 5], { y: 6.5 }), H.steel(116, 85, [5, 10], { y: 6.5 }));
  k.add(H.ring('dash', 0, 62, 8, 86, 1.57), H.ring('dash', 1, 82, 8, 83, 1.57), H.ring('dash', 2, 100, 7.4, 83, 1.57), H.ring('dash', 3, 118, 8, 83, 1.57), H.ring('dash', 4, 136, 8, 85, 1.57), H.chest(134, 94, [25, 25, 10, 10], 0, { wait: 'mission:dash' }));
  // the bell tower: two more bounces up from the east roofs, and Shingle on the top
  k.box(H.block(150, 72, 9, 9, -1, 10.5, 'brick'), H.block(150, 72, 10, 10, 10.5, 11, 'roof'), H.block(150, 60, 7, 7, -1, 16, 'stone'), H.block(150, 60, 8, 8, 16, 16.5, 'roof'), H.block(150, 60, 2.4, 2.4, 16.5, 22, 'stone'));
  k.add(AWN(141.6, 80, { y: 6.5 }), AWN(150, 67.4, { y: 11 }), H.dragon('e1', 152.4, 62, 'free', { y: 16.5 }), H.gem(147.6, 58, 25, 17.15), H.secret('belltower', 150, 60, 3.4, { y: 16.5 }), H.gem(150, 74, 10, 11.65));
  // south row: the second way over
  k.box(H.block(62, 158, 12, 10, -1, 6, 'brick'), H.block(62, 158, 13, 11, 6, 6.5, 'roof'), H.block(82, 158, 14, 10, -1, 6, 'brick'), H.block(82, 158, 15, 11, 6, 6.5, 'roof'), H.block(100, 158, 5, 6, -4, 3, 'wood'), H.block(118, 158, 14, 10, -1, 6, 'brick'), H.block(118, 158, 15, 11, 6, 6.5, 'roof'));
  k.add(AWN(62, 150.4), AWN(118, 150.4), AWN(100, 158, { y: 3 }), H.ironchest(84, 158, [10, 10, 25], 0, { y: 6.5 }), H.secret('southroof', 84, 158, 3, { y: 6.5 }), H.gem(118, 158, 10, 7.15));
  k.add(...H.camp(62, 140, [['hopper', 2]], { r: 3 }), H.enemy('spiked', 72, 148, 4), H.hay(58, 146), H.crate(72, 140, [5, 5]));
  // east side: the lamp gang, a cellar, the way out
  k.add(H.lantern(...k.P('squareE', 180, 9), 0), H.giver('gang', 128, 92), H.elder(128, 108, 'A lamp bandit hides behind a wooden mask. Wood burns: you know the rest.'));
  k.camp('squareE', [['masker', 3], ['shield', 1]], { r: 4.2, m: 'gang', ang: 0, rad: 4 });
  k.add({ t: 'sunstone', id: 0, x: 130, z: 100, h: 1.3, wait: 'mission:gang' }, ...H.camp(136, 140, [['masker', 1], ['stroller', 2]], { r: 3 }), H.barrel(140, 148, [5, 5]), H.steel(128, 148));
  k.room(134, 152.6, 5, 4, 'n', 'charge')(H.ironchest(134, 153, [10, 10, 25], Math.PI), H.secret('cellar', 134, 152.6, 2.4));
  k.add(H.elder(168, 106, 'Up on the roofs nothing is in your way but the sky.'), H.enemy('totem', 176, 94, 0), H.enemy('spitter', 166, 94, 0), { t: 'exit', x: 172, z: 100 });
  // a lever that swings the canal footbridge back into place (shortcut)
  k.add(H.lever(124, 104, 'bridge'), H.plat(100, 1.1, 100, 21, 3.4, { wait: 'bridge', skin: 'wood', shortcut: true, h: 0.8 }));
  k.corners([[26, 30], [176, 30], [176, 172]], [['stroller', 2], ['masker', 1]]);
  k.moths([[66, 100], [66, 142], [134, 100], [134, 142], [170, 102], [86, 104]], [[30, 100], [84, 100], [150, 80]]);
});

// ---------------------------------------------------------------- Back Alleys: stop, thief
export const e2_alleys = level({
  ...W, id: 'e2_alleys', name: 'Back Alleys', seed: 502,
  premise: 'A Pilferling has cleaned out three market stalls and vanished into the back alleys.',
  signature: { key: 'stolen', text: 'Catch the thief, then carry the stolen goods back to each stall.' },
  landmark: { name: 'the Golden Goose', x: 100, y: 16, z: 120 },
  low: { h: 1.0, amp: 0.25, scale: 0.05 },
  nodes: {
    start: { x: 28, z: 150, r: 10, h: 1 }, sq1: { x: 60, z: 120, r: 11, h: 1 }, sq2: { x: 100, z: 152, r: 11, h: 1 }, sq3: { x: 100, z: 88, r: 11, h: 1 },
    sq4: { x: 144, z: 120, r: 12, h: 1 }, exitSq: { x: 174, z: 88, r: 9, h: 2, noFill: true }, yard: { x: 60, z: 66, r: 10, h: 1 },
  },
  links: [
    { a: 'start', b: 'sq1', type: 'ramp', w: 6 }, { a: 'sq1', b: 'sq2', type: 'ramp', w: 5 }, { a: 'sq1', b: 'sq3', type: 'ramp', w: 5 }, { a: 'sq2', b: 'sq4', type: 'ramp', w: 5 }, { a: 'sq3', b: 'sq4', type: 'ramp', w: 5 },   // loop: round the Golden Goose
    { a: 'sq4', b: 'exitSq', type: 'ramp', w: 6 }, { a: 'sq1', b: 'yard', type: 'ramp', w: 5 }, { a: 'yard', b: 'sq3', type: 'ramp', w: 5 },                                                                      // loop: through the yard
  ],
  spawn: 'start', spawnYaw: Math.PI / 2 - 0.6, clear: [[28, 150, 13], [100, 120, 14], [60, 58, 7]],
  missions: [
    { id: 'return', kind: 'return', title: 'Stolen goods', goal: 'Catch the thief, then take the goods back to all three stalls', reward: 'Pocket comes out of hiding!', thanks: 'Every stall has its wares again.' },
    { id: 'keys', kind: 'collect', title: 'Three lamp keys', goal: 'Find the three lamplighter keys on the roofs', reward: 'A Sunstone!', thanks: 'Now the lamps can be lit at dusk.' },
  ],
}, (k, H) => {
  k.teach(26, 154);
  k.add(H.lantern(...k.P('sq1', 200, 7), 0), H.elder(56, 126, 'Thieves run, but a charge is faster. Hold the button and keep after it!'), H.giver('return', 64, 126), H.giver('keys', 54, 114), H.barrel(66, 114), H.crate(54, 124, [5, 5]));
  // the houses that make the alleys (and their roofs, for the curious)
  k.box(H.block(100, 120, 18, 14, -1, 10, 'brick'), H.block(100, 120, 19, 15, 10, 10.6, 'roof'), H.block(100, 120, 4, 4, 10.6, 16, 'brick'));
  k.box(H.block(76, 96, 10, 10, -1, 6, 'brick'), H.block(76, 96, 11, 11, 6, 6.5, 'roof'), H.block(124, 148, 12, 10, -1, 6, 'brick'), H.block(124, 148, 13, 11, 6, 6.5, 'roof'), H.block(128, 92, 10, 10, -1, 7, 'brick'), H.block(128, 92, 11, 11, 7, 7.5, 'roof'), H.block(36, 112, 10, 12, -1, 6, 'brick'), H.block(36, 112, 11, 13, 6, 6.5, 'roof'));
  k.add({ t: 'spring', x: 76, z: 103.4, skin: 'awning', power: 22 }, { t: 'spring', x: 124, z: 140.6, skin: 'awning', power: 22 }, { t: 'spring', x: 128, z: 99.4, skin: 'awning', power: 22 }, { t: 'spring', x: 88.4, z: 120, skin: 'awning', power: 28 });
  k.add(H.part('keys', 76, 96, 'gear', { y: 6.5 }), H.part('keys', 124, 148, 'gear', { y: 6.5 }), H.part('keys', 128, 92, 'gear', { y: 7.5 }), H.ironchest(104, 122, [10, 25, 25], 0, { y: 10.6 }), H.secret('gooseroof', 104, 122, 3, { y: 10.6 }), H.gem(96, 118, 10, 11.25));
  k.add({ t: 'spring', x: 36, z: 120.4, skin: 'awning', power: 22 }).cache('westroof', 36, 110, 'steelcrate', [10, 10, 5], { y: 6.5 });
  // the thief and the three stalls
  k.add({ t: 'thief', x: 102, z: 150, patrol: 16, m: 'return' }, H.stall('return', ...k.P('sq2', 60, 6)), H.stall('return', ...k.P('sq3', 250, 6), { color: 0x5aa0e0 }), H.stall('return', ...k.P('sq4', 30, 7), { color: 0x6fd08a }));
  k.add(H.dragon('e2', 148, 114, 'free', { wait: 'mission:return' }));
  k.add(...H.camp(96, 156, [['masker', 2]], { r: 3 }), H.hay(106, 158), H.steel(94, 146, [5, 5]), ...H.camp(104, 84, [['shield', 2]], { r: 3 }), H.enemy('spitter', 94, 82, 0), H.barrel(106, 92, [5, 5]));
  // the yard: a camp round a strongbox, a walled-up store with a keg beside it
  k.camp('yard', [['brute', 1], ['masker', 2]], { r: 4, prize: 'ironchest' });
  k.room(60, 57.4, 5, 4, 's', 'blast')(H.steel(60, 57, [10, 10]), H.steel(61.6, 58, [10, 5]), H.secret('store', 60, 57.4, 2.4));
  k.add(H.keg(64.6, 62.6, 'ak'), H.fuse([[70, 70], [65.4, 63.6]], 'ak'), H.hay(54, 70));
  // the east square and the way out
  k.add(H.lantern(...k.P('sq4', 200, 8), 0), H.elder(150, 126, 'Give back what was taken and somebody shy may come out to say thank you.'), ...H.camp(140, 126, [['masker', 2], ['stroller', 1]], { r: 3.4 }), H.crate(150, 112, [5, 5]), H.barrel(138, 112));
  k.add(H.elder(170, 94, 'A town is just a maze with shops in it.'), H.enemy('totem', 178, 84, 0), H.nest(168, 82), { t: 'exit', x: 174, z: 88 }, { t: 'sunstone', id: 0, x: 58, z: 118, h: 1.3, wait: 'mission:keys' });
  // a lever that opens the Goose's back gate: a straight run from the east square to the first (shortcut)
  k.add(H.lever(138, 118, 'backgate'), H.vent(...k.P('sq1', 0, 7), 14, { wait: 'backgate', shortcut: true }));
  k.corners([[26, 30], [176, 172], [176, 30]], [['stroller', 2], ['masker', 1]]);
  k.moths([[60, 120], [100, 150], [100, 90], [144, 120], [60, 68], [172, 90]], [[30, 150], [100, 136], [124, 120]]);
});

// ---------------------------------------------------------------- Clock Tower: ride the big hand
export const e3_clock = level({
  ...W, id: 'e3_clock', name: 'Clock Tower', seed: 503,
  premise: 'The great clock is running, and its big hand sweeps past every ledge on the tower.',
  signature: { key: 'clockhand', text: 'Step onto the big hand at the bottom of the clock and ride it round to the ledges.' },
  landmark: { name: 'the clock tower', x: 100, y: 36, z: 96 },
  low: { h: 1.0, amp: 0.25, scale: 0.05 },
  nodes: {
    start: { x: 30, z: 150, r: 10, h: 1 }, sqSW: { x: 64, z: 132, r: 12, h: 1 }, sqSE: { x: 136, z: 132, r: 12, h: 1 }, sqNE: { x: 136, z: 60, r: 12, h: 1 }, sqNW: { x: 64, z: 60, r: 12, h: 1 },
    exitSq: { x: 174, z: 96, r: 9, h: 2, noFill: true },
  },
  links: [
    { a: 'start', b: 'sqSW', type: 'ramp', w: 6 }, { a: 'sqSW', b: 'sqSE', type: 'ramp', w: 6 }, { a: 'sqSE', b: 'sqNE', type: 'ramp', w: 6 }, { a: 'sqNE', b: 'sqNW', type: 'ramp', w: 6 }, { a: 'sqNW', b: 'sqSW', type: 'ramp', w: 6 },   // loop: round the tower
    { a: 'sqSE', b: 'exitSq', type: 'ramp', w: 6 }, { a: 'sqSW', b: 'sqNE', type: 'gap', solve: true, oneWay: true },                                                                                              // loop: over the top, by the clock
  ],
  spawn: 'start', spawnYaw: Math.PI / 2 - 0.5, clear: [[30, 150, 13], [100, 100, 22], [64, 52, 7]],
  missions: [
    { id: 'quarters', kind: 'bells', title: 'Quarter bells', goal: 'Ram the four quarter bells round the square', reward: 'A Sunstone!', thanks: 'Right on the hour!' },
    { id: 'numerals', kind: 'collect', title: 'Fallen numerals', goal: 'Find the four numerals that fell off the clock face', reward: 'The clockmaker pays well!', thanks: 'She tells the time again.' },
  ],
}, (k, H) => {
  k.teach(28, 154);
  k.add(H.lantern(...k.P('sqSW', 200, 8), 0), H.elder(58, 138, 'The big hand goes all the way round. Step on at the bottom, and step off where you like.'), H.giver('quarters', 68, 138), H.giver('numerals', 58, 126), H.bell(...k.P('sqSW', 320, 8), { m: 'quarters' }), ...H.camp(70, 126, [['masker', 2]], { r: 3 }));
  // the tower, its balcony, the hand and the three ledges it passes
  k.box(H.block(100, 96, 14, 14, -1, 30, 'stone'), H.block(100, 96, 15, 15, 30, 30.6, 'roof'), H.block(100, 96, 3, 3, 30.6, 33, 'stone'), H.block(100, 113, 8, 6, 4.5, 6.5, 'wood'), H.block(97, 115, 0.6, 0.6, -1, 4.5, 'wood'), H.block(103, 115, 0.6, 0.6, -1, 4.5, 'wood'));
  k.add({ t: 'spring', x: 100, z: 118.6, skin: 'awning', power: 22 }, H.plat(100, 16, 107.6, 3.6, 2.8, { skin: 'metal', h: 0.5, move: { circle: 9, plane: 'xy', period: 22, phase: 0.75 } }), { t: 'wheel', x: 100, y: 16, z: 103.6, r: 9.6, w: 0.5, period: 22, phase: 0.75 });
  k.box(H.block(90, 104.5, 7, 3, 15.2, 16, 'stone'), H.block(110, 104.5, 7, 3, 15.2, 16, 'stone'), H.block(100, 104.5, 7, 3, 24.2, 25, 'stone'));
  k.add(H.dragon('e3', 88.6, 104.5, 'cage', { y: 16 }), H.ironchest(111.6, 104.5, [10, 10, 25], -1.57, { y: 16 }), H.secret('three', 111.6, 104.5, 2.6, { y: 16 }), H.part('numerals', 98.4, 104.5, 'gear', { y: 25 }), H.gem(100, 113, 5, 7.15));
  k.add({ t: 'spring', x: 101.8, z: 104.4, skin: 'awning', power: 22, y: 25 }, H.ironchest(100, 92, [25, 25, 25], 0, { y: 30.6 }), H.secret('rooftop', 100, 92, 3.4, { y: 30.6 }), H.gem(96, 98, 25, 31.25), ...H.arc(106, 31, 92, 128, 2, 66, 5, 2, 1));
  // the four squares
  k.add(H.lantern(...k.P('sqSE', 340, 8), 0), H.bell(...k.P('sqSE', 220, 8), { m: 'quarters' }), H.part('numerals', 140, 138, 'gear'), H.barrel(130, 138, [5, 5]), H.steel(142, 126));
  k.camp('sqSE', [['brute', 1], ['shield', 2]], { r: 4.2, ang: 90, rad: 3 });
  k.add(H.bell(...k.P('sqNE', 140, 8), { m: 'quarters' }), H.elder(142, 54, 'Wooden masks burn. Iron shields break. A clock... a clock you just have to wait for.'), ...H.camp(132, 56, [['masker', 2], ['spitter', 1]], { r: 3.4 }), H.part('numerals', 140, 66, 'gear'), H.hay(128, 66), H.crate(142, 60, [5, 5]));
  k.add(H.bell(...k.P('sqNW', 40, 8), { m: 'quarters' }), ...H.camp(60, 64, [['spiked', 2], ['stroller', 1]], { r: 3.4 }), H.barrel(70, 54), H.steel(58, 54, [5, 10]));
  k.room(64, 51.4, 5, 4, 's', 'flame')(H.part('numerals', 64, 51, 'gear'), H.steel(65.6, 52, [10, 10]), H.secret('workshop', 64, 51.4, 2.4));
  k.add(H.elder(170, 102, 'Time and tide, little dragon. You are right on time.'), H.enemy('totem', 178, 92, 0), H.nest(168, 90), { t: 'exit', x: 174, z: 96 });
  k.add({ t: 'sunstone', id: 0, x: 62, z: 134, h: 1.3, wait: 'mission:quarters' }, H.chest(66, 128, [25, 25, 10, 10], 0.6, { wait: 'mission:numerals' }));
  // a lever at the top of the tower that drops a rope lift by the balcony (shortcut)
  k.add(H.lever(104, 100, 'lift', { y: 30.6 }), H.vent(92, 116, 30, { wait: 'lift', shortcut: true, r: 2.2 }));
  k.corners([[26, 30], [176, 172], [176, 30]], [['stroller', 2], ['masker', 1]]);
  k.moths([[64, 130], [136, 130], [136, 62], [64, 62], [172, 98], [100, 124]], [[30, 150], [100, 70], [120, 132]]);
});

// ---------------------------------------------------------------- Bazaar Maze: a road of lanterns
export const e4_bazaar = level({
  ...W, id: 'e4_bazaar', name: 'Bazaar Maze', seed: 504,
  premise: 'The night bazaar is split by a foggy canal. Each lantern you light sets a row of paper lamps floating across it.',
  signature: { key: 'lanternroute', text: 'Light a paper lantern and a path of floating lamps appears over the water.' },
  landmark: { name: 'the spice tower', x: 172, y: 22, z: 93 },
  low: { h: 1.0, amp: 0.25, scale: 0.05 }, liquid: { kind: 'water', y: -0.4 },
  // a canal with a round basin in the middle, and an islet in the basin
  shape(x, z, h) { const di = Math.hypot(x - 100, z - 102), sm = (v) => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q); }; const d = Math.min(Math.abs(x - 100) - 6, di - 15); return h + (-3.2 - h) * (1 - sm(d / 1.5)) * sm((di - 4.6) / 1.2); },
  nodes: {
    start: { x: 30, z: 66, r: 10, h: 1 }, bazNW: { x: 64, z: 70, r: 12, h: 1 }, bazSW: { x: 64, z: 134, r: 12, h: 1 }, bazNE: { x: 136, z: 70, r: 12, h: 1 }, bazSE: { x: 136, z: 134, r: 12, h: 1 },
    exitSq: { x: 172, z: 100, r: 13, h: 2, noFill: true }, islet: { x: 100, z: 102, r: 4.5, h: 1, bump: 0, noFill: true },
  },
  links: [
    { a: 'start', b: 'bazNW', type: 'ramp', w: 6 }, { a: 'bazNW', b: 'bazSW', type: 'ramp', w: 6 }, { a: 'bazNW', b: 'bazNE', type: 'walk' }, { a: 'bazSW', b: 'bazSE', type: 'walk' },
    { a: 'bazNE', b: 'bazSE', type: 'ramp', w: 6 }, { a: 'bazNE', b: 'exitSq', type: 'ramp', w: 6 }, { a: 'bazSE', b: 'exitSq', type: 'ramp', w: 6 },     // loops: two crossings, two roads to the tower
    { a: 'bazSW', b: 'islet', type: 'walk' },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 66, 13], [100, 100, 12], [172, 96, 15], [64, 143, 7]],
  missions: [
    { id: 'lanterns', kind: 'beacons', title: 'Light the bazaar', goal: 'Light all five paper lanterns', reward: 'A row of lamps to the island!', thanks: 'The bazaar is open!' },
    { id: 'gang', kind: 'camp', title: 'Lamp bandits', goal: 'Run the masked gang out of the south bazaar', reward: 'A Sunstone!', thanks: 'Trade can start again.' },
  ],
}, (k, H) => {
  k.teach(28, 70);
  const lamp = (x, z, group) => H.brazier(x, z, group, { skin: 'lantern', m: 'lanterns' });
  k.add(H.lantern(...k.P('bazNW', 180, 8), Math.PI / 2), H.elder(60, 78, 'Every paper lantern lights a road. Light one and watch where the lamps float.'), H.giver('lanterns', 68, 78), lamp(...k.P('bazNW', 330, 9), 'L1'), ...H.camp(60, 64, [['masker', 2]], { r: 3 }), H.barrel(70, 62), H.crate(58, 76, [5, 5]));
  // market stalls: low roofs you can hop along
  for (const [x, z] of [[52, 96], [74, 100], [52, 112], [126, 96], [148, 100], [126, 112]]) k.box(H.block(x, z, 7, 5, -1, 3.2, 'wood'), H.block(x, z, 8, 6, 3.2, 3.6, 'awning'), H.block(x, z + 4, 2.2, 2, -1, 2.3, 'wood'));
  k.add(H.gem(52, 96, 5, 4.25), H.gem(74, 100, 5, 4.25), H.gem(126, 96, 5, 4.25), H.gem(148, 100, 10, 4.25));
  // the two lamp roads over the canal
  k.span('bazNW', 'bazNE', { y: 1, w: 3.6, wait: 'L1', skin: 'light', th: 0.5, pads: true });
  k.add(lamp(...k.P('bazSW', 30, 9), 'L2'), H.giver('gang', 58, 128));
  k.span('bazSW', 'bazSE', { y: 1, w: 3.6, wait: 'L2', skin: 'light', th: 0.5, pads: true });
  k.camp('bazSW', [['masker', 3], ['brute', 1]], { r: 4.2, m: 'gang', ang: 180, rad: 3 });
  k.add({ t: 'sunstone', id: 0, x: 62, z: 138, h: 1.3, wait: 'mission:gang' }, H.hay(70, 142), H.steel(58, 140, [5, 10]));
  k.room(64, 143.4, 5, 4, 'n', 'flame')(H.ironchest(64, 144, [10, 10, 25], Math.PI), H.secret('spicestore', 64, 143.4, 2.4));
  // the far bank: three more lanterns
  k.add(H.lantern(...k.P('bazNE', 100, 9), 0), lamp(...k.P('bazNE', 200, 9), null), ...H.camp(140, 64, [['shield', 2], ['spitter', 1]], { r: 3.4 }), H.barrel(130, 62, [5, 5]), H.steel(142, 76));
  k.add(lamp(...k.P('bazSE', 150, 9), null), H.elder(142, 140, 'Light them all, and the lamps will show you somewhere no stall-keeper has ever been.'), ...H.camp(132, 138, [['spiked', 2], ['stroller', 1]], { r: 3.4 }), H.crate(142, 128, [5, 5]), H.hay(130, 128));
  k.room(136, 143.4, 5, 4, 'n', 'charge')(H.steel(136, 144, [10, 10]), H.steel(137.6, 143, [10, 5]), H.secret('lockup', 136, 143.4, 2.4));
  // the island in the canal: only when every lantern burns
  for (const q of [16, 13, 10, 7]) k.add(H.plat(100 - 0.747 * q, 1, 102 + 0.664 * q, 3.3, 3.3, { wait: 'mission:lanterns', skin: 'light', h: 0.5 }));
  k.add(H.dragon('e4', 100, 102.6, 'cage'), H.gem(101.6, 100.6, 25));
  // the spice tower and the way out
  k.box(H.tower(172, 93, 6, 2, 20, 'brick', { start: 1 }), H.block(172, 93, 3, 3, 20, 22, 'brick'));
  k.add(lamp(...k.P('exitSq', 200, 10), null), H.elder(166, 108, 'A lamp, a road. A locked box, a charge. You have the knack of this town.'), H.enemy('totem', 180, 106, 0), H.enemy('masker', 164, 98, 4), H.enemy('shield', 180, 96, 4), { t: 'exit', x: 172, z: 110 });
  k.cache('spicetop', 174.2, 95.2, 'ironchest', [10, 25, 25]);
  k.add(H.lever(178, 102, 'ferry'), H.plat(100, 1, 150, 4.4, 4.4, { wait: 'ferry', skin: 'wood', shortcut: true, h: 0.8, move: { amp: [5.6, 0, 0], period: 9 } }));
  k.corners([[26, 172], [176, 172], [176, 30]], [['stroller', 2], ['masker', 1]]);
  k.moths([[64, 70], [64, 132], [136, 70], [136, 132], [170, 104], [100, 102]], [[30, 66], [84, 70], [84, 134]]);
});
