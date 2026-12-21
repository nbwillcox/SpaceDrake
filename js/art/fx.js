// Particles: every flame, spark, puff and sparkle in one instanced draw call.
// Each particle is a camera-facing quad shaped in the shader: 0 soft glow, 1 flame tongue, 2 smoke puff, 3 streak (stretched
// along its motion), 4 four-point sparkle, 5 shock ring, 6 leaf / petal. Colours are HDR, so hot things bloom.
import * as THREE from 'three';
import { U, shareUniforms } from '../gfx/env.js';

// flame colours earned from the lost dragons: each maps the fire's own (r, g, b)
const TINT = { blue: (r, g, b) => [b * 0.6 + 0.12, g * 0.7 + 0.25 * r, r * 1.25], violet: (r, g, b) => [r * 0.85, g * 0.36, r * 1.2], gold: (r, g, b) => [r, Math.min(1.2, g * 1.25 + 0.2 * r), b + 0.14 * r] };
export const GLOW = 0, FLAME = 1, SMOKE = 2, STREAK = 3, STAR = 4, RING = 5, LEAF = 6;
const R = Math.random, TAU = 6.2831853;

const VS = `attribute vec4 pA; attribute vec4 pB; attribute vec4 pC; attribute vec4 pD; varying vec2 vUv; varying vec4 vCol; varying vec4 vI; varying vec3 vFogV;
void main(){ vUv = position.xy; vCol = pB; vI = pC;
  vec4 mv = viewMatrix * vec4(pA.xyz, 1.0); vec2 q = position.xy; float s = pA.w;
  if (pC.x > 2.5 && pC.x < 3.5) { vec3 v = mat3(viewMatrix) * pD.xyz; float l = length(v.xy); vec2 d = l > 1e-3 ? v.xy / l : vec2(0., 1.); mv.xy += (vec2(-d.y, d.x) * q.x * 0.22 + d * q.y * (0.6 + min(l * 0.09, 2.6))) * s; }
  else if (pC.x > 4.5 && pC.x < 5.5) { mv = viewMatrix * vec4(pA.xyz + vec3(q.x, 0.0, q.y) * s, 1.0); }
  else { float a = pC.z, c = cos(a), n = sin(a); if (pC.x > 5.5) q.x *= cos(pC.w * 4.0 + a * 3.0); mv.xy += mat2(c, n, -n, c) * q * s; }
  vFogV = transpose(mat3(viewMatrix)) * mv.xyz; gl_Position = projectionMatrix * mv; }`;
const FS = `varying vec2 vUv; varying vec4 vCol; varying vec4 vI; varying vec3 vFogV; uniform float uTime; uniform vec3 uSunDir, uFogSun, fogColor; uniform float fogFar;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.0), f.x), f.y); }
void main(){ float t = vI.x, life = vI.y, sd = vI.z * 9.0; vec2 p = vUv; float r = length(p), a; vec3 c = vCol.rgb; float add = vCol.a;
  if (t < 0.5) { a = exp(-r * r * 4.5) * smoothstep(1.0, 0.7, r); a += exp(-r * r * 40.0) * 0.8; }
  else if (t < 1.5) {
    float f = n(p * 1.7 + vec2(sd, sd * 0.7 - uTime * 2.6)) * 0.62 + n(p * 3.9 + vec2(sd * 1.3, -uTime * 4.3)) * 0.38;
    float body = 1.0 - r * (0.92 + 0.5 * life); a = smoothstep(0.0, 0.42, body - (1.0 - f) * (0.42 + 0.62 * life) + 0.12);
    float core = smoothstep(0.25, 0.85, body * (1.0 - life * 0.8) + (f - 0.5) * 0.4); c = mix(c, vec3(max(c.r, max(c.g, c.b))) * mix(vec3(1.0, 0.86, 0.5), c / max(max(c.r, max(c.g, c.b)), 0.01), 0.35) * 1.9, core); }
  else if (t < 2.5) { float f = n(p * 1.5 + sd) * 0.6 + n(p * 3.6 - sd + uTime * 0.25) * 0.4; a = smoothstep(1.0, 0.15, r + (f - 0.5) * 0.95) * 0.62;
    vec3 nn = normalize(vec3(p + (f - 0.5) * 0.8, 0.75)); c *= 0.62 + 0.5 * nn.y + 0.35 * f; }
  else if (t < 3.5) { a = smoothstep(1.0, 0.0, abs(p.x)) * smoothstep(1.0, 0.2, abs(p.y)); a *= a; a += exp(-dot(p, p) * 14.0) * 0.6; }
  else if (t < 4.5) { float s = max(0.0, 1.0 - abs(p.x) * 9.0 * (0.25 + abs(p.y))) * (1.0 - abs(p.y)) + max(0.0, 1.0 - abs(p.y) * 9.0 * (0.25 + abs(p.x))) * (1.0 - abs(p.x)); a = s + exp(-r * r * 16.0); a *= smoothstep(1.0, 0.8, r) * (0.75 + 0.25 * sin(uTime * 22.0 + sd * 7.0)); }
  else if (t < 5.5) { a = smoothstep(0.16, 0.0, abs(r - 0.82)) * 0.9 + smoothstep(0.82, 0.3, r) * 0.0 + smoothstep(0.5, 0.82, r) * step(r, 0.82) * 0.3; }
  else { a = smoothstep(0.02, -0.06, length(vec2(p.x * 1.5, p.y)) + abs(p.x) * 0.3 - 0.72); c *= 0.8 + 0.3 * p.y; }
  a *= vI.w > 0.0 || t > 5.5 ? 1.0 : 1.0; float fade = t > 0.5 && t < 2.5 ? smoothstep(0.0, 0.08, life) * (1.0 - life * life) : 1.0 - life * life; a = clamp(a * fade, 0.0, 1.0);
  if (a < 0.004) discard;
  float fg = 1.0 - exp(-pow(length(vFogV) / fogFar, 2.0) * 2.2); c = mix(c, fogColor, fg * (1.0 - add)); a *= 1.0 - fg * add;
  gl_FragColor = vec4(c * a, a * (1.0 - add)); }`;

export class Fx {
  constructor(scene, count = 1400) {
    this.n = count; this.top = 0; this.p = []; this.free = [];
    for (let i = 0; i < count; i++) { this.p.push({ on: false }); this.free.push(count - 1 - i); }
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = {}; for (const k of ['pA', 'pB', 'pC', 'pD']) { const at = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); this.a[k] = at; }
    g.instanceCount = 0;
    this.m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uTime: U.uTime, uSunDir: U.uSunDir, uFogSun: U.uFogSun, fogColor: { value: scene.fog ? scene.fog.color : new THREE.Color(0) }, fogFar: { value: scene.fog ? scene.fog.far * 1.3 : 300 } } });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 950; scene.add(this.mesh); this.scene = scene;
    this.shake = 0;
  }

  // o: { x,y,z, vx,vy,vz, life, s0, s1, r, gc, b, add, g, drag, k (shape), hot (HDR gain), spin }
  emit(o) {
    const i = this.free.pop(); if (i === undefined) return; const p = this.p[i];
    p.on = true; p.life = p.max = o.life || 0.5; p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.g = o.g || 0; p.drag = o.drag || 0;
    p.s0 = o.s0 === undefined ? 0.4 : o.s0; p.s1 = o.s1 === undefined ? 0 : o.s1; p.add = o.add === false ? 0 : o.add === undefined ? 1 : +o.add; p.k = o.k === undefined ? (p.add ? GLOW : SMOKE) : o.k;
    const h = o.hot === undefined ? (p.add ? 1.6 : 1) : o.hot; p.r = (o.r === undefined ? 1 : o.r) * h; p.gc = (o.gc === undefined ? 1 : o.gc) * h; p.b = (o.b === undefined ? 1 : o.b) * h;
    p.a = o.spin === 0 ? 0 : R() * TAU; p.sp = o.spin === undefined ? (R() - 0.5) * 2 : o.spin; p.wob = o.wob || 0;
    if (i + 1 > this.top) this.top = i + 1;
  }

  // burning wood: tongues that rise, dark smoke, embers
  fire(x, y, z) {
    this.emit({ x, y, z, vx: (R() - 0.5) * 0.7, vy: 1.7 + R() * 1.4, vz: (R() - 0.5) * 0.7, life: 0.5 + R() * 0.3, s0: 0.42, s1: 0.7, r: 1, gc: 0.36 + R() * 0.16, b: 0.06, drag: 0.6, k: FLAME, hot: 2.6, add: 0.85, spin: 0.4 });
    if (R() < 0.4) this.emit({ x, y: y + 0.4, z, vx: (R() - 0.5) * 0.6 + 0.3, vy: 1.8, vz: (R() - 0.5) * 0.6, life: 1.4, s0: 0.35, s1: 1.5, r: 0.09, gc: 0.08, b: 0.085, add: false, drag: 0.7 });
    if (R() < 0.35) this.emit({ x, y, z, vx: (R() - 0.5) * 2, vy: 2.5 + R() * 2.5, vz: (R() - 0.5) * 2, life: 0.9 + R() * 0.6, s0: 0.07, s1: 0.02, r: 1, gc: 0.5, b: 0.12, hot: 4, drag: 0.7, wob: 3 });
  }
  embers(x, y, z, n = 12) { for (let i = 0; i < n; i++) { const a = R() * TAU, sp = 1 + R() * 3.4; this.emit({ x, y, z, vx: Math.cos(a) * sp, vy: 2 + R() * 4.6, vz: Math.sin(a) * sp, life: 0.8 + R() * 0.9, s0: 0.05 + R() * 0.05, s1: 0.01, r: 1, gc: 0.42 + R() * 0.25, b: 0.08, hot: 4.5, g: 3.4, drag: 0.9, wob: 4 }); } }
  // struck metal: fast white-hot streaks that cool as they fall, and a flash
  sparks(x, y, z, n = 16) {
    this.emit({ x, y, z, life: 0.12, s0: 0.9, s1: 1.7, r: 0.8, gc: 0.95, b: 1, hot: 3.5 });
    for (let i = 0; i < n; i++) { const a = R() * TAU, e = R() * 1.6 - 0.3, sp = 5 + R() * 8; this.emit({ x, y, z, vx: Math.cos(a) * Math.cos(e) * sp, vy: Math.sin(e) * sp + 1.5, vz: Math.sin(a) * Math.cos(e) * sp, life: 0.28 + R() * 0.32, s0: 0.13, s1: 0.03, r: 1, gc: 0.86, b: 0.62, hot: 4.5, g: 16, drag: 1.2, k: STREAK }); }
  }
  ring(x, y, z, s = 3, c = [1, 0.9, 0.6], life = 0.5) { this.emit({ x, y: y + 0.08, z, life, s0: s * 0.15, s1: s, r: c[0], gc: c[1], b: c[2], k: RING, hot: 1.8 }); }

  flame(x, y, z, dx, dz, tint) {
    const f = tint && tint !== 'fire' ? TINT[tint] : null, px = -dz, pz = dx;
    const E = (o) => { if (f && !o.raw) { const c = f(o.r, o.gc, o.b); o.r = c[0]; o.gc = c[1]; o.b = c[2]; } this.emit(o); };
    // white-hot jet at the mouth, rolling orange body, licking tips, then smoke and embers
    if (R() < 0.75) { const sp = 14 + R() * 4; E({ x, y, z, vx: dx * sp, vy: 0.1 + R() * 0.3, vz: dz * sp, life: 0.2 + R() * 0.06, s0: 0.16, s1: 0.42, r: 1, gc: 0.72, b: 0.26, drag: 1.3, k: FLAME, hot: 4.2, add: 0.95 }); }
    for (let i = 0; i < 2; i++) { const sp = 9.5 + R() * 5, w = (R() - 0.5) * 3.4; E({ x, y, z, vx: dx * sp + px * w, vy: (R() - 0.3) * 1.5 + 0.4, vz: dz * sp + pz * w, life: 0.36 + R() * 0.22, s0: 0.2, s1: 1.05, r: 1, gc: 0.3 + R() * 0.2, b: 0.045, drag: 1.4, k: FLAME, hot: 2.7, add: 0.8, spin: (R() - 0.5) * 5 }); }
    if (R() < 0.3) E({ x: x + dx * 2.2, y: y + 0.2, z: z + dz * 2.2, vx: dx * 4.5, vy: 1.6 + R(), vz: dz * 4.5, life: 0.9 + R() * 0.4, s0: 0.4, s1: 1.6, r: 0.1, gc: 0.085, b: 0.085, add: false, drag: 1.4, raw: true });
    if (R() < 0.4) E({ x, y, z, vx: dx * 9 + (R() - 0.5) * 5, vy: 0.6 + R() * 2.4, vz: dz * 9 + (R() - 0.5) * 5, life: 0.5 + R() * 0.6, s0: 0.05 + R() * 0.04, s1: 0.01, r: 1, gc: 0.55, b: 0.14, hot: 5, g: 2, drag: 0.8, wob: 4 });
  }
  dust(x, y, z, n = 5, power = 1) {
    for (let i = 0; i < n; i++) { const a = R() * TAU, sp = (0.7 + R() * 1.1) * power; this.emit({ x: x + Math.cos(a) * 0.15, y: y + 0.1, z: z + Math.sin(a) * 0.15, vx: Math.cos(a) * sp, vy: 0.35 + R() * 0.7 * Math.min(power, 2), vz: Math.sin(a) * sp, life: 0.45 + R() * 0.4, s0: 0.14 + 0.05 * power, s1: 0.5 + 0.22 * power, r: this.dustC ? this.dustC[0] : 0.62, gc: this.dustC ? this.dustC[1] : 0.55, b: this.dustC ? this.dustC[2] : 0.44, add: false, drag: 2.6 }); }
  }
  sparkle(x, y, z, n = 8, r = 1, g = 0.9, b = 0.4) {
    if (n >= 12) this.emit({ x, y, z, life: 0.22, s0: 0.5, s1: 1.2 + n * 0.03, r, gc: g, b, hot: 1.6 });
    for (let i = 0; i < n; i++) { const a = R() * TAU, e = R() * 3.14 - 1.57, sp = 1.6 + R() * 3.4, st = R() < 0.55; this.emit({ x, y, z, vx: Math.cos(a) * Math.cos(e) * sp, vy: Math.sin(e) * sp + 1.1, vz: Math.sin(a) * Math.cos(e) * sp, life: 0.45 + R() * 0.5, s0: st ? 0.24 : 0.1, s1: 0, r, gc: g, b, g: 5, drag: 1.2, hot: 2.6, k: st ? STAR : GLOW, spin: 0 }); }
  }
  leaf(x, y, z, c, v = 1) { this.emit({ x, y, z, vx: (R() - 0.5) * 2 * v, vy: 0.5 + R() * v, vz: (R() - 0.5) * 2 * v, life: 2 + R() * 2, s0: 0.08, s1: 0.07, r: c[0], gc: c[1], b: c[2], add: false, k: LEAF, g: 1.2, drag: 1.1, wob: 2.4, spin: 2 }); }

  update(dt) {
    const A = this.a.pA.array, B = this.a.pB.array, C = this.a.pC.array, D = this.a.pD.array; let o = 0, top = 0;
    for (let i = 0; i < this.top; i++) {
      const p = this.p[i]; if (!p.on) continue;
      p.life -= dt; if (p.life <= 0) { p.on = false; this.free.push(i); continue; } top = i + 1;
      const k = 1 - p.life / p.max, d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt;
      if (p.wob) { const t = p.life * 5 + p.a * 7; p.vx += Math.sin(t) * p.wob * dt; p.vz += Math.cos(t * 1.3) * p.wob * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.sp * dt;
      const e = p.k === RING || p.k === SMOKE ? 1 - (1 - k) * (1 - k) : k;
      A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = p.s0 + (p.s1 - p.s0) * e; B[o] = p.r; B[o + 1] = p.gc; B[o + 2] = p.b; B[o + 3] = p.add; C[o] = p.k; C[o + 1] = k; C[o + 2] = p.a; C[o + 3] = p.life; D[o] = p.vx; D[o + 1] = p.vy; D[o + 2] = p.vz; o += 4;
    }
    this.top = top; this.g.instanceCount = o / 4;
    for (const k in this.a) { const q = this.a[k]; q.clearUpdateRanges(); q.addUpdateRange(0, o); q.needsUpdate = o > 0; }
  }
}

// ---- the air itself: pollen, petals, embers, fireflies or ash drifting around the camera (moved on the GPU)
const MOTES = { pollen: { s: 0.045, v: [0.25, 0.05], hot: 1.4 }, petal: { s: 0.09, v: [0.8, -0.45], leaf: 1 }, ember: { s: 0.05, v: [0.5, 0.7], hot: 4 }, spore: { s: 0.06, v: [0.12, 0.12], hot: 2.6 }, firefly: { s: 0.075, v: [0.15, 0.05], hot: 4, blink: 1 }, ash: { s: 0.055, v: [0.9, -0.5], hot: 1.8 } };
export function makeMotes(cfg, amount = 1) {
  const M = MOTES[cfg.kind], n = Math.round(cfg.n * 4 * amount), g = new THREE.InstancedBufferGeometry(), sd = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) sd[i] = R();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: M.leaf ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: U.uTime, col: { value: new THREE.Color(cfg.c).multiplyScalar(M.hot || 1) }, sz: { value: M.s }, vel: { value: new THREE.Vector2(...M.v) }, blink: { value: M.blink || 0 } },
    vertexShader: `attribute vec4 sd; uniform float uTime, sz, blink; uniform vec2 vel; varying vec2 vUv; varying float vA; varying float vR;
      void main(){ vUv = position.xy; vec3 box = vec3(44.0, 16.0, 44.0); vec3 p = sd.xyz * box + vec3(vel.x * uTime * (0.6 + sd.w * 0.8), vel.y * uTime * (0.6 + sd.w * 0.8), vel.x * 0.4 * uTime);
        p += vec3(sin(uTime * 0.7 + sd.w * 40.0), sin(uTime * 0.9 + sd.x * 40.0) * 0.6, cos(uTime * 0.6 + sd.y * 40.0)) * (0.5 + blink);
        vec3 o = cameraPosition - box * 0.5; p = mod(p - o, box) + o; vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z; vA = smoothstep(0.8, 3.0, d) * smoothstep(22.0, 13.0, d) * (blink > 0.5 ? pow(max(sin(uTime * (1.0 + sd.z) + sd.w * 30.0), 0.0), 3.0) : 0.55 + 0.45 * sin(uTime * 1.6 + sd.w * 30.0)); vR = sd.w;
        float a = uTime * (0.5 + sd.x) + sd.y * 6.28; vec2 q = position.xy; ${M.leaf ? 'q.x *= cos(a * 2.0) * 0.6; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;' : ''} mv.xy += q * sz * (0.6 + sd.w * 0.8); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying float vA; varying float vR; uniform vec3 col; void main(){ float r = length(vUv); float a = ${M.leaf ? 'smoothstep(0.9, 0.75, r + abs(vUv.x) * 0.3)' : 'exp(-r * r * 5.0) * smoothstep(1.0, 0.6, r) + exp(-r * r * 40.0)'}; gl_FragColor = vec4(col * (0.8 + vR * 0.4), a * vA); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 940; return me;
}
