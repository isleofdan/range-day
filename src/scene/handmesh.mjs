// range-day-thirty-eight, round 4: a gloved hand built as an explicit mesh, after Dan rejected the blended-capsule hands twice
// ("Hands are still a fucking freakshow"; "better but still a freak show"). A blend of round capsules cannot make what a hand reads
// by at phone size: a flat palm, a wrist narrower than the knuckles, fingers apart from one another. So each part is a loft: a run of
// rings (a rounded-rectangle section, its width along u and its thickness along v) through the hand's joints, the palm a wide flat
// loft from the wrist to the knuckles, each finger and the thumb a round loft bent only at its joints, the cuff a ring over the
// wrist. Units are the caller's (inches in the gun's frame). Joints come from the caller; this file knows only how to skin them.
import * as THREE from 'three';

// A ring's points: a superellipse (exponent e; 2 an ellipse, higher a squarer section) of half-width w along u and half-thickness
// t along v, round centre c, in n steps.
function ringPoints(c, u, v, w, t, n, e) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const px = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / e) * w, py = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / e) * t;
    out.push(c.clone().addScaledVector(u, px).addScaledVector(v, py));
  }
  return out;
}

// A loft through rings [{c, u, v, w, t, e}], each closed end rounded off with smaller rings and a point. Returns a geometry.
export function loft(rings, { n = 12, capStart = true, capEnd = true } = {}) {
  const all = [];
  const along = (i) => rings[Math.min(rings.length - 1, i + 1)].c.clone().sub(rings[Math.max(0, i - 1)].c).normalize();
  const capRings = (r, dir, sgn) => { // two shrinking rings and a tip, out past the end ring by about its thickness
    const reach = Math.min(r.w, r.t) * 0.9;
    return [0.55, 0.85].map((k) => ({ ...r, c: r.c.clone().addScaledVector(dir, sgn * reach * k), w: r.w * Math.cos(k * 1.2), t: r.t * Math.cos(k * 1.2) }))
      .concat([{ tip: r.c.clone().addScaledVector(dir, sgn * reach) }]);
  };
  const seq = [];
  if (capStart) seq.push(...capRings(rings[0], along(0), -1).reverse());
  seq.push(...rings);
  if (capEnd) seq.push(...capRings(rings[rings.length - 1], along(rings.length - 1), 1));
  const pos = [], idx = [];
  const rowStart = [];
  for (const r of seq) {
    rowStart.push(pos.length / 3);
    if (r.tip) { pos.push(r.tip.x, r.tip.y, r.tip.z); continue; }
    for (const p of ringPoints(r.c, r.u, r.v, r.w, r.t, n, r.e || 2)) pos.push(p.x, p.y, p.z);
  }
  for (let k = 0; k + 1 < seq.length; k++) {
    const a = seq[k], b = seq[k + 1], ra = rowStart[k], rb = rowStart[k + 1];
    for (let i = 0; i < n; i++) {
      const i1 = (i + 1) % n;
      if (a.tip) idx.push(ra, rb + i1, rb + i);
      else if (b.tip) idx.push(ra + i, ra + i1, rb);
      else idx.push(ra + i, ra + i1, rb + i1, ra + i, rb + i1, rb + i);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Rings through a chain of joints (a finger or the thumb): each ring square to the chain at its joint, its thickness along the
// hand's back direction (back: one direction, or a function of a point for a chain that wraps round something), widths w[i] and thicknesses t[i] at each joint. A ring sits midway along each bone too, so the
// bones stay straight between joints.
export function chainRings(joints, w, t, back, e = 2.2) {
  const rings = [], backAt = typeof back === 'function' ? back : () => back;
  for (let i = 0; i < joints.length; i++) {
    const prev = joints[Math.max(0, i - 1)], next = joints[Math.min(joints.length - 1, i + 1)];
    const dir = next.clone().sub(prev).normalize();
    const b = backAt(joints[i]), v = b.clone().addScaledVector(dir, -b.dot(dir)).normalize(), u = new THREE.Vector3().crossVectors(dir, v).normalize();
    rings.push({ c: joints[i].clone(), u, v, w: w[i], t: t[i], e });
    if (i + 1 < joints.length) {
      const d2 = joints[i + 1].clone().sub(joints[i]).normalize();
      const mid = joints[i].clone().lerp(joints[i + 1], 0.5), b2 = backAt(mid);
      const v2 = b2.clone().addScaledVector(d2, -b2.dot(d2)).normalize(), u2 = new THREE.Vector3().crossVectors(d2, v2).normalize();
      // just past the joint, and just before the next: a joint shows as a slight swell, the bone between as straight
      rings.push({ c: mid, u: u2, v: v2, w: (w[i] + w[i + 1]) / 2 * 0.93, t: (t[i] + t[i + 1]) / 2 * 0.9, e });
    }
  }
  return rings;
}

// Joins geometries into one (positions and normals kept, indices offset).
export function merge(geos) {
  const pos = [], nor = [], idx = [];
  let base = 0;
  for (const g of geos) {
    const p = g.attributes.position.array, q = g.attributes.normal.array, ix = g.index.array;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(q[i]); }
    for (const i of ix) idx.push(i + base);
    base += p.length / 3;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

// Pushes every vertex out of a solid given as a distance function (negative inside), to gap outside its surface: the hand rests
// on the gun (and the support hand on the strong hand) instead of passing through it.
export function pushOut(geo, dist, gap = 0.02) {
  const p = geo.attributes.position, e = 0.01;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    for (let k = 0; k < 3; k++) {
      const d = dist(x, y, z);
      if (d >= gap) break;
      const gx = dist(x + e, y, z) - dist(x - e, y, z), gy = dist(x, y + e, z) - dist(x, y - e, z), gz = dist(x, y, z + e) - dist(x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1, m = gap - d;
      x += (gx / l) * m; y += (gy / l) * m; z += (gz / l) * m;
    }
    p.setXYZ(i, x, y, z);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
}
