// Places the match stage (range-day-twenty-seven) on the canyon course's surveyed ground, the way scripts/place-bay.mjs places the
// pistol bay. The stage has its own frame: its origin is the middle of the walking area's back edge (the uprange edge), x yards to
// the right, y yards downrange along the rifle line's bearing of fire. The walking area is 30 yards across and 20 deep; the
// targets stand up to 45 yards downrange of the origin. A stage is a bay graded level, so the stage is put where the surveyed
// ground over that whole area rises and falls least: --scan lists, for offsets along the shelter's roof line (sideways) and
// downrange of the rifle line's firing position, the ground's spread over the area. Without --scan it prints the chosen place's
// map position and the ground's spread there. It writes nothing; the figures it prints are the ones in data/courses.json
// (matchStage), and test/match.test.js checks them.
//   node scripts/place-stage.mjs [--scan]
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { heightsOf, pointOn } from './place-near.mjs';
import { utmToLatLon } from './place-bay.mjs';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { flat } = require(join(root, 'lib', 'data.js')).load();
const FT = 0.3048;
const ID = 'cta-piru';

// The ground's lowest and highest point over the stage's whole area (the walking area and the targets beyond), in metres above
// the stage origin's ground, read on a 1-yard grid.
export function spread(c, h, offsetYd, forwardYd) {
  const o = pointOn(c, forwardYd, offsetYd), g0 = h.heightAt(o.e, o.n);
  let lo = Infinity, hi = -Infinity;
  for (let y = 0; y <= 45; y += 1) for (let x = -15; x <= 15; x += 1) {
    const p = pointOn(c, forwardYd + y, offsetYd + x), g = h.heightAt(p.e, p.n) - g0;
    lo = Math.min(lo, g); hi = Math.max(hi, g);
  }
  return { lo, hi, origin: o, groundM: g0 };
}

// The stage's place and layout (range-day-twenty-seven): offsetYd and forwardYd put its origin from the rifle line's firing position
// (the flattest place --scan found); the walls and targets are the stage's design, in the stage's frame (yards).
export const PLACE = { offsetYd: 10, forwardYd: 10 };
export const WALK = { xMin: -15, xMax: 15, yMin: 0, yMax: 20 };
export const WALLS = [
  { id: 'left-wall', x1: -15, y1: 8, x2: -6, y2: 8 },
  { id: 'right-wall', x1: 4, y1: 12, x2: 12, y2: 12 },
  { id: 'centre-divider', x1: -2, y1: 14, x2: -2, y2: 20 },
  { id: 'barricade', x1: 6, y1: 4, x2: 8.5, y2: 4 },
  { id: 'right-side-wall', x1: 12, y1: 0, x2: 12, y2: 6 },
];
export const TARGETS = [
  { id: 'steel-1', kind: 'steel', x: -10, y: 30 },
  { id: 'steel-2', kind: 'steel', x: 2, y: 38 },
  { id: 'steel-3', kind: 'steel', x: 11, y: 26 },
  { id: 'paper-1', kind: 'paper', x: -5, y: 25 },
  { id: 'paper-2', kind: 'paper', x: 6, y: 33 },
  { id: 'paper-3', kind: 'paper', x: -1, y: 44 },
  { id: 'no-shoot-1', kind: 'noshoot', x: -6.4, y: 25 },
  { id: 'no-shoot-2', kind: 'noshoot', x: 7.4, y: 33 },
];
// The ground under a stage point (x yards right, y yards downrange of the origin), in feet above the origin's ground.
export function groundFt(c, h, x, y) {
  const o = pointOn(c, PLACE.forwardYd, PLACE.offsetYd), g0 = h.heightAt(o.e, o.n);
  const p = pointOn(c, PLACE.forwardYd + y, PLACE.offsetYd + x);
  return (h.heightAt(p.e, p.n) - g0) / FT;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const c = flat.courses[ID], h = heightsOf(ID);
  if (process.argv.includes('--figures')) {
    const s = spread(c, h, PLACE.offsetYd, PLACE.forwardYd), ll = utmToLatLon(s.origin.e, s.origin.n);
    const grid = [];
    for (let y = WALK.yMin; y <= WALK.yMax; y += 2) { const row = []; for (let x = WALK.xMin; x <= WALK.xMax; x += 2) row.push(Math.round(groundFt(c, h, x, y) * 100) / 100); grid.push(row); }
    console.log(JSON.stringify({ easting: +s.origin.e.toFixed(1), northing: +s.origin.n.toFixed(1), lat: +ll.lat.toFixed(7), lon: +ll.lon.toFixed(7), groundM: +s.groundM.toFixed(2), spreadFt: [+(s.lo / FT).toFixed(1), +(s.hi / FT).toFixed(1)], grid, targets: TARGETS.map((t) => ({ id: t.id, groundFt: Math.round(groundFt(c, h, t.x, t.y) * 100) / 100 })) }));
    process.exit(0);
  }
  if (process.argv.includes('--scan')) {
    const rows = [];
    for (let off = -200; off <= 200; off += 10) for (let fwd = -30; fwd <= 80; fwd += 10) {
      try { const s = spread(c, h, off, fwd); if (Number.isFinite(s.lo)) rows.push({ off, fwd, range: (s.hi - s.lo) / FT, lo: s.lo / FT, hi: s.hi / FT }); } catch {}
    }
    rows.sort((a, b) => a.range - b.range);
    for (const r of rows.slice(0, 25)) console.log(`offset ${String(r.off).padStart(5)} yd, downrange ${String(r.fwd).padStart(4)} yd: ground from ${r.lo.toFixed(1)} to ${r.hi.toFixed(1)} ft (spread ${r.range.toFixed(1)} ft)`);
  } else {
    const S = c.matchStage;
    const s = spread(c, h, S.offsetYd, S.forwardYd);
    const ll = utmToLatLon(s.origin.e, s.origin.n);
    console.log(`stage at ${S.offsetYd} yd sideways, ${S.forwardYd} yd downrange: E ${s.origin.e.toFixed(1)} N ${s.origin.n.toFixed(1)}, lat ${ll.lat.toFixed(7)} lon ${ll.lon.toFixed(7)}, ground ${s.groundM.toFixed(2)} m; over the stage from ${(s.lo / FT).toFixed(1)} to ${(s.hi / FT).toFixed(1)} ft`);
  }
}
