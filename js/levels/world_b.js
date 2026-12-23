// Brightforge Vale: four hand-built levels. The realm's own words: lava that breathes and sinks, belts, molten gold that sets
// into bridges, steam, and floors that give way. Islands in lava, too far apart to jump; the way on is always something you start.
import { level, FILL } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'brightforge', theme: THEMES.forge, scatter: SCATTER.forge, music: 'forge', fill: FILL };
const SEA = { h: -4.2, amp: 0.4, scale: 0.05 };
const poolsTheme = { ...THEMES.forge, grass: 0x6a7a8a, grass2: 0x7a8a9a, rock: 0x5a6a7a, water: 0x4ab8ff, sky: [0x3a3a5e, 0xffa86a], fog: 0xe8a07a, palette: { ...THEMES.forge.palette, crystal: 0x7fe8ff, crystal2: 0xffffff } };

// ---------------------------------------------------------------- Slag Row: send the lava away
// Shape: a question mark. West along the low road, north along a lower one, back east to the chimney. Each furnace sinks the lava.
export const b1_slag = level({
  ...W, id: 'b1_slag', name: 'Slag Row', seed: 214,
  premise: 'The furnaces went cold and the lava came up. Two roads are down there somewhere, under it.',
  signature: { key: 'tide', text: 'Light a furnace and it drinks the lava down. Then cross while it sinks.' },
  landmark: { name: 'the Great Chimney', x: 120, y: 24, z: 84, from: 'quay' },
  low: { ...SEA, h: -7 }, liquid: { kind: 'lava', y: 1.2, tide: { amp: 0.6, period: 18 } },
  nodes: {
    start: { x: 110, z: 175, r: 10, h: 3.4 }, quay: { x: 110, z: 136, r: 13, h: 2.5, bump: 0.05 }, west: { x: 48, z: 136, r: 13, h: 2.5, bump: 0.05 }, north: { x: 48, z: 74, r: 13, h: 2.2, bump: 0.05 },
    chimney: { x: 110, z: 74, r: 15, h: 2.2, bump: 0.05, noFill: true }, east: { x: 166, z: 74, r: 12, h: 6, noFill: true }, heap: { x: 166, z: 136, r: 13, h: 5 }, soot: { x: 79, z: 105, r: 5, h: -0.3, bump: 0, noFill: true },
  },
  links: [
    { a: 'start', b: 'quay', type: 'ramp', w: 6 }, { a: 'quay', b: 'west', type: 'walk' }, { a: 'west', b: 'north', type: 'walk', needs: 's1' }, { a: 'north', b: 'chimney', type: 'walk', needs: 's2' },
    { a: 'chimney', b: 'quay', type: 'walk', needs: 's2' }, { a: 'chimney', b: 'east', type: 'ramp', w: 6 }, { a: 'quay', b: 'heap', type: 'ramp', w: 6 }, { a: 'heap', b: 'east', type: 'ramp', w: 5 },   // loops: the sunken road home, and the slag heap
    { a: 'quay', b: 'soot', type: 'gap', oneWay: true, noBot: true, solve: true, gems: false },
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[110, 175, 10], [120, 84, 12], [48, 66, 7], [41, 142, 7]],
  missions: [{ id: 'camp', kind: 'camp', title: 'Rollers on the heap', goal: 'Clear the gang off the slag heap', reward: 'A Sunstone!', thanks: 'The heap is quiet.' }],
}, (k, H) => {
  k.add(H.sign(104, 169, 'The lava breathes: up, down, up. The low stones show when it sinks. Cross then, and do not dawdle!'), H.barrel(116, 171), H.steel(103, 178, [5, 5]));
  // the quay: the first low road, drowned at the top of every breath
  k.camp0('quay', 90, 10, Math.PI).add(H.elder(119, 130, 'A furnace drinks lava. Light one and see how thirsty it is.'), ...H.camp(104, 128, [['stroller', 2]], { r: 3 }), H.crate(118, 144, [5, 5]), H.barrel(101, 143)).road('quay', 'west', { y: 1.2, w: 4.8 });
  // west: thorns over the mouth of the first furnace. Lit, it sinks the lava and the second road comes up for air
  k.camp0('west', 0, 10, 0).room(41, 142, 5, 5, 'e', 'flame', { skin: 'brick', door: { skin: 'thicket' } })(H.brazier(40.4, 142, 's1')).add({ t: 'tide', group: 's1', x: 48, z: 105, y: 0.3 }, ...H.camp(50, 129, [['roller', 1], ['spiked', 2]], { r: 3.4 }), H.steel(56, 143, [5, 10]), H.hay(39, 130));
  k.road('west', 'north', { y: 0.7, w: 4.8 });
  // north: the second furnace is locked up; it takes the lava right down
  k.camp0('north', 60, 10, Math.PI).room(48, 66, 6, 5, 's', 'charge', { h: 5.4 })(H.brazier(48, 65.4, 's2')).add({ t: 'tide', group: 's2', x: 79, z: 74, y: -1.6 }, ...H.camp(39, 77, [['shield', 2], ['stroller', 1]], { r: 3 }), H.enemy('spitter', 57, 67, 0), H.crate(58, 78, [5, 5]), H.elder(38, 70, 'Rollers are iron all over. Ram them from the side, or wait until they stop to rest.'));
  k.road('north', 'chimney', { y: -0.1, w: 4.8 }).road('chimney', 'quay', { y: -0.1, w: 4.8 });
  // the soot island: only dry when the lava is right down
  k.add(H.dragon('b1', 78, 106, 'cage'), H.gem(76.6, 102.6, 25), H.secret('soot', 79, 105, 3.4), H.vent(81.6, 107.4, 10.6, { r: 1.4 }), ...H.arc(101, 2.5, 129, 93, 1, 119, 1, 2, 0.3));
  // the Great Chimney: the lever that opens the way out is at the very top, in plain sight
  k.box(H.tower(120, 84, 6, 2.2, 14.2, 'brick', { start: 5 }), H.block(121, 86, 3, 2, 14.2, 22, 'brick'));
  k.camp0('chimney', 200, 12, 0).add(H.lever(118.6, 82.6, 'out', { y: 14.2 }), H.gem(122, 82.4, 10, 14.85), ...H.camp(108, 65, [['shield', 1], ['roller', 1], ['totem', 1]], { r: 3.6 }), H.barrel(100, 83, [5, 5]), H.steel(117, 64, [5, 10]));
  k.arch('chimney', 'east', { group: 'out', f: 0.55, wing: 16, deep: 9, h: 11, skin: 'brick' });
  // the slag heap: a gang with a Sunstone, and a back door for the walk home
  k.add(H.giver('camp', 157, 128)).camp([167, 139], [['brute', 1], ['roller', 2], ['stroller', 1]], { m: 'camp', r: 4.2, prize: 'ironchest' }).add({ t: 'sunstone', id: 0, x: 158, z: 142, h: 1.3, wait: 'mission:camp' }, H.hay(171, 127), H.crate(157, 135, [5, 5])).arch('heap', 'east', { group: 'back', f: 0.5, wing: 16, deep: 9, h: 9, skin: 'brick', shortcut: true });
  k.room(175, 134, 3.6, 4, 'w', 'charge')(H.ironchest(175.4, 134, [10, 10, 25], -1.57), H.secret('strongroom', 175, 134, 2.2));
  k.camp0('east', 180, 9, 0).add(H.lever(160, 81, 'back'), H.enemy('totem', 172, 67, 0), H.elder(174, 79, 'Every lever is metal: ram it. The trail of runes shows what it will move.'), H.chest(166, 65, [10, 10, 25], 0), { t: 'exit', x: 169, z: 74 }).cache('ledge', 158, 66, 'steelcrate', [10, 10], { clue: [161, 69] });
  k.moths([[110, 132], [50, 140], [50, 80], [114, 74], [164, 132], [164, 77]], [[110, 171], [104, 68], [166, 70]]);
});

// ---------------------------------------------------------------- Gear Works: start the belts
// Shape: a cross with a hook. The hall in the middle powers everything; two switches at two far ends open the way out.
export const b2_gears = level({
  ...W, id: 'b2_gears', name: 'Gear Works', seed: 202,
  premise: 'Somebody shut the Gear Works down. Without its belts, nothing here is close to anything.',
  signature: { key: 'conveyor', text: 'Ride the belts that go your way; hold charge to beat the ones that do not.' },
  landmark: { name: 'the great gear', x: 172, y: 24, z: 92, from: 'hall' },
  low: SEA, liquid: { kind: 'lava', y: -0.8 },
  nodes: {
    start: { x: 32, z: 104, r: 11, h: 3 }, hall: { x: 76, z: 104, r: 14, h: 3, bump: 0.05 }, north: { x: 76, z: 48, r: 13, h: 3, bump: 0.05, noFill: true }, ne: { x: 132, z: 48, r: 12, h: 9.4, bump: 0.05 },
    press: { x: 132, z: 104, r: 13, h: 8, bump: 0.05 }, yard: { x: 76, z: 160, r: 13, h: 4, bump: 0.05 }, crusher: { x: 132, z: 160, r: 11, h: 6, bump: 0.05, noFill: true }, exitHill: { x: 174, z: 104, r: 12, h: 11, noFill: true },
  },
  links: [
    { a: 'start', b: 'hall', type: 'ramp', w: 6 }, { a: 'hall', b: 'north', type: 'walk', needs: 'p1', noBot: true }, { a: 'north', b: 'ne', type: 'gap', solve: true }, { a: 'ne', b: 'press', type: 'walk', oneWay: true, noBot: true },
    { a: 'hall', b: 'yard', type: 'ramp', w: 6 }, { a: 'press', b: 'crusher', type: 'walk', noBot: true }, { a: 'yard', b: 'crusher', type: 'walk', needs: 'cat' },    // loop: the catwalk
    { a: 'press', b: 'exitHill', type: 'ramp', w: 6 }, { a: 'press', b: 'hall', type: 'gap', oneWay: true, noBot: true, gems: false },                                          // loop: a glide straight back to the hall
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[32, 104, 11], [76, 44, 9], [172, 94, 8]],
  missions: [{ id: 'derby', kind: 'arena', title: 'Roller derby', goal: 'Crack every roller that comes into the yard', needStart: true, reward: 'A Sunstone!', thanks: 'Not a shell left whole!' }],
}, (k, H) => {
  k.add(H.sign(38, 97, 'No power, no belts. The big switch is in the hall, and it wants a good hard shove.'), H.steel(40, 110, [5, 5]), H.crate(27, 98));
  // the hall: the main switch, in the open. Everything else needs it
  k.camp0('hall', 180, 11, Math.PI / 2).add(H.lever(82, 111, 'p1'), H.elder(66, 112, 'A belt carries you whether you like it or not. Going against one? Hold charge and run!'), ...H.camp(84, 98, [['stroller', 2], ['shield', 1]], { r: 3.4 }), H.barrel(70, 94), H.crate(66, 98, [5, 5]));
  k.add(H.plat(76, 3, 75.4, 4.8, 30.4, { wait: 'p1', skin: 'metal', h: 1, conv: [0, -5] }));
  // north: two pistons up to the gantry, whose switch starts a belt that runs the wrong way
  k.add(H.plat(68, 6.3, 48, 4, 4, { skin: 'metal', h: 0.8, move: { amp: [0, 3.2, 0], period: 7, hold: 0.5 } }), H.plat(73, 9.6, 43, 4, 4, { skin: 'metal', h: 0.8, move: { amp: [0, 0, 3.4], period: 8 } })).box(H.block(80.6, 44, 9.6, 6, 8.8, 9.6, 'metal'), H.block(84.6, 41.6, 0.9, 0.9, 2, 8.8, 'metal'), H.block(84.6, 46.4, 0.9, 0.9, 2, 8.8, 'metal'));
  k.camp0('north', 75, 11, Math.PI).add(H.lever(78.4, 42.4, 'p2', { y: 9.6 }), H.plat(102.6, 9.6, 46, 36, 4.8, { wait: 'p2', skin: 'metal', h: 1, conv: [-5.5, 0] }), ...H.camp(84, 50.6, [['roller', 2]], { r: 2 }), H.enemy('spitter', 66, 56, 0), H.steel(72, 58, [5, 10]), H.hay(68, 40));
  k.add(H.ironchest(83.4, 45.6, [10, 10, 25], 1.57, { y: 9.6 }), H.secret('gantry', 83.4, 45.6, 2.2, { y: 9.6 }));
  // north-east, then an easy ride down to the press
  k.camp0('ne', 180, 9, 0).add(H.elder(138, 41, 'You beat a belt by running it down. Remember that when there is no way round.'), ...H.camp(137, 53, [['shield', 2], ['spiked', 1]], { r: 3.2 }), H.barrel(125, 40, [5, 5]), H.crate(141, 47)).add(H.plat(132, 8.6, 75.6, 4.8, 33, { skin: 'metal', h: 1, conv: [0, 5] }));
  // the press: a gate with two locks. One switch is down the long belt, the other in the yard behind the hall
  k.camp0('press', 200, 10, 0).add(H.sign(139, 97, 'Two switches hold this gate: one down the long belt, one in the yard behind the hall.'), H.enemy('brute', 128, 110, 4), H.enemy('totem', 140, 111, 0), H.steel(124, 98, [5, 5]), H.plat(132, 7, 132.4, 4.8, 34.4, { skin: 'metal', h: 1, conv: [0, 5.5] }));
  k.arch('press', 'exitHill', { group: 'main', f: 0.5, wing: 16, deep: 13, h: 9, skin: 'metal' });
  k.camp0('crusher', 0, 8, 0).add(H.lever(138, 166, 'main'), H.dragon('b2', 126, 165, 'cage'), H.gem(132, 168, 10), ...H.camp(130, 156, [['roller', 1], ['shield', 1]], { r: 3 }), H.lever(124, 158, 'cat'), H.plat(104, 4.6, 160, 34, 3.4, { wait: 'cat', skin: 'slate', shortcut: true, h: 0.8 }));
  // the yard: the derby, and the second switch behind a plank door
  k.camp0('yard', 270, 10, 0).add(H.giver('derby', 84, 152)).camp('yard', [['roller', 2]], { m: 'derby', wave: 0, r: 4 }).camp('yard', [['roller', 2], ['shield', 1]], { m: 'derby', wave: 1, r: 5, turn: 1.4 });
  k.room(76, 169.4, 5.6, 4, 'n', 'flame', { h: 4.8 })(H.lever(76, 170, 'main'), H.barrel(78, 169, [5, 5])).add({ t: 'sunstone', id: 0, x: 68, z: 160, h: 1.3, wait: 'mission:derby' }, H.hay(66, 166), H.crate(86, 164, [5, 5])).room(65.6, 156, 4, 4.4, 'e', 'charge')(H.steel(65, 155, [10, 10]), H.steel(65, 157, [5, 10]), H.secret('store', 65.6, 156, 2.2));
  // under the great gear, the way out
  k.box(H.block(172, 94.4, 6, 4, 9, 20, 'brick')).add({ t: 'wheel', x: 172, y: 19, z: 97.4, r: 6, w: 1.2, period: 9 }, H.elder(180, 98, 'Wood burns, metal gets charged. Even here, where nearly everything is metal.'), H.enemy('totem', 181, 110, 0), H.enemy('shield', 170, 101, 4), { t: 'exit', x: 175, z: 105 });
  k.cache('gearback', 179, 93.6, 'steelcrate', [10, 10], { clue: [177, 95] });
  k.moths([[72, 104], [76, 52], [132, 52], [132, 100], [76, 156], [132, 158]], [[32, 100], [74, 112], [172, 108]]);
});

// ---------------------------------------------------------------- Ember Terraces: pour the gold
// Shape: a staircase that folds back on itself three times. Every fold is a gap, and every gap is a mould waiting for gold.
export const b3_terraces = level({
  ...W, id: 'b3_terraces', name: 'Ember Terraces', seed: 207,
  premise: 'Three furnaces stand full on the terraces. Tip them, and the gold sets into bridges.',
  signature: { key: 'pour', text: 'Ram a furnace lever: molten gold pours into the mould and sets as a bridge.' },
  landmark: { name: 'the top furnace', x: 44, y: 28, z: 48, from: 't2' },
  low: SEA, liquid: { kind: 'lava', y: -0.8 },
  nodes: {
    start: { x: 40, z: 168, r: 11, h: 2 }, t1: { x: 90, z: 168, r: 12, h: 4 }, t2: { x: 150, z: 168, r: 12, h: 4, bump: 0.05 }, t3: { x: 160, z: 114, r: 12, h: 8.5 }, t4: { x: 100, z: 114, r: 12, h: 8.5, bump: 0.05 },
    t5: { x: 46, z: 114, r: 12, h: 13 }, top: { x: 46, z: 56, r: 14, h: 16, bump: 0.05, noFill: true }, isle: { x: 112, z: 56, r: 11, h: 16, bump: 0.05 }, exitPad: { x: 160, z: 56, r: 11, h: 18, noFill: true },
  },
  links: [
    { a: 'start', b: 't1', type: 'ramp', w: 6 }, { a: 't1', b: 't2', type: 'walk', needs: 'p1' }, { a: 't2', b: 't3', type: 'ramp', w: 5 }, { a: 't3', b: 't4', type: 'walk', needs: 'p2' }, { a: 't4', b: 't5', type: 'ramp', w: 5 },
    { a: 't5', b: 'top', type: 'ramp', w: 5 }, { a: 'top', b: 'isle', type: 'walk', needs: 'p3' }, { a: 'isle', b: 'exitPad', type: 'ramp', w: 6 },
    { a: 't4', b: 't1', type: 'gap', oneWay: true, noBot: true, gems: false }, { a: 'isle', b: 't4', type: 'gap', oneWay: true, noBot: true, gems: false },   // loops: every fold is one glide above the last
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[40, 168, 11], [44, 50, 9], [160, 122, 7]],
  missions: [{ id: 'thief', kind: 'chase', title: 'Stop, thief!', goal: 'Catch the Pilferling that ran off with the Sunstone', reward: 'A Sunstone!', thanks: 'Nicely caught!' }],
}, (k, H) => {
  k.add(H.sign(46, 161, 'Full furnaces, empty moulds. Whoever built these bridges just needs somebody to tip the pot.'), H.barrel(34, 160), H.crate(47, 174));
  // first pour: furnace, lever, bridge, all in one look
  k.camp0('t1', 180, 9, Math.PI / 2).add(H.lever(97, 174, 'p1'), H.elder(84, 176, 'See the lever by the mould? Ram it, and mind the splash.'), ...H.camp(88, 160, [['stroller', 2]], { r: 3 }), H.steel(83, 162), H.barrel(96, 160));
  k.span('t1', 't2', { y: 4, w: 4.6, wait: 'p1', skin: 'ingot', th: 0.8 });
  k.camp0('t2', 200, 9, 0).add(H.giver('thief', 144, 175), { t: 'thief', x: 153, z: 168, patrol: 10, sunstone: 0, m: 'thief' }, ...H.camp(155, 175, [['hopper', 2]], { r: 2.8 }), H.crate(142, 161, [5, 5]), H.hay(158, 161));
  // second pour: the pot is cold and its lever is overgrown. Burn, light, ram
  k.camp0('t3', 150, 9, 0).add(H.brazier(166, 108, 'p2'), H.thicket(152.6, 107, 5, 5, { h: 2.6 }), H.lever(152.6, 107, 'p2'), H.sign(156, 104.4, 'Cold gold does not pour. Light the furnace first.'), ...H.camp(163, 119, [['shield', 2], ['spitter', 1]], { r: 3 }), H.steel(167, 121, [5, 10]));
  k.span('t3', 't4', { y: 8.5, w: 4.6, wait: 'p2', skin: 'ingot', th: 0.8 });
  k.camp0('t4', 0, 9, 0).add(H.elder(106, 106, 'Gold sets hard in a blink. Walk across before you stop to admire it!'), ...H.camp(97, 119, [['brute', 1], ['roller', 1], ['stroller', 1]], { r: 3.6 }), H.barrel(92, 106, [5, 5]), H.crate(108, 121));
  k.room(100, 104, 5, 4, 's', 'charge')(H.ironchest(100, 103.6, [10, 10, 25], 0), H.secret('goldroom', 100, 104, 2.4));
  // the last furnace needs two things at once: a gong on the terrace below, and the lever at the top
  k.camp0('t5', 0, 9, 0).add(H.bell(38, 119, { group: 'p3' }), ...H.camp(46, 121, [['roller', 2]], { r: 3 }), H.enemy('spiked', 52, 107, 4), H.enemy('spiked', 41, 107, 4, { classic: true }), H.steel(53, 121, [5, 5]), H.lever(38, 110, 'flue'), H.vent(...k.P('t1', 250, 9), 14, { wait: 'flue', shortcut: true }));
  k.arch('t5', 'top', { by: 'flame', f: 0.5, wing: 14, deep: 18, h: 7, skin: 'brick' }) ;
  k.box(H.block(43, 49, 5.6, 5.6, 14, 25, 'brick'), H.block(43, 49, 3, 3, 25, 27, 'brick')).camp0('top', 130, 11, 0).add(H.lever(54.6, 64, 'p3'), H.enemy('totem', 55, 47, 0), ...H.camp(50, 58, [['shield', 2], ['roller', 1]], { r: 3.2 }), H.sign(56.4, 54.6, 'The foreman sounds the gong on the terrace below, then the pot tips.'), H.barrel(39, 60, [5, 5]));
  k.cache('behind', 38, 49, 'ironchest', [10, 25], { clue: [39, 54], yaw: 1.57 }).span('top', 'isle', { y: 16, w: 4.6, wait: 'p3', skin: 'ingot', th: 0.8 });
  k.camp0('isle', 180, 8, 0).add(H.dragon('b3', 114, 50, 'cage'), H.gem(108, 49, 25), H.steel(119, 60, [10, 10]), H.enemy('stroller', 112, 63, 4), H.enemy('shield', 117, 54, 4));
  k.room(159, 48.4, 4.6, 3.6, 's', 'flame')(H.steel(159, 48, [10, 10]), H.secret('woodstore', 159, 48.4, 2.2)).add(H.elder(167, 52, 'Three pours, three bridges. The foreman would give you a job.'), H.enemy('totem', 168, 62, 0), H.hay(152, 63), { t: 'exit', x: 161, z: 57 });
  k.moths([[90, 164], [150, 164], [160, 118], [100, 118], [48, 110], [52, 60]], [[40, 164], [112, 60], [156, 54]]);
});

// ---------------------------------------------------------------- Cooling Pools: open the valves
// Shape: a square spiral that rises on steam. Each valve wakes one jet, each jet lifts you one floor, and the floors are rotten.
export const b4_pools = level({
  ...W, id: 'b4_pools', name: 'Cooling Pools', seed: 204, theme: poolsTheme,
  premise: 'The quench works is falling into its own pools. The only sound way up is steam, and the valves are shut.',
  signature: { key: 'crumble', text: 'The old floor drops two steps behind you. Do not stop on it.' },
  landmark: { name: 'the quench tower', x: 88, y: 34, z: 160, from: 'b' },
  low: SEA, liquid: { kind: 'water', y: -0.8 },
  nodes: {
    start: { x: 34, z: 52, r: 11, h: 3 }, a: { x: 82, z: 52, r: 12, h: 3, bump: 0.05 }, b: { x: 144, z: 52, r: 13, h: 3, bump: 0.05 }, pipe: { x: 150, z: 97, r: 12, h: 10, bump: 0.05 }, c: { x: 88, z: 97, r: 12.6, h: 10, bump: 0.05 },
    quench: { x: 88, z: 150, r: 14, h: 17, noFill: true }, basin: { x: 34, z: 104, r: 12, h: 2 }, sump: { x: 150, z: 152, r: 11, h: 4 },
  },
  links: [
    { a: 'start', b: 'a', type: 'ramp', w: 6 }, { a: 'a', b: 'b', type: 'walk' }, { a: 'b', b: 'pipe', type: 'gap', solve: true, gems: false }, { a: 'pipe', b: 'c', type: 'walk' }, { a: 'c', b: 'quench', type: 'gap', solve: true, gems: false },
    { a: 'start', b: 'basin', type: 'ramp', w: 5 }, { a: 'c', b: 'basin', type: 'gap', oneWay: true, noBot: true }, { a: 'pipe', b: 'sump', type: 'ramp', w: 5 }, { a: 'quench', b: 'basin', type: 'gap', oneWay: true, noBot: true },   // loops: glide down to the basin, walk back to the start
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[34, 52, 11], [144, 60, 7], [151, 45, 6], [89, 106, 7], [95, 89, 6], [88, 156, 10]],
  missions: [{ id: 'valves', kind: 'collect', title: 'Three valve wheels', goal: 'Find the three spare valve wheels and the steam will behave', reward: 'A Sunstone!', thanks: 'Steady as a kettle now.' }],
}, (k, H) => {
  k.add(H.sign(40, 45, 'Rotten floor ahead. Run and it drops behind you. Stop and it drops under you.'), H.barrel(28, 45), H.steel(41, 58));
  k.camp0('a', 180, 9, Math.PI / 2).add(H.giver('valves', 76, 44), ...H.camp(84, 59, [['hopper', 2], ['shield', 1]], { r: 3 }), H.crate(90, 45, [5, 5]), H.barrel(75, 60)).span('a', 'b', { y: 3, w: 4.2, crumble: true, pads: true, skin: 'slate', th: 0.8 });
  // first valve: in the pump house beside its jet, behind an iron door
  k.camp0('b', 180, 10, 0).add(H.vent(147, 61.4, 15.5, { wait: 'v1', r: 2.4 }), H.elder(138, 44, 'Every valve wakes one jet. Ride it to the top, then press jump again and glide.'), ...H.camp(140, 59, [['spiked', 2], ['stroller', 1]], { r: 3 }), H.steel(152, 57, [5, 10]), H.hay(137, 51)).room(152, 45, 4, 4, 'w', 'charge')(H.lever(152.4, 45, 'v1'));
  k.add(...H.arc(147, 12.4, 62, 149, 11, 78, 2, 5, 0.6));
  // the pipe deck: rotten floor again, longer, with company. A safe arm leads down to the sump and a valve wheel
  k.camp0('pipe', 270, 8, 0).add(...H.camp(155, 105, [['shield', 2]], { r: 2.6 }), H.enemy('spitter', 143, 107, 0), H.barrel(143, 94, [5, 5]), H.part('valves', 158, 97)).span('pipe', 'c', { y: 10, w: 4.2, crumble: true, pads: true, skin: 'slate', th: 0.8 });
  k.camp([152, 155], [['brute', 1], ['roller', 1], ['stroller', 1]], { r: 3.8, prize: 'ironchest' }).room(150, 160.6, 5, 3.6, 'n', 'charge')(H.part('valves', 149, 161), H.steel(151.4, 161, [10, 10]), H.secret('sump', 150, 160.6, 2.2)).add(H.crate(142, 148, [5, 5]));
  // c: the second jet needs two valves, and one of them is walled in. There is a keg for that
  k.camp0('c', 0, 9, 0).add(H.lever(80, 91, 'v2'), H.keg(92.6, 93, 'kc'), H.fuse([[84, 104], [90, 100], [92, 94.2]], 'kc')).room(95, 88.6, 3.6, 3.6, 's', 'blast', { h: 4.4 })(H.lever(95, 88, 'v2')).add(H.vent(89, 106.6, 18, { wait: 'v2', r: 2.4 }), H.sign(79, 101, 'Two valves on this one. The other got bricked up. Nobody told the bricklayer.'), ...H.camp(84, 95, [['roller', 1], ['spiked', 1]], { r: 2.8 }), H.elder(97, 101, 'Rubble does not burn and it does not budge. A keg, on the other hand...'), ...H.arc(89, 21, 107, 88, 19.5, 122, 2, 5, 0.6));
  // the basin: where every glide ends; from here it is a stroll back to the start
  k.camp0('basin', 270, 9, 0).add(H.thicket(28, 110, 4.2, 4.2, { h: 2.4 }), H.part('valves', 28, 110), H.secret('thorns', 28, 110, 2.8), ...H.camp(38, 108, [['burrower', 1], ['stroller', 2]], { r: 3.4 }), H.hay(26, 98), H.barrel(42, 97, [5, 10]));
  // the quench tower: one more jet, a pipe with Puff on it, and the way out
  k.box(H.tower(88, 160, 6, 17, 27, 'slate', { start: 1 }), H.block(88, 161, 3, 3, 27, 31, 'slate')).camp0('quench', 270, 11, 0).add(H.vent(97, 156, 12.5, { r: 1.9, pulse: [3.2, 1.8] })).box(H.block(100.5, 160, 9, 3.4, 26.2, 27, 'metal'), H.block(103.6, 160, 1, 1, 10, 26.2, 'metal'));
  k.add(H.dragon('b4', 103, 160, 'free', { y: 27 }), H.gem(98.6, 160, 10, 27.65), H.secret('pipe', 102, 160, 3, { y: 27 }), H.enemy('totem', 80, 156, 0), ...H.camp(82, 145, [['shield', 2]], { r: 2.8 }), H.lever(78, 150, 'riser'), H.vent(39, 98, 14, { wait: 'riser', shortcut: true, r: 2.2 }), H.elder(96, 145, 'Seen from up here, every pool is a path. Mind the first step.'), { t: 'exit', x: 88, z: 152 }, { t: 'sunstone', id: 0, x: 74, z: 48, h: 1.3, wait: 'mission:valves' }).cache('towertop', 90, 158, 'ironchest', [10, 25, 25], { y: 27 });
  k.moths([[82, 48], [142, 52], [150, 96], [90, 104], [34, 100], [90, 148]], [[34, 48], [148, 148], [84, 154]]);
});
