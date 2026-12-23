// Run: node tests/flow.test.js        (about a minute; three processes)
// Every hand-built level keeps to the rules of DESIGN.md section 18: at least three locks that even the best possible jump cannot
// get round, no straight corridor, little empty ground, no long dull stretch, and nothing that works something far out of sight.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LEVELS } from '../js/levels/index.js';
import { flow, broken } from '../tools/flow.mjs';

const ids = Object.keys(LEVELS).filter((k) => LEVELS[k].bar), N = 3, me = fileURLToPath(import.meta.url), part = process.argv[2];
if (part !== undefined) {
  for (const id of ids.filter((_, i) => i % N === +part)) { const r = flow(id), b = broken(r); console.log(b.length ? `FAIL ${id}: ${b.join('; ')}` : `ok   ${id}: ${r.locks} locks, tour ${r.tour} m`); if (b.length) process.exitCode = 1; }
} else {
  const codes = await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done) => spawn(process.execPath, [me, String(i)], { stdio: 'inherit' }).on('close', done))));
  const bad = codes.filter(Boolean).length; console.log(bad ? 'flow: FAILED' : `flow: all ${ids.length} levels keep to the rules`); process.exit(bad ? 1 : 0);
}
