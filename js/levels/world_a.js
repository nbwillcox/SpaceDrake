// Mossgate Meadows: four hand-built levels. The realm's own words: rope bridges, beacons that wake each other, a great
// millwheel to ride, and an anvil on a rope. Each is a valley with walls too steep to climb; DESIGN.md section 18 has the rules.
import { level, FILL, VALLEY } from './kit.js';

const TREES = [
  { k: 'tree', n: 60, where: 'any', solid: 0.7, spacing: 7, maxSlope: 0.24 }, { k: 'roundtree', n: 40, where: 'any', solid: 0.7, spacing: 7, maxSlope: 0.24 }, { k: 'rock', n: 34, where: 'any', solid: 0.9, spacing: 7 },
  { k: 'flower', n: 200, where: 'any', s0: 0.8, s1: 1.4 }, { k: 'tuft', n: 260, where: 'any', s0: 0.8, s1: 1.5 },
];
const W = { world: 'mossgate', fill: FILL, scatter: TREES, low: VALLEY };
const smooth = (t) => { const q = Math.min(1, Math.max(0, t)); return q * q * (3 - 2 * q); };

// ---------------------------------------------------------------- Brookside: burn the rope, and the bridge comes down
// Shape: a horseshoe. Up the west side, over the brook, round by the old watchtower, and back over the gorge high above.
const riverX = (z) => 101 + Math.sin(z * 0.045) * 2;
export const m1_brookside = level({
  ...W, id: 'm1_brookside', name: 'Brookside', seed: 11, music: 'meadow',
  theme: { grass: 0x58c76a, grass2: 0x7ad98a, rock: 0x9aa2b5, sand: 0xe6d79b, sandBelow: -0.3, sky: [0x3b8fff, 0xbfeaff], fog: 0xc4ecff, fogNear: 80, fogFar: 215, water: 0x3fb8ff, palette: { leaf: 0x2fae5a, leaf2: 0x46c870, trunk: 0x8a5a33 } },
  premise: 'Both bridges over the brook are pulled up, and the way home is on the other side.',
  signature: { key: 'drawbridge', text: 'A bridge hangs on its rope. Burn the rope and it drops.' },
  landmark: { name: 'the old watchtower', x: 118.5, y: 15, z: 64, from: [85.5, 101] },
  liquid: { kind: 'water', y: -0.4 },
  shape(x, z, h) { return -3.2 + (h + 3.2) * smooth((Math.abs(x - riverX(z)) - 11) / 1.8); },
  nodes: {
    start: { x: 36, z: 168, r: 12, h: 1 }, mead: { x: 36, z: 118, r: 13, h: 1.2 }, fold: { x: 66, z: 152, r: 11, h: 1.2 }, bankW: { x: 76, z: 110, r: 11, h: 1.2 },
    bankE: { x: 125, z: 110, r: 10, h: 1.2 }, yard: { x: 164, z: 110, r: 13, h: 1.8 }, tower: { x: 129, z: 62, r: 13, h: 5, noFill: true }, high: { x: 76, z: 62, r: 11, h: 13.6 }, glade: { x: 34, z: 62, r: 12, h: 15, noFill: true },
  },
  links: [
    { a: 'start', b: 'mead', type: 'ramp', w: 6 }, { a: 'mead', b: 'bankW', type: 'ramp', w: 6 }, { a: 'mead', b: 'fold', type: 'ramp', w: 5 }, { a: 'fold', b: 'bankW', type: 'ramp', w: 5 },   // loop: by the sheepfold
    { a: 'bankW', b: 'bankE', type: 'walk', needs: 'draw' }, { a: 'bankE', b: 'yard', type: 'ramp', w: 6 }, { a: 'yard', b: 'tower', type: 'ramp', w: 6 },
    { a: 'tower', b: 'high', type: 'gap', solve: true, needs: 'log' }, { a: 'high', b: 'glade', type: 'ramp', w: 6 }, { a: 'high', b: 'bankW', type: 'ramp', w: 5 },                                   // loop: the way back down
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[36, 168, 12], [121, 62, 10], [66, 159, 6]],
  missions: [{ id: 'herd', kind: 'herd', title: 'Woolly roundup', goal: 'Shoo the four lost Woolies into the fold', reward: 'A Sunstone!', thanks: 'All four safe in the fold. Thank you!' }],
}, (k, H) => {
  // the one rule of the game, told once: here
  k.teach(38, 160, 0, -1);
  k.arch('start', 'mead', { by: 'flame', f: 0.55, h: 6 });
  k.camp0('mead', 90, 10, Math.PI).add(H.elder(29, 112, 'Thorns are wood, and so is rope. If it burns, it is in your way for no longer than you like.'), ...H.camp(40, 112, [['hopper', 2]], { r: 3, classic: true }), H.hay(27, 124), H.barrel(45, 125), H.crate(31, 107));
  // the fold: four woolies, and a store behind an iron door
  k.add(H.pen('herd', 68, 152, 5, -0.8), H.giver('herd', 60, 145), H.wooly('herd', 62, 160), H.wooly('herd', 75, 146), H.wooly('herd', 56, 154), H.wooly('herd', 47, 128), { t: 'sunstone', id: 0, x: 61, z: 148.5, h: 1.3, wait: 'mission:herd' });
  k.room(66, 160.4, 5, 4, 'n', 'charge')(H.ironchest(66, 161, [10, 10, 25], Math.PI), H.secret('fold', 66, 160.4, 2.4));
  // first bridge: the rope is tied right beside it
  k.camp0('bankW', 180, 8, Math.PI / 2).add(H.rope(84.4, 114.6, 'draw', { dx: 1, dz: -0.3, len: 5 }), H.plat(101, 1.26, 110, 31, 4.4, { wait: 'draw', skin: 'wood' }), H.enemy('stroller', 78, 118, 4), H.enemy('stroller', 74, 102, 4), H.steel(70, 117, [5, 5]));
  k.box([87.6, 114.4].map((x) => [107.2, 112.8].map((z) => H.block(x, z, 0.7, 0.7, -1, 4.8, 'wood'))).flat());
  // the far bank, an iron door, and the yard behind it
  k.camp0('bankE', 200, 6, -Math.PI / 2).add(H.barrel(129, 116, [2, 5]), H.crate(121, 117));
  k.arch('bankE', 'yard', { by: 'charge', f: 0.45, h: 6 });
  k.camp([166, 112], [['brute', 1], ['stroller', 2], ['shield', 1]], { r: 4.2, prize: 'ironchest' }).add(H.enemy('totem', 172, 103, 0), H.hay(156, 117), H.steel(171, 119, [5, 10]), H.crate(160, 101, [5, 5]), H.thicket(174, 113, 3.4, 4, { h: 2.4 }), H.steel(174, 113, [10, 10]), H.secret('nook', 174, 113, 2.4));
  // the watchtower: the second rope is tied at the very top, and that is where its bridge starts
  k.box(H.tower(121, 62, 7, 5, 13.8, 'stone', { start: 1 }));
  k.camp0('tower', 60, 10, 0).add(H.enemy('spiked', 134, 56, 4), H.enemy('spiked', 133, 69, 4, { classic: true }), H.enemy('totem', 138, 63, 0), H.enemy('spitter', 129, 52.6, 0), H.barrel(136, 71), H.dragon('m1', 127.4, 52, 'bramble'));
  k.add(H.elder(122.6, 64, 'All this way up for one piece of rope? Look where it leads.', 0, 0), H.rope(119, 59.8, 'log', { y: 13.8, dx: -1, dz: 0.2, len: 4 }), H.ironchest(123.2, 60, [10, 10, 25], 0.5, { y: 13.8 }), H.secret('towertop', 123.2, 60, 2.4, { y: 13.8 }), H.plat(102.4, 13.7, 62, 31, 4, { wait: 'log', skin: 'wood' }));
  k.E.find((e) => e.t === 'elder' && e.x === 122.6).y = 13.8;
  // a stone pillar in the brook, one glide from the tower hill
  k.box(H.block(105, 82, 4, 4, -4, 2, 'moss')).add(H.gem(105, 82, 25, 2.65), H.secret('pillar', 105, 82, 2.4, { y: 2 }), ...H.arc(116, 5, 72, 105, 2, 82, 2, 2, 0.5));
  // high over the gorge: both doors, one after the other, then home
  k.camp0('high', 0, 8, -Math.PI / 2).add(...H.camp(72, 66, [['shield', 2], ['spiked', 1]], { r: 3 }), H.crate(80, 55, [5, 5]), H.steel(70, 55, [5, 10]), H.lever(79, 69.5, 'back'));
  k.arch('high', 'glade', { by: 'flame', f: 0.3, h: 7 }).arch('high', 'glade', { by: 'charge', f: 0.75, h: 7 });
  k.arch('high', 'bankW', { group: 'back', f: 0.3, h: 7, shortcut: true });
  k.add(H.elder(29, 57, 'Fire for wood, horns for metal. You will never meet a door that needs more than that and a little thought.'), H.chest(28, 67, [5, 10, 10], 0.6), { t: 'exit', x: 32, z: 62 });
  k.moths([[40, 118], [70, 150], [78, 108], [164, 106], [132, 64], [74, 60]], [[36, 160], [122, 110], [36, 66]]);
});

// ---------------------------------------------------------------- Standing Stones: the stones wake each other
// Shape: a wheel. Everything turns about the stone circle: two side valleys, the sky above it, and the sanctum last.
export const m2_stones = level({
  ...W, id: 'm2_stones', name: 'Standing Stones', seed: 23, music: 'mist',
  theme: { grass: 0x4fb78a, grass2: 0x72cfa4, rock: 0x8f8cae, sand: 0xd7cfae, sandBelow: -0.3, sky: [0x5a74ff, 0xd8c8ff], fog: 0xcfc4ff, fogNear: 55, fogFar: 175, water: 0x5aa7ff, hemiSky: 0xe8e0ff, hemiGround: 0x6a7a8a, palette: { leaf: 0x2a9a76, leaf2: 0x3cb88f, trunk: 0x6f5a48, crystal: 0xa7e8ff, crystal2: 0xd0a8ff, stone: 0xb7b4cc, stone2: 0xd0cde2 } },
  premise: 'Three beacons once kept the sanctum open. All three are cold.',
  signature: { key: 'beacons', text: 'Light a beacon and follow its runes: each one wakes something.' },
  landmark: { name: 'the Needle', x: 110, y: 23, z: 105, from: 'circle' },
  nodes: {
    start: { x: 100, z: 172, r: 11, h: 1 }, circle: { x: 100, z: 116, r: 20, h: 3, noFill: true }, east: { x: 156, z: 116, r: 14, h: 5 }, west: { x: 44, z: 116, r: 14, h: 3 },
    ne: { x: 156, z: 64, r: 11, h: 7 }, nw: { x: 44, z: 64, r: 11, h: 7 }, sanctum: { x: 100, z: 64, r: 13, h: 8, noFill: true }, hollow: { x: 100, z: 28, r: 9, h: 10, noFill: true },
  },
  links: [
    { a: 'start', b: 'circle', type: 'ramp', w: 7 }, { a: 'circle', b: 'east', type: 'ramp', w: 6 }, { a: 'circle', b: 'west', type: 'ramp', w: 6 }, { a: 'circle', b: 'sanctum', type: 'ramp', w: 6 },
    { a: 'east', b: 'ne', type: 'ramp', w: 5 }, { a: 'ne', b: 'sanctum', type: 'ramp', w: 5 }, { a: 'west', b: 'nw', type: 'ramp', w: 5 }, { a: 'nw', b: 'sanctum', type: 'ramp', w: 5 },   // two loops, opened from inside the sanctum
    { a: 'sanctum', b: 'hollow', type: 'ramp', w: 6 },
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[100, 172, 11], [110, 106, 9], [44, 108, 8], [156, 122, 6]],
  missions: [{ id: 'thief', kind: 'chase', title: 'Stop, thief!', goal: 'Catch the Pilferling that took the Sunstone', reward: 'A Sunstone!', thanks: 'You got it back!' }],
}, (k, H) => {
  k.add(H.sign(95, 164, 'Three cold beacons, one shut gate. The stones wake each other, if somebody starts them off.'), ...H.trail(100, 160, 100, 146, 4), H.barrel(103, 150), H.crate(97, 148));
  // the circle: the Needle in the middle, with the third beacon and Nimbus on top. The updraft sleeps until two beacons burn
  k.camp0('circle', 100, 16, Math.PI).box(H.block(110, 105, 6, 6, 1, 15, 'stone')).add(H.vent(110, 111.6, 15.5, { wait: 'song', r: 2.4 }), H.elder(90, 126, 'Two beacons are down here, one is up there. Find what each of them wakes.'), ...H.camp(88, 104, [['stroller', 3]], { r: 3.4 }), ...H.camp(90, 104, [['hopper', 2], ['spiked', 1]], { r: 5.2, turn: 1, classic: true }), H.crate(112, 128), H.barrel(86, 116, [5, 5]));
  k.add(H.brazier(108.6, 103.4, 'gate', { y: 15 }), H.dragon('m2', 111.4, 106.4, 'cage', { y: 15 }), H.gem(108.4, 107, 25, 15.65), ...H.arc(110, 6, 112, 110, 15, 107, 3, 5, 2));
  // east: thorns across the way, and the first beacon up on a stack of stones
  k.arch('circle', 'east', { by: 'flame', h: 6 }).camp0('east', 180, 11, 0);
  k.box(H.stairs(163, 126, 157, 126, 5, 7.4, 3), H.block(154, 126, 4, 4, 4, 8.6, 'moss'), H.block(154, 131, 4, 4, 4, 10, 'moss')).add(H.brazier(154, 131.4, 'song', { y: 10 }), ...H.camp(158, 110, [['spiked', 2], ['totem', 1]], { r: 3.6 }), H.hay(147, 109), H.barrel(166, 116, [5, 10]), H.crate(149, 122, [5, 5]));
  // west: an iron door, a lever, and an updraft to the second beacon's ledge
  k.arch('circle', 'west', { by: 'charge', h: 6 }).camp0('west', 0, 11, 0);
  k.box(H.block(38, 107, 9, 7, 1, 10.5, 'stone')).add(H.lever(52, 124, 'breeze'), H.vent(46, 109, 11, { wait: 'breeze', r: 2.2 }), H.brazier(37, 106, 'song', { y: 10.5 }), H.gem(40.6, 105, 10, 11.15), ...H.camp(42, 122, [['shield', 2], ['stroller', 1]], { r: 3.6 }), H.steel(34, 118, [5, 10]), H.elder(35, 126, 'Metal levers want a good hard shove. Then listen for the wind.'));
  // the two upper valleys: a thief with a Sunstone, and an old vault
  k.add(H.giver('thief', 150, 58), { t: 'thief', x: 158, z: 66, patrol: 9, sunstone: 0, m: 'thief' }, H.enemy('stroller', 162, 60, 4), H.steel(163, 70, [5, 10]), H.thicket(162.4, 57.4, 3.6, 3.6, { h: 2.4 }), H.steel(162.4, 57.4, [10, 10]), H.secret('briar', 162.4, 57.4, 2.6));
  k.room(37.4, 60, 4, 5, 'e', 'charge')(H.ironchest(37, 60, [10, 10, 25], 1.57), H.steel(37, 62, [5, 10]), H.secret('vault', 37.4, 60, 2.4)).add(...H.camp(47, 66, [['shield', 1], ['hopper', 2]], { r: 3 }), H.barrel(50, 58));
  // the sanctum: the last beacon opens it; its levers open the two side ways home
  k.arch('circle', 'sanctum', { group: 'gate', f: 0.55, h: 16, wing: 10 }).add(H.crate(97, 91, [5, 5]), H.steel(103, 91, [5, 5]), H.barrel(103, 45, [5, 5]));
  k.camp0('sanctum', 90, 10, Math.PI).add(H.chest(100, 62, [25, 25, 10], 0, { fires: 'ambush' }), ...H.camp(100, 62, [['stroller', 2], ['shield', 1]], { r: 5, wait: 'ambush' }), H.lever(108.5, 70, 'eastway'), H.lever(91.5, 70, 'westway'), H.crate(93, 57, [5, 5]), H.steel(107, 57, [5, 5]));
  k.arch('ne', 'sanctum', { group: 'eastway', h: 9, shortcut: true }).arch('nw', 'sanctum', { group: 'westway', h: 9, shortcut: true });
  k.cache('behind', 100, 77.6, 'ironchest', [10, 25], { yaw: 0 }).box(H.block(96.6, 75.6, 1.4, 2.4, 6, 11, 'stone'), H.block(103.4, 75.6, 1.4, 2.4, 6, 11, 'stone'));
  k.add(H.elder(94, 26, 'You woke the stones. Every beacon had its own trail: that is how to read a puzzle.'), H.enemy('totem', 106, 33, 0), { t: 'exit', x: 100, z: 27 });
  k.moths([[108, 124], [156, 112], [44, 120], [156, 66], [46, 60], [100, 68]], [[100, 170], [92, 120], [100, 34]]);
}, );
m2_stones.decor = (c) => { const o = [], ring = (id, n, r, s, skip = () => false) => { const q = c.node(id); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / n; if (skip(a)) continue; o.push({ k: 'pillar', x: q.x + Math.cos(a) * r, z: q.z + Math.sin(a) * r, s, ry: a, solid: 1.0, solidH: 3 }); } }; ring('circle', 12, 17, 1.2); ring('sanctum', 8, 11, 1.4); return o; };

// ---------------------------------------------------------------- Clockwork Mill: put the wheel back together and ride it
// Shape: a ring round the mill pond, then straight up. Three cogs in three corners; the wheel is the only way to the cliff.
const WX = 109, WY = 7, WZ = 56, WR = 5.8;
export const m3_mill = level({
  ...W, id: 'm3_mill', name: 'Clockwork Mill', seed: 37, music: 'mill',
  theme: { grass: 0x86c75a, grass2: 0xa6da6e, rock: 0xb09a88, sand: 0xe8d9a4, sandBelow: -0.2, sky: [0x5e9bff, 0xffe6bd], fog: 0xffe9c9, fogNear: 80, fogFar: 215, water: 0x4ab0e8, hemiSky: 0xfff0d8, hemiGround: 0x8a7a5a, sun: 0xffd9a0, palette: { leaf: 0x4e9a3a, leaf2: 0x6fb44a, trunk: 0x7a5a3a } },
  premise: 'The great wheel has lost three cogs, and nothing else goes up to the cliff road.',
  signature: { key: 'millwheel', text: 'Bring back the cogs, step onto a paddle and ride the wheel up.' },
  landmark: { name: 'the millwheel', x: WX, y: WY + WR + 5, z: WZ, from: [112, 72] },
  liquid: { kind: 'water', y: -0.4 },
  // the pond, with an islet in the middle
  shape(x, z, h) { const d = Math.hypot(x - 100, z - 106); return d < 6.5 ? h : -3.2 + (h + 3.2) * Math.max(smooth((d - 27.5) / 2), 1 - smooth((d - 6.5) / 1.6)); },
  nodes: {
    start: { x: 34, z: 156, r: 11, h: 1 }, west: { x: 54, z: 100, r: 12.5, h: 1 }, south: { x: 100, z: 158, r: 13, h: 1 }, east: { x: 146, z: 100, r: 12.5, h: 1 }, mill: { x: 100, z: 63, w: 34, d: 26, h: 1.4, noFill: true },
    islet: { x: 100, z: 106, r: 5.5, h: 1, edge: 1.2, noFill: true }, cliff: { x: 98, z: 27, r: 10, h: 12.6 }, exitPad: { x: 50, z: 27, r: 11, h: 14, noFill: true }, lane: { x: 164, z: 158, r: 11, h: 1.5 },
  },
  links: [
    { a: 'start', b: 'west', type: 'ramp', w: 6 }, { a: 'start', b: 'south', type: 'ramp', w: 6 }, { a: 'west', b: 'mill', type: 'ramp', w: 6 }, { a: 'east', b: 'mill', type: 'ramp', w: 6 },
    { a: 'west', b: 'islet', type: 'ferry', w: 4.2, period: 10 }, { a: 'islet', b: 'east', type: 'ferry', w: 4.2, period: 12 },     // loop: straight over the pond by raft
    { a: 'south', b: 'lane', type: 'ramp', w: 5 }, { a: 'south', b: 'east', type: 'ramp', w: 5 },                                    // loop: round by the south meadow
    { a: 'mill', b: 'cliff', type: 'cliff', w: 9 }, { a: 'cliff', b: 'exitPad', type: 'ramp', w: 6 },
  ],
  spawn: 'start', spawnYaw: Math.PI * 0.82, clear: [[34, 156, 11], [103, 56, 17], [164, 166, 6]],
  missions: [
    { id: 'cogs', kind: 'collect', title: 'Three cogs', goal: 'Bring back the three brass cogs and the wheel will turn', reward: 'The great wheel turns!', thanks: 'Listen to her run! Hop on a paddle.' },
    { id: 'toy', kind: 'collect', title: "Cog's ball", goal: 'Find the toy ball for the little dragon hiding by the mill', reward: 'Cog comes out to play!', thanks: 'He has not let go of it since.' },
  ],
}, (k, H) => {
  k.add(H.sign(40, 148, 'The wheel is stuck fast. Three cogs fell out: one in the thorns, one on the pond, one locked up in the lane.'), ...H.trail(38, 146, 48, 124, 4));
  // west shore: the first cog, in the thorns; the raft pier
  k.camp0('west', 150, 10, Math.PI / 2).add(H.giver('cogs', 60, 92), H.thicket(46, 94, 4.6, 4.6, { h: 2.4, gems: [5] }), H.part('cogs', 46, 94), ...H.camp(57, 106, [['spiked', 2], ['hopper', 1]], { r: 3 }), H.hay(53, 89), H.barrel(64, 104), H.crate(51, 110));
  // the islet: the second cog, and two rafts that never meet
  k.add(H.part('cogs', 100, 107), H.gem(98, 103.4, 10), H.elder(62, 99, 'A raft will not wait. Step on as it touches the bank, and step off the same way.'));
  // the south meadow and the lane: a camp, the toy, and the third cog behind a door of each kind
  k.camp0('south', 270, 10, 0).camp([102, 162], [['brute', 1], ['stroller', 2]], { r: 4, prize: 'ironchest' }).add(H.thicket(90, 165, 4, 4, { h: 2.2 }), H.part('toy', 90, 165, 'toy'), H.secret('ball', 90, 165, 2.8), H.hay(110, 151), H.barrel(92, 151, [5, 5]));
  k.arch('south', 'lane', { by: 'charge', f: 0.5, h: 6 });
  k.camp0('lane', 250, 8, 0).add(...H.camp(168, 154, [['shield', 2], ['totem', 1]], { r: 3.4 }), H.steel(156, 163, [5, 10])).room(164, 166.4, 5, 4, 'n', 'flame')(H.part('cogs', 163, 167), H.barrel(165.6, 167, [5, 5]), H.secret('locker', 164, 166.4, 2.4));
  // east shore
  k.camp0('east', 60, 10, 0).add(...H.camp(148, 95, [['stroller', 2], ['shield', 1]], { r: 3.4 }), H.crate(138, 92, [5, 5]), H.steel(156, 104), H.hay(140, 109));
  // the mill: a tower with a loft on top, the wheel beside it (still, until all the cogs are in), and a ledge half way round
  k.box(H.block(97.6, 56, 14.6, 8.2, 0, 11.2, 'brick'), H.block(97.6, 56, 15.6, 9, 11.2, 12.6, 'wood'), H.block(97.6, 56, 15.2, 8.8, 5.2, 5.8, 'wood'), H.block(97.6, 60.4, 3.2, 0.8, 0, 4, 'wood'), H.block(97.6, 46.6, 4.4, 10.4, 11.6, 12.6, 'wood'), H.block(118.6, WZ, 5.6, 5.2, 6, 6.9, 'wood'), H.block(120.8, WZ, 0.9, 0.9, 0, 6, 'wood'), H.block(WX, WZ - 3.6, 0.8, 0.8, 0, WY, 'wood'), H.block(WX, WZ + 3.6, 0.8, 0.8, 0, WY, 'wood'));
  for (const ph of [0, 0.25, 0.5, 0.75]) k.add(H.plat(WX, WY + 0.25, WZ, 3.6, 5, { h: 0.5, skin: 'wood', wait: 'mission:cogs', move: { circle: WR, plane: 'xy', period: 18, phase: ph } }));
  k.add({ t: 'wheel', x: WX, y: WY, z: WZ, r: WR + 0.3, w: 5.4, period: 18, wait: 'mission:cogs' }, H.giver('toy', 89, 66), H.dragon('m3', 110, 67, 'free', { wait: 'mission:toy' }), H.enemy('spitter', 91, 49.6, 0), H.enemy('stroller', 104, 68, 4), H.crate(112, 66), H.barrel(87.6, 57, [5, 5]));
  // half way up there is a rope: it holds the gate on the cliff road
  k.camp0('mill', 100, 13, 0).add(H.rope(117, 54.3, 'cliffgate', { y: 6.9, dx: 0, dz: -1, len: 3 }), H.gem(117.4, 57.4, 10, 7.55), { ...H.elder(94, 58, 'The wheel goes all the way round. So can you: there is more than one place to step off.'), y: 12.6 }, H.steel(101, 54, [10, 5], { y: 12.6 }));
  k.add(H.ironchest(92, 53.4, [10, 25], 0, { y: 12.6 }), H.secret('loft', 92, 53.4, 2.2, { y: 12.6 }));
  k.camp0('cliff', 60, 7.5, 0).add(...H.camp(101, 23, [['shield', 2], ['spiked', 1]], { r: 2.6 }), H.lever(105, 28, 'hoist'));
  k.arch('cliff', 'exitPad', { group: 'cliffgate', f: 0.12, h: 8 });
  k.lift(87, 47, 1.4, 12.6, { wait: 'hoist', shortcut: true, period: 9 });
  k.add(H.elder(45, 22, 'Wood to burn, metal to ram, and a wheel to wait for. That is a good day at the mill.'), H.enemy('totem', 56, 20, 0), H.nest(44, 35), H.chest(42, 28, [10, 10, 25], 1.57), { t: 'exit', x: 49, z: 27 });
  k.moths([[54, 104], [100, 156], [146, 98], [100, 68], [166, 160], [96, 26]], [[36, 154], [100, 109], [54, 31]]);
});

// ---------------------------------------------------------------- Old Quarry: drop the anvil on it
// Shape: a corkscrew. The way out is under a stone lid on the quarry floor; the rope that holds the anvil over it is three
// terraces up. Down first, then all the way round and up, then straight back down the hole.
const PIT = [110, 110];
export const m4_quarry = level({
  ...W, id: 'm4_quarry', name: 'Old Quarry', seed: 41, music: 'quarry',
  theme: { grass: 0x78b95a, grass2: 0x93cc6c, rock: 0xb8a59a, sand: 0xe3cf9c, sandBelow: -0.2, sky: [0x5f93ff, 0xf3d9c0], fog: 0xf0d8c4, fogNear: 70, fogFar: 200, water: 0x4aa8d8, hemiSky: 0xffe8d8, hemiGround: 0x8a6a5a, sun: 0xffc890, palette: { leaf: 0x4a9a3a, leaf2: 0x66b24a, trunk: 0x7a5a3a, rock: 0xb8a59a, rock2: 0xd0bdb0, crystal: 0xffa8c8, crystal2: 0xffd0a8 } },
  scatter: TREES.map((q) => (q.k === 'rock' ? { ...q, n: 80, spacing: 5, s1: 1.8 } : q.k === 'flower' ? { ...q, n: 60 } : q)),
  premise: 'The mine is sealed with a slab of stone, and the old crane still holds its anvil right over it.',
  signature: { key: 'weight', text: "Burn the crane's rope: the anvil drops through whatever is under it." },
  landmark: { name: 'the hanging anvil', x: PIT[0], y: 6.5, z: PIT[1], from: 'floor' },
  low: { ...VALLEY, h: 6 },
  nodes: {
    start: { x: 36, z: 42, r: 11, h: 11 }, camp: { x: 40, z: 116, r: 13, h: 1 }, floor: { x: 100, z: 122, r: 22, h: 0, bump: 0.08, noFill: true }, t1: { x: 162, z: 122, r: 12, h: 6 }, t2: { x: 162, z: 66, r: 12, h: 11.5 },
    crane: { x: 100, z: 66, r: 13, h: 12, noFill: true }, mine: { x: PIT[0], z: PIT[1], r: 4, h: -7, edge: 0.9, bump: 0, hole: true, noFill: true },
  },
  links: [
    { a: 'start', b: 'camp', type: 'ramp', w: 6 }, { a: 'start', b: 'floor', type: 'ramp', w: 6 }, { a: 'camp', b: 'floor', type: 'ramp', w: 7 },        // loop: two ways down
    { a: 'floor', b: 't1', type: 'ramp', w: 6 }, { a: 't1', b: 't2', type: 'cliff', w: 7 }, { a: 't2', b: 'crane', type: 'ramp', w: 6 },
    { a: 'crane', b: 'floor', type: 'ramp', w: 5 },                                                                                                      // loop: the crane road back down
    { a: 'floor', b: 'mine', type: 'gap', oneWay: true, noBot: true, gems: false, solve: true },
  ],
  spawn: 'start', spawnYaw: 0.4, clear: [[36, 42, 11], [110, 110, 11], [162, 106, 7]],
  missions: [{ id: 'gang', kind: 'camp', title: 'Clear the camp', goal: 'Send the quarry gang packing', reward: 'Their treasure is yours!', thanks: 'The quarry is ours again!' }],
}, (k, H) => {
  k.add(H.sign(42, 50, 'See the anvil hanging over the old mine? Burn its rope and it would go through anything. The rope is up on the crane.'), ...H.trail(40, 54, 40, 70, 4), H.barrel(30, 48), H.crate(52, 60, [5, 5]), H.steel(60, 70), ...H.camp(73, 88.5, [['hopper', 2]], { r: 1.8 }), H.barrel(66, 80, [2, 5]), H.crate(40, 78), H.hay(38, 92, [5]));
  // the gang's camp: a side way down, and their pay
  k.camp0('camp', 270, 10, 0).add(H.giver('gang', 48, 106), ...H.camp(38, 118, [['brute', 2], ['stroller', 3]], { r: 4.6, m: 'gang' }), H.chest(33, 112, [25, 25, 10, 10], 1, { wait: 'mission:gang' }), H.hay(45, 109), H.barrel(47, 124, [5, 10]), { t: 'sunstone', id: 0, x: 40, z: 108, h: 1.3, wait: 'mission:gang' });
  k.room(33, 124, 4, 4, 'e', 'charge')(H.ironchest(32.6, 124, [10, 10, 25], 1.57), H.secret('payroll', 33, 124, 2.2));
  // the floor: the lid, the anvil, and an alarm bell that opens the first terrace
  k.add(H.weight(PIT[0], PIT[1], 'drop', 'lid', { h: 6, scale: 2.4 }), H.hatch(PIT[0], 0.14, PIT[1], 10, 10, { by: 'blast', id: 'lid' }), H.elder(86, 128, 'Solid rock. You could breathe on it till next year. What we need is something heavy.'));
  k.camp0('floor', 200, 19, Math.PI / 2).add(H.bell(113.4, 122, { group: 'bell' }), ...H.camp(112, 131, [['shield', 2], ['stroller', 1]], { r: 3.4 }), H.enemy('totem', 90, 138, 0), H.enemy('hopper', 88, 112, 5), H.enemy('hopper', 92, 108, 5, { classic: true }), H.steel(108, 138, [5, 5]), H.crate(84, 120), H.barrel(118, 124, [5, 5]));
  k.arch('floor', 't1', { group: 'bell', f: 0.5, h: 9 });
  // first terrace: a lever runs the hoist
  k.camp0('t1', 180, 9, 0).add(H.lever(169, 128, 'hoist'), ...H.camp(160, 128, [['spiked', 2], ['spitter', 1]], { r: 3.4 }), H.hay(170, 116), H.crate(155, 130, [5, 5])).lift(162, 113.6, 6, 11.5, { wait: 'hoist', w: 5 });
  // second terrace: the crane road is walled up; a keg stands ready, and its fuse starts behind thorns
  k.camp0('t2', 90, 9, 0).arch('t2', 'crane', { by: 'blast', f: 0.22, h: 8 }).add(H.keg(148.4, 69.4, 'k1', { r: 6 }), H.fuse([[160, 73], [154, 72], [149.4, 70]], 'k1'), H.hay(164, 74, [5]), H.enemy('totem', 168, 58, 0), ...H.camp(163, 60, [['shield', 2]], { r: 2.8 }), H.barrel(172, 66, [5, 5]), H.elder(156, 60, 'A fuse carries your fire to the keg. Light the near end, then stand well back.'));
  k.cache('overlook', 170, 58.4, 'ironchest', [10, 10, 25], { clue: [167, 62] });
  // the crane: one rope. Then follow the anvil down
  k.camp0('crane', 0, 10, Math.PI).add(H.rope(105, 76, 'drop', { dx: -0.4, dz: 1, len: 7 }), ...H.camp(94, 62, [['shield', 1], ['stroller', 2]], { r: 3.2 }), H.steel(108, 58, [5, 10]), H.crate(92, 74, [5, 5]), H.lever(95, 76, 'road'), H.elder(100, 57, 'That rope is all that holds it up. Rope is wood. You know what to do with wood!'));
  k.arch('crane', 'floor', { group: 'road', f: 0.35, h: 8, shortcut: true });
  // down the hole: Rubble, a last gem, the way out, and warm air back up for anyone who forgot something
  const y = -7; k.add(H.dragon('m4', PIT[0] - 2.6, PIT[1] + 1.6, 'cage', { y }), H.vent(PIT[0] + 3, PIT[1] - 2, 9.4, { r: 1.5, y }), H.gem(PIT[0] + 2.4, PIT[1] + 2.4, 25, y + 0.65), H.secret('shaft', PIT[0], PIT[1], 4, { y, clue: false }), { t: 'exit', x: PIT[0], z: PIT[1] - 1.4, y });
  k.moths([[40, 112], [92, 132], [160, 118], [160, 70], [100, 62], [110, 118]], [[38, 46], [118, 122], [106, 70]]);
});
