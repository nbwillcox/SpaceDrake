// Mossgate Meadows 4: Old Quarry.
// Premise: the quarry gang has moved in, their alarm bells hang on every terrace, and the old crane still holds
// its anvil over the sealed mine shaft.
// Signature: burn the crane's rope and the anvil drops through the stone lid of the shaft.
import { gem, trail, arc, crate, barrel, hay, steel, chest, ironchest, grate, rubble, hatch, rope, weight, lever, bell, keg, fuse, plat, giver, secret, dragon, enemy, camp, nest, moth, lantern, elder, vent, block, alcove } from './helpers.js';

const THEME = {
  grass: 0x78b95a, grass2: 0x93cc6c, rock: 0xb8a59a, sand: 0xe3cf9c, sandBelow: -0.2,
  sky: [0x5f93ff, 0xf3d9c0], fog: 0xf0d8c4, fogNear: 70, fogFar: 200,
  water: 0x4aa8d8, hemiSky: 0xffe8d8, hemiGround: 0x8a6a5a, sun: 0xffc890,
  palette: { leaf: 0x4a9a3a, leaf2: 0x66b24a, trunk: 0x7a5a3a, rock: 0xb8a59a, rock2: 0xd0bdb0, crystal: 0xffa8c8, crystal2: 0xffd0a8 },
};
const PIT = [66, 151];

export default {
  id: 'm4_quarry', name: 'Old Quarry', world: 'mossgate', seed: 41, bar: true,
  premise: 'The quarry gang rings its alarm bells from every terrace, and the old crane hangs over the sealed shaft.',
  signature: { key: 'weight', text: "Burn the crane's rope: the anvil drops through the stone lid of the mine shaft." },
  landmark: { name: 'the quarry crane', x: 62, y: 11.5, z: 151 },
  size: 200, theme: THEME, music: 'quarry',
  low: { h: 0.5, amp: 0.4, scale: 0.05 },
  rim: 10, rimH: 20,
  // the mine shaft: a straight-sided hole under the crane
  shape(x, z, h) { const d = Math.hypot(x - PIT[0], z - PIT[1]), t = 1 - Math.min(1, Math.max(0, (d - 3) / 1)); return h + (-6.5 - h) * (t * t * (3 - 2 * t)); },
  nodes: {
    start: { x: 28, z: 100, r: 10, h: 0.5 },
    yard: { x: 66, z: 100, r: 13, h: 2.5 },
    t1: { x: 100, z: 70, r: 10, h: 6.5 },
    t2: { x: 134, z: 48, r: 10, h: 11 },
    t3: { x: 168, z: 70, r: 9, h: 15 },
    pitFloor: { x: 108, z: 132, r: 14, h: -1.8 },
    mineMouth: { x: 66, z: 150, r: 8, h: 0.5, bump: 0, noFill: true },
    ledge: { x: 150, z: 112, r: 8, h: 7.5 },
    crown: { x: 168, z: 132, r: 9, h: 12 },
    vaultE: { x: 175, z: 164, r: 11, h: 4.5, bump: 0, noFill: true },
  },
  links: [
    { a: 'start', b: 'yard', type: 'steps', w: 7 },
    { a: 'yard', b: 't1', type: 'ramp', w: 5 },
    { a: 't1', b: 't2', type: 'ramp', w: 5 },
    { a: 't2', b: 't3', type: 'ramp', w: 5 },
    { a: 't3', b: 'ledge', type: 'gap', oneWay: true, noBot: true },   // loop: the long glide from the top terrace
    { a: 'yard', b: 'pitFloor', type: 'ramp', w: 7 },
    { a: 'yard', b: 'mineMouth', type: 'ramp', w: 5 },
    { a: 'mineMouth', b: 'pitFloor', type: 'ramp', w: 5 },            // loop: yard - pit - mine mouth
    { a: 'pitFloor', b: 'ledge', type: 'ramp', w: 5 },
    { a: 'ledge', b: 'crown', type: 'gap', vent: { x: 154, z: 118, h: 11 } },
    { a: 'crown', b: 'vaultE', type: 'ramp', w: 4 },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2,
  clear: [[28, 100, 14], [64, 151, 12], [150, 101.6, 5], [175, 164, 13], [168, 57, 5]],
  missions: [
    { id: 'bells', kind: 'bells', title: 'Silence the bells', goal: 'Ram the three alarm bells on the terraces', reward: 'A Sunstone!', thanks: 'Peace and quiet at last.' },
    { id: 'camp', kind: 'camp', title: 'Clear the camp', goal: 'Send the quarry gang packing from the pit', reward: 'Their treasure is yours!', thanks: 'The pit is ours again!' },
  ],
  boxes: () => [
    // a ledge behind the top terrace, out of sight from the path
    block(168, 56.6, 5, 4, 9, 11, 'sand'),
    // the vault: a stone strongroom walled up with rubble, and beside it the gang's little powder store
    ...alcove(177, 168, 5.4, 4.4, 4.4, 4.8, 'n', 'stone'),
    ...alcove(169.6, 163.6, 2.6, 2.8, 4.4, 3, 'e', 'stone'),
  ],
  entities: (c) => [
    lantern(...c.at('yard', 180, 8), Math.PI / 2),
    crate(40, 104), steel(42.6, 105.4), barrel(45, 103, [2, 5]),
    ...trail(36, 99, 44, 104, 3),
    // ---- the yard
    ...camp(70, 92, [['hopper', 3]], { r: 3.6, classic: true }),
    giver('camp', 75, 110), giver('bells', 73, 91),
    hay(60, 108), barrel(58, 94), steel(72, 106, [5, 5]),
    // ---- terraces: an alarm bell on each, and its keepers
    ...trail(80, 88, 90, 79, 3, 1, 2),
    lantern(...c.at('t1', 90, 6), 0),
    bell(...c.at('t1', 215, 5.5), { m: 'bells' }), ...camp(98, 66, [['shield', 2]], { r: 3 }), crate(106, 72, [5, 5]),
    bell(...c.at('t2', 250, 5.5), { m: 'bells' }), enemy('spiked', 130, 50, 4), enemy('spiked', 138, 44, 4, { classic: true }), enemy('totem', 140, 52, 0),
    elder(128, 43, 'Shields and shells are metal: charge them. Thorns and bark are wood: burn them!'),
    barrel(136, 54, [5, 5]),
    bell(...c.at('t3', 300, 5), { m: 'bells' }), enemy('spitter', 172, 74, 0), enemy('totem', 164, 76, 0, { classic: true }),
    chest(170, 66, [5, 5, 10, 10], 0.5),
    // behind the top terrace: drop over the north edge
    gem(168, 60.6, 5), ironchest(168, 56.6, [10, 10, 25], Math.PI), secret('overlook', 168, 56.6, 2.6),
    ...arc(166, 15, 78, 154, 7.5, 106, 4, 2, 1),
    { t: 'sunstone', id: 0, x: 79, z: 93, h: 1.3, wait: 'mission:bells' },
    // ---- the pit: the gang's camp
    ...camp(108, 132, [['brute', 2], ['stroller', 3]], { r: 4.6, m: 'camp' }), enemy('shield', 100, 140, 4, { m: 'camp' }),
    ironchest(108, 132, [10, 10, 25], 0.3), hay(116, 124), barrel(98, 126, [5, 10]), steel(118, 138),
    chest(112, 122, [25, 25, 25, 10, 10], 0.9, { wait: 'mission:camp' }),
    // ---- the mine shaft: crane, rope, anvil, stone lid; Rubble is caged at the bottom
    rope(58.6, 147.2, 'drop', { dx: 0.8, dz: 0.6, len: 5 }),
    weight(64.2, PIT[1], 'drop', 'lid', { h: 6, scale: 1.6 }),
    hatch(PIT[0], 0.62, PIT[1], 8.4, 8.4, { by: 'blast', id: 'lid' }),
    dragon('m4', PIT[0] - 0.9, PIT[1] + 0.8, 'cage', { y: c.height(PIT[0] - 0.9, PIT[1] + 0.8) }),
    vent(PIT[0] + 1.3, PIT[1] - 1.3, 9.6, { r: 1.7, y: c.height(PIT[0] + 1.3, PIT[1] - 1.3) }),
    gem(PIT[0] + 0.6, PIT[1] + 1.8, 25, c.height(PIT[0] + 0.6, PIT[1] + 1.8) + 0.65), secret('shaft', PIT[0], PIT[1], 2.8, { y: c.height(PIT[0], PIT[1]), clue: false }),
    nest(74, 158), enemy('stroller', 54, 160, 4), crate(72.5, 144.6, [5]),
    elder(59.4, 155.6, 'That rope is all that holds the anvil up. Rope is wood. You know what to do with wood!'),
    // ---- the ledge: a lever that starts the old hoist (the shortcut), and the updraft to the crown
    lantern(...c.at('ledge', 270, 5), 0),
    ...camp(147, 114, [['stroller', 2]], { r: 3 }),
    lever(146, 106.5, 'lift'),
    plat(150, 4.0, 101.6, 4.2, 4.2, { wait: 'lift', skin: 'metal', shortcut: true, move: { amp: [0, 3.5, 0], period: 9, hold: 0.5 } }),
    steel(155, 108, [5, 10]),
    // ---- the crown: the way out, and the road down to the vault
    lantern(...c.at('crown', 0, 5.5), 0),
    enemy('shield', 163, 128, 4), enemy('stroller', 164, 137, 4),
    { t: 'exit', x: c.at('crown', 270, 5)[0], z: c.at('crown', 270, 5)[1] },
    // a keg in a barred powder store, a fuse running in under the bars, and next to it the vault's wall of rubble
    fuse([[175, 157], [172.6, 163.6], [169.9, 163.6]], 'vk'),
    grate(171.4, 163.6, 1.0, 3.6, { deco: true }),      // guards the keg from a direct flame: the fuse is the way in (or ram the grate)
    keg(169.6, 163.6, 'vk', { y: 4.5 }),
    rubble(177, 165.3, 6.8, 1.4, { h: 4.6, y: 4.5 }),
    { ...elder(178.4, 168.6, 'A fuse carries your fire where you cannot go. Light the near end and stand back!'), y: 4.5 },
    chest(175.6, 169, [10, 25, 25], Math.PI, { y: 4.5 }), secret('vault', 177, 168, 2.6, { y: 4.5 }),
    // far corners
    ...camp(24, 30, [['stroller', 2], ['spiked', 1]], { r: 3 }), gem(24, 30, 10), gem(22.6, 31.4, 5), gem(25.4, 31.4, 5),
    gem(26, 172, 10), gem(176, 24, 10),
    moth(66, 104), moth(100, 74), moth(134, 52), moth(108, 128), moth(150, 116), moth(168, 136), moth(66, 144, 1.6, { cozy: true }), moth(168, 74, 1.6, { cozy: true }), moth(38, 100, 1.6, { cozy: true }),
  ],
  decor: () => [{ k: 'mineentrance', x: 66, y: 0.5, z: 132, s: 1, ry: 0, v: 0.5 }, { k: 'mineentrance_anim', x: 66, y: 0.5, z: 132, s: 1, ry: 0, v: 0.5 }],
  fill: [
    { t: 'trail', n: 5, count: 3, v: 1, tip: 2 },
    { t: 'cluster', n: 3, v: 5, where: 'corner' },
    { t: 'single', n: 2, v: 10, where: 'corner', off: 12 },
    { t: 'hide', n: 3, kind: 'crate', gems: [5, 5] }, { t: 'hide', n: 2, kind: 'barrel', gems: [5, 10] }, { t: 'stash', n: 1, kind: 'ironchest', gems: [10, 25] },
  ],
  trails: 1,
  scatter: [
    { k: 'tree', n: 30, where: 'low', solid: 0.7, spacing: 9, maxSlope: 0.22 },
    { k: 'rock', n: 70, where: 'any', solid: 0.9, spacing: 5, s0: 0.9, s1: 1.8 },
    { k: 'crystal', n: 25, where: 'any', spacing: 12, maxSlope: 0.3 },
    { k: 'tuft', n: 220, where: 'any', s0: 0.8, s1: 1.4 }, { k: 'lamppost', n: 6, where: 'any', spacing: 20 },
    { k: 'tree', n: 60, where: 'any', minH: 14, s0: 1.4, s1: 2.2 },
  ],
};
