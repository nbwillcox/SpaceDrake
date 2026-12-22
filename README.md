# SpaceDrake

A free, original 3D dragon platformer for the browser. You play **Cinder**, a small teal dragon, with **Wick** the firefly at her side. Glide across six realms, collect gems, rescue the crystal **Elders**, win back the **Sunstones**, and stop **Warlord Gloam**.

**Play it:** https://nbwillcox.github.io/SpaceDrake/

Made to be played on a couch: gamepad first, with full keyboard and mouse support.

## Controls

| Action | Gamepad | Keyboard / mouse |
|---|---|---|
| Move | Left stick | WASD |
| Camera | Right stick | Mouse (click to capture) or arrow keys |
| Jump | A | Space |
| Glide | Press jump again in the air and hold | same |
| Flame | X (or right trigger): hold for a steady breath | J or left click |
| Charge | B (or right bumper): hold to keep charging, let go to stop | K or right click |
| Look around | Click right stick | Hold E |
| Re-centre camera | Left trigger | Q |
| Pause | Start | Esc |

Keyboard keys can be rebound in Settings. Settings also has a "press once to glide" option, camera speed, invert Y, rumble, and a text/HUD size slider.

### Flight levels

Stick steers, hold A to boost, X to flame lanterns, B to dash. Fly through the rings, light the lanterns, grab the gems. Nobody fails a flight level; collecting enough rescues an Elder.

### The one rule

**Wood burns. Metal gets charged.** Breathe fire on crates, barrels, hay, thorns, ropes and wooden doors. Hold charge and ram steel crates, iron chests, grates, levers, bells and cages. Use the wrong one and the thing tells you (a thud, or the flame sliding off) and, the first few times, a hint says which to use. Enemies follow the same rule: wooden masks burn, iron shields and iron knights have to be rammed.

## Modes

- **Cozy** (default recommendation): unlimited tries, an extra heart, and gentler gates (25% fewer Elders needed).
- **Classic**: three lives per level and the full gate counts.

Progress saves automatically in three slots in your browser. Cozy also makes monsters slower to strike, and Wick (the firefly) drifts toward a secret you have missed.

## The game

Six realms, each with a hub, four levels, a flight level and a boss (the last realm has three levels and the finale):

1. Mossgate Meadows
2. Brightforge Vale
3. Mistral Heights
4. Glimmerdeep
5. Duskmarket
6. Gloam's Keep

Every adventure level is built by hand around one idea of its own (a drawbridge on a rope, a millwheel, conveyor belts, a wind vane, bouncing mushrooms, a great clock's hand, the warlord's own catapult...), with a landmark you can see from the start, two side missions, three or four secrets and a shortcut back.

**Thirty lost dragons** are hidden across the realms: one in every adventure level, one in most hubs and one for each flight. They come home to the nest in Windmill Green. The pause menu has a tracker with a hint for each one, and rescuing 10, 20 and all 30 unlocks new colours for Cinder, new flame colours and the Dragonroost.

## Run it locally

No build step. Serve the folder with any static file server, for example:

```
python -m http.server 8143
```

Then open http://localhost:8143/. Useful URL flags: `?level=<id>` (jump straight to a level; ids are in `js/levels/`), `?dbg=1` (input and position overlay; F3 toggles it).

## For developers

- `js/controller.js` and `js/collide.js` are pure (no three.js) and unit-tested: `node tests/controller.test.js`.
- The material rule, trigger groups, missions and save migration are pure too (`js/rules.js`, `js/save.js`): `node tests/rules.test.js`. The score compiler and scheduler: `node tests/music.test.js`. Automatic graphics on simulated screens and cards: `node tests/pace.test.js`.
- Levels are hand-written descriptions over a node/link graph and a heightfield: `js/levels/m*.js` and `js/levels/world_b.js` ... `world_f.js`, written with the small kit in `js/levels/kit.js`.
- `node tools/validate.js [levelId ...]` proves each level: a reach solver (`js/reach.js`) checks that every gem, secret, mission target and lost dragon can be reached, every puzzle can be solved, every trigger does something, every barrier seals something, and nowhere is a one-way trap; then a bot drives the real controller over every jump and along the main route. It also holds every adventure level to the design bar (landmark in sight of the start, two loops, vertical range, breakables of both kinds, secrets, missions, enemy placement).
- `node tools/audit.js --md` prints the per-level table (gems, breakables, secrets, enemies, missions).
- `python tools/devserver.py 8191` is a no-cache server for testing that forces `?mute=1`, so a test page can never make sound. `audition.html` plays every tune and sound for listening by a person.
- `node tools/check_assets.mjs` checks, without a browser, that every model and texture each level asks for exists, parses and stays inside its size budget.
- Models, textures, skies and the score are files in `assets/`, listed in `assets/manifest.json` and `assets/music.json`. Each has a fallback drawn or played by code, so a missing file never stops the game. `tools/art/` holds the scripts that made them (see DESIGN.md section 17).
- Graphics: Settings > Graphics is Automatic, High, Medium or Low (`?q=high|medium|low` for testing). Automatic starts high on a strong graphics card and steps down by itself if frames get slow. Settings > Music style switches between the recorded orchestra and the original synthesized score.

## Credits and licence

Original game, characters, levels and music. Uses [three.js](https://threejs.org) (MIT, `lib/THREE_LICENSE`).

Art and music made for this game with generative tools run locally (Z-Image, Qwen-Image-Edit, BiRefNet and Pixal3D for most models, textures and paintings; MiniMax Music 3 for the score), plus models built by script in Blender and textures drawn by script. All were then cleaned, rigged, textured and fitted by the scripts in `tools/art/`.

Released under **CC BY-NC 4.0**: free to play and share with credit, not for commercial use. See `LICENSE`.
