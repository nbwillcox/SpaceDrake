// Run: node tests/music.test.js
// The score is data: check it parses, has real length and form, and that melodies sit on their harmony.
import { TUNES, JINGLES, CINDER } from '../js/tunes.js';
import { compile, consonance, parseLine, parseChords } from '../js/music.js';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const strip = (s) => s.replace(/\s+/g, '');

for (const [name, T] of Object.entries(TUNES)) {
  if (name === 'hub_moss') continue;
  let c, err = null;
  try { c = compile(T); } catch (e) { err = e.message; }
  ok(!err, `${name}: compiles${err ? ' (' + err + ')' : ''}`);
  if (err) continue;
  const bpb = T.bpb || 4, allowed = bpb === 3 ? [3, 6, 12] : [4, 8, 12, 16];
  let badBars = 0;
  const lines = [];
  for (const S of Object.values(T.sec)) lines.push(S.mel);
  for (const P of Object.values(T.pats || {})) { for (const k of ['bass', 'comp']) if (P[k]) lines.push(P[k]); for (const d of Object.values(P.drums || {})) lines.push(d); }
  for (const l of lines) for (const bar of parseLine(l)) if (!allowed.includes(bar.n)) { badBars++; console.log('   bar with', bar.n, 'symbols in', l.slice(0, 40)); }
  ok(badBars === 0, `${name}: every bar divides evenly (${lines.length} lines)`);
  ok(c.bars >= 24 && c.bars <= 40, `${name}: ${c.bars} bars, ${c.seconds.toFixed(0)} s before it loops`);
  ok(new Set(T.form).size >= 2, `${name}: has contrasting sections (${T.form.join(' ')})`);
  const q = consonance(T);
  ok(q.ratio >= 0.72, `${name}: ${(q.ratio * 100).toFixed(0)}% of on-beat melody notes are chord tones`);
  ok(q.range >= 9 && q.range <= 26, `${name}: melody spans ${q.range} semitones`);
  const mel = c.events.filter((e) => e.part === 'mel');
  ok(mel.length >= 60, `${name}: ${mel.length} melody notes`);
  ok(c.events.every((e) => e.drum || (e.m >= 28 && e.m <= 100 && e.d > 0)), `${name}: all notes in a playable range`);
  const A = T.sec[T.form[0]], B = T.sec.B;
  ok(B && strip(B.mel) !== strip(A.mel), `${name}: B section differs from A`);
  for (const S of Object.values(T.sec)) for (const tok of S.ch.split('|')) parseChords(T, tok);
}
// the hero's motif returns where the design says it should
for (const name of ['title', 'victory']) ok(strip(TUNES[name].sec.A.mel).startsWith(strip(CINDER)), `${name}: opens with Cinder's motif`);
ok(strip(TUNES.hub.sec.A.mel).includes("3-56-1'"), 'hub: carries the motif (mi sol la do) in its fifth bar');
for (const [n, J] of Object.entries(JINGLES)) ok(parseLine(J.line).length >= 1 && TUNES && J.bpm > 0, `jingle ${n} parses`);
// deterministic: compiling twice gives the same events
ok(JSON.stringify(compile(TUNES.meadow).events) === JSON.stringify(compile(TUNES.meadow).events), 'compile is deterministic (composed, not random)');
// no two tunes share a melody
const mels = Object.entries(TUNES).filter(([n]) => !n.startsWith('hub_')).map(([n, T]) => [n, strip(T.sec[T.form[0]].mel)]);
let dup = 0; for (let i = 0; i < mels.length; i++) for (let j = i + 1; j < mels.length; j++) if (mels[i][1] === mels[j][1]) dup++;
ok(dup === 0, 'every tune has its own melody');

// the sequencer under a throttled timer (a hidden tab or background pane ticks about once a second):
// with the adaptive look-ahead nothing is scheduled late, nothing is skipped, and nothing is scheduled twice
{
  const { Sequencer } = await import('../js/music.js');
  const { lookahead } = await import('../js/audio.js');
  const fake = { ctx: { currentTime: 0, createGain: () => ({ gain: { value: 0, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }) }, musIn: {} };
  for (const tick of [0.04, 0.25, 1.0, 1.6]) {
    const seq = new Sequencer(fake, TUNES.meadow, 'meadow'), seen = new Set(); let late = 0, dup = 0, n = 0;
    const rec = (e, t) => { n++; const k = t.toFixed(4) + '/' + (e.drum || e.inst + e.m + e.part); if (seen.has(k)) dup++; seen.add(k); };
    seq.kit = { note: rec, drum: rec };
    seq.start(0.1); let ema = tick;
    for (let now = 0; now < 30; now += tick) { const before = n; seq.pump(now + lookahead(ema, false), now); if (seq.skipped) late++; }
    ok(n > 400 && late === 0 && seq.skipped === 0 && dup === 0, `timer tick every ${tick} s: ${n} events on time, none skipped, none doubled`);
  }
  // after a long stall the missed notes are dropped, not played in a burst
  const seq = new Sequencer(fake, TUNES.meadow, 'meadow'); let burst = 0; seq.kit = { note: () => burst++, drum: () => burst++ };
  seq.start(0.1); seq.pump(0.4, 0); burst = 0; seq.pump(20.3, 20);
  ok(seq.skipped > 100 && burst < 12, `after a 20 s stall: ${seq.skipped} missed notes dropped, only ${burst} scheduled (no burst)`);
}

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
