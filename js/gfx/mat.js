// Physically based material for our models. One shader family with optional parts:
//   normal map: RG = normal, B = glow mask (parts that shine on their own), so glow costs no extra texture
//   orm map: R = occlusion, G = roughness, B = metalness
//   wind (plants), remap (recoloured dragons), rim light and soft back-light, dissolve (burning wood)
import * as THREE from 'three';
import { U, shareUniforms } from './env.js';
import { tierKey } from './light.js';

const cache = new Map();
let seq = 0;

const REMAP = `
uniform vec3 uBody, uWing, uHorn, uBelly;
vec3 remap(vec3 c){
  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn, h = 0.0;
  if (d > 1e-4) { if (mx == c.r) h = mod((c.g - c.b) / d, 6.0); else if (mx == c.g) h = (c.b - c.r) / d + 2.0; else h = (c.r - c.g) / d + 4.0; h /= 6.0; }
  float s = mx > 0.0 ? d / mx : 0.0, sat = smoothstep(0.16, 0.42, s);
  REMAP_BODY
}`;
// hatchlings are painted in four key colours: blue skin, pink wings, yellow horns, white belly
const KEY_BABY = `float blue = sat * smoothstep(0.42, 0.48, h) * smoothstep(0.76, 0.70, h), pink = sat * smoothstep(0.78, 0.84, h) * smoothstep(1.01, 0.97, h), yel = sat * smoothstep(0.07, 0.10, h) * smoothstep(0.22, 0.17, h);
  float white = (1.0 - sat) * smoothstep(0.35, 0.65, mx);
  vec3 o = c; o = mix(o, uBody * mx * 1.25, blue); o = mix(o, uWing * mx * 1.2, pink); o = mix(o, uHorn * mx * 1.15, yel); o = mix(o, uBelly * mx * 1.05, white * 0.85); return o;`;
// Cinder: teal skin and orange-amber trim
const KEY_HERO = `float teal = sat * smoothstep(0.36, 0.42, h) * smoothstep(0.60, 0.54, h), amb = sat * smoothstep(0.015, 0.03, h) * smoothstep(0.125, 0.105, h);
  vec3 o = c; o = mix(o, uBody * mx * 1.5, teal); o = mix(o, uWing * mx * 1.2, amb * smoothstep(0.35, 0.6, s)); return o;`;

// opts: { wind, windH, remap: 'hero'|'baby', colors: {body,wing,horn,belly}, tint, trans, glow, rim, double, rough, metal, alpha, inst, skin }
export function pbr(src, opts = {}) {
  const key = (src ? src.uid || (src.uid = 'm' + ++seq) : 'none') + JSON.stringify(opts);
  let m = cache.get(key); if (m) return m;
  const o = { color: opts.tint === undefined ? 0xffffff : opts.tint, roughness: opts.rough === undefined ? 1 : opts.rough, metalness: opts.metal === undefined ? 0.62 : opts.metal, side: opts.double ? THREE.DoubleSide : THREE.FrontSide };
  if (src && src.map) o.map = src.map;
  if (src && src.orm) { o.roughnessMap = src.orm; o.metalnessMap = src.orm; o.aoMap = src.orm; } else { if (opts.metal === undefined) o.metalness = 0; if (opts.rough === undefined) o.roughness = 0.75; }
  if (src && src.normal) { o.normalMap = src.normal; o.normalScale = new THREE.Vector2(1, -1); }
  if (opts.alpha !== undefined) { o.transparent = true; o.opacity = opts.alpha; o.depthWrite = false; }
  m = new THREE.MeshStandardMaterial(o);
  m.userData.keep = true; m.userData.opts = opts; m.userData.src = src && src.uid;
  if (opts.ghost) { m.transparent = true; if (opts.ghost === 'depth') m.colorWrite = false; else m.depthWrite = false; }
  dress(m, opts, !!(src && src.normal));
  cache.set(key, m);
  return m;
}

// a model has left the graphics card: its materials go too
export function dropMats(uid) { if (uid) for (const [k, m] of cache) if (m.userData.src === uid) { m.dispose(); cache.delete(k); } }

// the graphics level changed: every shader is built again for it
export function retier() { for (const m of cache.values()) m.needsUpdate = true; }

const lin = (hex) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

export function dress(m, opts, hasN) {
  const own = { uGlow: { value: opts.glow === undefined ? 2.2 : opts.glow }, uBurn: { value: 0 }, uHeat: { value: 0 }, uGlowC: { value: new THREE.Color(opts.glowC === undefined ? 0xffffff : opts.glowC) } };
  if (opts.ghost) own.uFade = { value: new Float32Array(12).fill(1) };
  if (opts.remap) { const c = opts.colors || {}; own.uBody = { value: lin(c.body) }; own.uWing = { value: lin(c.wing) }; own.uHorn = { value: lin(c.horn || 0xffffff) }; own.uBelly = { value: lin(c.belly || 0xffffff) }; }
  m.userData.u = own;
  m.onBeforeCompile = (sh) => {
    shareUniforms(sh); Object.assign(sh.uniforms, own);
    let v = sh.vertexShader, f = sh.fragmentShader;
    if (opts.wind) {
      v = v.replace('#include <common>', '#include <common>\nuniform float uTime; uniform vec3 uWind; uniform vec3 uPlayer;');
      v = v.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3(0.0);
        #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
        #endif
          float wh = clamp(position.y / ${(opts.windH || 4).toFixed(2)}, 0.0, 1.3), ph = dot(ip.xz, vec2(0.21, 0.17));
          float g = sin(uTime * 0.9 + ph) * 0.6 + sin(uTime * 2.3 + ph * 2.7) * 0.25;
          transformed.xz += uWind.xz * g * wh * wh * ${(opts.wind * 1.0).toFixed(3)};
          transformed += sin(uTime * 3.4 + position.yzx * 4.0 + ph) * ${(opts.wind * 0.055).toFixed(4)} * wh; }`);
    }
    f = f.replace('#include <common>', `#include <common>
uniform float uTime, uGlow, uBurn, uHeat; uniform vec3 uGlowC; uniform vec3 uRim; uniform vec3 uSunDir_;
float sdHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float sdN(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3.0 - 2.0 * q); return mix(mix(sdHash(i), sdHash(i + vec2(1., 0.)), q.x), mix(sdHash(i + vec2(0., 1.)), sdHash(i + 1.0), q.x), q.y); }
float glowMask = 0.0;
${opts.remap ? REMAP.replace('REMAP_BODY', opts.remap === 'hero' ? KEY_HERO : KEY_BABY) : ''}`);
    if (opts.remap) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = remap(diffuseColor.rgb);');
    if (hasN) {
      // z is rebuilt from xy; the blue channel is the glow mask
      f = f.replace('#include <normal_fragment_maps>', `{ vec3 nt = texture2D( normalMap, vNormalMapUv ).xyz; glowMask = nt.z;
        #if SD_TIER > 0
          vec2 nxy = (nt.xy * 2.0 - 1.0) * normalScale; vec3 mapN = vec3(nxy, sqrt(max(1.0 - dot(nxy, nxy), 0.05))); normal = normalize( tbn * mapN );
        #endif
        }`);
    }
    // a plant that blocks the view turns to clear glass (see Field in decor.js): one smooth value for the whole plant
    if (opts.ghost) {
      v = v.replace('#include <common>', '#include <common>\nuniform float uFade[12]; varying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFade = uFade[gl_InstanceID];');
      f = f.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <opaque_fragment>', 'diffuseColor.a *= vFade;\n#include <opaque_fragment>');
    }
    // burning: char spreads through the wood behind a bright edge; hot metal glows dull red
    f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * uGlowC * glowMask * uGlow;
      if (uBurn > 0.0) { float n = sdN(vViewPosition.xy * 3.0 + vViewPosition.z) * 0.6 + sdN(vViewPosition.xy * 9.0) * 0.4, e = uBurn * 1.25 - n;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.014, 0.012), smoothstep(-0.12, 0.05, e)); totalEmissiveRadiance += vec3(4.2, 1.1, 0.12) * smoothstep(0.16, 0.0, abs(e + 0.02)); if (uBurn > 0.85 && e > 0.85) discard; }
      totalEmissiveRadiance += vec3(1.6, 0.34, 0.03) * uHeat;`);
    // sky-coloured rim, and light coming through thin leaves and wings
    f = f.replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition); float fr = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 3.2);
        outgoingLight += uRim * fr * ${(opts.rim === undefined ? 0.32 : opts.rim).toFixed(3)} * (0.35 + diffuseColor.rgb) * smoothstep(-0.6, 0.6, (vec4(normal, 0.0) * viewMatrix).y + 0.3);
        ${opts.trans ? `
        #if NUM_DIR_LIGHTS > 0
          vec3 Ld = directionalLights[0].direction; float tr = pow(clamp(dot(V, -Ld) * 0.5 + 0.5, 0.0, 1.0), 2.0) * 0.6 + clamp(-dot(normal, Ld), 0.0, 1.0) * 0.55;
          outgoingLight += diffuseColor.rgb * diffuseColor.rgb * directionalLights[0].color * tr * ${opts.trans.toFixed(3)};
        #endif` : ''}
      }
      #include <opaque_fragment>`);
    sh.vertexShader = v; sh.fragmentShader = f;
    m.userData.shader = sh;
  };
  const ck = ['pbr', opts.wind ? opts.wind + '/' + (opts.windH || 4) : 0, opts.remap || 0, opts.trans || 0, opts.rim === undefined ? 'r' : opts.rim, hasN, opts.ghost ? 'g' : 0].join('|');
  m.customProgramCacheKey = () => tierKey() + ck;
  return m;
}

// a private copy whose burn / heat can be animated without touching its neighbours
export function solo(m) {
  const c = m.clone(); c.userData = {}; dress(c, m.userData.opts || {}, !!m.normalMap); c.userData.opts = m.userData.opts;
  for (const k of ['uGlow']) c.userData.u[k].value = m.userData.u[k].value;
  return c;
}
export { U };
