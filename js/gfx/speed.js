// How fast is this graphics card? About a second of drawing in small slices while the title is up, so Automatic starts on the
// right level instead of finding out the hard way. 1.0 is the card the levels were measured on (an RTX 3060). A card that was idle
// runs at a tenth of its speed at first, so the test goes on until the reading stops rising, and the best one ever seen is kept.
const VS = '#version 300 es\nvoid main(){ gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }';
const FS = `#version 300 es
precision highp float; uniform sampler2D t; uniform float k; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / 512.0; vec4 s = vec4(p, k, 1.0); for (int i = 0; i < 12; i++) { vec4 a = texture(t, p * (1.0 + float(i) * 0.37) + s.xy * 0.03); s = s * 0.7 + a * inversesqrt(dot(s, s) + 0.5); s.xyz += pow(abs(s.yzx), vec3(1.3)) * 0.2 - normalize(s.zxy + 0.1) * a.w * 0.1; } o = s * 0.05; }`;
const UNIT = 7.5;   // Mpixels per ms on the reference card
export function cardName(r) { const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; }
export const shortName = (n) => (/^ANGLE \([^,]*, (.*?)(?: \(0x[^)]*\))?(?: Direct3D.*| vs_.*)?,/.exec(n) || [0, n])[1].replace(/\((R|TM)\)/gi, '').replace(/\s+/g, ' ').trim();
export const software = (n) => /swiftshader|llvmpipe|softpipe|microsoft basic|software/i.test(n);
export async function measure(r) {
  const gl = r.getContext(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, N = 512, px = new Uint8Array(4);
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return 0;
  const mk = (w, d) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, w, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, d ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); if (d) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  gl.activeTexture(gl.TEXTURE0); const noise = new Uint8Array(256 * 256 * 4); for (let i = 0; i < noise.length; i++) noise[i] = (i * 2654435761 >>> 13) & 255;
  const out = mk(N, null), src = mk(256, noise), fb = gl.createFramebuffer(), vao = gl.createVertexArray(); let best = 0, top = 0, n = 2; const t0 = performance.now(), nap = () => new Promise((k) => setTimeout(k, 0));
  const go = (k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); gl.useProgram(p); gl.bindVertexArray(vao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST]) gl.disable(c); gl.colorMask(true, true, true, true); gl.viewport(0, 0, N, N); for (let i = 0; i < k; i++) { gl.uniform1f(gl.getUniformLocation(p, 'k'), i); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  go(1); r.resetState(); for (;;) { const t = performance.now(); if (t - t0 > 1600 || (t - t0 > 600 && t - top > 280)) break; go(n); const ms = performance.now() - t, v = n * N * N / 1e6 / Math.max(ms, 0.05); r.resetState(); if (v > best * 1.03) top = t; best = Math.max(best, v); if (ms < 9) n = Math.min(8192, n * 2); await nap(); }
  gl.deleteFramebuffer(fb); gl.deleteTexture(out); gl.deleteTexture(src); gl.deleteVertexArray(vao); gl.deleteProgram(p); r.resetState(); return best / UNIT;
}
