// Mistral Heights: four hand-built levels among the clouds. The realm's own words: rafts of cloud that come when called, wind you
// can turn, warm air over a lit lamp, and storm bells. Islands in the sky, too far apart to glide; the way on is always called up.
import { level, FILL, VALLEY } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'mistral', theme: THEMES.sky, scatter: SCATTER.sky, music: 'gale', fill: FILL };
const VOID = { low: { h: -30, amp: 1.2, scale: 0.03 }, liquid: { kind: 'cloud', y: -26.5 }, rimH: 0 };
const SKY = { wing: 15, deep: 12 };

// ---------------------------------------------------------------- Skybridge: call a raft
// Shape: a Z. Each stroke is a gap a raft can cross; the last gate wants two stones, one from far below and one from far above.
export const c1_skybridge = level({
  ...W, ...VOID, id: 'c1_skybridge', name: 'Skybridge', seed: 301,
  premise: 'The old skybridge fell into the clouds long ago. Rafts of cloud still come, if somebody calls them.',
  signature: { key: 'cloudraft', text: 'Ring the pier bell to call a cloud raft. Step on, and let it carry you across.' },
  landmark: { name: 'the gatehouse', x: 58, y: 24, z: 112, from: 'start' },
  nodes: {
    start: { x: 36, z: 44, r: 11, h: 8 }, pier1: { x: 86, z: 44, r: 12, h: 8, bump: 0.05 }, pier2: { x: 150, z: 44, r: 12, h: 8, bump: 0.05 }, pier3: { x: 150, z: 108, r: 13, h: 8, bump: 0.05 },
    square: { x: 88, z: 108, r: 14, h: 9, bump: 0.05, noFill: true }, gate: { x: 36, z: 108, r: 12, h: 12, noFill: true }, crown: { x: 154, z: 154, r: 9, h: 21, noFill: true }, lonely: { x: 94, z: 68, r: 6, h: -1, noFill: true },
  },
  links: [
    { a: 'start', b: 'pier1', type: 'ramp', w: 6 }, { a: 'pier1', b: 'pier2', type: 'walk', ride: true, needs: 'r1' }, { a: 'pier2', b: 'pier3', type: 'walk', ride: true, needs: 'r2' }, { a: 'pier3', b: 'square', type: 'walk', ride: true },
    { a: 'square', b: 'gate', type: 'ramp', w: 6 }, { a: 'pier3', b: 'crown', type: 'gap', solve: true, gems: false }, { a: 'crown', b: 'square', type: 'gap', oneWay: true, noBot: true, gems: false },       // loop: up the updraft, down the long glide
    { a: 'square', b: 'lonely', type: 'gap', oneWay: true, noBot: true, gems: false }, { a: 'lonely', b: 'pier1', type: 'gap', solve: true, gems: false }, { a: 'square', b: 'pier1', type: 'walk', needs: 'home', noBot: true },   // loops: down to the lonely cloud and back
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[36, 44, 11], [154, 117, 5], [156, 38, 6]],
  missions: [{ id: 'stones', kind: 'collect', title: 'Two keystones', goal: 'Bring two keystones to the gatehouse: one fell, one was hidden high', reward: 'The gatehouse is open!', thanks: 'One day we will build the whole bridge again.' }],
}, (k, H) => {
  k.add(H.sign(42, 37, 'No bridge? Ring the pier bell. The rafts still come when they are called.'), H.crate(30, 50), H.barrel(41, 52));
  // first pier: the bell is right there
  k.camp0('pier1', 180, 9, Math.PI / 2).add(H.bell(93, 37, { group: 'r1' }), H.elder(80, 36, 'A cloud raft will hold you. Step on when it comes close, and step off at the far side.'), ...H.camp(86, 51, [['hopper', 2]], { r: 2.8 }), H.steel(78, 50, [5, 5]), H.plat(118, 8, 44, 5, 5, { wait: 'r1', skin: 'cloud', h: 1.2, move: { amp: [16.6, 0, 0], period: 12 } }));
  // second pier: somebody locked the bell away, and thorns have grown on the pier's edge
  k.camp0('pier2', 180, 9, 0).room(156, 38, 4.4, 4.4, 'w', 'charge', { h: 5 })(H.bell(156.6, 38, { group: 'r2' })).add(...H.camp(148, 50, [['stroller', 2], ['shield', 1]], { r: 3 }), H.enemy('diver', 147, 36, 5), H.barrel(158, 49), H.plat(150, 8, 76, 5, 5, { wait: 'r2', skin: 'cloud', h: 1.2, move: { amp: [0, 0, 16.4], period: 11 } }));
  // third pier to the square: two rafts, half way each. Change in the middle
  k.camp0('pier3', 270, 10, 0).add(...H.camp(145, 113, [['spiked', 2], ['spitter', 1]], { r: 3 }), H.vent(154, 117, 23, { r: 2.4 }), H.hay(159, 100), H.crate(160, 104, [5, 5]), H.steel(141, 101, [5, 5]), H.plat(130.6, 8.4, 108, 5, 5, { skin: 'cloud', h: 1.2, move: { amp: [6, 0, 0], period: 9 } }), H.plat(110.4, 8.8, 108, 5, 5, { skin: 'cloud', h: 1.2, move: { amp: [6.4, 0, 0], period: 9, phase: 0.5 } }));
  // the square: the gatehouse, and a long way down
  k.camp0('square', 0, 11, -Math.PI / 2).add(H.giver('stones', 80, 100), H.sign(92, 98, 'Two keystones are missing. One fell under the first pier. One went up with the wind, back on the third.'), ...H.camp(82, 116, [['shield', 2], ['stroller', 1]], { r: 3.2 }), H.enemy('diver', 90, 106, 6), H.crate(98, 101), H.barrel(77, 109));
  k.arch('square', 'gate', { group: 'mission:stones', f: 0.5, ...SKY, h: 12 }).box(H.block(59.6, 108, 3, 3, 24, 28, 'stone'));
  k.add(H.part('stones', 154, 157), H.elder(148, 150, 'From up here you can glide a very long way. Jump, press jump again and hold it.'), H.enemy('spitter', 160, 150, 0), H.ironchest(160, 157, [10, 25], -0.8), H.secret('crown', 160, 157, 2.4), ...H.arc(154, 24, 120, 154, 22, 144, 2, 5, 0.6));
  // the lonely cloud: Gust, the other stone, and a small cloud that goes up and down
  k.add(H.part('stones', 97, 71), H.dragon('c1', 92, 71, 'free'), H.plat(92, 3.5, 58, 4.6, 4.6, { skin: 'cloud', h: 1.2, move: { amp: [0, 4.6, 0], period: 9, hold: 0.6, phase: 0.75 } }), H.gem(98, 66, 10), H.secret('lonely', 94, 68, 4));
  k.camp0('gate', 0, 8, 0).add(H.lever(36, 99, 'home'), H.plat(81, 8.6, 75.4, 4, 43, { wait: 'home', skin: 'stone', shortcut: true, h: 1.2 }), H.elder(30, 102, 'Shields are metal: charge them. A divebill is neither: catch it after it lands.'), H.enemy('totem', 29, 114, 0), H.steel(42, 116, [5, 10]), H.thicket(33.4, 118, 4, 2.6, { h: 2.4 }), H.steel(33.4, 118, [10, 10]), H.secret('nook', 33.4, 118, 2.4), { t: 'exit', x: 34, z: 108 }, { t: 'sunstone', id: 0, x: 40, z: 106, h: 1.3 });
  k.moths([[86, 48], [146, 48], [150, 104], [84, 106], [152, 152], [38, 104]], [[34, 42], [88, 110], [96, 68]]);
});

// ---------------------------------------------------------------- Windward Isles: turn the wind
// Shape: a horseshoe. Two gales, two vanes; the last gate waits for two storm beacons, one on the road and one out in the lee.
export const c2_windward = level({
  ...W, ...VOID, id: 'c2_windward', name: 'Windward Isles', seed: 306,
  premise: 'A gale blows across the isles, the wrong way. The brass weathercocks decide where it goes.',
  signature: { key: 'vane', text: 'Ram a brass vane and the wind swings round: glide with it across the wide gaps.' },
  landmark: { name: 'the storm gate', x: 152, y: 27, z: 134, from: 'high' },
  nodes: {
    start: { x: 36, z: 164, r: 11, h: 10 }, vane1: { x: 36, z: 112, r: 13, h: 11, bump: 0.05 }, west: { x: 94, z: 112, r: 12, h: 10, bump: 0.05 }, high: { x: 94, z: 60, r: 13, h: 16, bump: 0.05 },
    north: { x: 152, z: 60, r: 12, h: 14, bump: 0.05 }, storm: { x: 152, z: 112, r: 13, h: 17, bump: 0.05, noFill: true }, exitIsle: { x: 152, z: 162, r: 11, h: 19, noFill: true }, lee: { x: 119, z: 121, r: 8, h: 7, noFill: true },
  },
  links: [
    { a: 'start', b: 'vane1', type: 'ramp', w: 6 }, { a: 'vane1', b: 'west', type: 'gap', oneWay: true, needs: 'w1', gems: false }, { a: 'west', b: 'high', type: 'ramp', w: 5 }, { a: 'high', b: 'north', type: 'gap', oneWay: true, needs: 'w2', gems: false },
    { a: 'north', b: 'storm', type: 'ramp', w: 5 }, { a: 'storm', b: 'exitIsle', type: 'ramp', w: 6 },
    { a: 'storm', b: 'lee', type: 'gap', oneWay: true, noBot: true, gems: false }, { a: 'lee', b: 'storm', type: 'gap', solve: true, gems: false }, { a: 'lee', b: 'west', type: 'gap', oneWay: true, noBot: true, gems: false }, { a: 'west', b: 'vane1', type: 'walk', needs: 'anchor' },   // loops: down into the lee and home on the wind
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[36, 164, 11], [30, 106, 6], [88, 53, 7], [119, 121, 8], [152, 50, 7]],
  missions: [{ id: 'thief', kind: 'chase', title: 'Stop, thief!', goal: 'Catch the Pilferling that snatched the Sunstone', reward: 'A Sunstone!', thanks: 'Quick as the wind!' }],
}, (k, H) => {
  k.add(H.sign(42, 157, 'Feel that? Straight in your face. Nothing glides far against it. Find what turns the wind.'), H.barrel(29, 158), H.steel(42, 170));
  // the first vane, in the open: ram it, and the whole sky changes direction
  k.camp0('vane1', 70, 10.6, Math.PI).box(H.block(27.6, 106, 2.4, 2.4, 10, 20, 'stone')).add(H.lever(31, 106, 'w1', { skin: 'vane' }), H.elder(42, 104, 'With the wind behind you the far isle is one easy glide. Against it, do not even try.'), ...H.camp(31, 115, [['stroller', 2], ['shield', 1]], { r: 2.8 }), H.crate(26, 119, [5, 5]));
  k.add({ t: 'gust', id: 'g1', x: 65, z: 112, y: 2, r: 18, h: 19, dx: -1, dz: 0, force: 24 }, { t: 'turn', group: 'w1', gust: 'g1', x: 65, z: 112, y: 11, dx: 1, dz: 0 });
  // west isle, and the climb to the second vane: overgrown, on a ledge
  k.camp0('west', 160, 9, 0).add(H.giver('thief', 100, 118), { t: 'thief', x: 94, z: 114, patrol: 9, sunstone: 0, m: 'thief' }, H.enemy('diver', 90, 106, 5), ...H.camp(99, 107, [['spiked', 2]], { r: 2.6 }), H.hay(87, 119), H.barrel(102, 111, [5, 5]));
  k.arch('west', 'high', { by: 'flame', f: 0.5, ...SKY, h: 7 });
  k.camp0('high', 90, 10, 0).room(87, 53, 4.6, 4.6, 'e', 'charge', { h: 5 })(H.lever(86, 53, 'w2', { skin: 'vane' })).box(H.block(87, 53, 1.4, 1.4, 20.6, 25, 'stone')).add(...H.camp(98, 56, [['shield', 2], ['spitter', 1]], { r: 3.2 }), H.steel(92, 68, [5, 10]), H.crate(103, 64), H.brazier(101, 69, 'storm'), H.sign(94, 50, 'The storm gate is over there, across the wind. It opens when both storm beacons burn.'));
  k.add({ t: 'gust', id: 'g2', x: 125, z: 60, y: 6, r: 18, h: 19, dx: -1, dz: 0, force: 24 }, { t: 'turn', group: 'w2', gust: 'g2', x: 125, z: 60, y: 16, dx: 1, dz: 0 });
  // north isle and the storm gate
  k.camp0('north', 180, 9, 0).add(...H.camp(156, 55, [['brute', 1], ['stroller', 2]], { r: 3.2 }), H.enemy('diver', 150, 66, 5), H.barrel(160, 66, [5, 5]), H.crate(144, 53)).room(152, 51, 4.4, 3, 's', 'flame', { h: 4.4 })(H.steel(152, 50.6, [10, 10]), H.secret('boathouse', 152, 51, 2.2));
  k.camp0('storm', 270, 10, 0).add(H.elder(159, 105, 'One beacon is behind you. The other is down in the lee, where the wind cannot blow it out.'), H.lever(143, 119, 'calm'), H.sign(142, 106, 'Shutters. Ram them open and the lee will breathe again.'), ...H.camp(157, 117, [['shield', 2], ['totem', 1]], { r: 3 }), H.hay(147, 102), H.steel(160, 111, [5, 5]));
  k.arch('storm', 'exitIsle', { group: 'storm', f: 0.62, ...SKY, h: 11 });
  // the lee: Vane, the other beacon, a small updraft home, and the big one once the shutters are open
  k.add(H.brazier(115, 126, 'storm'), H.dragon('c2', 116, 116, 'free'), H.vent(125, 119, 15.4, { r: 1.8, wait: 'calm' }), H.vent(112.6, 121, 8, { r: 1.4 }), H.gem(121, 127, 25), H.secret('lee', 118, 122, 4));
  k.camp0('exitIsle', 270, 8, 0).add(H.lever(144, 165, 'anchor'), H.plat(65.4, 10.7, 112, 38, 3.6, { wait: 'anchor', skin: 'cloud', shortcut: true, h: 1.2 }), H.elder(159, 156, 'Turn the vane, and the whole sky is a road.'), H.nest(146, 170), { t: 'exit', x: 153, z: 165 }).cache('nook', 160.4, 166, 'ironchest', [10, 10, 25], { yaw: -1.57, clue: [157, 169] });
  k.moths([[42, 110], [94, 108], [96, 64], [150, 58], [150, 110], [150, 160]], [[36, 162], [119, 122], [156, 158]]);
});

// ---------------------------------------------------------------- Sunken Library: light a lamp, and warm air rises
// Shape: a tall room with two wings, and the way out is through the roof. Four lamps, four updrafts, one bookcase after another.
export const c3_library = level({
  ...W, id: 'c3_library', name: 'Sunken Library', seed: 303, music: 'mist', low: { ...VALLEY, h: 9 },
  premise: 'The great library sank into the hill, all but its skylight. Its reading lamps are cold, and so is the air.',
  signature: { key: 'updrafts', text: 'Light a reading lamp and warm air rises beside it. Ride it to the next shelf.' },
  landmark: { name: 'the top shelf', x: 112, y: 27, z: 92, from: 'start' },
  nodes: {
    start: { x: 100, z: 174, r: 11, h: 1 }, hall: { x: 100, z: 112, r: 28, h: 1, bump: 0.05, noFill: true }, west: { x: 42, z: 112, r: 12, h: 1 }, east: { x: 158, z: 112, r: 12, h: 1 },
    roof: { x: 112, z: 42, r: 13, h: 25, noFill: true }, exitPad: { x: 58, z: 42, r: 12, h: 26, noFill: true }, nook: { x: 42, z: 174, r: 10, h: 1.4 },
  },
  links: [
    { a: 'start', b: 'hall', type: 'ramp', w: 7 }, { a: 'hall', b: 'west', type: 'ramp', w: 6 }, { a: 'hall', b: 'east', type: 'ramp', w: 6 }, { a: 'west', b: 'nook', type: 'ramp', w: 5 }, { a: 'nook', b: 'start', type: 'ramp', w: 5 },     // loop: the readers' path
    { a: 'hall', b: 'roof', type: 'cliff', w: 8 }, { a: 'roof', b: 'hall', type: 'gap', oneWay: true, noBot: true, solve: true, gems: false }, { a: 'roof', b: 'exitPad', type: 'ramp', w: 6 },
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[100, 174, 11], [100, 106, 22], [42, 102, 6]],
  missions: [{ id: 'pages', kind: 'collect', title: 'Four lost pages', goal: 'Find the four pages blown out of the great book', reward: 'A Sunstone!', thanks: 'The story has its ending back.' }],
}, (k, H) => {
  const page = (x, z, y) => H.part('pages', x, z, 'goods', y === undefined ? {} : { y });
  k.add(H.sign(94, 167, 'The way out is up there, through the skylight. The lamps used to warm the air. It used to lift the books.'), H.barrel(107, 170), H.crate(93, 180));
  // the hall: four bookcases like a spiral stair
  k.box(H.block(84, 122, 11, 8, -1, 7, 'books'), H.block(93, 110, 11, 8, -1, 13, 'books'), H.block(107, 104, 11, 8, -1, 19, 'books'), H.block(113, 90, 9, 9, -1, 25, 'books'), H.block(112.6, 69, 4, 34, 24, 25, 'wood')); k.add(H.enemy('hopper', 112.6, 66, 2, { y: 25 }));
  k.camp0('hall', 90, 26, Math.PI).add(H.giver('pages', 108, 134), H.elder(92, 134, 'Four lamps. One here, one in each wing, one on a shelf. Each warms its own patch of air.'), H.brazier(77, 129, 'l1', { skin: 'lantern' }), H.vent(76, 121, 9, { wait: 'l1', r: 2.3 }), ...H.camp(104, 118, [['hopper', 3]], { r: 3 }), ...H.camp(118, 120, [['shield', 2]], { r: 3 }), H.crate(100, 126), H.steel(126, 100, [5, 5]), H.barrel(80, 98), H.hay(114, 131));
  k.add(H.vent(87, 119.6, 10, { wait: 'l2', r: 2, y: 7 }), page(80.6, 124, 7), H.gem(85, 124.6, 5, 7.65), H.brazier(89.6, 108, 'l3', { skin: 'lantern', y: 13 }), H.vent(96.4, 108.6, 10, { wait: 'l3', r: 2, y: 13 }), H.gem(92, 112.4, 5, 13.65), H.vent(110.4, 101.8, 10, { wait: 'l4', r: 2, y: 19 }), page(103.4, 106.4, 19), H.gem(108, 106.6, 10, 19.65));
  k.add(H.dragon('c3', 115.4, 92, 'cage', { y: 25 }), H.ironchest(110.4, 87.4, [10, 25, 25], 0.8, { y: 25 }), H.secret('topshelf', 113, 90, 3.4, { y: 25 }));
  // west wing: behind the old plank doors
  k.arch('hall', 'west', { by: 'flame', f: 0.5, h: 24, wing: 9 }).camp0('west', 0, 9, 0).add(H.brazier(46, 121, 'l2', { skin: 'lantern' }), ...H.camp(37, 112, [['spiked', 2], ['stroller', 1]], { r: 3 }), H.crate(36, 120, [5, 5]), H.hay(32, 108)).room(42, 101.6, 5, 3.6, 's', 'charge', { h: 4.6 })(page(41, 101.2), H.steel(43.6, 101.2, [10, 10]), H.secret('archive', 42, 101.6, 2.2));
  k.add(...H.camp(44, 170, [['stroller', 2]], { r: 2.6 }), H.barrel(48, 180, [5, 5]), H.thicket(36, 178, 3.6, 3.6, { h: 2.4 }), H.steel(36, 178, [10, 5]), H.secret('nook', 36, 178, 2.4), H.lever(50, 171, 'readers'), H.steel(79, 172, [5, 5]), H.crate(82, 176), H.hay(42, 146)).arch('nook', 'start', { group: 'readers', f: 0.35, h: 7, shortcut: true });
  // east wing: behind the iron ones
  k.arch('hall', 'east', { by: 'charge', f: 0.5, h: 24, wing: 9 }).camp0('east', 180, 9, 0).add(H.brazier(154, 103.6, 'l4', { skin: 'lantern' }), page(164, 119), H.enemy('diver', 160, 112, 5), H.enemy('diver', 158, 118, 5, { classic: true }), H.enemy('totem', 165, 106, 0), H.barrel(167, 112), H.crate(151, 120, [5, 5]), H.elder(160, 103, 'A warm lamp, a cold shaft. Every one of these books was put back by the air itself.'));
  // the roof: daylight, and a rope that lets the last gate up
  k.camp0('roof', 60, 10, 0).add(H.rope(121, 36, 'sky', { dx: -1, dz: 0, len: 4 }), ...H.camp(114, 35, [['shield', 2], ['spitter', 1]], { r: 3 }), H.steel(104, 34, [5, 10]), H.lever(120, 47, 'chute'), H.vent(108, 134.6, 26, { r: 2.2, wait: 'chute', shortcut: true })).arch('roof', 'exitPad', { group: 'sky', f: 0.3, h: 8 });
  k.add(H.elder(52, 37, 'Wood burns, metal gets charged, and books... books you leave alone.'), H.enemy('totem', 63, 34, 0), H.nest(52, 50), H.hay(66, 48), { t: 'exit', x: 57, z: 42 }, { t: 'sunstone', id: 0, x: 104, z: 138, h: 1.3, wait: 'mission:pages' });
  k.moths([[96, 122], [42, 116], [156, 114], [112, 46], [44, 176], [60, 46]], [[100, 170], [88, 116], [112, 72]]);
});

// ---------------------------------------------------------------- Storm Spires: ring for thunder
// Shape: a corkscrew in the sky. Each storm bell brings a cloud to stand on; each spire is taller than the last.
export const c4_spires = level({
  ...W, ...VOID, id: 'c4_spires', name: 'Storm Spires', seed: 304,
  premise: 'The spires stand apart since the storm left. Ring its bells and it might come back to help.',
  signature: { key: 'race', text: 'Ring a storm bell and a thundercloud rolls in. Zip the swift will race you over it.' },
  landmark: { name: 'the summit spire', x: 104, y: 44, z: 108, from: 's1' },
  nodes: {
    start: { x: 40, z: 172, r: 11, h: 6 }, s1: { x: 98, z: 172, r: 12, h: 7, bump: 0.05 }, s2: { x: 162, z: 172, r: 12, h: 7, bump: 0.05 }, s3: { x: 162, z: 120, r: 12, h: 13, bump: 0.05 }, low: { x: 152, z: 89, r: 9, h: 4, bump: 0.05, noFill: true },
    s4: { x: 162, z: 54, r: 13, h: 14, bump: 0.05 }, s5: { x: 98, z: 54, r: 13, h: 14, bump: 0.05 }, summit: { x: 98, z: 108, r: 15, h: 23, bump: 0.05, noFill: true }, exitPad: { x: 44, z: 108, r: 11, h: 24, noFill: true },
  },
  links: [
    { a: 'start', b: 's1', type: 'ramp', w: 6 }, { a: 's1', b: 's2', type: 'walk', needs: 'c1' }, { a: 's2', b: 's3', type: 'ramp', w: 5 }, { a: 's3', b: 'low', type: 'gap', oneWay: true, noBot: true, gems: false }, { a: 'low', b: 's4', type: 'gap', solve: true, gems: false },
    { a: 's4', b: 's5', type: 'walk', needs: 'c2' }, { a: 's5', b: 'summit', type: 'gap', solve: true, gems: false }, { a: 'summit', b: 'exitPad', type: 'ramp', w: 6 },
    { a: 's4', b: 's3', type: 'gap', oneWay: true, noBot: true, gems: false }, { a: 'summit', b: 's1', type: 'gap', oneWay: true, noBot: true, gems: false },    // loops: every spire is one glide above an earlier one
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[40, 172, 11], [104, 108, 10], [152, 89, 9], [98, 47, 6]],
  missions: [{ id: 'race', kind: 'race', title: 'Race the swift', goal: 'Reach the far ring before Zip does', needStart: true, reward: 'Zephyr comes down to meet the winner!', thanks: 'Fastest wings in the Heights!' }],
}, (k, H) => {
  k.add(H.sign(46, 165, 'Storm bells call thunderclouds. Thunderclouds hold small dragons. Nobody knows why.'), H.barrel(34, 166), H.steel(47, 178, [5, 5]));
  // first bell, and a cloud right there. Zip waits beside it
  k.camp0('s1', 180, 9, Math.PI / 2).add(H.bell(103, 164, { group: 'c1' }), H.giver('race', 94, 180), ...H.camp(98, 166, [['hopper', 2]], { r: 2.6 }), H.crate(90, 164), H.hay(49, 169), H.plat(130, 7.3, 172, 42, 5, { wait: 'c1', skin: 'cloud', h: 1.2 }));
  k.add(H.ring('race', 0, 106, 8.8, 174, 1.57, { start: true }), H.ring('race', 1, 162, 14.8, 116, 0, { goal: true }), { t: 'rival', m: 'race', path: [[106, 174, 2.6], [160, 172, 2.6], [162, 116, 3]], speed: 8.2 }, H.dragon('c4', 156, 126, 'free', { wait: 'mission:race' }));
  k.camp0('s2', 20, 9, Math.PI).add(H.elder(169, 178, 'Hold charge and you outrun almost anything. Jump while charging and you leap a long way, low and fast.'), ...H.camp(156, 177, [['shield', 2], ['stroller', 1]], { r: 2.8 }), H.barrel(170, 166), H.crate(153, 167, [5, 5]));
  // third spire: no bell here. It hangs on the low rock between, and an updraft there needs its lid off
  k.camp0('s3', 90, 9, 0).add(H.enemy('spitter', 169, 113, 0), H.enemy('diver', 158, 114, 5), H.enemy('stroller', 168, 124, 4), H.steel(153, 118, [5, 10]), H.sign(155, 110, 'The way on is down first. The low rock breathes, if you let it.'), H.hay(170, 119), ...H.arc(158, 13, 109, 154, 6, 98, 1, 2, 0.6));
  k.add(H.lever(146.4, 86, 'breath'), H.thicket(147, 86.6, 5, 5, { h: 2.6 }), H.vent(156, 83, 16, { r: 2, wait: 'breath' }), H.enemy('spiked', 154, 93, 3), H.gem(149, 95, 10), H.secret('lowrock', 150, 94, 2.6), ...H.arc(157, 15.6, 80, 160, 15, 68, 1, 5, 0.4));
  // fourth spire: the second bell is locked up
  k.camp0('s4', 70, 10.6, 0).room(169, 48, 4.4, 4.4, 'w', 'charge', { h: 5 })(H.bell(169.6, 48, { group: 'c2' })).add(...H.camp(158, 49, [['brute', 1], ['shield', 1], ['stroller', 1]], { r: 3.4 }), H.enemy('diver', 156, 57, 5), H.barrel(171, 58, [5, 5]), H.crate(154, 62), H.plat(130, 14.3, 54, 42, 5, { wait: 'c2', skin: 'cloud', h: 1.2 }));
  // fifth spire: a rope holds the shutters over the last updraft
  k.camp0('s5', 0, 10, 0).add(H.rope(88, 50, 'storm', { dx: 1, dz: 0.4, len: 5 }), H.vent(100, 65.6, 20, { r: 2.3, wait: 'storm' }), ...H.camp(94, 60, [['shield', 2], ['spiked', 1]], { r: 3 }), H.elder(105, 46, 'Divebills mark the ground before they dive. Step off the ring, then strike while they sit dazed.'), H.steel(90, 58, [5, 5]), H.crate(106, 60), ...H.arc(100, 24.5, 66, 98, 24, 88, 2, 5, 0.6)).room(97, 45, 4.6, 3.4, 's', 'flame', { h: 4.6 })(H.ironchest(97, 44.6, [10, 10, 25], 0), H.secret('cellar', 97, 45, 2.2));
  // the summit: up the spire for the last lever, and a cloud nobody has ever stood on
  k.box(H.tower(107, 112, 6, 23, 29, 'stone', { start: 1 }), H.block(108, 113.6, 2.4, 2.4, 29, 42, 'stone'), H.block(60, 150, 6, 6, 8.8, 10, 'cloud'));
  k.camp0('summit', 270, 11, 0).add(H.lever(105.6, 110.4, 'last', { y: 29 }), H.enemy('totem', 88, 114, 0), ...H.camp(94, 114, [['shield', 2]], { r: 2.8 }), H.enemy('diver', 106, 100, 5), H.barrel(87, 102, [5, 5]), H.gem(60, 150, 25, 10.65), H.secret('farcloud', 60, 150, 3, { y: 10 }), H.vent(58.4, 148.4, 26, { r: 1.8, y: 10 }));
  k.arch('summit', 'exitPad', { group: 'last', f: 0.5, ...SKY, h: 17 });
  k.add(H.elder(38, 101, 'From the top of the spire you can see a cloud nobody has ever stood on. Well. Nearly nobody.'), H.enemy('totem', 50, 116, 0), H.lever(38, 115, 'lift'), H.vent(...k.P('start', 45, 7), 18, { wait: 'lift', shortcut: true }), { t: 'exit', x: 42, z: 107 }, { t: 'sunstone', id: 0, x: 48, z: 101, h: 1.3 });
  k.moths([[98, 176], [162, 168], [164, 116], [160, 56], [98, 58], [94, 106]], [[40, 170], [150, 90], [46, 110]]);
});
