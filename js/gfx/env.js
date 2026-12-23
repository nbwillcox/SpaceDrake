// Sky, sun, shadows, image-based light and fog for one level, plus the shared uniforms every material can use.
import * as THREE from 'three';
import { Q } from './quality.js';
import { lookFor, LOOK_OF } from './looks.js';
import { tex } from './assets.js';
import { L, patchLights, bakeSky, sunTarget, defineTier, tierKey } from './light.js';

// ---- uniforms shared by every material in the game (see patchMaterials)
export const U = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4) }, uFogSun: { value: new THREE.Color(1, 0.9, 0.7) }, uFogSunAmt: { value: 0.4 },
  uFogH: { value: new THREE.Vector3(0, 0.0, 14) },   // base height, extra density near it, fall-off (m)
  uWind: { value: new THREE.Vector3(1, 0, 0.35) }, uPlayer: { value: new THREE.Vector3(0, -99, 0) }, uRim: { value: new THREE.Color(0.35, 0.45, 0.6) },
  uPix: { value: 0.0015 },   // size of one drawn pixel one metre from the camera
  uSunMap: L.uSunMap, uNoise: L.uNoise, uSH: L.uSH,
};

let patched = false;
// distance fog that glows toward the sun and pools in low ground; every built-in material gets it
export function patchMaterials() {
  if (patched) return; patched = true; patchLights();
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogV;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogV = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying vec3 vFogV; uniform float fogNear; uniform float fogFar;
  #ifndef SD_SUN
  #define SD_SUN
  uniform vec3 uSunDir, uFogSun;
  #endif
  uniform float uFogSunAmt; uniform vec3 uFogH;
  vec4 fogAt(){ float d = length(vFogV); vec3 v = vFogV / max(d, 1e-3); float wy = cameraPosition.y + vFogV.y;
    float x = max(d - fogNear, 0.0) / max(fogFar - fogNear, 1.0); float f = 1.0 - exp(-x * x * 2.6 - x * 0.35);
    float low = uFogH.y * clamp((uFogH.x + uFogH.z - wy) / uFogH.z, 0.0, 1.0) * (1.0 - exp(-d * 0.028)); f = 1.0 - (1.0 - f) * (1.0 - low);
    vec3 c = mix(fogColor, uFogSun, uFogSunAmt * pow(max(dot(v, uSunDir), 0.0), 6.0)); return vec4(c, clamp(f, 0.0, 1.0)); }
#endif`;
  C.fog_fragment = '#ifdef USE_FOG\n vec4 fg_ = fogAt(); gl_FragColor.rgb = mix(gl_FragColor.rgb, fg_.rgb, fg_.a);\n#endif';
  THREE.Material.prototype.onBeforeCompile = function (sh) { shareUniforms(sh); };
  THREE.Material.prototype.customProgramCacheKey = function () { return tierKey() + (this.onBeforeCompile === THREE.Material.prototype.onBeforeCompile ? 'sd' : this.onBeforeCompile.toString()); };
}
export function shareUniforms(sh) { for (const k in U) sh.uniforms[k] = U[k]; defineTier(sh); }

// ---- sky dome: a painted panorama (upper half of the sphere) over a gradient, with a sun and drifting cloud wisps
const SKY_V = 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }';
const SKY_F = `varying vec3 d; uniform sampler2D pano; uniform float hasPano, panoGain, cut, sunSize, sunGlow, stars, uTime, drift; uniform vec3 top, bot, fog, sunCol, sunDir;
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main(){
  vec3 v = normalize(d); float h = v.y;
  vec3 c = mix(bot, top, smoothstep(0.0, 0.7, h));
  if (hasPano > 0.5) {
    float el = asin(clamp(h, -1.0, 1.0)) / 1.5707963;                       // 0 horizon .. 1 zenith
    vec2 uv = vec2(atan(v.x, v.z) / 6.2831853 + 0.5 + uTime * drift, mix(cut, 0.996, pow(max(el, 0.0), 0.86)));
    vec2 dx = dFdx(uv), dy = dFdy(uv); if (abs(dx.x) > 0.5) dx.x = 0.0; if (abs(dy.x) > 0.5) dy.x = 0.0;
    vec3 p = textureGrad(pano, uv, dx, dy).rgb * panoGain; c = mix(p, c * 1.0, smoothstep(0.8, 0.97, el));
  }
  if (stars > 0.0) { vec3 g = floor(v * 210.0); float s = hash(g); float tw = 0.6 + 0.4 * sin(uTime * 2.0 + s * 90.0); c += vec3(0.8, 0.9, 1.2) * step(0.9975, s) * tw * stars * smoothstep(0.05, 0.4, h); }
  float sd = max(dot(v, sunDir), 0.0);
  c += sunCol * (pow(sd, 900.0 / sunSize) * 9.0 + pow(sd, 60.0) * 0.35 * sunGlow + pow(sd, 7.0) * 0.16 * sunGlow);
  c = mix(fog, c, smoothstep(-0.02, 0.1, h));                              // the horizon melts into the fog
  c *= 1.0 + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * 0.012;   // far too little to see; keeps the lean picture formats free of bands
  gl_FragColor = vec4(c, 1.0);
}`;

export class Env {
  // theme: the level theme (themes.js). world: realm key. opts: { dark, baseY, flight }
  constructor(renderer, scene, theme, world, opts = {}) {
    this.r = renderer; this.scene = scene; const L = this.look = lookFor(world);
    const col = (c) => new THREE.Color(c);
    scene.background = col(L.fog); scene.fog = new THREE.Fog(L.fog, opts.flight ? theme.fogNear * 1.6 : theme.fogNear * (L.fogN || 1), (opts.flight ? theme.fogFar * 2.2 : theme.fogFar * (L.fogF || 1.5)));
    const dir = this.sunDir = new THREE.Vector3(...L.sunDir).normalize();
    U.uSunDir.value.copy(dir); U.uFogSun.value.set(L.fogSun || L.sun); U.uFogSunAmt.value = L.fogSunAmt === undefined ? 0.5 : L.fogSunAmt; U.uRim.value.set(L.rim || 0x5a7a9a);
    U.uFogH.value.set(opts.baseY || 0, L.fogLow || 0, L.fogLowH || 12);
    // light
    this.hemi = new THREE.HemisphereLight(L.hemiSky, L.hemiGround, L.hemi); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.copy(dir).multiplyScalar(60); scene.add(sun, sun.target);
    const sh = Q.shadow;
    this.flight = !!opts.flight;
    if (sh) {
      sun.castShadow = true; sun.shadow.autoUpdate = false; this.regrade(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; sun.shadow.intensity = L.shadowI === undefined ? 0.92 : L.shadowI;
    }
    // sky
    const pano = tex('sky_' + (LOOK_OF[world] || 'mossgate'));
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false, vertexShader: SKY_V, fragmentShader: SKY_F,
      uniforms: { pano: { value: pano }, hasPano: { value: pano ? 1 : 0 }, panoGain: { value: L.skyGain || 1 }, cut: { value: L.skyCut === undefined ? 0.2 : L.skyCut }, top: { value: col(L.skyTop) }, bot: { value: col(L.skyBot) }, fog: { value: scene.fog.color }, sunCol: { value: col(L.sunDisc || L.sun) }, sunDir: { value: dir }, sunSize: { value: L.sunSize || 1 }, sunGlow: { value: L.sunGlow === undefined ? 1 : L.sunGlow }, stars: { value: L.stars || 0 }, uTime: U.uTime, drift: { value: L.drift === undefined ? 0.0006 : L.drift } } });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = 900; scene.add(this.sky);   // drawn after the solid world: only the visible part costs anything
    // reflections and ambient colour baked from this very sky
    const es = new THREE.Scene(), em = this.skyMat.clone(); em.uniforms = Object.assign({}, this.skyMat.uniforms, { sunSize: { value: 40 }, sunGlow: { value: 0.6 }, stars: { value: 0 } });
    es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), em), new THREE.Mesh(new THREE.CircleGeometry(49, 24).rotateX(-Math.PI / 2).translate(0, -1.5, 0), new THREE.MeshBasicMaterial({ color: L.ground, fog: false })));
    bakeSky(renderer, es); const pm = new THREE.PMREMGenerator(renderer); this.envRT = pm.fromScene(es, 0.02, 0.1, 100); pm.dispose();
    scene.environment = this.envRT.texture; scene.environmentIntensity = L.env === undefined ? 0.7 : L.env;
    this._t = new THREE.Vector3(); this.dark = !!opts.dark;
    if (this.dark) { this.hemi.intensity *= 0.55; sun.intensity *= 0.45; scene.environmentIntensity *= 0.6; }
  }

  // shadow size and reach for the current graphics level (also when it changes in the middle of a level)
  regrade() {
    const s = this.sun.shadow, c = s.camera, R = this.shR = this.flight ? 60 : Q.shadowDist; if (!this.sun.castShadow) return;
    c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 190; c.updateProjectionMatrix(); s.needsUpdate = true; if (s.map && s.mapSize.x === Q.shadow) return;
    s.mapSize.set(Q.shadow, Q.shadow); if (s.map) { s.map.depthTexture.dispose(); s.map.dispose(); } s.map = sunTarget(Q.shadow); L.uSunMap.value = s.map.depthTexture;
  }

  // keep the shadow map centred just ahead of the camera, snapped to whole texels so shadows never crawl
  follow(p, cam, dt = 1) {
    this.sky.position.copy(cam.position);
    const s = this.sun.shadow; this.st = (this.st || 0) + dt; if (!this.sun.castShadow || (this.st < Q.shadowGap && !s.needsUpdate)) return; this.st = 0; s.needsUpdate = true;   // the light only moves when its picture is drawn again
    const R = this.shR, t = this._t, d = this.sunDir; cam.getWorldDirection(t); t.y = 0; t.normalize().multiplyScalar(R * 0.42).add(p);
    const step = (2 * R) / this.sun.shadow.mapSize.x, right = this._r || (this._r = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize()), up = this._u || (this._u = new THREE.Vector3().crossVectors(d, right).normalize());
    const a = Math.round(t.dot(right) / step) * step, b = Math.round(t.dot(up) / step) * step, c = t.dot(d);
    t.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(d, c);
    this.sun.target.position.copy(t); this.sun.position.copy(t).addScaledVector(d, 90); this.sun.target.updateMatrixWorld();
  }

  dispose() { if (this.envRT) this.envRT.dispose(); const m = this.sun.shadow && this.sun.shadow.map; if (m) { if (L.uSunMap.value === m.depthTexture) L.uSunMap.value = null; m.depthTexture.dispose(); m.dispose(); } }
}

// ---- a few real lights shared by all the lanterns, braziers and flames: the nearest and brightest win
export class LightPool {
  constructor(scene, n) { this.l = []; this.src = []; for (let i = 0; i < n; i++) { const p = new THREE.PointLight(0xffffff, 0, 14, 1.8); p.position.y = -500; scene.add(p); this.l.push(p); } this.fl = null; if (n) { this.fl = new THREE.PointLight(0xffa040, 0, 16, 1.6); this.fl.position.y = -500; scene.add(this.fl); } }
  // s: { obj, y, color, i, d, on() }
  add(s) { this.src.push(s); return s; }
  update(p, t) {
    if (!this.l.length) return;
    const c = []; const v = this._v || (this._v = new THREE.Vector3());
    for (const s of this.src) { if (s.on && !s.on()) continue; s.obj.getWorldPosition(v); const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < 42) c.push([d - (s.i || 10) * 0.2, s, v.x + (s.x || 0), v.y + (s.y || 1), v.z + (s.z || 0), d]); }
    c.sort((a, b) => a[0] - b[0]);
    this.l.forEach((L, i) => { const e = c[i]; if (!e) { L.intensity *= 0.8; return; } const s = e[1], k = Math.min(1, (42 - e[5]) / 10); L.position.set(e[2], e[3], e[4]); L.color.setHex(s.color || 0xffb060); L.distance = s.d || 13; L.intensity = (s.i || 14) * k * (s.steady ? 1 : 0.92 + Math.sin(t * 11 + i * 3) * 0.05 + Math.sin(t * 23 + i) * 0.03); });
  }
  flame(x, y, z, on, color) { if (!this.fl) return; const L = this.fl; const w = on ? 34 + Math.random() * 10 : 0; L.intensity += (w - L.intensity) * 0.35; if (on) { L.position.set(x, y, z); if (color) L.color.setHex(color); } }
}
