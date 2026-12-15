// Worlds 2-6: the hand-built adventure levels (world_b.js ... world_f.js) plus option tables for hubs, flights and bosses.
import { makeHub } from './hubFactory.js';
import { makeFlight } from './flightFactory.js';
import { makeBossArena } from './bossFactory.js';
import { THEMES } from './themes.js';
import * as WB from './world_b.js';
import * as WC from './world_c.js';
import * as WD from './world_d.js';
import * as WE from './world_e.js';
import * as WF from './world_f.js';

const T = THEMES;

// ---- hubs
const PORTAL = { a: 0x6ff58a, b: 0xb39bff, c: 0xffb35c, d: 0xff8f8f, flight: 0x6fd8ff, boss: 0xff6fb0, next: 0xffd23e, prev: 0x9aa8c8 };
const hubPortals = (levels, flight, boss, next, prev, needs) => [
  ...levels.map(([id, label], i) => ({ target: id, label, color: Object.values(PORTAL)[i] })),
  { target: flight[0], label: flight[1], need: { elders: needs.flight }, color: PORTAL.flight },
  { target: boss[0], label: boss[1], need: { elders: needs.boss }, color: PORTAL.boss },
  ...(next ? [{ target: next[0], label: next[1], need: { done: boss[0] }, color: PORTAL.next }] : []),
  { target: prev[0], label: prev[1], color: PORTAL.prev },
];

export const HUB_OPTS = {
  b_hub: { id: 'b_hub', name: 'The Great Anvil', world: 'brightforge', seed: 71, theme: T.forge, themeKey: 'forge', music: 'hub_forge', landmark: 'anvil', dragon: 'bh', liquid: { kind: 'lava', y: -0.5 },
    portals: hubPortals([['b1_slag', 'Slag Row'], ['b2_gears', 'Gear Works'], ['b3_terraces', 'Ember Terraces'], ['b4_pools', 'Cooling Pools']], ['b5_smoke', 'Smoke Run'], ['b6_smith', 'Cinder Smith'], ['c_hub', 'Mistral Heights'], ['m_hub', 'Mossgate Meadows'], { flight: 15, boss: 22 }),
    tips: ['Wood burns. Metal gets charged. The Vale is mostly metal!', 'Rescue Elders to open the Smoke Run and the Smith.'] },
  c_hub: { id: 'c_hub', name: 'Cloud Landing', world: 'mistral', seed: 72, theme: T.sky, themeKey: 'sky', music: 'hub_sky', landmark: 'wind', dragon: 'ch', liquid: { kind: 'water', y: -2 },
    portals: hubPortals([['c1_skybridge', 'Skybridge'], ['c2_windward', 'Windward Isles'], ['c3_library', 'Sunken Library'], ['c4_spires', 'Storm Spires']], ['c5_gale', 'Gale Run'], ['c6_roc', 'Storm Roc'], ['d_hub', 'Glimmerdeep'], ['b_hub', 'Brightforge Vale'], { flight: 28, boss: 35 }),
    tips: ['Updrafts lift you. Glide from the top!', 'Wind pushes you while you glide. Turn a vane and it pushes the other way.'] },
  d_hub: { id: 'd_hub', name: 'Crystal Lake', world: 'glimmerdeep', seed: 73, theme: T.crystal, themeKey: 'crystal', music: 'hub_deep', landmark: 'obelisk', dragon: 'dh',
    portals: hubPortals([['d1_mushroom', 'Mushroom Hollow'], ['d2_prism', 'Prism Caves'], ['d3_tide', 'Tide Chambers'], ['d4_echo', 'Echo Tunnels']], ['d5_glow', 'Glow Dive'], ['d6_glowmaw', 'Glowmaw'], ['e_hub', 'Duskmarket'], ['c_hub', 'Mistral Heights'], { flight: 41, boss: 48 }),
    tips: ['Breathe fire on a crystal and the dark draws back.', 'Pink mushrooms are springs. Bounce!'] },
  e_hub: { id: 'e_hub', name: 'Lantern Square', world: 'duskmarket', seed: 74, theme: T.night, themeKey: 'night', music: 'hub_night', landmark: 'clock', dragon: 'eh', liquid: { kind: 'water', y: -0.5 },
    portals: hubPortals([['e1_rooftop', 'Rooftop Run'], ['e2_alleys', 'Back Alleys'], ['e3_clock', 'Clock Tower'], ['e4_bazaar', 'Bazaar Maze']], ['e5_moon', 'Moonlit Run'], ['e6_queen', 'Lantern Queen'], ['f_hub', "Gloam's Keep"], ['d_hub', 'Glimmerdeep'], { flight: 54, boss: 61 }),
    tips: ['Striped awnings are springy. The roofs are a road.', 'Light a paper lantern and see where its lamps float.'] },
  f_hub: { id: 'f_hub', name: 'Black Gate', world: 'keep', seed: 75, theme: T.keep, themeKey: 'keep', music: 'keep', landmark: 'gate', liquid: { kind: 'lava', y: -0.5 },
    portals: [
      { target: 'f1_wall', label: 'Outer Wall', color: PORTAL.a }, { target: 'f2_stairs', label: 'Dungeon Stairs', color: PORTAL.b }, { target: 'f3_spire', label: 'Throne Spire', color: PORTAL.c },
      { target: 'f6_gloam', label: 'Warlord Gloam', need: { elders: 68 }, color: PORTAL.boss }, { target: 'e_hub', label: 'Duskmarket', color: PORTAL.prev },
    ],
    tips: ['Everything Gloam built can be made to work for you.', 'Knights are iron all over. Ram them twice!'] },
};

// ---- flights
export const FLIGHT_OPTS = {
  b5_smoke: { id: 'b5_smoke', name: 'Smoke Run', world: 'brightforge', seed: 5, theme: T.forge, terrain: 'volcanic', liquid: { y: 2.5 }, clearance: [24, 42] },
  c5_gale: { id: 'c5_gale', name: 'Gale Run', world: 'mistral', seed: 6, theme: T.sky, terrain: 'clouds', clearance: [34, 52], music: 'flight' },
  d5_glow: { id: 'd5_glow', name: 'Glow Dive', world: 'glimmerdeep', seed: 7, theme: T.crystal, terrain: 'caves', clearance: [20, 34] },
  e5_moon: { id: 'e5_moon', name: 'Moonlit Run', world: 'duskmarket', seed: 8, theme: T.night, terrain: 'hills', clearance: [22, 38] },
};

// ---- bosses
export const BOSS_OPTS = {
  b6_smith: { id: 'b6_smith', name: 'Cinder Smith', world: 'brightforge', seed: 81, theme: T.forge, themeKey: 'forge', boss: 'smith', island: false, liquid: { kind: 'lava', y: -0.5 }, tip: 'You beat the Smith! Mistral Heights awaits.' },
  c6_roc: { id: 'c6_roc', name: 'Storm Roc', world: 'mistral', seed: 82, theme: T.sky, themeKey: 'sky', boss: 'roc', island: true, radius: 28, tip: 'You tamed the storm! Glimmerdeep is next.' },
  d6_glowmaw: { id: 'd6_glowmaw', name: 'Glowmaw', world: 'glimmerdeep', seed: 83, theme: T.crystal, themeKey: 'crystal', boss: 'glowmaw', liquid: { kind: 'water', y: -0.5 }, ringKind: 'crystal', tip: 'The deep is calm again. On to Duskmarket!' },
  e6_queen: { id: 'e6_queen', name: 'Lantern Queen', world: 'duskmarket', seed: 84, theme: T.night, themeKey: 'night', boss: 'queen', radius: 26, ringKind: 'lamppost', tip: 'The market is safe. Only the Keep remains.' },
  f6_gloam: { id: 'f6_gloam', name: 'Warlord Gloam', world: 'keep', seed: 85, theme: T.keep, themeKey: 'keep', boss: 'gloam', liquid: { kind: 'lava', y: -0.5 }, radius: 28, final: true, winTitle: 'Warlord Gloam defeated!', music: 'boss' },
};

export function buildWorlds() {
  const defs = {};
  for (const mod of [WB, WC, WD, WE, WF]) for (const [id, def] of Object.entries(mod)) defs[id] = def;
  for (const [id, o] of Object.entries(HUB_OPTS)) defs[id] = makeHub(o);
  for (const [id, o] of Object.entries(FLIGHT_OPTS)) defs[id] = makeFlight(o);
  for (const [id, o] of Object.entries(BOSS_OPTS)) defs[id] = makeBossArena(o);
  return defs;
}
