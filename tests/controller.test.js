// Run: node tests/controller.test.js
import { World, buildHeights } from '../js/collide.js';
import { Player, P } from '../js/controller.js';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const DT = 1 / 120;

function mk(fn, boxes = [], n = 64) {
  const w = new World({ n, cs: 1, heights: buildHeights(n, 1, fn), boxes });
  return w;
}
const NONE = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, flamePressed: false, chargePressed: false };
function run(p, secs, f) {
  const n = Math.round(secs / DT);
  for (let i = 0; i < n; i++) p.step(DT, Object.assign({}, NONE, f(i * DT, i)));
}

// --- flat ground: settle, run speed
{
  const w = mk(() => 2);
  const p = new Player(w, 32, 2, 32);
  run(p, 0.3, () => ({}));
  ok(p.onGround && Math.abs(p.y - 2) < 1e-6, 'settles on flat ground');
  run(p, 1.0, () => ({ mz: 1 }));
  ok(Math.abs(p.vz - P.runSpeed) < 0.2, `reaches run speed (${p.vz.toFixed(2)})`);
  const z0 = p.z; run(p, 1, () => ({ mz: 1 }));
  ok(Math.abs((p.z - z0) - P.runSpeed) < 0.3, 'covers ~8 m in 1 s');
}

// --- jump height (hold) vs tap
{
  const w = mk(() => 0);
  let p = new Player(w, 32, 0, 32); run(p, 0.2, () => ({}));
  let maxY = 0;
  run(p, 1.2, (t, i) => { maxY = Math.max(maxY, p.y); return { jumpPressed: i === 0, jumpHeld: true }; });
  ok(maxY > 1.8 && maxY < 2.2, `full jump ~2 m (${maxY.toFixed(2)})`);
  p = new Player(w, 32, 0, 32); run(p, 0.2, () => ({}));
  let maxT = 0;
  run(p, 1.2, (t, i) => { maxT = Math.max(maxT, p.y); return { jumpPressed: i === 0, jumpHeld: i < 3 }; });
  ok(maxT < 0.7 * maxY && maxT > 0.15, `tap jump is shorter (${maxT.toFixed(2)})`);
}

// --- the furthest and highest she can get, over every timing of jump, charge and glide. All gaps and walls in the levels are
// built against these numbers (STRONG in js/reach.js): a level may count on 22 m or a 2.2 m step stopping her
{
  const w = new World({ n: 160, cs: 1, heights: buildHeights(160, 1, (x) => (x < 60 ? 20 : -60)), boxes: [], killY: -90 }); let far = 0, high = 0, drop5 = 0;
  for (const mode of ['walk', 'ground', 'air']) for (const edge of [59.2, 59.9, 60.3]) for (const gAt of [0.1, 0.25, 0.4, 0.55, 0.75, 1.0]) for (const cAt of mode === 'air' ? [0.05, 0.2, 0.35] : [0]) {
    const p = new Player(w, mode === 'ground' ? 40 : 50, 20.1, 80, Math.PI / 2); let t = 0, tj = -1, g = false, c = false;
    for (let i = 0; i < 900 && p.y > 12; i++) { let jp = false, cp = mode === 'ground' && i === 12; if (tj < 0 && p.x > edge) { jp = true; tj = t; } const a = tj < 0 ? -1 : t - tj; if (mode === 'air' && !c && a >= cAt) { cp = true; c = true; } if (!g && a >= gAt) { jp = true; g = true; } p.step(DT, Object.assign({}, NONE, { mx: 1, jumpPressed: jp, jumpHeld: tj >= 0, chargePressed: cp, chargeHeld: (mode === 'ground' || c) && !g })); t += DT; if (tj >= 0) { high = Math.max(high, p.y - 20); if (p.y >= 20) far = Math.max(far, p.x - 60); if (p.y >= 15) drop5 = Math.max(drop5, p.x - 60); } }
  }
  ok(far > 17 && far < 20.6, `best jump over level ground: ${far.toFixed(1)} m`); ok(high < 2.05, `never higher than ${high.toFixed(2)} m`); ok(drop5 < 43.5, `with a 5 m drop: ${drop5.toFixed(1)} m`);
}

// --- coyote time: jump allowed just after walking off a ledge
{
  const w = mk((x) => (x < 32 ? 3 : 0));
  const p = new Player(w, 30, 3, 32); run(p, 0.2, () => ({}));
  let jumped = false, didJump = false;
  run(p, 1.2, (t, i) => {
    if (p.events.some((e) => e.type === 'jump')) didJump = true;
    const off = p.airTime > 0.05 && p.airTime < 0.11 && !jumped;
    if (off) jumped = true;
    return { mx: 1, jumpPressed: off, jumpHeld: true };
  });
  ok(jumped && didJump, 'jump allowed shortly after leaving a ledge (coyote)');
}

// --- glide extends distance
{
  const w = mk((x) => (x < 20 ? 12 : 0));
  const dist = (glide) => {
    const p = new Player(w, 18, 12, 32); run(p, 0.1, () => ({}));
    let landX = null;
    run(p, 6, () => {
      if (landX === null && p.x > 21 && p.onGround) landX = p.x;
      const off = p.x > 20.5 && landX === null;
      return { mx: 1, jumpPressed: glide && off && p.airTime > 0.05 && !p.gliding, jumpHeld: glide && off };
    });
    return landX - 20;
  };
  const a = dist(false), b = dist(true);
  ok(b > a * 1.4, `glide goes farther: ${a.toFixed(1)} -> ${b.toFixed(1)} m`);
}

// --- glide fall speed
{
  const w = mk(() => 0);
  const p = new Player(w, 32, 40, 32);
  run(p, 0.2, () => ({}));
  run(p, 0.3, (t, i) => ({ jumpPressed: i === 0 && false }));
  p.vy = -5;
  run(p, 1, (t, i) => ({ mz: 1, jumpPressed: i === 0, jumpHeld: true }));
  ok(p.gliding && p.vy > -2.6 && p.vy < -1.6, `glide fall ~${P.glideFall} (${p.vy.toFixed(2)})`);
}

// --- charge: speed, hold, release, tap, steering, bump, ledge, jump-out
{
  const flat = mk(() => 0, [], 128);
  const start = () => { const p = new Player(flat, 10, 0, 64, Math.PI / 2); run(p, 0.2, () => ({})); return p; };
  // hold: keeps charging for as long as the button is down
  let p = start(), ev = [], maxV = 0; const x0 = p.x;
  run(p, 3, (t, i) => { for (const e of p.events) ev.push(e.type); maxV = Math.max(maxV, p.speedH); return { chargePressed: i === 0, chargeHeld: true }; });
  ok(ev.includes('charge'), 'charge starts');
  ok(maxV > 17, `charge reaches ~19 m/s (${maxV.toFixed(1)})`);
  ok(p.charging && p.x - x0 > 54 && p.x - x0 < 58, `held charge keeps going: ${(p.x - x0).toFixed(1)} m in 3 s`);
  // release: stops within a few frames, eased down to run speed (no dead stop)
  let endT = -1, vEnd = 0; ev = [];
  run(p, 0.5, (t) => { if (endT < 0 && !p.charging) { endT = t; vEnd = p.speedH; } return {}; });
  ok(endT >= 0 && endT <= 0.1, `release ends the charge fast (${(endT * 1000).toFixed(0)} ms)`);
  ok(vEnd > 6 && vEnd < 10.5, `release eases to run speed, not a dead stop (${vEnd.toFixed(1)} m/s)`);
  // tap: a short minimum dash of about a quarter second
  p = start(); let dur = 0; const tx0 = p.x;
  run(p, 1.2, (t, i) => { if (p.charging) dur += DT; return { chargePressed: i === 0, chargeHeld: i < 2 }; });
  ok(dur > 0.2 && dur < 0.32, `tap gives a minimum dash (${dur.toFixed(2)} s)`);
  ok(p.x - tx0 > 3.5 && p.x - tx0 < 7, `tap dash covers a few metres (${(p.x - tx0).toFixed(1)} m)`);
  // steering: limited turn rate while charging
  p = start(); run(p, 0.5, (t, i) => ({ chargePressed: i === 0, chargeHeld: true, mz: i ? 1 : 0 }));
  const turned = Math.abs(p.chargeYaw - Math.PI / 2);
  ok(turned > 0.6 && turned < P.chargeTurn * 0.5 + 0.05, `steers while charging at a limited rate (${turned.toFixed(2)} rad in 0.5 s)`);
  // bump: a wall ends the charge and holding the button does not restart it; a fresh press does
  const w = mk(() => 0, [{ min: [38, 0, 20], max: [40, 5, 44] }]);
  p = new Player(w, 32, 0, 32, Math.PI / 2); run(p, 0.2, () => ({})); ev = [];
  run(p, 0.8, (t, i) => { for (const e of p.events) ev.push(e.type); return { chargePressed: i === 0, chargeHeld: true }; });
  ok(ev.includes('bump'), 'charge into a wall bumps');
  ok(p.x < 38, 'wall stops the player');
  let again = false; run(p, 1.0, () => { if (p.charging) again = true; return { chargeHeld: true }; });
  ok(!again, 'holding the button after a bump does not restart the charge');
  run(p, 0.2, (t, i) => ({ chargePressed: i === 0, chargeHeld: true, mx: -1 }));
  ok(p.charging, 'a fresh press charges again');
  // soft bump from the game layer (wooden crate, armoured enemy)
  p = start(); run(p, 0.3, (t, i) => ({ chargePressed: i === 0, chargeHeld: true }));
  p.bumpCharge(-1, 0); ok(!p.charging && p.bumpT > 0 && p.vx < 0, 'bumpCharge ends the charge and knocks back');
  // ledge: the charge ends in the air even with the button held, and the momentum carries
  const led = mk((x) => (x < 40 ? 10 : 0), [], 128);
  const off = (charge) => { const q = new Player(led, 24, 10, 64, Math.PI / 2); run(q, 0.2, () => ({})); let lx = null, air = 0, sp = 0; run(q, 5, (t, i) => { if (q.x > 40.5 && q.charging) air += DT; if (q.x > 40.5 && !q.charging && !sp && !q.onGround) sp = q.speedH; if (lx === null && q.x > 41 && q.onGround) lx = q.x; return charge ? { chargePressed: i === 0, chargeHeld: lx === null } : { mx: lx === null ? 1 : 0 }; }); return { lx, air, sp }; };
  const A = off(false), B = off(true);
  ok(B.air > 0.3 && B.air <= P.chargeAirTime + 0.02, `charge off a ledge ends in the air despite the held button (${B.air.toFixed(2)} s)`);
  ok(B.sp > 15, `momentum carries after the air charge ends (${B.sp.toFixed(1)} m/s)`);
  ok(B.lx > A.lx + 8, `charge off a ledge lands much farther: ${(A.lx - 40).toFixed(1)} -> ${(B.lx - 40).toFixed(1)} m`);
  // jump out of a charge for a long leap
  const leap = (charge) => { const q = start(); run(q, 0.4, (t, i) => (charge ? { chargePressed: i === 0, chargeHeld: true } : { mx: 1 })); const jx = q.x; let lx = null; run(q, 3, (t, i) => { if (lx === null && i > 5 && q.onGround) lx = q.x; return Object.assign({ jumpPressed: i === 0, jumpHeld: true }, charge ? { chargeHeld: true } : { mx: 1 }); }); return lx - jx; };
  const l0 = leap(false), l1 = leap(true);
  ok(l1 > l0 * 1.6, `jumping out of a charge leaps farther: ${l0.toFixed(1)} -> ${l1.toFixed(1)} m`);
}

// --- walls and stepping
{
  const w = mk(() => 0, [{ min: [34, 0, 0], max: [36, 0.4, 64] }, { min: [40, 0, 0], max: [41, 2, 64] }]);
  const p = new Player(w, 30, 0, 32); run(p, 0.2, () => ({}));
  run(p, 1.2, () => ({ mx: 1 }));
  ok(p.x > 37 && Math.abs(p.y - 0.4) < 0.02 || p.x > 36, `steps up a 0.4 m box (x=${p.x.toFixed(2)}, y=${p.y.toFixed(2)})`);
  run(p, 2, () => ({ mx: 1 }));
  ok(p.x < 40.1 - P.radius + 0.05, `blocked by 2 m wall (x=${p.x.toFixed(2)})`);
}

// --- box platform: land on it, ride along edge, fall off
{
  const w = mk(() => 0, [{ min: [30, 1, 30], max: [34, 2, 34] }]);
  const p = new Player(w, 32, 6, 32); run(p, 1, () => ({}));
  ok(p.onGround && Math.abs(p.y - 2) < 1e-4, 'lands on box top');
  run(p, 2, () => ({ mx: 1 }));
  ok(p.y < 0.5, 'walks off the box and falls to ground');
}

// --- steep slope: cannot climb, slides down
{
  const w = mk((x, z) => (x < 30 ? 0 : (x - 30) * 2.2)); // ~65 degrees
  const p = new Player(w, 28, 0, 32); run(p, 0.3, () => ({}));
  run(p, 2, () => ({ mx: 1 }));
  ok(p.x < 31.2, `cannot climb a 65 degree slope (x=${p.x.toFixed(2)})`);
}

// --- walkable slope climbs
{
  const w = mk((x) => (x < 30 ? 0 : (x - 30) * 0.7)); // ~35 degrees
  const p = new Player(w, 28, 0, 32); run(p, 0.3, () => ({}));
  run(p, 2, () => ({ mx: 1 }));
  ok(p.x > 38, `climbs a 35 degree slope (x=${p.x.toFixed(2)})`);
}

// --- fall below kill plane
{
  const w = mk(() => -40);
  const p = new Player(w, 32, -30, 32);
  let fell = false; run(p, 1, () => { if (p.events.some((e) => e.type === 'fall')) fell = true; return {}; });
  ok(p.dead || fell, 'kill plane triggers fall');
}

// --- moving platform carries the rider
{
  const b = { min: [30, 1, 30], max: [34, 2, 34], move: { amp: [6, 0, 0], period: 8 } };
  const w = mk(() => 0, [b]);
  const p = new Player(w, 32, 2, 32); 
  let maxOff = 0, stayed = true;
  for (let i = 0; i < 120 * 6; i++) { w.updateBoxes(DT); p.step(DT, NONE); maxOff = Math.max(maxOff, Math.abs(p.x - 32)); if (!p.onGround && i > 10) stayed = false; }
  ok(maxOff > 3 && stayed, `rider carried by platform (max offset ${maxOff.toFixed(1)} m)`);
}

// --- flame answers the press on the same step and keeps breathing, without a gap, while held
{
  const w = mk(() => 0);
  const q = new Player(w, 32, 0, 32, 0); run(q, 0.2, () => ({}));
  q.step(DT, Object.assign({}, NONE, { flamePressed: true }));
  ok(q.flameT > 0, 'flame starts on the same step as the press');
  let ids = 0, last = q.flameId, gap = 0; run(q, 1.0, () => { if (q.flameId !== last) { ids++; last = q.flameId; } if (q.flameT <= 0) gap++; return { flameHeld: true }; });
  ok(ids >= 3, `holding flame re-breathes (${ids} extra flames in 1 s)`);
  ok(gap <= 4, `held flame has no gaps (${gap} idle steps in 1 s)`);
}

// --- conveyor belt box carries the rider
{
  const b = { min: [20, 0, 28], max: [44, 0.4, 36], conv: [3, 0] };
  const w = mk(() => 0, [b]);
  const p = new Player(w, 24, 0.4, 32); run(p, 2, () => ({}));
  ok(p.x > 29 && p.x < 31, `conveyor carries the rider (${(p.x - 24).toFixed(1)} m in 2 s)`);
}

// --- raycast
{
  const w = mk(() => 0, [{ min: [30, 0, 30], max: [34, 3, 34] }]);
  ok(w.raycast(20, 1, 32, 40, 1, 32, 0) < 0.6, 'ray hits a box');
  ok(w.raycast(20, 1, 20, 40, 1, 20, 0) === 1, 'clear ray');
  ok(w.raycast(20, 5, 20, 20, -1, 20, 0) < 1, 'ray hits terrain');
}

// --- a level opens with Cinder standing on the ground, not dropping onto it
{
  const p = new Player(mk(() => 2), 20, 2.15, 20, 1); const got = p.settle();
  ok(got && p.onGround && Math.abs(p.y - 2) < 0.02 && p.py === p.y && p.vy === 0 && p.yaw === 1 && !p.events.length, 'settle: standing, no landing thump');
  p.step(DT, NONE); ok(p.onGround && !p.events.some((e) => e.type === 'land'), 'settle: stays put on the first step');
  const q = new Player(mk(() => 2), 20, 30, 20, 1); ok(!q.settle() && q.y === 30 && !q.onGround, 'settle: a start high in the air is left alone');
}

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
