// The art direction of each realm in numbers: light, fog, sky, grade, ground textures and plants.
// Colours are sRGB hex. Intensities are for the HDR pipeline (tone-mapped in post.js).
export const LOOKS = {
  // golden late morning over lush meadows
  mossgate: {
    sunDir: [0.52, 0.62, 0.5], sun: 0xffe2b0, sunI: 3.9, hemiSky: 0xcfe6ff, hemiGround: 0x9aa86a, hemi: 1.25, env: 0.95, ground: 0x5a8a48,
    fog: 0xbfe0f2, fogSun: 0xffe6bc, fogSunAmt: 0.55, fogLow: 0.1, fogLowH: 9, skyTop: 0x2f86e8, skyBot: 0xbfe6ff, skyGain: 1.15, sunDisc: 0xfff0d0, sunSize: 1.2, rim: 0x7fb0d8,
    post: { exposure: 0.88, bloom: 0.4, sat: 0.98, con: 1.07, vig: 0.24, gain: [1.02, 1.0, 0.98], lift: [0.0, 0.004, 0.012], ray: [1, 0.86, 0.6], rays: 0.55, knee: 1.1 },
    tex: { a: 'grass', b: 'meadow', path: 'dirt', rock: 'cliff', sand: 'pebbles' }, grass: { c0: 0x3f8a2c, c1: 0x86c63e, c2: 0xc6dc62, h: 0.36, n: 1.5 }, water: { deep: 0x0d5a86, shallow: 0x4fd0d8, foam: 0xffffff },
    plants: { tree: 'pine', roundtree: 'oak', rock: 'boulder', flower: 'flowers', tuft: 'fern', ruin: 'ruin', pillar: 'pillar', crystal: 'crystals', mushroom: 'mushroom' }, motes: { kind: 'pollen', n: 60, c: 0xfff2b0 },
  },
  // sunset over a valley of furnaces
  forge: {
    sunDir: [-0.55, 0.42, 0.55], sun: 0xffcb98, sunI: 3.7, hemiSky: 0xc8b0dc, hemiGround: 0x7a5a58, hemi: 1.0, env: 0.62, ground: 0x4a3a3c,
    fog: 0xa46a58, fogSun: 0xffb878, fogSunAmt: 0.55, fogLow: 0.12, fogLowH: 8, skyTop: 0x3a2a48, skyBot: 0xf09a68, skyGain: 0.95, sunDisc: 0xffd090, sunSize: 2.6, rim: 0xff8a50,
    post: { exposure: 1.02, bloom: 0.5, sat: 0.98, con: 1.1, vig: 0.34, gain: [1.02, 0.99, 0.97], lift: [0.008, 0.004, 0.014], ray: [1, 0.6, 0.3], rays: 0.7, knee: 1.0 },
    tex: { a: 'ash', b: 'redearth', path: 'cobbleforge', rock: 'basalt', sand: 'cinder' }, grass: { c0: 0x4a3424, c1: 0xa87c40, c2: 0xdcb868, h: 0.34, n: 0.4 }, water: { deep: 0x8a1a00, shallow: 0xff7a1a, foam: 0xffe08a, lava: true },
    plants: { tree: 'charred', roundtree: 'charred', rock: 'lavarock', flower: 'embercrystals', tuft: null, ruin: 'ruin', pillar: 'pillar', crystal: 'embercrystals', mushroom: 'mushroom' }, motes: { kind: 'ember', n: 90, c: 0xffa040 }, tint: { ruin: 0xb09088, pillar: 0xb09088 },
  },
  // high clear air, white stone and blossom
  sky: {
    sunDir: [0.45, 0.7, 0.52], sun: 0xfff0d4, sunI: 4.6, hemiSky: 0xb8dcff, hemiGround: 0xc8d4e8, hemi: 0.8, env: 0.85, ground: 0xc8d8e8,
    fog: 0xd8ecfb, fogSun: 0xfff0d8, fogSunAmt: 0.6, fogLow: 0.2, fogLowH: 12, skyTop: 0x3478e0, skyBot: 0xdff0ff, skyGain: 1.15, sunDisc: 0xfff6e0, sunSize: 1.1, rim: 0xa8c8f0,
    post: { exposure: 0.94, bloom: 0.45, sat: 1.04, con: 1.08, vig: 0.22, gain: [1.0, 1.0, 1.02], lift: [0.004, 0.006, 0.014], ray: [1, 0.94, 0.8], rays: 0.6, knee: 1.2 },
    tex: { a: 'skygrass', b: 'meadow', path: 'marble', rock: 'limestone', sand: 'marble' }, grass: { c0: 0x3a9a5a, c1: 0xa8e888, c2: 0xe0f8b0, h: 0.4, n: 1 }, water: { deep: 0x2a7ac8, shallow: 0x9fe0ff, foam: 0xffffff },
    plants: { tree: 'blossom', roundtree: 'blossom', rock: 'paleRock', flower: 'flowers', tuft: 'fern', ruin: 'ruin', pillar: 'pillar', crystal: 'crystals', mushroom: 'mushroom' }, motes: { kind: 'petal', n: 70, c: 0xffc8dc }, tint: { ruin: 0xffffff, pillar: 0xffffff },
  },
  // bioluminescent caverns
  crystal: {
    sunDir: [0.3, 0.85, 0.35], sun: 0xd0d6ff, sunI: 2.1, hemiSky: 0x9ab0e8, hemiGround: 0x5a4c78, hemi: 1.05, env: 0.85, ground: 0x2a2a6a, shadowI: 0.8,
    fog: 0x282e54, fogSun: 0x6a88e8, fogSunAmt: 0.3, fogLow: 0.3, fogLowH: 9, skyTop: 0x0c0a26, skyBot: 0x2f2a72, skyGain: 1.25, sunDisc: 0x6a80ff, sunSize: 0.01, sunGlow: 0.25, stars: 0.35, rim: 0x5ab0ff,
    post: { exposure: 1.28, bloom: 0.68, sat: 1.04, con: 1.1, vig: 0.38, gain: [1.0, 1.0, 1.02], lift: [0.006, 0.006, 0.02], ray: [0.5, 0.7, 1], rays: 0.25, knee: 0.8 },
    tex: { a: 'cavemoss', b: 'cavefloor', path: 'cavefloor', rock: 'amethyst', sand: 'cavefloor' }, grass: { c0: 0x0f5a68, c1: 0x2fd0c0, c2: 0x9ffff0, h: 0.36, n: 0.7, glow: 0.35 }, water: { deep: 0x1a2a9a, shallow: 0x2fc8ff, foam: 0xbff4ff, glow: 0.35 },
    plants: { tree: 'glowtree', roundtree: 'glowtree', rock: 'boulder', flower: 'mushroom', tuft: 'fern', ruin: 'ruin', pillar: 'pillar', crystal: 'crystals', mushroom: 'mushroom' }, motes: { kind: 'spore', n: 110, c: 0x7fe8ff }, tint: { boulder: 0x9a94d8, fern: 0x5ad8d0, ruin: 0xa8a4e0, pillar: 0xa8a4e0 }, plantGlow: 1,
  },
  // moonlit market streets, warm windows
  night: {
    sunDir: [-0.45, 0.62, -0.42], sun: 0xa8bcff, sunI: 2.3, hemiSky: 0x5a70c8, hemiGround: 0x4a3a5a, hemi: 0.95, env: 0.85, ground: 0x3a3a60, shadowI: 0.85,
    fog: 0x2b2c5c, fogSun: 0x7a80d0, fogSunAmt: 0.45, fogLow: 0.25, fogLowH: 7, skyTop: 0x080a26, skyBot: 0x4a3a78, skyGain: 1.3, sunDisc: 0xdfe8ff, sunSize: 6, sunGlow: 0.5, stars: 0.9, rim: 0x8aa0ff,
    post: { exposure: 1.3, bloom: 0.68, sat: 1.05, con: 1.08, vig: 0.42, gain: [1.0, 0.99, 1.05], lift: [0.008, 0.006, 0.026], ray: [0.6, 0.7, 1], rays: 0.3, knee: 0.85 },
    tex: { a: 'nightgrass', b: 'cobblenight', path: 'cobblenight', rock: 'slatecliff', sand: 'cobblenight' }, grass: { c0: 0x1a3048, c1: 0x4a7a88, c2: 0x8ab8b0, h: 0.34, n: 0.6 }, water: { deep: 0x101a4a, shallow: 0x3a6ab8, foam: 0xcfd8ff },
    plants: { tree: 'gnarled', roundtree: 'oak', rock: 'boulder', flower: 'flowers', tuft: 'fern', ruin: 'ruin', pillar: 'pillar', crystal: 'embercrystals', mushroom: 'mushroom' }, motes: { kind: 'firefly', n: 70, c: 0xffd870 }, tint: { oak: 0x8a9ac8, boulder: 0x9a9ac8, fern: 0x7a9ab8 },
  },
  // storm light over the black fortress
  keep: {
    sunDir: [0.5, 0.5, -0.5], sun: 0xffc8b8, sunI: 2.7, hemiSky: 0x9c9cc8, hemiGround: 0x4a4250, hemi: 1.1, env: 0.7, ground: 0x302834, shadowI: 0.88,
    fog: 0x3a2c44, fogSun: 0xd86058, fogSunAmt: 0.45, fogLow: 0.28, fogLowH: 9, skyTop: 0x160a22, skyBot: 0x8a2f4a, skyGain: 1.2, sunDisc: 0xff8a70, sunSize: 3.5, sunGlow: 0.8, rim: 0xff6a7a,
    post: { exposure: 1.24, bloom: 0.62, sat: 0.95, con: 1.1, vig: 0.42, gain: [1.01, 0.99, 1.01], lift: [0.008, 0.004, 0.016], ray: [1, 0.45, 0.4], rays: 0.45, knee: 0.9 },
    tex: { a: 'blightgrass', b: 'darkcobble', path: 'darkcobble', rock: 'blackcliff', sand: 'darkcobble' }, grass: { c0: 0x2a2632, c1: 0x6c5a70, c2: 0xa88a9c, h: 0.32, n: 0.4 }, water: { deep: 0x3a0828, shallow: 0xc83a6a, foam: 0xffa0b8 },
    plants: { tree: 'gnarled', roundtree: 'gnarled', rock: 'lavarock', flower: null, tuft: null, ruin: 'ruin', pillar: 'pillar', crystal: 'embercrystals', mushroom: 'mushroom' }, motes: { kind: 'ash', n: 80, c: 0xff7a6a }, tint: { ruin: 0x9a88a8, pillar: 0x9a88a8, embercrystals: 0xff8a9a },
  },
};
export const LOOK_OF = { mossgate: 'mossgate', brightforge: 'forge', mistral: 'sky', glimmerdeep: 'crystal', duskmarket: 'night', keep: 'keep' };
export const lookFor = (world) => LOOKS[LOOK_OF[world]] || LOOKS.mossgate;
// model used for a decor kind that is a fixed structure in every realm
export const STRUCTURES = { archgate: 'archgate', lamppost: 'lamppost', windmill: 'windmill', anvil: 'anvilhall', windtower: 'windtower', obeliskhub: 'obelisk', clocktower: 'clocktower', millhouse: 'millhouse', mineentrance: 'mine', keepspire: 'gravitywell' };
// which model stands in for a decor kind in this realm (null = leave it out)
export function plantFor(k, look) { return STRUCTURES[k] || (k in look.plants ? look.plants[k] : null); }
