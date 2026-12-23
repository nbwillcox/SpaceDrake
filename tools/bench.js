// Frame-cost bench for the browser pane (dev only): const B = await import('/tools/bench.js'); await B.run({ q: 'high' })
// Draws a parked game by hand at a fixed size and times the graphics card and the script side on their own.
const SD = window.SD, r = SD.renderer, gl = r.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
export const stop = () => { window.requestAnimationFrame = () => 0; };
export const size = (w, h) => { const c = r.domElement; for (const [k, v] of [['width', w + 'px'], ['height', h + 'px'], ['max-width', 'none'], ['max-height', 'none'], ['right', 'auto'], ['bottom', 'auto']]) c.style.setProperty(k, v, 'important'); if (SD.session) { SD.hud.bind(SD.session.game); SD.hud.setMode(SD.session.spec.kind); SD.step(0); } };
const wait = (ms) => new Promise((k) => setTimeout(k, ms));
async function result(q) { for (let i = 0; i < 400; i++) { if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT); gl.deleteQuery(q); return v / 1e6; } await wait(2); } return NaN; }
let P = null; const REF = 0.9;   // ms the reference takes on an RTX 3060 at full clock
function ref() { if (!P) { const sh = (t, q) => { const x = gl.createShader(t); gl.shaderSource(x, q); gl.compileShader(x); return x; }; P = { p: gl.createProgram(), v: gl.createVertexArray() }; gl.attachShader(P.p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }')); gl.attachShader(P.p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 o; void main(){ vec4 s = gl_FragCoord.xyxy * 0.001; for (int i = 0; i < 220; i++) s = fract(s.yzwx * 1.37 + inversesqrt(dot(s, s) + 0.3)); o = s; }')); gl.linkProgram(P.p); }
  r.setRenderTarget(null); gl.viewport(0, 0, 1000, 760); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(P.p); gl.bindVertexArray(P.v); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); r.resetState(); }
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
// GPU ms of one frame drawn by fn (median of n), after k frames to wake the card up
export async function gpu(fn, n = 24, k = 20) {
  const A = [], Z = [], one = (f, l) => { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); f(); gl.endQuery(ext.TIME_ELAPSED_EXT); l.push(q); }; for (let i = 0; i < k; i++) { ref(); fn(); }
  for (let i = 0; i < n; i++) { one(ref, Z); one(fn, A); gl.flush(); if (i % 6 === 5) await wait(1); } const v = [], z = []; for (const q of A) v.push(await result(q)); for (const q of Z) z.push(await result(q)); gpu.ref = med(z); return +(med(v) / med(z) * REF).toFixed(2);
}
export function cpu(fn, n = 40) { const v = []; for (let i = 0; i < n; i++) { const t = performance.now(); fn(); v.push(performance.now() - t); } return +med(v).toFixed(2); }
export const frame = () => { r.info.reset(); SD.session.render(1 / 60, 1); SD.post.render(SD.session.scene, SD.camera, SD.session.time); };
export const draw = () => { r.info.reset(); SD.post.render(SD.session.scene, SD.camera, SD.session.time); };
export const info = () => ({ calls: r.info.render.calls, ktris: Math.round(r.info.render.triangles / 1000), geos: r.info.memory.geometries, tex: r.info.memory.textures, progs: r.info.programs.length });
// what each part costs: the frame with that part left out
export async function parts() {
  const s = SD.session, out = {}, full = await gpu(draw), T = (n, on, off) => [n, on, off];
  const vis = (o) => T(o[0], () => { o[1].forEach((m) => { if (m) { m.__v = m.visible; m.visible = false; } }); }, () => o[1].forEach((m) => { if (m) m.visible = m.__v; }));
  const objs = new Set([s.terrain, s.boxGroup, s.decor, s.water, s.grass && s.grass.group, s.game && s.game.group, s.dragon && s.dragon.root, s.env.sky]);
  const list = [T('shadow', () => { r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; SD.post.noShadow = 1; }, () => { SD.post.noShadow = 0; r.shadowMap.autoUpdate = true; }), vis(['terrain', [s.terrain]]), vis(['grass', [s.grass && s.grass.group]]), vis(['plants', [s.decor]]), vis(['boxes', [s.boxGroup]]), vis(['game', [s.game && s.game.group]]), vis(['hero', [s.dragon && s.dragon.root]]), vis(['water', [s.water]]), vis(['sky', [s.env.sky]]), vis(['rest', s.scene.children.filter((c) => !objs.has(c) && !c.isLight)])];
  out.full = full; for (const [n, on, off] of list) { on(); const c0 = 0; void c0; const g = await gpu(draw, 16, 6); const i = info(); off(); out[n] = +(full - g).toFixed(2) + ' (' + i.calls + 'c ' + i.ktris + 'k)'; }
  return out;
}
export const clear = () => gpu(() => { r.setRenderTarget(null); r.clear(); }, 8, 4);
export async function run(o = {}) { stop(); size(o.w || 1920, o.h || 1080); if (o.q) SD.setGraphics(o.q); frame(); frame(); const a = { q: SD.Q.name, px: SD.post.w + 'x' + SD.post.h, gpu: await gpu(draw), update: cpu(() => SD.session.render(1 / 60, 1)), submit: cpu(draw, 24), sim: SD.session.simStep ? cpu(() => { for (let i = 0; i < 2; i++) SD.session.simStep({ mx: 0, my: 0 }); }) : 0 }; frame(); return Object.assign(a, info()); }
export const hasTimer = !!ext;

// ---- fixed viewpoints, pictures kept in IndexedDB, so an old and a new build can be compared side by side
export function views(n = 2) {
  const s = SD.session, N = s.spec && s.spec.nodes ? Object.values(s.spec.nodes) : []; if (!N.length) return [null];
  const out = [null], w = s.world, g = (x, z) => w.sample(x, z, {}).h; for (let i = 1; i < n; i++) { const a = N[Math.floor(i * N.length / n) % N.length], b = N[(Math.floor(i * N.length / n) + 1) % N.length], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, y = g(a.x, a.z); out.push({ pos: [a.x - dx / L * 6, Math.max(y, g(a.x - dx / L * 6, a.z - dz / L * 6)) + 3.4, a.z - dz / L * 6], look: [a.x + dx / L * 6, y + 1, a.z + dz / L * 6] }); } return out;
}
export function view(v) { const s = SD.session; s.freeCam = v; s._fc = v ? new SD.THREE.Vector3(...v.look) : null; s.vt = 10; for (let i = 0; i < 8; i++) { s.vt = 10 - 1 / 60; s.render(1 / 60, 1); } }
const db = () => new Promise((k, x) => { const q = indexedDB.open('sdbench', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => k(q.result); q.onerror = x; });
export async function put(key, val) { const d = await db(); await new Promise((k) => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').put(val, key); t.oncomplete = k; }); d.close(); }
export async function get(key) { const d = await db(); const v = await new Promise((k) => { const q = d.transaction('p').objectStore('p').get(key); q.onsuccess = () => k(q.result); }); d.close(); return v; }
export async function shot(key) { draw(); const c = document.createElement('canvas'); c.width = r.domElement.width; c.height = r.domElement.height; c.getContext('2d').drawImage(r.domElement, 0, 0); const b = await new Promise((k) => c.toBlob(k, 'image/webp', 0.95)); await put(key, b); return Math.round(b.size / 1024); }
// put two stored pictures next to each other over the page (a: left, b: right), or one crop of both
export async function show(a, b, crop) { let c = document.getElementById('cmp'); if (!c) { c = document.createElement('canvas'); c.id = 'cmp'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99999'; document.body.appendChild(c); } const A = await createImageBitmap(await get(a)), B = b ? await createImageBitmap(await get(b)) : null, q = crop || [0, 0, A.width, A.height]; c.width = q[2] * (B ? 2 : 1); c.height = q[3]; const x = c.getContext('2d'); x.drawImage(A, ...q, 0, 0, q[2], q[3]); if (B) x.drawImage(B, ...q, q[2], 0, q[2], q[3]); return [A.width, A.height]; }
export const hide = () => { const c = document.getElementById('cmp'); if (c) c.remove(); };
// mean difference of two pictures, 0..255
export async function diff(a, b) { const L = async (k) => { const i = await createImageBitmap(await get(k)), c = new OffscreenCanvas(480, 270), x = c.getContext('2d'); x.drawImage(i, 0, 0, 480, 270); return x.getImageData(0, 0, 480, 270).data; }, A = await L(a), B2 = await L(b); let s = 0; for (let i = 0; i < A.length; i += 4) s += Math.abs(A[i] - B2[i]) + Math.abs(A[i + 1] - B2[i + 1]) + Math.abs(A[i + 2] - B2[i + 2]); return +(s / (A.length / 4 * 3)).toFixed(2); }
export const vram = () => { let b = 0, n = 0; const seen = new Set(), add = (t) => { if (!t || !t.isTexture || seen.has(t) || !t.image) return; seen.add(t); n++; if (t.isCompressedTexture) { b += t.userData.bytes || 0; return; } b += (t.image.width || 0) * (t.image.height || 0) * 4 * (t.generateMipmaps ? 1.33 : 1); }; SD.session.scene.traverse((o) => { for (const m of [].concat(o.material || [])) { for (const k in m) add(m[k]); const u = (m.userData && m.userData.tex) || m.uniforms || {}; for (const k in u) add(u[k] && u[k].value); } }); return { mb: Math.round(b / 1e6), n }; };
// one level, all graphics levels: numbers, and pictures under tag
export async function level(id, tag, qs = ['high', 'medium', 'low'], nv = 2) {
  stop(); SD.UI.close(); document.body.classList.remove('at-title'); if (SD.session) { SD.session.dispose(); SD.session = null; } SD.setGraphics(qs[0]); const o = {}, t0 = performance.now(); await SD.ready(id, o); const t1 = performance.now(); SD.session = SD.make(id, o); await SD.warm(); SD.UI.loaded(); const out = { load: Math.round(t1 - t0), build: Math.round(performance.now() - t1) }; size(1920, 1080);
  const V = views(nv); { const t = performance.now(); while (performance.now() - t < 500) { frame(); await gpu(draw, 1, 6); } } for (const q of qs) { SD.setGraphics(q); for (let i = 0; i < V.length; i++) { view(V[i]); frame(); frame(); view(V[i]); const g = await gpu(draw, 20, 14); draw(); const n = info(); if (tag) await shot([tag, id, q, i].join('/')); out[q + i] = [g, n.calls, n.ktris + 'k', cpu(draw, 16), cpu(() => SD.session.render(1 / 60, 1), 16)].join(' '); } }
  SD.session.freeCam = null; out.vram = vram().mb; out.tex = r.info.memory.textures; return out;
}
// draw calls by part of the scene, camera pass and shadow pass apart
export function calls() {
  const s = SD.session, by = {}, names = [['terrain', s.terrain], ['grass', s.grass && s.grass.group], ['decor', s.decor], ['boxes', s.boxGroup], ['game', s.game && s.game.group], ['hero', s.dragon && s.dragon.root]], of = (o) => { for (let p = o; p; p = p.parent) for (const [n, g] of names) if (p === g) return n; return o.isSprite ? 'sprite' : 'other'; };
  const S = r.shadowMap, R0 = S.render; let inS = false; S.render = function (...a) { inS = true; try { return R0.apply(S, a); } finally { inS = false; } }; const D = r.renderBufferDirect; r.renderBufferDirect = function (c, sc, g, m, o, gr) { const k = of(o) + (inS ? '*' : ''), e = by[k] || (by[k] = [0, 0]); e[0]++; const n = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); e[1] += n; return D.call(r, c, sc, g, m, o, gr); };
  s.env.sun.shadow.needsUpdate = true; draw(); r.renderBufferDirect = D; S.render = R0; for (const k in by) by[k] = by[k][0] + 'c ' + (by[k][1] / 1000).toFixed(1) + 'k'; return by;
}

export async function versus(id, tag = 'v1', from = 'base', qs = ['high', 'medium', 'low'], nv = 2) { const o = await level(id, tag, qs, nv); o.diff = {}; for (const q of qs) for (let i = 0; i < nv; i++) { const k = '/' + id + '/' + q + '/' + i; try { o.diff[q + i] = await diff(from + k, tag + k); } catch (e) { /* no such picture */ } } return o; }
// cost per million pixels, and the part that does not depend on them. from views of the loaded level
export async function split(qs = ['high', 'medium', 'low'], nv = 2) { const o = {}, V = views(nv); for (const q of qs) { SD.setGraphics(q); const a = [0, 0]; for (const v of V) { for (const [i, s] of [[0, 1], [1, 0.5]]) { SD.post.scale = s; view(v); frame(); view(v); a[i] += await gpu(draw, 30, 16) / V.length; } } SD.post.scale = 1; const px = 1.92 * 1.08, k = (a[0] - a[1]) / (px * 0.75); o[q] = { perMpx: +k.toFixed(2), fixed: +(a[0] - k * px).toFixed(2), at1080p: +a[0].toFixed(2) }; } SD.session.freeCam = null; return o; }
// many stored pictures on one sheet. rows: [[key, key, ...], ...]
export async function sheet(rows, w = 512) { let c = document.getElementById('cmp'); if (!c) { c = document.createElement('canvas'); c.id = 'cmp'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99999'; document.body.appendChild(c); } const h = Math.round(w * 9 / 16); c.width = w * Math.max(...rows.map((q) => q.length)); c.height = h * rows.length; const x = c.getContext('2d'); for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const b = await get(rows[j][i]); if (b) { const m = await createImageBitmap(b); x.drawImage(m, i * w, j * h, w, h); } } return [c.width, c.height]; }
