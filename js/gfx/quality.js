// Graphics levels. 'auto' starts high on a strong GPU and steps down on its own when frames get slow.
const KEY = 'spacedrake.autoq2';   // the first key could hold a 'low' saved by mistake, so it is no longer read
export const LEVELS_Q = {
  high: { name: 'high', msaa: 4, fxaa: false, bloom: true, ao: true, rays: true, shadow: 2048, shadowDist: 46, grass: 1, grassDist: 46, lights: 3, normals: true, tri: true, pr: 1.5, water: 2, cull: 1.25, aniso: 8 },
  medium: { name: 'medium', msaa: 0, fxaa: true, bloom: true, ao: false, rays: true, shadow: 1536, shadowDist: 36, grass: 0.5, grassDist: 34, lights: 2, normals: true, tri: true, pr: 1.25, water: 1, cull: 1, aniso: 4 },
  low: { name: 'low', msaa: 0, fxaa: true, bloom: true, ao: false, rays: false, shadow: 1024, shadowDist: 26, grass: 0.22, grassDist: 24, lights: 1, normals: false, tri: false, pr: 1, water: 0, cull: 0.8, aniso: 2 },
};
export const Q = Object.assign({ mode: 'auto' }, LEVELS_Q.high);

export function setQuality(mode, renderer) {
  Q.mode = mode; before = null;
  let n = mode;
  if (mode === 'auto') {
    n = 'high';
    try { const s = localStorage.getItem(KEY); if (s && LEVELS_Q[s]) n = s; else if (renderer && weakGpu(renderer)) n = 'medium'; } catch (e) { /* storage blocked */ }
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
export function keepStep() { if (Q.mode !== 'auto') return; before = null; try { localStorage.setItem(KEY, Q.name); } catch (e) { /* storage blocked */ } }
export function stepBack() { if (Q.mode === 'auto' && before) Object.assign(Q, LEVELS_Q[before]); before = null; }
function weakGpu(r) {
  const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), s = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '';
  return /intel|uhd|iris|mali|adreno|swiftshader|llvmpipe|microsoft basic|radeon\(tm\) graphics|vega \d+ graphics/i.test(s) && !/arc\(tm\) [ab]\d/i.test(s);
}
