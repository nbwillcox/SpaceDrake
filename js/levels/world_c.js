// Mistral Heights: four hand-built levels among the clouds. The realm's own words: long glides, updrafts in chains,
// drifting cloud rafts, wind you can turn with a brass vane, a race against a swift, and the divebills overhead.
import { level, FILL } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'mistral', theme: THEMES.sky, scatter: SCATTER.sky, music: 'gale', fill: FILL };
const VOID = { low: { h: -30, amp: 1.2, scale: 0.03 }, liquid: { kind: 'cloud', y: -26.5 }, rimH: 0 };

// ---------------------------------------------------------------- Skybridge: rafts of cloud
export const c1_skybridge = level({
  ...W, ...VOID, id: 'c1_skybridge', name: 'Skybridge', seed: 301,
  premise: 'The old skybridge fell into the clouds long ago. Rafts of cloud drift where it stood.',
  signature: { key: 'cloudraft', text: 'Step onto a drifting cloud raft and let it carry you across.' },
  landmark: { name: 'the gatehouse tower', x: 172, y: 26, z: 96 },
  nodes: {
    start: { x: 28, z: 100, r: 10, h: 8 }, pierW: { x: 60, z: 100, r: 9, h: 8, bump: 0.05 }, mid: { x: 100, z: 100, r: 9, h: 8, bump: 0.05, noFill: true }, pierE: { x: 140, z: 100, r: 9, h: 8, bump: 0.05 },
    gate: { x: 172, z: 103, r: 14, h: 10, noFill: true }, crown: { x: 104, z: 62, r: 8, h: 18, noFill: true }, lowS: { x: 100, z: 146, r: 10, h: 2 },
  },
  links: [
    { a: 'start', b: 'pierW', type: 'ramp', w: 6 }, { a: 'pierW', b: 'mid', type: 'walk', ride: true }, { a: 'mid', b: 'pierE', type: 'walk', ride: true }, { a: 'pierE', b: 'gate', type: 'ramp', w: 6 },
    { a: 'mid', b: 'crown', type: 'gap', oneWay: true, vent: { x: 101.5, z: 94, h: 15 } }, { a: 'crown', b: 'pierE', type: 'gap', oneWay: true, noBot: true },     // loop: up the updraft, down the long glide
    { a: 'mid', b: 'lowS', type: 'gap', oneWay: true, noBot: true }, { a: 'lowS', b: 'mid', type: 'gap', oneWay: true, vent: { x: 100, z: 139, h: 18 } },        // loop: down to the low isle and back
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[28, 100, 13], [172, 98, 15], [60, 93, 7]],
  missions: [
    { id: 'stones', kind: 'collect', title: 'Four bridge stones', goal: 'Find the four keystones of the fallen bridge', reward: 'A Sunstone!', thanks: 'One day we will build it again.' },
    { id: 'glide', kind: 'rings', title: 'Crown glide', goal: 'Leap from the crown and glide through every ring', time: 26, reward: 'Treasure on the east pier!', thanks: 'Like a leaf on the wind!' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('pierW', 180, 6), Math.PI / 2), H.elder(64, 106, 'A cloud raft will hold you. Step on when it comes close, and step off at the far side.'), H.giver('stones', 56, 106), ...H.camp(62, 96, [['hopper', 2]], { r: 3, classic: true }));
  k.room(60, 92.6, 4.4, 3.6, 's', 'charge')(H.part('stones', 60, 92.4), H.secret('pierstore', 60, 92.6, 2.2));
  // the two rafts, and the lonely cloud below the second one where Gust is stuck
  k.add(H.plat(80, 8, 100, 4.6, 4.6, { skin: 'cloud', h: 1.2, move: { amp: [8.4, 0, 0], period: 10 } }), H.plat(120, 8, 100, 4.6, 4.6, { skin: 'cloud', h: 1.2, move: { amp: [8.4, 0, 0], period: 10, phase: 0.5 } }));
  k.box(H.block(120, 113, 5.4, 5.4, 3.8, 5, 'cloud')).add(H.dragon('c1', 119, 113.6, 'free', { y: 5 }), H.vent(121.6, 111.6, 10, { r: 1.8, y: 5 }), ...H.arc(120, 8, 102, 120, 5, 111, 2, 2, 0.3));
  k.add(H.enemy('diver', 100, 104, 5), H.steel(96, 104, [5, 5]), H.crate(104, 96));
  // the crown: up the updraft, then the ring glide down to the east pier
  k.add(...H.arc(102, 9, 92, 104, 18, 70, 3, 5, 2), H.elder(100, 60, 'From up here you can glide a very long way. Hold jump, and look where you want to land.'), H.giver('glide', 108, 58), H.enemy('spitter', 102, 56, 0), H.part('stones', 99, 66), H.barrel(108, 64, [5, 5]), H.steel(106, 58, [10, 5]));
  k.add(H.ring('glide', 0, 109, 19.6, 67.4, 0.76), H.ring('glide', 1, 115.6, 16.6, 74.4, 0.76), H.ring('glide', 2, 122.4, 13.8, 81.6, 0.76), H.ring('glide', 3, 129.2, 11.2, 88.8, 0.76), H.chest(140, 94, [25, 25, 10, 10], 0, { wait: 'mission:glide' }));
  // the low isle: a camp, a keystone in the thorns
  k.camp('lowS', [['brute', 1], ['stroller', 2], ['spiked', 1]], { r: 4.4, prize: 'ironchest' });
  k.add(H.thicket(94, 152, 4.4, 4.4, { h: 2.2 }), H.part('stones', 94, 152), H.secret('thorns', 94, 152, 3), H.hay(106, 150), H.crate(104, 142, [5, 5]));
  // east pier and the gatehouse
  k.add(H.lantern(...k.P('pierE', 0, 6), 0), H.enemy('diver', 138, 106, 5), ...H.camp(135, 97, [['stroller', 2]], { r: 2.6 }), H.crate(144, 106), H.barrel(134, 104));
  k.box(H.tower(172, 96, 6, 10, 24, 'stone', { start: 1 }), H.block(172, 96, 3.4, 3.4, 24, 26, 'stone'));
  k.add(H.elder(166, 110, 'Shields are metal: charge them. A divebill is neither: catch it after it lands.'), ...H.camp(164, 100, [['shield', 2]], { r: 3 }), H.enemy('totem', 180, 108, 0), H.enemy('diver', 176, 110, 5), H.steel(180, 100, [5, 10]), H.part('stones', 179.6, 94));
  k.cache('towertop', 174.3, 98.3, 'ironchest', [10, 25, 25]).add({ t: 'exit', x: 172, z: 112 }, { t: 'sunstone', id: 0, x: 58, z: 96.5, h: 1.3, wait: 'mission:stones' });
  // the lever that calls the old bridge stones back into place (shortcut)
  k.add(H.lever(164, 108, 'span'), H.plat(120, 8, 105.4, 22.4, 3, { wait: 'span', skin: 'stone', shortcut: true, h: 1 }), H.plat(80, 8, 105.4, 22.4, 3, { wait: 'span', skin: 'stone', h: 1 }));
  k.moths([[60, 100], [100, 100], [140, 100], [104, 64], [100, 144], [170, 108]], [[30, 100], [120, 113], [176, 104]]);
});

// ---------------------------------------------------------------- Windward Isles: turn the wind
export const c2_windward = level({
  ...W, ...VOID, id: 'c2_windward', name: 'Windward Isles', seed: 302,
  premise: 'A gale blows across the isles, the wrong way. The brass weathercock decides where it goes.',
  signature: { key: 'vane', text: 'Ram the brass vane and the wind swings round: glide with it across the wide gaps.' },
  landmark: { name: 'the weathercock', x: 64, y: 22, z: 79 },
  nodes: {
    start: { x: 30, z: 150, r: 10, h: 10 }, isle1: { x: 64, z: 128, r: 11, h: 10 }, vaneIsle: { x: 64, z: 84, r: 10, h: 12, noFill: true }, nIsle: { x: 112, z: 74, r: 9, h: 12 },
    isle2: { x: 114, z: 128, r: 11, h: 10 }, isle3: { x: 150, z: 100, r: 11, h: 12 }, exitIsle: { x: 172, z: 62, r: 10, h: 14, noFill: true },
    high: { x: 136, z: 150, r: 8, h: 18, noFill: true }, lee: { x: 182, z: 130, r: 6, h: 10, noFill: true },
  },
  links: [
    { a: 'start', b: 'isle1', type: 'ramp', w: 6 }, { a: 'isle1', b: 'vaneIsle', type: 'ramp', w: 5 }, { a: 'vaneIsle', b: 'nIsle', type: 'walk', ride: true }, { a: 'nIsle', b: 'isle3', type: 'ramp', w: 5 },
    { a: 'isle1', b: 'isle2', type: 'gap', oneWay: true, needs: 'wind' },                                    // the wide gap: only with the wind behind you
    { a: 'isle2', b: 'isle3', type: 'ramp', w: 5 }, { a: 'isle3', b: 'exitIsle', type: 'ramp', w: 5 },
    { a: 'isle2', b: 'high', type: 'gap', oneWay: true, vent: { x: 120, z: 134, h: 14 } }, { a: 'high', b: 'isle3', type: 'gap', oneWay: true, noBot: true },
    { a: 'isle3', b: 'lee', type: 'gap', oneWay: true, needs: 'wind', noBot: true }, { a: 'lee', b: 'isle3', type: 'gap', oneWay: true, vent: { x: 179.4, z: 127.4, h: 16 } },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2 - 0.5, clear: [[30, 150, 13], [64, 82, 10], [112, 67, 7]],
  missions: [
    { id: 'storm', kind: 'beacons', title: 'Storm beacons', goal: 'Light the three storm beacons for the ships of the air', reward: 'The harbour chest is yours!', thanks: 'They can see their way home now.' },
    { id: 'thief', kind: 'chase', title: 'Stop, thief!', goal: 'Catch the Pilferling that snatched the Sunstone', reward: 'A Sunstone!', thanks: 'Quick as the wind!' },
  ],
}, (k, H) => {
  k.teach(28, 154);
  k.add(H.lantern(...k.P('isle1', 200, 7), 0), H.elder(60, 134, 'Feel that headwind? Nothing glides far against it. Find what turns the wind.'), ...H.camp(68, 122, [['hopper', 2]], { r: 3 }), H.enemy('diver', 70, 132, 5), H.barrel(70, 134), H.steel(58, 122));
  // the weathercock: a brass vane on a stone needle. Ram it and both gales swing round.
  k.box(H.block(64, 79, 2.6, 2.6, 11, 22, 'stone'));
  k.add(H.lever(64, 86, 'wind', { skin: 'vane' }), ...H.camp(64, 90, [['shield', 2]], { r: 3.4 }), H.crate(58, 80, [5, 5]), H.steel(70, 80, [5, 10]));
  k.add({ t: 'gust', id: 'g1', x: 89, z: 128, y: 2, r: 15, h: 18, dx: -1, dz: 0, force: 24 }, { t: 'turn', group: 'wind', gust: 'g1', x: 89, z: 128, y: 10, dx: 1, dz: 0 });
  k.add({ t: 'gust', id: 'g2', x: 167, z: 116, y: 2, r: 15, h: 18, dx: -0.75, dz: -0.66, force: 24 }, { t: 'turn', group: 'wind', gust: 'g2', x: 167, z: 116, y: 12, dx: 0.75, dz: 0.66 });
  k.add(...H.arc(75, 10, 128, 103, 10, 128, 4, 2, 0.6));
  // the slow way round: a cloud raft to the north isle
  k.add(H.plat(88, 12, 79, 4.6, 4.6, { skin: 'cloud', h: 1.2, move: { amp: [11.6, 0, 0], period: 14 } }));
  k.add(H.brazier(...k.P('nIsle', 200, 5), null, { m: 'storm' }), H.enemy('spiked', 116, 78, 4), H.enemy('spiked', 108, 70, 4, { classic: true }), H.enemy('spitter', 116, 70, 0), H.hay(106, 78));
  k.room(112, 66.6, 4.4, 3.6, 's', 'flame')(H.steel(112, 66.4, [10, 10]), H.secret('boathouse', 112, 66.6, 2.2));
  // isle 2: the thief, the second beacon, the updraft to the high isle
  k.add(H.lantern(...k.P('isle2', 300, 7), 0), H.giver('thief', 108, 122), { t: 'thief', x: 116, z: 130, patrol: 12, sunstone: 0, m: 'thief' }, H.brazier(...k.P('isle2', 60, 7), null, { m: 'storm' }), H.enemy('diver', 108, 128, 5), ...H.camp(110, 134, [['stroller', 2]], { r: 3 }), H.crate(121, 130));
  k.add(...H.arc(121, 11, 136, 132, 18.5, 146, 3, 5, 2)).cache('highisle', 137, 151, 'ironchest', [10, 25, 25]).add(H.gem(133, 148, 10), ...H.arc(138, 18, 144, 146, 12.5, 112, 4, 2, 1));
  // isle 3: the third beacon, the guard, and the leeward glide to where Vane is perched
  k.add(H.giver('storm', 144, 104), H.brazier(...k.P('isle3', 120, 7), null, { m: 'storm' }), H.enemy('brute', 152, 96, 4), H.enemy('shield', 146, 94, 4), H.elder(156, 104, 'With the wind at your back the far isle is one easy glide. Against it, do not even try.'), H.barrel(154, 108, [5, 5]));
  k.add(H.chest(148, 106, [25, 25, 10, 10], 0.4, { wait: 'mission:storm' }), ...H.arc(158, 12, 106, 176, 10.5, 126, 3, 2, 0.6), H.dragon('c2', 183, 131, 'free'), H.gem(180, 132, 25));
  // the way out
  k.box(H.block(176.4, 56, 4, 4, 12, 15.4, 'stone')).cache('nook', 176.4, 56, 'steelcrate', [10, 10], { clue: [171, 57] });
  k.add(H.elder(166, 64, 'Turn the vane, and the whole sky is a road.'), H.enemy('totem', 176, 66, 0), H.enemy('diver', 168, 58, 5), { t: 'exit', x: 172, z: 62 });
  // a lever on the last isle that anchors a cloud by the wide gap for good (shortcut)
  k.add(H.lever(166, 58, 'anchor'), H.plat(89, 10, 133.6, 30, 3.4, { wait: 'anchor', skin: 'cloud', shortcut: true, h: 1.2 }));
  k.moths([[64, 128], [64, 88], [112, 76], [114, 128], [150, 100], [172, 66]], [[30, 150], [136, 150], [182, 130]]);
});

// ---------------------------------------------------------------- Sunken Library: the chain of updrafts
export const c3_library = level({
  ...W, id: 'c3_library', name: 'Sunken Library', seed: 303, music: 'mist',
  premise: 'The great library sank into a windy hollow. Its bookcases stand like stairs, and warm air rises between them.',
  signature: { key: 'updrafts', text: 'Ride one updraft to the next: a chain of them climbs the bookcases to the top shelf.' },
  landmark: { name: 'the top shelf', x: 127, y: 25, z: 112 },
  low: { h: 0.5, amp: 0.3, scale: 0.05 },
  nodes: {
    start: { x: 30, z: 100, r: 10, h: 1 }, atrium: { x: 70, z: 100, r: 14, h: 1 }, archive: { x: 84, z: 150, r: 11, h: 1 }, reading: { x: 128, z: 138, r: 12, h: 1 },
    court: { x: 152, z: 62, r: 11, h: 1 }, exitHall: { x: 172, z: 150, r: 9, h: 2.5, noFill: true },
  },
  links: [
    { a: 'start', b: 'atrium', type: 'ramp', w: 7 }, { a: 'atrium', b: 'archive', type: 'ramp', w: 5 }, { a: 'archive', b: 'reading', type: 'ramp', w: 5 }, { a: 'atrium', b: 'reading', type: 'ramp', w: 6 },   // loop: by the archive
    { a: 'reading', b: 'exitHall', type: 'ramp', w: 6 }, { a: 'atrium', b: 'court', type: 'ramp', w: 5 }, { a: 'court', b: 'reading', type: 'ramp', w: 5 },                                             // loop: by the court
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[30, 100, 13], [112, 104, 22], [84, 157, 7]],
  missions: [
    { id: 'pages', kind: 'collect', title: 'Four lost pages', goal: 'Find the four pages blown out of the great book', reward: 'A Sunstone!', thanks: 'The story has its ending back.' },
    { id: 'lamps', kind: 'beacons', title: 'Reading lamps', goal: 'Light the four reading lamps', reward: 'The librarian left a gift!', thanks: 'Now we can read again.' },
  ],
}, (k, H) => {
  k.teach(27, 104);
  k.add(H.lantern(...k.P('atrium', 180, 9), Math.PI / 2), H.elder(64, 92, 'Warm air rises between the shelves. Stand in it, hold jump at the top, and drift to the next.'), H.giver('pages', 66, 108), H.giver('lamps', 74, 92), H.brazier(...k.P('atrium', 60, 8), null, { m: 'lamps', skin: 'lantern' }), ...H.camp(78, 106, [['hopper', 2]], { r: 3 }));
  // the bookcases: four tall cases, each higher than the last, an updraft on every one
  k.box(H.block(100, 102, 10, 8, -1, 6, 'books'), H.block(112, 102, 10, 8, -1, 12, 'books'), H.block(124, 102, 10, 8, -1, 18, 'books'), H.block(127, 112, 8, 8, -1, 24, 'books'));
  k.add(H.vent(92, 102, 8, { r: 2.2 }), H.vent(102.6, 102, 10.5, { r: 2, y: 6 }), H.vent(114.6, 102, 10.5, { r: 2, y: 12 }), H.vent(124, 104.4, 10.5, { r: 2, y: 18 }));
  k.add(H.part('pages', 98, 100, 'goods', { y: 6 }), H.part('pages', 110, 104.6, 'goods', { y: 12 }), H.part('pages', 121, 99.6, 'goods', { y: 18 }), H.gem(96.5, 104.5, 5, 6.65), H.gem(108.6, 99.6, 5, 12.65), H.gem(127.4, 100, 10, 18.65));
  k.add(H.dragon('c3', 128.6, 113.6, 'cage', { y: 24 }), H.ironchest(125.4, 110.4, [10, 25, 25], 0.8, { y: 24 }), H.secret('topshelf', 127, 112, 3.4, { y: 24 }), ...H.arc(131, 24, 112, 146, 3, 78, 4, 2, 1));
  k.cache('behind', 100, 95.6, 'steelcrate', [10, 10], { clue: [93.6, 97] });
  // the archive: thorns have grown over its door
  k.add(H.brazier(...k.P('archive', 20, 7), null, { m: 'lamps', skin: 'lantern' }), H.enemy('spiked', 80, 146, 4), H.enemy('spiked', 88, 144, 4, { classic: true }), H.nest(92, 154), H.hay(78, 154), H.barrel(90, 146, [5, 5]));
  k.room(84, 158, 5, 4, 'n', 'flame')(H.part('pages', 84, 158.6, 'goods'), H.steel(85.6, 157.4, [10, 10]), H.secret('archive', 84, 158, 2.4));
  // the reading room and the court
  k.add(H.lantern(...k.P('reading', 200, 8), 0), H.brazier(...k.P('reading', 60, 8), null, { m: 'lamps', skin: 'lantern' }), H.elder(134, 132, 'A book on the top shelf is worth the climb. So is whoever is stuck up there.'), H.crate(122, 144), H.steel(134, 144, [5, 10]));
  k.camp('reading', [['brute', 1], ['shield', 2]], { r: 4.4, ang: 300, rad: 3, prize: 'ironchest' });
  k.add(H.brazier(...k.P('court', 200, 7), null, { m: 'lamps', skin: 'lantern' }), H.enemy('diver', 152, 62, 5), H.enemy('diver', 146, 68, 5, { classic: true }), H.enemy('totem', 158, 58, 0), H.barrel(148, 56), H.crate(158, 66, [5, 5]));
  k.add(H.lever(146, 60, 'flue'), H.vent(134, 114, 26, { r: 2.4, wait: 'flue', shortcut: true }), { t: 'sunstone', id: 0, x: 70, z: 104, h: 1.3, wait: 'mission:pages' }, H.chest(76, 96, [25, 25, 10, 10], 0.4, { wait: 'mission:lamps' }));
  // the way out
  k.add(H.elder(168, 144, 'Wood burns, metal gets charged, and books... books you leave alone.'), H.enemy('shield', 166, 154, 4), H.enemy('stroller', 176, 146, 4), { t: 'exit', x: 172, z: 150 });
  k.corners([[26, 30], [174, 26], [26, 172]], [['stroller', 2], ['hopper', 1]]);
  k.moths([[70, 100], [84, 148], [128, 136], [152, 64], [168, 150], [100, 110]], [[30, 100], [112, 96], [140, 100]]);
});

// ---------------------------------------------------------------- Storm Spires: race the swift
export const c4_spires = level({
  ...W, ...VOID, id: 'c4_spires', name: 'Storm Spires', seed: 304,
  premise: 'Zip the swift says nobody can beat him along the spires. He has a little dragon who believes him.',
  signature: { key: 'race', text: 'Touch the start ring and race Zip to the far spire.' },
  landmark: { name: 'the summit spire', x: 166, y: 38, z: 100 },
  nodes: {
    start: { x: 30, z: 104, r: 10, h: 6 }, s1: { x: 62, z: 84, r: 10, h: 9 }, s2: { x: 98, z: 104, r: 10, h: 12 }, s3: { x: 134, z: 84, r: 10, h: 15 },
    summit: { x: 166, z: 107, r: 14, h: 20, noFill: true }, lowA: { x: 68, z: 126, r: 9, h: 3 }, lowB: { x: 132, z: 134, r: 10, h: 8 },
  },
  links: [
    { a: 'start', b: 's1', type: 'ramp', w: 6 }, { a: 's1', b: 's2', type: 'ramp', w: 6 }, { a: 's2', b: 's3', type: 'ramp', w: 6 }, { a: 's3', b: 'summit', type: 'ramp', w: 6 },
    { a: 's1', b: 'lowA', type: 'gap', oneWay: true, noBot: true }, { a: 'lowA', b: 's2', type: 'gap', oneWay: true, vent: { x: 73, z: 121.6, h: 17 } },    // loop: down and up the updraft
    { a: 's3', b: 'lowB', type: 'gap', oneWay: true, noBot: true }, { a: 'lowB', b: 's2', type: 'ramp', w: 5 },                                            // loop: the low road back
  ],
  spawn: 'start', spawnYaw: Math.PI / 2 - 0.5, clear: [[30, 104, 13], [166, 102, 15]],
  missions: [
    { id: 'race', kind: 'race', title: 'Race the swift', goal: 'Reach the far ring before Zip does', needStart: true, reward: 'Zephyr comes down to meet the winner!', thanks: 'Fastest wings in the Heights!' },
    { id: 'bells', kind: 'bells', title: 'Storm bells', goal: 'Ram the four storm bells to warn the isles', reward: 'A Sunstone!', thanks: 'They heard that in the next realm!' },
  ],
}, (k, H) => {
  k.teach(28, 108);
  k.add(H.lantern(...k.P('s1', 200, 6), 0), H.elder(58, 90, 'Hold charge and you outrun almost anything. Jump while charging and you fly.'), H.giver('race', 66, 78), H.giver('bells', 58, 80), ...H.camp(66, 88, [['hopper', 2]], { r: 3, classic: true }));
  // the race: from the ring on the first spire to the ring on the third
  k.add(H.ring('race', 0, 68, 10.6, 88, 1.0, { start: true }), H.ring('race', 1, 134, 16.6, 84, 1.0, { goal: true }), { t: 'rival', m: 'race', path: [[68, 88, 3.4], [98, 104, 3.4], [134, 84, 3.4]], speed: 8.4 });
  k.add(H.dragon('c4', 138, 80, 'free', { wait: 'mission:race' }));
  k.add(H.bell(...k.P('s2', 250, 6), { m: 'bells' }), ...H.camp(100, 108, [['shield', 2]], { r: 3.2 }), H.enemy('diver', 96, 100, 5), H.steel(104, 100, [5, 5]), H.crate(92, 108));
  k.add(H.lantern(...k.P('s3', 100, 6), 0), H.enemy('spitter', 128, 78, 0), H.enemy('diver', 140, 90, 5), H.enemy('stroller', 140, 78, 4), H.barrel(128, 88, [5, 5]), H.elder(140, 86, 'Divebills mark the ground before they dive. Step off the ring, then strike while they sit dazed.'));
  // the low isles
  k.add(...H.arc(64, 9, 94, 68, 3, 118, 3, 2, 0.6), H.bell(...k.P('lowA', 200, 5), { m: 'bells' }), H.enemy('spiked', 66, 130, 4), H.enemy('spiked', 72, 128, 4, { classic: true }), H.hay(64, 124), ...H.arc(75, 4, 120, 92, 12.5, 108, 3, 5, 2));
  k.add(H.thicket(63, 131.4, 4, 4, { h: 2.2 }), H.steel(63, 131.4, [10, 10]), H.secret('thorns', 63, 131.4, 3));
  k.add(...H.arc(134, 15, 94, 132, 8, 124, 3, 2, 0.6), H.bell(...k.P('lowB', 30, 6), { m: 'bells' }));
  k.camp('lowB', [['brute', 1], ['stroller', 2]], { r: 4.2, prize: 'ironchest' });
  k.room(132, 142, 4.6, 3.6, 'n', 'charge')(H.ironchest(132, 142.4, [10, 10, 25], Math.PI), H.secret('lowstore', 132, 142, 2.2));
  // the summit: the spire, the last bell, the way out, and one very long glide to a far cloud
  k.box(H.tower(166, 100, 6, 20, 36, 'stone', { start: 1 }), H.block(166, 100, 3, 3, 36, 38, 'stone'), H.block(182, 146, 6, 6, 4.8, 6, 'cloud'));
  k.add(H.bell(...k.P('summit', 120, 9), { m: 'bells' }), H.enemy('totem', 174, 112, 0), H.enemy('shield', 160, 104, 4), H.enemy('diver', 170, 114, 5), H.elder(160, 114, 'From the top of the spire you can see a cloud nobody has ever stood on.'), H.steel(174, 104, [5, 10]), { t: 'exit', x: 166, z: 116 });
  k.cache('spiretop', 168.3, 102.3, 'ironchest', [10, 25, 25]).add(...H.arc(170, 21, 118, 181, 6, 143, 4, 2, 1), H.gem(182, 146, 25, 6.65), H.secret('farcloud', 182, 146, 3, { y: 6 }), H.vent(183.6, 144.4, 26, { r: 1.8, y: 6 }));
  k.add({ t: 'sunstone', id: 0, x: 60, z: 86, h: 1.3, wait: 'mission:bells' }, H.lever(172, 100, 'lift'), H.vent(...k.P('start', 30, 6), 16, { wait: 'lift', shortcut: true }));
  k.moths([[62, 84], [98, 104], [134, 84], [166, 110], [68, 126], [132, 132]], [[30, 104], [182, 146], [100, 100]]);
});
