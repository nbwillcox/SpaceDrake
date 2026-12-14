// Glimmerdeep: four hand-built levels underground. The realm's own words: bouncing mushrooms, dark you push back
// by breathing fire on crystals, bridges made of light, water you can drain, mirrors, and the grubbles under the floor.
import { level, FILL } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'glimmerdeep', theme: THEMES.crystal, scatter: SCATTER.crystal, music: 'crystal', fill: FILL };
const MUSH = { skin: 'mushroom', power: 22 };

// ---------------------------------------------------------------- Mushroom Hollow: bounce, bounce, bounce
export const d1_mushroom = level({
  ...W, id: 'd1_mushroom', name: 'Mushroom Hollow', seed: 401,
  premise: 'The hollow grows mushrooms as big as houses. The springy ones are the stairs.',
  signature: { key: 'bounce', text: 'Land on a pink mushroom and it throws you up to the next ledge. Chain them.' },
  landmark: { name: 'the giant mushroom', x: 139, y: 24, z: 63 },
  low: { h: 0.6, amp: 0.3, scale: 0.05 }, liquid: { kind: 'water', y: -0.4 },
  nodes: {
    start: { x: 30, z: 100, r: 10, h: 1.5 }, glade: { x: 68, z: 100, r: 13, h: 1.5 }, shelfA: { x: 92, z: 92, r: 8, h: 6.5, noFill: true }, shelfB: { x: 111, z: 82, r: 8, h: 11.5, noFill: true },
    cap: { x: 130, z: 72, r: 10, h: 16.5, noFill: true }, farEast: { x: 168, z: 98, r: 11, h: 6 }, pool: { x: 100, z: 134, r: 11, h: 1.2 }, dell: { x: 140, z: 138, r: 11, h: 2.5 },
  },
  links: [
    { a: 'start', b: 'glade', type: 'ramp', w: 7 },
    { a: 'glade', b: 'shelfA', type: 'gap', spring: { x: 79.4, z: 96.4, ...MUSH } }, { a: 'shelfA', b: 'shelfB', type: 'gap', spring: { x: 98.2, z: 88, ...MUSH } }, { a: 'shelfB', b: 'cap', type: 'gap', spring: { x: 116.6, z: 79, ...MUSH } },
    { a: 'cap', b: 'farEast', type: 'gap', oneWay: true, noBot: true },                                   // the high road: three bounces and a glide
    { a: 'glade', b: 'pool', type: 'ramp', w: 5 }, { a: 'pool', b: 'dell', type: 'ramp', w: 5 }, { a: 'dell', b: 'farEast', type: 'ramp', w: 5 },   // loop: the low road
    { a: 'shelfA', b: 'pool', type: 'gap', oneWay: true, noBot: true },                                   // loop: glide down from the first shelf
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 100, 13], [139, 63, 6], [140, 146, 7]],
  missions: [
    { id: 'spores', kind: 'collect', title: 'Five glow-spores', goal: 'Gather the five glow-spores before the grubbles eat them', reward: 'A Sunstone!', thanks: 'They will light the hollow for a year.' },
    { id: 'den', kind: 'camp', title: 'The grubble den', goal: 'Send the grubbles in the dell packing', reward: 'They were sitting on treasure!', thanks: 'The dell is quiet again.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('glade', 180, 9), Math.PI / 2), H.elder(62, 92, 'The pink mushrooms are springs. Jump on, hold jump at the top, and glide to the ledge.'), H.giver('spores', 64, 108), ...H.camp(74, 108, [['hopper', 2]], { r: 3 }), H.part('spores', 60, 98, 'toy'));
  // the three shelves: a spore on each, and the long glide off the cap
  k.add(H.part('spores', 94, 94, 'toy'), H.steel(88, 90, [5, 5]), H.part('spores', 112, 84, 'toy'), H.crate(108, 80, [5, 5]), H.elder(126, 76, 'Three bounces up. From here the whole hollow is one long glide away.'), H.enemy('spitter', 134, 78, 0), H.barrel(128, 68, [5, 5]));
  // the giant mushroom over the cap: one more bounce, and Spore is sitting on top
  k.box(H.block(139, 63, 7, 7, 20, 21.6, 'mushroom')).add(H.spring(134, 67, { skin: 'mushroom', power: 22, y: 16.5 }), H.dragon('d1', 139.6, 62.4, 'free', { y: 21.6 }), H.gem(137, 65, 25, 22.25), H.secret('bigcap', 139, 63, 3.4, { y: 21.6 }));
  k.add(...H.arc(138, 16.5, 76, 160, 7, 92, 4, 2, 1));
  // the pool: grubbles under the mud, a spore on the islet
  k.add(H.enemy('burrower', 96, 130, 6), H.enemy('burrower', 106, 138, 6, { classic: true }), H.enemy('stroller', 100, 140, 4), H.part('spores', 104, 128, 'toy'), H.hay(94, 138), H.barrel(108, 130));
  // the dell: the den (a camp), and a strongroom the roots have grown over
  k.add(H.giver('den', 128, 130), H.lantern(...k.P('dell', 180, 9), 0));
  k.camp('dell', [['brute', 1], ['burrower', 2], ['shield', 1]], { r: 4.2, m: 'den', ang: 0, rad: 4.5 });
  k.add(H.chest(140, 132, [25, 25, 10, 10], 0, { wait: 'mission:den' }));
  k.room(140, 146.4, 5, 4, 'n', 'flame')(H.ironchest(140, 147, [10, 10, 25], Math.PI), H.secret('roots', 140, 146.4, 2.4));
  // far east: the way out
  k.add(H.lantern(...k.P('farEast', 250, 8), 0), H.elder(172, 104, 'A grubble is only dirt until it pops up. Wait for it, then strike.'), H.enemy('totem', 174, 92, 0), H.enemy('spiked', 162, 104, 4), H.enemy('spiked', 164, 92, 4, { classic: true }), H.nest(176, 100), H.part('spores', 160, 98, 'toy'), H.steel(170, 90, [5, 10]), { t: 'exit', x: 168, z: 98 });
  // a lever that grows a mushroom stair by the start (shortcut)
  k.add(H.lever(160, 104, 'stair'), H.spring(44, 108, { skin: 'mushroom', power: 26, wait: 'stair', shortcut: true }), { t: 'sunstone', id: 0, x: 66, z: 104, h: 1.3, wait: 'mission:spores' });
  k.box(H.block(50, 112, 6, 6, 6.4, 8, 'mushroom')).cache('firstcap', 50, 112, 'steelcrate', [10, 10], { y: 8 });
  k.corners([[26, 30], [26, 172], [176, 172]], [['stroller', 2], ['hopper', 1]]);
  k.moths([[68, 100], [100, 132], [140, 136], [168, 100], [92, 94], [130, 74]], [[30, 100], [112, 84], [150, 120]]);
});

// ---------------------------------------------------------------- Prism Caves: push back the dark
export const d2_prism = level({
  ...W, id: 'd2_prism', name: 'Prism Caves', seed: 402, dark: { far: 30, step: 16, max: 130 },
  premise: 'It is dark in the Prism Caves. The crystals will light the way, if someone breathes fire on them.',
  signature: { key: 'dark', text: 'Breathe fire on a crystal: the dark draws back and a bridge of light appears.' },
  landmark: { name: 'the great prism', x: 174, y: 24, z: 93 },
  low: { h: -3.2, amp: 0.4, scale: 0.05 }, liquid: { kind: 'water', y: -0.4 },
  nodes: {
    start: { x: 30, z: 100, r: 10, h: 2 }, cave1: { x: 64, z: 100, r: 11, h: 2, bump: 0.05 }, cave2: { x: 104, z: 100, r: 11, h: 2, bump: 0.05 }, cave3: { x: 144, z: 100, r: 11, h: 2, bump: 0.05 },
    exitCave: { x: 174, z: 103, r: 13, h: 4, noFill: true }, ledgeN: { x: 84, z: 62, r: 9, h: 8 }, galleryN: { x: 124, z: 60, r: 9, h: 9 }, poolS: { x: 104, z: 142, r: 11, h: 1.4 }, isle: { x: 150, z: 146, r: 7, h: 2, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 'cave1', type: 'ramp', w: 6 }, { a: 'cave1', b: 'cave2', type: 'walk' }, { a: 'cave2', b: 'cave3', type: 'walk' }, { a: 'cave3', b: 'exitCave', type: 'ramp', w: 6 },
    { a: 'cave1', b: 'ledgeN', type: 'ramp', w: 5 }, { a: 'ledgeN', b: 'galleryN', type: 'ramp', w: 5 }, { a: 'galleryN', b: 'cave3', type: 'gap', oneWay: true, noBot: true },     // loop: the high gallery
    { a: 'cave2', b: 'poolS', type: 'ramp', w: 5 }, { a: 'poolS', b: 'cave3', type: 'ramp', w: 5 },                                                                              // loop: the south pool
    { a: 'cave3', b: 'isle', type: 'walk' },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 100, 13], [174, 97, 14], [84, 55, 7]],
  missions: [
    { id: 'glow', kind: 'beacons', title: 'Wake the crystals', goal: 'Breathe fire on all five crystals', reward: 'A bridge of light to the island!', thanks: 'The caves are glowing!' },
    { id: 'thief', kind: 'chase', title: 'Stop, thief!', goal: 'Catch the Pilferling in the dark. It has the Sunstone.', reward: 'A Sunstone!', thanks: 'Even in the dark!' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.elder(34, 94, 'Dark, is it not? Breathe on the crystals. Every one you wake pushes the dark back.'), { t: 'glow', x: 174, y: 22, z: 93, color: 0x9ff4ff, size: 22 });
  // crystal 1 and the first bridge of light
  k.add(H.brazier(...k.P('cave1', 20, 8), 'b1', { skin: 'crystal', m: 'glow' }), H.lantern(...k.P('cave1', 180, 7), Math.PI / 2), H.giver('glow', 60, 108), ...H.camp(60, 94, [['hopper', 2]], { r: 3 }), H.barrel(68, 108), H.steel(58, 104));
  k.span('cave1', 'cave2', { y: 2, w: 4.4, wait: 'b1', skin: 'light', th: 0.5 });
  // crystal 2 and the second bridge
  k.add(H.brazier(...k.P('cave2', 20, 8), 'b2', { skin: 'crystal', m: 'glow' }), H.enemy('burrower', 100, 96, 6), H.enemy('burrower', 108, 104, 6, { classic: true }), H.crate(100, 106, [5, 5]), H.elder(108, 94, 'A bridge of light is as solid as stone, for as long as its crystal burns.'));
  k.span('cave2', 'cave3', { y: 2, w: 4.4, wait: 'b2', skin: 'light', th: 0.5 });
  // the high gallery: two more crystals in the dark, a strongroom
  k.add(H.brazier(...k.P('ledgeN', 200, 5), null, { skin: 'crystal', m: 'glow' }), H.enemy('spiked', 88, 66, 4), H.enemy('spitter', 80, 58, 0), H.hay(88, 58));
  k.room(84, 54.6, 4.6, 3.6, 's', 'charge')(H.ironchest(84, 54.4, [10, 10, 25], 0), H.secret('strongroom', 84, 54.6, 2.2));
  k.add(H.brazier(...k.P('galleryN', 250, 5), null, { skin: 'crystal', m: 'glow' }), ...H.camp(126, 62, [['shield', 2]], { r: 3 }), H.steel(120, 56, [5, 10]), ...H.arc(128, 9, 68, 140, 3, 92, 3, 2, 0.8));
  // the south pool: the thief, and a crystal behind thorns
  k.add(H.giver('thief', 98, 136), { t: 'thief', x: 106, z: 144, patrol: 12, sunstone: 0, m: 'thief' }, H.enemy('burrower', 110, 138, 6), H.enemy('stroller', 98, 146, 4), H.barrel(110, 146, [5, 5]), H.crate(96, 140));
  k.add(H.thicket(104, 150.6, 5, 4, { h: 2.2 }), H.steel(104, 150.6, [10, 10]), H.secret('thorns', 104, 150.6, 3));
  // cave 3, the last crystal, and the island where Prism waits for the light
  k.add(H.lantern(...k.P('cave3', 0, 7), 0), H.brazier(...k.P('cave3', 200, 8), null, { skin: 'crystal', m: 'glow' }), H.enemy('brute', 146, 96, 4), H.enemy('shield', 140, 106, 4), H.crate(150, 106));
  k.span('cave3', 'isle', { y: 2, w: 4, wait: 'mission:glow', skin: 'light', th: 0.5 });
  k.add(H.dragon('d2', 151, 147, 'cage'), H.gem(148, 148, 25), H.chest(152.6, 143.6, [25, 10, 10], 2.4));
  // the great prism over the way out
  k.box(H.tower(174, 97, 6, 4, 20, 'crystal', { start: 1, ledgeSkin: 'crystal' }), H.block(174, 97, 3, 3, 20, 24, 'crystal'));
  k.add(H.elder(168, 110, 'Light a thing and see what it is. That works for more than crystals.'), H.enemy('totem', 182, 108, 0), H.enemy('shield', 166, 100, 4), H.enemy('spiked', 180, 98, 4), { t: 'exit', x: 174, z: 112 });
  k.cache('prismtop', 176.2, 99.2, 'ironchest', [10, 25, 25]);
  k.add(H.lever(180, 104, 'glowpath'), H.plat(84, 2.2, 106.4, 22, 2.6, { wait: 'glowpath', skin: 'crystal', shortcut: true, h: 0.6 }), H.plat(124, 2.2, 106.4, 22, 2.6, { wait: 'glowpath', skin: 'crystal', h: 0.6 }));
  k.moths([[64, 100], [104, 100], [144, 100], [84, 64], [124, 62], [104, 140]], [[30, 100], [150, 146], [172, 108]]);
});

// ---------------------------------------------------------------- Tide Chambers: pull the plug
export const d3_tide = level({
  ...W, id: 'd3_tide', name: 'Tide Chambers', seed: 403,
  premise: 'The chambers are flooded to the brim. Somewhere under all that water is the way out.',
  signature: { key: 'drain', text: 'Ram a sluice lever and the water drops, uncovering the floor below.' },
  landmark: { name: 'the sluice wheel', x: 140, y: 21, z: 93 },
  low: { h: -3.4, amp: 0.4, scale: 0.05 }, liquid: { kind: 'water', y: 5.2 },
  nodes: {
    start: { x: 30, z: 100, r: 10, h: 7 }, rimW: { x: 64, z: 100, r: 11, h: 7 }, basin1: { x: 102, z: 100, r: 13, h: 3.4 }, rimE: { x: 140, z: 101, r: 13, h: 7, noFill: true },
    northWalk: { x: 102, z: 56, r: 10, h: 8 }, basin2: { x: 132, z: 144, r: 12, h: 0.8, noFill: true }, sump: { x: 168, z: 152, r: 8, h: 0.8, noFill: true },
  },
  links: [
    { a: 'start', b: 'rimW', type: 'ramp', w: 6 }, { a: 'rimW', b: 'basin1', type: 'ramp', w: 6 }, { a: 'basin1', b: 'rimE', type: 'ramp', w: 6 },
    { a: 'rimW', b: 'northWalk', type: 'ramp', w: 5 }, { a: 'northWalk', b: 'rimE', type: 'ramp', w: 5 },                    // loop: the dry walk round the north
    { a: 'rimE', b: 'basin2', type: 'ramp', w: 5 }, { a: 'basin1', b: 'basin2', type: 'ramp', w: 5 }, { a: 'basin2', b: 'sump', type: 'ramp', w: 5 },   // loop: down through the chambers
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 100, 13], [140, 96, 14], [102, 49, 7]],
  missions: [
    { id: 'pearls', kind: 'collect', title: 'Four pearls', goal: 'Find the four pearls the water was hiding', reward: 'A Sunstone!', thanks: 'They were under our noses all along.' },
    { id: 'crabs', kind: 'camp', title: 'Clear the low chamber', goal: 'Chase the squatters off the bottom chamber', reward: 'Their hoard is yours!', thanks: 'Home, sweet soggy home.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('rimW', 180, 7), Math.PI / 2), H.elder(60, 92, 'All this water has to go somewhere. Find the sluice lever. It is metal: you know what to do.'), H.giver('pearls', 60, 108), ...H.camp(68, 108, [['hopper', 2]], { r: 3 }), H.barrel(58, 96), H.crate(70, 92, [5, 5]));
  // first sluice: the upper chamber drains, and a pearl and a road appear
  k.add(H.lever(...k.P('rimW', 20, 8), 's1'), { t: 'tide', group: 's1', x: 102, z: 100, y: 2.6 });
  k.add(H.part('pearls', 102, 104, 'toy'), H.enemy('burrower', 98, 96, 6), H.enemy('stroller', 106, 104, 4), H.steel(96, 104, [5, 10]), H.gem(102, 96, 10), H.gem(108, 98, 5), H.ironchest(110, 106, [10, 10, 25], 0.8));
  // the north walk: dry, long, and guarded
  k.add(H.enemy('spiked', 98, 60, 4), H.enemy('spiked', 106, 54, 4, { classic: true }), H.enemy('spitter', 108, 60, 0), H.hay(96, 54), H.part('pearls', 104, 62, 'toy'));
  k.room(102, 48.6, 4.6, 3.6, 's', 'flame')(H.steel(102, 48.4, [10, 10]), H.secret('boathouse', 102, 48.6, 2.2));
  // the east rim: the sluice wheel and the second lever
  k.box(H.tower(140, 94, 6, 7, 19, 'slate', { start: 1 })).add({ t: 'wheel', x: 140, y: 16, z: 97.6, r: 5, w: 1.2, period: 12 }, H.lantern(...k.P('rimE', 110, 9), 0), H.elder(134, 108, 'One lever, one chamber. The trail from each shows you which water it will take.'));
  k.add(H.lever(...k.P('rimE', 60, 10), 's2'), { t: 'tide', group: 's2', x: 132, z: 144, y: 0 }, ...H.camp(146, 106, [['shield', 2]], { r: 3 }), H.enemy('totem', 148, 96, 0), H.crate(132, 100), H.barrel(148, 110, [5, 5]));
  k.cache('wheeltop', 142.2, 96.2, 'ironchest', [10, 25, 25]);
  // the bottom chamber: the squatters, Ripple in a cage on the floor, two more pearls
  k.add(H.giver('crabs', 134, 118));
  k.camp('basin2', [['brute', 1], ['burrower', 1], ['stroller', 2]], { r: 4.4, m: 'crabs', ang: 200, rad: 3 });
  k.add(H.dragon('d3', 136, 150, 'cage'), H.part('pearls', 126, 148, 'toy'), H.part('pearls', 138, 140, 'toy'), H.gem(128, 138, 10), H.chest(124, 142, [25, 25, 10, 10], 0.4, { wait: 'mission:crabs' }), H.secret('seabed', 136, 150, 3, { clue: false }));
  k.add(H.elder(164, 148, 'Dry at last. Wood burns, metal gets charged, and water... water you send away.'), H.enemy('shield', 170, 146, 4), H.nest(162, 156), { t: 'exit', x: 168, z: 152 }, { t: 'sunstone', id: 0, x: 62, z: 104, h: 1.3, wait: 'mission:pearls' });
  // a lever in the sump that opens the old overflow: an updraft straight back up to the rim (shortcut)
  k.add(H.lever(172, 156, 'overflow'), H.vent(...k.P('basin2', 290, 9), 14.5, { wait: 'overflow', shortcut: true }));
  k.moths([[64, 100], [102, 58], [140, 104], [102, 100], [132, 142], [166, 150]], [[30, 100], [140, 110], [100, 60]]);
});

// ---------------------------------------------------------------- Echo Tunnels: two mirrors and a door
export const d4_echo = level({
  ...W, id: 'd4_echo', name: 'Echo Tunnels', seed: 404,
  premise: 'A beam of light, two brass mirrors, and a crystal door that has not opened in a hundred years.',
  signature: { key: 'mirror', text: 'Light the lamp, then ram each mirror round: the beam bends to the crystal door.' },
  landmark: { name: 'the sounding stone', x: 150, y: 21, z: 93 },
  low: { h: 1.0, amp: 0.25, scale: 0.05 },
  nodes: {
    start: { x: 30, z: 100, r: 10, h: 2 }, hallA: { x: 66, z: 100, r: 12, h: 2 }, hallB: { x: 108, z: 68, r: 12, h: 2.4 }, hallC: { x: 108, z: 134, r: 12, h: 2 },
    hallD: { x: 150, z: 101, r: 13, h: 2.6, noFill: true }, exitHall: { x: 178, z: 130, r: 8, h: 3, noFill: true },
  },
  links: [
    { a: 'start', b: 'hallA', type: 'ramp', w: 7 }, { a: 'hallA', b: 'hallB', type: 'ramp', w: 6 }, { a: 'hallB', b: 'hallD', type: 'ramp', w: 6 },     // loop: the north tunnel
    { a: 'hallA', b: 'hallC', type: 'ramp', w: 6 }, { a: 'hallC', b: 'hallD', type: 'ramp', w: 6 },                                                    // loop: the south tunnel
    { a: 'hallD', b: 'exitHall', type: 'ramp', w: 6 }, { a: 'hallB', b: 'hallC', type: 'ramp', w: 5 },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 100, 13], [150, 96, 14], [108, 58, 9], [66, 91, 6]],
  missions: [
    { id: 'echoes', kind: 'bells', title: 'Wake the echoes', goal: 'Ram the three echo bells and listen', reward: 'A Sunstone!', thanks: 'Hello... hello... hello!' },
    { id: 'swarm', kind: 'arena', title: 'Grubble swarm', goal: 'Stand your ground in the south hall', needStart: true, reward: 'The hall chest opens!', thanks: 'Not one left under the floor.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('hallA', 180, 8), Math.PI / 2), H.elder(62, 108, 'Light travels straight until a mirror turns it. Follow the beam and you will see what to do.'), H.giver('echoes', 70, 108), H.bell(...k.P('hallA', 300, 8), { m: 'echoes' }), ...H.camp(72, 94, [['hopper', 2]], { r: 3 }));
  // tunnel roofs over the south loop
  k.box(H.block(86, 118, 9, 22, 7.4, 8.2, 'dark'), H.block(130, 118, 9, 22, 7.6, 8.4, 'dark'));
  // the lamp, the two mirrors and the beams that join them up
  k.add(H.brazier(66, 92, 'door', { skin: 'crystal', fires: 'f0' }), H.lever(108, 60, 'door', { skin: 'mirror', fires: 'f1' }), H.lever(150, 60, 'door', { skin: 'mirror', fires: 'f2', y: k.h(150, 60) }));
  k.add({ t: 'beam', x: 66, z: 92, x1: 108, z1: 60, y: 4.4, wait: 'f0' }, { t: 'beam', x: 108, z: 60, x1: 150, z1: 60, y: 4.4, wait: 'f1' }, { t: 'beam', x: 150, z: 60, x1: 150, z1: 84, y: 4.4, wait: 'f2' });
  k.add(...H.camp(104, 72, [['shield', 2]], { r: 3.2 }), H.enemy('spitter', 114, 64, 0), H.bell(...k.P('hallB', 200, 8), { m: 'echoes' }), H.steel(112, 74, [5, 10]), H.crate(100, 64));
  k.box(H.block(150, 60, 5, 5, 0, k.h(150, 60) - 0.01 > 2 ? k.h(150, 60) : 2.4, 'stone'));
  // the south hall: the swarm
  k.add(H.giver('swarm', 100, 126), H.bell(...k.P('hallC', 30, 8), { m: 'echoes' }), H.hay(114, 140), H.barrel(102, 142, [5, 5]));
  k.camp('hallC', [['burrower', 2], ['stroller', 1]], { m: 'swarm', wave: 0, r: 4 }).camp('hallC', [['burrower', 2], ['spiked', 1]], { m: 'swarm', wave: 1, r: 5, turn: 1.3 });
  k.add(H.ironchest(108, 134, [25, 25, 10], 0, { wait: 'mission:swarm' }));
  k.room(108, 144.6, 4.6, 3.6, 'n', 'flame')(H.steel(108, 145, [10, 10]), H.secret('cellar', 108, 144.6, 2.2));
  // hall D: the sounding stone, and the crystal door with Echo behind it
  k.box(H.tower(150, 94, 6, 2.6, 17, 'crystal', { start: 1, ledgeSkin: 'crystal' }), H.block(150, 94, 3, 3, 17, 21, 'crystal'), H.alcove(164, 100, 5, 5.4, 2.5, 5, 'w', 'crystal'));
  k.add(H.gate(161.1, 100, 0.8, 6.8, 'door', { y: 2.6, h: 4.6 }), H.dragon('d4', 165, 101, 'cage', { y: 2.6 }), { ...H.elder(165.4, 98.4, 'A hundred years behind that door. Thank you for the light!'), y: 2.6 }, H.secret('crystalroom', 164, 100, 2.6, { y: 2.6 }));
  k.add(H.lantern(...k.P('hallD', 120, 9), 0), H.enemy('brute', 154, 107, 4), H.enemy('totem', 142, 96, 0), H.crate(156, 110, [5, 5]), H.barrel(144, 110));
  k.cache('stonetop', 152.2, 96.2, 'ironchest', [10, 25, 25]);
  // the way out, and a lever that opens the old side passage (shortcut)
  k.add(H.elder(174, 124, 'Echo is the only one who answers back down here. Do come again!'), H.enemy('shield', 180, 126, 4), H.enemy('spiked', 174, 134, 4), { t: 'exit', x: 178, z: 130 }, { t: 'sunstone', id: 0, x: 64, z: 104, h: 1.3, wait: 'mission:echoes' });
  k.add(H.lever(182, 132, 'passage'), H.vent(...k.P('start', 300, 6), 8, { wait: 'passage', shortcut: true }), H.plat(38.6, 7, 91, 5, 5, { wait: 'passage', skin: 'crystal', h: 0.8 }), H.gem(38.6, 91, 25, 7.65));
  k.corners([[26, 30], [26, 172], [176, 26]], [['stroller', 2], ['burrower', 1]]);
  k.moths([[66, 100], [108, 70], [108, 132], [150, 104], [176, 130], [96, 128]], [[30, 100], [140, 112], [150, 70]]);
});
