// Run: node tests/pace.test.js   Automatic graphics on simulated screens and graphics cards.
const store = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
const { Pace } = await import('../js/gfx/pace.js');
const { Q, setQuality, stepDown, stepBack, keepStep } = await import('../js/gfx/quality.js');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', m); };
const DETAIL = { high: 1, medium: 0.6, low: 0.35 }, MAX = { high: 1, medium: 0.8, low: 0.8 }, MIN = { high: 0.8, medium: 0.65, low: 0.45 };

// gpu: ms for a High frame at full size; hz(t): screen refresh; title: seconds on the title screen first
function play({ gpu, hz, title = 5, secs = 60, start = 'auto', busy = () => 1 }) {
  for (const k in store) delete store[k];
  setQuality(start, null); const p = new Pace(); let pr = MAX[Q.name], t = 0, worst = Q.name, flips = 0;
  const gap = (cost) => { const v = 1000 / hz(t); return Math.ceil(cost / v - 0.01) * v / 1000; };
  while (t < title) { const d = gap(1); t += d; p.rest(d); }
  const atTitle = Q.name;
  while (t < title + secs) {
    const d = gap(Math.max(1, gpu * busy(t) * DETAIL[Q.name] * (0.3 + 0.7 * pr ** 2))); t += d;
    if (Q.mode !== 'auto') continue;   // main.js never touches a level picked by hand
    const a = p.tick(d, pr, MAX[Q.name], Q.mode === 'auto', Q.name === 'low', MIN[Q.name]);
    if (a === 'keep') keepStep(); else if (a === 'down') { stepDown(); pr = MAX[Q.name]; if (DETAIL[Q.name] < DETAIL[worst]) worst = Q.name; }
    else if (a === 'undo') { stepBack(); pr = MAX[Q.name]; } else if (a) { pr = a.pr; flips++; }
  }
  return { q: Q.name, pr: +pr.toFixed(2), saved: (Object.values(store)[0] || '').split(':')[0] || null, worst, atTitle, flips };
}
const show = (r) => JSON.stringify(r);
let r = play({ gpu: 8.5, hz: () => 60 }); ok(r.q === 'high' && r.pr === 1 && !r.saved, '60 Hz, strong card: stays High ' + show(r));
r = play({ gpu: 8.5, hz: () => 30 }); ok(r.worst === 'high' && r.pr === 1 && !r.saved, '30 Hz screen, strong card: stays High ' + show(r));
r = play({ gpu: 8.5, hz: () => 33.3, title: 120 }); ok(r.atTitle === 'high' && r.q === 'high' && !r.saved, 'two minutes on the title at 33 fps: nothing changes ' + show(r));
r = play({ gpu: 8.5, hz: (t) => (t < 20 ? 60 : 30) }); ok(r.q === 'high' && r.pr === 1 && !r.saved, 'battery saver starts mid-game: back to High, nothing saved ' + show(r));
r = play({ gpu: 8.5, hz: () => 30, title: 0 }); ok(r.q === 'high' && r.pr === 1 && !r.saved, '30 Hz screen, no title first: back to High ' + show(r));
r = play({ gpu: 90, hz: () => 60 }); ok(r.q !== 'high' && r.saved === r.q, 'weak card: lower level, remembered ' + show(r));
r = play({ gpu: 200, hz: () => 60 }); ok(r.q === 'low' && r.saved === 'low', 'very weak card: Low, remembered ' + show(r));
r = play({ gpu: 130, hz: () => 30 }); ok(r.q !== 'high' && r.saved === r.q, 'weak card on a 30 Hz TV: lower level, remembered ' + show(r));
r = play({ gpu: 90, hz: () => 60, start: 'high' }); ok(r.q === 'high' && r.pr === 1 && !r.saved, 'High picked by hand: always full size ' + show(r));
r = play({ gpu: 8.5, hz: () => 60, busy: (t) => (t > 20 && t < 26 ? 5 : 1), secs: 150 }); ok(r.pr === 1 && r.q !== 'low', 'card busy for a few seconds: the pixels come back ' + show(r));
r = play({ gpu: 21, hz: () => 60, secs: 200 }); ok(r.flips < 12, 'a card right at the limit settles instead of going up and down ' + show(r));
const day = 864e5, now = Date.now; for (const k in store) delete store[k]; setQuality('auto', null); stepDown(); stepDown(); keepStep(); setQuality('auto', null); const same = Q.name; Date.now = () => now() + day; setQuality('auto', null); ok(same === 'low' && Q.name === 'medium', 'a remembered level holds for the day, then tries one higher'); Date.now = now;
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
