// Graphics levels. 'auto' starts high on a strong GPU and steps down on its own when frames get slow.
const KEY = 'spacedrake.autoq3', DAY = () => Math.floor(Date.now() / 864e5);   // older keys could hold a 'low' saved by mistake
// The canvas always has the screen's own pixels, so the picture is as sharp as the menus. Only 'auto' may draw the 3D scene
// with fewer pixels, never below 'floor'; a level picked by hand is always drawn at full size.
export const canvasPixels = () => (Q.mode === 'auto' && Q.name !== 'high' ? 3.7e6 : 8.3e6);
export const scenePixels = () => (Q.mode === 'auto' && Q.name !== 'high' ? 2.6e6 : 5.2e6);
export const LEVELS_Q = {
  high: { name: 'high', msaa: 4, fxaa: false, bloom: true, ao: true, rays: true, shadow: 2048, shadowDist: 46, grass: 1, grassDist: 46, lights: 3, normals: true, tri: true, floor: 3.3e6, sharp: 0.3, water: 2, cull: 1.25, aniso: 16 },
  medium: { name: 'medium', msaa: 2, fxaa: true, bloom: true, ao: false, rays: true, shadow: 1536, shadowDist: 36, grass: 0.5, grassDist: 34, lights: 2, normals: true, tri: true, floor: 2.2e6, sharp: 0.4, water: 1, cull: 1, aniso: 8 },
  low: { name: 'low', msaa: 0, fxaa: true, bloom: true, ao: false, rays: false, shadow: 1024, shadowDist: 26, grass: 0.22, grassDist: 24, lights: 1, normals: false, tri: false, floor: 1.5e6, sharp: 0.4, water: 0, cull: 0.8, aniso: 4 },
};
export const Q = Object.assign({ mode: 'auto' }, LEVELS_Q.high);

export function setQuality(mode, renderer) {
  Q.mode = mode; before = null;
  let n = mode;
  if (mode === 'auto') {
    n = 'high';
    try { const [s, day] = (localStorage.getItem(KEY) || '').split(':'); if (LEVELS_Q[s]) n = +day === DAY() ? s : s === 'low' ? 'medium' : 'high';   // a new day: try one level higher again, the card may only have been busy
      else if (renderer && weakGpu(renderer)) n = 'medium'; } catch (e) { /* storage blocked */ }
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
export function keepStep() { if (Q.mode !== 'auto') return; before = null; try { localStorage.setItem(KEY, Q.name + ':' + DAY()); } catch (e) { /* storage blocked */ } }
export function stepBack() { if (Q.mode === 'auto' && before) Object.assign(Q, LEVELS_Q[before]); before = null; }
function weakGpu(r) {
  const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), s = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '';
  return /intel|uhd|iris|mali|adreno|swiftshader|llvmpipe|microsoft basic|radeon\(tm\) graphics|vega \d+ graphics/i.test(s) && !/arc\(tm\) [ab]\d/i.test(s);
}
