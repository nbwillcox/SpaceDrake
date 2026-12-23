# SpaceDrake: design and build plan

A neon, low-poly, real-3D collect-a-thon platformer in the spirit of the 1998 dragon classic. Gameplay is modelled as closely as mechanics allow. Everything else (names, characters, worlds, level layouts, art, music) is original so the game is safe to host publicly.

Primary player: MJ, casual, gamepad on a laptop connected to the living-room TV. Secondary: anyone on the web with a keyboard and mouse.

> The look and the score were replaced by the art overhaul of 2026-12-22: see section 17. Where sections 1, 3 and 12 describe low-poly or all-procedural art, section 17 wins.
>
> Updated 2026-12-14 by the "Bigger Adventure" pass: see section 16 for what changed and how it was checked. Sections 5 to 11 describe the first build; where they differ, section 16 wins.

## Build status (2026-10-22)

All milestones M0-M9 are implemented. Differences from the plan below, worth knowing:

- **Elders:** about 91 across the game (hub 2, four levels at 3 each, one flight reward and one boss reward per realm; the Keep has 11), not exactly 80. Gate counts are tuned to that: flight 4/15/28/41/54, bosses 9/22/35/48/61, final door 68. Cozy mode scales Elder gates by 75%.
- **Levels:** Mossgate's six areas are hand-authored. Realms 2-6 use the layout generator (`js/layouts.js`) with per-realm themes and hazards (lava, wind gusts, void islands with a cloud floor). Every layout passes `node tools/validate.js`.
- **Bosses:** Moss Golem (bespoke), plus Cinder Smith, Storm Roc, Glowmaw, Lantern Queen and Warlord Gloam on the data-driven engine in `js/boss.js`.
- **Ground pound** was dropped: charge and flame cover every interaction.
- **Not done:** touch controls (desktop and gamepad only, as planned), a secret 100% area, per-level medals.


## 1. IP rules (hard constraints)

- Mechanics are free to copy: charge, glide, flame, gem collecting, rescue-the-dragons, hub plus portal levels, flight levels, thieves that run off with loot, bosses.
- Never use: the original names (game, hero, companion, villain, worlds, levels, characters), original level layouts, original music or sfx, original models or textures, the purple-body/orange-horn colour pairing.
- Every asset is generated in code (procedural geometry, procedural audio). No imported art, so there is nothing to license-check. Repo is CC BY-NC 4.0 like the rest of the series.
- Level layouts are designed fresh around our own themes. They follow the *shape* of the genre (open hub, four-ish levels per world, one flight level, one boss) but not any specific map.

## 2. Cast and names (all original, change freely)

| Role | Name | Notes |
|---|---|---|
| Hero | **Cinder** | Small teal dragon, amber belly and crest, short wings, big eyes |
| Companion | **Wick** | Glowing firefly orbiting Cinder; its colour shows health (gold, then amber, then pale, then gone) |
| Villain | **Warlord Gloam** | Has turned the elder drakes into crystal and scattered the treasure hoard |
| Mentor drakes | The crystal-bound Elders | Rescue them for tips (and for the gate count) |
| Thieves | **Pilferlings** | Little masked critters that grab loot and run |
| Fodder | **Glowmoths** | Tiny harmless critters; flame them for health/gems |

World names (six homeworlds, each with its own hub, art style and music):

1. **Mossgate Meadows** (green hills, windmills, stone bridges)
2. **Brightforge Vale** (lava, anvils, gears, ember sky)
3. **Mistral Heights** (floating isles, clouds, wind)
4. **Glimmerdeep** (crystal caves, glowing water, mushrooms)
5. **Duskmarket** (night town, lanterns, rooftops, fog)
6. **Gloam's Keep** (the finale: dark fortress, storm, neon cracks)

Each world = **Hub** + **4 levels** + **1 flight level** + **1 boss arena** (world 6 has no flight: Hub + 3 levels + finale boss + victory hoard). About 37 areas total. See section 10 for the content plan.

## 3. Platform and tech

- **Three.js**, ES modules, vendored locally (`lib/three.module.js`, MIT) so the game works offline and on GitHub Pages without a CDN. No build step, no bundler: `index.html` plus `js/*.js` modules via an import map. Dev server is a static file server (port 8143 in `.claude/launch.json`).
- **No physics engine.** A custom kinematic character controller (section 5) over a heightfield terrain plus a small set of analytic colliders (boxes, cylinders, slopes). This is what makes the Spyro feel (sticky ground, forgiving ledges, instant turn) reproducible and testable.
- **Procedural everything:** terrain meshes from heightmaps, props from primitives, the dragon from a skinned-by-hand hierarchy of meshes (no bones needed: body parts animate by transform), skyboxes from gradient shader spheres, music and sfx from WebAudio like the rest of the series.
- **Look:** low-poly flat-shaded geometry, toon-ish two/three-step lighting, saturated neon accents on gems/portals/flames, bloom-lite via additive sprites (no full-screen post chain on weak GPUs; optional bloom toggle). Target: 60 fps on an integrated-GPU laptop at 1080p. Adaptive resolution (reused from the series) drops the render scale when frame time rises.
- **Hosting:** GitHub Pages at `nbwillcox.github.io/SpaceDrake/`. Save data in `localStorage` (`spacedrake.save.v1`), three slots.

## 4. Input (gamepad first)

Xbox layout. Keyboard/mouse is a full alternative. The whole UI (title, pause, level select, shop-free menus) is navigable by gamepad alone with a visible focus highlight and big text readable from a couch.

| Action | Gamepad | Keyboard / mouse |
|---|---|---|
| Move | Left stick | WASD |
| Camera | Right stick | Mouse (pointer lock) or arrow keys |
| Jump / glide (hold in air) | A | Space |
| Flame | X | Left mouse / J |
| Charge | B | Right mouse / K |
| First-person look | Right stick click (R3) | Hold E |
| Re-centre camera | Left trigger | Q |
| Pause | Start | Esc |
| Menu confirm / back | A / B | Enter / Esc |

Rules: dead zones and a "Camera sensitivity" and "Invert Y" setting, "Hold vs toggle" for glide, rumble on hits/gems/charge impact where the browser supports it, full key rebinding for keyboard. The controller connecting mid-session switches the on-screen prompts to pad glyphs automatically.

## 5. Core feel (the thing that must be right)

**Character controller**, fixed 120 Hz sim step, rendered interpolated:

- Run: acceleration-based but snappy; turn rate high on ground, lower in air. Walks up slopes to about 50 degrees, slides on steeper.
- Jump: variable height (release early to cut), coyote time 0.12 s, input buffer 0.12 s.
- **Glide:** hold jump in the air. Slow fall, forward drift at a fixed speed, steer freely. Glide lasts as long as you hold (no stamina), because that is how it plays and it keeps it casual. Landing from a glide is soft.
- **Charge (B):** fast straight dash, a short-turning "bull rush", breaks armoured enemies and certain walls/crates, keeps momentum off ledges for a longer glide. Brief recovery on stop.
- **Flame (X):** short-range cone, toasts small enemies, lights lamps/fuses, melts ice blocks, opens flame-doors, burns fodder into pickups. Unlimited; short cooldown so it isn't a held beam.
- **Headbutt-style bump:** landing on top of an enemy with a charge-fall (hold B in the air then land) does a ground-pound. Hits armoured enemies and flat switches.
- **Supercharge and super-flame ramps:** floor strips that give a limited-time speed boost or a big flame on the next ramp-gated feature, used to reach far rewards and break big gates.
- Falling out of the world or into hazards costs a life and respawns at the last checkpoint (lanterns). **Casual default: unlimited lives** (lives counter still shown as a score stat). The classic setting limits lives.

**Health:** Wick the firefly. Each hit loses a colour state; at "no Wick" the next hit costs a life. Flame glowmoths to get Wick back up. Falls and lava instantly cost a life regardless.

**Camera:** third-person follow, automatic yaw-follow when moving, right stick orbit, collision with terrain and props (pulled in, never inside geometry), smooth zoom out in open areas, first-person look mode. Biggest source of "feels bad" in 3D platformers, so it gets its own milestone (M2) and a test scene.

## 6. Collectibles and progression

- **Gems** in five tiers (1, 2, 5, 10, 25 points), in piles, in chests, dropped by enemies, hidden in crates and vases, carried by Pilferlings.
- **Elders** (the crystal-bound drakes): 80 total across the game (a few per level, one per hub). Rescued by reaching them; each grants a short tip and counts toward gates.
- **Sunstones** (the "egg" equivalent): 12 stolen by the Pilferlings. Chase and flame the runner to get one back.
- **Gates:** each world's boss portal needs a number of Elders rescued; later hubs need a gem total or Elder count to enter (clearly displayed at the portal). Casual mode lowers the numbers.
- **Level completion:** shows gems, Elders, Sunstones collected vs total, in a clean summary. Revisit any level any time from the hub. Best-per-level stored.
- **100% completion:** all gems, all Elders, all Sunstones, plus a bonus "secret" area unlocked by completion. Tracked per slot.

## 7. Enemies, hazards, props

Enemy types appear gradually with world-themed reskins: Strollers (basic walkers), Shielded (flame-proof, charge only), Spiked (charge-proof, flame only), Hoppers, Archers/spitters, Armoured rams, Floating wisps, Pilferlings (run away with loot), Heavy brutes (mini-boss, take several charge/flame combos). Hazards: lava, pits, spikes, swinging blades, falling rocks, wind gusts, ice, moving platforms, rotating bridges, crumbling tiles, conveyor ramps. Props: crates (charge), vases (anything), flame-lamps and fuses (flame), switches (ground-pound), springs/updraft vents (high jumps), locked chests that need a key dropped by a specific enemy, glass crystals that block paths until charged.

## 8. Flight levels

Each world has one timed-ish flight level: Cinder flies along a ribbon path through rings, gem trails, targets to flame (some need charge-through), and thieves to catch. Controls: stick to steer, A to boost, X to flame, B to brake-roll. Casual-friendly: no fail by collision (you bump and lose time), just a score/target count. Completion thresholds award bonus Elders/Sunstone, with a "perfect" medal. Implemented as a separate controller (`flight.js`) over a path spline (Catmull-Rom) with a lateral offset envelope.

## 9. Bosses

One per world, each with 3 phases and one clear mechanic that teaches a skill, always with visible telegraphs and no instant kills in casual mode:

1. Mossgate: **Moss Golem** (charge into weak spot after it slams)
2. Brightforge: **Cinder Smith** (flame the furnace, dodge hammer shockwaves)
3. Mistral: **Storm Roc** (glide onto platforms to reach it, flame wing bursts)
4. Glimmerdeep: **Glowmaw** (ground-pound crystals to expose it)
5. Duskmarket: **Lantern Queen** (extinguish lantern clones, then charge the real one)
6. Gloam's Keep: **Warlord Gloam**, 4 phases using every skill, then a final chase/flight sequence to the hoard

Boss HP bars, a checkpoint at each phase boundary, retry instantly.

## 10. Content plan

Per world (A = adventure level, F = flight, B = boss):

| World | Hub | Levels | Theme hook |
|---|---|---|---|
| 1 Mossgate Meadows | Windmill Green | Brookside | a horseshoe | Up the west side, over the brook, round by the old watchtower, and back over the gorge high above. |
| Standing Stones | a wheel | Everything turns about the stone circle: two side valleys, the sky above it, and the sanctum last. |
| Clockwork Mill | a ring round the mill pond, then straight up | Three cogs in three corners; the wheel is the only way to the cliff. |
| Old Quarry | a corkscrew | The way out is under a stone lid on the quarry floor; the rope that holds the anvil over it is three terraces up. Down first, then all the way round and up, then straight back down the hole. |
| Slag Row | a question mark | West along the low road, north along a lower one, back east to the chimney. Each furnace sinks the lava. |
| Gear Works | a cross with a hook | The hall in the middle powers everything; two switches at two far ends open the way out. |
| Ember Terraces | a staircase that folds back on itself three times | Every fold is a gap, and every gap is a mould waiting for gold. |
| Cooling Pools | a square spiral that rises on steam | Each valve wakes one jet, each jet lifts you one floor, and the floors are rotten. |
| Skybridge | a Z | Each stroke is a gap a raft can cross; the last gate wants two stones, one from far below and one from far above. |
| Windward Isles | a horseshoe | Two gales, two vanes; the last gate waits for two storm beacons, one on the road and one out in the lee. |
| Sunken Library | a tall room with two wings, and the way out is through the roof | Four lamps, four updrafts, one bookcase after another. |
| Storm Spires | a corkscrew in the sky | Each storm bell brings a cloud to stand on; each spire is taller than the last. |
| Mushroom Hollow | a well | light a pod, a mushroom grows, climb a ledge: three times |
| Prism Caves | a ring on black water | each crystal lights the bridge to the next island |
| Tide Chambers | a spiral going down | three levers, three chambers drained, the exit at the bottom |
| Echo Tunnels | a square that ends where it began | lamp, bell, three mirrors: the beam goes round to the door by the start |
| Rooftop Run | a horseshoe in the canal | awnings held by a rope, a gang and a lever; roofs between |
| Back Alleys | a cross | catch the thief, feed three stalls behind three kinds of door, the watch opens the north gate |
| Clock Tower | a diamond round a tower | wind two weights, ride the hand to three, let down the awning at twelve, over the top |
| Bazaar Maze | a climbing wheel | each lantern lights a stair of lamps to a higher rock; the exit is on the tower in the middle |
| Outer Wall | an S through the wall | winding house, winch, rope, catapult, door; then hold the bailey |
| Dungeon Stairs | a square spiral going up | one bell, a bell on a tower, two bells at once, the guardroom, an iron gate |
| Throne Spire | an arrow | brake, rope and chain; ride the ram; the honour guard; climb the spire and jump |

### Hubs
Each later hub has a ground plan of its own (`PLANS` in `js/levels/hubFactory.js`): a horseshoe round the anvil, a stair of landings up to the wind tower, a lake with stepping stones, a boulevard between canals, one straight road between lava rivers to the Black Gate. Portals stand in the order they are meant to be played.

### Checking a level
`node tools/validate.js <id>` (can everything be reached and solved), `node tools/flow.mjs <id>` (locks, shape, dull stretches), `node tests/launch.test.js` (the launches), and in the running game `(await import('/tools/play.js')).play('<id>')`, which works every puzzle with Cinder's own fire and charge.
