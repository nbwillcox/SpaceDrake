// Brightforge Vale: four hand-built levels. The realm's own words: lava that rises and sinks, conveyor belts,
// pistons, molten metal poured into moulds, floors that give way, and the shell rollers that only a charge can crack.
import { level, FILL } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'brightforge', theme: THEMES.forge, scatter: SCATTER.forge, music: 'forge', fill: FILL };
const poolsTheme = { ...THEMES.forge, grass: 0x6a7a8a, grass2: 0x7a8a9a, rock: 0x5a6a7a, water: 0x4ab8ff, sky: [0x3a3a5e, 0xffa86a], fog: 0xe8a07a, palette: { ...THEMES.forge.palette, crystal: 0x7fe8ff, crystal2: 0xffffff } };

// ---------------------------------------------------------------- Slag Row: the lava breathes
export const b1_slag = level({
  ...W, id: 'b1_slag', name: 'Slag Row', seed: 201,
  premise: 'The lava of Slag Row breathes. It rises and sinks, and the low road drowns with every breath.',
  signature: { key: 'tide', text: 'Watch the lava: cross the low causeways while it is sinking.' },
  landmark: { name: 'the Great Chimney', x: 170, y: 23, z: 97 },
  low: { h: -3.6, amp: 0.4, scale: 0.05 }, liquid: { kind: 'lava', y: -0.6, tide: { amp: 1.5, period: 24 } },
  nodes: {
    start: { x: 26, z: 100, r: 10, h: 3 }, quay: { x: 58, z: 100, r: 10, h: 1.1, bump: 0.04 }, mid: { x: 96, z: 100, r: 9, h: 1.1, bump: 0.04, noFill: true },
    works: { x: 134, z: 100, r: 12, h: 1.1, bump: 0.04 }, chimney: { x: 170, z: 103, r: 14, h: 6, noFill: true },
    heapN: { x: 96, z: 56, r: 11, h: 5 }, heapS: { x: 96, z: 146, r: 12, h: 4.5 }, soot: { x: 150, z: 128, r: 6, h: -0.6, bump: 0, noFill: true },
  },
  links: [
    { a: 'start', b: 'quay', type: 'ramp', w: 7 }, { a: 'quay', b: 'mid', type: 'walk' }, { a: 'mid', b: 'works', type: 'walk' }, { a: 'works', b: 'chimney', type: 'ramp', w: 6 },
    { a: 'quay', b: 'heapN', type: 'ramp', w: 5 }, { a: 'heapN', b: 'works', type: 'ramp', w: 5 },     // loop: the high road over the north heap
    { a: 'quay', b: 'heapS', type: 'ramp', w: 5 }, { a: 'heapS', b: 'works', type: 'ramp', w: 5 },     // loop: and over the south heap
    { a: 'works', b: 'soot', type: 'gap', oneWay: true, noBot: true }, { a: 'soot', b: 'works', type: 'gap', oneWay: true, vent: { x: 151.6, z: 126.4, h: 10 } },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[26, 100, 13], [170, 100, 15], [96, 49, 7], [96, 153, 7]],
  missions: [
    { id: 'furn', kind: 'beacons', title: 'Relight the furnaces', goal: 'Breathe fire into the three cold furnaces', reward: 'A Sunstone!', thanks: 'Hear them roar!' },
    { id: 'camp', kind: 'camp', title: 'Rollers on the heap', goal: 'Clear the gang off the south heap', reward: 'Their strongbox is yours!', thanks: 'The heap is quiet.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.elder(22, 94, 'The lava rises and sinks like breathing. Cross the low stones while it sinks. The high ground is always safe.'), H.lantern(...k.P('quay', 180, 7), Math.PI / 2));
  // the two low causeways (drowned at the top of each breath) and the tide-pool rock beside the first
  k.span('quay', 'mid', { y: 0.6, w: 4.4 }).span('mid', 'works', { y: 0.6, w: 4.4 });
  k.box(H.block(78, 94.6, 3.2, 3.2, -3, -0.2, 'stone')).add(H.gem(78, 94.6, 25), H.secret('tidepool', 78, 94.6, 2.2), ...H.arc(78, 0.6, 98, 78, -0.2, 95, 2, 2, 0.4));
  k.add(H.giver('furn', 62, 93), H.enemy('stroller', 54, 106, 4), H.enemy('stroller', 62, 108, 4, { classic: true }), H.barrel(52, 94), H.steel(64, 105));
  k.add({ t: 'sunstone', id: 0, x: 60, z: 96.5, h: 1.3, wait: 'mission:furn' });
  // the works: a furnace, shell rollers, the lever that raises the dry bridge (shortcut), the glide to the soot island
  k.add(H.brazier(...k.P('works', 250, 7), null, { m: 'furn' }), H.lantern(...k.P('works', 90, 8), 0), H.enemy('roller', 138, 94, 8), H.enemy('roller', 130, 108, 8, { classic: true }), H.enemy('shield', 140, 104, 4), H.nest(128, 92), H.steel(142, 96, [5, 10]), H.crate(126, 106));
  k.add(H.lever(124.5, 104.5, 'dry'), H.plat(95, 1.15, 109, 56, 3, { wait: 'dry', skin: 'metal', shortcut: true, h: 1.2 }));
  k.add(H.dragon('b1', 150, 128.6, 'cage'), ...H.arc(142, 1.1, 108, 148, -0.6, 124, 3, 2, 0.6));
  // north heap: a furnace behind thorns, a strongroom
  k.add(H.brazier(...k.P('heapN', 30, 6), null, { m: 'furn' }), H.elder(90, 60, 'Shell rollers are all metal. Ram them from the side, or wait until they stop to rest.'), H.enemy('spiked', 100, 62, 4), H.enemy('spitter', 104, 52, 0), H.enemy('hopper', 92, 52, 5), H.enemy('hopper', 88, 60, 5), H.barrel(88, 52, [5, 5]));
  k.room(96, 47.4, 5, 4, 's', 'charge')(H.ironchest(96, 47, [10, 10, 25], 0), H.secret('strongroom', 96, 47.4, 2.4));
  // south heap: the last furnace, and the gang's camp
  k.add(H.brazier(...k.P('heapS', 200, 6), null, { m: 'furn' }), H.giver('camp', 70, 118), H.hay(100, 152), H.crate(90, 150, [5, 5]));
  k.camp('heapS', [['brute', 1], ['roller', 2], ['stroller', 1]], { m: 'camp', r: 4.2, prize: 'ironchest' });
  k.add(H.chest(96, 139, [25, 25, 10, 10], 0, { wait: 'mission:camp' }));
  k.room(96, 153.4, 5, 4, 'n', 'flame')(H.steel(96, 154, [10, 10]), H.barrel(94.4, 152.6, [5, 5]), H.secret('shed', 96, 153.4, 2.4));
  // the Great Chimney: a ring of ledges to the top, a ledge round the back, the way out
  k.box(H.tower(170, 97, 6, 6, 21, 'brick', { start: 1 }), H.block(170, 97, 3.4, 3.4, 21, 23, 'brick'), H.block(170, 86.2, 5.4, 4, 3, 4.6, 'brick'));
  k.add(H.elder(164, 108, 'Every lever is metal: ram it. The trail of runes shows what it will move.'), H.enemy('shield', 161, 100, 4), H.enemy('totem', 179, 108, 0), H.enemy('roller', 162, 110, 7), H.enemy('shield', 180, 98, 4, { classic: true }));
  k.cache('ledge', 170, 86.2, 'ironchest', [10, 10, 25], { yaw: Math.PI }).add(H.gem(170, 97, 25), { t: 'exit', x: 170, z: 112 });
  k.moths([[58, 100], [96, 100], [134, 104], [96, 60], [96, 142], [168, 104]], [[30, 100], [150, 126], [120, 100]]);
});

// ---------------------------------------------------------------- Gear Works: the belts never stop
export const b2_gears = level({
  ...W, id: 'b2_gears', name: 'Gear Works', seed: 202,
  premise: 'The belts of the Gear Works still run, carrying everything toward the crusher.',
  signature: { key: 'conveyor', text: 'Ride the belts that go your way; hold charge to beat the ones that do not.' },
  landmark: { name: 'the great gear', x: 100, y: 21, z: 21 },
  low: { h: -3.4, amp: 0.4, scale: 0.05 }, liquid: { kind: 'lava', y: -0.5 },
  nodes: {
    start: { x: 100, z: 176, r: 10, h: 3 }, hall: { x: 100, z: 146, r: 11, h: 3 }, press: { x: 100, z: 108, r: 11, h: 3, bump: 0.04, noFill: true },
    north: { x: 100, z: 62, r: 12, h: 3 }, exitHill: { x: 100, z: 31, r: 10, h: 4, noFill: true },
    westYard: { x: 52, z: 108, r: 12, h: 5, noFill: true }, eastYard: { x: 148, z: 108, r: 12, h: 5 }, crusher: { x: 148, z: 152, r: 7, h: 5, noFill: true },
  },
  links: [
    { a: 'start', b: 'hall', type: 'ramp', w: 7 }, { a: 'hall', b: 'press', type: 'walk' }, { a: 'press', b: 'north', type: 'walk' }, { a: 'north', b: 'exitHill', type: 'ramp', w: 6 },
    { a: 'hall', b: 'westYard', type: 'ramp', w: 5 }, { a: 'westYard', b: 'north', type: 'ramp', w: 5 },      // loop: round by the west yard
    { a: 'press', b: 'eastYard', type: 'walk' }, { a: 'eastYard', b: 'north', type: 'ramp', w: 5 },          // loop: the east belt
    { a: 'eastYard', b: 'crusher', type: 'walk' },
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[100, 176, 13], [100, 22, 9], [100, 104, 12], [52, 108, 13]],
  missions: [
    { id: 'gears', kind: 'collect', title: 'Four gears', goal: 'Find the four brass gears knocked off the great wheel', reward: 'A Sunstone!', thanks: 'She turns true again!' },
    { id: 'derby', kind: 'arena', title: 'Roller derby', goal: 'Crack every roller that comes into the yard', needStart: true, reward: 'The yard strongbox opens!', thanks: 'Not a shell left whole!' },
  ],
}, (k, H) => {
  k.teach(100, 180);
  k.add(H.elder(108, 150, 'A belt carries you whether you like it or not. Going against one? Hold charge and run!'), H.lantern(...k.P('hall', 180, 8), Math.PI), H.giver('gears', 106, 140), H.enemy('stroller', 94, 137, 4), H.enemy('stroller', 108, 152, 4, { classic: true }), H.nest(90, 152));
  // belts: one that helps, one that fights back, one out east, one down to the crusher
  k.span('hall', 'press', { y: 3, w: 4.4, conv: 5, skin: 'metal', th: 1 }).span('press', 'north', { y: 3, w: 4.4, conv: -5.5, skin: 'metal', th: 1 });
  k.span('press', 'eastYard', { y: 3.6, w: 4.4, conv: 4.5, skin: 'metal', th: 1, lap: 2 }).span('eastYard', 'crusher', { y: 5, w: 4.4, conv: 5.5, skin: 'metal', th: 1 });
  // the press: two pistons up to the gantry, with a view over the whole works
  k.add(H.plat(95, 6.1, 103, 3.6, 3.6, { skin: 'metal', h: 0.8, move: { amp: [0, 3.05, 0], period: 7, hold: 0.5 } }), H.plat(105, 6.1, 103, 3.6, 3.6, { skin: 'metal', h: 0.8, move: { amp: [0, 3.05, 0], period: 7, hold: 0.5, phase: 0.5 } }));
  k.box(H.block(100, 98, 16, 5, 8.4, 9.2, 'metal'));
  k.add(H.part('gears', 100, 98), H.ironchest(106, 98, [10, 10, 25], 0), H.secret('gantry', 106, 98, 2.4), H.gem(94, 98, 10), H.enemy('spitter', 108, 114, 0), H.steel(92, 114));
  // west yard: the roller derby
  k.add(H.giver('derby', 60, 116), H.elder(46, 100, 'A roller cannot be hurt head-on while it spins. Step aside and ram its flank.'));
  k.camp('westYard', [['roller', 2]], { m: 'derby', wave: 0, r: 4 }).camp('westYard', [['roller', 2], ['shield', 1]], { m: 'derby', wave: 1, r: 5, turn: 1.4 });
  k.add(H.ironchest(52, 108, [25, 25, 10], 0, { wait: 'mission:derby' }), H.barrel(44, 114), H.crate(58, 100, [5, 5]));
  k.room(42.6, 108, 4, 5, 'e', 'charge')(H.part('gears', 42, 108), H.steel(42, 110, [10, 10]), H.secret('store', 42.6, 108, 2.4));
  // east yard: a gear walled up behind rubble, and the keg and fuse to shift it
  k.add(H.lantern(...k.P('eastYard', 180, 8), 0), H.enemy('spiked', 152, 102, 4), H.enemy('spiked', 144, 114, 4, { classic: true }), H.enemy('totem', 156, 112, 0), H.hay(142, 100), H.barrel(154, 116, [5, 5]));
  k.room(157.6, 106, 4, 4.4, 'w', 'blast')(H.part('gears', 158, 106), H.secret('walled', 157.6, 106, 2.4));
  k.add(H.keg(153.4, 108.6, 'gk'), H.fuse([[146, 100], [152, 106.6]], 'gk'));
  // the crusher: Sprocket rides in a cage at the end of the long belt (charge back up against it)
  k.add(H.dragon('b2', 148, 153.6, 'cage'), H.gem(151.6, 150, 10), H.gem(144.4, 150, 5));
  // north: the guard, the catwalk lever (shortcut), the last gear, and the great gear over the way out
  k.camp('north', [['shield', 2], ['brute', 1]], { r: 4.4, ang: 180, rad: 2 });
  k.add(H.elder(110, 56, 'Wood burns, metal gets charged. Even here, where nearly everything is metal.'), H.lever(92, 68, 'cat'), H.plat(108.6, 3, 85.5, 3, 27, { wait: 'cat', skin: 'slate', shortcut: true, h: 1 }), H.part('gears', 90, 56), H.crate(108, 66), H.steel(92, 54, [5, 10]));
  k.box(H.block(100, 22, 5, 5, 3, 16, 'brick')).add({ t: 'wheel', x: 100, y: 16, z: 25.4, r: 6, w: 1.2, period: 9 }, H.enemy('totem', 106, 34, 0), { t: 'exit', x: 100, z: 33 }, { t: 'sunstone', id: 0, x: 104, z: 142, h: 1.3, wait: 'mission:gears' });
  k.moths([[100, 146], [100, 108], [52, 104], [148, 104], [100, 62], [100, 34]], [[100, 172], [148, 150], [60, 112]]);
});

// ---------------------------------------------------------------- Ember Terraces: pour the gold
export const b3_terraces = level({
  ...W, id: 'b3_terraces', name: 'Ember Terraces', seed: 203,
  premise: 'Three furnaces stand full on the terraces. Tip them, and the gold sets into bridges.',
  signature: { key: 'pour', text: 'Ram a furnace lever: molten gold pours into the mould and sets as a bridge.' },
  landmark: { name: 'the top furnace', x: 54, y: 27, z: 72 },
  low: { h: -3.4, amp: 0.4, scale: 0.05 }, liquid: { kind: 'lava', y: -0.5 },
  nodes: {
    start: { x: 28, z: 168, r: 10, h: 2 }, t1: { x: 62, z: 150, r: 10, h: 4 }, t2: { x: 100, z: 150, r: 10, h: 6, bump: 0.05 }, t3: { x: 140, z: 150, r: 10, h: 6, bump: 0.05 },
    t4: { x: 160, z: 116, r: 10, h: 9, bump: 0.05 }, t5: { x: 122, z: 104, r: 10, h: 9, bump: 0.05 }, t6: { x: 86, z: 110, r: 10, h: 12 },
    top: { x: 58, z: 78, r: 15, h: 15, bump: 0.05, noFill: true }, isle: { x: 102, z: 60, r: 7, h: 15, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 't1', type: 'ramp', w: 6 }, { a: 't1', b: 't2', type: 'ramp', w: 5 }, { a: 't2', b: 't3', type: 'walk' }, { a: 't3', b: 't4', type: 'ramp', w: 5 },
    { a: 't4', b: 't5', type: 'walk' }, { a: 't5', b: 't6', type: 'ramp', w: 5 }, { a: 't6', b: 'top', type: 'ramp', w: 5 }, { a: 'top', b: 'isle', type: 'walk' },
    { a: 't6', b: 't2', type: 'gap', oneWay: true, noBot: true }, { a: 't6', b: 't1', type: 'gap', oneWay: true, noBot: true },   // loops: glide back down to the lower terraces
  ],
  spawn: 'start', spawnYaw: Math.PI / 2 - 0.4, clear: [[28, 168, 13], [54, 72, 8], [140, 157, 7]],
  missions: [
    { id: 'thief', kind: 'chase', title: 'Stop, thief!', goal: 'Catch the Pilferling that ran off with the Sunstone', reward: 'A Sunstone!', thanks: 'Nicely caught!' },
    { id: 'gongs', kind: 'bells', title: 'Sound the shift', goal: 'Ram the three shift gongs', reward: 'The foreman left a reward!', thanks: 'That woke them up!' },
  ],
}, (k, H) => {
  k.teach(26, 172);
  k.add(H.lantern(...k.P('t1', 200, 6), 0), H.elder(66, 144, 'See the lever by the furnace? Ram it, and watch where the trail of runes leads.'), H.enemy('stroller', 58, 154, 4), H.enemy('stroller', 68, 152, 4, { classic: true }), H.bell(...k.P('t1', 300, 6), { m: 'gongs' }), H.giver('gongs', 56, 146), H.barrel(66, 156));
  // first pour: t2 to t3
  k.add(H.lever(...k.P('t2', 330, 6.5), 'p1'), H.enemy('roller', 96, 156, 7), H.enemy('spiked', 104, 144, 4), H.steel(94, 146));
  k.span('t2', 't3', { y: 6, w: 4.2, wait: 'p1', skin: 'ingot', th: 0.8 });
  k.add(H.giver('thief', 134, 146), { t: 'thief', x: 142, z: 152, patrol: 13, sunstone: 0, m: 'thief' }, ...H.camp(146, 146, [['hopper', 2]], { r: 3 }), H.crate(136, 156, [5, 5]));
  k.room(140, 157.6, 5, 4, 'n', 'flame')(H.ironchest(140, 158, [10, 10, 25], Math.PI), H.secret('woodstore', 140, 157.6, 2.4));
  // second pour: t4 to t5
  k.add(H.lantern(...k.P('t4', 90, 6), 0), H.lever(...k.P('t4', 200, 6.5), 'p2'), H.bell(...k.P('t4', 330, 6), { m: 'gongs' }), ...H.camp(162, 112, [['shield', 2], ['spitter', 1]], { r: 3.4 }), H.barrel(166, 120, [5, 5]));
  k.span('t4', 't5', { y: 9, w: 4.2, wait: 'p2', skin: 'ingot', th: 0.8 });
  k.add(H.elder(126, 98, 'Gold sets hard in a blink. Walk across before you stop to admire it!'), H.enemy('brute', 120, 108, 4), H.enemy('stroller', 126, 110, 4), H.steel(116, 100, [5, 10]), H.hay(128, 104));
  // t6: rollers, the long glides back down, a ledge under the lip
  k.add(H.enemy('roller', 84, 106, 7), H.enemy('roller', 90, 114, 7, { classic: true }), H.crate(80, 112), ...H.arc(88, 12, 118, 98, 6, 142, 3, 2, 0.6));
  k.box(H.block(86, 122.6, 5, 4, 8, 9.6, 'brick')).cache('lip', 86, 122.6, 'ironchest', [10, 25], { clue: [86, 118.6] });
  k.add(H.lever(82, 104, 'flue'), H.vent(...k.P('t1', 90, 5), 12, { wait: 'flue', shortcut: true }));
  // the top furnace: the way out, and the third pour, out to the island where Embry waits
  k.box(H.block(54, 72, 5.4, 5.4, 14, 25, 'brick'), H.block(54, 72, 3, 3, 25, 27, 'brick'));
  k.add(H.lantern(...k.P('top', 60, 9), 0), H.bell(...k.P('top', 140, 8), { m: 'gongs' }), H.enemy('totem', 66, 70, 0), H.enemy('shield', 70, 74, 4), H.enemy('roller', 48, 82, 6), H.enemy('spiked', 70, 84, 4), H.elder(52, 88, 'Three pours, three bridges. The last one is only for the curious.'), { t: 'exit', x: 66, z: 80 });
  k.add(H.lever(...k.P('top', 340, 9), 'p3'), H.chest(54, 90, [25, 25, 10, 10], 1, { wait: 'mission:gongs' }));
  k.span('top', 'isle', { y: 15, w: 4, wait: 'p3', skin: 'ingot', th: 0.8 });
  k.add(H.dragon('b3', 103, 59.4, 'cage'), H.gem(100, 62, 25), H.steel(105, 62.6, [10, 10]));
  k.cache('behind', 50.2, 68.2, 'steelcrate', [10, 10], { clue: [50, 76] });
  k.moths([[62, 150], [100, 150], [140, 150], [160, 116], [122, 104], [58, 80]], [[86, 110], [30, 166], [102, 60]]);
});

// ---------------------------------------------------------------- Cooling Pools: the floor gives way
export const b4_pools = level({
  ...W, id: 'b4_pools', name: 'Cooling Pools', seed: 204, theme: poolsTheme,
  premise: 'Steam bursts from the cooling pools on a slow count, and the old foundry floor is giving way.',
  signature: { key: 'crumble', text: 'The old floor drops two steps behind you. Do not stop on it.' },
  landmark: { name: 'the quench tower', x: 172, y: 21, z: 97 },
  low: { h: -3.2, amp: 0.4, scale: 0.05 }, liquid: { kind: 'water', y: -0.4 },
  nodes: {
    start: { x: 28, z: 100, r: 10, h: 2.5 }, deckA: { x: 62, z: 100, r: 9, h: 2.5, bump: 0.05 }, deckB: { x: 100, z: 100, r: 9, h: 2.5, bump: 0.05, noFill: true }, deckC: { x: 138, z: 100, r: 9, h: 2.5, bump: 0.05 },
    quench: { x: 172, z: 103, r: 14, h: 4, noFill: true }, pumpN: { x: 80, z: 58, r: 11, h: 4 }, pipeN: { x: 124, z: 56, r: 10, h: 8, noFill: true }, basinS: { x: 100, z: 146, r: 12, h: 1.5 },
  },
  links: [
    { a: 'start', b: 'deckA', type: 'ramp', w: 6 }, { a: 'deckA', b: 'deckB', type: 'walk' }, { a: 'deckB', b: 'deckC', type: 'walk' }, { a: 'deckC', b: 'quench', type: 'ramp', w: 6 },
    { a: 'deckA', b: 'pumpN', type: 'ramp', w: 5 }, { a: 'pumpN', b: 'pipeN', type: 'gap', vent: { x: 88, z: 58, h: 9, pulse: [3.2, 1.8] } }, { a: 'pipeN', b: 'quench', type: 'ramp', w: 5 },   // loop: the steam road
    { a: 'deckB', b: 'basinS', type: 'ramp', w: 5 }, { a: 'basinS', b: 'deckC', type: 'ramp', w: 5 },      // loop: down through the south basin
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[28, 100, 13], [172, 100, 15], [124, 56, 11], [80, 51, 7]],
  missions: [
    { id: 'valves', kind: 'collect', title: 'Three valve wheels', goal: 'Find the three valve wheels and the steam will behave', reward: 'A Sunstone!', thanks: 'Steady as a kettle now.' },
    { id: 'steam', kind: 'rings', title: 'Steam glide', goal: 'Ride the steam up and glide through every ring', time: 28, reward: 'Treasure at the tower!', thanks: 'Light as a feather!' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('deckA', 180, 6), Math.PI / 2), H.elder(66, 94, 'This old floor will not hold. Keep running and it drops behind you, not under you.'), H.giver('valves', 58, 106), ...H.camp(62, 104, [['hopper', 2]], { r: 3, classic: true }));
  // the crumbling floor, in pads
  k.span('deckA', 'deckB', { y: 2.5, w: 4, crumble: true, pads: true, skin: 'slate', th: 0.8 }).span('deckB', 'deckC', { y: 2.5, w: 4, crumble: true, pads: true, skin: 'slate', th: 0.8 });
  k.add(H.gem(81, 100, 5, 3.15), H.gem(119, 100, 5, 3.15), H.steel(100, 96, [5, 5]));
  // north: pump house, the steam vent up to the pipe gallery, Puff on the high pipe
  k.add(H.enemy('spiked', 76, 62, 4), H.enemy('shield', 84, 52, 4), H.nest(72, 54), H.barrel(86, 64), H.crate(74, 66, [5, 5]));
  k.room(80, 50.4, 5, 4, 's', 'charge')(H.part('valves', 80, 50), H.secret('pumphouse', 80, 50.4, 2.4));
  k.add(...H.arc(90, 5, 58, 116, 8.5, 57, 3, 5, 2.5), H.lantern(...k.P('pipeN', 100, 6), 0), H.elder(128, 62, 'Steam comes and goes. Wait for the rush, then ride it up and hold jump to glide.'), H.enemy('spitter', 130, 50, 0), H.giver('steam', 118, 60));
  k.add(H.vent(124, 52, 10.5, { r: 2.2, pulse: [3.2, 1.8] })).box(H.block(124, 43.4, 3.4, 9, 13.2, 14, 'metal'));
  k.add(H.dragon('b4', 124, 41.4, 'free', { y: 14 }), H.gem(124, 46, 10, 14.65), H.secret('pipe', 124, 43.4, 3, { y: 14 }));
  k.add(H.ring('steam', 0, 130.4, 10.2, 60.4, 0.9), H.ring('steam', 1, 138, 8.6, 67, 0.9), H.ring('steam', 2, 146, 7, 74, 0.9), H.ring('steam', 3, 154, 5.6, 81, 0.9), H.chest(160, 92, [25, 25, 10, 10], 0.9, { wait: 'mission:steam' }));
  // south basin: a camp in the shallows, a valve in the thorns
  k.camp('basinS', [['brute', 1], ['stroller', 2], ['roller', 1]], { r: 4.6, prize: 'ironchest' });
  k.add(H.thicket(108, 154, 4.4, 4.4, { h: 2.2 }), H.part('valves', 108, 154), H.secret('thorns', 108, 154, 3), H.hay(92, 150), H.barrel(94, 140, [5, 10]), H.crate(106, 140));
  // deck C and the quench tower
  k.add(H.lantern(...k.P('deckC', 0, 6), 0), H.enemy('roller', 138, 96, 6), H.enemy('shield', 133, 96, 4), H.part('valves', 134, 106), H.steel(142, 94, [5, 10]));
  k.box(H.tower(172, 97, 6, 4, 19, 'slate', { start: 1 }), H.block(172, 97, 3.4, 3.4, 19, 21, 'slate'));
  k.add(H.elder(166, 110, 'Seen from the top, every pool is a path. Climb the tower and look.'), H.enemy('totem', 180, 108, 0), ...H.camp(164, 100, [['shield', 2]], { r: 3, classic: true }), H.enemy('shield', 178, 98, 4));
  k.cache('towertop', 174.3, 99.3, 'ironchest', [10, 25, 25]).add({ t: 'exit', x: 172, z: 112 }, { t: 'sunstone', id: 0, x: 60, z: 95, h: 1.3, wait: 'mission:valves' });
  // the lever that lowers a sound catwalk beside the crumbling floor (shortcut)
  k.add(H.lever(134, 94, 'catwalk'), H.plat(81, 2.5, 106.4, 22, 2.6, { wait: 'catwalk', skin: 'metal', shortcut: true, h: 0.8 }), H.plat(119, 2.5, 106.4, 22, 2.6, { wait: 'catwalk', skin: 'metal', h: 0.8 }));
  k.moths([[62, 100], [100, 100], [138, 100], [80, 60], [124, 58], [100, 144]], [[30, 100], [170, 108], [100, 150]]);
});
