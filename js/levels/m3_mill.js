// Mossgate Meadows 3: Clockwork Mill.
// Premise: the great wheel still turns, but the mill has lost its four cogs. Ferries cross the wide river.
// Signature: ride the millwheel. Its paddles carry Cinder up and over to the loft.
import { gem, trail, arc, crate, barrel, hay, steel, chest, ironchest, thicket, planks, rope, plat, giver, part, secret, dragon, enemy, camp, nest, moth, lantern, elder, spring, block, alcove } from './helpers.js';

const THEME = {
  grass: 0x86c75a, grass2: 0xa6da6e, rock: 0xb09a88, sand: 0xe8d9a4, sandBelow: -0.2,
  sky: [0x5e9bff, 0xffe6bd], fog: 0xffe9c9, fogNear: 80, fogFar: 215,
  water: 0x4ab0e8, hemiSky: 0xfff0d8, hemiGround: 0x8a7a5a, sun: 0xffd9a0,
  palette: { leaf: 0x4e9a3a, leaf2: 0x6fb44a, trunk: 0x7a5a3a },
};
const riverX = 108;
const ISLES = [[108, 100, 7.5], [108, 52, 7]];
// the wheel: four paddles going round an axle that points north-south, beside the mill
const WX = 168, WY = 6.6, WZ = 88, WR = 5.4;

export default {
  id: 'm3_mill', name: 'Clockwork Mill', world: 'mossgate', seed: 37, bar: true,
  premise: 'The great wheel turns, but the mill has lost its four cogs.',
  signature: { key: 'millwheel', text: 'Step onto a paddle of the millwheel and ride it up to the loft.' },
  landmark: { name: 'the millwheel', x: WX, y: WY + WR, z: WZ },
  size: 200, theme: THEME, music: 'mill',
  low: { h: 0.5, amp: 0.3, scale: 0.05 },
  liquid: { kind: 'water', y: -0.4 },
  rim: 10, rimH: 20,
  shape(x, z, h) {
    for (const [ix, iz, ir] of ISLES) if (Math.hypot(x - ix, z - iz) < ir) return h;      // the two islands stand clear of the water
    const d = Math.abs(x - riverX - Math.sin(z * 0.04) * 3);
    const t = 1 - Math.min(1, Math.max(0, (d - 15) / 2.5));
    return h + (-3.2 - h) * (t * t * (3 - 2 * t));
  },
  nodes: {
    start: { x: 28, z: 100, r: 10, h: 0.5 },
    bankW: { x: 68, z: 100, r: 12, h: 0.5 },
    isleM: { x: 108, z: 100, r: 5, h: 0.7, edge: 1.4, noFill: true },
    bankE: { x: 148, z: 100, r: 12, h: 0.5 },
    millBase: { x: 178, z: 100, r: 9, h: 0.5, noFill: true },
    loft: { x: 178, z: 68, r: 6.5, h: 12, noFill: true },
    millTop: { x: 166, z: 40, r: 8, h: 17 },
    exitPad: { x: 146, z: 40, r: 8, h: 0.8, noFill: true },
    orchard: { x: 64, z: 46, r: 12, h: 2.5 },
    cellar: { x: 60, z: 152, r: 8, h: 0.5, noFill: true },
    isleN: { x: 108, z: 52, r: 4.5, h: 0.7, edge: 1.4, noFill: true },
  },
  links: [
    { a: 'start', b: 'bankW', type: 'ramp', w: 7 },
    { a: 'bankW', b: 'isleM', type: 'ferry', w: 4.2, period: 10 },
    { a: 'isleM', b: 'bankE', type: 'ferry', w: 4.2, period: 12 },
    { a: 'bankE', b: 'millBase', type: 'ramp', w: 6 },
    { a: 'millBase', b: 'loft', type: 'walk', ride: true },                 // the wheel
    { a: 'loft', b: 'millTop', type: 'gap', spring: { x: 177, z: 63, power: 22 } },
    { a: 'millTop', b: 'exitPad', type: 'gap', oneWay: true },              // loop: the high road down to the exit
    { a: 'bankW', b: 'orchard', type: 'ramp', w: 6 },
    { a: 'orchard', b: 'isleN', type: 'ferry', w: 4.2, period: 9 },         // loop: the north crossing
    { a: 'isleN', b: 'exitPad', type: 'ferry', w: 4.2, period: 9 },
    { a: 'bankE', b: 'exitPad', type: 'ramp', w: 6 },
    { a: 'bankW', b: 'cellar', type: 'ramp', w: 5 },
  ],
  spawn: 'start', spawnYaw: Math.PI / 2,
  clear: [[28, 100, 14], [WX, WZ, 9], [178, 100, 10], [60, 158, 8], [178, 68, 7]],
  missions: [
    { id: 'cogs', kind: 'collect', title: 'The four cogs', goal: 'Find the four brass cogs scattered round the mill', reward: 'A Sunstone!', thanks: 'Listen to her run! Thank you.' },
    { id: 'toy', kind: 'collect', title: "Cog's ball", goal: 'Find the toy ball for the little dragon hiding in the mill', reward: 'Cog comes out to play!', thanks: 'He has not let go of it since.' },
  ],
  boxes: () => [
    // the wheel's frame (the axle itself is only scenery: a solid one would knock riders off)
    block(WX, WZ - 3.4, 0.8, 0.8, -1, WY + 0.6, 'wood'), block(WX, WZ + 3.4, 0.8, 0.8, -1, WY + 0.6, 'wood'),
    // paddles: four planks on a circle in the x-y plane, a quarter turn apart
    ...[0, 0.25, 0.5, 0.75].map((ph) => ({ min: [WX - 1.7, WY - 0.25, WZ - 2.6], max: [WX + 1.7, WY + 0.25, WZ + 2.6], skin: 'wood', move: { circle: WR, plane: 'xy', period: 16, phase: ph } })),
    // the loft: a plank gallery from the top of the wheel across to the loft hill
    block(174, 83, 6, 14, 11.2, 12, 'wood'),
    // cellar: a stone room with a plank door
    ...alcove(60, 158.4, 6, 5, 0.3, 4.8, 'n', 'stone'),
  ],
  entities: (c) => [
    lantern(...c.at('bankW', 180, 8), Math.PI / 2),
    crate(40, 104), barrel(42.4, 105.6, [2, 5]), steel(44.8, 103.2),
    ...trail(36, 99, 44, 104, 3),
    // ---- west bank: thorns and barrels, the ferry pier
    ...camp(74, 108, [['spiked', 2], ['hopper', 1]], { r: 3.6 }),
    hay(62, 92), barrel(76, 92.5, [5, 5]), crate(58, 106, [2, 5]),
    giver('cogs', 73, 96),
    // ---- the orchard: a cog in the thorns, a camp round a steel crate
    ...trail(68, 84, 66, 68, 4, 1, 2),
    ...camp(60, 44, [['shield', 2], ['stroller', 1]], { r: 3.6 }), steel(60, 44, [10, 10]),
    thicket(70, 38, 5.4, 5.4, { h: 2.4, gems: [5, 5] }), part('cogs', 70, 38),
    elder(57, 53, 'A raft will not wait. Step on as it touches the bank, and step off the same way.'),
    hay(72, 51), crate(54, 40, [5, 5]),
    // north island: a cog, and gems in the air between the rafts
    part('cogs', 108, 52), gem(108, 49.6, 10),
    // ---- middle island and the east bank
    gem(108, 102.5, 5), steel(108, 97.8, [5, 5]),
    lantern(...c.at('bankE', 0, 8), 0),
    ...camp(142, 106, [['stroller', 2], ['totem', 1]], { r: 4 }),
    barrel(152, 92), crate(155, 108, [2, 5]), hay(140, 92, [5]),
    // ---- the mill: its wheel, the loft, and a dragon who has lost his ball
    { t: 'wheel', x: WX, y: WY, z: WZ, r: WR + 0.3, w: 5.6, period: 16 },
    giver('toy', 172, 104),
    enemy('spitter', 186, 104, 0), enemy('brute', 180, 108, 4),
    ...arc(WX, 1, WZ, WX, WY + WR, WZ, 3, 2, 0),
    gem(174, 84, 5), gem(174, 79, 5),
    elder(180.5, 70.5, 'The wheel never stops. Wait for a paddle at the bottom, step on, and ride it to the top.'),
    part('cogs', 176, 66.4), ironchest(181.5, 65.5, [10, 10, 25], -1), secret('loft', 181.5, 65.5, 2.4),
    ...arc(177, 12, 63, 169, 17, 46, 3, 5, 1.2),
    chest(164, 38, [10, 25, 25], 0.4), enemy('totem', 170, 35, 0, { classic: true }),
    ...arc(160, 17, 40, 150, 1, 40, 3, 2, 0.5),
    dragon('m3', 174.5, 95, 'free', { wait: 'mission:toy' }),
    { t: 'sunstone', id: 0, x: 76.5, z: 98.5, h: 1.3, wait: 'mission:cogs' },
    // ---- the exit bank
    ...camp(140, 46, [['hopper', 2]], { r: 3.4 }), steel(152, 36),
    { t: 'exit', x: 146, z: 40 },
    // ---- the cellar: a plank door, the last cog, and behind the barrels something a little dragon dropped
    ...trail(64, 114, 61, 134, 4, 1, 2),
    planks(60, 155.3, 7.4, 1.0, { skin: 'door', h: 3.6, y: c.height(60, 155.3) }),
    part('cogs', 58.4, 159.6, 'gear', { y: c.height(58.4, 159.6) }),
    { ...barrel(62.2, 157.4, [5, 10]), y: c.height(62.2, 157.4) },
    { ...elder(61.6, 160.2, 'Wooden door, wooden barrels: fire. Steel crate, iron cage: charge. That is the whole secret!'), y: c.height(61.6, 160.2) },
    nest(52, 146), enemy('stroller', 68, 146, 4), enemy('stroller', 66, 160, 4, { classic: true }),
    // the toy ball, in a thorn patch on the river bank south of the pier
    thicket(84, 128, 4.4, 4.4, { h: 2.2 }), part('toy', 84, 128, 'toy'), secret('ball', 84, 128, 3),
    // a raft for the way home: burn its mooring rope on the east bank (shortcut)
    rope(131.5, 132, 'raft', { dx: -1, dz: 0, len: 4 }),
    plat(108, 0.25, 132, 4.4, 4.4, { wait: 'raft', skin: 'wood', shortcut: true, move: { amp: [17.5, 0, 0], period: 14, phase: 0.25 } }),
    ironchest(160, 152, [10, 10, 25], 0), ...camp(160, 152, [['shield', 2], ['spiked', 1]], { r: 3.6 }),
    ...trail(150, 114, 157, 140, 4, 1, 5),
    ...camp(24, 30, [['stroller', 2], ['hopper', 1]], { r: 3 }), gem(24, 30, 10), gem(22.6, 31.4, 5), gem(25.4, 31.4, 5), gem(176, 174, 10), gem(26, 172, 10),
    moth(70, 104), moth(64, 50), moth(148, 104), moth(176, 96), moth(146, 44), moth(60, 148), moth(108, 100, 1.6, { cozy: true }), moth(160, 146, 1.6, { cozy: true }), moth(40, 100, 1.6, { cozy: true }),
  ],
  decor: () => [{ k: 'millhouse', x: 181, y: 0.5, z: 112, s: 1, ry: 0, v: 0.5 }, { k: 'millhouse_anim', x: 181, y: 0.5, z: 112, s: 1, ry: 0, v: 0.5 }],
  fill: [
    { t: 'trail', n: 5, count: 3, v: 1, tip: 2 },
    { t: 'cluster', n: 3, v: 5, where: 'corner' },
    { t: 'single', n: 2, v: 10, where: 'corner', off: 12 },
    { t: 'hide', n: 3, kind: 'crate', gems: [5, 5] }, { t: 'hide', n: 2, kind: 'barrel', gems: [5, 10] }, { t: 'stash', n: 1, kind: 'ironchest', gems: [10, 25] },
  ],
  trails: 1,
  scatter: [
    { k: 'tree', n: 40, where: 'low', solid: 0.7, spacing: 8, maxSlope: 0.22 },
    { k: 'roundtree', n: 40, where: 'low', solid: 0.7, spacing: 8, maxSlope: 0.22 },
    { k: 'tree', n: 70, where: 'any', minH: 14, s0: 1.4, s1: 2.2 },
    { k: 'rock', n: 30, where: 'any', solid: 0.9, spacing: 7 },
    { k: 'flower', n: 220, where: 'low' }, { k: 'tuft', n: 300, where: 'any', s0: 0.8, s1: 1.5 }, { k: 'lamppost', n: 8, where: 'low', spacing: 18 },
  ],
};
