// Places each course's pistol bay (range-day-twenty-four) on the surveyed ground, the way scripts/place-near.mjs places the near
// targets: the bay's firing position is the rifle line's, moved sideways along the shelter (offsetYd, right positive, square to the
// line of fire) and downrange (forwardYd); its line of fire is the rifle line's bearing; its targets stand from there at their
// distances and sideways places. Prints, for each bay, the ground under the bay's firing position and its map position (easting,
// northing, latitude, longitude), and for each target its centre's height above the eye (riseFt), its map position and the least
// clearance of the line of sight over the ground. With --scan it also lists, for sideways offsets from -100 to 100 yards, how much the
// ground rises or falls over the bay's first 55 yards (the flatter the better) and whether every target's line of sight clears it.
// It writes nothing; the figures it prints are the ones written into data/courses.json, and test/terrain.test.js checks them.
//   node scripts/place-bay.mjs [--scan]
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { heightsOf, pointOn, place } from './place-near.mjs';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { flat } = require(join(root, 'lib', 'data.js')).load();
const YD = 0.9144, FT = 0.3048;

// UTM zone 11N (NAD83, GRS80) to latitude and longitude, for the bay's firing position (the sun's place uses them).
export function utmToLatLon(e, n) {
  const a = 6378137, f = 1 / 298.257222101, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2), lon0 = (-117 * Math.PI) / 180;
  const x = e - 500000, M = n / k0, mu = M / (a * (1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 ** 3) / 256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 * e1) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu);
  const N1 = a / Math.sqrt(1 - e2 * Math.sin(p1) ** 2), T1 = Math.tan(p1) ** 2, C1 = ep2 * Math.cos(p1) ** 2, R1 = (a * (1 - e2)) / (1 - e2 * Math.sin(p1) ** 2) ** 1.5, D = x / (N1 * k0);
  const lat = p1 - ((N1 * Math.tan(p1)) / R1) * ((D * D) / 2 - ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4) / 24 + ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6) / 720);
  const lon = lon0 + (D - ((1 + 2 * T1 + C1) * D ** 3) / 6 + ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5) / 120) / Math.cos(p1);
  return { lat: (lat * 180) / Math.PI, lon: (lon * 180) / Math.PI };
}

// The bay as a course of its own: the rifle line's course with its firing position moved to the bay's.
// A pistol is shot standing: the bay's eye stands at eyeHeightFt over its ground (the rifle line's is the seated bench's, data/look.json).
export const STANDING_EYE_FT = 5.4;
export function bayCourse(id, offsetYd, forwardYd, eyeHeightFt = (flat.courses[id].pistolBay && flat.courses[id].pistolBay.eyeHeightFt) || STANDING_EYE_FT) {
  const c = flat.courses[id];
  const q = pointOn(c, forwardYd, offsetYd);
  return { ...c, eyeHeightFt, firing: { ...c.firing, easting: q.e, northing: q.n } };
}

// One bay target's place, from the bay's firing position.
export function placeInBay(id, bay, t, h) {
  return place(id, t, h, bayCourse(id, bay.offsetYd, bay.forwardYd));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) for (const id of ['cta-piru', 'angeles-sylmar']) {
  const c = flat.courses[id], h = heightsOf(id);
  console.log(`${id}:`);
  if (process.argv.includes('--scan')) {
    for (let off = -100; off <= 100; off += 5) {
      const bc = bayCourse(id, off, 0);
      const g0 = h.heightAt(bc.firing.easting, bc.firing.northing);
      let lo = Infinity, hi = -Infinity;
      for (let d = 0; d <= 55; d += 1) { const p = pointOn(bc, d, 0); const g = h.heightAt(p.e, p.n) - g0; lo = Math.min(lo, g); hi = Math.max(hi, g); }
      const bay = { offsetYd: off, forwardYd: 0 };
      const clears = (c.pistolBay ? c.pistolBay.targets : [{ kind: 'paper', yards: 25, lateralYd: 0, widthIn: 12, heightIn: 18 }]).map((t) => placeInBay(id, bay, t, h).leastFt.toFixed(1));
      console.log(`  offset ${String(off).padStart(4)} yd: ground over the first 55 yd from ${(lo / FT).toFixed(1)} to ${(hi / FT).toFixed(1)} ft; least clearance per target ${clears.join(', ')} ft`);
    }
  }
  const B = c.pistolBay;
  if (!B) continue;
  const bay = { offsetYd: B.offsetYd, forwardYd: 0 }; // the bay stands along the shelter's roof line, level with the rifle line
  const bc = bayCourse(id, bay.offsetYd, bay.forwardYd);
  const g0 = h.heightAt(bc.firing.easting, bc.firing.northing);
  const ll = utmToLatLon(bc.firing.easting, bc.firing.northing);
  console.log(`  bay at ${B.offsetYd} yd sideways: E ${bc.firing.easting.toFixed(1)} N ${bc.firing.northing.toFixed(1)}, lat ${ll.lat.toFixed(7)} lon ${ll.lon.toFixed(7)}, ground ${g0.toFixed(2)} m (${((g0 - h.heightAt(c.firing.easting, c.firing.northing)) / FT).toFixed(1)} ft above the rifle line's)`);
  for (const t of B.targets) {
    const r = placeInBay(id, bay, t, h);
    console.log(`  ${t.kind || 'steel'} ${t.yards} yd at ${t.lateralYd} yd sideways: riseFt ${r.rise.toFixed(1)} (data ${t.riseFt}), E ${r.e.toFixed(1)} N ${r.n.toFixed(1)}, least clearance ${r.leastFt.toFixed(1)} ft at ${r.whereYd} yd`);
  }
}
