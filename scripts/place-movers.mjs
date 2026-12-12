// range-day-thirty-one: places the moving steel on the surveyed ground, the way scripts/place-near.mjs places the near targets:
// for each mover in data/courses.json (each course's `movers`), the plate's centre height above the eye at the track's two ends
// (riseLeftFt, riseRightFt; the track follows the ground's slope between them) and the least clearance of the line of sight over
// the ground at the ends and the middle. Where the ground humps, so the track's middle would stand on its own ground above the straight line between the ends,
// both ends are lifted by the difference (the track never runs into the ground). It writes nothing; the lifted figures it prints
// are the ones written into data/courses.json.
//   node scripts/place-movers.mjs
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { place, heightsOf } from './place-near.mjs';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { flat } = require(join(root, 'lib', 'data.js')).load();
for (const id of ['cta-piru', 'angeles-sylmar']) {
  const c = flat.courses[id], h = heightsOf(id);
  for (const m of c.movers || []) {
    const half = m.trackFt / 6, t = { yards: m.yards, widthIn: m.widthIn, heightIn: m.heightIn, kind: 'steel' };
    const [L, C, R] = [-half, 0, half].map((o) => place(id, { ...t, lateralYd: m.lateralYd + o }, h));
    const lift = Math.max(0, C.rise - (L.rise + R.rise) / 2);
    console.log(`${id} ${m.yards} yd, track centre ${m.lateralYd} yd: written riseLeftFt ${(L.rise + lift).toFixed(1)}, riseRightFt ${(R.rise + lift).toFixed(1)} (on the ground ${L.rise.toFixed(1)} and ${R.rise.toFixed(1)}, lifted ${lift.toFixed(1)}; middle on its own ground ${C.rise.toFixed(1)}); least clearance ${[L, C, R].map((x) => `${x.leastFt.toFixed(1)} ft at ${x.whereYd} yd`).join(', ')}`);
  }
}
