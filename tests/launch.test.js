// Run: node tests/launch.test.js
// The launches the way through depends on, flown with the real controller: every mushroom, awning, updraft and long glide has to put
// Cinder down where the level says it does. (The validator proves the same routes with a simpler, more careful model.)
import { LEVELS } from '../js/levels/index.js';
import { buildSpec } from '../js/levelgen.js';
import { makeWorld } from '../js/levelfill.js';
import { Player } from '../js/controller.js';

// level: [[x, z, target x, target y, target z], ...]   a pad or updraft at (x, z); 'glide' first = run off a high place instead
const T = {
  c1_skybridge: [[154, 117, 154, 21, 149]], c2_windward: [[125, 119, 150, 0, 112, 'any']], c3_library: [[76, 121, 84, 7, 122], [87, 119.6, 92, 13, 111], [96.4, 108.6, 106, 19, 105], [110.4, 101.8, 113, 25, 91]], c4_spires: [[156, 83, 161, 14, 62], [100, 65.6, 98, 23, 97]],
  d1_mushroom: [[101, 87.4, 102, 8, 97], [95.4, 124.4, 82, 14, 128], [50.6, 146, 44, 20, 142], [57.6, 141.6, 70, 20, 151], [98.4, 179, 92, 26.2, 177]], d3_tide: [[35, 124.4, 34, 16.4, 114]], d4_echo: [[162, 162, 162, 11, 152]],
  e1_rooftop: [[89.4, 36, 101, 6.4, 36], [149, 45.4, 151, 6.4, 59], [135.4, 114.4, 129, 6.4, 114], [128, 112, 128, 14, 105], ['glide', 126, 14, 104, 90, 1.4, 104], [68.8, 104, 58, 6.6, 104], ['glide', 52, 6.6, 104, 33, 2, 104]],
  e2_alleys: [[82.8, 75, 89, 10.6, 74], [41, 73, 34, 6.5, 74]], e3_clock: [[100, 118.6, 100, 6.5, 114], [101.8, 104.4, 101, 30.6, 99], [80, 116, 96, 30.6, 100]], e4_bazaar: [[100.6, 174, 106, 15.8, 174]],
  f3_spire: [['glide', 139, 27, 38.6, 175, 10.4, 37]],
};
let fails = 0; const DT = 1 / 120;
for (const [id, list] of Object.entries(T)) {
  const spec = buildSpec(LEVELS[id]), world = makeWorld(spec);
  for (const q of list) {
    const run = q[0] === 'glide', any = q[5] === 'any'; let x, y, z, tx, ty, tz, pad = null;
    if (run) [, x, y, z, tx, ty, tz] = q; else { [x, z, tx, ty, tz] = q; pad = spec.entities.find((e) => (e.t === 'spring' || e.t === 'vent') && Math.hypot(e.x - x, e.z - z) < 0.3); if (!pad) { fails++; console.log(`FAIL ${id}: nothing to launch from at ${x},${z}`); continue; } y = pad.y !== undefined ? pad.y : world.sample(x, z, {}).h; if (any) ty = world.sample(tx, tz, {}).h; }
    let won = null, best = 1e9;
    for (const gAt of [0.15, 0.4, 0.7, 1, 1.3, 1.7, 2.2, 3, 4]) for (const rest of [0, 0.4, 0.9]) {
      if (won) break; const p = new Player(world, x, y + 0.05, z, Math.atan2(tx - x, tz - z)); let t0 = -1, t = 0;
      if (pad && pad.t === 'spring') p.bounce(pad.power || 19);
      for (let i = 0; i < 120 * 14; i++, t += DT) {
        const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), inp = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false }, top = pad && pad.t === 'vent' && p.y < y + (pad.h || 12) - 1.2 && Math.hypot(p.x - x, p.z - z) < (pad.r || 2);
        if (pad && pad.t === 'vent' && Math.hypot(p.x - x, p.z - z) < (pad.r || 2) && p.y < y + pad.h) p.updraft = (pad.power || 8) * Math.min(1, (y + pad.h - p.y) / 2.5);
        const go = pad && pad.t === 'vent' ? !top || t0 >= 0 : t >= rest; if (go && t0 < 0) t0 = t;
        if (go && d > 0.6) { inp.mx = dx / d; inp.mz = dz / d; }
        // spread the wings once she stops rising (the button does nothing before that), and fold them over the landing
        const due = run ? p.airTime > 0.2 : pad.t === 'vent' ? t0 >= 0 && t > t0 + 0.05 : t >= gAt; if (go && due && !p.onGround && !p.gliding && d > 2 && i % 12 === 0) inp.jumpPressed = true;
        inp.jumpHeld = (p.gliding || inp.jumpPressed) && d > 1.5;
        p.step(DT, inp); if (p.dead) break;
        if (t > 0.5 && p.onGround) { const m = Math.hypot(p.x - tx, p.z - tz) + Math.abs(p.y - ty); best = Math.min(best, m); if (Math.hypot(p.x - tx, p.z - tz) < 4.5 && Math.abs(p.y - ty) < 1.3) { won = [gAt, rest, t.toFixed(1)]; break; } if (p.y < ty - 1.5 && !run) break; }
      }
    }
    if (won) console.log(`ok   ${id}: ${run ? 'glide' : pad.t} at ${Math.round(x)},${Math.round(z)} lands on ${tx},${ty.toFixed(1)},${tz} after ${won[2]} s`); else { fails++; console.log(`FAIL ${id}: ${run ? 'glide' : pad.t} at ${x},${z} never lands on ${tx},${ty},${tz} (closest ${best.toFixed(1)} m)`); }
  }
}
console.log(fails ? `${fails} FAILED` : 'launch: all land'); process.exit(fails ? 1 : 0);
