// Loads textures and .glb models on demand and keeps them for the whole session. No third-party loader: the files are
// written by our own exporter (standard glTF 2.0 with KHR_mesh_quantization and WebP images), so this reads just that subset.
// If a file is missing the game falls back to its built-in procedural art for that object.
import * as THREE from 'three';
import { Q } from './quality.js';
import { squeeze, squeezes } from './squeeze.js';
import { dropMats } from './mat.js';

const BASE = new URL('../../assets/', import.meta.url).href;
let man = null;                       // assets/manifest.json: { v, models: { id: {...} }, tex: { id: file } }
const models = new Map(), textures = new Map(), busy = new Map();
export const failed = new Set();

export async function manifest() {
  if (man) return man;
  try { const r = await fetch(BASE + 'manifest.json'); man = r.ok ? await r.json() : { v: 0, models: {}, tex: {} }; } catch (e) { man = { v: 0, models: {}, tex: {} }; }
  return man;
}
// Files are kept in the browser's own store under their version, so a second visit downloads nothing. Falls back to a plain download.
const STORE = 'spacedrake-v'; let box = null;
const store = () => (box || (box = (async () => { try { if (!self.caches || (/^(localhost|127\.)/.test(location.hostname) && !/store=1/.test(location.search))) return null; for (const k of await caches.keys()) if (k.startsWith(STORE) && k !== STORE + man.v + TAG && k.endsWith(TAG)) await caches.delete(k); return await caches.open(STORE + man.v + TAG); } catch (e) { return null; } })()));
const TAG = '@' + new URL(BASE).pathname;
const url = (f) => BASE + f + '?v=' + man.v;
export async function file(f, idle) {
  const c = await store(), u = url(f); try { const hit = c && await c.match(u); if (hit) return hit; } catch (e) { /* store unreadable: download */ }
  const r = await fetch(u, idle ? { priority: 'low' } : undefined); if (!r.ok) throw new Error(r.status); if (c) { const k = r.clone(); c.put(u, k).catch(() => {}); } return r;
}
// assets/needs.json (tools/needs.mjs): what every level uses, and where its portals lead
let needP = null;
export async function needsOf(id) {
  await manifest(); const N = await (needP || (needP = file('needs.json').then((r) => r.json()).catch(() => null))), L = N && N.levels[id]; if (!L) return null; const n = (a) => a.map((i) => N.names[i].slice(2)); return { m: n(L.m), t: n(L.t), next: L.next };
}
export const info = (id) => (man && man.models[id]) || null;
export const has = (id) => models.has(id);
export const model = (id) => models.get(id);
export const tex = (id) => textures.get(id) || null;

async function bitmap(blob) { return createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }
export const half = () => Q.name === 'low';   // the lowest level leaves out the largest size of every picture
function mkTex(bmp, srgb, repeat = true) {
  const big = Math.min(bmp.width, bmp.height) >= 16 && squeezes(), t = big ? squeeze(bmp, srgb, half() ? 1 : 0) : new THREE.Texture(bmp); if (big) bmp.close(); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = !big; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Q.aniso; t.needsUpdate = true; t.userData.keep = true;
  return t;
}

const once = (key, fn) => { let p = busy.get(key); if (!p) { p = fn().catch((e) => { failed.add(key); console.warn('asset', key, e.message || e); }).finally(() => busy.delete(key)); busy.set(key, p); } return p; };

export function loadTex(id) {
  if (textures.has(id)) return Promise.resolve();
  const f = man && man.tex[id]; if (!f) return Promise.resolve();
  return once('t:' + id, async () => {
    const r = await file(f.f);
    const t = mkTex(await bitmap(await r.blob()), f.srgb !== 0, !f.clamp); if (f.clampY) t.wrapT = THREE.ClampToEdgeWrapping; t.userData.half = half(); t.name = id; textures.set(id, t);
  });
}

const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export function loadModel(id) {
  if (models.has(id)) return Promise.resolve();
  const m = info(id); if (!m) return Promise.resolve();
  return once('m:' + id, async () => {
    const [r] = await Promise.all([file(m.f), lods()]), M = await parse(await r.arrayBuffer(), m, id); M.half = half(); models.set(id, M);
  });
}

// lighter triangle lists for the distance (tools/lods.mjs): assets/lods.bin = gzip( header length, header, low bytes, high bytes )
let light = null, lightP = null;
function lods() {
  return lightP || (lightP = (async () => { try {
    if (!self.DecompressionStream) return; const r = await file('lods.bin'), b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), m = (b.byteLength - 4 - n) / 2, lo = new Uint8Array(b, 4 + n, m), hi = new Uint8Array(b, 4 + n + m, m), d = new Uint16Array(m);
    for (let i = 0, p = 0; i < m; i++) { const z = lo[i] | hi[i] << 8; p = (p + ((z >> 1) ^ -(z & 1))) & 65535; d[i] = p; } light = { head, buf: d.buffer };
  } catch (e) { console.warn('light versions', e.message || e); } })());
}
// the same triangles in an order that lets the card reuse finished corners (Sander et al. 2007): a third of the vertex work
function tipsify(I, nv, K = 16) {
  const nt = I.length / 3, cnt = new Int32Array(nv + 1), left = new Int32Array(nv); for (let i = 0; i < I.length; i++) { cnt[I[i] + 1]++; left[I[i]]++; } for (let i = 0; i < nv; i++) cnt[i + 1] += cnt[i];
  const at = cnt.slice(), adj = new Int32Array(I.length); for (let i = 0; i < I.length; i++) adj[at[I[i]]++] = (i / 3) | 0;
  const C = new Int32Array(nv), done = new Uint8Array(nt), out = new I.constructor(I.length), D = new Int32Array(I.length), nb = []; let f = I.length ? I[0] : -1, s = K + 1, cur = 0, o = 0, dn = 0;
  while (f >= 0) {
    nb.length = 0; for (let a = cnt[f]; a < cnt[f + 1]; a++) { const t = adj[a]; if (done[t]) continue; done[t] = 1; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; out[o++] = v; D[dn++] = v; nb.push(v); left[v]--; if (s - C[v] > K) C[v] = s++; } }
    let best = -1, bp = -1; for (const v of nb) if (left[v] > 0) { const p = s - C[v] + 2 * left[v] <= K ? s - C[v] : 0; if (p > bp) { bp = p; best = v; } }
    if (best < 0) { while (dn) { const v = D[--dn]; if (left[v] > 0) { best = v; break; } } while (best < 0 && cur < nv) { if (left[cur] > 0) best = cur; else cur++; } } f = best;
  }
  return out;
}
// geo.userData.lods = [{ geo, err, n }] from full to lightest; err in metres, all share one set of corners
function addLods(g, id, k) {
  const L = [{ geo: g, err: 0, n: g.index ? g.index.count / 3 : 0 }], row = light && light.head[id] && light.head[id][k]; g.userData.lods = L; if (!row) return;
  for (const [off, n, err, el] of row) { const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(new THREE.BufferAttribute(el === 4 ? new Uint32Array(light.buf, off, n) : new Uint16Array(light.buf, off, n), 1)); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; h.userData.keep = true; h.userData.lods = L; L.push({ geo: h, err, n: n / 3 }); }
}

async function parse(buf, meta, id) {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a glb');
  const jl = dv.getUint32(12, true), js = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 20 + jl + 8;
  const acc = (i) => {
    const a = js.accessors[i], v = js.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type], off = bin + (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride;
    const el = T.BYTES_PER_ELEMENT * n;
    if (st && st !== el) { const ib = new THREE.InterleavedBuffer(new T(buf.slice(off, off + a.count * st)), st / T.BYTES_PER_ELEMENT); return new THREE.InterleavedBufferAttribute(ib, n, 0, !!a.normalized); }
    return new THREE.BufferAttribute(new T(buf.slice(off, off + a.count * el)), n, !!a.normalized);
  };
  const imgs = await Promise.all((js.images || []).map((im) => { const v = js.bufferViews[im.bufferView]; return bitmap(new Blob([new Uint8Array(buf, bin + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType })); }));
  const mats = (js.materials || []).map((mm) => {
    const p = mm.pbrMetallicRoughness || {}, o = {}, nm = (t) => { t.name = id; return t; };
    const get = (t, srgb) => (t ? nm(mkTex(imgs[js.textures[t.index].source], srgb, false)) : null);
    o.map = get(p.baseColorTexture, true); o.orm = get(p.metallicRoughnessTexture, false); o.normal = get(mm.normalTexture, false); o.emissive = get(mm.emissiveTexture, true); o.name = mm.name;
    return o;
  });
  // geometry per node; quantised positions are unpacked by the node transform, which is baked into `scale` / `offset` here
  const parts = [];
  js.nodes.forEach((nd) => {
    if (nd.mesh === undefined) return;
    for (const pr of js.meshes[nd.mesh].primitives) {
      const g = new THREE.BufferGeometry(), A = pr.attributes;
      const q = acc(A.POSITION), t = nd.translation || [0, 0, 0], s = nd.scale || [1, 1, 1], P = new Float32Array(q.count * 3);
      for (let i = 0; i < q.count; i++) { P[i * 3] = q.getX(i) * s[0] + t[0]; P[i * 3 + 1] = q.getY(i) * s[1] + t[1]; P[i * 3 + 2] = q.getZ(i) * s[2] + t[2]; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      if (A.NORMAL !== undefined) g.setAttribute('normal', acc(A.NORMAL));
      if (A.TEXCOORD_0 !== undefined) g.setAttribute('uv', acc(A.TEXCOORD_0));
      if (A.JOINTS_0 !== undefined) { g.setAttribute('skinIndex', acc(A.JOINTS_0)); g.setAttribute('skinWeight', acc(A.WEIGHTS_0)); }
      if (pr.indices !== undefined) { const i = acc(pr.indices); g.setIndex(new THREE.BufferAttribute(tipsify(i.array, q.count), 1)); }
      g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.keep = true; addLods(g, id, parts.length);
      parts.push({ name: nd.name, geo: g, mat: mats[pr.material] || null });
    }
  });
  return { id, meta, parts, joints: (js.extras && js.extras.joints) || null, extras: js.extras || {} };
}

// load everything a level needs; onProgress(0..1)
const stale = (o, h) => !o || (h && !half());   // missing, or still at half size from a lower graphics level
export async function preload(ids, texs, onProgress) {
  await manifest(); for (const t of new Set(texs)) { const x = textures.get(t); if (x && stale(x, x.userData.half)) { textures.delete(t); x.dispose(); } } for (const i of new Set(ids)) { const m = models.get(i); if (m && stale(m, m.half)) dropModel(i); }
  const jobs = [...new Set(texs)].filter((t) => man.tex[t] && !textures.has(t)).map((t) => () => loadTex(t)).concat([...new Set(ids)].filter((i) => man.models[i] && !models.has(i)).map((i) => () => loadModel(i)));
  let done = 0; const n = jobs.length; if (!n) { onProgress && onProgress(1); return 0; }
  const run = async () => { while (jobs.length) { await jobs.shift()(); done++; onProgress && onProgress(done / n); } };
  await Promise.all(Array.from({ length: 10 }, run));
  return n;
}
// only fetch the files into the browser's store, one at a time and at low priority: nothing is unpacked, so play never stutters
let ahead = 0;
export async function prefetch(ids, texs) {
  const me = ++ahead, c = navigator.connection; await manifest(); if (!(await store()) || (c && c.saveData)) return;
  for (const f of [...ids].filter((i) => man.models[i] && !models.has(i)).map((i) => man.models[i].f).concat([...texs].filter((t) => man.tex[t] && !textures.has(t)).map((t) => man.tex[t].f))) { if (me !== ahead) return; try { await (await file(f, true)).body?.cancel(); } catch (e) { return; } await new Promise((k) => setTimeout(k, 30)); }
}
export const stopPrefetch = () => { ahead++; };
function dropModel(id) { const m = models.get(id); if (!m) return; models.delete(id); for (const p of m.parts) { for (const l of p.geo.userData.lods || []) l.geo.dispose(); p.geo.dispose(); if (p.mat) { for (const k of ['map', 'orm', 'normal', 'emissive']) if (p.mat[k]) p.mat[k].dispose(); dropMats(p.mat.uid); } } }
// call between levels: whatever the next level does not use leaves the graphics card
export function keepOnly(ids, texs) { const a = new Set(ids), b = new Set(texs); for (const i of [...models.keys()]) if (!a.has(i)) dropModel(i); for (const [i, t] of [...textures]) if (!b.has(i)) { textures.delete(i); t.dispose(); } }
// shared assets outlive a level: sessions must not dispose them
export const keep = (o) => !!(o && o.userData && o.userData.keep);
