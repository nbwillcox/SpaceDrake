// WebAudio: synthesized effects, the sustained flame and charge voices, and the composed score.
// No samples, nothing to license. Everything is built on an Engine bound to one AudioContext, so the same
// code renders offline (OfflineAudioContext) for tests and for the audition page.
import { TUNES, JINGLES } from './tunes.js';
import { Sequencer, makeKit, parseLine, degMidi, compile, consonance } from './music.js';

const vol = { master: 0.8, sfx: 0.8, music: 0.5 };
const MUSIC_TRIM = 0.62; // music sits under the effects at equal slider values

// small deterministic PRNG so the crackle and control buffers are the same on every run
function prng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export class Engine {
  constructor(ctx, live = false) {
    this.ctx = ctx; this.live = live;
    const sr = ctx.sampleRate, r = prng(90210);
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.2;
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    this.G = G;
    this.master = G(1, lim); lim.connect(ctx.destination);
    this.sfxBus = G(1, this.master);
    this.mus = G(MUSIC_TRIM, this.master);       // music volume
    this.duckG = G(1, this.mus);                  // dips under jingles
    this.musIn = G(1, this.duckG);                // every track and the reverb feed this
    // noise
    this.noiseBuf = ctx.createBuffer(1, Math.floor(sr * 2), sr);
    { const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; }
    // reverb: a short generated room
    const len = Math.floor(sr * 1.7), ir = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len, n = (r() * 2 - 1) * Math.pow(1 - k, 2.6); lp += (n - lp) * (0.75 - k * 0.5); d[i] = lp * (i < sr * 0.012 ? i / (sr * 0.012) : 1); } }
    this.conv = ctx.createConvolver(); this.conv.buffer = ir;
    this.revIn = G(1, this.conv); this.conv.connect(G(0.55, this.musIn));
    this.sfxRev = G(0.2, this.conv);
    // slow random control signals (smoothed noise at a low sample rate), two lengths so they never line up
    this.slowA = this._slow(7.3, 4.5, r); this.slowB = this._slow(5.9, 2.2, r);
    this.crackBuf = this._crackle(5.3, 8, r); this.burnBuf = this._crackle(1.4, 55, r);
    this.jKit = makeKit(this, G(1, this.sfxBus));
    this.sKit = makeKit(this, G(1, this.sfxBus));
    this._flame(); this._charge();
    this.seq = null;
  }

  _slow(secs, hz, r) {
    const sr = 3000, n = Math.floor(sr * secs), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    const pts = Math.max(4, Math.round(secs * hz)), v = []; for (let i = 0; i < pts; i++) v.push(r() * 2 - 1);
    for (let i = 0; i < n; i++) { const f = (i / n) * pts, a = Math.floor(f) % pts, c = (a + 1) % pts, t = f - Math.floor(f), s = t * t * (3 - 2 * t); d[i] = v[a] + (v[c] - v[a]) * s; }
    return b;
  }
  // tiny irregular snaps: Poisson gaps, random loudness, 1.5-6 ms each. Never periodic.
  _crackle(secs, rate, r) {
    const sr = this.ctx.sampleRate, b = this.ctx.createBuffer(1, Math.floor(sr * secs), sr), d = b.getChannelData(0);
    let t = 0.01;
    for (;;) {
      t += -Math.log(1 - r() * 0.999) / rate; if (t >= secs - 0.02) break;
      const a = Math.pow(r(), 2.4) * 0.95 + 0.05, len = Math.floor((0.0015 + r() * 0.0045) * sr), i0 = Math.floor(t * sr);
      for (let i = 0; i < len; i++) d[i0 + i] += (r() * 2 - 1) * a * Math.exp(-i / (len * 0.28));
    }
    return b;
  }
  _loop(buf, rate = 1, off = 0) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, off % buf.duration); return s; }
  _biq(type, f, q = 0.7) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

  // ---- the fire breath: one voice, always wired, silent until asked for
  _flame() {
    const G = this.G, v = this.flameV = { on: false, lastIgn: -9, out: G(0, this.sfxBus) };
    const mA = this._loop(this.slowA), mB = this._loop(this.slowB, 1, 1.7);
    // body: a low, steady roar
    const lp = this._biq('lowpass', 250, 0.6), gb = G(0.85, v.out); this._loop(this.noiseBuf, 0.7, 0.3).connect(lp); lp.connect(gb);
    mB.connect(G(60)).connect(lp.frequency); mB.connect(G(0.2)).connect(gb.gain);
    // turbulence: mid band whose pitch and level wander
    const bp = this._biq('bandpass', 640, 0.7), gt = G(0.46, v.out); this._loop(this.noiseBuf, 1.13, 1.1).connect(bp); bp.connect(gt);
    mA.connect(G(250)).connect(bp.frequency); mA.connect(G(0.2)).connect(gt.gain);
    // air
    const hp = this._biq('highpass', 2700), gh = G(0.04, v.out); this._loop(this.noiseBuf, 0.93, 0.77).connect(hp); hp.connect(gh);
    mB.connect(G(0.018)).connect(gh.gain);
    // crackle: very quiet, never regular
    const cb = this._biq('bandpass', 2300, 0.8), gc = G(0.085, v.out); this._loop(this.crackBuf, 1, 0.4).connect(cb); cb.connect(gc);
  }
  flameOn(t = this.ctx.currentTime) {
    const v = this.flameV; if (v.on) return; v.on = true;
    const g = v.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.72, t, 0.03);
    if (t - v.lastIgn > 0.2) { v.lastIgn = t; this.ignite(t); }
  }
  flameOff(t = this.ctx.currentTime) {
    const v = this.flameV; if (!v.on) return; v.on = false;
    const g = v.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.075); // about a quarter second to silence
  }
  // ignition: a soft, fast "whoomph"
  ignite(t) {
    this.noise(t, 0.26, 0.36, { type: 'lowpass', f: 950, to: 190, attack: 0.014 });
    this.tone(96, t, 0.2, 'sine', 0.24, { to: 52, attack: 0.012, release: 0.14 });
    this.noise(t, 0.12, 0.09, { type: 'bandpass', f: 1500, to: 800, q: 0.6, attack: 0.02 });
  }

  // ---- the charge: wind and a low rumble while the button is held
  _charge() {
    const G = this.G, v = this.chargeV = { on: false, out: G(0, this.sfxBus) }, c = this.ctx;
    const bp = this._biq('bandpass', 950, 0.9), gw = G(0.2, v.out); this._loop(this.noiseBuf, 1.21, 0.9).connect(bp); bp.connect(gw);
    const m = this._loop(this.slowA, 1.9, 3.1); m.connect(G(300)).connect(bp.frequency); m.connect(G(0.07)).connect(gw.gain);
    const lp = this._biq('lowpass', 210, 0.8), gr = G(0.14, v.out); lp.connect(gr);
    for (const f of [58, 87.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.start(0); o.connect(lp); }
    this._loop(this.noiseBuf, 0.5, 0.2).connect(G(0.6, lp));
  }
  chargeOn(t = this.ctx.currentTime) { const v = this.chargeV; if (v.on) return; v.on = true; const g = v.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.04); }
  chargeOff(t = this.ctx.currentTime) { const v = this.chargeV; if (!v.on) return; v.on = false; const g = v.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.045); }

  // ---- one-shot building blocks
  tone(f, t, dur, type = 'sine', g = 0.2, o = {}) {
    const c = this.ctx, osc = c.createOscillator(), gn = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    if (o.detune) osc.detune.value = o.detune;
    const a = o.attack === undefined ? 0.005 : o.attack, r = o.release === undefined ? 0.06 : o.release;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + a);
    if (o.decay) gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    else { gn.gain.setValueAtTime(g, t + Math.max(a, dur - r)); gn.gain.linearRampToValueAtTime(0.0001, t + dur); }
    let node = osc;
    if (o.lp) { const f2 = this._biq('lowpass', o.lp); osc.connect(f2); node = f2; }
    node.connect(gn); gn.connect(o.bus || this.sfxBus); if (o.rev) gn.connect(this.sfxRev);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  noise(t, dur, g = 0.2, o = {}) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = o.buf || this.noiseBuf; src.loop = true;
    const f = this._biq(o.type || 'bandpass', o.f || 1200, o.q || 0.8); f.frequency.setValueAtTime(o.f || 1200, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.to), t + dur);
    const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + (o.attack || 0.004));
    if (o.hold) { gn.gain.setValueAtTime(g, t + dur * o.hold); gn.gain.linearRampToValueAtTime(0.0001, t + dur); } else gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(gn); gn.connect(o.bus || this.sfxBus); if (o.rev) gn.connect(this.sfxRev);
    src.start(t, (t * 3.7 + (o.off || 0)) % (src.buffer.duration * 0.9)); src.stop(t + dur + 0.05);
  }
  // struck metal: inharmonic partials that ring, a bright hit and a low thump
  metal(t, f0, g, ring = 0.9, o = {}) {
    for (const [r, a, k] of [[1, 1, 1], [2.76, 0.6, 0.7], [5.4, 0.36, 0.45], [8.93, 0.2, 0.28], [1.51, 0.3, 0.8]]) this.tone(f0 * r, t, ring * k, 'sine', g * a * 0.5, { attack: 0.001, decay: true, rev: true });
    this.noise(t, 0.05, g * 0.55, { type: 'highpass', f: 3000, attack: 0.001 });
    if (!o.light) { this.tone(78, t, 0.22, 'sine', g * 0.9, { to: 40, attack: 0.002, decay: true }); this.noise(t, 0.12, g * 0.5, { type: 'lowpass', f: 420, attack: 0.002 }); }
  }
  // knocked wood: a few short resonant knocks at uneven times
  wood(t, g, n = 1, spread = 0) {
    const r = prng(Math.floor(t * 1000) + 17);
    for (let i = 0; i < n; i++) { const tt = t + (i ? r() * spread : 0), f = 260 + r() * 520; this.noise(tt, 0.05 + r() * 0.05, g * (0.6 + r() * 0.5), { f, q: 3.5, attack: 0.001 }); this.tone(f * 0.5, tt, 0.07, 'sine', g * 0.35, { to: f * 0.36, attack: 0.001, decay: true }); }
  }

  duck(secs, depth = 0.3, t = this.ctx.currentTime) { const g = this.duckG.gain; g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.04); g.setTargetAtTime(1, t + secs, 0.25); }

  jingle(name, t = this.ctx.currentTime + 0.02) {
    const J = JINGLES[name]; if (!J) return 0;
    const spb = 60 / J.bpm, bars = parseLine(J.line); let end = t, b0 = 0;
    for (const bar of bars) {
      const u = 4 / bar.n * spb * 0.5; // jingle symbols are eighths
      for (const q of bar.ev) { const tt = t + b0 + q.at * u, m = degMidi(J, q.deg, q.acc, q.oct); this.jKit.play(J.inst, tt, m, q.len * u, 0.95); if (J.second) this.jKit.play(J.second, tt, m + 12, q.len * u, 0.55); end = Math.max(end, tt + q.len * u); }
      b0 += bar.n * u;
    }
    if (J.pad) for (const d of J.pad) this.jKit.play('strings', t, degMidi(J, d) - 12, end - t + 0.3, 0.55);
    this.duck(J.duck || 1.5, 0.3, t - 0.02);
    return end - t;
  }

  // ---- music
  play(name, t = this.ctx.currentTime, fadeOut = 0.9, fadeIn = 0.5) {
    const tune = TUNES[name]; if (!tune) return null;
    if (this.seq) this.seq.stop(t, fadeOut);
    this.seq = new Sequencer(this, tune, name); this.seq.start(t + 0.12, fadeIn);
    return this.seq;
  }
  stopMusic(t = this.ctx.currentTime, fade = 0.6) { if (this.seq) { this.seq.stop(t, fade); this.seq = null; } }
}

// ---------------------------------------------------------------- effects table: name -> (engine, time, event)
const SFX = {
  jump: (E, t) => { E.tone(280, t, 0.14, 'sine', 0.2, { to: 640 }); },
  land: (E, t, e) => { const k = Math.min(1, ((e && e.impact) || 6) / 20); E.noise(t, 0.12, 0.12 + k * 0.2, { f: 300, type: 'lowpass' }); E.tone(110, t, 0.12, 'sine', 0.2 + k * 0.2, { to: 50 }); },
  glide: (E, t) => { E.noise(t, 0.22, 0.07, { f: 900, to: 500 }); },
  charge: (E, t) => { E.noise(t, 0.2, 0.22, { f: 500, to: 2200, q: 1.2 }); E.tone(110, t, 0.16, 'sawtooth', 0.1, { to: 260, lp: 800 }); },
  gem: (E, t, e) => { const v = (e && e.v) || 1, base = 880 * Math.pow(2, ({ 1: 0, 2: 2, 5: 4, 10: 7, 25: 12 }[v] || 0) / 12); E.tone(base, t, 0.09, 'triangle', 0.15); E.tone(base * 1.5, t + 0.06, 0.16, 'triangle', 0.13); if (v >= 10) E.tone(base * 2, t + 0.12, 0.3, 'sine', 0.1, { decay: true, rev: true }); },
  chest: (E, t) => { E.tone(220, t, 0.25, 'square', 0.08, { to: 330 }); [523, 659, 784, 1046, 1318].forEach((f, i) => E.tone(f, t + 0.12 + i * 0.07, 0.4, 'triangle', 0.14, { rev: true })); },
  // generic break (clay pots): a bright smash
  break: (E, t) => { E.noise(t, 0.18, 0.28, { f: 2400, to: 700 }); E.noise(t + 0.02, 0.1, 0.16, { type: 'highpass', f: 4000 }); E.tone(520, t, 0.07, 'triangle', 0.08, { to: 260 }); },
  // wood catches fire: a rush of crackle that swells for about a second
  burn: (E, t) => { E.noise(t, 1.15, 0.3, { buf: E.burnBuf, f: 2100, q: 0.6, attack: 0.08, hold: 0.7 }); E.noise(t, 1.1, 0.14, { type: 'lowpass', f: 340, attack: 0.15, hold: 0.6 }); E.noise(t, 0.2, 0.12, { type: 'lowpass', f: 800, to: 250, attack: 0.02 }); },
  // ...then falls apart: clattering planks, a thud, a puff
  collapse: (E, t) => { E.wood(t, 0.34, 5, 0.26); E.tone(84, t + 0.05, 0.22, 'sine', 0.3, { to: 44, decay: true, attack: 0.003 }); E.noise(t + 0.04, 0.4, 0.14, { type: 'lowpass', f: 600, to: 200, attack: 0.03 }); },
  // charging wood: a dull knock that goes nowhere
  thud: (E, t) => { E.wood(t, 0.4, 2, 0.04); E.tone(120, t, 0.14, 'sine', 0.3, { to: 62, decay: true, attack: 0.002 }); },
  // charging metal open: a heavy clang
  clang: (E, t) => { E.metal(t, 196, 0.42, 1.1); E.metal(t + 0.012, 293, 0.16, 0.7, { light: true }); },
  // flame on metal: it only pings and hisses
  tink: (E, t) => { E.metal(t, 1320, 0.07, 0.3, { light: true }); E.noise(t, 0.3, 0.05, { type: 'highpass', f: 5200, attack: 0.03 }); },
  bell: (E, t, e) => { E.metal(t, (e && e.f) || 330, 0.3, 2.2, { light: true }); E.tone(((e && e.f) || 330) * 0.5, t, 1.4, 'sine', 0.12, { decay: true, attack: 0.002, rev: true }); },
  lever: (E, t) => { E.metal(t, 240, 0.2, 0.35); for (let i = 0; i < 4; i++) E.noise(t + 0.08 + i * 0.045 + (i % 2) * 0.012, 0.02, 0.12, { f: 1700 + i * 260, q: 4, attack: 0.001 }); },
  fuse: (E, t) => { E.noise(t, 0.5, 0.07, { type: 'highpass', f: 4200, attack: 0.03, hold: 0.8 }); },
  boom: (E, t) => { E.tone(92, t, 0.7, 'sine', 0.5, { to: 30, decay: true, attack: 0.003 }); E.noise(t, 0.9, 0.5, { type: 'lowpass', f: 900, to: 90, attack: 0.004 }); E.noise(t, 0.2, 0.25, { type: 'highpass', f: 2500, attack: 0.002 }); },
  bridge: (E, t) => { E.tone(140, t, 0.5, 'sawtooth', 0.06, { to: 70, lp: 500, attack: 0.1 }); E.wood(t + 0.5, 0.4, 4, 0.12); E.tone(70, t + 0.5, 0.25, 'sine', 0.3, { to: 40, decay: true }); },
  kill: (E, t) => { E.noise(t, 0.16, 0.22, { f: 2200, to: 500 }); E.tone(520, t, 0.14, 'square', 0.1, { to: 180 }); E.tone(900, t + 0.05, 0.1, 'sine', 0.1, { to: 1500 }); },
  hurt: (E, t) => { E.tone(300, t, 0.3, 'sawtooth', 0.2, { to: 90, lp: 1200 }); E.noise(t, 0.14, 0.2, { f: 700 }); },
  heal: (E, t) => { [523, 659, 784, 1046].forEach((f, i) => E.tone(f, t + i * 0.06, 0.16, 'triangle', 0.14)); },
  moth: (E, t) => { E.tone(1200, t, 0.1, 'sine', 0.11, { to: 1800 }); },
  checkpoint: (E, t) => { E.tone(784, t, 0.5, 'sine', 0.16, { rev: true }); E.tone(1175, t + 0.08, 0.5, 'sine', 0.11, { rev: true }); },
  brazier: (E, t) => { E.noise(t, 0.3, 0.3, { type: 'lowpass', f: 900, to: 220, attack: 0.02 }); E.tone(392, t + 0.05, 0.5, 'sine', 0.13, { rev: true, decay: true }); },
  clink: (E, t) => { E.metal(t, 880, 0.09, 0.25, { light: true }); },
  spring: (E, t) => { E.tone(200, t, 0.3, 'sine', 0.22, { to: 800 }); E.tone(300, t, 0.3, 'triangle', 0.11, { to: 1000 }); },
  vent: (E, t) => { E.noise(t, 0.4, 0.1, { f: 600, to: 1200 }); },
  gate: (E, t) => { E.noise(t, 1.2, 0.28, { f: 120, type: 'lowpass' }); E.tone(70, t, 1.1, 'sawtooth', 0.11, { to: 50, lp: 200 }); for (let i = 0; i < 6; i++) E.noise(t + i * 0.19, 0.025, 0.1, { f: 1500, q: 5, attack: 0.001 }); },
  locked: (E, t) => { E.tone(140, t, 0.2, 'square', 0.1, { to: 110 }); E.tone(110, t + 0.1, 0.2, 'square', 0.1); },
  zap: (E, t) => { E.noise(t, 0.12, 0.14, { f: 2600 }); },
  spit: (E, t) => { E.tone(500, t, 0.14, 'sine', 0.15, { to: 200 }); },
  // enemy wind-ups: always audible before an attack lands
  windup: (E, t) => { E.tone(220, t, 0.35, 'triangle', 0.12, { to: 520, attack: 0.05 }); },
  roll: (E, t) => { E.noise(t, 0.6, 0.2, { type: 'lowpass', f: 180, to: 420, attack: 0.1, hold: 0.7 }); E.metal(t, 160, 0.08, 0.3, { light: true }); },
  dive: (E, t) => { E.tone(1400, t, 0.5, 'sawtooth', 0.07, { to: 500, lp: 2600, attack: 0.04 }); },
  dig: (E, t) => { E.noise(t, 0.45, 0.18, { type: 'lowpass', f: 300, to: 700, attack: 0.1, hold: 0.6 }); },
  toss: (E, t) => { E.noise(t, 0.2, 0.1, { f: 700, to: 1800, attack: 0.03 }); },
  bleat: (E, t, e) => { const f = 520 + (((e && e.x) || 0) % 7) * 18; E.tone(f, t, 0.22, 'sawtooth', 0.06, { to: f * 0.86, lp: 1900, attack: 0.02 }); E.tone(f * 1.01, t + 0.04, 0.16, 'triangle', 0.05, { to: f * 0.9 }); },
  splash: (E, t) => { E.noise(t, 0.5, 0.28, { f: 900, to: 300 }); },
  fall: (E, t) => { E.tone(500, t, 0.5, 'sine', 0.11, { to: 80 }); },
  ring: (E, t) => { [659, 880, 1318].forEach((f, i) => E.tone(f, t + i * 0.05, 0.3, 'triangle', 0.14, { rev: true })); },
  portal: (E, t) => { E.tone(220, t, 0.8, 'sine', 0.18, { to: 880 }); E.noise(t, 0.6, 0.11, { f: 400, to: 3000 }); },
  hit: (E, t) => { E.noise(t, 0.14, 0.28, { f: 600, to: 200 }); E.tone(140, t, 0.16, 'square', 0.14, { to: 60 }); },
  bosshit: (E, t) => { E.tone(90, t, 0.4, 'sawtooth', 0.24, { to: 40, lp: 500 }); E.noise(t, 0.3, 0.28, { f: 300, type: 'lowpass' }); },
  roar: (E, t) => { E.tone(80, t, 1.2, 'sawtooth', 0.2, { to: 45, lp: 400, attack: 0.15 }); E.noise(t, 1.0, 0.2, { f: 200, type: 'lowpass', attack: 0.2 }); },
  slam: (E, t) => { E.tone(70, t, 0.6, 'sine', 0.38, { to: 30 }); E.noise(t, 0.5, 0.38, { f: 200, type: 'lowpass' }); },
  bossdead: (E, t) => { for (let i = 0; i < 6; i++) { E.noise(t + i * 0.18, 0.4, 0.28, { f: 400, type: 'lowpass' }); E.tone(90 - i * 8, t + i * 0.18, 0.4, 'sawtooth', 0.14, { to: 30 }); } },
  menu: (E, t) => { E.tone(660, t, 0.05, 'triangle', 0.09); },
  select: (E, t) => { E.tone(660, t, 0.07, 'triangle', 0.13); E.tone(990, t + 0.06, 0.12, 'triangle', 0.13); },
  back: (E, t) => { E.tone(500, t, 0.1, 'triangle', 0.11, { to: 300 }); },
  // stingers from the score
  rescue: (E, t) => { E.jingle('rescue', t); },
  dragon: (E, t) => { E.jingle('dragon', t); },
  sunstone: (E, t) => { E.jingle('sunstone', t); },
  mission: (E, t) => { E.jingle('mission', t); },
  missionDone: (E, t) => { E.jingle('missionDone', t); },
  secret: (E, t) => { E.jingle('secret', t); },
  exit: (E, t) => { E.jingle('exit', t); },
  milestone: (E, t) => { E.jingle('milestone', t); },
};
const THROTTLE = { gem: 40, glide: 400, land: 80, hit: 100, clink: 120, tink: 220, thud: 160, clang: 90, break: 40, vent: 800, menu: 30, burn: 120, collapse: 90, bleat: 300, windup: 120 };
// gameplay event type -> effect name (same name unless listed)
const EVENT = { bump: 'thud', respawn: null, flame: null, chargeEnd: null, glideEnd: null, reveal: null, burning: null, appear: 'spring', firework: 'zap' };

let E = null, timer = null, wantFlame = false, wantCharge = false, flameOffSince = 0;
const lastPlay = {};
function throttle(name, ms) { const n = performance.now(); if (lastPlay[name] && n - lastPlay[name] < ms) return true; lastPlay[name] = n; return false; }

// How far ahead to schedule. A throttled page (hidden tab, background pane) may only get a timer tick once a
// second, and does not always say it is hidden, so measure the real gap between ticks and look ahead past it.
let lastPump = 0, gapEma = 0.04;
export function lookahead(gap, hidden) { return Math.min(4, Math.max(hidden ? 2.6 : 0.3, gap * 2.5 + 0.25)); }
const away = () => typeof document !== 'undefined' && (document.hidden || (document.hasFocus && !document.hasFocus()));
function pump() {
  if (!E || !E.seq) return;
  const now = performance.now() / 1000, gap = lastPump ? Math.min(3, now - lastPump) : 0.04; lastPump = now;
  gapEma = gap > gapEma ? gap : gapEma + (gap - gapEma) * 0.05;   // jump up at once, relax slowly
  E.seq.pump(E.ctx.currentTime + lookahead(gapEma, away()));
}

// ?mute=1 (tests, automation): no audio device is ever opened, so nothing can play. Offline rendering still works.
const MUTED = typeof location !== 'undefined' && /[?&]mute=1/.test(location.search);
function init() {
  if (MUTED) return;
  if (E) { if (E.ctx.state === 'suspended') E.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  E = new Engine(new AC(), true);
  Audio.setVolumes();
  timer = setInterval(pump, 40);
  // nothing may keep roaring while the player is away
  addEventListener('blur', () => Audio.hush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) Audio.hush(); pump(); });
}

// ---- recorded orchestral score (assets/music/*.m4a, listed in assets/music.json with beat-matched loop points).
// Two <audio> elements take turns: just before the loop end the next one starts at the loop start and they cross-fade.
// The synthesized score in tunes.js stays as the fallback, and as a choice in the settings.
let REC = null; const recReady = MUTED ? Promise.resolve() : fetch(new URL('../assets/music.json', import.meta.url)).then((r) => (r.ok ? r.json() : null)).then((j) => { REC = j; }).catch(() => {});
class Recorded {
  constructor(eng, name, info) {
    this.eng = eng; this.name = name; this.i = info; this.bus = eng.G(0, eng.musIn); this.a = [this._el(), this._el()]; this.k = 0; this.dead = false; this.XF = 1.1;
    const g = this.bus.gain, t = eng.ctx.currentTime; g.setValueAtTime(0, t); g.linearRampToValueAtTime(1, t + 1.0); this._go(0, 0, 0.02);
    this.iv = setInterval(() => this._tick(), 90);
  }
  _el() { const e = new window.Audio(); e.src = new URL(`../assets/music/${this.name}.m4a`, import.meta.url).href; e.preload = 'auto'; const s = this.eng.ctx.createMediaElementSource(e), g = this.eng.ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.bus); return { e, g }; }
  _go(k, at, fade) { const q = this.a[k], t = this.eng.ctx.currentTime; try { q.e.currentTime = at; } catch (x) { /* not loaded yet: starts at 0 */ } q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(0, t); q.g.gain.linearRampToValueAtTime(1, t + fade); const p = q.e.play(); if (p) p.catch(() => {}); }
  _tick() {
    if (this.dead) return; if (document.hidden) { for (const w of this.a) w.e.pause(); return; }   // silent while the tab is in the background
    const q = this.a[this.k], e = q.e; if (e.paused && this.eng.ctx.state === 'running' && !e.ended) { const p = e.play(); if (p) p.catch(() => {}); }
    if (e.currentTime >= this.i.b - this.XF || e.ended) { const over = Math.max(0, e.currentTime - (this.i.b - this.XF)), t = this.eng.ctx.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(1, t); q.g.gain.linearRampToValueAtTime(0, t + this.XF); const old = e; setTimeout(() => old.pause(), this.XF * 1000 + 120); this.k ^= 1; this._go(this.k, Math.max(0, this.i.a - this.XF + over), this.XF); }
  }
  stop(f = 1.2) { if (this.dead) return; this.dead = true; clearInterval(this.iv); const g = this.bus.gain, t = this.eng.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + f); setTimeout(() => { for (const q of this.a) { q.e.pause(); q.e.removeAttribute('src'); q.e.load(); } this.bus.disconnect(); }, f * 1000 + 150); }
}
let rec = null, style = 'orchestra';

export const Audio = {
  // 'orchestra' (recorded) or 'classic' (synthesized in the browser)
  setMusicStyle(v) { v = v || 'orchestra'; if (v === style) return; style = v; const n = Audio.current(); if (n && E) { Audio.stopMusic(); Audio.music(n); } },
  vol, TUNES, JINGLES, SFX_NAMES: Object.keys(SFX), muted: MUTED,
  get engine() { return E; },
  unlock() { init(); if (E && Audio.pending) { const n = Audio.pending; Audio.pending = null; Audio.music(n); } },
  setVolumes(m, s, mu) {
    if (m !== undefined) vol.master = m; if (s !== undefined) vol.sfx = s; if (mu !== undefined) vol.music = mu;
    if (E) { E.master.gain.value = vol.master; E.sfxBus.gain.value = vol.sfx; E.mus.gain.value = vol.music * MUSIC_TRIM; }
  },
  sfx(name, e) {
    if (!E || !SFX[name]) return;
    if (THROTTLE[name] && throttle(name, THROTTLE[name])) return;
    SFX[name](E, E.ctx.currentTime + 0.01, e);
  },
  // map gameplay event types to sounds
  event(type, e) { const n = type in EVENT ? EVENT[type] : type; if (n) Audio.sfx(n, e); },
  // held voices: call every frame with the current state; they sustain, never stack, and stop when told
  // (a one-frame gap between two breaths must not re-light the flame, so 'off' waits a few frames before it counts)
  flame(on) {
    wantFlame = !!on; if (!E) return;
    if (on) { flameOffSince = 0; E.flameOn(); }
    else { const n = performance.now(); if (!flameOffSince) flameOffSince = n; if (n - flameOffSince > 55) E.flameOff(); }
  },
  charge(on) { wantCharge = !!on; if (E) { if (on) E.chargeOn(); else E.chargeOff(); } },
  hush() { wantFlame = wantCharge = false; if (E) { E.flameOff(); E.chargeOff(); } },
  voices() { return E ? { flame: E.flameV.on, charge: E.chargeV.on } : { flame: false, charge: false }; },
  duck(secs, depth) { if (E) E.duck(secs, depth); },
  music(name) {
    if (!TUNES[name]) name = 'meadow';
    if (!E) { Audio.pending = name; return; }
    if (Audio.current() === name) return;      // already playing: never a second copy
    if (style === 'orchestra' && REC === null) { recReady.then(() => { REC = REC || {}; Audio.music(name); }); return; }
    if (rec) { rec.stop(); rec = null; }
    if (style === 'orchestra' && REC && REC[name]) { E.stopMusic(); rec = new Recorded(E, name, REC[name]); return; }
    E.play(name); pump();
  },
  stopMusic() { if (rec) { rec.stop(); rec = null; } if (E) E.stopMusic(); },
  current() { return rec ? rec.name : E && E.seq ? E.seq.name : null; },
  lookahead() { return lookahead(gapEma, away()); },
  state() { return E ? { state: E.ctx.state, t: +E.ctx.currentTime.toFixed(2), music: E.seq && E.seq.name, pos: E.seq && E.seq.position(), played: E.seq && E.seq.played, skipped: E.seq && E.seq.skipped, voices: Audio.voices() } : null; },
  analyse() { if (!E) return null; if (!Audio._an) { Audio._an = E.ctx.createAnalyser(); Audio._an.fftSize = 512; E.master.connect(Audio._an); } const d = new Uint8Array(Audio._an.fftSize); Audio._an.getByteTimeDomainData(d); let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v - 128)); return pk / 128; },

  // ---- offline rendering, for tests and the audition page.
  // plan(engine) schedules whatever should be heard; returns mono samples plus simple measurements.
  async render(secs, plan, sr = 22050) {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const oc = new OC(2, Math.ceil(secs * sr), sr), eng = new Engine(oc, false);
    await plan(eng);
    const buf = await oc.startRendering(), a = buf.getChannelData(0), b = buf.getChannelData(1), d = new Float32Array(a.length);
    let peak = 0, sum = 0;
    for (let i = 0; i < d.length; i++) { d[i] = (a[i] + b[i]) * 0.5; const v = Math.abs(d[i]); if (v > peak) peak = v; sum += v * v; }
    return { sr, data: d, peak, rms: Math.sqrt(sum / d.length) };
  },
  renderTune(name, secs) { return Audio.render(secs, (eng) => { const s = eng.play(name, 0, 0, 0.05); s.pump(secs + 1, -1); }); },
  renderSfx(name, secs = 1.5, e) { return Audio.render(secs, (eng) => { SFX[name](eng, 0.05, e); }); },
  // the breath held for `hold` seconds, then released
  renderFlame(hold = 2, tail = 0.6) { return Audio.render(hold + tail, (eng) => { eng.flameOn(0.05); eng.flameOff(0.05 + hold); }); },
  // the old effect, re-triggered every 0.3 s as the game used to do: kept only so tests can show the difference
  renderOldFlame(hold = 2, tail = 0.6) { return Audio.render(hold + tail, (eng) => { for (let t = 0.05; t < hold; t += 0.3) { eng.noise(t, 0.4, 0.28, { f: 1400, to: 500, q: 0.6 }); eng.noise(t + 0.03, 0.34, 0.12, { f: 300, type: 'lowpass' }); } }); },
  compile, consonance,
};

// ---- measurements used by the tests and the audition page
// loudness envelope in windows of `win` seconds
export function envelope(data, sr, win = 0.01) { const n = Math.floor(sr * win), out = []; for (let i = 0; i + n <= data.length; i += n) { let s = 0; for (let j = 0; j < n; j++) s += data[i + j] * data[i + j]; out.push(Math.sqrt(s / n)); } return out; }
// strongest repeating pulse in the envelope between minLag and maxLag seconds: 0 = none, 1 = perfectly regular
export function periodicity(env, win = 0.01, minLag = 0.06, maxLag = 0.8) {
  const n = env.length, mean = env.reduce((a, b) => a + b, 0) / n; let den = 0; const x = env.map((v) => v - mean); for (const v of x) den += v * v;
  let best = 0, lag = 0;
  for (let k = Math.round(minLag / win); k <= Math.round(maxLag / win) && k < n / 2; k++) { let s = 0; for (let i = 0; i + k < n; i++) s += x[i] * x[i + k]; const r = s / (den || 1); if (r > best) { best = r; lag = k * win; } }
  return { score: best, lag };
}
