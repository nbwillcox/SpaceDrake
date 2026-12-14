// Dragonroost: the bonus area that opens when all thirty lost dragons are home. No enemies, no puzzles:
// a high green island, the whole family, a heap of treasure and fireworks.
import { gem, gemRing, chest, ironchest, crate, steel, moth, elder, tower } from './helpers.js';

const THEME = {
  grass: 0x6fdc8a, grass2: 0x98ecaa, rock: 0xb8c2d8, sand: 0xf0f6ff, sandBelow: -5,
  sky: [0x3a6aff, 0xffe9c0], fog: 0xfff0d8, fogNear: 90, fogFar: 240, hemiSky: 0xffffff, hemiGround: 0xb8c8e0, hemi: 1.0,
  palette: { leaf: 0x59c98a, leaf2: 0x7fe0a8, trunk: 0xb59a7a, crystal: 0xffe9a8, crystal2: 0xffd0e8 },
};

export default {
  id: 'm7_roost', name: 'Dragonroost', world: 'mossgate', seed: 77,
  size: 160, theme: THEME, music: 'victory',
  low: { h: -30, amp: 1.2, scale: 0.03 }, liquid: { kind: 'cloud', y: -26.5 }, rim: 16, rimH: 0,
  nodes: {
    landing: { x: 44, z: 80, r: 12, h: 2 },
    green: { x: 86, z: 80, r: 20, h: 3, keepClear: 1, noFill: true },
    crown: { x: 126, z: 80, r: 10, h: 5 },
  },
  links: [{ a: 'landing', b: 'green', type: 'ramp', w: 8 }, { a: 'green', b: 'crown', type: 'ramp', w: 7 }],
  spawn: 'landing', spawnYaw: Math.PI / 2,
  boxes: () => tower(126, 80, 6, 5, 12, 'stone', { start: 3 }),
  entities: () => [
    { t: 'roost', x: 86, z: 80 }, { t: 'party', x: 86, z: 80, r: 60 },
    elder(52, 86, 'You brought every one of them home. This is their roost now, and yours.'),
    ...gemRing(86, 80, 9, 12, 5), ...gemRing(86, 80, 13, 8, 10),
    chest(74, 66, [25, 25, 25, 25]), chest(98, 66, [25, 25, 25, 25], 3.1), chest(74, 94, [25, 25, 25, 25], 0.5), chest(98, 94, [25, 25, 25, 25], 2.4),
    ironchest(126, 80, [25, 25, 25, 25, 25]), gem(121.4, 80, 25), gem(126, 75.4, 25), gem(130.6, 80, 25),
    crate(47, 73, [10, 10]), steel(49, 87, [10, 10]),
    moth(60, 80), moth(100, 80), moth(120, 84),
    { t: 'exit', x: 36, z: 80 },
  ],
  trails: 0,
  scatter: [
    { k: 'roundtree', n: 14, where: 'any', solid: 0.7, spacing: 8, maxSlope: 0.22 }, { k: 'crystal', n: 12, where: 'any', spacing: 9 },
    { k: 'flower', n: 160, where: 'any' }, { k: 'tuft', n: 120, where: 'any', s0: 0.8, s1: 1.4 },
  ],
};
