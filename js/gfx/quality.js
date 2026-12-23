// Graphics levels. 'auto' starts high on a strong GPU and steps down on its own when frames get slow.
const KEY = 'spacedrake.autoq4', CARD = 'spacedrake.card', DAY = () => Math.floor(Date.now() / 864e5);   // older keys could hold a 'low' saved by mistake
// The canvas always has the screen's own pixels, so the picture is as sharp as the menus. When frames come too slowly the 3D
// scene may be drawn with fewer: down to 'floor' on Automatic, a little on a level picked by hand (which is never changed).
export const canvasPixels = () => (Q.mode === 'auto' && Q.name !== 'high' ? 3.7e6 : 8.3e6);
export const scenePixels = () => Q.room;
// shadowGap: least time between two shadow maps. lean: 32-bit picture formats, bloom from a quarter. room / floor: most and least
// pixels the 3D scene is drawn with; anything under the canvas size is drawn up to it with a sharp filter
export const LEVELS_Q = {
  high: { name: 'high', msaa: 4, fxaa: false, bloom: true, ao: true, rays: true, lean: false, shadow: 2048, shadowDist: 46, shadowGap: 0, grass: 1, grassDist: 46, lights: 3, room: 5.2e6, floor: 2.0e6, sharp: 0.3, water: 2, cull: 1.25, aniso: 8 },
  medium: { name: 'medium', msaa: 2, fxaa: true, bloom: true, ao: false, rays: true, lean: true, shadow: 1536, shadowDist: 36, shadowGap: 0, grass: 0.5, grassDist: 34, lights: 2, room: 3.2e6, floor: 1.2e6, sharp: 0.4, water: 1, cull: 1, aniso: 4 },
  low: { name: 'low', msaa: 0, fxaa: true, bloom: true, ao: false, rays: false, lean: true, shadow: 1024, shadowDist: 26, shadowGap: 0.022, grass: 0.22, grassDist: 24, lights: 1, room: 2.1e6, floor: 0.7e6, sharp: 0.4, water: 0, cull: 0.75, aniso: 2 },
};
export const Q = Object.assign({ mode: 'auto' }, LEVELS_Q.high);

// what a frame of each level costs on the card speed.js calls 1.0: ms to start with, ms per million pixels (tools/bench.js, split)
const COST = { high: [1.0, 0.48], medium: [0.95, 0.27], low: [0.68, 0.19] }, ORDER = ['low', 'medium', 'high'], GOAL = 10.5;
let speed = 0;   // this card, against the one above; 0 = not measured yet
export const ms = (level, px, s = speed) => (COST[level][0] + COST[level][1] * px / 1e6) / s;
export function suggest(px, s = speed) { if (!s) return null; for (const n of ['high', 'medium']) if (ms(n, Math.min(px, LEVELS_Q[n].room) * 0.85, s) <= GOAL) return n; return 'low'; }
// pixels this card can be expected to draw in time on the current level
export const affordable = () => (speed ? Math.max(Q.floor, (GOAL * speed - COST[Q.name][0]) / COST[Q.name][1] * 1e6) : 1e9);
// name: the card's name. s: a fresh reading (left out: use the one kept from last time). The best reading of a card counts
export function setCard(name, s) { let o = null; try { o = JSON.parse(localStorage.getItem(CARD) || 'null'); } catch (e) { /* storage blocked */ } speed = Math.max(s || 0, o && o.n === name ? o.s : 0); if (s) try { localStorage.setItem(CARD, JSON.stringify({ n: name, s: +speed.toFixed(3), d: DAY() })); } catch (e) { /* storage blocked */ } return speed && o && o.n === name && o.d === DAY(); }

export function setQuality(mode, px = 2.07e6) {
  Q.mode = mode; before = null;
  let n = mode;
  if (mode === 'auto') {
    n = suggest(px) || 'high';
    try { const [s, day] = (localStorage.getItem(KEY) || '').split(':'); if (LEVELS_Q[s]) { const k = +day === DAY() ? s : s === 'low' ? 'medium' : 'high'; if (ORDER.indexOf(k) < ORDER.indexOf(n)) n = k; } } catch (e) { /* storage blocked */ }   // a level found by playing counts for the day; then one higher is tried again, the card may only have been busy
  }
  Object.assign(Q, LEVELS_Q[n] || LEVELS_Q.high);
  return Q;
}
// auto mode: try one level lower; keepStep remembers it once it proved faster, so the next start is smooth from the
// first frame, and stepBack returns to the level before the trial when it was no faster
let before = null;
export function stepDown() {
  if (Q.mode !== 'auto') return false;
  const n = Q.name === 'high' ? 'medium' : Q.name === 'medium' ? 'low' : null; if (!n) return false;
  before = before || Q.name; Object.assign(Q, LEVELS_Q[n]); return true;
}
// the card test thinks more of this card than the level in use
export const higher = (px) => { const s = suggest(px); return !!s && ORDER.indexOf(s) > ORDER.indexOf(Q.name); };
export function stepUp() { const n = ORDER[ORDER.indexOf(Q.name) + 1]; if (Q.mode !== 'auto' || !n) return false; before = null; Object.assign(Q, LEVELS_Q[n]); return true; }
export function keepStep() { if (Q.mode !== 'auto') return; before = null; try { localStorage.setItem(KEY, Q.name + ':' + DAY()); } catch (e) { /* storage blocked */ } }
export function stepBack() { if (Q.mode === 'auto' && before) Object.assign(Q, LEVELS_Q[before]); before = null; }
