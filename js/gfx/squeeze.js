// Packs pictures into BC7 while they load, on the graphics card itself: a quarter of the memory, and faster to draw with,
// because the card can keep four times as much of a picture in its cache. The downloads stay small WebP files.
// Mode 6 only (one line of 16 steps through each 4x4 block, 7 bits + 1 per channel): plain, quick and close to lossless here.
import * as THREE from 'three';

const VS = '#version 300 es\nvoid main(){ vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }';
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D src; uniform int lod; uniform ivec2 org; uniform bool srgb; layout(location = 0) out uvec4 o;
const float W[16] = float[](0., 4., 9., 13., 17., 21., 26., 30., 34., 38., 43., 47., 51., 55., 60., 64.);
vec4 px[16]; int id[16]; uvec4 q0, q1; uint p0, p1; vec4 r0, r1; bool solid = true;
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.0031308), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void quant(vec4 e, out uvec4 q, out uint p, out vec4 r){
  vec4 a = clamp(floor(e * 0.5 + 0.5), 0.0, 127.0), b = clamp(floor((e - 1.0) * 0.5 + 0.5), 0.0, 127.0), ra = a * 2.0, rb = b * 2.0 + 1.0, da = ra - e, db = rb - e; if (solid) { da.a = db.a = 0.0; }
  if (dot(da, da) < dot(db, db)) { q = uvec4(a); p = 0u; r = ra; } else { q = uvec4(b); p = 1u; r = rb; } }
void fit(){ vec4 d = r1 - r0; float l = max(dot(d, d), 1e-4); for (int i = 0; i < 16; i++) id[i] = int(clamp(dot(px[i] - r0, d) / l, 0.0, 1.0) * 15.0 + 0.5); }
void main(){
  ivec2 s = textureSize(src, lod), b = (ivec2(gl_FragCoord.xy) - org) * 4; vec4 mean = vec4(0.0);
  for (int i = 0; i < 16; i++) { vec4 c = texelFetch(src, min(b + ivec2(i & 3, i >> 2), s - 1), lod); if (srgb) c.rgb = enc(c.rgb); if (c.a < 0.998) solid = false; px[i] = c * 255.0; mean += px[i]; } mean /= 16.0;
  mat4 C = mat4(0.0); for (int i = 0; i < 16; i++) { vec4 d = px[i] - mean; C += outerProduct(d, d); }
  vec4 v = C[0]; if (C[1][1] > v.x) v = C[1]; if (C[2][2] > max(C[0][0], C[1][1])) v = C[2]; if (C[3][3] > max(C[0][0], max(C[1][1], C[2][2]))) v = C[3];
  for (int i = 0; i < 5; i++) { v = C * v; float m = max(max(abs(v.x), abs(v.y)), max(abs(v.z), abs(v.w))); if (m < 1e-6) { v = vec4(0.5); break; } v /= m; } v = normalize(v);
  float lo = 1e9, hi = -1e9; for (int i = 0; i < 16; i++) { float t = dot(px[i] - mean, v); lo = min(lo, t); hi = max(hi, t); }
  vec4 e0 = clamp(mean + v * lo, 0.0, 255.0), e1 = clamp(mean + v * hi, 0.0, 255.0);
  for (int k = 0; k < 2; k++) { // ends moved to where the sixteen steps fit best
    quant(e0, q0, p0, r0); quant(e1, q1, p1, r1); fit(); float aa = 0.0, ab = 0.0, bb = 0.0; vec4 X = vec4(0.0), Y = vec4(0.0);
    for (int i = 0; i < 16; i++) { float w = W[id[i]] / 64.0, u = 1.0 - w; aa += u * u; ab += u * w; bb += w * w; X += u * px[i]; Y += w * px[i]; }
    float D = aa * bb - ab * ab; if (D < 1e-3) break; e0 = clamp((X * bb - Y * ab) / D, 0.0, 255.0); e1 = clamp((Y * aa - X * ab) / D, 0.0, 255.0); }
  quant(e0, q0, p0, r0); quant(e1, q1, p1, r1); if (solid) q0.a = q1.a = 127u; fit();
  if (id[0] > 7) { uvec4 t = q0; q0 = q1; q1 = t; uint p = p0; p0 = p1; p1 = p; for (int i = 0; i < 16; i++) id[i] = 15 - id[i]; }
  o.x = 64u | q0.r << 7 | q1.r << 14 | q0.g << 21 | q1.g << 28;
  o.y = q1.g >> 4 | q0.b << 3 | q1.b << 10 | q0.a << 17 | q1.a << 24 | p0 << 31;
  o.z = p1 | uint(id[0]) << 1; for (int i = 1; i < 8; i++) o.z |= uint(id[i]) << (i * 4);
  o.w = 0u; for (int i = 8; i < 16; i++) o.w |= uint(id[i]) << (i * 4 - 32);
}`;

let R = null, gl = null, prog = null, U = null, vao = null, fb = null, ok = false;
export function initSqueeze(renderer) {
  R = renderer; gl = R.getContext(); ok = false; prog = null; if (!gl.getExtension('EXT_texture_compression_bptc')) return;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }; prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); ok = null;   // checked on first use: the card builds it meanwhile
}
export const squeezes = () => {
  if (ok !== null) return ok; ok = !!gl.getProgramParameter(prog, gl.LINK_STATUS); if (!ok) { console.warn('squeeze', gl.getProgramInfoLog(prog)); return false; }
  U = {}; for (const k of ['src', 'lod', 'org', 'srgb']) U[k] = gl.getUniformLocation(prog, k); vao = gl.createVertexArray(); fb = gl.createFramebuffer(); return true;
};

// bitmap -> compressed texture. skip: how many of the largest sizes to leave out (1 = half size)
export function squeeze(bmp, srgb, skip = 0) {
  const w = bmp.width, h = bmp.height, n = Math.floor(Math.log2(Math.max(w, h))) + 1; if ((w >> skip) % 4 || (h >> skip) % 4) skip = 0;
  const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texStorage2D(gl.TEXTURE_2D, n, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bmp); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  // every size goes on one sheet, so there is one read-back per picture: the largest at the bottom, the rest side by side above it
  const at = []; let x = 0; for (let i = skip; i < n; i++) { const mw = Math.max(1, w >> i), mh = Math.max(1, h >> i), bw = Math.ceil(mw / 4), bh = Math.ceil(mh / 4), up = i > skip; at.push({ i, mw, mh, bw, bh, x: up ? x : 0, y: up ? Math.ceil((h >> skip) / 4) : 0 }); if (up) x += bw; }
  const SW = Math.max(at[0].bw, x), SH = at[0].bh + (at[1] ? at[1].bh : 0), rt = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, SW, SH); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0);
  gl.useProgram(prog); gl.bindVertexArray(vao); for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(c); gl.colorMask(true, true, true, true); gl.uniform1i(U.src, 0); gl.uniform1i(U.srgb, srgb ? 1 : 0);
  for (const m of at) { gl.viewport(m.x, m.y, m.bw, m.bh); gl.uniform1i(U.lod, m.i); gl.uniform2i(U.org, m.x, m.y); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  const all = new Uint32Array(SW * SH * 4); gl.readPixels(0, 0, SW, SH, gl.RGBA_INTEGER, gl.UNSIGNED_INT, all);
  const mips = at.map((m) => { const d = new Uint32Array(m.bw * m.bh * 4); for (let y = 0; y < m.bh; y++) { const s = ((m.y + y) * SW + m.x) * 4; d.set(all.subarray(s, s + m.bw * 4), y * m.bw * 4); } return { data: new Uint8Array(d.buffer), width: m.mw, height: m.mh }; });
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(tx); gl.deleteTexture(rt); gl.bindVertexArray(null); R.resetState();
  const t = new THREE.CompressedTexture(mips, at[0].mw, at[0].mh, THREE.RGBA_BPTC_Format, THREE.UnsignedByteType); t.userData.bytes = mips.reduce((a, m) => a + m.data.length, 0);
  t.onUpdate = () => { t.mipmaps = t.mipmaps.map((m) => ({ width: m.width, height: m.height, data: null })); t.onUpdate = null; t.userData.sent = true; };   // it lives on the card now; a second copy here would only fill memory
  return t;
}
