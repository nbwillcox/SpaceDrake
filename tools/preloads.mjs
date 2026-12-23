// Writes the list of program files into index.html, so the browser fetches them all at once instead of finding them one import
// at a time: node tools/preloads.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), seen = new Set(), walk = (f) => { if (seen.has(f)) return; seen.add(f); const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); for (const m of s.matchAll(/^\s*(?:import|export)[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)) walk(path.posix.join(path.posix.dirname(f), m[1] || m[2])); };
walk('js/main.js'); const list = ['lib/three.module.min.js', ...[...seen].filter((f) => f !== 'js/main.js')], p = path.join(ROOT, 'index.html'); let h = fs.readFileSync(p, 'utf8');
h = h.replace(/<!-- preload -->[\s\S]*?<!-- \/preload -->\n?/, ''); h = h.replace('</head>', '<!-- preload -->\n' + list.map((f) => `<link rel="modulepreload" href="${f}">`).join('\n') + '\n<!-- /preload -->\n</head>'); fs.writeFileSync(p, h); console.log(list.length, 'files listed');
