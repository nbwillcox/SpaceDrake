// Reachability over terrain AND boxes (pure): where can Cinder stand, and how does she get from one place to another?
// Used by the validator to prove that every gem, secret, mission target and lost dragon can be reached, that
// puzzles can always be solved, and that no place is a one-way trap.
//
// The model is deliberately a little weaker than the real controller, so "reachable here" means reachable in play:
//   walk / hop   to a neighbouring cell whose surface is at most JUMP_UP higher (any drop is allowed)
//   short jump   onto anything within HOP metres that is at most HOP_UP higher (up a bank, over a kerb, across a ditch)
//   jump + glide from a ledge: a short rise, then a straight glide losing 1 m of height per GLIDE m travelled
//   spring, vent launch to a known height, then glide
//   moving box   anywhere a moving platform passes is one place (you ride it)
//   slide        steep ground cannot be stood on or climbed, but Cinder slides down it
//   ceilings     to pass under a roof she must fit: the higher of the two footholds plus her height stays below it
import { P } from './controller.js';

export const CAP = { jumpUp: 1.7, apex: 2.0, run: 2.8, glide: 4.5, safety: 0.8, max: 30, hop: 3.3, hopUp: 1.5 };
// The other way round: everything the best player could do, with a little to spare. Used to prove that a lock cannot be skipped.
// Over level ground a charged jump and a glide carry 20 m; 4.5 m more for every metre of drop; nothing gets her 2 m up.
export const STRONG = { jumpUp: 2.1, max: 44, hop: 5, hopUp: 1.9, strong: true };
const MAXL = 5;

export class Reach {
  // o: { boxes (active collision boxes), liquidY, springs:[{x,z,y,power}], vents:[{x,z,y,h}] }
  constructor(spec, world, o = {}) {
    const n = this.n = spec.n, cs = this.cs = spec.cs, N = n * n, CP = this.cap = Object.assign({}, CAP, o.cap);
    this.size = spec.size;
    const liq = o.liquidY === undefined ? (spec.liquid ? spec.liquid.y : -1e9) : o.liquidY;
    this.cnt = new Uint8Array(N); this.H = new Float32Array(N * MAXL); this.T = new Float32Array(N); this.O = new Float32Array(N);
    this.ride = new Int16Array(N * MAXL); this.rides = []; this.sl = new Uint8Array(N * MAXL);
    const H = this.H, cnt = this.cnt;
    const add = (c, h, ride = 0, slope = 0) => { if (h <= liq + 0.25) return; const b = c * MAXL; for (let k = 0; k < cnt[c]; k++) if (Math.abs(H[b + k] - h) < 0.3) { if (ride) this.ride[b + k] = ride; if (!slope) this.sl[b + k] = 0; return; } if (cnt[c] >= MAXL) return; H[b + cnt[c]] = h; this.ride[b + cnt[c]] = ride; this.sl[b + cnt[c]] = slope; cnt[c]++; };
    const s = {};
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = j * n + i; world.sample((i + 0.5) * cs, (j + 0.5) * cs, s);
      this.T[c] = s.h; this.O[c] = s.h;
      if (i > 0 && j > 0 && i < n - 1 && j < n - 1) add(c, s.h, 0, s.ny >= P.walkN ? 0 : 1);
    }
    const boxes = (o.boxes || spec.boxes || []).filter((b) => !b.removed).sort((a, b) => a.min[1] - b.min[1]);   // from the ground up, so a wall over a closed gate counts as one wall
    const cellsOf = (x0, z0, x1, z1, fn) => { const i0 = Math.max(1, Math.ceil(x0 / cs - 0.5)), i1 = Math.min(n - 2, Math.floor(x1 / cs - 0.5)), j0 = Math.max(1, Math.ceil(z0 / cs - 0.5)), j1 = Math.min(n - 2, Math.floor(z1 / cs - 0.5)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * n + i); };
    for (const b of boxes) {
      if (b.move) continue;
      const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max;
      // ground inside a solid cannot be stood on (this is what makes walls and closed gates block)
      cellsOf(x0 - 0.45, z0 - 0.45, x1 + 0.45, z1 + 0.45, (c) => { const base = c * MAXL; for (let k = cnt[c] - 1; k >= 0; k--) { const h = H[base + k]; if (h > y0 - 0.85 && h < y1 - 0.3) { for (let m = k; m < cnt[c] - 1; m++) { H[base + m] = H[base + m + 1]; this.ride[base + m] = this.ride[base + m + 1]; this.sl[base + m] = this.sl[base + m + 1]; } cnt[c]--; } } if (y1 > this.O[c] && y0 < this.O[c] + 3) this.O[c] = y1; });
    }
    for (const b of boxes) { if (b.move) continue; const [x0, , z0] = b.min, [x1, y1, z1] = b.max; cellsOf(x0 + 0.05, z0 + 0.05, x1 - 0.05, z1 - 0.05, (c) => add(c, y1)); }
    // the top of a gate that touches the wall above it is not a place to stand
    for (const b of boxes) { if (b.move) continue; const y0 = b.min[1], y1 = b.max[1]; cellsOf(b.min[0] + 0.05, b.min[2] + 0.05, b.max[0] - 0.05, b.max[2] - 0.05, (c) => { const base = c * MAXL; for (let k = cnt[c] - 1; k >= 0; k--) { const h = H[base + k]; if (h > y0 - 0.85 && h < y1 - 0.3) { for (let m = k; m < cnt[c] - 1; m++) { H[base + m] = H[base + m + 1]; this.ride[base + m] = this.ride[base + m + 1]; this.sl[base + m] = this.sl[base + m + 1]; } cnt[c]--; } } }); }
    // moving platforms: stamp the top at 16 moments of the cycle; all of it is one "ride"
    for (const b of boxes) {
      if (!b.move) continue;
      const id = this.rides.length + 1; this.rides.push([]);
      const m = b.move, min = b.min0 || b.min, max = b.max0 || b.max;
      for (let q = 0; q < 16; q++) {
        const ph = (q / 16) * Math.PI * 2, sn = Math.sin(ph), cn = Math.cos(ph);
        const a = m.hold ? Math.max(-1, Math.min(1, sn * (1 + m.hold))) : sn, pl = m.circle ? (m.plane || 'xy') : null;
        const off = [0, 1, 2].map((k) => (m.circle ? (k === 'xyz'.indexOf(pl[0]) ? cn * m.circle : k === 'xyz'.indexOf(pl[1]) ? sn * m.circle : 0) : m.amp[k] * a));
        cellsOf(min[0] + off[0] + 0.05, min[2] + off[2] + 0.05, max[0] + off[0] - 0.05, max[2] + off[2] - 0.05, (c) => add(c, max[1] + off[1], id));
      }
    }
    for (let c = 0; c < N; c++) for (let k = 0; k < cnt[c]; k++) if (this.ride[c * MAXL + k]) this.rides[this.ride[c * MAXL + k] - 1].push(c * MAXL + k);
    // ceilings: the underside of the lowest box above each surface. Cinder (0.9 m tall) has to fit under it to pass.
    this.C = new Float32Array(N * MAXL).fill(1e9);
    for (const b of boxes) { if (b.move) continue; const y0 = b.min[1]; cellsOf(b.min[0] - 0.3, b.min[2] - 0.3, b.max[0] + 0.3, b.max[2] + 0.3, (c) => { for (let k = 0; k < cnt[c]; k++) { const u = c * MAXL + k; if (y0 > H[u] + 0.3 && y0 < this.C[u]) this.C[u] = y0; } }); }
    // launchers
    this.boost = new Map();
    const baseNode = (x, z, y) => { const c = this.cell(x, z); let best = -1, bd = 2.5; for (let k = 0; k < cnt[c]; k++) { const d = Math.abs(H[c * MAXL + k] - y); if (d < bd) { bd = d; best = c * MAXL + k; } } return best; };
    for (const sp of o.springs || []) { const u = baseNode(sp.x, sp.z, sp.y); if (u >= 0) this.boost.set(u, Math.max(this.boost.get(u) || -1e9, sp.y + 0.88 * (sp.power * sp.power) / 64)); }
    for (const v of o.vents || []) { const u = baseNode(v.x, v.z, v.y); if (u >= 0) this.boost.set(u, Math.max(this.boost.get(u) || -1e9, v.y + v.h - 1.6)); }
    // links the bot proves with the real controller (jumps, bridges, ferries, vent and spring hops): trusted both ways unless one-way
    this.tele = new Map(); this.teleBack = new Map();
    for (const l of o.links || []) { const a = baseNode(l.a[0], l.a[1], l.a[2]), b = baseNode(l.b[0], l.b[1], l.b[2]); if (a < 0 || b < 0) continue; const link = (u, v) => { (this.tele.get(u) || this.tele.set(u, []).get(u)).push(v); (this.teleBack.get(v) || this.teleBack.set(v, []).get(v)).push(u); }; link(a, b); if (!l.oneWay) link(b, a); }
    // offsets for long edges, nearest first
    const R = CP.max; this.offs = [];
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { const d = Math.hypot(di, dj) * cs; if (d > 1.5 && d <= R) this.offs.push([di, dj, d]); }
    this.offs.sort((a, b) => a[2] - b[2]);
    this.hops = this.offs.filter((o2) => o2[2] <= CP.hop);
  }
  // does a move between surfaces u and v fit under whatever roof is over either of them?
  _fits(u, v) { const top = Math.max(this.H[u], this.H[v]) + 0.9; return top <= this.C[u] && top <= this.C[v]; }
  cell(x, z) { const n = this.n; return Math.max(1, Math.min(n - 2, Math.floor(z / this.cs))) * n + Math.max(1, Math.min(n - 2, Math.floor(x / this.cs))); }

  // is the straight flight from u (launch height hA) to (c2 at h2), d metres away, clear of terrain and boxes?
  // (near either end, ground no higher than the ledge being left or landed on is not an obstacle: that is just its lip)
  _clear(c, c2, hA, h2, d, run, hS = hA - CAP.apex) {
    const n = this.n, i0 = c % n, j0 = (c / n) | 0, i1 = c2 % n, j1 = (c2 / n) | 0, steps = Math.ceil(d / this.cs);
    for (let s = 1; s < steps; s++) {
      const f = s / steps, cc = Math.round(j0 + (j1 - j0) * f) * n + Math.round(i0 + (i1 - i0) * f), dd = f * d;
      const fh = dd < run ? hA - CAP.apex + CAP.apex * Math.min(1, dd / Math.max(0.01, run)) : hA - (dd - run) / Math.max(0.01, d - run) * (hA - h2);
      const o = this.O[cc]; if (o <= fh - 0.15) continue;
      if ((dd <= 1.6 && o <= hS + 0.6) || (d - dd <= 1.6 && o <= h2 + 0.6)) continue;
      return false;
    }
    return true;
  }
  // can a jump+glide (or a launch to `apexH`) carry from height h at distance d to a surface at h2?
  _far(h, h2, d, apexH) {
    if (this.cap.strong) { const e = h2 - (apexH === undefined ? h : apexH); return apexH === undefined ? e <= 1.9 && d <= Math.min(this.cap.max, 20.5 - (e > 0 ? 6 : 4.6) * e) : e <= 0.5 && d <= Math.min(this.cap.max, 14 - 4.6 * e); }
    if (apexH !== undefined) return h2 <= apexH - 0.4 && d <= Math.min(CAP.max, 1 + CAP.safety * CAP.glide * (apexH - h2));
    const dh = h2 - h; return dh <= 1.4 && d <= Math.min(CAP.max, CAP.safety * (CAP.run + CAP.glide * (CAP.apex - dh)));
  }
  _takeoff(u) {
    const n = this.n, c = (u / MAXL) | 0, h = this.H[u];
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const c2 = c + dj * n + di; let best = -1e9;
      for (let k = 0; k < this.cnt[c2]; k++) { const h2 = this.H[c2 * MAXL + k]; if (h2 <= h + this.cap.jumpUp && h2 > best) best = h2; }
      if (best < h - 0.6) return true;
    }
    return false;
  }

  // forward flood from points [[x,z], ...]. Returns a Uint8Array over nodes (cell * MAXL + layer).
  flood(starts) {
    const n = this.n, H = this.H, cnt = this.cnt, sl = this.sl, F = new Uint8Array(n * n * MAXL), q = [];
    // par remembers how each spot was first reached, so a surprising route can be traced back (see trace())
    const par = this.par = new Int32Array(n * n * MAXL).fill(-1); let cur = -1;
    const push = (u) => { if (!F[u]) { F[u] = 1; par[u] = cur; q.push(u); const r = this.ride[u]; if (r) for (const v of this.rides[r - 1]) if (!F[v]) { F[v] = 1; par[v] = u; q.push(v); } } };
    for (const [x, z, y] of starts) { const c = this.cell(x, z); let best = -1, bd = 1e9; for (let k = 0; k < cnt[c]; k++) { const d = Math.abs(H[c * MAXL + k] - (y === undefined ? this.T[c] : y)); if (d < bd) { bd = d; best = c * MAXL + k; } } if (best >= 0) push(best); }
    this.tk = new Uint8Array(n * n * MAXL);
    while (q.length) {
      const u = q.pop(), c = (u / MAXL) | 0, h = H[u]; cur = u;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const c2 = c + dj * n + di;
        for (let k = 0; k < cnt[c2]; k++) { const v = c2 * MAXL + k; if (!F[v] && H[v] - h <= (sl[v] ? 0.3 : sl[u] ? 0.1 : this.cap.jumpUp) && this._fits(u, v)) push(v); }
      }
      if (sl[u]) continue;     // sliding: no jumping, no gliding, only down
      const tl = this.tele.get(u); if (tl) for (const v of tl) push(v);
      for (const [di, dj, d] of this.hops) {
        const i = (c % n) + di, j = ((c / n) | 0) + dj; if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) continue;
        const c2 = j * n + i;
        for (let k = 0; k < cnt[c2]; k++) { const v = c2 * MAXL + k; if (!F[v] && !sl[v] && H[v] - h <= this.cap.hopUp && this._fits(u, v) && this._clear(c, c2, Math.max(h, H[v]) + 1.9, H[v], d, 0.01, h)) push(v); }
      }
      const apexH = this.boost.get(u), tk = this._takeoff(u);
      if (tk) this.tk[u] = 1;
      if (!tk && apexH === undefined) continue;
      const i0 = c % n, j0 = (c / n) | 0;
      for (const [di, dj, d] of this.offs) {
        const i = i0 + di, j = j0 + dj; if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) continue;
        const c2 = j * n + i;
        for (let k = 0; k < cnt[c2]; k++) {
          const v = c2 * MAXL + k; if (F[v] || sl[v] || this.C[v] < 1e8 || this.C[u] < 1e8) continue;   // no gliding out from, or in under, a roof
          const h2 = H[v];
          if (tk && this._far(h, h2, d) && this._clear(c, c2, h + CAP.apex, h2, d, CAP.run)) push(v);
          else if (apexH !== undefined && this._far(h, h2, d, apexH) && this._clear(c, c2, apexH, h2, d, 0, apexH)) push(v);
        }
      }
    }
    return F;
  }

  // Which of the flooded nodes can get back to the start? (Anything that cannot is a one-way trap.)
  back(F, starts) {
    const n = this.n, H = this.H, cnt = this.cnt, sl = this.sl, B = new Uint8Array(F.length), q = [];
    const push = (u) => { if (F[u] && !B[u]) { B[u] = 1; q.push(u); const r = this.ride[u]; if (r) for (const v of this.rides[r - 1]) if (F[v] && !B[v]) { B[v] = 1; q.push(v); } } };
    for (const [x, z, y] of starts) { const c = this.cell(x, z); let best = -1, bd = 1e9; for (let k = 0; k < cnt[c]; k++) { const d = Math.abs(H[c * MAXL + k] - (y === undefined ? this.T[c] : y)); if (d < bd) { bd = d; best = c * MAXL + k; } } if (best >= 0) push(best); }
    const boosts = [...this.boost.entries()];
    while (q.length) {
      const v = q.pop(), c = (v / MAXL) | 0, h2 = H[v], i0 = c % n, j0 = (c / n) | 0;
      const tb = this.teleBack.get(v); if (tb) for (const u of tb) push(u);
      for (const [di, dj, d] of this.hops) {
        const i = i0 + di, j = j0 + dj; if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) continue;
        const c1 = j * n + i;
        for (let k = 0; k < cnt[c1]; k++) { const u = c1 * MAXL + k; if (F[u] && !B[u] && !sl[u] && !sl[v] && h2 - H[u] <= this.cap.hopUp && this._fits(u, v) && this._clear(c1, c, Math.max(h2, H[u]) + 1.9, h2, d, 0.01, H[u])) push(u); }
      }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const c1 = c + dj * n + di;
        for (let k = 0; k < cnt[c1]; k++) { const u = c1 * MAXL + k; if (F[u] && !B[u] && h2 - H[u] <= (sl[v] ? 0.3 : sl[u] ? 0.1 : this.cap.jumpUp) && this._fits(u, v)) push(u); }
      }
      if (sl[v] || this.C[v] < 1e8) continue;     // nothing jumps or glides onto a slide, or in under a roof
      for (const [di, dj, d] of this.offs) {
        const i = i0 + di, j = j0 + dj; if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) continue;
        const c1 = j * n + i;
        for (let k = 0; k < cnt[c1]; k++) { const u = c1 * MAXL + k; if (!F[u] || B[u] || !this.tk[u] || this.C[u] < 1e8) continue; if (this._far(H[u], h2, d) && this._clear(c1, c, H[u] + CAP.apex, h2, d, CAP.run)) push(u); }
      }
      for (const [u, apexH] of boosts) { if (!F[u] || B[u]) continue; const c1 = (u / MAXL) | 0, d = Math.hypot((c1 % n) - i0, ((c1 / n) | 0) - j0) * this.cs; if (this._far(H[u], h2, d, apexH) && this._clear(c1, c, apexH, h2, d, 0, apexH)) push(u); }
    }
    return B;
  }

  // is there a flooded standing spot from which a thing at (x, z, y) can be touched? y undefined = on the ground there.
  near(F, x, z, y, rad = 1.6, up = 2.5, down = 1.2) {
    const n = this.n, cs = this.cs, r = Math.ceil(rad / cs), i0 = Math.floor(x / cs), j0 = Math.floor(z / cs);
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const i = i0 + di, j = j0 + dj; if (i < 1 || j < 1 || i >= n - 1 || j >= n - 1) continue;
      if (Math.hypot((i + 0.5) * cs - x, (j + 0.5) * cs - z) > rad + 0.5) continue;
      const c = j * n + i;
      for (let k = 0; k < this.cnt[c]; k++) { const u = c * MAXL + k; if (!F[u] || this.sl[u]) continue; if (y === undefined) { if (Math.abs(this.H[u] - this.groundAt(x, z, this.H[u])) < 2.6) return true; } else if (y - this.H[u] <= up && this.H[u] - y <= down) return true; }
    }
    return false;
  }
  // nearest standable height at (x,z) to a reference height
  groundAt(x, z, ref) { const c = this.cell(x, z); let best = this.T[c], bd = 1e9; for (let k = 0; k < this.cnt[c]; k++) { const d = Math.abs(this.H[c * MAXL + k] - ref); if (d < bd) { bd = d; best = this.H[c * MAXL + k]; } } return best; }
  // the route by which the flood first reached the surface nearest (x, z, y): a list of [x, y, z] waypoints (jumps only)
  trace(x, z, y) { const c = this.cell(x, z); let u = -1, bd = 1e9; for (let k = 0; k < this.cnt[c]; k++) { const d = Math.abs(this.H[c * MAXL + k] - y); if (d < bd) { bd = d; u = c * MAXL + k; } } const out = []; let last = null; for (let g = 0; u >= 0 && g < 100000; g++) { const cc = (u / MAXL) | 0, p = [cc % this.n, +this.H[u].toFixed(1), (cc / this.n) | 0]; if (!last || Math.hypot(p[0] - last[0], p[2] - last[2]) > 1.6 || Math.abs(p[1] - last[1]) > 1.2) out.push(p); last = p; u = this.par[u]; } return out; }
  count(F) { let s = 0; for (let i = 0; i < F.length; i++) if (F[i] && !this.sl[i]) s++; return s; }
  // where are the nodes of A that are missing from B? (for messages)
  diff(A, Bm, max = 3, minH = -1e9) { const out = []; let cntD = 0; for (let u = 0; u < A.length; u++) if (A[u] && !Bm[u] && !this.sl[u] && this.H[u] >= minH) { cntD++; if (out.length < max && cntD % 40 === 1) { const c = (u / MAXL) | 0; out.push([(c % this.n) + 0.5, +this.H[u].toFixed(1), ((c / this.n) | 0) + 0.5]); } } return { count: cntD, at: out }; }
}
