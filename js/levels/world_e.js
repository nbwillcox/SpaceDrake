// Duskmarket: four hand-built levels in a town at night. The realm's own words: rooftops and awnings to bounce on,
// lanterns that light a way, a thief in the alleys, stolen goods to carry home, a great clock, and masked lamp bandits.
import { level, FILL, VALLEY } from './kit.js';
import { nodeRadius } from '../levelgen.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'duskmarket', theme: THEMES.night, scatter: SCATTER.night.filter((q) => q.k !== 'ruin'), music: 'night', fill: FILL };
const CANAL = { low: { h: -4.2, amp: 0.4, scale: 0.05 }, liquid: { kind: 'water', y: -0.6 } };
const AWN = (x, z, o = {}) => ({ t: 'spring', x, z, skin: 'awning', power: 22, ...o });

// ---------------------------------------------------------------- Rooftop Run: every bridge is up
// Shape: a horseshoe of squares in the canal. Nothing joins them but roofs, and nothing gets you onto a roof but an awning.
export const e1_rooftop = level({
  ...W, ...CANAL, id: 'e1_rooftop', name: 'Rooftop Run', seed: 501,
  premise: 'The gang has pulled up every bridge in town. The only way across tonight is over the roofs.',
  signature: { key: 'awning', text: 'Bounce on a striped awning to reach the roofs. If an awning is rolled up, find what holds it.' },
  landmark: { name: 'the bell tower', x: 129.6, y: 20, z: 102.4, from: 'market' },
  nodes: {
    start: { x: 26, z: 36, r: 11, h: 1 }, market: { x: 80, z: 36, r: 14, h: 1, bump: 0.05 }, fish: { x: 144, z: 36, r: 14, h: 1, bump: 0.05 }, bell: { x: 140, z: 104, r: 14, h: 1.4, bump: 0.05 },
    weavers: { x: 80, z: 104, r: 15, h: 1.4, bump: 0.05 }, exitSq: { x: 26, z: 104, r: 11, h: 2, bump: 0.05 },
  },
  links: [
    { a: 'start', b: 'market', type: 'ramp', w: 7 }, { a: 'market', b: 'fish', type: 'gap', solve: true, gems: false }, { a: 'fish', b: 'bell', type: 'gap', solve: true, gems: false }, { a: 'bell', b: 'weavers', type: 'gap', solve: true, gems: false }, { a: 'weavers', b: 'exitSq', type: 'gap', solve: true, gems: false },
    { a: 'weavers', b: 'market', type: 'walk', needs: 'bridge', noBot: true }, { a: 'exitSq', b: 'start', type: 'walk', needs: 'home', noBot: true },       // loops: two bridges let down from the far side
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[26, 36, 11], [80, 26, 6], [154, 31, 6], [131, 113, 8], [80, 95, 5], [76, 115, 5]],
  missions: [
    { id: 'dash', kind: 'rings', title: 'Rooftop dash', goal: 'Run the roofs through every ring before the bell stops', time: 45, reward: 'The chimney-sweep left a prize!', thanks: 'Fleet as a cat!' },
    { id: 'gang', kind: 'camp', title: 'The lamp gang', goal: 'Break up the masked gang under the bell tower', reward: 'They let the awning down!', thanks: 'The square is safe to shop in.' },
  ],
}, (k, H) => {
  const UP = { power: 24 };
  const house = (x, z, w, d, y) => k.box(H.block(x, z, w, d, -5, y - 0.5, 'brick'), H.block(x, z, w + 1, d + 1, y - 0.5, y, 'roof'));
  k.add(H.sign(32, 30, 'All bridges up by order of the Lamp Gang. Awnings may be used at your own risk.'), H.barrel(20, 32), H.crate(24, 43));
  // the market: an open awning, a row of roofs, and one roof off to the side
  k.camp0('market', 180, 10, Math.PI / 2).add(H.elder(88, 46, 'Striped awnings are springy. Bounce up to the roof, and the whole town is your road.'), H.giver('dash', 74, 46), ...H.camp(83, 43, [['masker', 2], ['stroller', 1]], { r: 2.6 }), H.barrel(71, 28), H.steel(89, 28), AWN(89.4, 36, UP)).room(80, 26, 5, 3.6, 's', 'flame', { h: 4.4 })(H.ironchest(80, 25.6, [10, 10, 25], 0), H.secret('cellar', 80, 26, 2.2));
  house(103, 36, 13, 10, 6.4); house(121, 36, 13, 10, 6.4); house(103, 17.5, 12, 10, 6.4);
  k.add(H.gem(100, 36, 5, 7.05), H.crate(106, 34, [5, 5], { y: 6.4 }), H.gem(121, 36, 5, 7.05), H.steel(124, 38, [5, 10], { y: 6.4 }), H.ironchest(103, 15.6, [10, 10, 25], 0, { y: 6.4 }), H.secret('backroof', 103, 15.6, 3, { y: 6.4 }), H.gem(103, 20, 5, 7.05));
  k.add(H.ring('dash', 0, 94, 8.4, 36, 1.57), H.ring('dash', 1, 103, 8, 36, 1.57), H.ring('dash', 2, 112, 8.4, 36, 1.57), H.ring('dash', 3, 121, 8, 36, 1.57), H.ring('dash', 4, 131, 4.8, 36, 1.57), H.chest(153, 42, [25, 25, 10, 10], 0, { wait: 'mission:dash' }));
  // the fish square: the awning is rolled up, and its rope is tied off behind an iron door
  k.camp0('fish', 180, 10, Math.PI / 2).room(154, 31, 4.6, 4.6, 'w', 'charge', { h: 5 })(H.rope(154.6, 31, 'awn2', { dx: 0, dz: 1, len: 2 })).add(AWN(149, 45.4, { ...UP, wait: 'awn2' }), H.sign(142, 46, 'Awning closed. The rope is in the ice house. The ice house is locked.'), ...H.camp(146, 28, [['shield', 1], ['masker', 2]], { r: 2.8 }), H.enemy('spitter', 135, 44, 0), H.hay(137, 26), H.crate(137, 40, [5, 5]));
  house(152, 60.6, 11, 12, 6.4); house(152, 78, 12, 12, 6.4); k.add(H.gem(152, 60, 5, 7.05), H.barrel(154, 64, [5, 5], { y: 6.4 }), H.gem(152, 80, 5, 7.05), H.enemy('masker', 152, 76, 2, { y: 6.4 }));
  // the bell tower: beat the gang, then up the shop front, up the tower, and a long glide west. Shingle lives at the top
  k.camp0('bell', 300, 10, 0).add(H.giver('gang', 137, 94)).camp('bell', [['masker', 3], ['shield', 1]], { r: 3.6, m: 'gang', ang: 50, rad: 5 });
  k.box(H.block(128, 114.5, 8, 9, -5, 5.9, 'brick'), H.block(128, 114.5, 9, 10, 5.9, 6.4, 'roof'), H.block(128, 104, 8, 8, -5, 13.5, 'stone'), H.block(128, 104, 9, 9, 13.5, 14, 'roof'), H.block(130, 102, 2.4, 2.4, 14, 20, 'stone'));
  k.add(AWN(135.4, 114.4, { ...UP, wait: 'mission:gang' }), AWN(128, 112, { y: 6.4, power: 26 }), H.dragon('e1', 129.6, 106.4, 'free', { y: 14 }), H.gem(126, 102, 25, 14.65), H.secret('belltower', 128, 104, 3.4, { y: 14 }), H.elder(150, 107, 'From the top of the bell tower you can glide to anywhere that is lower. Which is everywhere.'), H.steel(149, 98, [5, 10]), H.hay(131, 95), ...H.arc(124, 15, 104, 96, 3, 104, 4, 5, 1));
  // the weavers: the last awning's lever is under a heap of thorns
  k.camp0('weavers', 0, 11, 0).add(H.lever(80, 95, 'awn4'), H.thicket(80, 95, 4.6, 4.2, { h: 2.6 }), AWN(68.8, 104, { ...UP, wait: 'awn4' }), ...H.camp(78, 109, [['brute', 1], ['stroller', 2]], { r: 3 }), H.enemy('spiked', 71, 97, 3), H.barrel(88, 113, [5, 5]), H.crate(69, 110, [5, 5]), H.lever(90, 96, 'bridge'), H.plat(80, 1.3, 69.5, 4.4, 41, { wait: 'bridge', skin: 'wood', shortcut: true, h: 0.8 }));
  k.room(77, 115, 5, 3.6, 'n', 'charge', { h: 4.4 })(H.steel(76, 115.4, [10, 10]), H.steel(78.4, 115.2, [10, 5]));
  house(56, 104, 11, 11, 6.6); k.add(H.gem(56, 104, 10, 7.25), H.gem(54, 101, 5, 7.25));
  k.add(H.lantern(33, 104, Math.PI / 2), H.elder(20, 97, 'Up on the roofs nothing is in your way but the sky.'), H.enemy('totem', 22, 112, 0), H.enemy('masker', 24, 100, 3), H.nest(18, 108), H.lever(32, 96, 'home'), H.plat(26, 1.6, 70, 4.4, 48, { wait: 'home', skin: 'wood', shortcut: true, h: 0.8 }), { t: 'exit', x: 22, z: 104 }, { t: 'sunstone', id: 0, x: 148, z: 112, h: 1.3, wait: 'mission:gang' });
  k.moths([[82, 38], [142, 38], [142, 106], [82, 106], [28, 102], [30, 38]], [[28, 34], [103, 20], [80, 110]]);
});

// ---------------------------------------------------------------- Back Alleys: stop, thief
// Shape: a cross. The plaza is shut on three sides; the thief is in the middle of it with everybody's goods.
export const e2_alleys = level({
  ...W, id: 'e2_alleys', name: 'Back Alleys', seed: 502, low: { ...VALLEY, h: 7 },
  premise: 'A Pilferling has cleaned out three market stalls. The watch will not open the north gate until every last bun is back.',
  signature: { key: 'stolen', text: 'Catch the thief, then carry the stolen goods back to each stall. The watch opens the gate.' },
  landmark: { name: 'the Golden Goose', x: 95, y: 17.2, z: 70.6, from: 'start' },
  nodes: {
    start: { x: 100, z: 26, r: 10, h: 1 }, plaza: { x: 100, z: 82, r: 22, h: 1, bump: 0.05 }, west: { x: 42, z: 82, r: 13, h: 1, bump: 0.05 }, east: { x: 158, z: 82, r: 13, h: 1, bump: 0.05 },
    court: { x: 100, z: 142, r: 15, h: 3, bump: 0.05 }, yard: { x: 42, z: 142, r: 12, h: 3, bump: 0.05 }, exitSq: { x: 158, z: 142, r: 12, h: 4, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 'plaza', type: 'ramp', w: 7 }, { a: 'plaza', b: 'west', type: 'ramp', w: 6 }, { a: 'plaza', b: 'east', type: 'ramp', w: 6 }, { a: 'plaza', b: 'court', type: 'ramp', w: 7 }, { a: 'court', b: 'yard', type: 'ramp', w: 5 }, { a: 'court', b: 'exitSq', type: 'ramp', w: 6 },
    { a: 'yard', b: 'west', type: 'ramp', w: 5 }, { a: 'exitSq', b: 'east', type: 'ramp', w: 5 },      // loops: two back gates
  ],
  spawn: 'start', spawnYaw: 0, clear: [[100, 26, 10], [90, 72, 9], [33, 74, 7], [158, 71, 6], [36, 148, 5], [126, 141, 5]],
  missions: [
    { id: 'return', kind: 'return', title: 'Stolen goods', goal: 'Catch the thief, then take the goods back to all three stalls', reward: 'The north gate opens!', thanks: 'Every stall has its wares again.' },
    { id: 'keys', kind: 'collect', title: 'Three lamp keys', goal: 'Find the three lamplighter keys', reward: 'A Sunstone!', thanks: 'Now the lamps can be lit at dusk.' },
  ],
}, (k, H) => {
  k.add(H.sign(94, 20, 'Notice: the north gate stays shut until the stolen goods are back. Signed, the Night Watch.'), H.barrel(107, 22), H.crate(93, 32));
  // the plaza: the Golden Goose, the thief, and the first stall
  k.box(H.block(91, 72.4, 11, 9, -1, 10, 'brick'), H.block(91, 72.4, 12, 10, 10, 10.6, 'roof'), H.block(95, 72.4, 3, 3, 10.6, 18, 'brick'));
  k.camp0('plaza', 330, 14, 0).add(H.giver('return', 109, 72), H.giver('keys', 89, 94), H.elder(108, 96, 'Thieves run, but a charge is faster. Hold the button and keep after it!'), { t: 'thief', x: 100, z: 90, patrol: 13, m: 'return' }, H.stall('return', 113.4, 88), AWN(82.8, 75, { power: 28 }), H.ironchest(88, 72, [10, 25, 25], 1.57, { y: 10.6 }), H.secret('gooseroof', 89, 72, 3, { y: 10.6 }), ...H.camp(94, 86, [['masker', 2], ['stroller', 1]], { r: 3 }), H.hay(82, 90), H.steel(103, 98, [5, 5]), H.dragon('e2', 88, 82, 'free', { wait: 'mission:return' }));
  k.arch('plaza', 'court', { group: 'mission:return', f: 0.5, h: 15 });
  // west: through the thorns. A stall, and a key on a roof
  k.arch('plaza', 'west', { by: 'flame', f: 0.5, h: 15 }).box(H.block(33, 74, 8, 8, -1, 6, 'brick'), H.block(33, 74, 9, 9, 6, 6.5, 'roof'));
  k.camp0('west', 0, 10, -Math.PI / 2).add(H.stall('return', 35, 90, { color: 0x5aa0e0 }), AWN(41, 73), H.part('keys', 33, 74, 'gear', { y: 6.5 }), ...H.camp(42, 91, [['masker', 2], ['spiked', 1]], { r: 2.6 }), H.barrel(31, 83, [5, 5]), H.steel(48, 74, [5, 10]));
  // east: through the iron gate. A stall, and a larder
  k.arch('plaza', 'east', { by: 'charge', f: 0.5, h: 15 }).camp0('east', 180, 10, Math.PI / 2).add(H.stall('return', 165, 89, { color: 0x6fd08a }), ...H.camp(162, 80, [['shield', 2], ['spitter', 1]], { r: 3 }), H.crate(152, 91, [5, 5]), H.hay(169, 80)).room(158, 71.4, 5, 3.6, 's', 'flame', { h: 4.6 })(H.steel(157, 71, [10, 10]), H.part('keys', 159.4, 71.2, 'gear'), H.secret('larder', 158, 71.4, 2.2));
  // the court behind the gate: a rock fall, and the watch's own powder
  k.camp0('court', 250, 11, 0).add(H.elder(108, 132, 'The way out fell in last winter. The watch keeps a keg for that sort of thing. Mind your eyebrows.'), H.keg(127.4, 141, 'ak'), H.fuse([[108, 150], [116, 145], [126.4, 141.4]], 'ak'), ...H.camp(98, 149, [['brute', 1], ['masker', 2]], { r: 3.2 }), H.enemy('spitter', 110, 142, 0), H.barrel(90, 134, [5, 5]), H.steel(108, 154, [5, 5])).arch('court', 'exitSq', { by: 'blast', f: 0.5, h: 9 });
  k.camp0('yard', 0, 9, -Math.PI / 2).camp('yard', [['masker', 2], ['shield', 1]], { r: 3, prize: 'ironchest', ang: 170, rad: 5 }).add(H.lever(46, 134, 'back'), H.part('keys', 40, 151, 'gear'), H.hay(34, 134), H.thicket(48, 150, 3.4, 3.4, { h: 2.4 }), H.steel(48, 150, [10, 10]), H.secret('woodpile', 48, 150, 2.4)).arch('yard', 'west', { group: 'back', f: 0.4, h: 9, shortcut: true });
  // the way out
  k.camp0('exitSq', 180, 8, Math.PI / 2).add(H.elder(164, 150, 'A town is just a maze with shops in it.'), H.enemy('totem', 166, 136, 0), H.lever(152, 134, 'side'), H.nest(152, 150), { t: 'exit', x: 162, z: 143 }, { t: 'sunstone', id: 0, x: 86, z: 91, h: 1.3, wait: 'mission:keys' }).arch('exitSq', 'east', { group: 'side', f: 0.4, h: 9, shortcut: true });
  k.moths([[100, 78], [44, 84], [156, 84], [100, 138], [44, 140], [156, 144]], [[100, 30], [112, 80], [104, 146]]);
});

// ---------------------------------------------------------------- Clock Tower: wind it up and ride it
// Shape: a diamond with a tower in the middle of it. Out to both sides, back to the middle, and then straight up.
export const e3_clock = level({
  ...W, ...CANAL, id: 'e3_clock', name: 'Clock Tower', seed: 503,
  premise: 'The great clock has stopped, and the only road to the upper town is over the top of it.',
  signature: { key: 'clockhand', text: 'Wind both weights and the big hand turns. Step on at the bottom and ride it round to the ledges.' },
  landmark: { name: 'the clock tower', x: 100, y: 29, z: 104.6, from: 'start' },
  nodes: {
    start: { x: 100, z: 180, r: 9, h: 1 }, plaza: { x: 100, z: 124, r: 26, h: 1, bump: 0.05 }, west: { x: 38, z: 128, r: 13, h: 1, bump: 0.05 }, east: { x: 162, z: 128, r: 13, h: 1, bump: 0.05 }, upper: { x: 100, z: 48, r: 14, h: 30.6, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 'plaza', type: 'ramp', w: 7 }, { a: 'plaza', b: 'west', type: 'ramp', w: 6 }, { a: 'plaza', b: 'east', type: 'ramp', w: 6 }, { a: 'start', b: 'west', type: 'ramp', w: 5 }, { a: 'start', b: 'east', type: 'ramp', w: 5 },   // loops: the lanes on either side
    { a: 'plaza', b: 'upper', type: 'cliff', w: 9, solve: true, noBot: true },
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[100, 180, 9], [100, 108, 20], [31, 122, 6], [169, 122, 6], [100, 38, 6]],
  missions: [
    { id: 'quarters', kind: 'bells', title: 'Quarter bells', goal: 'Ram the four quarter bells round the square', reward: 'A Sunstone!', thanks: 'Right on the hour!' },
    { id: 'numerals', kind: 'collect', title: 'Fallen numerals', goal: 'Find the four numerals that fell off the clock face', reward: 'The clockmaker pays well!', thanks: 'She tells the time again.' },
  ],
}, (k, H) => {
  const num = (x, z, o) => H.part('numerals', x, z, 'gear', o);
  k.add(H.sign(94, 175, 'Clock stopped. Weights are in the two winding houses, left and right of the square.'), H.barrel(106, 185), H.crate(93, 185));
  // the winding houses
  k.camp0('west', 40, 9.6, Math.PI / 2).room(31, 122, 4.6, 4.6, 'e', 'charge', { h: 5 })(H.lever(30.4, 122, 'clock', { skin: 'winch' })).add(H.bell(38, 117.4, { m: 'quarters' }), num(28, 133), ...H.camp(36, 133, [['masker', 2], ['shield', 1]], { r: 2.8 }), H.steel(46, 121, [5, 10]), H.hay(30, 138));
  k.camp0('east', 140, 9.6, -Math.PI / 2).room(169, 122, 4.6, 4.6, 'w', 'flame', { h: 5 })(H.lever(169.6, 122, 'clock', { skin: 'winch' })).add(H.bell(162, 117.4, { m: 'quarters' }), num(172, 133), ...H.camp(164, 133, [['spiked', 2], ['spitter', 1]], { r: 2.8 }), H.barrel(154, 121, [5, 5]), H.crate(170, 138, [5, 5]));
  // the square
  k.camp0('plaza', 90, 20, Math.PI).add(H.giver('quarters', 90, 142), H.giver('numerals', 110, 142), H.elder(114, 134, 'The big hand goes all the way round. Step on at the bottom, and step off where you like.'), H.bell(80, 132, { m: 'quarters' }), H.bell(120, 132, { m: 'quarters' }), ...H.camp(86, 126, [['masker', 2], ['brute', 1]], { r: 3.2 }), ...H.camp(115, 122, [['masker', 1], ['stroller', 2]], { r: 3 }), H.barrel(78, 120, [5, 5]), H.steel(122, 116), H.hay(82, 110), H.enemy('diver', 100, 130, 6));
  // the tower: a stand to board from, the hand, and three ledges. The lever at three lets down the awning at twelve
  k.box(H.block(100, 96, 14, 14, -1, 30, 'stone'), H.block(100, 96, 15, 15, 30, 30.6, 'roof'), H.block(100, 113, 8, 6, 4.5, 6.5, 'wood'), H.block(97, 115, 0.6, 0.6, -1, 4.5, 'wood'), H.block(103, 115, 0.6, 0.6, -1, 4.5, 'wood'));
  k.box(H.block(90, 104.5, 7, 3, 15.2, 16, 'stone'), H.block(110, 104.5, 7, 3, 15.2, 16, 'stone'), H.block(100, 104.5, 7, 3, 24.2, 25, 'stone'));
  k.add(AWN(100, 118.6), H.plat(100, 16, 107.6, 3.6, 2.8, { wait: 'clock', skin: 'metal', h: 0.5, move: { circle: 9, plane: 'xy', period: 22, phase: 0.75 } }), { t: 'wheel', x: 100, y: 16, z: 103.6, r: 9.6, w: 0.5, period: 22, phase: 0.75 }, H.gem(100, 113, 5, 7.15));
  k.add(H.dragon('e3', 88.4, 104.5, 'cage', { y: 16 }), H.secret('nine', 88.6, 104.5, 2.6, { y: 16 }), H.lever(112, 104.5, 'top', { y: 16 }), H.gem(109, 104.5, 10, 16.65), num(98, 104.5, { y: 25 }), AWN(101.8, 104.4, { y: 25, wait: 'top' }), H.ironchest(95.4, 100, [25, 25, 25], 2.4, { y: 30.6 }), H.gem(104, 94, 25, 31.25));
  // the upper town
  k.add(H.lantern(100, 60, Math.PI), H.elder(107, 54, 'Wooden masks burn. Iron shields break. A clock... a clock you just have to wait for.'), num(92, 44), H.enemy('masker', 94, 50, 3), H.enemy('masker', 107, 44, 3), H.enemy('totem', 91, 54, 0), H.elder(92, 38, 'Time and tide, little dragon. You are right on time.'), H.steel(110, 48, [10, 10]), H.lever(94, 60, 'lift'), H.vent(80, 116, 34, { wait: 'lift', shortcut: true, r: 2.2 }), { t: 'exit', x: 100, z: 44 }).room(103, 37.6, 5, 3.6, 's', 'flame', { h: 4.4 })(H.ironchest(103, 37.2, [10, 10, 25], 0), H.secret('attic', 103, 37.6, 2.2));
  k.add(H.thicket(117, 139, 3.6, 3.6, { h: 2.4 }), H.steel(117, 139, [10, 10]), H.secret('hedge', 117, 139, 2.4), { t: 'sunstone', id: 0, x: 88, z: 146, h: 1.3, wait: 'mission:quarters' }, H.chest(112, 146, [25, 25, 10, 10], Math.PI, { wait: 'mission:numerals' }));
  k.moths([[40, 126], [160, 126], [90, 120], [112, 128], [98, 52], [100, 164]], [[100, 176], [100, 136], [104, 48]]);
});

// ---------------------------------------------------------------- Bazaar Maze: a road of lamps
// Shape: a wheel that climbs. Four islands go up round the spice tower, each higher than the last, and the way out is on top of it.
export const e4_bazaar = level({
  ...W, ...CANAL, id: 'e4_bazaar', name: 'Bazaar Maze', seed: 504,
  premise: 'Four bazaars stand on four rocks round the spice tower. Light a paper lantern, and a stair of floating lamps drifts out to the next.',
  signature: { key: 'lanternroute', text: 'Light a paper lantern and a stair of floating lamps appears. Hop from lamp to lamp.' },
  landmark: { name: 'the spice tower', x: 104.4, y: 20, z: 95.6, from: 'silk' },
  nodes: {
    silk: { x: 34, z: 100, r: 14, h: 1, bump: 0.05 }, fruit: { x: 100, z: 34, r: 14, h: 4, bump: 0.05 }, brass: { x: 166, z: 100, r: 14, h: 7, bump: 0.05 }, lampsq: { x: 100, z: 166, r: 14, h: 10, bump: 0.05 },
    tower: { x: 100, z: 100, r: 5, h: 13.5, bump: 0, noFill: true }, isle: { x: 166, z: 164, r: 8, h: 8.6, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'silk', b: 'fruit', type: 'gap', solve: true, needs: 'L1', gems: false }, { a: 'fruit', b: 'brass', type: 'gap', solve: true, needs: 'L2', gems: false }, { a: 'brass', b: 'lampsq', type: 'gap', solve: true, needs: 'L3', gems: false }, { a: 'lampsq', b: 'tower', type: 'gap', solve: true, needs: 'L4', gems: false },
    { a: 'tower', b: 'silk', type: 'gap', solve: true, needs: 'home', gems: false }, { a: 'brass', b: 'isle', type: 'gap', solve: true, needs: 'mission:lanterns', gems: false }, { a: 'isle', b: 'lampsq', type: 'gap', solve: true, needs: 'mission:lanterns', gems: false },   // loops: down from the tower, and by the island
  ],
  spawn: 'silk', spawnOff: [-8, 0], spawnYaw: Math.PI / 2, clear: [[28, 100, 9], [100, 24, 6], [108, 28, 6], [175, 95, 6], [106, 175, 7], [91, 170, 6]],
  missions: [
    { id: 'lanterns', kind: 'beacons', title: 'Light the bazaar', goal: 'Light all five paper lanterns', reward: 'A row of lamps to the island!', thanks: 'The bazaar is open!' },
    { id: 'gang', kind: 'camp', title: 'Lamp bandits', goal: 'Run the masked gang out of the brass bazaar', reward: 'A Sunstone!', thanks: 'Trade can start again.' },
  ],
}, (k, H) => {
  const lamp = (x, z, g, o = {}) => H.brazier(x, z, g, { skin: 'lantern', m: 'lanterns', ...o });
  const stair = (a, b, g, o = {}) => { const A = k.c.node(a), B = k.c.node(b), L = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, s0 = (o.r0 || nodeRadius(A)) + 0.6, s1 = L - (o.r1 || nodeRadius(B)) - 0.6, n = Math.round((s1 - s0) / (o.step || 5.3)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; k.add(H.plat(A.x + ux * s, A.h + (B.h - A.h) * i / n, A.z + uz * s, 3.4, 3.4, { wait: g, skin: 'light', h: 0.5, shortcut: o.shortcut })); if (o.gems && i % 3 === 1) k.add(H.gem(A.x + ux * s, A.z + uz * s, o.gems, A.h + (B.h - A.h) * i / n + 0.65)); } };
  const booth = (x, z, y, w = 7, d = 5) => k.box(H.block(x, z, w, d, y - 2, y + 2.6, 'wood'), H.block(x, z, w + 1, d + 1, y + 2.6, y + 3, 'awning'), H.block(x, z + d / 2 + 1.4, 2.4, 2, y - 1, y + 1.5, 'wood'));
  // silk: the first lantern, in the open
  k.add(H.sign(30, 93, 'Every lantern in the bazaar lights a road. This one goes to the fruit market.'), H.lantern(31, 109, Math.PI / 2), H.elder(23, 106, 'Paper lanterns like to be lit. They show you where to go, by way of thanks.'), lamp(43, 95, 'L1'), H.giver('lanterns', 35, 91), ...H.camp(43, 107, [['masker', 2]], { r: 2 }), H.barrel(26, 94), H.crate(39, 89.6, [5, 5])); stair('silk', 'fruit', 'L1');
  // fruit: a lantern locked in the counting house
  booth(107, 41, 4, 5.4, 4); k.camp0('fruit', 120, 10.4, 0).room(108, 28, 4.6, 4.6, 'w', 'charge', { h: 5 })(lamp(108.6, 28, 'L2')).add(...H.camp(97, 33, [['spiked', 2], ['masker', 1]], { r: 2.4 }), H.enemy('spitter', 90, 28, 0), H.hay(88, 34), H.steel(112, 36, [5, 10]), H.barrel(89, 39, [5, 5]), H.gem(107, 41, 5, 7.65)).room(99, 23.8, 4.6, 3, 's', 'flame', { h: 4.2 })(H.ironchest(99, 23.6, [10, 10, 25], 0), H.secret('fruitcellar', 99, 23.8, 2)); stair('fruit', 'brass', 'L2');
  // brass: the gang, and a lantern under the thorns
  booth(171, 107, 7, 5.4, 4); k.camp0('brass', 215, 10, 0).add(H.giver('gang', 160, 108), H.thicket(175, 95, 4.6, 4.6, { h: 2.6 }), lamp(175, 95, 'L3')).camp('brass', [['masker', 3], ['brute', 1]], { r: 3.4, m: 'gang', ang: 20, rad: 2 });
  k.add({ t: 'sunstone', id: 0, x: 163, z: 104, h: 1.3, wait: 'mission:gang' }, H.steel(168, 89, [5, 10]), H.crate(155, 104, [5, 5]), H.gem(171, 107, 10, 10.65), H.elder(178, 103, 'The brass-sellers say the top of the spice tower is the only quiet place in town.')); stair('brass', 'lampsq', 'L3');
  // the lamp square: two lanterns, one on a roof and one behind iron
  k.box(H.block(107, 174, 7, 7, 8, 15.3, 'brick'), H.block(107, 174, 8, 8, 15.3, 15.8, 'roof')); k.camp0('lampsq', 330, 10.6, 0).add(AWN(100.6, 174), lamp(108, 175, 'L4', { y: 15.8 }), H.gem(105.4, 172.6, 10, 16.45)).room(90, 170, 4.6, 4.6, 'e', 'charge', { h: 5 })(lamp(89.4, 170, 'L4')).add(H.sign(100, 159, 'The tower road needs two lights. One is on the roof. One is in the lock-up.'), ...H.camp(98, 164, [['shield', 2], ['masker', 1]], { r: 2.8 }), H.enemy('totem', 92, 161, 0), H.barrel(96, 177, [5, 5]), H.hay(112, 167)); stair('lampsq', 'tower', 'L4', { r1: 7 });
  // the spice tower: the way out, and a lamp stair straight home
  k.box(H.block(100, 100, 14, 14, -5, 13.6, 'brick'), H.block(104.4, 95.6, 3, 3, 13.6, 21, 'brick'));
  k.add(H.lantern(96, 105, Math.PI), H.elder(104.6, 101, 'A lamp, a road. A locked box, a charge. You have the knack of this town.'), H.lever(94.6, 96, 'home'), { t: 'exit', x: 99, z: 97 }, H.steel(105, 105, [10, 10]), H.secret('spicetop', 105, 105, 2.4)); stair('tower', 'silk', 'home', { r0: 7, step: 4.8, shortcut: true });
  // the island: every lantern lit
  stair('brass', 'isle', 'mission:lanterns', { gems: 5 }); stair('isle', 'lampsq', 'mission:lanterns', { gems: 5 }); k.add(H.dragon('e4', 167, 166, 'cage'), H.gem(163, 161, 25), H.secret('isle', 166, 164, 4));
  k.moths([[36, 102], [100, 36], [164, 98], [102, 164], [98, 102], [32, 90]], [[30, 104], [96, 32], [102, 170]]);
});
