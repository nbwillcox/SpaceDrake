// Game rules that do not need a renderer (pure, unit-tested): materials and verbs, trigger groups, missions.
//
// The one rule the player learns in the first two minutes and can rely on everywhere:
//   WOOD BURNS (flame).  METAL GETS CHARGED (charge).

export const MATERIAL = {
  // breakables
  crate: 'wood', barrel: 'wood', hay: 'wood', keg: 'wood', steelcrate: 'metal', ironchest: 'metal', vase: 'clay', chest: 'treasure',
  // blockers (barrier.by picks the material: flame -> wood, charge -> metal, blast -> stone)
  plank: 'wood', thicket: 'wood', wooddoor: 'wood', logdam: 'wood', grate: 'metal', irondoor: 'metal', rubble: 'stone', gate: 'gate',
  // triggers and set pieces
  rope: 'wood', fuse: 'wood', bramble: 'wood', lever: 'metal', bell: 'metal', cage: 'metal', vane: 'metal', mirror: 'metal', pot: 'metal',
};
export const BARRIER_MAT = { flame: 'wood', charge: 'metal', blast: 'stone' };
// enemies wear their material: armour and shells are metal, bark masks and thorns are wood
export const ENEMY_MAT = { shield: 'metal', roller: 'metal', knight: 'metal', spiked: 'wood', totem: 'wood', masker: 'wood' };

export const BURN_TIME = 1.0;   // seconds from catching fire to collapse

// What happens when a verb ('flame' | 'charge' | 'blast') meets a material.
//   burn   wood catches fire, chars, collapses after BURN_TIME
//   smash  metal breaks open or activates at once
//   thud   wrong verb on wood: charge bounces off
//   glance wrong verb on metal: flame makes it glow and slides off
//   break  clay shatters to anything
//   open   treasure chests open to anything (and to a touch)
//   blast  stone only yields to a powder keg
//   none   nothing happens
export function strike(material, verb) {
  if (verb === 'blast') return material === 'gate' ? 'none' : 'blast';
  switch (material) {
    case 'wood': return verb === 'flame' ? 'burn' : 'thud';
    case 'metal': return verb === 'charge' ? 'smash' : 'glance';
    case 'clay': return 'break';
    case 'treasure': return 'open';
    case 'stone': return 'heavy';
    case 'gate': return 'chained';
    default: return 'none';
  }
}
export const isWrong = (outcome) => outcome === 'thud' || outcome === 'glance' || outcome === 'heavy' || outcome === 'chained';

// Friendly hint for a wrong verb. `seen` counts how often each has been shown (kept in the save); after 3 the game stays quiet.
export const HINTS = {
  thud: 'Wood! Charging just bumps it. Burn it with your flame.',
  glance: 'Metal! Fire slides off. Charge into it.',
  heavy: 'Solid rock. Only a powder keg will shift that.',
  chained: 'This gate opens from somewhere else. Follow the glowing trail.',
};
export function hintFor(outcome, seen, max = 3) {
  if (!HINTS[outcome]) return null;
  const n = (seen[outcome] || 0);
  if (n >= max) return null;
  seen[outcome] = n + 1;
  return HINTS[outcome];
}

// An enemy meets a verb. state: { rolling, facing (dot of the charge direction with the enemy's heading, 1 = from behind, -1 = head on) }
//   kill | hurt (multi-hit) | block (wrong verb: no damage either way) | bounce (charging a shell head-on) | prick (charging thorns hurts Cinder)
export function hitEnemy(kind, verb, st = {}) {
  const mat = ENEMY_MAT[kind];
  if (kind === 'roller') {
    if (verb === 'flame') return 'block';
    return st.rolling && st.facing < -0.5 ? 'bounce' : 'kill';   // side-on or from behind, or while it rests
  }
  if (kind === 'knight') return verb === 'charge' ? 'hurt' : 'block';
  if (mat === 'metal') return verb === 'charge' ? 'kill' : 'block';
  if (kind === 'spiked') return verb === 'flame' ? 'kill' : 'prick';
  if (mat === 'wood') return verb === 'flame' ? 'kill' : 'block';
  if (kind === 'brute') return 'hurt';
  if (kind === 'burrower') return st.up ? 'kill' : 'block';
  if (kind === 'diver') return st.low ? 'kill' : 'block';
  return 'kill';
}

// ---- trigger groups: several triggers (braziers, levers, ropes, bells) open everything that waits on the group
export class Groups {
  constructor() { this.g = {}; }
  _get(id) { return this.g[id] || (this.g[id] = { id, triggers: [], targets: [], fired: false }); }
  addTrigger(id, t) { this._get(id).triggers.push(t); }
  addTarget(id, t) { this._get(id).targets.push(t); }
  // a trigger was set off. Returns { lit, total, done (this call completed the group), targets }
  fire(id, trig) {
    const G = this._get(id);
    if (trig) trig.on = true;
    const lit = G.triggers.filter((t) => t.on).length, total = G.triggers.length;
    const done = !G.fired && lit >= total;
    if (done) G.fired = true;
    return { lit, total, done, targets: done ? G.targets : [], group: G };
  }
  // problems a level author must fix: triggers that open nothing, targets nothing can open
  lint() {
    const out = [];
    for (const G of Object.values(this.g)) {
      if (G.triggers.length && !G.targets.length) out.push(`group ${G.id}: ${G.triggers.length} trigger(s) open nothing`);
      if (!G.triggers.length && G.targets.length) out.push(`group ${G.id}: ${G.targets.length} target(s) with no trigger`);
    }
    return out;
  }
}

// ---- side missions. No mission can be failed for good: a miss resets it and it can be started again at once.
// def: { id, kind, title, goal, total, time? }
// kinds: beacons bells camp collect herd rings chase return arena race reach
export class Mission {
  constructor(def, done = false) {
    this.def = def; this.id = def.id; this.kind = def.kind; this.title = def.title; this.goal = def.goal;
    this.total = def.total || 1; this.count = 0; this.time = 0; this.tries = 0;
    this.state = done ? 'done' : 'idle'; this.wasDone = done; this.events = [];
  }
  get active() { return this.state === 'active'; }
  get done() { return this.state === 'done'; }
  get timed() { return !!this.def.time; }
  start() { if (this.state !== 'idle') return false; this.state = 'active'; this.count = 0; this.time = this.def.time || 0; this.tries++; this.events.push({ type: 'start' }); return true; }
  // progress by n; missions that are simply "do N things" start themselves on the first one
  add(n = 1) {
    if (this.state === 'done') return false;
    if (this.state === 'idle') { if (this.def.needStart) return false; this.start(); }
    this.count = Math.min(this.total, this.count + n);
    this.events.push({ type: 'progress', count: this.count, total: this.total });
    if (this.count >= this.total) this.complete();
    return true;
  }
  set(n) { if (this.state !== 'active' || n === this.count) return; this.count = Math.max(0, Math.min(this.total, n)); this.events.push({ type: 'progress', count: this.count, total: this.total }); if (this.count >= this.total) this.complete(); }
  complete() { if (this.state === 'done') return; this.state = 'done'; this.events.push({ type: 'done' }); }
  // a miss (time ran out, the rival won): back to idle, ready to go again
  miss(why = 'time') { if (this.state !== 'active') return; this.state = 'idle'; this.count = 0; this.events.push({ type: 'miss', why }); }
  tick(dt) { if (this.state === 'active' && this.timed) { this.time -= dt; if (this.time <= 0) { this.time = 0; this.miss('time'); } } }
  label() { return this.total > 1 ? `${this.count} / ${this.total}` : (this.state === 'done' ? 'done' : ''); }
  drain() { const e = this.events; this.events = []; return e; }
}

// ---- gem checksum: a level's saved "collected gem" indices only mean something for the layout they were saved against
export function gemRev(gems) {
  let h = 2166136261 >>> 0;
  for (const g of gems) { for (const v of [Math.round(g.x * 4), Math.round(g.z * 4), g.v | 0]) { h ^= v & 0xffff; h = Math.imul(h, 16777619) >>> 0; } }
  return (h ^ gems.length) >>> 0;
}

// ---- milestone rewards for the lost dragons
export const DRAGON_MILESTONES = [
  { at: 10, id: 'ember', label: 'Ember colours and a blue flame' },
  { at: 20, id: 'frost', label: 'Frost colours and a violet flame' },
  { at: 30, id: 'royal', label: 'Royal colours, a golden flame, and the way to Dragonroost' },
];
export function milestonesReached(n) { return DRAGON_MILESTONES.filter((m) => n >= m.at); }
export function newMilestone(before, after) { return DRAGON_MILESTONES.find((m) => before < m.at && after >= m.at) || null; }
