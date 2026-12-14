// Enemy behaviour. Every attack has a visible wind-up and a sound before it can hurt, nothing attacks from
// off screen or beside a checkpoint, and distant enemies sleep.
import { P } from './controller.js';
import * as Props from './art/props.js';
import { hitEnemy } from './rules.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// gems an enemy pops: fewer than before, worth more
export const ENEMY = {
  stroller: { speed: 2.0, hp: 1, r: 0.5, drop: [2] },
  shield: { speed: 1.7, hp: 1, r: 0.55, drop: [5] },
  spiked: { speed: 1.9, hp: 1, r: 0.5, drop: [5] },
  hopper: { speed: 3.2, hp: 1, r: 0.45, drop: [2] },
  spitter: { speed: 0, hp: 1, r: 0.45, drop: [5] },
  brute: { speed: 1.6, hp: 4, r: 0.95, drop: [10, 10] },
  thief: { speed: 5.2, hp: 1, r: 0.45, drop: [10] },
  roller: { speed: 7.5, hp: 1, r: 0.62, drop: [5, 5] },   // metal shell: ram it side-on, or while it rests
  totem: { speed: 0, hp: 1, r: 0.55, drop: [5] },         // wood: burn it
  diver: { speed: 0, hp: 1, r: 0.5, drop: [5] },          // hovers, marks the ground, dives, then sits stunned
  burrower: { speed: 3.0, hp: 1, r: 0.5, drop: [5] },     // travels as a mound, pops up to snap
  masker: { speed: 2.6, hp: 1, r: 0.5, drop: [5] },       // wooden mask: burn it. Side-steps a charge.
  knight: { speed: 1.5, hp: 4, r: 0.9, drop: [10, 10] },  // iron all over: two good rams. Fire slides off.
};
export const SLEEP_DIST = 46;

export function spawnEnemy(g, e, th) {
  const d = ENEMY[e.kind]; th.ekind = e.kind; th.def = d; th.hp = d.hp; th.r = d.r;
  th.mesh = Props.makeEnemy(e.kind); th.hx = e.x; th.hz = e.z; th.patrol = e.patrol === undefined ? 5 : e.patrol;
  th.heading = e.yaw !== undefined ? e.yaw : Math.random() * TAU; th.timer = rnd(0.5, 2); th.vy = 0; th.cool = rnd(0.8, 2.2); th.stun = 0; th.hitCool = 0;
  th.st = e.kind === 'roller' ? 'rest' : e.kind === 'burrower' ? 'under' : e.kind === 'diver' ? 'circle' : 'roam'; th.t = rnd(0.5, 1.5);
  if (e.kind === 'diver') { th.ang = Math.random() * TAU; th.hy = th.y + 4.6; th.y = th.hy; }
  if (e.kind === 'burrower') th.mesh.userData.rise.position.y = -1.4;
}

// A verb reached this enemy. Returns true if it died.
function takeVerb(g, th, verb, player) {
  const kind = th.ekind, fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
  if (kind === 'burrower' && !th.up) return false;      // nothing to hit but dirt
  const res = hitEnemy(kind, verb, { rolling: th.st === 'roll', facing: fx * Math.sin(th.heading) + fz * Math.cos(th.heading), low: true, up: th.up });
  switch (res) {
    case 'kill': g.slay(th, verb); return true;
    case 'hurt':
      if (th.hitCool <= 0) {
        th.hp -= verb === 'charge' ? 2 : 1; th.hitCool = 0.5; th.st = 'recover'; th.t = 0.7;
        g.events.push({ type: 'hit', x: th.x, y: th.y + 1, z: th.z });
        if (verb === 'charge') player.bumpCharge(-fx, -fz);
        if (th.hp <= 0) { g.slay(th, verb); return true; }
      }
      return false;
    case 'bounce':
      player.bumpCharge(-fx, -fz); g.wrong(th, 'clang', player);
      g.tip('shell', 'Its shell is too strong head-on. Ram it from the side, or when it stops!');
      return false;
    case 'prick':
      player.bumpCharge(-fx, -fz); g.wrong(th, 'thud', player);
      if (!g.settings.cozy) g.hurt(player, th.x, th.z, 8);
      return false;
    default: g.wrong(th, verb === 'flame' ? 'glance' : 'thud', player, -fx, -fz); return false;
  }
}

export function moveOn(g, th, nx, nz) {
  const w = g.world, s = w.sample(nx, nz), liq = w.liquid ? w.liquid.y + 0.3 : -1e9;
  if (s.h - th.y > 0.45 || s.ny < P.walkN || s.h < liq || th.y - s.h > 1.6) return false;
  th.x = nx; th.z = nz;
  const tmp = { x: th.x, y: th.y, z: th.z };
  if (w.pushOut(tmp, th.r * 0.8, 0.8, 0.4)) { th.x = tmp.x; th.z = tmp.z; return 'hit'; }
  return true;
}

export function updateEnemy(g, th, dt, player, inCone, inCharge, alive) {
  const kind = th.ekind, d = th.def, u = th.mesh.userData, px = player.x, pz = player.z, ez = g.ez;
  const dxp = px - th.x, dzp = pz - th.z, dp = Math.hypot(dxp, dzp);
  if (dp > SLEEP_DIST && th.st !== 'roll') { th.asleep = true; return; }   // far away: do nothing at all
  th.asleep = false;
  th.hitCool = Math.max(0, th.hitCool - dt); th.stun = Math.max(0, th.stun - dt); th.t -= dt;

  if (inCone || inCharge) {
    const verb = inCharge ? 'charge' : 'flame';
    if (verb === 'flame') th.flameId = player.flameId;
    if (takeVerb(g, th, verb, player)) return;
  }
  // may this enemy begin an attack right now? (seen by the camera, same level, player not at a checkpoint)
  const can = alive && Math.abs((kind === 'diver' ? th.hy - 4.6 : th.y) - player.y) < 3.2 && !g.playerSafe && g.onScreen(th.x, th.z);
  const hurtAt = (r, force = 7) => { if (alive && dp < r && Math.abs(player.y - th.y) < 1.2 && !player.charging) g.hurt(player, th.x, th.z, force); };
  const g0 = g.gy(th.x, th.z, th.y + 0.6);

  if (kind === 'spitter') {
    th.heading = Math.atan2(dxp, dzp); th.cool -= dt;
    if (can && dp < 15) {
      const wind = Math.max(0, 0.5 * ez.wind - th.cool);
      u.head.scale.setScalar(1 + wind * 0.55);
      if (wind > 0 && !th.warned) { th.warned = true; g.events.push({ type: 'windup', x: th.x, y: th.y + 1, z: th.z }); }
      if (th.cool <= 0) {
        th.cool = 2.6 * ez.rec; th.warned = false; u.head.scale.setScalar(1);
        const b = { x: th.x, y: th.y + 1.0, z: th.z, life: 3.4, mesh: Props.makeBolt() };
        const dy = (player.y + 0.5) - b.y, dd = Math.hypot(dxp, dzp, dy) || 1, sp = 7.5 * ez.bolt;
        b.vx = dxp / dd * sp; b.vy = dy / dd * sp; b.vz = dzp / dd * sp;
        g.group.add(b.mesh); g.bolts.push(b); g.events.push({ type: 'spit', x: th.x, y: th.y + 1, z: th.z });
      }
    } else { th.cool = Math.max(th.cool, 0.9); u.head.scale.setScalar(1); th.warned = false; }
  } else if (kind === 'hopper') {
    th.cool -= dt;
    if (th.st === 'air') {
      th.vy -= 24 * dt; th.y += th.vy * dt;
      const nx = th.x + th.vx * dt, nz = th.z + th.vz * dt, s = g.world.sample(nx, nz);
      if (s.h - th.y < 0.5) { th.x = nx; th.z = nz; }
      const gg = g.gy(th.x, th.z, th.y + 0.6);
      if (th.vy < 0 && th.y <= gg) { th.y = gg; th.vy = 0; th.st = 'roam'; th.cool = rnd(1.0, 1.8) * ez.rec; u.body.scale.set(1.2, 0.75, 1.2); }
      else if (th.vy < 3) hurtAt(th.r + 0.45, 6);
    } else {
      th.y = g0; const sq = u.body.scale; sq.x += (1 - sq.x) * Math.min(1, dt * 10); sq.y += (1 - sq.y) * Math.min(1, dt * 10); sq.z = sq.x;
      if (th.st === 'crouch') {
        u.body.scale.set(1.2, 0.7, 1.2);
        if (th.t <= 0) {
          const far = Math.hypot(th.x - th.hx, th.z - th.hz) > th.patrol;
          const tgt = far ? Math.atan2(th.hx - th.x, th.hz - th.z) : (can && dp < 11) ? Math.atan2(dxp, dzp) : th.heading + rnd(-1, 1);
          th.heading = tgt; th.vy = 7.5; th.vx = Math.sin(tgt) * 4.2; th.vz = Math.cos(tgt) * 4.2; th.st = 'air'; u.body.scale.set(0.85, 1.25, 0.85);
        }
      } else if (th.cool <= 0) { th.st = 'crouch'; th.t = 0.36 * ez.wind; if (dp < 12) g.events.push({ type: 'windup', x: th.x, y: th.y + 0.5, z: th.z }); }
    }
  } else if (kind === 'roller') {
    const sh = u.shell;
    if (th.st === 'rest') {
      u.face.visible = true; if (u.legs) for (const l of u.legs) l.visible = true;
      sh.rotation.z = Math.sin(g.time * 2 + th.hx) * 0.06; th.y = g0;
      th.heading += angDiff(Math.atan2(dxp, dzp), th.heading) * Math.min(1, dt * 2);
      if (th.t <= 0 && can && dp < 13 && dp > 2) { th.st = 'spin'; th.t = 0.75 * ez.wind; g.events.push({ type: 'roll', x: th.x, y: th.y + 0.6, z: th.z }); }
    } else if (th.st === 'spin') {
      // tucks in and spins on the spot: the wind-up
      u.face.visible = false; if (u.legs) for (const l of u.legs) l.visible = false;
      sh.rotation.x += dt * 22; th.heading += angDiff(Math.atan2(dxp, dzp), th.heading) * Math.min(1, dt * 5);
      th.mesh.position.y = g0 + Math.abs(Math.sin(g.time * 30)) * 0.05;
      if (th.t <= 0) { th.st = 'roll'; th.t = 2.2; }
    } else {
      const sp = d.speed * (g.settings.cozy ? 0.82 : 1);
      sh.rotation.x += dt * sp / 0.58;
      const ok = moveOn(g, th, th.x + Math.sin(th.heading) * sp * dt, th.z + Math.cos(th.heading) * sp * dt);
      th.y += (g.gy(th.x, th.z, th.y + 0.5) - th.y) * Math.min(1, dt * 20);
      const stop = ok !== true || th.t <= 0 || Math.hypot(th.x - th.hx, th.z - th.hz) > th.patrol + 12;
      if (alive && dp < th.r + 0.5 && Math.abs(player.y - th.y) < 1.2 && !player.charging) { g.hurt(player, th.x, th.z, 9); th.st = 'rest'; th.t = 2.4 * ez.rec; }
      else if (stop) { th.st = 'rest'; th.t = 2.4 * ez.rec; if (ok !== true) g.events.push({ type: 'clink', x: th.x, y: th.y + 0.6, z: th.z }); }
    }
  } else if (kind === 'totem') {
    th.cool -= dt; th.y = g0;
    th.heading += angDiff(Math.atan2(dxp, dzp), th.heading) * Math.min(1, dt * 2.5);
    if (th.st === 'wind') {
      const k = 1 - Math.max(0, th.t) / (0.75 * ez.wind);
      u.arm.rotation.x = -k * 2.4; u.body.rotation.x = -k * 0.12;
      if (th.t <= 0) {
        // lob a pinecone at where the player is standing; the landing spot is marked
        const T = 1.15, G = 18, y0 = th.y + 1.9, ty = g.gy(px, pz, player.y + 0.6);
        const b = { x: th.x, y: y0, z: th.z, life: T + 0.4, mesh: Props.makeBolt(), g: G, blast: 1.25, vx: dxp / T, vz: dzp / T, vy: (ty - y0 + 0.5 * G * T * T) / T, warn: Props.makeWarnRing(), wt: T, w0: T };
        b.mesh.material = b.mesh.material.clone(); b.mesh.material.color.setHex(0x8a5a2c); b.mesh.scale.setScalar(1.4);
        b.warn.position.set(px, ty, pz); g.group.add(b.mesh, b.warn); g.bolts.push(b);
        g.events.push({ type: 'toss', x: th.x, y: y0, z: th.z });
        th.st = 'roam'; th.cool = 2.5 * ez.rec;
      }
    } else {
      u.arm.rotation.x += (0 - u.arm.rotation.x) * Math.min(1, dt * 6); u.body.rotation.x *= 0.9;
      if (th.cool <= 0 && can && dp > 4 && dp < 17) { th.st = 'wind'; th.t = 0.75 * ez.wind; g.events.push({ type: 'windup', x: th.x, y: th.y + 1.5, z: th.z }); }
    }
  } else if (kind === 'diver') {
    th.ang += dt * 0.7;
    const f = Math.sin(g.time * (th.st === 'stuck' ? 5 : 15)) * (th.st === 'stuck' ? 0.25 : 0.75); u.wl.rotation.z = f; u.wr.rotation.z = -f;
    const fly = (tx, ty, tz, rate) => { th.x += (tx - th.x) * Math.min(1, dt * rate); th.y += (ty - th.y) * Math.min(1, dt * rate); th.z += (tz - th.z) * Math.min(1, dt * rate); };
    th.mesh.rotation.x = 0;
    if (th.st === 'circle') {
      const cx = th.hx + Math.cos(th.ang) * 3, cz = th.hz + Math.sin(th.ang) * 3;
      th.heading = Math.atan2(cx - th.x, cz - th.z); fly(cx, th.hy + Math.sin(g.time * 2) * 0.3, cz, 2); th.cool -= dt;
      if (th.cool <= 0 && can && Math.hypot(px - th.hx, pz - th.hz) < 13) {
        th.st = 'mark'; th.t = 1.05 * ez.wind; th.tx = px; th.tz = pz; th.ty = g.gy(px, pz, player.y + 0.6);
        th.warn = Props.makeWarnRing(); th.warn.position.set(th.tx, th.ty, th.tz); g.group.add(th.warn);
        g.events.push({ type: 'dive', x: th.x, y: th.y, z: th.z });
      }
    } else if (th.st === 'mark') {
      th.heading = Math.atan2(th.tx - th.x, th.tz - th.z); fly(th.tx, th.hy, th.tz, 3.5);
      th.warn.userData.set(1 - Math.max(0, th.t) / (1.05 * ez.wind), g.time);
      if (th.t <= 0) { th.st = 'dive'; th.t = 0.4; th.sx = th.x; th.sy = th.y; th.sz = th.z; }
    } else if (th.st === 'dive') {
      const k = 1 - Math.max(0, th.t) / 0.4, e = k * k;
      th.x = th.sx + (th.tx - th.sx) * e; th.y = th.sy + (th.ty + 0.15 - th.sy) * e; th.z = th.sz + (th.tz - th.sz) * e; th.mesh.rotation.x = 1.1;
      if (th.t <= 0) {
        if (alive && Math.hypot(px - th.tx, pz - th.tz) < 1.3 && Math.abs(player.y - th.ty) < 1.5 && !player.charging) g.hurt(player, th.tx, th.tz, 7);
        g.group.remove(th.warn); th.warn = null; th.st = 'stuck'; th.t = 1.8 * ez.rec; g.events.push({ type: 'land', impact: 8, x: th.x, y: th.y, z: th.z });
      }
    } else if (th.st === 'stuck') { th.mesh.rotation.z = Math.sin(g.time * 12) * 0.1; if (th.t <= 0) { th.st = 'rise'; th.mesh.rotation.z = 0; } }
    else { fly(th.x, th.hy, th.z, 2.2); if (Math.abs(th.y - th.hy) < 0.5) { th.st = 'circle'; th.cool = 2.4 * ez.rec; } }
  } else if (kind === 'burrower') {
    const rise = u.rise, mound = u.mound; th.y = g0;
    if (th.st === 'under') {
      th.up = false; rise.position.y = -1.4; mound.scale.setScalar(1); th.cool -= dt;
      const home = Math.hypot(th.x - th.hx, th.z - th.hz) > th.patrol + 4;
      if (can && dp < 12 && !home && th.cool <= 0) {
        th.heading = Math.atan2(dxp, dzp);
        moveOn(g, th, th.x + Math.sin(th.heading) * d.speed * dt, th.z + Math.cos(th.heading) * d.speed * dt);
        th.digT = (th.digT || 0) - dt; if (th.digT <= 0) { th.digT = 0.5; g.events.push({ type: 'dig', x: th.x, y: th.y, z: th.z }); }
        if (dp < 2.1) { th.st = 'shake'; th.t = 0.6 * ez.wind; g.events.push({ type: 'windup', x: th.x, y: th.y + 0.3, z: th.z }); }
      } else if (home || dp > 16) { const a = Math.atan2(th.hx - th.x, th.hz - th.z); if (Math.hypot(th.x - th.hx, th.z - th.hz) > 1) moveOn(g, th, th.x + Math.sin(a) * d.speed * dt, th.z + Math.cos(a) * d.speed * dt); }
    } else if (th.st === 'shake') { mound.scale.setScalar(1 + Math.abs(Math.sin(g.time * 28)) * 0.25); if (th.t <= 0) { th.st = 'pop'; th.t = 0.22; } }
    else if (th.st === 'pop') {
      rise.position.y = -1.4 * Math.max(0, th.t) / 0.22; mound.scale.setScalar(1);
      if (th.t <= 0) { rise.position.y = 0; th.up = true; if (alive && dp < 1.5 && Math.abs(player.y - th.y) < 1.2 && !player.charging) g.hurt(player, th.x, th.z, 7); th.st = 'up'; th.t = 2.0 * ez.rec; g.events.push({ type: 'spring', x: th.x, y: th.y, z: th.z, quiet: true }); }
    } else if (th.st === 'up') { th.heading += angDiff(Math.atan2(dxp, dzp), th.heading) * Math.min(1, dt * 4); rise.position.y = Math.abs(Math.sin(g.time * 6)) * 0.05; if (th.t <= 0) { th.st = 'down'; th.t = 0.3; } }
    else { rise.position.y = -1.4 * (1 - Math.max(0, th.t) / 0.3); if (th.t <= 0) { th.st = 'under'; th.up = false; th.cool = 1.6 * ez.rec; } }
  } else {
    // ---- walkers: stroller, shield, spiked, brute, thief
    th.timer -= dt;
    const isThief = kind === 'thief', body = u.body, heavy = kind === 'brute' || kind === 'knight';
    let sp = 0, lean = 0, sq = 1;
    // the masked bandit skips aside when Cinder comes at it horns first
    if (kind === 'masker' && player.charging && dp < 6 && th.st === 'roam' && th.hitCool <= 0) { const side = (dxp * Math.cos(player.yaw) - dzp * Math.sin(player.yaw)) > 0 ? 1 : -1; moveOn(g, th, th.x + Math.cos(player.yaw) * side * 9 * dt, th.z - Math.sin(player.yaw) * side * 9 * dt); }
    if (th.st === 'windup') {
      // rear back, squash down: this is the telegraph
      th.heading += angDiff(Math.atan2(dxp, dzp), th.heading) * Math.min(1, dt * 6); lean = -0.32; sq = 0.78;
      if (th.t <= 0) { th.st = 'lunge'; th.t = heavy ? 0.42 : 0.33; }
    } else if (th.st === 'lunge') {
      sp = heavy ? 7.5 : 8.5; lean = 0.3; sq = 1.12;
      hurtAt(th.r + 0.5, heavy ? 9 : 7);
      if (th.t <= 0) { th.st = 'recover'; th.t = (heavy ? 1.3 : 0.95) * ez.rec; }
    } else if (th.st === 'recover') {
      lean = Math.sin(g.time * 14) * 0.08; if (th.t <= 0) th.st = 'roam';
    } else {
      const chase = !isThief && can && dp < 9, flee = isThief && dp < 12 && alive;
      if (chase) {
        th.heading += angDiff(Math.atan2(dxp, dzp), th.heading) * Math.min(1, dt * 4);
        if (dp < th.r + 2.7) { th.st = 'windup'; th.t = (heavy ? 0.8 : 0.5) * ez.wind; g.events.push({ type: 'windup', x: th.x, y: th.y + 0.6, z: th.z }); }
      } else if (flee) th.heading += angDiff(Math.atan2(-dxp, -dzp), th.heading) * Math.min(1, dt * 6);
      else if (th.timer <= 0) { th.timer = rnd(1.5, 3.5); th.heading = Math.random() * TAU; }
      if (!chase && Math.hypot(th.x - th.hx, th.z - th.hz) > th.patrol) {
        const home = Math.atan2(th.hx - th.x, th.hz - th.z);
        if (flee) th.heading += angDiff(home, th.heading) * Math.min(1, dt * 2.5); else th.heading = home;
      }
      sp = th.stun > 0 || th.st === 'windup' ? 0 : d.speed * (chase ? 1.25 : flee ? 1.1 : isThief ? 0.5 : 0.7);
    }
    if (sp > 0) { const ok = moveOn(g, th, th.x + Math.sin(th.heading) * sp * dt, th.z + Math.cos(th.heading) * sp * dt); if (ok === false) { if (th.st === 'lunge') th.t = 0; else { th.heading += Math.PI * rnd(0.6, 1.2); th.timer = 1; } } }
    th.y += (g.gy(th.x, th.z, th.y + 0.5) - th.y) * Math.min(1, dt * 20);
    body.rotation.x += (lean - body.rotation.x) * Math.min(1, dt * 14);
    body.scale.y += (sq - body.scale.y) * Math.min(1, dt * 14); body.scale.x = body.scale.z = 1 + (1 - body.scale.y) * 0.6;
    if (u.legs) { const sw = Math.sin(g.time * (sp > 0.1 ? 9 : 0)) * 0.12; u.legs[0].position.z = 0.1 + sw; u.legs[1].position.z = 0.1 - sw; }
    body.position.y = Math.abs(Math.sin(g.time * 9 + th.x)) * (sp > 0.1 ? 0.06 : 0);
  }
  if (kind !== 'roller' || th.st !== 'spin') th.mesh.position.set(th.x, th.y, th.z); else { th.mesh.position.x = th.x; th.mesh.position.z = th.z; }
  th.mesh.rotation.y = th.heading;
}
