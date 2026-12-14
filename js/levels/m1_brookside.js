// Mossgate Meadows 1: Brookside.
// Premise: the drawbridge is up, and the old watchtower stands on the far bank of the brook.
// Signature: burn the rope tie and the drawbridge drops. Teaches the one rule: wood burns, metal gets charged.
import { gem, gemRing, trail, arc, crate, barrel, hay, steel, chest, ironchest, thicket, grate, rope, plat, giver, sign, ring, wooly, pen, secret, dragon, enemy, camp, nest, moth, lantern, elder, block, tower, alcove } from './helpers.js';

const THEME = {
  grass: 0x58c76a, grass2: 0x7ad98a, rock: 0x9aa2b5, sand: 0xe6d79b, sandBelow: -0.3,
  sky: [0x3b8fff, 0xbfeaff], fog: 0xc4ecff, fogNear: 80, fogFar: 215,
  water: 0x3fb8ff, palette: { leaf: 0x2fae5a, leaf2: 0x46c870, trunk: 0x8a5a33 },
};
const riverX = (z) => 105 + Math.sin((z - 100) * 0.05) * 6;

export default {
  id: 'm1_brookside', name: 'Brookside', world: 'mossgate', seed: 11, bar: true,
  premise: 'The drawbridge is up, and the old watchtower waits on the far bank.',
  signature: { key: 'drawbridge', text: 'Burn the rope tie and the drawbridge drops.' },
  landmark: { name: 'the old watchtower', x: 150, y: 17, z: 57 },
  size: 200, theme: THEME, music: 'meadow',
  low: { h: 0.5, amp: 0.3, scale: 0.05 },
  liquid: { kind: 'water', y: -0.4 },
  rim: 10, rimH: 20,      // the valley wall is too steep to climb (the old one could be walked up, and glided from)
  // the brook runs the whole length of the valley: twelve metres of water, steep banks
  shape(x, z, h) { const d = Math.abs(x - riverX(z)), t = 1 - Math.min(1, Math.max(0, (d - 6) / 1.8)); return h + (-3.2 - h) * (t * t * (3 - 2 * t)); },
  nodes: {
    start: { x: 28, z: 100, r: 12, h: 0.5 },
    meadow: { x: 66, z: 100, r: 14, h: 0.6 },
    bankW: { x: 92, z: 100, r: 5, h: 1.0, edge: 1.4 },
    bankE: { x: 118, z: 100, r: 5, h: 1.0, edge: 1.4 },
    east1: { x: 146, z: 100, r: 14, h: 0.6 },
    exitPad: { x: 172, z: 128, r: 9, h: 2.2, noFill: true },
    hillA: { x: 56, z: 50, r: 12, h: 4 },
    stoneB: { x: 80, z: 43, r: 6.5, h: 4.4, edge: 1.6 },
    towerHill: { x: 150, z: 56, r: 13, h: 5, noFill: true },
    cove: { x: 40, z: 150, r: 10, h: 0.6, noFill: true },
    crag: { x: 92, z: 150, r: 8, h: 1.2 },
    southE: { x: 127, z: 150, r: 9, h: 1.2 },
  },
  links: [
    { a: 'start', b: 'meadow', type: 'ramp', w: 8 },
    { a: 'meadow', b: 'bankW', type: 'ramp', w: 5 },
    { a: 'bankW', b: 'bankE', type: 'walk' },            // the drawbridge
    { a: 'bankE', b: 'east1', type: 'ramp', w: 5 },
    { a: 'east1', b: 'exitPad', type: 'ramp', w: 6 },
    { a: 'meadow', b: 'hillA', type: 'ramp', w: 6 },
    { a: 'hillA', b: 'stoneB', type: 'gap' },
    { a: 'east1', b: 'towerHill', type: 'ramp', w: 6 },
    { a: 'start', b: 'cove', type: 'ramp', w: 6 },
    { a: 'cove', b: 'crag', type: 'ramp', w: 6 },        // loop: start - meadow - crag - cove
    { a: 'meadow', b: 'crag', type: 'ramp', w: 6 },
    { a: 'east1', b: 'southE', type: 'ramp', w: 6 },
    { a: 'southE', b: 'crag', type: 'walk' },            // loop: the log bridge back to the west bank
  ],
  spawn: 'start', spawnYaw: Math.PI / 2,
  clear: [[28, 100, 15], [150, 57, 15], [38, 152, 9], [105, 100, 11], [80, 164, 7], [109, 150, 12], [98.5, 50.5, 5]],
  missions: [
    { id: 'herd', kind: 'herd', title: 'Woolly roundup', goal: 'Shoo the four lost Woolies into the fold', reward: 'A Sunstone!', thanks: 'All four safe in the fold. Thank you!' },
    { id: 'rings', kind: 'rings', title: 'Tower glide', goal: 'Leap from the top and glide through every ring', time: 30, reward: 'Treasure by the bridge!', thanks: 'What a glide! The treasure is yours.' },
  ],
  boxes: () => [
    // the watchtower: a ring of plank ledges winds up it; the top is the best view in the valley
    ...tower(150, 57, 7, 5, 16, 'stone', { start: 1 }),
    // drawbridge and log-bridge posts
    ...[[96.4, 97.5], [96.4, 102.5], [113.6, 97.5], [113.6, 102.5]].map(([x, z]) => block(x, z, 0.7, 0.7, -1, 4.6, 'wood')),
    ...[[99.4, 148], [99.4, 152], [118.8, 148], [118.8, 152]].map(([x, z]) => block(x, z, 0.6, 0.6, -1, 3.4, 'wood')),
    // a stone pillar standing in the brook: a glide from the standing stone
    block(98.5, 50.5, 3.8, 3.8, -4, 3.2, 'moss'),
    // the grotto: a little stone cellar behind an iron grate
    ...alcove(80, 164.4, 4.4, 4.4, 0.4, 3.4, 'n', 'stone'),
  ],
  entities: (c) => [
    // ---- the first two minutes: one of each, side by side, and someone to say it out loud
    sign(40, 95.5, 'Wood burns: breathe fire on it. Metal is tough: hold charge and ram it!'),
    crate(44, 104.5), crate(46.6, 106, [2, 5]), steel(49.4, 103.4, [5, 5]),
    ...trail(35, 101, 44, 104.5, 4),
    lantern(...c.at('meadow', 180, 9), Math.PI / 2),
    hay(60, 111), hay(62.2, 112.6, [5]), barrel(76, 91, [2, 5]),
    ...camp(72, 86, [['hopper', 2]], { r: 4 }),
    // ---- hill A, behind a wall of thorns across the path
    ...trail(64.4, 91, 61.4, 77, 4, 1, 5),
    thicket(60.5, 72.7, 9.6, 1.6, { gems: [5, 5] }),
    chest(52, 44, [5, 5, 10, 10], 0.6, { fires: 'ambush' }),
    ...camp(52, 44, [['hopper', 2]], { r: 3.4, wait: 'ambush' }),
    enemy('totem', 62, 41, 0), enemy('spiked', 49, 56, 4), enemy('spiked', 60, 57, 4, { classic: true }),
    steel(47, 49), barrel(63.5, 52),
    gem(56, 31, 10),
    // the standing stone, and the pillar out in the brook beyond it
    elder(82, 41, 'Hold jump in mid-air to glide. Steer with the stick.'),
    crate(78, 45, [5, 5]),
    ...arc(86, 4.4, 45, 97.5, 3.2, 50, 3, 2, 0.5), gem(98.5, 50.5, 25), secret('pillar', 98.5, 50.5, 2.4),
    // ---- the drawbridge: burn the rope and it drops
    rope(94.6, 104.2, 'draw', { dx: 1, dz: -0.3, len: 5 }),
    plat(105, 1.06, 100, 17.6, 3.6, { wait: 'draw', skin: 'wood' }),
    lantern(121.5, 96.2, -Math.PI / 2),
    enemy('shield', 133, 98, 4), enemy('stroller', 136.5, 104.5, 4),
    // ---- the far bank and the watchtower hill, behind an iron grate
    ...trail(149, 88, 148.4, 80, 3, 2),
    grate(148.1, 76.6, 9.6, 1.2),
    enemy('spitter', 158, 92, 0),
    elder(140.5, 61, 'Wood burns. Metal gets charged. Remember that and no door can stop you!'),
    giver('rings', 143.5, 66),
    enemy('spiked', 158.5, 63, 4), enemy('totem', 157, 48.5, 0), enemy('spiked', 141, 49, 4, { classic: true }),
    gem(145.15, 57, 5), gem(154.85, 52.15, 5), gem(154.85, 61.85, 10),
    ironchest(150.6, 56.4, [10, 10, 25], 0.5), secret('towertop', 150.6, 56.4, 3.2),
    ring('rings', 0, 147.6, 17.7, 59.6, -0.75), ring('rings', 1, 143.5, 15.4, 64, -0.75), ring('rings', 2, 137.2, 13.2, 70.8, -0.75), ring('rings', 3, 130.8, 11, 77.6, -0.75),
    ...gemRing(127, 88, 2, 6), chest(123.5, 91.5, [10, 10, 25, 25], 1.2, { wait: 'mission:rings' }),
    // Pip, the lost dragon, in the brambles round the back of the tower
    dragon('m1', 150, 46.6, 'bramble'),
    // ---- the way out, and its guards
    ...camp(161, 117, [['shield', 1], ['stroller', 2]], { r: 3.4, classic: true }), enemy('totem', 176, 121, 0),
    { t: 'exit', x: 172, z: 128 },
    // ---- south-east: a camp round an iron chest, and the rope for the log bridge (the shortcut home)
    ...trail(140, 112, 132, 138, 4, 1, 5),
    lantern(124, 143.5, 0),
    ironchest(133.5, 157, [10, 10, 25], -0.8), ...camp(133.5, 157, [['brute', 1], ['stroller', 2]], { r: 3.6 }),
    rope(120.8, 153.4, 'log', { dx: -1, dz: -0.2, len: 4.5 }),
    plat(109.1, 1.26, 150, 19.8, 3.2, { wait: 'log', skin: 'wood', shortcut: true }),
    steel(131, 143, [5, 10]), barrel(121, 157.5),
    gem(172, 172, 10), gem(170.6, 173.6, 5), gem(173.4, 173.4, 5),
    // ---- south-west: the crag, the grotto and the sheepfold
    nest(86.5, 158), enemy('stroller', 96, 142, 4), crate(97, 155.5, [5]),
    ...trail(74, 112, 88, 140, 4, 1, 2),
    grate(80, 161.7, 6, 1.0, { y: c.height(80, 161.7) }), chest(80, 165, [10, 10, 25], Math.PI, { y: c.height(80, 165) }), secret('grotto', 80, 165, 2.2, { y: c.height(80, 165) }), gem(80, 159.6, 2),
    ...trail(30, 112, 36, 138, 4),
    pen('herd', 38, 152, 5, -0.8), giver('herd', 46.5, 143.5), elder(31, 146, 'Hold the charge button to keep running. Let go to stop.'),
    wooly('herd', 56, 127), wooly('herd', 27, 129), wooly('herd', 64, 147), wooly('herd', 45, 117),
    { t: 'sunstone', id: 0, x: 43, z: 146.5, h: 1.3, wait: 'mission:herd' },
    hay(35.2, 155), hay(33, 154.2), hay(35.6, 157.4), ironchest(33.4, 156.8, [10, 25], 2.4), secret('fold', 33.4, 156.8, 2.6), gem(37.2, 154.4, 2),
    // a gang guarding the far corner
    ...camp(24, 34, [['stroller', 3]], { r: 3 }), gem(24, 34, 10), gem(22.6, 35.4, 5), gem(25.4, 35.4, 5),
    moth(70, 104), moth(52, 52), moth(140, 104), moth(150, 66), moth(128, 146), moth(44, 140), moth(96, 148, 1.6, { cozy: true }), moth(160, 120, 1.6, { cozy: true }), moth(84, 44, 1.6, { cozy: true }),
  ],
  fill: [
    { t: 'trail', n: 5, count: 3, v: 1, tip: 2 },
    { t: 'cluster', n: 3, v: 5, where: 'corner' },
    { t: 'single', n: 3, v: 10, where: 'corner', off: 12 },
    { t: 'hide', n: 3, kind: 'crate', gems: [5, 5] }, { t: 'hide', n: 2, kind: 'barrel', gems: [5, 10] }, { t: 'hide', n: 2, kind: 'steelcrate', gems: [10, 10] },
  ],
  trails: 1,
  scatter: [
    { k: 'tree', n: 55, where: 'low', solid: 0.7, spacing: 7, maxSlope: 0.22 },
    { k: 'roundtree', n: 35, where: 'low', solid: 0.7, spacing: 7, maxSlope: 0.22 },
    { k: 'tree', n: 70, where: 'any', minH: 14, s0: 1.4, s1: 2.2 },
    { k: 'rock', n: 40, where: 'any', solid: 0.9, spacing: 6 },
    { k: 'flower', n: 260, where: 'low', s0: 0.8, s1: 1.4 },
    { k: 'tuft', n: 300, where: 'any', s0: 0.8, s1: 1.5 },
  ],
};
