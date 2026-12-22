// Soft cumulus for the flight levels: camera-facing puffs with eroded edges, lit from the sun's side and shaded
// underneath, sorted back to front and drawn in one call.
import * as THREE from 'three';
import { U } from './env.js';

let _n = null;
function noiseTex() {                                            // tileable cloud noise, 128 px
  if (_n) return _n; const N = 128, a = new Float32Array(N * N), d = new Uint8Array(N * N * 4), h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  let amp = 0.5; for (const p of [4, 8, 16, 32]) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * p, v = y / N * p, i = Math.floor(u), j = Math.floor(v); let f = u - i, g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const q = (s, t) => h((i + s) % p, (j + t) % p, p); a[y * N + x] += amp * ((q(0, 0) * (1 - f) + q(1, 0) * f) * (1 - g) + (q(0, 1) * (1 - f) + q(1, 1) * f) * g); } amp *= 0.55; }
  let lo = 9, hi = -9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < N * N; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255 * (a[i] - lo) / (hi - lo); d[i * 4 + 3] = 255; }
  _n = new THREE.DataTexture(d, N, N); _n.wrapS = _n.wrapT = THREE.RepeatWrapping; _n.magFilter = THREE.LinearFilter; _n.minFilter = THREE.LinearMipmapLinearFilter; _n.generateMipmaps = true; _n.needsUpdate = true; return _n;
}

const VS = `attribute vec3 iPos, iDir; attribute vec4 iPar; varying vec2 vQ; varying vec4 vPar; varying vec3 vDir;
#include <fog_pars_vertex>
void main(){ vQ = position.xy; vPar = iPar; vDir = (viewMatrix * vec4(iDir, 0.0)).xyz; vec4 mvPosition = modelViewMatrix * vec4(iPos, 1.0); mvPosition.xy += position.xy * iPar.x * vec2(1.0, 0.84); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const FS = `uniform sampler2D tN; uniform vec3 cLit, cShade; uniform float uTime; varying vec2 vQ; varying vec4 vPar; varying vec3 vDir;
#include <common>
#include <fog_pars_fragment>
void main(){
  float r2 = dot(vQ, vQ); if (r2 > 1.0) discard; float c = cos(vPar.y), s = sin(vPar.y); vec2 uv = mat2(c, s, -s, c) * vQ * 0.34 + vPar.y;
  float n = texture2D(tN, uv + uTime * 0.0035).r * 0.65 + texture2D(tN, uv * 2.7 - uTime * 0.005).r * 0.35;
  float a = smoothstep(0.1, 0.46, 1.0 - sqrt(r2) + (n - 0.55) * 0.85); if (a < 0.01) discard;
  vec3 nv = normalize(vec3(vQ + (n - 0.5) * 0.5, sqrt(1.0 - r2) * 0.8) * 0.75 + vDir), L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  float lit = clamp(dot(nv, L) * 0.55 + 0.5, 0.0, 1.0); lit = lit * (0.45 + 0.55 * smoothstep(0.0, 0.75, vPar.z + vQ.y * 0.28)) + (n - 0.5) * 0.3;
  vec3 col = mix(cShade, cLit, clamp(lit, 0.0, 1.0)); col += cLit * pow(max(dot(normalize(vFogV), uSunDir), 0.0), 10.0) * (1.0 - a) * 0.8;   // silver lining
  vec4 fg = fogAt(); col = mix(col, fg.rgb, fg.a * 0.6);
  gl_FragColor = vec4(col, a * vPar.w * smoothstep(4.0, 22.0, length(vFogV)));
}`;

// spots: [{x, y, z, s}] cloud centres and sizes; r: seeded random
export function makeClouds(spots, look, r, puffs = 22) {
  const P = []; for (const c of spots) {
    const a = r() * 6.283, ca = Math.cos(a), sa = Math.sin(a), lobes = [0, 1, 2].map((i) => ({ u: (i - 1) * (0.55 + r() * 0.25), h: i === 1 ? 1 : 0.5 + r() * 0.35 }));
    for (let j = 0; j < puffs; j++) {
      const L = lobes[j % 3], t = r(), v = t * L.h, w = 1 - t * 0.62, u = L.u + (r() - 0.5) * 0.9 * w, q = (r() - 0.5) * 0.8 * w, size = c.s * (0.62 - 0.24 * t + r() * 0.16) * (Math.abs(u) > 0.75 ? 0.72 : 1);
      const x = u * c.s * 1.75, y = v * c.s * 0.95, z = q * c.s * 1.5, l = Math.hypot(x, y * 1.6 - c.s * 0.2, z) || 1;
      P.push([c.x + ca * x - sa * z, c.y + y + size * 0.3, c.z + sa * x + ca * z, (ca * x - sa * z) / l, (y * 1.6 - c.s * 0.2) / l, (sa * x + ca * z) / l, size, r() * 6.283, v, 0.86 + r() * 0.12]);
    }
  }
  const N = P.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
  const A = { iPos: 3, iDir: 3, iPar: 4 }; for (const k in A) { const b = new THREE.InstancedBufferAttribute(new Float32Array(N * A[k]), A[k]); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
  const col = (h) => new THREE.Color(h), lit = col(look.sun).multiplyScalar(look.sunI * 0.27).lerp(col(0xffffff), 0.55), shade = col(look.hemiSky).lerp(col(look.fog), 0.45).multiplyScalar(0.62 * Math.min(1.2, look.hemi));
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, fog: true, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { tN: { value: noiseTex() }, cLit: { value: lit }, cShade: { value: shade } }, U) });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; const last = new THREE.Vector3(1e9, 0, 0), v = new THREE.Vector3();
  mesh.userData.sort = (cam) => {                                // far puffs first; only when the camera has moved a little
    v.copy(cam.position).sub(mesh.position); if (v.distanceToSquared(last) < 16) return; last.copy(v); for (const p of P) p.k = (p[0] - v.x) ** 2 + (p[1] - v.y) ** 2 + (p[2] - v.z) ** 2; P.sort((a, b) => b.k - a.k);
    const { iPos, iDir, iPar } = g.attributes; for (let i = 0; i < N; i++) { const p = P[i]; iPos.array.set([p[0], p[1], p[2]], i * 3); iDir.array.set([p[3], p[4], p[5]], i * 3); iPar.array.set([p[6], p[7], p[8], p[9]], i * 4); } iPos.needsUpdate = iDir.needsUpdate = iPar.needsUpdate = true;
  };
  mesh.userData.sort({ position: new THREE.Vector3() }); return mesh;
}
