// Glimmerdeep: four hand-built levels underground. The realm's own words: mushrooms that spring up when their spore pods are lit,
// bridges of light, water you send away, and a beam that has to be led round by mirrors.
import { level, FILL, VALLEY } from './kit.js';
import { THEMES, SCATTER } from './themes.js';

const W = { world: 'glimmerdeep', theme: THEMES.crystal, scatter: SCATTER.crystal, music: 'crystal', fill: FILL };
const M = (x, z, o = {}) => ({ t: 'spring', x, z, skin: 'mushroom', power: 24, ...o });

// ---------------------------------------------------------------- Mushroom Hollow: grow your own stairs
// Shape: a well. Three ledges climb round it, six metres at a time, and each needs a mushroom that is not there yet.
export const d1_mushroom = level({
  ...W, id: 'd1_mushroom', name: 'Mushroom Hollow', seed: 401, low: { ...VALLEY, h: 7 },
  premise: 'The springy mushrooms have gone to spore. Light a pod, and one shoots up while you watch.',
  signature: { key: 'bounce', text: 'Light a spore pod and a pink mushroom grows. Land on it and it throws you up.' },
  landmark: { name: 'the giant mushroom', x: 108, y: 37, z: 181, from: 'cap' },
  nodes: {
    start: { x: 100, z: 28, r: 11, h: 2 }, glade: { x: 100, z: 76, r: 17, h: 2, bump: 0.08 }, west: { x: 50, z: 76, r: 13, h: 2 }, east: { x: 147, z: 122, r: 12, h: 8 }, ledge1: { x: 104, z: 122, r: 13, h: 8, bump: 0.08 },
    ledge2: { x: 50, z: 136, r: 14, h: 14, bump: 0.08 }, cap: { x: 98, z: 172, r: 14, h: 20, bump: 0.08, noFill: true }, exitPad: { x: 156, z: 172, r: 11, h: 21, noFill: true },
  },
  links: [
    { a: 'start', b: 'glade', type: 'ramp', w: 7 }, { a: 'glade', b: 'west', type: 'ramp', w: 6 }, { a: 'ledge1', b: 'east', type: 'ramp', w: 6 },
    { a: 'glade', b: 'ledge1', type: 'cliff', w: 12 }, { a: 'ledge1', b: 'ledge2', type: 'cliff', w: 10 }, { a: 'ledge2', b: 'cap', type: 'cliff', w: 10 }, { a: 'cap', b: 'exitPad', type: 'ramp', w: 6 },
    { a: 'ledge1', b: 'glade', type: 'gap', oneWay: true, noBot: true, solve: true, gems: false }, { a: 'ledge2', b: 'ledge1', type: 'gap', oneWay: true, noBot: true, solve: true, gems: false }, { a: 'cap', b: 'ledge2', type: 'gap', oneWay: true, noBot: true, solve: true, gems: false },   // loops: off any ledge you land on the one before
  ],
  spawn: 'start', spawnYaw: 0, clear: [[100, 28, 11], [101, 87, 8], [57, 70, 6], [148, 113, 7], [52, 142, 8], [92, 176, 8]],
  missions: [{ id: 'spores', kind: 'collect', title: 'Four glow-spores', goal: 'Gather the four glow-spores before the grubbles eat them', reward: 'A Sunstone!', thanks: 'They will light the hollow for a year.' }],
}, (k, H) => {
  const spore = (x, z, y) => H.part('spores', x, z, 'toy', y === undefined ? {} : { y }), pod = (x, z, g, o = {}) => H.brazier(x, z, g, { skin: 'crystal', ...o });
  k.add(H.sign(94, 36, 'Everything up there is out of reach. Everything up there used to have a mushroom under it.'), H.barrel(107, 24), H.crate(92, 22));
  // the glade: two arms, and the foot of the first ledge
  k.camp0('glade', 270, 14, 0).add(H.giver('spores', 110, 66), H.elder(88, 67, 'Find the pods. They are dry as paper. One spark and up they come.'), M(101, 87.4, { wait: 'm1' }), ...H.camp(93, 82, [['hopper', 2], ['stroller', 1]], { r: 3.2 }), H.crate(113, 80, [5, 5]), H.hay(88, 76), spore(112, 72));
  k.arch('glade', 'west', { by: 'flame', f: 0.5, h: 7 }).camp0('west', 0, 10, 0).add(pod(57, 70, 'm1'), ...H.camp(48, 82, [['burrower', 2], ['stroller', 1]], { r: 3.6 }), H.barrel(52, 66), H.steel(41, 82, [5, 10]), spore(43, 70));
  // first ledge: the second mushroom grows here
  k.camp0('ledge1', 0, 10, 0).add(M(95.4, 124.4, { wait: 'm2' }), ...H.camp(108, 128, [['spiked', 2], ['spitter', 1]], { r: 3 }), H.barrel(111, 115, [5, 5]), spore(103, 132), H.elder(100, 112, 'Jump on, and press jump again at the top to glide. It is the only way to travel.'));
  k.arch('ledge1', 'east', { by: 'charge', f: 0.5, h: 7 }).camp0('east', 60, 9, Math.PI).add(pod(139.4, 117, 'm2'), ...H.camp(142, 128, [['shield', 2], ['burrower', 1]], { r: 2.6 }), H.crate(155, 118, [5, 5]), H.hay(154, 127)).room(148, 113, 5, 3.6, 's', 'flame', { h: 4.4 })(H.ironchest(148, 112.6, [10, 10, 25], 0), H.secret('roots', 148, 113, 2.2));
  // second ledge: the third pod sits on a cap of its own, one bounce up
  k.camp0('ledge2', 300, 11, 0).box(H.block(44, 142, 7, 7, 18.4, 20, 'mushroom'), H.block(44, 142, 2, 2, 12, 18.4, 'wood')).add(M(50.6, 146), pod(43, 142, 'm3', { y: 20 }), H.gem(45.6, 140.4, 10, 20.65), M(57.6, 141.6, { wait: 'm3' }), ...H.camp(43, 130, [['brute', 1], ['burrower', 1], ['spiked', 1]], { r: 3.4 }), H.steel(56, 146, [5, 5]), H.crate(60, 132, [5, 5]));
  // the cap: Spore on the tallest mushroom of all, with the lever for the last gate
  k.camp0('cap', 240, 11, 0).box(H.block(91, 177, 8, 8, 24.6, 26.2, 'mushroom'), H.block(91, 177, 2.4, 2.4, 18, 24.6, 'wood'), H.block(108, 187, 3, 3, 18, 36, 'wood'), H.block(108, 187, 12, 11, 36, 39, 'mushroom')).add(M(98.4, 179), H.lever(89, 175.4, 'door', { y: 26.2 }), H.dragon('d1', 92.6, 179, 'free', { y: 26.2 }), H.gem(93, 175, 25, 26.85), H.barrel(75, 153, [5, 5]), H.enemy('hopper', 79, 158, 3), H.secret('bigcap', 91, 177, 4, { y: 26.2 }), ...H.camp(104, 168, [['shield', 2], ['burrower', 1]], { r: 3 }), H.enemy('totem', 104, 176, 0), H.barrel(108, 178, [5, 5]));
  k.arch('cap', 'exitPad', { group: 'door', f: 0.5, h: 14, wing: 6 });
  k.add(H.elder(150, 165, 'A grubble is only dirt until it pops up. Wait for it, then strike.'), H.nest(162, 179), H.lever(163, 168, 'stair'), M(110, 86, { wait: 'stair', power: 36, shortcut: true }), H.thicket(152, 179, 3.6, 3.4, { h: 2.4 }), H.steel(152, 179, [10, 10]), H.secret('nook', 152, 179, 2.4), { t: 'exit', x: 158, z: 171 }, { t: 'sunstone', id: 0, x: 106, z: 60.6, h: 1.3, wait: 'mission:spores' });
  k.moths([[100, 72], [48, 78], [146, 120], [102, 122], [54, 134], [100, 170]], [[98, 30], [112, 86], [154, 170]]);
});

// ---------------------------------------------------------------- Prism Caves: every crystal lights a bridge
// Shape: a ring on black water. Each crystal lights the way to the next island, right round and back to the hub.
export const d2_prism = level({
  ...W, id: 'd2_prism', name: 'Prism Caves', seed: 402, dark: { far: 34, step: 18, max: 130 },
  premise: 'It is dark in the Prism Caves. The crystals will light the way, if someone breathes fire on them.',
  signature: { key: 'dark', text: 'Breathe fire on a crystal: the dark draws back and a bridge of light appears.' },
  landmark: { name: 'the great prism', x: 108, y: 24, z: 62, from: 'north' },
  low: { h: -4.2, amp: 0.4, scale: 0.05 }, liquid: { kind: 'water', y: -0.6 },
  nodes: {
    start: { x: 100, z: 176, r: 11, h: 2 }, hub: { x: 100, z: 130, r: 15, h: 2.4, bump: 0.05 }, left: { x: 34, z: 130, r: 13, h: 2.4, bump: 0.05 }, gallery: { x: 34, z: 68, r: 12, h: 2.4, bump: 0.05 }, north: { x: 100, z: 68, r: 15, h: 2.4, bump: 0.05, noFill: true },
    right: { x: 164, z: 130, r: 13, h: 2.4, bump: 0.05 }, exitCave: { x: 164, z: 68, r: 12, h: 2.4, bump: 0.05, noFill: true }, isle: { x: 164, z: 177, r: 8, h: 2.4, bump: 0.05, noFill: true },
  },
  links: [
    { a: 'start', b: 'hub', type: 'ramp', w: 6 }, { a: 'hub', b: 'left', type: 'walk', needs: 'c1' }, { a: 'left', b: 'gallery', type: 'walk', needs: 'c2' }, { a: 'gallery', b: 'north', type: 'walk', needs: 'c3' },
    { a: 'north', b: 'hub', type: 'walk', needs: 'c5' }, { a: 'hub', b: 'right', type: 'walk', needs: 'c5' }, { a: 'right', b: 'exitCave', type: 'walk', needs: 'c4' },   // loop: the ring of light
    { a: 'right', b: 'isle', type: 'walk', needs: 'mission:glow' }, { a: 'exitCave', b: 'north', type: 'walk', needs: 'glowpath' },                                    // loop: a last bridge back
  ],
  spawn: 'start', spawnYaw: Math.PI, clear: [[100, 176, 11], [108, 62, 9], [27, 124, 6], [170, 135, 7], [28, 62, 6], [40, 60, 6]],
  missions: [{ id: 'glow', kind: 'beacons', title: 'Wake the crystals', goal: 'Breathe fire on all six crystals', reward: 'A bridge of light to the island!', thanks: 'The caves are glowing!' }],
}, (k, H) => {
  const crystal = (x, z, g, o = {}) => H.brazier(x, z, g, { skin: 'crystal', m: 'glow', ...o }), light = (a, b, g, o = {}) => k.span(a, b, { y: 2.4, w: 4.6, wait: g, skin: 'light', th: 0.5, ...o });
  k.add({ t: 'glow', x: 108, y: 23, z: 62, color: 0x9ff4ff, size: 22 }, H.sign(94, 169, 'Dark, is it not? Breathe on a crystal and look where the light goes.'), H.barrel(107, 171), H.steel(94, 182, [5, 5]));
  // the hub: one crystal, in the open
  k.camp0('hub', 90, 12, Math.PI).add(crystal(91, 124, 'c1'), H.giver('glow', 108, 138), H.elder(110, 121, 'A bridge of light is as solid as stone, for as long as its crystal burns.'), ...H.camp(92, 135, [['hopper', 2], ['burrower', 1]], { r: 2.4 }), H.crate(110, 126, [5, 5]), H.barrel(97, 119, [5, 5]));
  // the left arm: its crystal is shut in behind iron
  light('hub', 'left', 'c1').camp0('left', 315, 10, 0).room(27, 124, 4.6, 4.6, 'e', 'charge', { h: 5, skin: 'crystal' })(crystal(26.4, 124, 'c2')).add(...H.camp(35, 136, [['burrower', 2], ['stroller', 1]], { r: 2.8 }), H.hay(44, 137), H.steel(26, 134, [5, 10]));
  // the gallery: the third one burns on top of a column
  light('left', 'gallery', 'c2').camp0('gallery', 60, 9.6, 0).box(H.tower(28, 62, 4.6, 2, 9.2, 'crystal', { start: 3, ledge: 2.8, ledgeSkin: 'crystal' })).add(crystal(28, 62, 'c3', { y: 9.2 }), ...H.camp(30, 73, [['shield', 2], ['spitter', 1]], { r: 2.8 }), H.hay(43, 72), H.elder(24, 70, 'Light a thing and see what it is. That works for more than crystals.')).room(40, 60, 4.6, 3.6, 's', 'charge', { h: 4.6 })(H.ironchest(40, 59.6, [10, 10, 25], 0), H.secret('strongroom', 40, 60, 2.2));
  // north: a crystal by the water lights two ways at once, and one behind thorns is half of the last bridge
  light('gallery', 'north', 'c3').camp0('north', 135, 12, Math.PI).box(H.block(108, 60, 5, 5, 1, 18, 'crystal'), H.block(108, 60, 2.6, 2.6, 18, 22, 'crystal')).add(crystal(105, 80, 'c5'), H.thicket(96, 57.6, 5, 4.4, { h: 2.6 }), crystal(96, 57, 'c4'), H.sign(110, 73, 'The last bridge drinks light from two crystals. One is here, in the thorns. One is over on the right arm.'), ...H.camp(100, 72, [['brute', 1], ['burrower', 1]], { r: 3 }), H.steel(112, 67, [5, 5]), H.crate(88, 62));
  light('north', 'hub', 'c5'); light('hub', 'right', 'c5');
  // the right arm: the other half, up on a ruined pillar
  k.camp0('right', 180, 10, 0).box(H.tower(170, 135, 4.4, 2, 6.2, 'crystal', { start: 2, ledge: 2.8, ledgeSkin: 'crystal' })).add(crystal(170, 135, 'c4', { y: 6.2 }), ...H.camp(166, 123, [['spiked', 2], ['shield', 1]], { r: 3 }), H.enemy('spitter', 160, 138, 0), H.barrel(173, 127, [5, 5]), H.crate(156, 121)); light('right', 'exitCave', 'c4');
  // the way out, a bridge back, and the island that only shows when every crystal burns
  k.camp0('exitCave', 90, 9, 0).add(H.lever(156, 63, 'glowpath'), H.enemy('totem', 170, 60, 0), H.enemy('shield', 160, 60, 4), H.elder(172, 74, 'Not so dark now. You could read down here, if anybody had brought a book.'), H.chest(165, 58.4, [10, 10, 25], 0), H.plat(133.5, 2.4, 68, 39, 4.4, { wait: 'glowpath', skin: 'light', h: 0.5, shortcut: true }), { t: 'exit', x: 168, z: 67 }).cache('ledge', 173, 65, 'steelcrate', [10, 10], { yaw: -1.57, clue: [171, 62.6] });
  light('right', 'isle', 'mission:glow').add(H.dragon('d2', 165, 179, 'cage'), H.gem(161, 175, 25), H.secret('isle', 164, 177, 4), { t: 'sunstone', id: 0, x: 168, z: 174, h: 1.3 });
  k.moths([[102, 128], [36, 132], [162, 132], [98, 70], [36, 66], [162, 70]], [[100, 172], [104, 66], [164, 173]]);
});

// ---------------------------------------------------------------- Tide Chambers: pull the plug
// Shape: a spiral that goes down. Four chambers, one inside the turn of the next, all under water until you let it out.
export const d3_tide = level({
  ...W, id: 'd3_tide', name: 'Tide Chambers', seed: 403, low: { ...VALLEY, h: 6 },
  premise: 'The chambers are flooded to the brim. Somewhere under all that water is the way out.',
  signature: { key: 'drain', text: 'Ram a sluice lever and the water drops, uncovering the floor below.' },
  landmark: { name: 'the sluice wheel', x: 92, y: 28, z: 32, from: 'rim' },
  liquid: { kind: 'water', y: 13.4 },
  nodes: {
    start: { x: 34, z: 42, r: 11, h: 16.4 }, rim: { x: 92, z: 42, r: 14, h: 15.4 }, upper: { x: 150, z: 48, r: 14, h: 10.5, bump: 0.08 }, middle: { x: 154, z: 110, r: 15, h: 6, bump: 0.08 }, bottom: { x: 92, z: 132, r: 17, h: 1.4, bump: 0.08 },
    balcony: { x: 92, z: 88, r: 10, h: 10.4 }, sump: { x: 34, z: 132, r: 12, h: 1.2, noFill: true },
  },
  links: [
    { a: 'start', b: 'rim', type: 'ramp', w: 6 }, { a: 'rim', b: 'upper', type: 'ramp', w: 7 }, { a: 'upper', b: 'middle', type: 'ramp', w: 7 }, { a: 'middle', b: 'bottom', type: 'ramp', w: 7 }, { a: 'bottom', b: 'sump', type: 'ramp', w: 6 },
    { a: 'rim', b: 'balcony', type: 'ramp', w: 5 }, { a: 'balcony', b: 'bottom', type: 'ramp', w: 5 },          // loop: the old stair, drowned at its foot
    { a: 'sump', b: 'start', type: 'cliff', w: 6, solve: true, noBot: true, needs: 'overflow', gems: false },                // loop: the overflow, once it is open
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[34, 42, 11], [35, 124, 5], [92, 33, 6], [157, 41, 6], [162, 116, 6], [92, 142, 6]],
  missions: [{ id: 'pearls', kind: 'collect', title: 'Four pearls', goal: 'Find the four pearls the water was hiding', reward: 'A Sunstone!', thanks: 'They were under our noses all along.' }],
}, (k, H) => {
  const pearl = (x, z) => H.part('pearls', x, z, 'toy');
  k.add(H.sign(40, 35, 'All this water has to go somewhere. Three sluices, three levers. They are metal: you know what to do.'), H.barrel(29, 36), H.crate(40, 48), H.hay(62, 40.4), H.enemy('stroller', 66, 43, 3));
  // the rim: the first lever by the great wheel
  k.camp0('rim', 180, 11, Math.PI / 2).box(H.block(92, 31.6, 6, 4, 14, 24, 'slate')).add({ t: 'wheel', x: 92, y: 24, z: 34.6, r: 5, w: 1.2, period: 12 }, H.lever(100, 48, 's1'), { t: 'tide', group: 's1', x: 150, z: 48, y: 8.6 }, H.giver('pearls', 84, 50), H.elder(83, 34, 'One lever, one chamber. The trail from each shows you which water it will take.'), ...H.camp(97, 38, [['hopper', 2], ['stroller', 1]], { r: 2.8 }), H.steel(103, 41, [5, 5]));
  // the balcony: a dry look at how far down it goes
  k.camp0('balcony', 270, 7, 0).add(H.enemy('spitter', 97, 92, 0), H.enemy('spiked', 88, 92, 3), H.hay(97, 83), H.ironchest(86, 85, [10, 10, 25], 1.2), H.secret('balcony', 86, 85, 2.4), H.crate(94, 95, [5, 5]));
  // upper chamber: the second lever, grown over
  k.camp0('upper', 180, 11, 0).room(157, 41, 4.6, 4.6, 'w', 'flame', { h: 5, skin: 'slate', door: { skin: 'thicket' } })(H.lever(157.6, 41, 's2')).add({ t: 'tide', group: 's2', x: 154, z: 110, y: 4 }, pearl(145, 40), ...H.camp(149, 55, [['burrower', 2], ['shield', 1]], { r: 3.4 }), H.steel(140, 53, [5, 10]), H.barrel(159, 54, [5, 5]));
  // middle chamber: the third lever, walled in by a rock fall; a keg washed up beside it
  k.camp0('middle', 260, 12, 0).room(163, 117, 4.4, 4.4, 'w', 'blast', { h: 5, skin: 'slate' })(H.lever(163.8, 117, 's3')).add(H.keg(157, 118.6, 'kt'), H.fuse([[146, 104], [150, 112], [156, 117.8]], 'kt'), { t: 'tide', group: 's3', x: 92, z: 132, y: -1 }, pearl(164, 106), ...H.camp(150, 118, [['brute', 1], ['stroller', 2]], { r: 3.4 }), H.enemy('burrower', 160, 101, 5), H.hay(143, 114), H.crate(156, 99, [5, 5]));
  // the bottom: Ripple on the floor, two more pearls, an iron door
  k.camp0('bottom', 10, 14, 0).add(H.dragon('d3', 98, 143, 'cage'), pearl(82, 124), pearl(104, 124), H.gem(88, 145, 10), ...H.camp(88, 134, [['burrower', 2], ['shield', 2]], { r: 4 }), H.enemy('totem', 86, 143, 0), H.barrel(80, 138, [5, 5]), H.secret('seabed', 98, 143, 3, { clue: false }), H.elder(94, 121, 'I held my breath the whole time. Well. A crystal helps.'));
  k.arch('bottom', 'sump', { by: 'charge', f: 0.5, h: 9 });
  k.arch('sump', 'start', { group: 'overflow', f: 0.8, y: 16.4, h: 8, shortcut: true }).camp0('sump', 0, 9, 0).add(H.lever(28, 124, 'overflow'), H.vent(35, 124.4, 19, { wait: 'overflow', shortcut: true, r: 2.2 }), H.elder(27, 138, 'Dry at last. Wood burns, metal gets charged, and water... water you send away.'), H.enemy('totem', 40, 141, 0), H.nest(28, 130), H.thicket(35, 141, 4, 2.6, { h: 2.4 }), H.steel(35, 141, [10, 10]), H.secret('drain', 35, 141, 2.4), { t: 'exit', x: 31, z: 133.6 }, { t: 'sunstone', id: 0, x: 88, z: 52, h: 1.3, wait: 'mission:pearls' });
  k.moths([[92, 46], [148, 50], [152, 108], [92, 128], [92, 86], [36, 128]], [[34, 46], [104, 136], [150, 60]]);
});

// ---------------------------------------------------------------- Echo Tunnels: lead the light round
// Shape: a square that ends where it began. The crystal door is right beside the start; the light has to go all the way round to it.
export const d4_echo = level({
  ...W, id: 'd4_echo', name: 'Echo Tunnels', seed: 404, low: VALLEY,
  premise: 'A crystal door, right here, and it only opens to light. The lamp is round one corner, and the light has three more to turn.',
  signature: { key: 'mirror', text: 'Light the lamp, then ram each mirror round: the beam bends on to the next.' },
  landmark: { name: 'the crystal door', x: 134, y: 9.6, z: 170, from: 'start' },
  nodes: {
    start: { x: 110, z: 170, r: 14, h: 2, bump: 0.06, noFill: true }, lampHall: { x: 40, z: 170, r: 13, h: 2, bump: 0.06 }, west: { x: 40, z: 108, r: 13, h: 3, bump: 0.06 }, corner: { x: 40, z: 44, r: 13, h: 4, bump: 0.06 },
    bend: { x: 110, z: 44, r: 14, h: 5, bump: 0.06 }, choir: { x: 110, z: 108, r: 14, h: 3.4, bump: 0.06 }, vault: { x: 162, z: 170, r: 11, h: 3, noFill: true }, side: { x: 162, z: 108, r: 11, h: 11 },
  },
  links: [
    { a: 'start', b: 'lampHall', type: 'ramp', w: 7 }, { a: 'lampHall', b: 'west', type: 'ramp', w: 7 }, { a: 'west', b: 'corner', type: 'ramp', w: 7 }, { a: 'corner', b: 'bend', type: 'ramp', w: 7 }, { a: 'bend', b: 'choir', type: 'ramp', w: 7 },
    { a: 'choir', b: 'start', type: 'ramp', w: 7 }, { a: 'start', b: 'vault', type: 'ramp', w: 6 }, { a: 'choir', b: 'side', type: 'ramp', w: 5 }, { a: 'vault', b: 'side', type: 'cliff', w: 5, solve: true, noBot: true, gems: false },     // loops: the whole square, and the singer's passage
  ],
  spawn: 'start', spawnYaw: Math.PI / 2, clear: [[110, 170, 14], [35, 175, 6], [40, 40, 7], [112, 40, 7], [163, 99, 6], [162, 161, 5]],
  missions: [{ id: 'swarm', kind: 'arena', title: 'Grubble swarm', goal: 'Stand your ground in the choir', needStart: true, reward: 'The choir chest opens!', thanks: 'Not one left under the floor.' }],
}, (k, H) => {
  const mirror = (x, z, n, o = {}) => H.lever(x, z, 'door', { skin: 'mirror', fires: 'f' + n, ...o }), beam = (x, z, x1, z1, n, y = 5.6) => ({ t: 'beam', x, z, x1, z1, y, wait: 'f' + n });
  // the start: the door, the last mirror, and nothing to shine at it yet
  k.arch('start', 'vault', { group: 'door', f: 0.45, h: 9, skin: 'crystal' }).add(H.sign(103, 162, 'The door opens to light. So: find the lamp, and mind the corners.'), H.elder(116, 180, 'Light goes straight until something turns it. Ram a mirror and it swings to face the next.'), mirror(110, 165.6, 4), beam(110, 166.8, 135, 166.8, 4, 5), H.barrel(102, 178), H.steel(118, 161, [5, 5]));
  // the lamp, behind the first thorns
  k.arch('start', 'lampHall', { by: 'flame', f: 0.5, h: 7 }).camp0('lampHall', 0, 10, 0).add(H.brazier(40, 176, 'door', { skin: 'crystal', fires: 'f1' }), beam(40, 176, 40, 41, 1), ...H.camp(34, 165, [['burrower', 2], ['stroller', 1]], { r: 3.2 }), H.hay(48, 177), H.crate(31, 172, [5, 5]), H.barrel(48, 161));
  // the west hall: an echo bell lifts the gate
  k.camp0('west', 90, 10, Math.PI).add(H.bell(48, 101, { group: 'echo' }), ...H.camp(37, 104, [['shield', 2], ['spitter', 1]], { r: 3.2 }), H.steel(30, 112, [5, 10]), H.crate(48, 114, [5, 5])).arch('west', 'corner', { group: 'echo', f: 0.5, h: 7, dh: 4.4 });
  // the corner: first mirror, in a ring of roots
  k.camp0('corner', 60, 10, 0).add(H.thicket(40, 40.4, 5, 4.6, { h: 2.6 }), mirror(40, 40.4, 2), beam(40, 41, 110, 41, 2, 6.4), ...H.camp(33, 50, [['spiked', 2], ['burrower', 1]], { r: 3 }), H.barrel(50, 50, [5, 5]));
  k.arch('corner', 'bend', { by: 'charge', f: 0.5, h: 7 });
  // the bend: second mirror, on a plinth you have to climb
  k.camp0('bend', 180, 11, 0).box(H.block(110, 37.4, 5, 5, 3, 7.2, 'crystal'), H.block(114.4, 39.4, 3.6, 3.6, 3, 6.2, 'crystal')).add(mirror(110, 38, 3, { y: 7.2 }), beam(110, 40, 110, 165.6, 3, 6.4), ...H.camp(107, 51, [['brute', 1], ['shield', 2]], { r: 3.4 }), H.enemy('totem', 102, 36, 0), H.steel(121, 48, [5, 10]), H.hay(98, 50), H.elder(103, 45, 'Two more turns and it is home. Listen: you can hear the door humming.'));
  // the choir: the swarm, and the passage back to the start
  k.camp0('choir', 270, 11, 0).add(H.giver('swarm', 118, 100)).camp('choir', [['burrower', 2], ['stroller', 1]], { m: 'swarm', wave: 0, r: 4 }).camp('choir', [['burrower', 2], ['spiked', 1]], { m: 'swarm', wave: 1, r: 5, turn: 1.3 });
  k.add(H.ironchest(104, 112, [25, 25, 10], 0, { wait: 'mission:swarm' }), H.crate(119, 114, [5, 5]), H.lever(117, 117, 'back')).arch('choir', 'start', { group: 'back', f: 0.35, h: 7, shortcut: true });
  // the singer's passage: Echo behind a door of its own, and a strongroom
  k.arch('choir', 'side', { by: 'charge', f: 0.5, h: 7 }).camp0('side', 180, 8, 0).room(163, 99.4, 5, 4, 's', 'flame', { h: 4.8, skin: 'crystal' })(H.dragon('d4', 162, 99, 'cage'), H.gem(165, 98.6, 25), H.secret('singer', 163, 99.4, 2.6)).add(...H.camp(166, 111, [['shield', 2]], { r: 2.8 }), H.steel(170, 104, [10, 10]), H.barrel(156, 115, [5, 5]));
  k.arch('vault', 'side', { group: 'door', f: 0.4, y: 11, h: 7, shortcut: true });
  k.camp0('vault', 180, 8, 0).add(H.lever(155, 164, 'inside'), H.vent(162, 162, 11.4, { wait: 'inside', shortcut: true, r: 2 }), H.enemy('totem', 170, 167, 0), H.chest(162, 179, [10, 25, 25], Math.PI), H.thicket(170, 175, 2.8, 4, { h: 2.4 }), H.steel(170, 175, [10, 10]), H.secret('nook', 170, 175, 2.4), H.gem(155, 177, 10), H.secret('behind', 155, 177, 2.2), H.elder(171, 164, 'Echo is the only one who answers back down here. Do come again!'), { t: 'exit', x: 165, z: 170 }, { t: 'sunstone', id: 0, x: 158, z: 174, h: 1.3 });
  k.moths([[40, 168], [42, 106], [42, 48], [108, 46], [110, 106], [164, 110]], [[108, 173], [112, 60], [162, 168]]);
});
