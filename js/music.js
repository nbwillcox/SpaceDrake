// Music: score compiler (pure, runs in Node), WebAudio instruments, and a look-ahead sequencer.
// The notes live in tunes.js. Nothing here is random: the same tune compiles to the same events every time.

export const MODES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10],
};
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------- score text -> bars of symbols
const cache = new Map();
export function parseLine(str) {
  if (cache.has(str)) return cache.get(str);
  const bars = str.split('|').map((bar) => {
    const s = bar.replace(/\s+/g, ''), sym = [];
    let i = 0;
    while (i < s.length) {
      let acc = 0;
      if (s[i] === '#') { acc = 1; i++; } else if (s[i] === 'b') { acc = -1; i++; }
      const c = s[i++];
      if (c === '-') sym.push('hold');
      else if (c === '.') sym.push(null);
      else if (c >= '1' && c <= '9') { let oct = 0; while (s[i] === "'") { oct++; i++; } while (s[i] === ',') { oct--; i++; } sym.push({ deg: +c, acc, oct }); }
      else if (c === 'x' || c === 'X' || c === 'o') sym.push({ hit: c === 'X' ? 1 : c === 'x' ? 0.72 : 0.36 });
      else throw new Error(`bad symbol "${c}" in "${bar}"`);
    }
    const ev = []; let lead = 0, rested = false;
    sym.forEach((q, k) => {
      if (q === 'hold') { if (ev.length && !rested) ev[ev.length - 1].len++; else if (!ev.length && !rested) lead++; }
      else if (q) { ev.push(Object.assign({ at: k, len: 1 }, q)); rested = false; }
      else rested = true;
    });
    return { n: sym.length, ev, lead };
  });
  cache.set(str, bars);
  return bars;
}

export function degMidi(T, deg, acc = 0, oct = 0) {
  const sc = MODES[T.mode], d = deg - 1;
  return T.root + sc[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct) + acc;
}

// "1" "5M7" "b7M" "4,1" -> [{ at: 0..1, tones: [root, third, fifth, seventh] (midi) , deg }]
export function parseChords(T, tok) {
  const parts = tok.trim().split(',');
  return parts.map((p, i) => {
    const m = /^([#b]?)([1-7])([Mm]?)(7?)$/.exec(p.trim());
    if (!m) throw new Error('bad chord ' + p);
    const acc = m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0, deg = +m[2], q = m[3], sev = !!m[4];
    const root = degMidi(T, deg, acc);
    const third = q === 'M' ? root + 4 : q === 'm' ? root + 3 : degMidi(T, deg + 2);
    const fifth = q ? root + 7 : degMidi(T, deg + 4);
    const seventh = q === 'M' ? root + 10 : degMidi(T, deg + 6);
    return { at: i / parts.length, end: (i + 1) / parts.length, deg, sev, tones: [root, third, fifth, seventh] };
  });
}
// a pattern symbol relative to a chord
function chordNote(T, ch, q) {
  const o = 12 * q.oct;
  switch (q.deg) {
    case 1: return ch.tones[0] + o; case 3: return ch.tones[1] + o; case 5: return ch.tones[2] + o;
    case 7: return ch.tones[3] + o; case 8: return ch.tones[0] + 12 + o;
    default: return degMidi(T, ch.deg + q.deg - 1) + o;
  }
}

// ---------------------------------------------------------------- compile a tune to a flat, sorted event list
// event: { b (beats from the start), d (beats), m (midi), v (0..1), inst, part } or { b, v, drum }
export function compile(T) {
  const bpb = T.bpb || 4, ev = [], oct = T.oct || {}, mix = T.mix || {}, inst = T.inst || {};
  const sections = [];
  let bar0 = 0;
  const addLine = (line, part, instName, vol, octShift, degShift = 0) => {
    let last = null;
    line.forEach((bar, k) => {
      const u = bpb / bar.n, b0 = (bar0 + k) * bpb;
      if (bar.lead && last && Math.abs(last.b + last.d - b0) < 1e-6) last.d += bar.lead * u;
      for (const q of bar.ev) {
        if (q.deg === undefined) continue;
        const strong = q.at === 0 ? 1 : (q.at * 2) % bar.n === 0 ? 0.92 : 0.82;
        last = { b: b0 + q.at * u, d: q.len * u, m: degMidi(T, q.deg + degShift, degShift ? 0 : q.acc, q.oct) + 12 * octShift, v: vol * strong, inst: instName, part };
        ev.push(last);
      }
    });
  };
  for (const key of T.form) {
    const S = T.sec[key]; if (!S) throw new Error('no section ' + key);
    const P = (T.pats && T.pats[S.pat]) || {};
    const mel = parseLine(S.mel), chordBars = S.ch.split('|');
    if (chordBars.length !== mel.length) throw new Error(`${key}: ${mel.length} melody bars but ${chordBars.length} chord bars`);
    sections.push({ key, bar: bar0, bars: mel.length });
    addLine(mel, 'mel', S.inst || inst.mel, mix.mel === undefined ? 1 : mix.mel, oct.mel || 0);
    if (S.harm && inst.harm) addLine(mel, 'harm', inst.harm, (mix.mel === undefined ? 1 : mix.mel) * 0.42, (oct.mel || 0), -2);
    mel.forEach((_, k) => {
      const chords = parseChords(T, chordBars[k]), b0 = (bar0 + k) * bpb;
      const chordAt = (f) => chords.find((c) => f >= c.at - 1e-9 && f < c.end - 1e-9) || chords[chords.length - 1];
      for (const part of ['bass', 'comp']) {
        if (!P[part] || !inst[part]) continue;
        const line = parseLine(P[part]), bar = line[k % line.length], u = bpb / bar.n;
        for (const q of bar.ev) {
          const ch = chordAt(q.at / bar.n);
          ev.push({ b: b0 + q.at * u, d: q.len * u * (part === 'bass' ? 0.92 : 1), m: chordNote(T, ch, q) + 12 * (oct[part] || 0), v: (mix[part] === undefined ? 0.6 : mix[part]) * (q.at === 0 ? 1 : 0.85), inst: inst[part], part });
        }
      }
      if (inst.pad) for (const c of chords) {
        const tones = c.sev ? c.tones : c.tones.slice(0, 3);
        for (const m of tones) ev.push({ b: b0 + c.at * bpb, d: (c.end - c.at) * bpb, m: m + 12 * (oct.pad || 0), v: mix.pad === undefined ? 0.5 : mix.pad, inst: inst.pad, part: 'pad' });
      }
      for (const [name, pat] of Object.entries(P.drums || {})) {
        const line = parseLine(pat), bar = line[k % line.length], u = bpb / bar.n;
        for (const q of bar.ev) if (q.hit) ev.push({ b: b0 + q.at * u, v: q.hit * (mix.drums === undefined ? 0.8 : mix.drums), drum: name, part: 'drums' });
      }
    });
    bar0 += mel.length;
  }
  ev.sort((a, b) => a.b - b.b);
  return { events: ev, bars: bar0, beats: bar0 * bpb, bpb, sections, seconds: bar0 * bpb * 60 / T.bpm };
}

// How well the melody sits on its harmony: share of on-the-beat melody notes that are chord tones.
export function consonance(T) {
  const bpb = T.bpb || 4; let hit = 0, all = 0, lo = 999, hi = 0;
  for (const key of new Set(T.form)) {
    const S = T.sec[key], mel = parseLine(S.mel), chordBars = S.ch.split('|');
    mel.forEach((bar, k) => {
      const chords = parseChords(T, chordBars[k]);
      for (const q of bar.ev) {
        const m = degMidi(T, q.deg, q.acc, q.oct); lo = Math.min(lo, m); hi = Math.max(hi, m);
        const f = q.at / bar.n, onBeat = Math.abs(f * bpb - Math.round(f * bpb)) < 1e-6 && Math.round(f * bpb) % (bpb === 3 ? 3 : 2) === 0;
        if (!onBeat) continue;
        const c = chords.find((x) => f >= x.at - 1e-9 && f < x.end - 1e-9) || chords[0];
        all++; if (c.tones.some((t) => ((m - t) % 12 + 12) % 12 === 0)) hit++;
      }
    });
  }
  return { ratio: all ? hit / all : 1, range: hi - lo, notes: all };
}

// ---------------------------------------------------------------- instruments
// E is the audio engine (ctx, noiseBuf, revIn); `out` is where this kit's dry signal goes.
export function makeKit(E, out) {
  const c = E.ctx, buses = {};
  const bus = (name, rev = 0, pan = 0) => {
    let g = buses[name];
    if (!g) {
      g = c.createGain(); let o = g;
      if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); o = p; }
      o.connect(out);
      if (rev && E.revIn) { const s = c.createGain(); s.gain.value = rev; o.connect(s); s.connect(E.revIn); }
      buses[name] = g;
    }
    return g;
  };
  const osc = (type, f, t, end, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.start(t); o.stop(end + 0.02); return o; };
  const gain = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; };
  // attack - hold - release
  const ahr = (t, a, peak, hold, rel, dest) => { const g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, hold)); g.gain.linearRampToValueAtTime(0, t + Math.max(a, hold) + rel); g.connect(dest); return g; };
  // attack then exponential fall to silence at t+len
  const perc = (t, a, peak, len, dest) => { const g = gain(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.gain.setValueAtTime(0, t + len + 0.005); g.connect(dest); return g; };
  const filt = (type, f, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const noise = (t, len) => { const s = c.createBufferSource(); s.buffer = E.noiseBuf; s.loop = true; s.start(t, (t * 7.13) % 1.3); s.stop(t + len + 0.02); return s; };

  const I = {
    pluck(t, f, d, v, name = 'pluck', len0 = 1.3, pan = -0.25) {
      const len = Math.min(len0, Math.max(0.3, d * 1.6)), g = perc(t, 0.003, v * 0.2, len, bus(name, 0.22, pan));
      const lp = filt('lowpass', Math.min(7000, f * 9), 0.8); lp.frequency.setValueAtTime(Math.min(7000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + 0.2); lp.connect(g);
      osc('sawtooth', f, t, t + len).connect(lp); const o2 = osc('triangle', f, t, t + len, 6), g2 = gain(0.8); o2.connect(g2); g2.connect(lp);
    },
    pizz(t, f, d, v) { I.pluck(t, f, Math.min(d, 0.2), v * 0.9, 'pizz', 0.34, 0.25); },
    flute(t, f, d, v) {
      const end = t + d + 0.12, g = ahr(t, 0.045, v * 0.17, d * 0.96, 0.1, bus('flute', 0.3, 0.15));
      const lfo = osc('sine', 5.1, t, end), lg = gain(0); lg.gain.setValueAtTime(0, t + 0.12); lg.gain.linearRampToValueAtTime(f * 0.006, t + 0.32); lfo.connect(lg);
      const o1 = osc('sine', f, t, end), o2 = osc('triangle', f, t, end), o3 = osc('sine', f * 2, t, end);
      lg.connect(o1.frequency); lg.connect(o2.frequency);
      const g2 = gain(0.22), g3 = gain(0.1); o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
      const n = noise(t, Math.min(d, 0.5) + 0.05), bp = filt('bandpass', Math.min(6000, f * 2.2), 1.6), ng = perc(t, 0.02, v * 0.06, Math.min(d, 0.5) + 0.05, bus('flute', 0.3, 0.15)); n.connect(bp); bp.connect(ng);
    },
    mallet(t, f, d, v) {
      const b = bus('mallet', 0.28, 0.3);
      osc('sine', f, t, t + 0.9).connect(perc(t, 0.002, v * 0.24, 0.9, b));
      osc('sine', f * 4, t, t + 0.2).connect(perc(t, 0.001, v * 0.07, 0.18, b));
    },
    vibes(t, f, d, v) {
      const len = Math.min(2.2, Math.max(0.6, d * 2)), b = bus('vibes', 0.34, 0.2);
      const trem = osc('sine', 4.6, t, t + len), tg = gain(0.18), carrier = gain(0.82); trem.connect(tg); tg.connect(carrier.gain); carrier.connect(perc(t, 0.003, v * 0.22, len, b));
      osc('sine', f, t, t + len).connect(carrier); const h = gain(0.16); osc('sine', f * 4, t, t + 0.3).connect(h); h.connect(perc(t, 0.001, v * 0.2, 0.28, b));
    },
    bell(t, f, d, v) {
      const b = bus('bell', 0.45, -0.3);
      [[1, 1, 1.9], [2, 0.42, 1.1], [2.76, 0.3, 0.7], [5.4, 0.14, 0.35]].forEach(([r, a, len]) => { if (f * r < 12000) osc('sine', f * r, t, t + len).connect(perc(t, 0.002, v * 0.11 * a, len, b)); });
    },
    glass(t, f, d, v) {
      const b = bus('glass', 0.5, 0.35);
      osc('sine', f, t, t + 1.4).connect(perc(t, 0.004, v * 0.15, 1.4, b));
      osc('sine', f * 3.01, t, t + 0.5).connect(perc(t, 0.002, v * 0.035, 0.5, b));
    },
    pad(t, f, d, v, name = 'pad', atk = 0.45, cut = 1100, peak = 0.045) {
      const a = Math.min(atk, d * 0.35), end = t + d + 0.6, lp = filt('lowpass', cut, 0.5), g = ahr(t, a, v * peak, d, 0.55, bus(name, 0.35));
      lp.connect(g);
      for (const det of [-9, 0, 8]) osc('sawtooth', f, t, end, det).connect(lp);
    },
    strings(t, f, d, v) { I.pad(t, f, d, v, 'strings', 0.14, 1700, 0.04); },
    bass(t, f, d, v) {
      const end = t + d + 0.08, lp = filt('lowpass', 520, 0.7), g = ahr(t, 0.008, v * 0.34, d, 0.07, bus('bass'));
      lp.connect(g); osc('sine', f, t, end).connect(lp); const o = osc('triangle', f, t, end), og = gain(0.45); o.connect(og); og.connect(lp);
    },
    brass(t, f, d, v) {
      const end = t + d + 0.16, lp = filt('lowpass', 500, 1.1), g = ahr(t, 0.035, v * 0.12, d * 0.95, 0.13, bus('brass', 0.25, -0.1));
      lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(Math.min(4200, 900 + f * 3 * v), t + 0.07); lp.frequency.linearRampToValueAtTime(Math.min(3000, 700 + f * 1.6), t + Math.max(0.1, d));
      lp.connect(g); osc('sawtooth', f, t, end, -6).connect(lp); osc('sawtooth', f, t, end, 6).connect(lp);
    },
    lead(t, f, d, v) {
      const end = t + d + 0.08, lp = filt('lowpass', Math.min(5000, f * 5), 1.4), g = ahr(t, 0.008, v * 0.085, d * 0.9, 0.06, bus('lead', 0.2, 0.1));
      lp.connect(g); osc('square', f, t, end).connect(lp); const o = osc('sawtooth', f, t, end, 9), og = gain(0.6); o.connect(og); og.connect(lp);
    },
  };

  const D = {
    kick(t, v) { const b = bus('drums', 0.05), o = osc('sine', 150, t, t + 0.26); o.frequency.exponentialRampToValueAtTime(46, t + 0.1); o.connect(perc(t, 0.002, v * 0.85, 0.24, b)); const n = noise(t, 0.02), hp = filt('highpass', 1800); n.connect(hp); hp.connect(perc(t, 0.001, v * 0.12, 0.018, b)); },
    snare(t, v) { const b = bus('drums', 0.05), n = noise(t, 0.16), bp = filt('bandpass', 1900, 0.6); n.connect(bp); bp.connect(perc(t, 0.002, v * 0.38, 0.15, b)); const o = osc('triangle', 195, t, t + 0.1); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); o.connect(perc(t, 0.002, v * 0.22, 0.09, b)); },
    rim(t, v) { const b = bus('drums', 0.05); osc('triangle', 820, t, t + 0.04).connect(perc(t, 0.001, v * 0.2, 0.035, b)); const n = noise(t, 0.03), bp = filt('bandpass', 2600, 1.5); n.connect(bp); bp.connect(perc(t, 0.001, v * 0.14, 0.025, b)); },
    hat(t, v) { const n = noise(t, 0.05), hp = filt('highpass', 7600); n.connect(hp); hp.connect(perc(t, 0.001, v * 0.11, 0.04, bus('hats', 0.04, 0.3))); },
    shaker(t, v) { const n = noise(t, 0.09), bp = filt('bandpass', 5400, 1.1); n.connect(bp); bp.connect(perc(t, 0.014, v * 0.075, 0.08, bus('hats', 0.04, 0.3))); },
    brush(t, v) { const n = noise(t, 0.16), bp = filt('bandpass', 3200, 0.4); n.connect(bp); bp.connect(perc(t, 0.03, v * 0.075, 0.15, bus('hats', 0.04, 0.3))); },
    conga(t, v) { const b = bus('drums', 0.05), o = osc('sine', 225, t, t + 0.16); o.frequency.exponentialRampToValueAtTime(185, t + 0.1); o.connect(perc(t, 0.002, v * 0.38, 0.15, b)); const n = noise(t, 0.02), bp = filt('bandpass', 950, 1); n.connect(bp); bp.connect(perc(t, 0.001, v * 0.14, 0.02, b)); },
    taiko(t, v) { const b = bus('drums', 0.05), o = osc('sine', 98, t, t + 0.42); o.frequency.exponentialRampToValueAtTime(54, t + 0.22); o.connect(perc(t, 0.003, v * 0.9, 0.4, b)); const n = noise(t, 0.09), lp = filt('lowpass', 320); n.connect(lp); lp.connect(perc(t, 0.002, v * 0.3, 0.08, b)); },
    clank(t, v) { const b = bus('clank', 0.3, -0.35), bp = filt('bandpass', 3100, 2.2), g = perc(t, 0.001, v * 0.1, 0.22, b); bp.connect(g); for (const r of [1, 1.48, 2.09, 2.83]) osc('square', 590 * r, t, t + 0.24).connect(bp); },
  };

  return {
    note(e, t, spb) { const fn = I[e.inst] || I.pluck; fn(t, mtof(e.m), e.d * spb, e.v); },
    drum(e, t) { const fn = D[e.drum]; if (fn) fn(t, e.v); },
    play(inst, t, midi, dur, vel) { (I[inst] || I.pluck)(t, mtof(midi), dur, vel); },
    instruments: Object.keys(I), drums: Object.keys(D),
  };
}

// ---------------------------------------------------------------- sequencer
export class Sequencer {
  constructor(E, tune, name) {
    this.E = E; this.name = name; this.tune = tune; this.c = compile(tune); this.spb = 60 / tune.bpm;
    this.out = E.ctx.createGain(); this.out.gain.value = 0; this.out.connect(E.musIn);
    this.kit = makeKit(E, this.out);
    this.i = 0; this.loops = 0; this.t0 = 0; this.dead = false; this.played = 0; this.skipped = 0;
  }
  start(t0, fade = 0.5) { this.t0 = t0; this.i = 0; this.loops = 0; const g = this.out.gain; g.cancelScheduledValues(t0); g.setValueAtTime(0, t0); g.linearRampToValueAtTime(1, t0 + fade); }
  // Schedule every event that starts before `until`. Events already in the past (a throttled tab) are skipped, never bunched up.
  pump(until, now = this.E.ctx.currentTime) {
    if (this.dead) return;
    const ev = this.c.events, total = this.c.beats * this.spb;
    if (!ev.length) return;
    for (let guard = 0; guard < 4000; guard++) {
      const e = ev[this.i], t = this.t0 + this.loops * total + e.b * this.spb;
      if (t >= until) break;
      if (t >= now - 0.03) { if (e.drum) this.kit.drum(e, Math.max(t, now)); else this.kit.note(e, Math.max(t, now), this.spb); this.played++; } else this.skipped++;
      if (++this.i >= ev.length) { this.i = 0; this.loops++; }
    }
  }
  position(now = this.E.ctx.currentTime) { const total = this.c.beats * this.spb, t = Math.max(0, now - this.t0); return { bar: Math.floor(((t % total) / this.spb) / this.c.bpb), loop: Math.floor(t / total) }; }
  stop(t, fade = 0.9) {
    this.dead = true; const g = this.out.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
    if (typeof setTimeout === 'function' && this.E.live) setTimeout(() => { try { this.out.disconnect(); } catch (e) { /* already gone */ } }, (fade + 3.5) * 1000);
  }
}
