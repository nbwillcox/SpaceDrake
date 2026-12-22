// Static check, no browser: every model and texture the game can ask for exists, parses, and stays inside its budget.
//   node tools/check_assets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS } from '../js/levels/index.js';
import { buildSpec } from '../js/levelgen.js';
import { DRAGON } from '../js/dragons.js';
globalThis.document = globalThis.document || { createElement: () => ({ getContext: () => null }) };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), A = path.join(root, 'assets'), man = JSON.parse(fs.readFileSync(path.join(A, 'manifest.json'), 'utf8'));
let bad = 0; const fail = (...m) => { bad++; console.log('FAIL', ...m); };
for (const [id, m] of Object.entries(man.models)) {
  const f = path.join(A, m.f); if (!fs.existsSync(f)) { fail('missing file', m.f); continue; }
  const b = fs.readFileSync(f); if (b.readUInt32LE(0) !== 0x46546c67 || b.readUInt32LE(8) !== b.length) { fail('broken glb', id); continue; }
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); for (const a of j.accessors) { const v = j.bufferViews[a.bufferView]; if (v.byteOffset + v.byteLength > j.buffers[0].byteLength) fail('accessor out of range', id); }
  if (m.kb > 2600) fail('too big', id, m.kb, 'KB'); if (m.tris > 45000) fail('too many triangles', id, m.tris);
}
for (const [id, t] of Object.entries(man.tex)) if (!fs.existsSync(path.join(A, t.f))) fail('missing texture', id);
const { needs } = await import('../js/gfx/needs.js'), miss = { m: new Set(), t: new Set() }; let worst = ['', 0];
for (const [id, def] of Object.entries(LEVELS)) {
  const spec = def.kind === 'flight' ? null : buildSpec(def), n = needs(def, spec, (d) => DRAGON[d]); let kb = 0;
  for (const m of n.models) { if (!man.models[m]) miss.m.add(m); else kb += man.models[m].kb; } for (const t of n.tex) { if (!man.tex[t]) miss.t.add(t); else kb += fs.statSync(path.join(A, man.tex[t].f)).size / 1024; }
  if (kb > worst[1]) worst = [id, kb];
}
if (miss.m.size) console.log('models not made yet (procedural art is used):', [...miss.m].join(' ')); if (miss.t.size) console.log('textures not made yet:', [...miss.t].join(' '));
const src = ['js', 'css'].flatMap((d) => fs.readdirSync(path.join(root, d), { recursive: true }).filter((f) => /\.(js|css)$/.test(f)).map((f) => path.join(d, f))); for (const f of src) if (/https?:\/\/(?!www\.w3\.org)/.test(fs.readFileSync(path.join(root, f), 'utf8'))) fail('external address in', f);
for (const f of ['title', 'logo', 'realm_mossgate', 'realm_brightforge', 'realm_mistral', 'realm_glimmerdeep', 'realm_duskmarket', 'realm_keep', 'ico_gem', 'ico_elder', 'ico_sunstone', 'ico_dragon', 'ico_heart', 'ico_foe', 'ico_firefly']) if (!fs.existsSync(path.join(A, 'ui', f + '.webp'))) console.log('menu art not made yet:', f);
console.log(`${Object.keys(man.models).length} models, ${Object.keys(man.tex).length} textures; heaviest level ${worst[0]} ${(worst[1] / 1024).toFixed(1)} MB; ${bad ? bad + ' problems' : 'all good'}`); process.exit(bad ? 1 : 0);
