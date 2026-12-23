// Lists the models and textures of every level for the look-ahead loader: node tools/needs.mjs  ->  assets/needs.json
// Run it after changing levels or models. A stale list does no harm: a level still loads whatever it needs when it opens.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (f) => pathToFileURL(path.join(ROOT, f)).href;
const { LEVELS } = await import(at('js/levels/index.js')), { buildSpec } = await import(at('js/levelgen.js')), { needs } = await import(at('js/gfx/needs.js')), { DRAGON } = await import(at('js/dragons.js'));
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/manifest.json'))), names = [], ix = new Map(), num = (k) => { if (!ix.has(k)) { ix.set(k, names.length); names.push(k); } return ix.get(k); }, out = {};
for (const id in LEVELS) {
  const def = LEVELS[id], spec = def.kind === 'flight' ? null : buildSpec(def), n = needs(def, spec, (d) => DRAGON[d]), next = spec ? [...new Set(spec.entities.filter((e) => e.t === 'portal' && LEVELS[e.target]).map((e) => e.target))] : [];
  out[id] = { m: n.models.filter((k) => M.models[k]).map((k) => num('m:' + k)), t: n.tex.filter((k) => M.tex[k]).map((k) => num('t:' + k)), next };
}
fs.writeFileSync(path.join(ROOT, 'assets/needs.json'), JSON.stringify({ names, levels: out })); console.log(Object.keys(out).length, 'levels,', names.length, 'files,', (fs.statSync(path.join(ROOT, 'assets/needs.json')).size / 1024).toFixed(0), 'KB');
