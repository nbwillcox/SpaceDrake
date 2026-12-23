// What is worth drawing, and how finely. Every model has lighter versions (tools/lods.mjs) that note how far they stray from the
// original in metres; the lightest one whose error stays about a pixel on this screen is used. Things too small to see are left out,
// and only what can throw a shadow into the picture is drawn into the shadow map.
import * as THREE from 'three';
import { Q } from './quality.js';
import { U, shareUniforms } from './env.js';

// pixels of error allowed, smallest radius in pixels worth drawing
const RULE = { high: [1.5, 1.6, 1], medium: [2.0, 2.2, 1.3], low: [2.8, 3, 1.8] };   // ... and how readily small figures move at a lower rate
export const rule = () => RULE[Q.name] || RULE.high;
// lods: [{ geo, err, n }], room: metres of error that would not show here
export function pick(lods, room) { let i = 0; while (i + 1 < lods.length && lods[i + 1].err <= room) i++; return i; }

const noop = () => {};
// a part of the scene that never moves: its place is worked out once
export function freeze(o) { o.updateMatrixWorld(true); o.traverse((q) => { q.matrixAutoUpdate = false; }); o.updateMatrixWorld = noop; return o; }

// the volume seen by the camera, and what can throw a shadow into it
export class Sight {
  constructor() { this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sun = new THREE.Vector3(0, 1, 0); this.c = new THREE.Vector3(); this.R = 0; this.k = 0.001; }
  // cam: camera, hero: where the shadow box sits
  look(cam, sun, centre, R) { this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.eye = cam.position; if (sun) this.sun.copy(sun); this.c.copy(centre); this.R = R; this.k = U.uPix.value; }
  sees(x, y, z, r) { for (const p of this.fr.planes) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) return false; return true; }
  // is this ball, or the shadow it throws down the sun's direction, in the picture and inside the shadow box?
  casts(x, y, z, r) {
    if (Math.hypot(x - this.c.x, z - this.c.z) > this.R * 1.42 + r) return false; const s = this.sun, l = (r * 2 + 7) / Math.max(0.25, s.y);
    for (const p of this.fr.planes) { const n = p.normal, a = n.x * x + n.y * y + n.z * z + p.constant; if (a < -r && a - (n.x * s.x + n.y * s.y + n.z * s.z) * l < -r) return false; } return true;
  }
}

// shadows need depth and nothing else. One material per sort of mesh, so the engine never has to switch programs back and forth;
// the engine copies the caster's picture onto it, which would keep unloaded pictures alive, so it cannot
const DEPTH = {};
function depthFor(o) {
  const k = o.isSkinnedMesh ? 's' : o.isInstancedMesh ? (o.instanceColor ? 'c' : 'i') : 'm'; if (DEPTH[k]) return DEPTH[k];
  const m = DEPTH[k] = new THREE.MeshDepthMaterial({ colorWrite: false }); m.userData.keep = true; for (const p of ['map', 'alphaMap']) Object.defineProperty(m, p, { get: () => null, set() {} }); return m;
}

// out of sight, out of mind: places of far things are worked out every 16th frame only
function rest(o) { if (o.userData.rest) return; o.userData.rest = true; const up = o.updateMatrixWorld; let n = Math.random() * 16 | 0; o.updateMatrixWorld = function (f) { if (this.userData.far && !f && (++n & 15)) return; up.call(this, f); }; }

// all soft glows (lamps, gems, magic) in one draw call instead of one each. Adding light does not care about order
const GLOW_V = `attribute vec4 gP; attribute vec4 gC; varying vec2 vUv; varying vec4 vC;
#include <fog_pars_vertex>
void main(){ vUv = position.xy * 0.5 + 0.5; vC = gC; vec4 mvPosition = viewMatrix * vec4(gP.xyz, 1.0); mvPosition.xy += position.xy * 0.5 * gP.w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`, GLOW_F = `uniform sampler2D map; varying vec2 vUv; varying vec4 vC;
#include <common>
#include <fog_pars_fragment>
void main(){ gl_FragColor = texture2D(map, vUv) * vC;
#include <fog_fragment>
}`;
class Glows {
  constructor(scene, map, cap = 384) {
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.cap = cap;
    this.p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); for (const a of [this.p, this.c]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('gP', this.p); g.setAttribute('gC', this.c); g.instanceCount = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: GLOW_V, fragmentShader: GLOW_F, fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]) })); this.m.material.uniforms.map.value = map; this.m.frustumCulled = false; this.m.renderOrder = 2; this.map = map; this.list = []; scene.add(this.m);
  }
  draw(S) {
    const P = this.p.array, C = this.c.array; let n = 0;
    for (const s of this.list) {
      if (n >= this.cap) break; const m = s.material; if (m.opacity < 0.004) continue; let o = s; while (o && o.visible) o = o.parent; if (o) continue;
      const e = s.matrixWorld.elements, w = Math.hypot(e[0], e[1], e[2]); if (!S.sees(e[12], e[13], e[14], w)) continue; const i = n++ * 4;
      P[i] = e[12]; P[i + 1] = e[13]; P[i + 2] = e[14]; P[i + 3] = w; C[i] = m.color.r; C[i + 1] = m.color.g; C[i + 2] = m.color.b; C[i + 3] = m.opacity;
    }
    this.g.instanceCount = n; this.m.visible = n > 0; if (n) for (const a of [this.p, this.c]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}

export class Detail {
  // things: the group that holds the level's creatures and objects; those far away and out of view are left to rest
  constructor(scene, things) { this.scene = scene; this.things = things; this.list = []; this.only = []; this.held = []; this.n = 0; this.sight = new Sight(); this.v = new THREE.Vector3(); scene.userData.detail = this; this.glows = null; this.scan(); scene.onBeforeRender = () => { if (this.glows && this.sight.eye) this.glows.draw(this.sight); }; }
  scan() {
    const add = (o, top) => {
      if (o.castShadow && !o.customDepthMaterial) o.customDepthMaterial = depthFor(o);
      if (o.userData.shadowOnly) { if (!this.only.includes(o)) this.only.push(o); return; }
      if (o.isMesh && !o.userData.lod && !o.isInstancedMesh && o.geometry) {
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = o.userData.lod = { m: o, lods: g.userData.lods && g.userData.lods.length > 1 ? g.userData.lods : null, cast: o.castShadow, sh: null, top, slow: 1, big: !o.frustumCulled || !g.boundingSphere || g.boundingSphere.radius > 40 }; this.list.push(e);
        // a figure's bones are sent to the card once per frame; small ones on screen get by with every second to fourth frame
        if (o.isSkinnedMesh && !o.skeleton.rest) { const sk = o.skeleton, up = sk.update, me = this, turn = this.list.length; sk.rest = true; sk.update = function () { if (e.slow > 1 && this.sent && (me.n + turn) % e.slow) return; this.sent = true; up.call(this); }; }
      }
      if (o.isSprite && o.material.userData.glow && o.material.blending === THREE.AdditiveBlending && !o.userData.lod) { o.userData.lod = 1; o.layers.mask = 0; if (!this.glows) this.glows = new Glows(this.scene, o.material.map); this.glows.list.push(o); }
      for (const c of o.children) add(c, top);
    };
    for (const c of this.scene.children) if (c !== this.things) add(c, null); if (this.things) for (const c of this.things.children) { rest(c); add(c, c); }
    if (this.n) { const here = (q) => { let o = q; while (o.parent) o = o.parent; if (o === this.scene) return true; q.userData.lod = null; return false; }; this.list = this.list.filter((e) => here(e.m)); if (this.glows) this.glows.list = this.glows.list.filter(here); }
  }
  update(cam, sun, centre, R) {
    const S = this.sight; S.look(cam, sun, centre, R); const [err, min, lazy] = rule(), first = this.n < 2, k = S.k, eye = cam.position; if (++this.n % 24 === 0) this.scan();
    for (let i = first ? 0 : this.n % 4; i < this.list.length; i += first ? 1 : 4) {
      const e = this.list[i], m = e.m; if (e.big) continue; const s = m.boundingSphere || m.geometry.boundingSphere, w = m.matrixWorld.elements, v = this.v.copy(s.center).applyMatrix4(m.matrixWorld), sc = Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10])), r = s.radius * sc;
      const d = Math.max(0.3, Math.hypot(v.x - eye.x, v.y - eye.y, v.z - eye.z) - r), px = r / (d * k), seen = px > min || r === 0;
      if (m.isSkinnedMesh) { const q = px / lazy; e.slow = q < 14 ? 4 : q < 26 ? 3 : q < 55 ? 2 : 1; if (e.top) e.top.userData.slow = e.slow; }
      m.layers.mask = seen ? 1 : 0; if (e.top) e.top.userData.far = d > 60 && !S.sees(v.x, v.y, v.z, r + 8);
      if (e.lods && seen) { const j = pick(e.lods, err * d * k / (sc || 1)); if (e.lods[j].geo !== m.geometry) m.geometry = e.lods[j].geo; if (e.cast) e.sh = e.lods[Math.max(j, pick(e.lods, 0.05 / (sc || 1)))].geo; }
      if (e.cast) m.castShadow = seen && px > min * 2.2 && S.casts(v.x, v.y, v.z, r);
    }
  }
  // around the shadow pass: casters switch to their light version, shadow-only shapes appear
  begin() { for (const o of this.only) if (!o.isInstancedMesh || o.count) o.visible = true; for (const e of this.list) if (e.sh && e.m.castShadow && e.sh !== e.m.geometry) { this.held.push(e.m, e.m.geometry); e.m.geometry = e.sh; } }
  end() { for (const o of this.only) o.visible = false; for (let i = 0; i < this.held.length; i += 2) this.held[i].geometry = this.held[i + 1]; this.held.length = 0; }
}

// the renderer lists what the camera sees first and draws the shadow map after that, so swapping shapes here never shows
export function hookShadows(renderer) {
  const S = renderer.shadowMap, draw = S.render;
  S.render = (lights, scene, camera) => { const d = scene.userData.detail; if (!d || !lights.length || !S.enabled || (!S.autoUpdate && !S.needsUpdate) || !lights.some((l) => l.shadow && (l.shadow.autoUpdate || l.shadow.needsUpdate))) return draw.call(S, lights, scene, camera); d.begin(); try { draw.call(S, lights, scene, camera); } finally { d.end(); } };
}
