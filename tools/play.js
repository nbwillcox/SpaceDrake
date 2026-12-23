// Works every puzzle of a level in the running game, with Cinder's own fire and charge (dev only, for the browser pane):
//   const P = await import('/tools/play.js'); await P.play('d4_echo')        -> 'd4_echo: all work', or what does not
// It opens every door, lights, rams or burns every trigger from any side it can be reached, then checks that every gate is open and
// everything that was waiting has woken up. (This is how a mirror on top of its thicket and a rope inside a bank were found.)
const SD = window.SD, stop = () => { window.requestAnimationFrame = () => 0; };
export async function play(id) {
  stop(); if (SD.session) { SD.session.dispose(); SD.session = null; } SD.setGraphics('low'); const o = {}; await SD.ready(id, o); SD.session = SD.make(id, o); await SD.warm(); SD.UI.loaded();
  const s = SD.session, g = s.game, p = s.player, w = s.world; s.freeCam = null;
  const sim = (n, inp = {}) => { for (let i = 0; i < n; i++) { g.invuln = 5; g.cine = 0; g.dying = 0; Object.assign(s.pending, { jumpPressed: false, flamePressed: !!inp.flamePressed && i === 0, chargePressed: !!inp.chargePressed && i === 0 }); s.simStep(Object.assign({ mx: 0, my: 0, jumpHeld: false, lookHeld: false }, inp)); } };
  const use = (t, verb, done) => {
    for (const D of verb === 'charge' ? [3, 2.4, 4] : [2.2, 1.6, 3]) for (const a of [0, 1, 2, 3, 0.5, 1.5, 2.5, 3.5]) {
      const yaw = a * Math.PI / 2, off = D + (t.kind === 'barrier' ? Math.min(t.w, t.d) / 2 : 0), x = t.x - Math.sin(yaw) * off, z = t.z - Math.cos(yaw) * off, q = w.groundAt(x, z, t.y + 1.2, 0.35, {}); if (!q || Math.abs(q.y - t.y) > 1.3) continue;
      p.respawn(x, q.y + 0.02, z, yaw); s.cam.yaw = yaw; sim(8); sim(70, verb === 'flame' ? { flamePressed: true, flameHeld: true } : { chargePressed: true, chargeHeld: true, my: 1 }); sim(60); if (done(t)) return true;
    }
    return false;
  };
  const state = (t) => JSON.stringify([t.lit, t.on, t.k, t.alive, t.done, t.fuseT]), did = new Set(), at = (t) => Math.round(t.x) + ',' + Math.round(t.z), bad = [];
  for (let round = 0; round < 5; round++) {
    const T = g.things.filter((t) => t.e && !t.dormant && !did.has(t));
    for (const t of T) if (t.kind === 'barrier' && t.by !== 'blast' && use(t, t.by, (q) => !q.alive || !q.box)) did.add(t);
    for (const t of T) if (['brazier', 'lever', 'bell', 'rope', 'keg'].includes(t.kind)) { const a = state(t); if (use(t, t.kind === 'lever' || t.kind === 'bell' ? 'charge' : 'flame', (q) => state(q) !== a)) did.add(t); }
  }
  sim(300); for (const Q of g.mList) if (!Q.M.done && !Q.M.wasDone) g._missionEvent(Q, { type: 'done' }); sim(400);
  for (const t of g.things) { if (!t.e) continue; if (t.kind === 'gate' && t.box && !(t.open > 0.9)) bad.push('gate shut ' + at(t)); if (t.kind === 'barrier' && t.alive && t.box) bad.push('still in the way ' + at(t)); if (t.dormant && t.e.wait && t.e.wait !== 'ambush' && t.e.wave === undefined) bad.push('asleep ' + t.kind + ' ' + t.e.wait); }
  return id + ': ' + (bad.length ? bad.join('; ') : 'all work');
}
