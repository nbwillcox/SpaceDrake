// The thirty lost young dragons. Each is an original: its own colours, one shape feature that changes its outline,
// a name and a line of personality. `level` is where it hides; `hint` is the gentle nudge shown in the pause tracker.
// Rescuing them is entirely optional and never gates the story.
const D = (id, level, world, name, body, belly, wing, horn, feature, line, hint, size = 1) => ({ id, level, world, name, body, belly, wing, horn, feature, line, hint, size });

export const DRAGONS = [
  // ---- Mossgate Meadows
  D('m1', 'm1_brookside', 'mossgate', 'Pip', 0x9bd14a, 0xfff1a8, 0x6fae3a, 0xffffff, 'tuft', 'The thorns looked cosy. They were not cosy.', 'Brookside: behind the old watchtower, where the brambles grow.'),
  D('m2', 'm2_stones', 'mossgate', 'Nimbus', 0xb9a4ff, 0xf2ecff, 0x8f78e0, 0xffe27a, 'frill', 'The wind up here knows my name!', 'Standing Stones: caged at the very top of the spire.', 0.95),
  D('m3', 'm3_mill', 'mossgate', 'Cog', 0xd98a4a, 0xffe0b0, 0xb0652e, 0x7ff0ff, 'club', 'I counted every turn of the wheel. Twice.', 'Clockwork Mill: he will not come down without his toy ball.'),
  D('m4', 'm4_quarry', 'mossgate', 'Rubble', 0xb8a890, 0xf0e6d0, 0x8f8068, 0x6b4423, 'curl', 'I was guarding the best rock. It is this one.', 'Old Quarry: locked in a cage down in the mine.', 1.1),
  D('m5', 'm5_skylark', 'mossgate', 'Skylark', 0x7fc8ff, 0xffffff, 0x4a9ae0, 0xffd23e, 'fan', 'Catch me? You very nearly did not!', 'Skylark Run: fly through every single ring.', 0.9),
  // ---- Brightforge Vale
  D('b1', 'b1_slag', 'brightforge', 'Sootie', 0x4a4458, 0xff9a4a, 0x2e2a3a, 0xffd23e, 'spots', 'Lava is just very warm soup.', 'Slag Row: on the island that only shows when the lava sinks.'),
  D('b2', 'b2_gears', 'brightforge', 'Sprocket', 0x6f8fb8, 0xdde8f6, 0x4a6890, 0xffb23e, 'stripes', 'Round and round and round. I like it here!', 'Gear Works: riding in a cage at the end of the long belt.'),
  D('b3', 'b3_terraces', 'brightforge', 'Embry', 0xff6a3a, 0xffe27a, 0xc8402a, 0xfff1c9, 'crest', 'I poured the gold myself. Mostly on the floor.', 'Ember Terraces: across the bridge you pour from the top furnace.', 1.05),
  D('b4', 'b4_pools', 'brightforge', 'Puff', 0x8fd8d0, 0xf4fffb, 0x5fb0a8, 0xff8fa6, 'whiskers', 'The steam tickles.', 'Cooling Pools: up on the pipe you can only reach from a steam vent.', 0.9),
  D('bh', 'b_hub', 'brightforge', 'Anvil', 0xc09058, 0xffe6b0, 0x8a6238, 0x3c4558, 'club', 'Bang! Bang! Is it dinner yet?', 'The Great Anvil: behind the forge, in a steel cage.', 1.15),
  D('b5', 'b5_smoke', 'brightforge', 'Flicker', 0xffd23e, 0xfff8d0, 0xe0a020, 0xff6a3a, 'fan', 'Too slow, smoke!', 'Smoke Run: light every lantern on the way.', 0.9),
  // ---- Mistral Heights
  D('c1', 'c1_skybridge', 'mistral', 'Gust', 0x6fb8ff, 0xeef7ff, 0x3f8ae0, 0xffffff, 'fan', 'I jumped. The cloud moved. Classic.', 'Skybridge: on the lonely cloud below the bridge. Ride a raft out.'),
  D('c2', 'c2_windward', 'mistral', 'Vane', 0xf4e8c0, 0xffffff, 0xd8b860, 0x8a6a2a, 'antlers', 'Point me at the wind and I will tell you the weather.', 'Windward Isles: turn the vane, then glide with the wind.'),
  D('c3', 'c3_library', 'mistral', 'Quill', 0xe0d0b0, 0xfffaf0, 0xb8a078, 0x5a4fc0, 'tuft', 'Shh. I am on the last page.', 'Sunken Library: top shelf, up the chain of updrafts.', 0.95),
  D('c4', 'c4_spires', 'mistral', 'Zephyr', 0x8ff0c0, 0xf0fff8, 0x4fc890, 0xffd23e, 'frill', 'Nobody beats Zip. Except you, apparently.', 'Storm Spires: beat Zip the swift in a race.'),
  D('ch', 'c_hub', 'mistral', 'Drift', 0xffb8d8, 0xfff0f6, 0xe888b0, 0xffffff, 'whiskers', 'I am practising being a cloud.', 'Cloud Landing: glide from the wind tower hill to the little cloud beside it.', 0.9),
  D('c5', 'c5_gale', 'mistral', 'Kite', 0xe0403a, 0xffe0b0, 0xa82a28, 0xffd23e, 'crest', 'Wheee! Again!', 'Gale Run: fly through every single ring.', 0.9),
  // ---- Glimmerdeep
  D('d1', 'd1_mushroom', 'glimmerdeep', 'Spore', 0xe060c0, 0xffe0f6, 0xa83a90, 0xfff1a8, 'spots', 'Boing. Boing. Boing. I live here now.', 'Mushroom Hollow: all the way up, on the wide cap beside the last gate.'),
  D('d2', 'd2_prism', 'glimmerdeep', 'Prism', 0x9a7aff, 0xe8e0ff, 0x6a4ae0, 0x7ff0ff, 'crest', 'It is not dark. You just have not lit it yet.', 'Prism Caves: light every crystal and the last bridge appears.'),
  D('d3', 'd3_tide', 'glimmerdeep', 'Ripple', 0x4ad8d0, 0xe0fffb, 0x2a9a98, 0xffffff, 'fan', 'I held my breath for ages. Well, a bit.', 'Tide Chambers: drain the pool to find the cage on the floor.'),
  D('d4', 'd4_echo', 'glimmerdeep', 'Echo', 0x3a5ad0, 0xc8d8ff, 0x2a3a90, 0xffd23e, 'curl', 'Hello! ...hello! ...hello!', "Echo Tunnels: in the singer's cell, up the passage beside the choir.", 1.05),
  D('dh', 'd_hub', 'glimmerdeep', 'Glim', 0x7ff0ff, 0xffffff, 0x3ab8d8, 0xff9aff, 'tuft', 'I glow when I am happy. I am always happy.', 'Crystal Lake: in the brambles on the island in the lake.', 0.9),
  // ---- Duskmarket
  D('e1', 'e1_rooftop', 'duskmarket', 'Shingle', 0xc8603a, 0xffe0c0, 0x9a402a, 0x3a3048, 'stripes', 'Roofs are just hills with chimneys.', 'Rooftop Run: bounce off the awnings to the bell tower roof.'),
  D('e2', 'e2_alleys', 'duskmarket', 'Pocket', 0x9a5ab0, 0xf0d8ff, 0x6a3a80, 0xffd23e, 'whiskers', 'I only borrowed it. Forever.', 'Back Alleys: give the stolen goods back to every stall.', 0.9),
  D('e3', 'e3_clock', 'duskmarket', 'Tock', 0xd8a84a, 0xfff0c0, 0xa87a2a, 0x7ff0ff, 'antlers', 'It is exactly half past now.', 'Clock Tower: ride the big hand round to the ledge at nine.'),
  D('e4', 'e4_bazaar', 'duskmarket', 'Saffron', 0xffb030, 0xfff4d0, 0xd88010, 0xe0403a, 'frill', 'Everything smells amazing here.', 'Bazaar Maze: light all the lanterns and follow the bridge of light.'),
  D('eh', 'e_hub', 'duskmarket', 'Lumen', 0xfff0d0, 0xffffff, 0xe0c890, 0xffb060, 'fan', 'I kept one lantern lit for you.', 'Lantern Square: on the clock tower steps, behind the crates. Burn them.', 0.95),
  // ---- Gloam's Keep
  D('f1', 'f1_wall', 'keep', 'Bolt', 0x7a8aa8, 0xe0e8f6, 0x4a5878, 0xff5a7a, 'curl', 'I bit the catapult. It bit back.', "Outer Wall: fire Gloam's own catapult at the tower door.", 1.1),
  D('f2', 'f2_stairs', 'keep', 'Ash', 0xa8a0a8, 0xff8a5a, 0x787078, 0xffd23e, 'spots', 'Up is good. Up is away from the hot.', 'Dungeon Stairs: ring the alarm in the pit and the guards open the cell themselves.'),
  D('f3', 'f3_spire', 'keep', 'Vesper', 0x7a4ab0, 0xe8d0ff, 0x4a2a80, 0xffd23e, 'crest', 'I could see the whole world from up here. I wanted to go home.', 'Throne Spire: right at the top of the spire, past the gate his own ram knocked down.'),
];
export const DRAGON = Object.fromEntries(DRAGONS.map((d) => [d.id, d]));
export const DRAGON_WORLDS = ['mossgate', 'brightforge', 'mistral', 'glimmerdeep', 'duskmarket', 'keep'];
export const dragonForLevel = (levelId) => DRAGONS.find((d) => d.level === levelId) || null;
