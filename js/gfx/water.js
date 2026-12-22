// Water, lava and cloud floors. The depth under the surface comes straight from the level's height grid,
// so shore colour, foam and the glow at lava edges need no extra render pass.
import * as THREE from 'three';
import { shareUniforms } from './env.js';
import { Q } from './quality.js';
import { tex } from './assets.js';

function heightTex(world) {
  const W = world.n + 1, t = new THREE.DataTexture(new Float32Array(world.H), W, W, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
const NOISE = `
float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.0), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * wn(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }
float groundH(vec2 xz){ vec2 g = (xz - uOrg) / uCs; vec2 i = clamp(floor(g), vec2(0.0), vec2(uN - 1.0)), f = clamp(g - i, 0.0, 1.0); ivec2 k = ivec2(i);
  float a = texelFetch(uH, k, 0).r, b = texelFetch(uH, k + ivec2(1, 0), 0).r, c = texelFetch(uH, k + ivec2(0, 1), 0).r, d = texelFetch(uH, k + 1, 0).r; return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }`;

// world: { n, cs, H }, liquid: { y, kind }, opts: { size, ox, oz }
export function makeLiquid(world, liquid, look, opts = {}) {
  const kind = liquid.kind || 'water', lava = kind === 'lava', cloud = kind === 'cloud';
  // a pool of real water in the lava realm still looks like water
  const w = look.water.lava && !lava ? { deep: 0x12506e, shallow: 0x6fd0d0, foam: 0xffffff } : look.water;
  const size = opts.size || world.n * world.cs, ox = opts.ox || 0, oz = opts.oz || 0;
  const g = new THREE.PlaneGeometry(size * 5, size * 5, cloud ? 120 : 1, cloud ? 120 : 1).rotateX(-Math.PI / 2);
  const u = { uH: { value: heightTex(world) }, uOrg: { value: new THREE.Vector2(ox, oz) }, uCs: { value: world.cs }, uN: { value: world.n }, uY: { value: liquid.y }, deep: { value: new THREE.Color(w.deep) }, shallow: { value: new THREE.Color(w.shallow) }, foamC: { value: new THREE.Color(w.foam) }, wGlow: { value: w.glow || 0 }, tLava: { value: tex('g_lava_c') } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: lava ? 0.7 : cloud ? 1 : 0.06, metalness: 0, transparent: !lava, depthWrite: lava || cloud });
  if (lava) { m.roughness = 0.85; } if (cloud) m.envMapIntensity = 0.6;
  m.defines = { LQ: Q.water }; if (lava) m.defines.LAVA = 1; if (cloud) m.defines.CLOUD = 1; if (lava && u.tLava.value) m.defines.LTEX = 1;
  m.onBeforeCompile = (sh) => {
    shareUniforms(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef CLOUD
        vec3 w0 = (modelMatrix * vec4(position, 1.0)).xyz; transformed.y += sin(w0.x * 0.09 + uTime * 0.22) * 0.8 + cos(w0.z * 0.075 - uTime * 0.18) * 0.8 - 0.6;
      #endif
      vW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform float uTime, uCs, uN, uY, wGlow; uniform vec2 uOrg; uniform sampler2D uH, tLava; uniform vec3 deep, shallow, foamC;
      #ifndef SD_SUN
      #define SD_SUN
      uniform vec3 uSunDir, uFogSun;
      #endif
      ${NOISE}
      vec3 lqE = vec3(0.0); vec2 lqN = vec2(0.0); float lqA = 1.0;
      vec2 ripple(vec2 p){ float e = 0.12; float a = wn(p) , b = wn(p + vec2(e, 0.)), c = wn(p + vec2(0., e)); return vec2(a - b, a - c) / e; }`)
      .replace('#include <map_fragment>', `
      vec2 P = vW.xz; vec2 gi = (P - uOrg) / uCs; float inside = step(0.0, min(min(gi.x, gi.y), min(uN - gi.x, uN - gi.y)));
      float dep = mix(8.0, max(vW.y - groundH(P), 0.0), inside);
      #ifdef LAVA
        vec2 q = P * 0.09 + vec2(uTime * 0.012, uTime * 0.008), warp = vec2(fbm(q * 2.0 + uTime * 0.03), fbm(q * 2.0 - uTime * 0.025 + 9.0)) - 0.5;
        float f = fbm(q * 3.0 + warp * 1.6), veins = 1.0 - abs(f * 2.0 - 1.0); veins = pow(veins, 5.0);
        float edge = smoothstep(1.3, 0.0, dep), hot = clamp(veins * 1.15 + edge * 0.85 + smoothstep(0.6, 0.85, f) * 0.5, 0.0, 1.0);
        vec3 crust = vec3(0.045, 0.02, 0.018) * (0.6 + f);
        #ifdef LTEX
          vec3 lt = texture2D(tLava, P * 0.07 + warp * 0.12).rgb; crust = lt * vec3(0.75, 0.6, 0.6); hot = clamp(smoothstep(0.42, 1.0, lt.r) * (0.62 + 0.5 * smoothstep(0.35, 0.7, f)) + edge * 0.45 + veins * 0.16, 0.0, 1.0);   // glowing cracks between dark plates
        #endif
        diffuseColor.rgb = crust; lqE = mix(vec3(0.5, 0.03, 0.0), mix(vec3(2.0, 0.36, 0.03), vec3(3.1, 1.25, 0.2), smoothstep(0.6, 1.0, hot)), hot) * smoothstep(0.12, 0.6, hot) * (0.9 + 0.12 * sin(uTime * 1.3 + f * 9.0));
        lqN = (ripple(P * 0.8 + warp * 2.0)) * 0.5;
      #elif defined(CLOUD)
        float cl = fbm(P * 0.035 + uTime * 0.012), c2 = fbm(P * 0.11 - uTime * 0.02 + cl); diffuseColor.rgb = mix(deep * 0.35 + 0.5, vec3(1.0), smoothstep(0.25, 0.7, cl * 0.6 + c2 * 0.4)); lqN = ripple(P * 0.09 + cl) * 0.7 + ripple(P * 0.3) * 0.25; lqA = 0.97; lqE = diffuseColor.rgb * 0.16;
      #else
        float far = clamp(length(vViewPosition) / 90.0, 0.0, 1.0);
        lqN = ripple(P * 0.55 + vec2(uTime * 0.35, uTime * 0.2)) * 0.5 + ripple(P * 1.3 - vec2(uTime * 0.3, -uTime * 0.42)) * 0.32;
        #if LQ > 0
          lqN += ripple(P * 3.1 + vec2(-uTime * 0.7, uTime * 0.5)) * 0.16;
        #endif
        lqN *= mix(0.34, 0.1, far);
        float k = 1.0 - exp(-dep * 0.62); vec3 body = mix(shallow, deep, k);
        // caustics dancing in the shallows
        #if LQ > 0
          vec2 cp = P * 0.9; float ca = abs(wn(cp + uTime * 0.6) - wn(cp * 1.1 - uTime * 0.5 + 5.0)); body += foamC * smoothstep(0.09, 0.0, ca) * 0.16 * (1.0 - k) * (1.0 - far);
        #endif
        float line = sin(dep * 9.0 - uTime * 1.7 + wn(P * 0.8) * 4.0) * 0.5 + 0.5, fm = wn(P * 2.4 + lqN * 6.0 + uTime * 0.25);
        float foam = smoothstep(0.42, 0.0, dep - 0.02) * smoothstep(0.25, 0.75, fm + smoothstep(0.16, 0.0, dep) * 0.6) + smoothstep(0.95, 0.2, dep) * smoothstep(0.82, 1.0, line) * smoothstep(0.35, 0.7, fm) * 0.6; foam = clamp(foam, 0.0, 1.0) * inside;
        diffuseColor.rgb = mix(body * 0.75, foamC, foam); lqA = max(mix(0.42, 0.93, k), foam); lqE = body * 0.05 + foamC * foam * 0.12;
        if (wGlow > 0.0) {                                       // cave lakes: light gathers at the shore and drifts in threads through the deep
          float s1 = fbm(P * 0.055 + vec2(uTime * 0.02, -uTime * 0.013)), s2 = fbm(P * 0.13 + s1 * 2.2 - uTime * 0.025), th = pow(1.0 - abs(s2 * 2.0 - 1.0), 7.0) * smoothstep(0.35, 0.65, s1), sp = smoothstep(0.93, 1.0, wn(P * 5.0 + uTime * 0.15)) * (0.5 + 0.5 * sin(uTime * 1.5 + wn(P * 0.7) * 20.0));
          lqE += wGlow * (body * (0.35 + 1.1 * (1.0 - k)) + shallow * (th * 0.95 + sp * 1.6 * (1.0 - far)));
        }
      #endif
      diffuseColor.a = lqA;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(lqN.x, 1.0, lqN.y)), 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lqE;')
      .replace('#include <opaque_fragment>', `
      #if !defined(LAVA) && !defined(CLOUD)
        { vec3 V = normalize(vViewPosition); float fr = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 4.0); diffuseColor.a = clamp(diffuseColor.a + fr * 0.5, 0.0, 1.0); }
      #endif
      #include <opaque_fragment>`);
  };
  const ck = 'liq' + (lava ? 'L' : cloud ? 'C' : 'W') + Q.water + (m.defines.LTEX ? 't' : ''); m.customProgramCacheKey = () => ck;
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = !lava && Q.name === 'high'; mesh.renderOrder = cloud ? 0 : 1;
  mesh.position.set(ox + (world.n * world.cs) / 2, liquid.y, oz + (world.n * world.cs) / 2);
  mesh.userData.hd = true; mesh.userData.setY = (y) => { u.uY.value = y; };
  mesh.userData.free = () => u.uH.value.dispose();
  return mesh;
}
