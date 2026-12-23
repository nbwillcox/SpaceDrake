// Lighting that costs less for the same picture. Rewrites the engine's shader pieces once, before any material is built:
//   sun shadow   the card's own filtered depth compare: 9 reads (High) or 4, in place of 16 unfiltered ones
//   sky light    nine numbers (spherical harmonics) for the soft light, in place of two texture look-ups per pixel
//   reflections  blended roughness steps on High, one step on Medium, the soft sky light on Low
//   lamps        skipped at once wherever they do not reach
//   noise        value noise and its slope from one small texture, in place of four sine hashes per sample
// The graphics level is a number baked into every shader: SD_TIER 2 high, 1 medium, 0 low.
import * as THREE from 'three';
import { Q } from './quality.js';

export const L = {
  uSunMap: { value: null }, uNoise: { value: null }, uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) },
};
export const tier = () => (Q.name === 'high' ? 2 : Q.name === 'medium' ? 1 : 0);
// every program is built for one level: put this in front of a material's own cache key
export const tierKey = () => 't' + tier() + '|';
export const defineTier = (sh) => { const d = '#define SD_TIER ' + tier() + '\n'; if (sh.fragmentShader.startsWith('#define SD_TIER')) return; sh.fragmentShader = d + sh.fragmentShader; sh.vertexShader = d + sh.vertexShader; };

const SHADOW = `
#ifdef USE_SHADOWMAP
  #if NUM_DIR_LIGHT_SHADOWS > 0
    uniform highp sampler2DShadow uSunMap; varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
    struct DirectionalLightShadow { float shadowIntensity; float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; };
    uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
    // tent filters built from bilinear compares (Castano, "Shadow Mapping Summary", 2013)
    float sunShadow( DirectionalLightShadow s, vec4 c ) {
      vec2 q = abs( c.xy - 0.5 ); float edge = max( q.x, q.y ), z = c.z + s.shadowBias; if ( edge > 0.499 || z > 1.0 ) return 1.0;
      vec2 uv = c.xy * s.shadowMapSize, b = floor( uv + 0.5 ), f = uv + 0.5 - b, px = 1.0 / s.shadowMapSize; b = ( b - 0.5 ) * px; float r;
      #if SD_TIER > 1
        vec2 w0 = 4.0 - 3.0 * f, w2 = 1.0 + 3.0 * f, o0 = ( ( 3.0 - 2.0 * f ) / w0 - 2.0 ) * px, o1 = ( ( 3.0 + f ) / 7.0 ) * px, o2 = ( f / w2 + 2.0 ) * px;
        r = w0.x * w0.y * textureLod( uSunMap, vec3( b + o0, z ), 0.0 ) + 7.0 * w0.y * textureLod( uSunMap, vec3( b + vec2( o1.x, o0.y ), z ), 0.0 ) + w2.x * w0.y * textureLod( uSunMap, vec3( b + vec2( o2.x, o0.y ), z ), 0.0 )
          + 7.0 * w0.x * textureLod( uSunMap, vec3( b + vec2( o0.x, o1.y ), z ), 0.0 ) + 49.0 * textureLod( uSunMap, vec3( b + o1, z ), 0.0 ) + 7.0 * w2.x * textureLod( uSunMap, vec3( b + vec2( o2.x, o1.y ), z ), 0.0 )
          + w0.x * w2.y * textureLod( uSunMap, vec3( b + vec2( o0.x, o2.y ), z ), 0.0 ) + 7.0 * w2.y * textureLod( uSunMap, vec3( b + vec2( o1.x, o2.y ), z ), 0.0 ) + w2.x * w2.y * textureLod( uSunMap, vec3( b + o2, z ), 0.0 ); r /= 144.0;
      #else
        vec2 w0 = 3.0 - 2.0 * f, w1 = 1.0 + 2.0 * f, o0 = ( ( 2.0 - f ) / w0 - 1.0 ) * px, o1 = ( f / w1 + 1.0 ) * px;
        r = ( w0.x * w0.y * textureLod( uSunMap, vec3( b + o0, z ), 0.0 ) + w1.x * w0.y * textureLod( uSunMap, vec3( b + vec2( o1.x, o0.y ), z ), 0.0 ) + w0.x * w1.y * textureLod( uSunMap, vec3( b + vec2( o0.x, o1.y ), z ), 0.0 ) + w1.x * w1.y * textureLod( uSunMap, vec3( b + o1, z ), 0.0 ) ) / 16.0;
      #endif
      return mix( 1.0, r, s.shadowIntensity * smoothstep( 0.499, 0.44, edge ) );   // fades out at the edge of its reach
    }
  #endif
#endif`;

// sun highlight for the lighter levels, and for lamps on every level (the well-known mobile form of GGX)
const LITE = `
void RE_Direct_Lite( const in IncidentLight dl, const in vec3 N, const in vec3 V, const in PhysicalMaterial m, inout ReflectedLight rl ) {
  float nl = saturate( dot( N, dl.direction ) ); vec3 irr = nl * dl.color;
  #ifndef SD_MATTE
    vec3 h = normalize( dl.direction + V ); float nh = saturate( dot( N, h ) ), lh = saturate( dot( dl.direction, h ) ), a = m.roughness * m.roughness, a2 = max( a * a, 1e-4 ), d = nh * nh * ( a2 - 1.0 ) + 1.0;
    rl.directSpecular += irr * m.specularColor * ( RECIPROCAL_PI * a2 / ( d * d * max( 0.1, lh * lh ) * ( a * 4.0 + 2.0 ) ) );
  #endif
  rl.directDiffuse += irr * RECIPROCAL_PI * m.diffuseColor;
}
#undef RE_Direct
#if ( SD_TIER > 1 || defined( USE_CLEARCOAT ) ) && !defined( SD_MATTE )   // gems keep the full glass look on every level
  #define RE_Direct RE_Direct_Physical
#else
  #define RE_Direct( dl, P, N, V, C, m, rl ) RE_Direct_Lite( dl, N, V, m, rl )
#endif
#define RE_Lamp( dl, P, N, V, C, m, rl ) RE_Direct_Lite( dl, N, V, m, rl )
#if ( SD_TIER == 0 && !defined( USE_CLEARCOAT ) ) || defined( SD_MATTE )
  void RE_Sky_Lite( const in vec3 rad, const in vec3 irr, const in vec3 N, const in vec3 V, const in PhysicalMaterial m, inout ReflectedLight rl ) {
    vec3 e = irr * RECIPROCAL_PI;
    #ifdef SD_MATTE
      rl.indirectDiffuse += m.diffuseColor * e * 0.95; rl.indirectSpecular += e * 0.045;
    #else
      vec2 ab = DFGApprox( N, V, m.roughness ); vec3 s = m.specularColor * ab.x + ab.y; rl.indirectSpecular += rad * s; rl.indirectDiffuse += m.diffuseColor * e * ( 1.0 - max( s.r, max( s.g, s.b ) ) );
    #endif
  }
  #undef RE_IndirectSpecular
  #define RE_IndirectSpecular( rad, irr, cr, P, N, V, C, m, rl ) RE_Sky_Lite( rad, irr, N, V, m, rl )
#endif
`;

const SKY = `
#ifdef USE_ENVMAP
  uniform vec3 uSH[ 9 ]; vec3 sdSky = vec3( 0.0 );
  // soft light arriving at a surface that faces n (world space)
  vec3 skyIrr( vec3 n ) { return max( uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * ( n.x * n.y ) + uSH[5] * ( n.y * n.z ) + uSH[6] * ( 3.0 * n.z * n.z - 1.0 ) + uSH[7] * ( n.x * n.z ) + uSH[8] * ( n.x * n.x - n.y * n.y ), 0.0 ); }
  vec3 getIBLIrradiance( const in vec3 normal ) { return sdSky = skyIrr( inverseTransformDirection( normal, viewMatrix ) ) * envMapIntensity; }
  vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
    #if defined( SD_MATTE )
      return sdSky * RECIPROCAL_PI;
    #else
      vec3 r = reflect( - viewDir, normal ); r = inverseTransformDirection( normalize( mix( r, normal, roughness * roughness ) ), viewMatrix );
      #if SD_TIER == 0 && !defined( USE_CLEARCOAT )
        return skyIrr( r ) * RECIPROCAL_PI * envMapIntensity;
      #elif SD_TIER < 2
        return bilinearCubeUV( envMap, r, floor( clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP ) + 0.5 ) ) * envMapIntensity;
      #else
        return textureCubeUV( envMap, r, roughness ).rgb * envMapIntensity;
      #endif
    #endif
  }
#endif`;

// value noise: sdNoise(p) as before, sdRipple(p) its slope. 64 cells per repeat, 4 texels per cell
export const NOISE_GLSL = `
#ifndef SD_NOISE
#define SD_NOISE
uniform highp sampler2D uNoise;
float sdNoise( vec2 p ) { return texture2D( uNoise, p * 0.015625 ).r; }
vec3 sdNoise3( vec2 p ) { return texture2D( uNoise, p * 0.015625 ).rgb; }
#endif`;

let done = false;
export function patchLights() {
  if (done) return; done = true; const C = THREE.ShaderChunk, sub = (k, a, b) => { if (!C[k].includes(a)) console.warn('light patch', k, a.slice(0, 40)); C[k] = C[k].replace(a, b); };
  C.shadowmap_pars_fragment = SHADOW;
  // the loops: lamps are tested against their reach first; the sun reads its shadow only on lit sides
  sub('lights_fragment_begin', 'getPointLightInfo( pointLight, geometryPosition, directLight );', '{ vec3 toLamp = pointLight.position - geometryPosition; if ( dot( toLamp, toLamp ) < pointLight.distance * pointLight.distance ) { getPointLightInfo( pointLight, geometryPosition, directLight );');
  sub('lights_fragment_begin', 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_SPOT_LIGHTS', 'RE_Lamp( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_SPOT_LIGHTS');
  sub('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;', 'if ( receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) directLight.color *= sunShadow( directionalLightShadow, vDirectionalShadowCoord[ i ] );');
  C.lights_physical_pars_fragment += LITE; C.lights_lambert_pars_fragment += '\n#define RE_Lamp RE_Direct_Lambert\n'; if (C.lights_phong_pars_fragment) C.lights_phong_pars_fragment += '\n#define RE_Lamp RE_Direct_BlinnPhong\n'; if (C.lights_toon_pars_fragment) C.lights_toon_pars_fragment += '\n#define RE_Lamp RE_Direct_Toon\n';
  C.envmap_physical_pars_fragment = SKY;
  // occlusion, roughness and metal share one picture: read it once
  sub('metalnessmap_fragment', 'vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );', '#ifdef USE_ROUGHNESSMAP\n\tvec4 texelMetalness = texelRoughness;\n\t#else\n\tvec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );\n\t#endif');
  sub('aomap_fragment', 'texture2D( aoMap, vAoMapUv ).r', 'SD_AO');
  C.aomap_fragment = '#if defined( USE_ROUGHNESSMAP ) && defined( STANDARD )\n#define SD_AO texelRoughness.r\n#else\n#define SD_AO texture2D( aoMap, vAoMapUv ).r\n#endif\n' + C.aomap_fragment;
}

// a depth picture the card can filter while it compares; 16 bits are plenty for a box 190 m deep
export function sunTarget(size) {
  const d = new THREE.DepthTexture(size, size, THREE.UnsignedShortType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  const t = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); t.texture.name = 'sun'; return t;
}

const quad = (frag, u) => { const s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); m.frustumCulled = false; s.add(m); return { s, c: new THREE.Camera(), free() { g.dispose(); m.material.dispose(); } }; };
// painted once by the card with the very hash the shaders used, so all patterns stay where they were
export function makeNoise(r) {
  const t = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: false });
  const q = quad(`float h(vec2 p){ p = mod(p, 64.0); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){ vec2 p = gl_FragCoord.xy / 4.0, i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f), d = 6.0 * f * (1.0 - f); float a = h(i), b = h(i + vec2(1., 0.)), c = h(i + vec2(0., 1.)), e = h(i + 1.0);
      gl_FragColor = vec4(mix(mix(a, b, u.x), mix(c, e, u.x), u.y), d.x * mix(b - a, e - c, u.y), d.y * mix(c - a, e - b, u.x), 1.0); }`, {});
  const old = r.getRenderTarget(); r.setRenderTarget(t); r.render(q.s, q.c); r.setRenderTarget(old); q.free(); t.texture.userData.keep = true; L.uNoise.value = t.texture;
}

// soft sky light as nine numbers per colour, measured from the same sky the reflections come from
export function bakeSky(r, scene) {
  const N = 16, half = !r.extensions.has('EXT_color_buffer_float'), t = new THREE.WebGLCubeRenderTarget(N, { type: half ? THREE.HalfFloatType : THREE.FloatType, format: THREE.RGBAFormat }), cam = new THREE.CubeCamera(0.1, 100, t), buf = half ? new Uint16Array(N * N * 4) : new Float32Array(N * N * 4), sh = Array.from({ length: 9 }, () => [0, 0, 0]), d = new THREE.Vector3(); let W = 0;
  cam.update(r, scene);
  for (let f = 0; f < 6; f++) {
    r.readRenderTargetPixels(t, 0, 0, N, N, buf, f);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1;   // the direction a cube map texel stands for
      if (f === 0) d.set(1, -v, -u); else if (f === 1) d.set(-1, -v, u); else if (f === 2) d.set(u, 1, v); else if (f === 3) d.set(u, -1, -v); else if (f === 4) d.set(u, -v, 1); else d.set(-u, -v, -1);
      const w = 4 / Math.pow(1 + u * u + v * v, 1.5), l = d.length(), nx = d.x / l, ny = d.y / l, nz = d.z / l, o = (y * N + x) * 4; W += w;
      const B = [0.282095, 0.488603 * ny, 0.488603 * nz, 0.488603 * nx, 1.092548 * nx * ny, 1.092548 * ny * nz, 0.315392 * (3 * nz * nz - 1), 1.092548 * nx * nz, 0.546274 * (nx * nx - ny * ny)];
      for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) sh[k][c] += Math.min(40, half ? THREE.DataUtils.fromHalfFloat(buf[o + c]) : buf[o + c]) * B[k] * w;
    }
  }
  t.dispose();
  // light on a surface: each band weakened by the cosine lobe, with the basis folded in, so the shader only multiplies
  const n = 4 * Math.PI / W, A = [Math.PI, 2 * Math.PI / 3, 2 * Math.PI / 3, 2 * Math.PI / 3, Math.PI / 4, Math.PI / 4, Math.PI / 4, Math.PI / 4, Math.PI / 4], K = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
  sh.forEach((c, k) => L.uSH.value[k].set(c[0], c[1], c[2]).multiplyScalar(n * A[k] * K[k]));
}
