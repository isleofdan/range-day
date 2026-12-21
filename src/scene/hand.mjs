// range-day-thirty-eight, round 2: a gloved hand as one smooth surface. Round 1 built each finger, the palm and the thumb as
// separate tubes and balls, and Dan called the result "a fucking freakshow": the pieces met at seams and every finger was a sausage.
// Here the hand is a distance field (for any point, how far it is from the hand's skin, negative inside): every bone of the hand
// is a tapered capsule, and the capsules are blended into one another with a smooth minimum, so the palm swells into the fingers,
// the knuckles stand out and the thumb's ball fills the web, as a hand's flesh does. The gun is cut out of the field, so the palm and
// the fingers press flat against the grip where they touch it. The surface is drawn from the field by surface nets (a grid of
// points; where the field changes sign between neighbours the skin passes, and one vertex is placed in each cell it crosses), then
// relaxed a little and lit with the field's own slope for its normals.
import * as THREE from 'three';

// A capsule tapering from radius r1 at a to r2 at b (all in the hand's units, inches here). Inigo Quilez's round cone.
function roundCone(px, py, pz, c) {
  const { ax, ay, az, bax, bay, baz, l2, rr, a2, il2, r1, r2 } = c;
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const qx = pax * l2 - bax * y, qy = pay * l2 - bay * y, qz = paz * l2 - baz * y;
  const x2 = qx * qx + qy * qy + qz * qz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// A bone: a round cone from a to b, radii r1 and r2, squashed across by flat (1 round; under 1, flatter toward the normal n).
export function bone(a, b, r1, r2, { flat = 1, n = null, group = null } = {}) {
  const ba = b.clone().sub(a), l2 = Math.max(1e-6, ba.lengthSq()), rr = r1 - r2;
  const c = { ax: a.x, ay: a.y, az: a.z, bax: ba.x, bay: ba.y, baz: ba.z, l2, rr, a2: l2 - rr * rr, il2: 1 / l2, r1, r2 };
  // flattened: the point is stretched along n before measuring, so the bone is thinner that way
  const nn = flat < 1 && n ? n.clone().normalize() : null, s = nn ? 1 / flat - 1 : 0;
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const R = Math.sqrt(l2) / 2 + Math.max(r1, r2);
  const f = nn
    ? (px, py, pz) => {
      // stretch the offset from the bone's middle along n
      const dx = px - mid.x, dy = py - mid.y, dz = pz - mid.z, t = (dx * nn.x + dy * nn.y + dz * nn.z) * s;
      return roundCone(px + nn.x * t, py + nn.y * t, pz + nn.z * t, c) * flat;
    }
    : (px, py, pz) => roundCone(px, py, pz, c);
  return { f, cx: mid.x, cy: mid.y, cz: mid.z, R, group };
}

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

// The hand's field: the bones blended with blend k, the cut (a field of what the hand presses against) taken out with a tighter
// blend. Each bone is skipped where its bounding ball is farther than the nearest so far (its distance cannot be smaller).
export function handField(bones, { k = 0.32, cut = null, kCut = 0.05 } = {}) {
  // the palm's bones (no group) blend with one another at k; each finger's bones (a group) blend with one another at k/2 and with
  // the palm at k*0.8, but two fingers only touch (a plain minimum), so a crease stays between them as on a real hand
  const palm = bones.filter((b) => !b.group), groups = [...new Set(bones.filter((b) => b.group).map((b) => b.group))].map((g) => bones.filter((b) => b.group === g));
  const blend = (list, x, y, z, kk, start = 1e9) => {
    let d = start;
    for (const b of list) {
      const dx = x - b.cx, dy = y - b.cy, dz = z - b.cz, far = Math.sqrt(dx * dx + dy * dy + dz * dz) - b.R;
      if (far > d + kk) continue;
      d = d === 1e9 ? b.f(x, y, z) : smin(d, b.f(x, y, z), kk);
    }
    return d;
  };
  return (x, y, z) => {
    const dp = blend(palm, x, y, z, k);
    let d = dp;
    for (const g of groups) {
      const df = blend(g, x, y, z, k * 0.5);
      if (df > d + k) continue;
      d = Math.min(d, dp === 1e9 ? df : smin(dp, df, k * 0.8));
    }
    if (cut) d = smax(d, -cut(x, y, z), kCut);
    return d;
  };
}

// The surface of a field, by surface nets over the box lo..hi with cells of size h; relaxed `relax` times; normals from the field.
export function fieldMesh(field, lo, hi, h, { relax = 2 } = {}) {
  const nx = Math.ceil((hi.x - lo.x) / h) + 1, ny = Math.ceil((hi.y - lo.y) / h) + 1, nz = Math.ceil((hi.z - lo.z) / h) + 1;
  const F = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = field(lo.x + i * h, lo.y + j * h, lo.z + k * h);
  const cell = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const cid = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k);
  const pos = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0;
    for (let c = 0; c < 8; c++) { v[c] = F[id(i + co[c][0], j + co[c][1], k + co[c][2])]; if (v[c] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += co[a][0] + (co[b][0] - co[a][0]) * t; sy += co[a][1] + (co[b][1] - co[a][1]) * t; sz += co[a][2] + (co[b][2] - co[a][2]) * t; n++;
    }
    cell[cid(i, j, k)] = pos.length / 3;
    pos.push(lo.x + (i + sx / n) * h, lo.y + (j + sy / n) * h, lo.z + (k + sz / n) * h);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const p = F[id(i, j, k)] < 0;
    if (i < nx - 1 && p !== (F[id(i + 1, j, k)] < 0)) quad(cell[cid(i, j - 1, k - 1)], cell[cid(i, j, k - 1)], cell[cid(i, j, k)], cell[cid(i, j - 1, k)], p);
    if (j < ny - 1 && p !== (F[id(i, j + 1, k)] < 0)) quad(cell[cid(i - 1, j, k - 1)], cell[cid(i - 1, j, k)], cell[cid(i, j, k)], cell[cid(i, j, k - 1)], p);
    if (k < nz - 1 && p !== (F[id(i, j, k + 1)] < 0)) quad(cell[cid(i - 1, j - 1, k)], cell[cid(i, j - 1, k)], cell[cid(i, j, k)], cell[cid(i - 1, j, k)], p);
  }
  // relax: each vertex moved halfway to the middle of its neighbours, then pulled back onto the field's zero along its slope
  const nV = pos.length / 3, nb = Array.from({ length: nV }, () => new Set());
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + ((e + 1) % 3)]; nb[a].add(b); nb[b].add(a); }
  const grad = (x, y, z) => { const e = h * 0.5; return [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)]; };
  for (let r = 0; r < relax; r++) {
    const nxt = pos.slice();
    for (let a = 0; a < nV; a++) {
      if (!nb[a].size) continue;
      let mx = 0, my = 0, mz = 0; for (const b of nb[a]) { mx += pos[b * 3]; my += pos[b * 3 + 1]; mz += pos[b * 3 + 2]; }
      const s = nb[a].size; let x = (pos[a * 3] + mx / s) / 2, y = (pos[a * 3 + 1] + my / s) / 2, z = (pos[a * 3 + 2] + mz / s) / 2;
      const d = field(x, y, z), g = grad(x, y, z), gl = Math.hypot(g[0], g[1], g[2]) / h || 1;
      x -= (d * g[0]) / (h * gl * gl); y -= (d * g[1]) / (h * gl * gl); z -= (d * g[2]) / (h * gl * gl);
      nxt[a * 3] = x; nxt[a * 3 + 1] = y; nxt[a * 3 + 2] = z;
    }
    for (let q = 0; q < pos.length; q++) pos[q] = nxt[q];
  }
  const nrm = new Float32Array(pos.length), uv = new Float32Array((pos.length / 3) * 2);
  for (let a = 0; a < nV; a++) {
    const g = grad(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]), l = Math.hypot(g[0], g[1], g[2]) || 1;
    nrm[a * 3] = g[0] / l; nrm[a * 3 + 1] = g[1] / l; nrm[a * 3 + 2] = g[2] / l;
    // the cloth's coordinates: projected on the plane the normal faces most
    const ax = Math.abs(g[0]), ay = Math.abs(g[1]), az = Math.abs(g[2]), x = pos[a * 3], y = pos[a * 3 + 1], z = pos[a * 3 + 2];
    const [u, w] = ax >= ay && ax >= az ? [z, y] : ay >= az ? [x, z] : [x, y];
    uv[a * 2] = u * 1.6; uv[a * 2 + 1] = w * 1.6;
  }
  // shade the creases: a vertex whose outward neighbourhood is crowded by the hand itself (between fingers, under the thumb, where a
  // finger meets the palm) is darker, as ambient light reaches it less; sampled at three distances out along the normal
  const col = new Float32Array(pos.length);
  for (let a = 0; a < nV; a++) {
    let occ = 0;
    for (const [dist, w] of [[0.12, 0.45], [0.25, 0.35], [0.45, 0.2]]) {
      const d = field(pos[a * 3] + nrm[a * 3] * dist, pos[a * 3 + 1] + nrm[a * 3 + 1] * dist, pos[a * 3 + 2] + nrm[a * 3 + 2] * dist);
      occ += w * Math.max(0, Math.min(1, (dist - d) / dist));
    }
    const c = 1 - Math.min(0.75, occ * 1.6);
    col[a * 3] = col[a * 3 + 1] = col[a * 3 + 2] = c;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

// The box that holds the bones, widened by pad.
export function bonesBox(bones, pad) {
  const lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9);
  for (const b of bones) { lo.min(new THREE.Vector3(b.cx - b.R, b.cy - b.R, b.cz - b.R)); hi.max(new THREE.Vector3(b.cx + b.R, b.cy + b.R, b.cz + b.R)); }
  return { lo: lo.subScalar(pad), hi: hi.addScalar(pad) };
}
