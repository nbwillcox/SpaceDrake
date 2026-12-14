// Mossgate Meadows hub: Windmill Green. A calm meadow ringed by portals, with the nest where lost dragons come home.
import { gem, trail, crate, barrel, steel, hay, ironchest, sign, secret, moth, elder, lantern } from './helpers.js';

const THEME = {
  grass: 0x5fcf72, grass2: 0x86e096, rock: 0x9aa2b5, sand: 0xe6d79b, sandBelow: -0.3,
  sky: [0x3b8fff, 0xc9f0ff], fog: 0xcdf0ff, fogNear: 80, fogFar: 210,
  water: 0x3fb8ff, palette: { leaf: 0x2fae5a, leaf2: 0x46c870, trunk: 0x8a5a33 },
};

const toward = (x, z) => Math.atan2(100 - x, 100 - z);

export default {
  id: 'm_hub', name: 'Windmill Green', world: 'mossgate', kind: 'hub', seed: 21,
  size: 200, theme: THEME, music: 'hub',
  low: { h: 0.4, amp: 0.35, scale: 0.05 },
  liquid: { kind: 'water', y: -0.5 },
  rim: 10, rimH: 20,
  shape(x, z, h) {
    const d = Math.hypot(x - 38, z - 40);
    const t = 1 - Math.min(1, Math.max(0, (d - 9) / 4));
    return h + (-3 - h) * (t * t * (3 - 2 * t));
  },
  nodes: {
    plaza: { x: 100, z: 100, r: 20, h: 0.4 },
    padBrook: { x: 46, z: 100, r: 8, h: 0.5, keepClear: 1, noFill: true },
    padStones: { x: 66, z: 50, r: 8, h: 0.5, keepClear: 1, noFill: true },
    padMill: { x: 134, z: 50, r: 8, h: 0.5, keepClear: 1, noFill: true },
    padQuarry: { x: 154, z: 100, r: 8, h: 0.5, keepClear: 1, noFill: true },
    padFlight: { x: 134, z: 150, r: 8, h: 0.5, keepClear: 1, noFill: true },
    padBoss: { x: 66, z: 150, r: 8, h: 0.5, keepClear: 1, noFill: true },
    padNext: { x: 100, z: 176, r: 8, h: 0.5, keepClear: 1, noFill: true },
    windHill: { x: 100, z: 38, r: 12, h: 6.5 },
    nest: { x: 170, z: 150, r: 11, h: 1.0, keepClear: 1, bump: 0.05, noFill: true },
    padRoost: { x: 176, z: 124, r: 6, h: 1.0, keepClear: 1, noFill: true },
  },
  links: [
    ...['padBrook', 'padStones', 'padMill', 'padQuarry', 'padFlight', 'padBoss', 'padNext'].map((b) => ({ a: 'plaza', b, type: 'ramp', w: 6 })),
    { a: 'plaza', b: 'windHill', type: 'ramp', w: 7 },
    { a: 'padQuarry', b: 'nest', type: 'ramp', w: 6 },
    { a: 'padFlight', b: 'nest', type: 'ramp', w: 6 },
    { a: 'nest', b: 'padRoost', type: 'ramp', w: 5 },
  ],
  spawn: 'plaza', spawnOff: [0, 8], spawnYaw: Math.PI,
  entities: (c) => {
    const P = (id, target, label, need, color) => { const [x, z] = c.at(id); return { t: 'portal', x, z, target, label, need, color, yaw: toward(x, z) }; };
    return [
      P('padBrook', 'm1_brookside', 'Brookside', null, 0x6ff58a),
      P('padStones', 'm2_stones', 'Standing Stones', null, 0xb39bff),
      P('padMill', 'm3_mill', 'Clockwork Mill', null, 0xffb35c),
      P('padQuarry', 'm4_quarry', 'Old Quarry', null, 0xff8f8f),
      P('padFlight', 'm5_skylark', 'Skylark Run', { elders: 4 }, 0x6fd8ff),
      P('padBoss', 'm6_golem', 'Moss Golem', { elders: 9 }, 0xff6fb0),
      P('padNext', 'b_hub', 'Brightforge Vale', { done: 'm6_golem' }, 0xffd23e),
      P('padRoost', 'm7_roost', 'Dragonroost', { dragons: 30 }, 0xffe9a8),
      lantern(...c.at('plaza', 90, 14), Math.PI),
      // (the first Elder used to sit on the windmill's roof, where nobody could reach it: now it stands in front of the door)
      elder(...c.at('windHill', 90, 7.5), 'This is a hub. Every portal is a new adventure!'),
      elder(38, 54, 'Gems you find stay yours. Come back anytime to get the rest.'),
      { t: 'sunstone', id: 0, ...(() => { const [x, z] = c.at('windHill', 25, 8); return { x, z }; })(), h: 1.4 },
      // the nest: every lost dragon you rescue comes home here
      { t: 'roost', x: 170, z: 150 },
      sign(160, 143, 'Thirty little dragons are lost across the six realms. Every one you free flies home to this nest!', { color: 0xffd98a }),
      // one of each by the path, for anyone who skipped the lesson
      sign(92, 112, 'Wood burns: breathe fire on it. Metal is tough: hold charge and ram it!'),
      crate(88, 116), barrel(86, 113.6), steel(90.4, 117.6),
      ...trail(96, 110, 89, 115, 3),
      hay(120, 84), crate(116, 118, [2, 5]),
      // a strongbox behind the windmill
      ironchest(100, 29.4, [10, 10, 25], Math.PI), secret('mill', 100, 29.4, 2.6), gem(104.6, 32, 2),
      ...trail(84, 84, 74, 64, 4, 1, 2), ...trail(116, 84, 126, 64, 4, 1, 2), ...trail(120, 112, 152, 138, 4, 1, 5),
      gem(38, 52, 5), gem(26, 28, 10), gem(174, 26, 10), gem(24, 174, 10),
      moth(96, 96), moth(60, 100), moth(140, 100), moth(100, 60), moth(168, 144),
    ];
  },
  decor: (c) => { const n = c.node('windHill'); return [{ k: 'windmill', x: n.x, y: n.h, z: n.z, s: 1, ry: 0, v: 0.5 }, { k: 'windmill_anim', x: n.x, y: n.h, z: n.z, s: 1, ry: 0, v: 0.5 }]; },
  boxes: (c) => { const n = c.node('windHill'); return [{ min: [n.x - 3.0, n.h - 0.5, n.z - 3.0], max: [n.x + 3.0, n.h + 8, n.z + 3.0], hidden: true }]; },
  fill: [
    { t: 'trail', n: 4, count: 3, v: 1, tip: 2 },
    { t: 'cluster', n: 3, v: 5, where: 'corner' },
    { t: 'hide', n: 3, kind: 'crate', gems: [5, 5], where: 'low' }, { t: 'hide', n: 2, kind: 'steelcrate', gems: [10], where: 'low' },
  ],
  trails: 1,
  scatter: [
    { k: 'tree', n: 40, where: 'low', solid: 0.7, spacing: 8, maxSlope: 0.22 },
    { k: 'roundtree', n: 30, where: 'low', solid: 0.7, spacing: 8, maxSlope: 0.22 },
    { k: 'tree', n: 70, where: 'any', minH: 14, s0: 1.4, s1: 2.2 },
    { k: 'rock', n: 30, where: 'any', solid: 0.9, spacing: 7 },
    { k: 'flower', n: 320, where: 'low', s0: 0.8, s1: 1.4 },
    { k: 'tuft', n: 300, where: 'any', s0: 0.8, s1: 1.5 },
  ],
};
