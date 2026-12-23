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
| 1 Mossgate Meadows | Windmill Green | Brookside, Standing Stones, Clockwork Mill, Old Quarry; F: Skylark Run; B: Moss Golem | Teaches everything gently |
| 2 Brightforge Vale | The Great Anvil | Slag Row, Gear Works, Ember Terraces, Cooling Pools; F: Smoke Run; B: Cinder Smith | Lava, conveyors, flame doors |
| 3 Mistral Heights | Cloud Landing | Skybridge, Windward Isles, Sunken Library, Storm Spires; F: Gale Run; B: Storm Roc | Gliding and wind |
| 4 Glimmerdeep | Crystal Lake | Mushroom Hollow, Prism Caves, Tide Chambers, Echo Tunnels; F: Glow Dive; B: Glowmaw | Light, water, mirrors |
| 5 Duskmarket | Lantern Square | Rooftop Run, Back Alleys, Clock Tower, Bazaar Maze; F: Moonlit Run; B: Lantern Queen | Night, verticality, stealth thieves |
| 6 Gloam's Keep | Black Gate | Outer Wall, Dungeon Stairs, Throne Spire; B: Gloam; finale: The Hoard | Every mechanic remixed |

37 areas in total. Level sizes: hubs about 2x the area of a level; levels are open, with a main path and many optional branches, each 8-15 minutes of casual play. Full playthrough about 8-12 hours for a casual player, which is the target.

## 11. Level authoring pipeline (the real workload)

Hand-placing 37 3D levels is the scope risk, so levels are **data + generators**, and every level is auto-validated:

- `js/levels/<id>.js` exports a spec: heightmap recipe (noise layers + authored "stamps": plateaus, ramps, bridges, pits), a *path graph* of waypoints that defines the intended route, entity lists (gems, enemies, props, checkpoints, Elders, Sunstones), world theme, music, sky, fog.
- `tools/levelgen/*.js` helpers build terrain from stamps so a level is mostly a script of "place plateau here, ramp there, bridge between".
- **Validator** (`tests/_validate.js`, Node, headless, reuses the real controller code): a bot walks the path graph using the real character controller (jump, glide, charge) and checks every required item and the exit are reachable. Same pattern that caught real bugs in SpaceTroid. Any jump that needs more than the controller allows fails the build.
- **Level viewer** page (`viewer.html`) with free camera, gem/enemy counts and a top-down map, for quickly eyeballing layout.
- Debug URL flags: `?level=<id>`, `?god=1`, `?unlock=1`, `?pos=x,y,z`, `?bot=1` (auto-play a level end to end), `?fps=1`.

## 12. Architecture

```
index.html            importmap, canvas, UI root
css/style.css         menus, HUD, couch-readable sizes
lib/three.module.js   vendored Three.js (MIT)
js/
  main.js             boot, loop (fixed step + interpolation), scene manager
  input.js            keyboard/mouse/gamepad -> actions, rebinding, prompts
  controller.js       character controller (run/jump/glide/charge/flame/pound)
  collide.js          heightfield + analytic colliders, queries, raycast
  camera.js           follow cam, collision, first-person
  world.js            level loader, entity manager, checkpoints
  entities/*.js       gem, chest, crate, enemy types, pilferling, elder, switches
  flight.js           spline flight controller
  boss/*.js           per-boss logic
  art/dragon.js       procedural Cinder + animations
  art/props.js        procedural prop/enemy meshes
  art/sky.js          gradient skies, clouds, stars
  art/fx.js           particles (flame, gem sparkle, dust, shockwaves)
  audio.js            WebAudio sfx + music sequencer
  ui.js               DOM menus, HUD, level summary, hub gate displays
  save.js             slots, per-level bests
  levels/*.js         level specs (section 11)
tools/                level helpers, thumbnail renderer
tests/                _validate.js, controller unit tests
```

Rendering budget: per level about 150k triangles, instanced meshes for gems/foliage, frustum + distance culling by chunk, one directional light + hemisphere, baked vertex colours (no textures) to keep memory and draw calls low.

## 13. Milestones

| M | Deliverable | Verified by |
|---|---|---|
| M0 | Repo scaffold, Three.js vendored, dev server, empty scene, gamepad + keyboard input test page | Pad detected, buttons shown live |
| M1 | Character controller on a test heightfield: run, jump, glide, charge, flame; Cinder placeholder mesh; follow camera | Controller unit tests + hands-on feel pass |
| M2 | Camera polish, collision queries, ledge forgiveness, test scene with slopes/ledges/moving platforms | Camera test scene, no clipping |
| M3 | Gems, crates, chests, Wick health, checkpoints, HUD, basic enemies, death/respawn | Bot clears a test level |
| M4 | Procedural Cinder with animations (idle/run/jump/glide/charge/flame/hurt), flame FX | Visual review |
| M5 | **Mossgate Meadows** complete: hub, 4 levels, flight level, boss. Level pipeline + validator working | Validator green, full bot run |
| M6 | Save/load, hub gates, level summary, portals, menus, settings, rebinding, audio v1 | Manual pass |
| M7 | Worlds 2-6, one at a time, each with its new mechanic set, enemies, flight level, boss | Validator + bot per world |
| M8 | Gloam finale, ending, credits, 100% secret | Full playthrough bot |
| M9 | Polish: performance pass (adaptive resolution), difficulty modes, accessibility options, README, Pages release | Perf numbers + MJ playtest |

Each milestone is committed and pushed (Pages stays live from M1 on, so MJ can try early builds).

## 14. Difficulty and accessibility

- **Cozy (default for MJ):** unlimited lives, more Wick refills, softer enemy damage, generous checkpoints, lower gate counts, optional aim-assist on flame.
- **Classic:** limited lives, original gate counts, normal enemy damage.
- Large readable HUD scale slider, high-contrast gem outline option, reduced screen shake, colour-blind-safe Wick states (shape/brightness as well as colour), pause anywhere, subtitle-style tips text for Elder dialogue.

## 15. Open questions (current defaults in brackets)

1. Dragon colour scheme [teal body, amber belly and crest].
2. Unlimited lives in the default difficulty [yes, "Cozy"].
3. Total scope of 6 worlds and about 37 areas [yes, built one world at a time].
4. Music [original procedural chiptune-adjacent score per world, no samples].
5. Mobile / touch support [no: desktop only, gamepad and keyboard].

## 16. The "Bigger Adventure" update (2026-12-14)

A full pass over the live game. What was wrong, what was done, and how each part was checked.

### What the audit found (tools/audit.js and the first run of the new validator)
- Gems: 246 to 404 loose gems per level, laid in carpets and rings.
- Fire breath sound: a 0.3 s burst re-triggered while held (periodicity 0.86 at exactly 0.3 s, gaps down to 1% of level).
- Charge: a fixed 0.675 s dash; nothing sustained it.
- Puzzles: in the Old Quarry one set of braziers opened nothing; about 13 gates and barriers could simply be walked around; the hub Elder stood on the landmark's hidden collision box in four hubs; the Mill's islands were under water; three "climb" levels had a central pit with no way out; several generated levels shared one layout.
- Music: a random-walk melody over one chord loop.

### What changed
1. **Gems**: `js/levelfill.js` places breadcrumb trails, corner clusters and singles with a 9 m group spacing; no carpets or rings (the validator fails a level that has one). Loose gems are now 52 to 93 per adventure level (about a 70 to 80% cut by count, more than the 50 to 60% asked for, because the spacing rule caps it), with value moved into 5s, 10s and 25s and into things you break. Saves are versioned (`SAVE_VERSION = 2`): gem progress is reset once, Elders, Sunstones, finished levels, settings and playtime are kept, the old save is backed up, and the player is told once.
2. **Fire breath**: one persistent voice (ignition, a layered loop with aperiodic crackle, a quarter-second tail) in `js/audio.js`; it stops on pause, death, level exit, menus and focus loss. Burning wood crackles and collapses; struck metal clangs.
3. **Wood burns, metal gets charged**: `js/rules.js` is the single table. Wrong-verb feedback plus a hint the first three times. Every adventure level has 20 to 33 breakables, of both kinds. Enemies follow the rule.
4. **Levels**: all 23 adventure levels are written by hand (`js/levels/`), each with a premise, a landmark with a beacon, two loops, real height, one mechanic of its own, two side missions, three or four secrets and a shortcut. The generator (`factory.js`) is gone.
5. **Secrets**: each has a clue; the summary shows "secrets found x of y"; in Cozy, Wick drifts to one you missed.
6. **Hold to charge**: hold to keep charging, 60 ms ease-out on release, 0.25 s minimum tap, steering, jump out with momentum, a bump ends it and needs a fresh press (bosses included).
7. **Monsters**: eleven kinds, six of them new (roller, totem, diver, burrower, masked bandit, iron knight), each world with its own; all wind up before they strike; 15 to 25 per level placed as camps and encounters, never at a checkpoint or the start (validator rule); "monsters cleared" on the summary.
8. **Lost dragons**: 30 (`js/dragons.js`), a nest in Windmill Green, a pause-menu tracker with hints, rewards at 10, 20 and 30.
9. **Music**: composed scores in `js/tunes.js` (24 to 32 bars, A and B sections, Cinder's motif in title, hubs, victory and finale), a compiler and sample-free instruments in `js/music.js`, reverb, limiter, cross-fade, ducking, and a look-ahead scheduler that survives a stalled tab.

### Per-level table (node tools/audit.js --md; the full table is docs/levels.md)
| level | its own mechanic | landmark | loose gems | gem value | wood | metal | secrets | monsters | missions |
|---|---|---|---|---|---|---|---|---|---|
| Brookside | drawbridge | the old watchtower | 93 | 746 | 20 | 13 | 4 | 25 | 2 |
| Standing Stones | beacons | the Needle | 75 | 619 | 14 | 12 | 4 | 24 | 2 |
| Clockwork Mill | millwheel | the millwheel | 74 | 603 | 20 | 8 | 3 | 23 | 2 |
| Old Quarry | weight | the quarry crane | 67 | 683 | 17 | 15 | 4 | 25 | 2 |
| Slag Row | tide | the Great Chimney | 71 | 570 | 14 | 12 | 4 | 18 | 2 |
| Gear Works | conveyor | the great gear | 58 | 409 | 14 | 10 | 3 | 16 | 2 |
| Ember Terraces | pour | the top furnace | 55 | 469 | 13 | 17 | 3 | 17 | 2 |
| Cooling Pools | crumble | the quench tower | 67 | 484 | 13 | 10 | 4 | 16 | 2 |
| Skybridge | cloudraft | the gatehouse tower | 52 | 389 | 12 | 9 | 3 | 15 | 2 |
| Windward Isles | vane | the weathercock | 81 | 444 | 11 | 9 | 3 | 15 | 2 |
| Sunken Library | updrafts | the top shelf | 90 | 663 | 13 | 10 | 3 | 16 | 2 |
| Storm Spires | race | the summit spire | 69 | 397 | 9 | 13 | 4 | 16 | 2 |
| Mushroom Hollow | bounce | the giant mushroom | 90 | 606 | 12 | 9 | 3 | 17 | 2 |
| Prism Caves | dark | the great prism | 62 | 459 | 14 | 11 | 3 | 15 | 2 |
| Tide Chambers | drain | the sluice wheel | 58 | 388 | 11 | 9 | 3 | 16 | 2 |
| Echo Tunnels | mirror | the sounding stone | 80 | 579 | 13 | 13 | 3 | 18 | 2 |
| Rooftop Run | awning | the bell tower | 92 | 677 | 12 | 11 | 3 | 17 | 2 |
| Back Alleys | stolen | the Golden Goose | 83 | 603 | 16 | 10 | 3 | 16 | 2 |
| Clock Tower | clockhand | the clock tower | 89 | 676 | 12 | 14 | 3 | 16 | 2 |
| Bazaar Maze | lanternroute | the spice tower | 84 | 622 | 14 | 11 | 3 | 18 | 2 |
| Outer Wall | catapult | the gate tower | 87 | 674 | 18 | 12 | 3 | 22 | 2 |
| Dungeon Stairs | alarm | the furnace chimney | 67 | 543 | 17 | 14 | 3 | 19 | 2 |
| Throne Spire | ram | the Throne Spire | 62 | 453 | 17 | 12 | 4 | 20 | 2 |

Hubs have 42 to 74 loose gems and no monsters. Start views of every level, looking at its landmark: `docs/starts-worlds-1-3.jpg`, `docs/starts-worlds-4-6.jpg`.

### How it was checked
- `node tests/controller.test.js`, `node tests/rules.test.js` (75 checks: materials, hints, groups, missions, gem checksum, v1 to v2 save migration, dragon persistence), `node tests/music.test.js`: all pass.
- `node tools/validate.js`: all 41 levels valid. For every adventure level this proves reachability of every gem, secret, mission target and dragon, that every puzzle can be solved from the start, that no trigger is dead and no barrier pointless, that nowhere is a one-way trap, and it runs the bot over every jump and the main route.
- Muted browser runs (no audio device opened): all 41 levels load and run with no console errors; the catapult, the clock hand ride, the battering ram, the alarm bells and the dark-cave crystals were each played through with the real game; the pause menu, dragon tracker and colours menu were driven by keyboard and by a mock standard gamepad.
- Sound was checked only by offline render and measurement (flame periodicity 0.30, no gaps below 54% of mean level; tail under 5% by 250 ms; every tune renders non-silent without clipping).
- Cost per frame at the busiest checkpoint of each world, on the development PC (two 120 Hz steps plus the render submit; this is CPU time, not a frame rate on the target laptop): Mossgate 6.3 ms / 701 draw calls, Brightforge 6.3 / 863, Mistral 4.7 / 606, Glimmerdeep 4.1 / 607, Duskmarket 4.9 / 710, Keep 4.8 / 680. Small props and monsters beyond 60 to 100 m are taken out of the scene.

### Still needs a person
- A real gamepad in the hand: rumble, charge feel, trigger and stick comfort.
- Listening: whether the fire breath, the instruments and the tunes actually sound good. `audition.html` is there for that.
- Fun and difficulty for MJ: enemy counts, mission lengths, whether this many gems a level feels right, whether the dark realms are too dark.
- Frame rate on the TV laptop itself.
- A water or lava gap of under about 20 m can be cleared by a charge-jump, so a few "wait for the bridge" moments can be skipped by a skilled player (never a softlock; walls and gates cannot be skipped).

## 17. The art overhaul (2026-12-22)

Rules, levels and controls did not change. Everything you see, and the music, did.

### What is new
- **123 models** (`assets/models/*.glb`): Cinder, Wick, the Elders, six hatchlings, every monster and boss, held weapons, props, plants, rocks and landmarks. Characters are skinned and moved by small procedural rigs in `js/art/chars.js`; the game code drives the same handles as before.
- **Textures and skies** (`assets/tex`): painted ground, cliff and building surfaces with normal maps, six painted panoramas, a painted title and new HUD icons.
- **Light** (`js/gfx`): one look per realm (`looks.js`), soft sun shadows, image-based light, height fog that glows toward the sun, bloom, ambient occlusion, light shafts, colour grade, real water, cracked glowing lava, moving grass, soft clouds.
- **Clean picture:** the canvas always has the screen's own pixels and the final pass sharpens gently. High, Medium and Low picked by hand always draw the 3D scene at full size (up to 5.2 million pixels); only Automatic may draw fewer, and it sheds detail (effects, grass, shadows) before it goes below each level's `floor` (`js/gfx/quality.js`, `js/gfx/pace.js`). Plants that hide Cinder fade to clear glass as a whole (`Field.ghosts` in `js/gfx/decor.js`); no dot patterns. Grass blades never get thinner than a pixel.
- **Score:** 18 orchestral tunes (`assets/music/*.m4a`) (108 to 175 s each); 7 loop at a beat-matched point, the other 11 play to their natural ending and cross-fade back to the start; the synthesized score stays as a setting and as the fallback.

### How a model is made
1. A concept picture, then a four-view turnaround sheet (front, back, left, right), so the back and sides are designed, not guessed.
2. Cut out, split, and turned into a mesh from all four views. The script measures holes and tunnels, retries, and seals the mesh in Blender if it still leaks.
3. `process.py` projects the painted views onto the texture, sets true size and ground contact, makes the glow mask, rig weights, moving parts and a low-detail copy, and writes a small GLB.
4. Anything that must be exact (gates, cranes, the Great Anvil, signs, wheels, mushrooms that bounce at 1.2 m) is built by script in Blender instead: `tools/art/craft.py`.

### Budgets
Heaviest level about 24 MB of art before the browser cache; a model stays under 2.6 MB and 45,000 triangles. A busy view is 0.4 to 1.1 million triangles in 110 to 420 draw calls on High.

## 18. The level redesign (2026-12-22)

### What was wrong (tools/flow.mjs, run on the levels as they were)
- In 19 of 23 adventure levels the exit could be reached without solving anything. The signature mechanics were side shows.
- A jump out of a charge, turned into a glide, carried 47 m over level ground and 5.7 m up: over every gate, wall and gap in the game.
- 16 levels started at the left edge and ran straight across (straightness 0.82 to 1.0). Every level opened with the same crate lesson.
- In ten levels 37 to 48% of the ground was more than 12 m from anything. In eleven, a switch worked something 45 to 154 m away or out of sight.

### Movement numbers every level is built on
Best possible: 20 m over level ground, 4.5 m more per metre of drop, never 2 m up (`STRONG` in `js/reach.js`, measured by `tests/controller.test.js`). So 22 m of nothing, or a 2.2 m step, stops her. Comfortable for everyone: 9 m over level ground, 1.4 m up.

### Rules (tools/validate.js fails a level that breaks one)
1. **The way out is earned.** At least three locks stand between the start and the exit, and even a perfect jumper cannot get round any of them.
2. **The signature is the way through**, not a side show: taught where nothing can go wrong, then tested, then twisted.
3. **See the lock before the key.** A trigger's effect is within 45 m and in sight.
4. **No walking back.** A side arm ends in a drop, a lift or a door back to where it began.
5. **No two levels of a realm share a shape**, and none is a straight line (straightness 0.75 or less).
6. **No empty ground.** At most 25% of it is more than 12 m from anything; never more than 22 m of the main road with nothing to do.
7. **Later is higher.** The road climbs, so gliding always leads back to places already opened, never forward.
8. The crate-and-steel lesson is told once, in the first level. Every other level opens with its own idea.
