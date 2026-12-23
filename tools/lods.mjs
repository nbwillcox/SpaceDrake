// Makes lighter versions of every model for the distance: node tools/lods.mjs   ->  assets/lods.bin
// The .glb files are only read. A light version is just a shorter list of triangles over the model's own vertices, so it
// needs no textures, no normals and no skin weights of its own. Edge collapse with quadric error (Garland & Heckbert 1997),
// moving onto existing vertices only; the error of each version is stored in metres, so the game can pick by what would show.
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DIR = path.join(ROOT, 'assets/models');
const STEPS = [0.42, 0.17, 0.065, 0.025], LEAFY = new Set(['pine', 'oak', 'blossom', 'glowtree', 'fern', 'flowers', 'thicket', 'gnarled', 'charred']);

const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, MX = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
function parts(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), js = JSON.parse(b.subarray(20, 20 + jl).toString()), base = 20 + jl + 8, ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  const acc = (i) => {
    const a = js.accessors[i], v = js.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type], el = T.BYTES_PER_ELEMENT, st = v.byteStride || el * n, o = base + (v.byteOffset || 0) + (a.byteOffset || 0), src = new T(ab.slice(o, o + (a.count - 1) * st + el * n)), out = new Float64Array(a.count * n);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const q = src[k * st / el + c]; out[k * n + c] = a.normalized ? q / MX[a.componentType] : q; } return out;
  };
  const out = [];
  for (const nd of js.nodes) { if (nd.mesh === undefined) continue; for (const pr of js.meshes[nd.mesh].primitives) {
    const p = acc(pr.attributes.POSITION), t = nd.translation || [0, 0, 0], s = nd.scale || [1, 1, 1]; for (let i = 0; i < p.length; i++) p[i] = p[i] * s[i % 3] + t[i % 3];
    out.push({ name: nd.name, p, n: acc(pr.attributes.NORMAL), uv: pr.attributes.TEXCOORD_0 === undefined ? null : acc(pr.attributes.TEXCOORD_0), i: Uint32Array.from(acc(pr.indices)) });
  } }
  return out;
}

// loose: leaves and needles are one colour all over, so a shifted texture hardly shows and counts for little
export function simplify(P, N, UV, idx, targets, loose = false) {
  const nv = P.length / 3, nt = idx.length / 3, grp = new Int32Array(nv), key = new Map(), gp = [];
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const size = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), eps = size * 2e-5;
  // corners at the same place (they differ in texture position or normal) move together
  for (let v = 0; v < nv; v++) { const k = Math.round(P[v * 3] / eps) + ',' + Math.round(P[v * 3 + 1] / eps) + ',' + Math.round(P[v * 3 + 2] / eps); let g = key.get(k); if (g === undefined) { g = key.size; key.set(k, g); gp.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } grp[v] = g; }
  const ng = key.size, T = Int32Array.from(idx), dead = new Uint8Array(nt), adj = Array.from({ length: ng }, () => []), Q = new Float64Array(ng * 11), gone = new Uint8Array(ng), ver = new Int32Array(ng); let live = nt;
  const X = (g) => gp[g * 3], Y = (g) => gp[g * 3 + 1], Z = (g) => gp[g * 3 + 2];
  const plane = (g, a, b, c, d, w) => { const o = g * 11; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; Q[o + 10] += w; };
  const cross = (a, b, c) => { const ax = X(b) - X(a), ay = Y(b) - Y(a), az = Z(b) - Z(a), bx = X(c) - X(a), by = Y(c) - Y(a), bz = Z(c) - Z(a); return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]; };
  const edges = new Map(); let A3 = 0, A2 = 0;
  for (let t = 0; t < nt; t++) {
    const w = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], g = w.map((v) => grp[v]); if (g[0] === g[1] || g[1] === g[2] || g[0] === g[2]) { dead[t] = 1; live--; continue; }
    let [nx, ny, nz] = cross(g[0], g[1], g[2]); const L = Math.hypot(nx, ny, nz) || 1e-20; nx /= L; ny /= L; nz /= L; const d = -(nx * X(g[0]) + ny * Y(g[0]) + nz * Z(g[0]));
    A3 += L / 2; if (UV) A2 += Math.abs((UV[w[1] * 2] - UV[w[0] * 2]) * (UV[w[2] * 2 + 1] - UV[w[0] * 2 + 1]) - (UV[w[2] * 2] - UV[w[0] * 2]) * (UV[w[1] * 2 + 1] - UV[w[0] * 2 + 1])) / 2;
    for (let k = 0; k < 3; k++) {
      adj[g[k]].push(t); plane(g[k], nx, ny, nz, d, L / 2); const b = (k + 1) % 3, up = g[k] < g[b], e = up ? g[k] * ng + g[b] : g[b] * ng + g[k], wa = up ? w[k] : w[b], wb = up ? w[b] : w[k];
      let E = edges.get(e); if (!E) edges.set(e, (E = { n: 0, wa, wb, seam: false, nx, ny, nz })); else if (E.wa !== wa || E.wb !== wb) E.seam = true; E.n++;
    }
  }
  const uvm = UV && A2 > 1e-9 ? Math.sqrt(A3 / A2) : 1;   // metres per unit of texture space
  // open borders and texture seams keep their line
  for (const [e, E] of edges) {
    if (E.n === 2 && !E.seam) continue; const a = Math.floor(e / ng), b = e % ng, ex = X(b) - X(a), ey = Y(b) - Y(a), ez = Z(b) - Z(a), L2 = ex * ex + ey * ey + ez * ez;
    let nx = ey * E.nz - ez * E.ny, ny = ez * E.nx - ex * E.nz, nz = ex * E.ny - ey * E.nx; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
    const d = -(nx * X(a) + ny * Y(a) + nz * Z(a)), w = L2 * (E.n === 1 ? (loose ? 0.3 : 3) : loose ? 0.05 : 0.35); plane(a, nx, ny, nz, d, w); plane(b, nx, ny, nz, d, w);
  }
  // heap of [cost, from, to, version of from, version of to, cost the other way round]
  const H = [];
  const push = (c) => { let i = H.length; H.push(c); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= c[0]) break; H[i] = H[p]; i = p; } H[i] = c; };
  const pop = () => { const r = H[0], c = H.pop(); if (H.length) { let i = 0; const n = H.length; for (;;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && H[k + 1][0] < H[k][0]) k++; if (H[k][0] >= c[0]) break; H[i] = H[k]; i = k; } H[i] = c; } return r; };
  const evalQ = (u, v) => { const x = X(v), y = Y(v), z = Z(v); let s = 0, w = 0; for (const g of [u, v]) { const o = g * 11; s += Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]; w += Q[o + 10]; } return Math.max(0, s) / (w || 1); };
  const nd = (a, b) => 1 - (N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2]);
  // where every corner of u goes on v: along a shared edge if there is one, else the nearest place on the texture (at a price)
  const map = new Map();
  const corners = (u, v) => {
    map.clear(); let pen = 0; const need = new Set(), have = new Set();
    for (const t of adj[v]) if (!dead[t]) for (let k = 0; k < 3; k++) if (grp[T[t * 3 + k]] === v) have.add(T[t * 3 + k]);
    for (const t of adj[u]) { if (dead[t]) continue; let wu = -1, wv = -1; for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (grp[w] === u) wu = w; else if (grp[w] === v) wv = w; } if (wv >= 0) { if (!map.has(wu)) map.set(wu, wv); } else need.add(wu); }
    const real = Math.hypot(X(u) - X(v), Y(u) - Y(v), Z(u) - Z(v));
    for (const w of need) {
      let best = map.has(w) ? map.get(w) : -1;
      if (best < 0) { let bd = 1e9; for (const q of have) { const d = (UV ? Math.hypot(UV[q * 2] - UV[w * 2], UV[q * 2 + 1] - UV[w * 2 + 1]) * uvm : 0) + nd(q, w) * size * 0.02; if (d < bd) { bd = d; best = q; } } if (best < 0) return -1; pen += Math.min(size * 0.2, Math.max(0, bd - real * 1.5)) ** 2 * 0.12; map.set(w, best); }
      pen += (nd(best, w) * size * 0.006) ** 2;
    }
    return loose ? pen * 0.03 : pen;
  };
  const flips = (u, v) => { for (const t of adj[u]) { if (dead[t]) continue; const g = [grp[T[t * 3]], grp[T[t * 3 + 1]], grp[T[t * 3 + 2]]]; if (g.includes(v)) continue; const a = cross(...g), b = cross(...g.map((x) => (x === u ? v : x))), la = Math.hypot(...a), lb = Math.hypot(...b); if (lb < 1e-14 || a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.2 * la * lb) return true; } return false; };
  const offer = (u, v) => { const a = corners(u, v), ca = a < 0 ? 1e9 : evalQ(u, v) + a, b = corners(v, u), cb = b < 0 ? 1e9 : evalQ(v, u) + b; if (ca <= cb) push([ca, u, v, ver[u], ver[v], cb]); else push([cb, v, u, ver[v], ver[u], ca]); };
  for (const e of edges.keys()) offer(Math.floor(e / ng), e % ng);
  const out = []; let err = 0, k = 0;
  // the triangles that are left, without loose crumbs smaller than the error
  const snap = () => {
    const par = new Map(), find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; }, box = new Map();
    for (let t = 0; t < nt; t++) if (!dead[t]) { const g = [0, 1, 2].map((c) => grp[T[t * 3 + c]]); for (const q of g) if (!par.has(q)) par.set(q, q); par.set(find(g[0]), find(g[1])); par.set(find(g[1]), find(g[2])); }
    for (const g of par.keys()) { const r = find(g); let b = box.get(r); if (!b) box.set(r, (b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], gp[g * 3 + c]); b[c + 3] = Math.max(b[c + 3], gp[g * 3 + c]); } }
    const I = []; for (let t = 0; t < nt; t++) if (!dead[t]) { const b = box.get(find(grp[T[t * 3]])); if (Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > err * 1.6) I.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); } return I;
  };
  while (H.length && k < targets.length) {
    const [cost, u, v, vu, vv, other] = pop(); if (gone[u] || gone[v] || ver[u] !== vu || ver[v] !== vv || cost >= 1e8) continue;
    if (Math.sqrt(cost) > size * 0.12) break;
    if (flips(u, v)) { if (other < 1e8) push([other, v, u, vv, vu, 1e9]); continue; }
    corners(u, v); const m = new Map(map), geo = evalQ(u, v); err = Math.max(err, Math.sqrt(geo + cost - geo)); gone[u] = 1;
    for (const t of adj[u]) { if (dead[t]) continue; let hit = false; for (let q = 0; q < 3; q++) if (grp[T[t * 3 + q]] === v) hit = true; if (hit) { dead[t] = 1; live--; continue; } for (let q = 0; q < 3; q++) { const w = T[t * 3 + q]; if (grp[w] === u) T[t * 3 + q] = m.get(w); } adj[v].push(t); }
    adj[v] = adj[v].filter((t) => !dead[t]); for (let q = 0; q < 11; q++) Q[v * 11 + q] += Q[u * 11 + q]; ver[v]++;
    const nb = new Set(); for (const t of adj[v]) for (let q = 0; q < 3; q++) { const g = grp[T[t * 3 + q]]; if (g !== v) nb.add(g); } for (const g of nb) offer(v, g);
    while (k < targets.length && live <= targets[k]) { out.push({ i: snap(), err }); k++; }
  }
  return { out, size };
}

// triangle order for the graphics card's vertex cache (Sander et al. 2007, "Tipsify")
export function tipsify(I, nv, K = 16) {
  const nt = I.length / 3, cnt = new Int32Array(nv + 1); for (const v of I) cnt[v + 1]++; for (let i = 0; i < nv; i++) cnt[i + 1] += cnt[i];
  const at = cnt.slice(), adj = new Int32Array(I.length); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) adj[at[I[t * 3 + k]]++] = t;
  const left = new Int32Array(nv); for (const v of I) left[v]++; const C = new Int32Array(nv), done = new Uint8Array(nt), out = [], D = []; let f = I.length ? I[0] : -1, s = K + 1, cur = 0;
  while (f >= 0) {
    const nb = []; for (let a = cnt[f]; a < cnt[f + 1]; a++) { const t = adj[a]; if (done[t]) continue; done[t] = 1; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; out.push(v); D.push(v); nb.push(v); left[v]--; if (s - C[v] > K) C[v] = s++; } }
    let best = -1, bp = -1; for (const v of nb) if (left[v] > 0) { const p = s - C[v] + 2 * left[v] <= K ? s - C[v] : 0; if (p > bp) { bp = p; best = v; } }
    if (best < 0) { while (D.length) { const v = D.pop(); if (left[v] > 0) { best = v; break; } } while (best < 0 && cur < nv) { if (left[cur] > 0) best = cur; else cur++; } } f = best;
  }
  return out;
}
const acmr = (I, K = 16) => { const q = []; let miss = 0; for (const v of I) if (!q.includes(v)) { miss++; q.push(v); if (q.length > K) q.shift(); } return miss / (I.length / 3); };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith('-')), head = {}, bufs = []; let off = 0, full = 0, a0 = 0;
  for (const f of fs.readdirSync(DIR).filter((q) => q.endsWith('.glb')).sort()) {
    const id = f.slice(0, -4); if (only.length && !only.includes(id)) continue; const row = [];
    for (const p of parts(path.join(DIR, f))) {
      const nt = p.i.length / 3; full += nt; a0 += acmr(p.i) * nt; if (nt < 200) { row.push([]); continue; }
      const { out, size } = simplify(p.p, p.n, p.uv, p.i, STEPS.map((s) => Math.max(40, Math.round(nt * s))), LEAFY.has(id)), lods = []; let prev = nt;
      for (const o of out) { if (o.i.length / 3 > prev * 0.75 || o.i.length < 60) continue; prev = o.i.length / 3; const I = tipsify(o.i, p.p.length / 3), b = p.p.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I); bufs.push(Buffer.from(b.buffer)); lods.push([off, I.length, +o.err.toPrecision(3), b.BYTES_PER_ELEMENT]); off += b.byteLength; if (off % 4) { bufs.push(Buffer.alloc(4 - off % 4)); off += 4 - off % 4; } }
      row.push(lods); if (only.length || process.argv.includes('-v')) console.log(id, p.name, nt, '->', lods.map((l) => l[1] / 3 + ' (' + (l[2] / size * 100).toFixed(2) + '%)').join('  '));
    }
    head[id] = row;
  }
  console.log('models', Object.keys(head).length, ' triangles', full, ' light versions', (off / 1e6).toFixed(2), 'MB  vertex cache misses per triangle in the models', (a0 / full).toFixed(2));
  if (!only.length) { let j = Buffer.from(JSON.stringify(head)); while ((j.length + 4) % 4) j = Buffer.concat([j, Buffer.from(' ')]); const n = Buffer.alloc(4), raw = Buffer.concat(bufs), d = new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), lo = Buffer.alloc(d.length), hi = Buffer.alloc(d.length); n.writeUInt32LE(j.length);
    // each number as the step from the one before, low bytes first and high bytes after: packs to a third
    for (let i = 0, p = 0; i < d.length; i++) { const s = (d[i] - p) & 65535, z = ((s << 1) ^ (s & 32768 ? 65535 : 0)) & 65535; p = d[i]; lo[i] = z & 255; hi[i] = z >> 8; }
    const z = zlib.gzipSync(Buffer.concat([n, j, lo, hi]), { level: 9 }); fs.writeFileSync(path.join(ROOT, 'assets/lods.bin'), z); console.log('wrote assets/lods.bin', (z.length / 1e6).toFixed(2), 'MB'); }
}
