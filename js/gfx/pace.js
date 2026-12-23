// Decides when the picture should give up pixels or detail for speed. Pure logic (no page, no renderer), driven by
// tests/pace.test.js. Some screens and browsers only draw 30 times a second (30 Hz TVs, battery savers): that is not
// a slow graphics card, and turning the graphics down would not make it any faster.
// The time between two frames, in seconds. A browser stamps a frame with the moment it was due, and after a long pause (a level
// loading) that moment can lie before the time we last looked: seconds of negative time, which threw Cinder's wings and tail
// about and held the game still until it was made up. Time only ever runs forward here.
export class Clock {
  constructor(now = 0) { this.last = now; }
  set(now) { this.last = now; }
  tick(now) { const dt = Math.max(0, now - this.last) / 1000; this.last = Math.max(this.last, now); return dt; }
}

export class Pace {
  constructor() { this.ms = 16; this.own = 16.7; this.seen = []; this.slowT = this.fastT = this.okT = 0; this.from = 0; this.cut = false; this.ceil = 9; this.up = 99; this.rich = 0; this.tries = 0; this.last = 0.02; this.hold = 0; }
  // nothing is being drawn (title screen): the time between frames is the display's own pace
  rest(dt) {
    if (dt > 0.25 || dt <= 0) return;
    this.seen.push(dt * 1000); if (this.seen.length > 31) this.seen.shift();
    if (this.seen.length >= 15) this.own = Math.min(45, [...this.seen].sort((a, b) => a - b)[this.seen.length >> 1]);
  }
  // a level has just opened: the first moments are for shaders and pictures still on their way to the card
  settle(s = 1.5) { this.hold = s; this.last = 0.02; }
  // one drawn frame. pr: how many of the pixels are drawn (0..1), between min and max. auto: may the level change too? Returns null,
  // { pr }, 'down' (one graphics level lower), 'keep' (the lower level helped, remember it) or 'undo' (it did not help, go back up)
  // higher: the card test says a level above this one should run well. 'up' tries it, after half a minute with time to spare
  tick(dt, pr, max, auto, lowest, min, higher = false) {
    if (dt > 3 || dt <= 0) return null;   // the window was away; anything shorter is a frame, however slow
    const real = Math.min(dt, 1); dt = Math.min(real, Math.max(0.025, this.last * 1.7)); this.last = real; if (this.hold > 0) { this.hold -= real; return null; }   // one long frame is a hitch, several in a row are a slow card
    this.up += dt; const low = pr <= min + 0.001, goal = Math.max(17, this.own * 1.05);
    this.ms += (dt * 1000 - this.ms) * Math.min(0.5, Math.max(0.06, dt * 3));
    const slow = this.ms > Math.max(21.5, this.own * 1.3), bad = this.ms > Math.max(34, this.own * 1.9);
    if (slow) { this.slowT += dt; this.fastT = this.okT = 0; }
    else { this.slowT = 0; this.okT += dt; this.fastT = this.ms < Math.max(17.6, this.own * 1.06) ? this.fastT + dt : 0; }
    if (this.okT > 3 && this.from) { const c = this.cut; this.from = 0; this.cut = false; if (c) return 'keep'; }
    const wait = bad ? 0.5 : 1.2;
    if (this.slowT > wait && !this.from) this.from = this.ms;
    if (auto && low && this.slowT > (bad ? 1.2 : 3)) {
      if (!lowest) { this.cut = true; this.again(); return 'down'; }
      if (this.cut && this.slowT > 3) {
        const helped = this.ms < this.from * 0.88; this.cut = false; this.from = 0;
        if (helped) return 'keep';
        this.own = Math.min(200, this.ms); this.again(); return 'undo';
      }
    }
    // the slower the frames, the bigger the step
    if (this.slowT > wait && !low) { if (this.up < 8) this.ceil = pr - 0.06; const k = Math.min(0.92, Math.max(0.6, Math.sqrt(goal / this.ms))); this.again(); return { pr: Math.max(min, pr * k) }; }
    // room to spare: give pixels back, but never again up to a size that proved too slow
    const top = Math.min(max, Math.max(this.ceil, min)); if (this.fastT > 5 && pr < top - 0.001) { this.fastT = this.up = 0; return { pr: Math.min(top, pr + 0.08) }; }
    this.rich = higher && auto && !slow && pr >= top - 0.001 && this.ms < Math.max(17.6, this.own * 1.06) ? this.rich + dt : 0;
    if (this.rich > 25 && this.tries < 2) { this.tries++; this.rich = 0; this.ceil = 9; this.cut = true; this.from = 1e9; this.again(); return 'up'; }
    return pr > max + 0.01 ? { pr: max } : null;
  }
  again() { this.slowT = 0; this.ms = 18; }
}
