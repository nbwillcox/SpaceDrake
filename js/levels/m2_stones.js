// Mossgate Meadows 2: Standing Stones.
// Premise: the four beacons are dark and the hilltop sanctum is shut. Wake them, and mind the Pilferling.
// Signature: light every beacon; glowing rune trails run from each to the sanctum gate, which opens when the last is lit.
import { gem, trail, arc, crate, barrel, hay, steel, chest, ironchest, thicket, irondoor, brazier, lever, gate, giver, secret, dragon, enemy, camp, nest, moth, lantern, elder, vent, block, alcove } from './helpers.js';

const THEME = {
  grass: 0x4fb78a, grass2: 0x72cfa4, rock: 0x8f8cae, sand: 0xd7cfae, sandBelow: -0.3,
  sky: [0x5a74ff, 0xd8c8ff], fog: 0xcfc4ff, fogNear: 55, fogFar: 175,
  water: 0x5aa7ff, hemiSky: 0xe8e0ff, hemiGround: 0x6a7a8a,
  palette: { leaf: 0x2a9a76, leaf2: 0x3cb88f, trunk: 0x6f5a48, crystal: 0xa7e8ff, crystal2: 0xd0a8ff, stone: 0xb7b4cc, stone2: 0xd0cde2 },
};

export default {
  id: 'm2_stones', name: 'Standing Stones', world: 'mossgate', seed: 23, bar: true,
  premise: 'The four beacons are dark, and the sanctum on the hill is shut.',
  signature: { key: 'beacons', text: 'Light all four beacons: rune trails lead from each to the sanctum gate.' },
  landmark: { name: 'the Needle', x: 112, y: 21, z: 52 },
  size: 200, theme: THEME, music: 'mist',
  low: { h: 0.3, amp: 0.5, scale: 0.05 },
  rim: 10, rimH: 20,
  nodes: {
    start: { x: 28, z: 100, r: 10, h: 0.3 },
    circle: { x: 78, z: 100, r: 15, h: 2 },
    ridgeN: { x: 78, z: 48, r: 10, h: 6 },
    ridgeS: { x: 78, z: 152, r: 10, h: 6 },
    tableE: { x: 130, z: 100, r: 12, h: 8.5 },
    sanctum: { x: 160, z: 148, r: 10, h: 11.5, noFill: true },   // higher than everything near it: the gate is the only way in
    spire: { x: 112, z: 52, r: 5, h: 15, noFill: true },
    hollow: { x: 152, z: 46, r: 11, h: 0.3 },
    vault: { x: 34, z: 36, r: 7, h: 0.3, noFill: true },
  },
  links: [
    { a: 'start', b: 'circle', type: 'ramp', w: 7 },
    { a: 'circle', b: 'ridgeN', type: 'ramp', w: 5 },
    { a: 'circle', b: 'ridgeS', type: 'ramp', w: 5 },
    { a: 'circle', b: 'tableE', type: 'ramp', w: 6 },
    { a: 'ridgeN', b: 'tableE', type: 'ramp', w: 5 },     // loop: circle - north ridge - table
    { a: 'tableE', b: 'sanctum', type: 'ramp', w: 5 },
    { a: 'tableE', b: 'hollow', type: 'ramp', w: 5 },
    { a: 'ridgeN', b: 'spire', type: 'gap', vent: { x: 86, z: 50, h: 13 } },
    { a: 'spire', b: 'hollow', type: 'gap', oneWay: true, noBot: true },   // loop: the long glide down from the Needle
    { a: 'start', b: 'vault', type: 'ramp', w: 4 },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2,
  clear: [[28, 100, 14], [112, 52, 7], [34, 31, 8], [160, 148, 11], [130, 84, 5], [168, 44.6, 6]],
  missions: [
    { id: 'beacons', kind: 'beacons', title: 'Wake the beacons', goal: 'Breathe fire on all four beacons', reward: 'The sanctum is open!', thanks: 'The stones are singing again.' },
    { id: 'thief', kind: 'chase', title: 'Stop, thief!', goal: 'Catch the Pilferling that took the Sunstone', reward: 'A Sunstone!', thanks: 'You got it back!' },
  ],
  boxes: () => [
    // the Needle: a stone finger on the spire, with the cage at its foot
    block(112, 49.6, 1.6, 1.6, 14, 21, 'stone'),
    // the vault: a stone cellar behind a bolted door
    ...alcove(34, 30.6, 5.6, 5, 0.2, 4.8, 's', 'stone'),
    // a ledge tucked under the north lip of the table
    block(130, 84.6, 5, 4, 3, 5, 'moss'),
    // a thorn-choked nook at the edge of the hollow
    ...alcove(168.4, 44.6, 3.4, 3.6, 0.1, 3, 'w', 'moss'),
  ],
  entities: (c) => [
    lantern(...c.at('circle', 180, 9), Math.PI / 2),
    crate(40, 104), barrel(42.6, 105.4), steel(45, 103),
    ...trail(36, 99, 44, 104, 3),
    // ---- the stone circle: first beacon, and the Elder who explains it
    brazier(78, 100, 'a', { m: 'beacons' }),
    giver('beacons', 70, 92),
    elder(86, 108, 'Four beacons, one gate. Follow the glowing trail from each beacon to see what it opens.'),
    ...camp(84, 92, [['hopper', 3]], { r: 3.6, classic: true }),
    hay(68, 108), hay(70.4, 109.6, [5]),
    // ---- north ridge: second beacon, the updraft to the Needle
    ...trail(78, 80, 78, 68, 3, 1, 2),
    brazier(...c.at('ridgeN', 250, 6), 'a', { m: 'beacons' }),
    enemy('spitter', 72, 42, 0), enemy('stroller', 82, 54, 4), enemy('stroller', 74, 53, 4, { classic: true }),
    steel(84.5, 41.5, [5, 10]),
    ...arc(88, 8, 50, 108, 15.5, 52, 3, 5, 3),
    // Nimbus, caged at the top of the spire; from here, a long glide down to the hollow
    dragon('m2', 112, 53.6, 'cage'), gem(109.2, 51, 25),
    ...arc(116, 15, 52, 142, 2, 47, 4, 2, 1.5),
    // ---- south ridge: third beacon behind a thorn wall
    ...trail(78, 120, 78, 132, 3, 1, 2),
    thicket(78, 130.6, 8.6, 1.6, { gems: [5] }),
    brazier(...c.at('ridgeS', 110, 6), 'a', { m: 'beacons' }),
    enemy('spiked', 74, 150, 4), enemy('spiked', 83, 156, 4, { classic: true }), enemy('totem', 72, 158, 0),
    barrel(84, 146.5, [5, 5]), crate(71, 146),
    // ---- the table: fourth beacon, held by a camp
    lantern(...c.at('tableE', 200, 8), 0),
    brazier(132, 102, 'a', { m: 'beacons' }),
    ...camp(132, 102, [['brute', 1], ['shield', 2]], { r: 4.2 }),
    steel(124, 92, [5, 5]), crate(137.5, 108),
    // a ledge under the lip of the table: look over the north edge
    gem(130, 88.4, 5), ironchest(130, 84.6, [10, 10, 25], Math.PI), secret('ledge', 130, 84.6, 2.6),
    // ---- the sanctum, behind the gate the beacons open
    gate(145.4, 124.6, 8.6, 0.6, 'a'),
    elder(163, 152, 'You woke the stones. Every beacon had its own trail: that is how to read a puzzle.'),
    chest(157, 150, [25, 25, 25], 0.8, { wait: 'mission:beacons', fires: 'ambush' }),
    ...camp(160, 148, [['stroller', 3]], { r: 5, wait: 'ambush' }),
    enemy('totem', 166, 143, 0),
    ironchest(154.5, 143, [10, 10], 2.2), steel(156, 153.4, [10, 5]),
    // ---- the hollow: the way out, a thief, and a lever that wakes an old updraft (the shortcut back up)
    lantern(...c.at('hollow', 200, 7), 0),
    giver('thief', 143, 52),
    { t: 'thief', x: 152, z: 50, patrol: 16, sunstone: 0, m: 'thief' },
    enemy('stroller', 158, 40, 4), enemy('stroller', 151, 36, 4), nest(160, 52),
    lever(156.5, 38, 'windgate'),
    vent(141.5, 60, 13, { wait: 'windgate', shortcut: true }),
    thicket(165.5, 44.6, 1.6, 5, { h: 2.6, y: c.height(165.5, 44.6) }), steel(168.4, 44.6, [10, 10], { y: c.height(168.4, 44.6) }), secret('nook', 168.4, 44.6, 2.2, { y: c.height(168.4, 44.6) }), gem(163.4, 44.6, 2),
    { t: 'exit', x: c.at('hollow', 60, 6)[0], z: c.at('hollow', 60, 6)[1] },
    // ---- the vault: bolted door, an Elder and a hoard
    ...trail(30, 86, 33, 50, 4, 1, 2),
    irondoor(34, 33.6, 7, 1.0, { y: c.height(34, 34) }),
    { ...elder(35.6, 30, 'Metal door? Charge it. Wooden door? Burn it. You are learning fast!'), y: c.height(35.6, 30) },
    chest(32, 29.6, [10, 10, 25], 0, { y: c.height(32, 29.6) }), secret('vault', 34, 30.6, 2.6, { y: c.height(34, 30.6) }),
    enemy('stroller', 42, 44, 4), enemy('stroller', 27, 46, 4),
    // far corners
    ...camp(170, 176, [['hopper', 2], ['spiked', 1]], { r: 3 }), gem(170, 176, 10), gem(168.6, 177.4, 5), gem(171.4, 177.4, 5),
    gem(26, 172, 10), gem(176, 24, 10),
    moth(80, 104), moth(78, 52), moth(128, 104), moth(150, 50), moth(160, 146), moth(40, 60), moth(78, 148, 1.6, { cozy: true }), moth(118, 96, 1.6, { cozy: true }), moth(36, 100, 1.6, { cozy: true }),
  ],
  decor: (c) => {
    const o = [], n = c.node('circle');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + Math.PI / 12; o.push({ k: 'pillar', x: n.x + Math.cos(a) * 13, z: n.z + Math.sin(a) * 13, s: 1.1, ry: a, solid: 1.0, solidH: 3 }); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52, t = c.node('tableE'); o.push({ k: 'pillar', x: t.x + Math.cos(a) * 10, z: t.z + Math.sin(a) * 10, s: 1.3, ry: a, solid: 1.1, solidH: 3 }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, t = c.node('sanctum'); o.push({ k: 'pillar', x: t.x + Math.cos(a) * 8.6, z: t.z + Math.sin(a) * 8.6, s: 1.4, ry: a, solid: 1.1, solidH: 3.4 }); }
    return o;
  },
  fill: [
    { t: 'trail', n: 5, count: 3, v: 1, tip: 2 },
    { t: 'cluster', n: 3, v: 5, where: 'corner' },
    { t: 'single', n: 2, v: 10, where: 'corner', off: 12 },
    { t: 'hide', n: 3, kind: 'crate', gems: [5, 5] }, { t: 'hide', n: 2, kind: 'barrel', gems: [5, 10] }, { t: 'stash', n: 1, kind: 'ironchest', gems: [10, 25] },
  ],
  trails: 1,
  scatter: [
    { k: 'tree', n: 40, where: 'low', solid: 0.7, spacing: 8, maxSlope: 0.22 },
    { k: 'crystal', n: 45, where: 'any', spacing: 10, maxSlope: 0.3, s0: 0.9, s1: 1.8 },
    { k: 'mushroom', n: 50, where: 'low', s0: 0.8, s1: 1.4 },
    { k: 'rock', n: 35, where: 'any', solid: 0.9, spacing: 7 },
    { k: 'tuft', n: 280, where: 'any', s0: 0.8, s1: 1.5 }, { k: 'flower', n: 120, where: 'low' },
    { k: 'tree', n: 60, where: 'any', minH: 14, s0: 1.4, s1: 2.2 },
  ],
};
