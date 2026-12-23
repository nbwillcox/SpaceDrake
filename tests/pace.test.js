// Run: node tests/pace.test.js   Automatic graphics on simulated screens and graphics cards.
const store = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
const { Pace, Clock } = await import('../js/gfx/pace.js');
const { Q, setQuality, setCard, suggest, higher, stepDown, stepBack, stepUp, keepStep } = await import('../js/gfx/quality.js');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', m); };
// share of a full High frame: fixed part and part that goes with the pixels, at 1080p (see COST in quality.js)
const COST = { high: [0.5, 0.5], medium: [0.47, 0.28], low: [0.34, 0.2] }, MAX = { high: 1, medium: 1, low: 1 }, MIN = { high: 0.98, medium: 0.76, low: 0.58 };

// gpu: ms for a High frame at full size; hz(t): screen refresh; title: seconds on the title screen first
// card: what the card test found (1 = the reference card, which needs 2 ms for that frame); 0 = no test
function play({ gpu, hz, title = 5, secs = 60, start = 'auto', busy = () => 1, card = 0 }) {
  for (const k in store) delete store[k];
  setCard('test' + Math.random(), card); setQuality(start); const p = new Pace(); let pr = MAX[Q.name], t = 0, worst = Q.name, flips = 0, ups = 0; const ms = [];
  const gap = (cost) => { const v = 1000 / hz(t); return Math.ceil(cost / v - 0.01) * v / 1000; };
  while (t < title) { const d = gap(1); t += d; p.rest(d); }
  const atTitle = Q.name;
  while (t < title + secs) {
    const d = gap(Math.max(1, gpu * busy(t) * (COST[Q.name][0] + COST[Q.name][1] * pr ** 2))); t += d;
    const auto = Q.mode === 'auto', a = p.tick(d, pr, MAX[Q.name], auto, Q.name === 'low', auto ? MIN[Q.name] : 0.7, auto && higher(2.07e6)); ms.push(d * 1000);
    if (a === 'keep') keepStep(); else if (a === 'down') { stepDown(); pr = MAX[Q.name]; if (COST[Q.name][0] < COST[worst][0]) worst = Q.name; }
    else if (a === 'up') { stepUp(); pr = MAX[Q.name]; ups++; }
    else if (a === 'undo') { stepBack(); pr = MAX[Q.name]; } else if (a) { pr = a.pr; flips++; }
  }
  return { q: Q.name, pr: +pr.toFixed(2), fps: Math.round(1000 / (ms.slice(-120).reduce((q, w) => q + w, 0) / Math.min(120, ms.length))), ups, saved: (store['spacedrake.autoq4'] || '').split(':')[0] || null, worst, atTitle, flips };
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
r = play({ gpu: 90, hz: () => 60, start: 'high' }); ok(r.q === 'high' && r.pr >= 0.7 && !r.saved, 'High picked by hand: the level stays, only the picture size gives a little ' + show(r));
r = play({ gpu: 8.5, hz: () => 60, card: 0.24, busy: (t) => (t > 20 && t < 26 ? 5 : 1), secs: 150 }); ok(r.pr === 1 && r.q === 'high', 'card busy for a few seconds: pixels and level come back ' + show(r));
r = play({ gpu: 21, hz: () => 60, secs: 200 }); ok(r.flips < 12, 'a card right at the limit settles instead of going up and down ' + show(r));
r = play({ gpu: 700, hz: () => 60 }); ok(r.q === 'low' && r.saved === 'low', 'a card that needs most of a second per frame still gets help ' + show(r));
r = play({ gpu: 40, hz: () => 60, card: 0.05 }); ok(r.atTitle === 'low' && r.fps > 50, 'weak card, tested first: starts on Low at once, smooth ' + show(r));
r = play({ gpu: 8.5, hz: () => 60, busy: (t) => (t % 4 < 0.02 ? 60 : 1) }); ok(r.q === 'high' && r.pr === 1 && !r.flips, 'a hitch of half a second every few seconds changes nothing ' + show(r));
r = play({ gpu: 21, hz: () => 60, card: 0.3, secs: 300 }); ok(r.ups <= 2, 'card test too hopeful: no more than two tries upward ' + show(r));
{ const L = [1, 0.3, 0.14, 0.05].map((s) => suggest(2.07e6, s)); ok(L.join() === 'high,high,medium,low', 'card test to level: ' + L); }
setCard('none', 0); const day = 864e5, now = Date.now; for (const k in store) delete store[k]; setQuality('auto'); stepDown(); stepDown(); keepStep(); setQuality('auto'); const same = Q.name; Date.now = () => now() + day; setQuality('auto'); ok(same === 'low' && Q.name === 'medium', 'a remembered level holds for the day, then tries one higher'); Date.now = now;
// a level took two seconds to open: the first frames after it are stamped from before the clock was set
{ const c = new Clock(0); c.set(5000); const d = [3000, 5000, 5016, 5010, 5033].map((n) => c.tick(n)); ok(d.every((x) => x >= 0) && d[0] === 0 && d[1] === 0 && Math.abs(d[2] - 0.016) < 1e-9, 'time never runs backwards after a load: ' + d.map((x) => x.toFixed(3))); ok(Math.abs(d.reduce((a, b) => a + b) - 0.033) < 1e-9, 'and none is counted twice'); }
console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
