// range-day-thirty-eight: the gun carried in the match's walking view, in both hands, as lit 3D models (Dan, 11 Dec 2026: lit 3D
// models instead of another flat drawing, the gun drawn and visible before Steady, "it just has to look good"; 18 Dec 2026: "I
// also want the rifles to be visible before steady on match"). The gun is the same drawing the bench draws (data/rifles.json,
// drawing; src/scene/gun.mjs, gunBody), held at ready: a pistol at a low ready in both hands in front of the chest, its muzzle
// down ahead; a rifle at a low ready, its butt in the shoulder, its muzzle down ahead and a little to the left. The hands are
// gloved, the forearms in dark sleeves: the same colors as the gun-up drawing (public/line.js, GLOVE and SLEEVE), lit by the
// scene's own sun and sky. Every figure of the pose and the hands is in data/look.json, carry, with its basis.
// The group follows the camera (the eye): it is placed in the eye's own frame each time the eye moves, and sways a little with
// the walking pace. Nothing here touches a shot: the gun up (Steady) is the sight picture of public/line.js, as before.
import * as THREE from 'three';
import { gunBody, gunOptic } from './gun.mjs';
import { bone, handField, fieldMesh, bonesBox } from './hand.mjs';
import { gunPrisms } from './prism.mjs';
import { loft, chainRings, merge, pushOut } from './handmesh.mjs';

const IN = 0.0254;
const D2R = Math.PI / 180;

// A fine woven texture for the gloves and the sleeves, as a normal map: made once.
let CLOTH = null;
function cloth() {
  if (CLOTH) return CLOTH;
  const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), img = g.createImageData(n, n), h = new Float32Array(n * n);
  let s = 12345; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = 0.5 * Math.sin((x / n) * Math.PI * 2 * 24) * Math.sin((y / n) * Math.PI * 2 * 24) + 0.35 * (r() - 0.5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const at = (i, j) => h[((j + n) % n) * n + ((i + n) % n)];
    const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1), l = Math.hypot(dx, dy, 1.5), k = (y * n + x) * 4;
    img.data[k] = ((-dx / l) * 0.5 + 0.5) * 255; img.data[k + 1] = ((dy / l) * 0.5 + 0.5) * 255; img.data[k + 2] = ((1.5 / l) * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  CLOTH = new THREE.CanvasTexture(cv); CLOTH.wrapS = CLOTH.wrapT = THREE.RepeatWrapping; CLOTH.repeat.set(3, 3);
  return CLOTH;
}

// A tube along a smooth curve through the points (inches), its radius from r0 at the first to r1 at the last, bulging by knuckle at
// each inner point (a finger's joints), its ends closed round. One geometry.
function limb(points, r0, r1, { knuckle = 0, radial = 12, per = 6, flat = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => p.clone()), false, 'centripetal');
  const N = Math.max(8, (points.length - 1) * per), fr = curve.computeFrenetFrames(N, false);
  const pos = [], idx = [];
  const rad = (t) => {
    let r = r0 + (r1 - r0) * t;
    if (knuckle) for (let j = 1; j < points.length - 1; j++) { const d = (t - j / (points.length - 1)) * (points.length - 1); r *= 1 + knuckle * Math.exp(-d * d * 8); }
    return r;
  };
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPointAt(t), nn = fr.normals[i], bb = fr.binormals[i], r = rad(t);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * flat;
      pos.push(p.x + nn.x * c + bb.x * s, p.y + nn.y * c + bb.y * s, p.z + nn.z * c + bb.z * s);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) {
    const a = i * radial + j, b = i * radial + ((j + 1) % radial), c = a + radial, d = b + radial;
    idx.push(a, c, b, b, c, d);
  }
  // the round ends: a cap of rings shrinking to a point beyond each end
  const cap = (end) => {
    const i0 = end ? N : 0, t = end ? 1 : 0, p = curve.getPointAt(t), tan = curve.getTangentAt(t).multiplyScalar(end ? 1 : -1), r = rad(t);
    const nn = fr.normals[i0], bb = fr.binormals[i0], base = pos.length / 3, rings = 4;
    for (let k = 1; k <= rings; k++) {
      const ang = (k / rings) * (Math.PI / 2), rr = Math.cos(ang) * r, off = Math.sin(ang) * r;
      for (let j = 0; j < radial; j++) {
        const a = (j / radial) * Math.PI * 2, c = Math.cos(a) * rr, s = Math.sin(a) * rr * flat;
        pos.push(p.x + nn.x * c + bb.x * s + tan.x * off, p.y + nn.y * c + bb.y * s + tan.y * off, p.z + nn.z * c + bb.z * s + tan.z * off);
      }
    }
    const ring = (k) => (k === 0 ? i0 * radial : base + (k - 1) * radial);
    for (let k = 0; k < rings; k++) for (let j = 0; j < radial; j++) {
      const a = ring(k) + j, b = ring(k) + ((j + 1) % radial), c = ring(k + 1) + j, d = ring(k + 1) + ((j + 1) % radial);
      if (end) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  };
  cap(false); cap(true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  // a cloth texture's coordinates: along the limb and round it
  const uv = []; for (let k = 0; k < pos.length / 3; k++) uv.push((k % radial) / radial, Math.floor(k / radial) / (per * 2));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

// A pad (a palm, the back of a hand): a sphere stretched to sx, sy, sz inches and turned to face along the given axes.
function pad(center, xAxis, yAxis, zAxis, sx, sy, sz) {
  const geo = new THREE.SphereGeometry(1, 20, 14);
  const m = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis).scale(new THREE.Vector3(sx, sy, sz)).setPosition(center);
  geo.applyMatrix4(m);
  return geo;
}

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
// a point of the gun's frame in inches (along from its back, up from its bore, x across to its left) as a vector in its group's frame
const G = (along, up, x = 0) => v3(x, up, -along);

// A gun's grip: where the hand closes. From a drawing's part named "grip" (the first one): its outline's top and bottom middles
// give the grip's line (its axis, raked back toward its foot), its width the part's thickness, its depth the outline's.
function gripOf(drawing) {
  const p = drawing.parts.find((q) => q.k === 'slab' && /^grip$/.test(q.name)) || drawing.parts.find((q) => q.k === 'slab' && /grip/.test(q.name) && !/texture|base|safety|panel|tang|badge/.test(q.name));
  if (!p) return null;
  const ups = p.pts.map((q) => q[1]), hi = Math.max(...ups), lo = Math.min(...ups), span = hi - lo;
  const band = (u0, u1) => { const pts = p.pts.filter((q) => q[1] >= u0 && q[1] <= u1); const as = pts.map((q) => q[0]); return as.length ? [Math.min(...as), Math.max(...as)] : null; };
  const topB = band(hi - span * 0.45, hi - span * 0.05) || band(lo, hi), botB = band(lo, lo + span * 0.4) || band(lo, hi);
  const top = G((topB[0] + topB[1]) / 2, hi - span * 0.15), bot = G((botB[0] + botB[1]) / 2, lo + span * 0.12);
  // the depth front to back square to the grip's line: the outline's width along the gun, shortened by the rake
  const rake = Math.atan2((topB[0] + topB[1]) / 2 - (botB[0] + botB[1]) / 2, span * 0.73);
  const depth = Math.max(1.0, Math.min(2.3, (((topB[1] - topB[0]) + (botB[1] - botB[0])) / 2) * Math.cos(rake)));
  return { top, bot, width: p.w, depth };
}
// How far a gun's side stands out from its middle at [along, up]: the widest part whose outline's box holds that point (inches).
function sideAt(drawing, along, up) {
  let half = 0.4;
  for (const p of drawing.parts) {
    if (p.k !== 'slab' || p.w < 0.2) continue;
    const as = p.pts.map((q) => q[0]), ups = p.pts.map((q) => q[1]);
    if (along >= Math.min(...as) && along <= Math.max(...as) && up >= Math.min(...ups) && up <= Math.max(...ups)) half = Math.max(half, Math.abs(p.x || 0) + p.w / 2);
  }
  return half;
}
// A rifle's handguard: where the front hand holds it, from the part named "handguard" (a tube, or a slab's outline).
function handguardOf(drawing) {
  const p = drawing.parts.find((q) => /^handguard$/.test(q.name)) || drawing.parts.find((q) => /handguard|forend|fore-end/.test(q.name) && !/hole|edge|joint|panel|window|slot|rib|cap/.test(q.name));
  if (!p) return null;
  if (p.k === 'tube') return { a: p.a, b: p.b, up: p.y || 0, r: Math.max(p.r, p.r1 ?? p.r), w: 2 * Math.max(p.r, p.r1 ?? p.r) };
  const as = p.pts.map((q) => q[0]), ups = p.pts.map((q) => q[1]);
  return { a: Math.min(...as), b: Math.max(...as), up: (Math.max(...ups) + Math.min(...ups)) / 2, r: (Math.max(...ups) - Math.min(...ups)) / 2, w: p.w };
}

// range-day-thirty-eight, round 2: the hands as bones blended into one gloved surface each (src/scene/hand.mjs), closed round the
// grip as a two-handed carry grip is held: the right hand high on the back strap, its back on the grip's right, its middle, ring
// and little fingers round the front strap to the left panel, its index finger straight along the frame's right above the guard, its
// thumb forward along the frame's left; the left hand's palm over the right hand's fingertips on the left panel, its four fingers
// over the right hand's round the front, its thumb forward along the frame under the right thumb. Bone lengths and thicknesses are a
// large adult hand's in a thin glove (data/look.json, carry.hand, with their basis); every place is measured from this gun's grip.
const FINGERS = { index: [1.65, 1.0, 0.85], middle: [1.8, 1.12, 0.9], ring: [1.7, 1.05, 0.88], little: [1.35, 0.8, 0.78] };
const RADII = { index: [0.4, 0.36, 0.32, 0.28], middle: [0.41, 0.37, 0.33, 0.29], ring: [0.39, 0.35, 0.31, 0.27], little: [0.35, 0.31, 0.28, 0.25] };

function gripFrame(grip) {
  const A = grip.bot.clone().sub(grip.top).normalize(), X = v3(1, 0, 0), F = new THREE.Vector3().crossVectors(X, A).normalize();
  const hw = grip.width / 2, hd = grip.depth / 2, len = grip.top.distanceTo(grip.bot), C = grip.top.clone().add(grip.bot).multiplyScalar(0.5);
  // a point by the grip: s inches down its line from its middle, th round it (0 its left side, 90 degrees its front strap, 180 its
  // right side, 270 its back strap), o inches out from its rounded-rectangle surface
  const sp = (c) => Math.sign(c) * Math.pow(Math.abs(c), 0.75);
  const at = (s, th, o) => C.clone().add(A.clone().multiplyScalar(s)).add(X.clone().multiplyScalar(sp(Math.cos(th)) * hw + Math.cos(th) * o)).add(F.clone().multiplyScalar(sp(Math.sin(th)) * hd + Math.sin(th) * o));
  const sAtUp = (u) => (u - C.y) / A.y;
  return { A, X, F, hw, hd, len, C, at, sAtUp };
}

// A finger's joints walked round the grip from its knuckle (s0 down the grip, th0 round it), dir +1 or -1 round, each bone the
// given length as a straight chord (a finger bends only at its joints), o0 out at the knuckle easing to o1 out along the rest.
function walkFinger(g, s0, th0, dir, o0, o1, lens, slope = 0.06) {
  const joints = [g.at(s0, th0, o0)];
  let th = th0, s = s0;
  for (let i = 0; i < lens.length; i++) {
    const last = joints[joints.length - 1];
    let p = last;
    for (let n = 0; n < 2000; n++) {
      th += dir * 0.004; s += slope * 0.004;
      p = g.at(s, th, i === 0 ? (o0 + o1) / 2 : o1);
      if (p.distanceTo(last) >= lens[i]) break;
    }
    joints.push(p);
  }
  return joints;
}
// A finger's bones from its joints: three tapered capsules, the knuckles a little proud on the back of the hand.
let FID = 0;
function fingerBones(joints, r, scale, axis = null) {
  const out = [], group = 'f' + FID++;
  for (let i = 0; i < 3; i++) out.push(bone(joints[i], joints[i + 1], r[i] * scale, r[i + 1] * scale, { group }));
  // the knuckles: at the first two joints a small rise on the back of the finger, away from what the hand holds (axis: a point and
  // a direction of the line the fingers close round)
  if (axis) for (let i = 0; i < 2; i++) {
    const j = joints[i], rel = j.clone().sub(axis.p), along = axis.d.clone().multiplyScalar(rel.dot(axis.d)), out_ = rel.sub(along).normalize();
    const c = j.clone().add(out_.multiplyScalar(r[i] * scale * 0.42));
    out.push(bone(c.clone().add(axis.d.clone().multiplyScalar(-0.08)), c.clone().add(axis.d.clone().multiplyScalar(0.08)), r[i] * scale * 0.62, r[i] * scale * 0.62, { group }));
  }
  return out;
}

// The gun as a field to press against: the grip (a rounded rectangle down its line), the frame and slide (a box on the bore line),
// and the trigger guard (a box), each approximate within a few hundredths of an inch near its surface.
function gunCut(g, drawing) {
  const ext = (name) => { const p = drawing.parts.find((q) => q.k === 'slab' && q.name === name); if (!p) return null; const as = p.pts.map((q) => q[0]), ups = p.pts.map((q) => q[1]); return { a0: Math.min(...as), a1: Math.max(...as), u0: Math.min(...ups), u1: Math.max(...ups), w: p.w }; };
  const fr = ext('frame'), sl = ext('slide'), gd = ext('trigger guard');
  const box = (b, x, y, z) => { // a box in the gun's frame: along -z, up y, across x
    const al = -z, qx = Math.abs(x) - b.w / 2, qa = Math.abs(al - (b.a0 + b.a1) / 2) - (b.a1 - b.a0) / 2, qu = Math.abs(y - (b.u0 + b.u1) / 2) - (b.u1 - b.u0) / 2;
    const ox = Math.max(qx, 0), oa = Math.max(qa, 0), ou = Math.max(qu, 0);
    return Math.hypot(ox, oa, ou) + Math.min(Math.max(qx, qa, qu), 0);
  };
  const body = fr && sl ? { a0: Math.min(fr.a0, sl.a0) + 0.3, a1: Math.max(fr.a1, sl.a1), u0: fr.a1 > 0 ? -1.0 : fr.u0, u1: sl.u1, w: Math.max(fr.w, sl.w) } : null;
  if (body && fr) body.u0 = Math.max(fr.u0, -1.15);
  const p = new THREE.Vector3();
  return (x, y, z) => {
    p.set(x, y, z).sub(g.C);
    const s = p.dot(g.A), cx = p.x, cf = p.dot(g.F);
    // the grip: distance from a rounded rectangle (half sizes hw, hd, corner radius rc) in its section, capped at its foot
    const rc = Math.min(g.hw, g.hd) * 0.85, qx = Math.abs(cx) - (g.hw - rc), qf = Math.abs(cf) - (g.hd - rc);
    const sec = Math.hypot(Math.max(qx, 0), Math.max(qf, 0)) + Math.min(Math.max(qx, qf), 0) - rc;
    const cap = s - g.len / 2 - 0.25;
    let d = Math.max(sec, cap, -s - g.len / 2 - 1.5);
    if (body) d = Math.min(d, box(body, x, y, z));
    if (gd) d = Math.min(d, box({ ...gd, w: 0.45 }, x, y, z));
    return d;
  };
}

// One hand's bones on a pistol's grip. side 'strong' is the right hand, 'support' the left (which also rests on the right: its
// field is cut by the right hand's). toElbow is the way back up the forearm (a unit vector in the gun's frame).
function pistolHandBones(H, g, side, { thumbTo, indexTo, guardBottom, toElbow }) {
  const sc = H.fingerIn / 0.8, D = Math.PI / 180, bones = [];
  const s1 = g.sAtUp(guardBottom - 0.42 * sc); // the middle finger of the right hand, just under the guard
  const sTop = -g.len / 2;
  if (side === 'strong') {
    const rows = { middle: s1, ring: s1 + 0.8 * sc, little: s1 + 1.56 * sc };
    const sW = s1 + 0.45 * sc, wrist = g.at(sW, 268 * D, 1.1 * sc);
    for (const [name, s] of Object.entries(rows)) {
      const r = RADII[name], j = walkFinger(g, s, 158 * D, -1, (r[0] + 0.16) * sc, r[1] * sc * 0.98, FINGERS[name].map((l) => l * sc));
      bones.push(...fingerBones(j, r, sc, { p: g.C, d: g.A }));
      const base = g.at(sW + (s - sW) * 0.45, 236 * D, 0.62 * sc);
      bones.push(bone(base, j[0], 0.5 * sc, r[0] * 1.05 * sc), bone(wrist, base, 0.62 * sc, 0.52 * sc));
    }
    // the index finger straight along the frame's right, its knuckle at the grip's top on the right
    const ri = RADII.index, kI = g.at(s1 - 0.85 * sc, 166 * D, (ri[0] + 0.14) * sc), dir = indexTo.clone().sub(kI).normalize();
    const L = FINGERS.index.map((l) => l * sc), j1 = kI.clone().add(dir.clone().multiplyScalar(L[0])), j2 = j1.clone().add(dir.clone().multiplyScalar(L[1])).add(v3(0, -0.04, 0)), j3 = j2.clone().add(dir.clone().multiplyScalar(L[2])).add(v3(0, -0.06, 0));
    bones.push(...fingerBones([kI, j1, j2, j3], ri, sc));
    const baseI = g.at(sW + (s1 - 0.85 * sc - sW) * 0.45, 240 * D, 0.62 * sc);
    bones.push(bone(baseI, kI, 0.5 * sc, ri[0] * 1.05 * sc), bone(wrist, baseI, 0.62 * sc, 0.52 * sc));
    // the thumb: from the wrist's inner side over the back strap's top to the frame's left, then forward to thumbTo
    const cmc = g.at(sTop + 0.35 * sc, 288 * D, 0.62 * sc), mcp = g.at(sTop - 0.3 * sc, 322 * D, 0.45 * sc);
    const ip = mcp.clone().lerp(thumbTo, 0.55).add(v3(0.05, 0.03, 0));
    bones.push(bone(wrist, cmc, 0.66 * sc, 0.6 * sc), bone(cmc, mcp, 0.56 * sc, 0.44 * sc), bone(mcp, ip, 0.42 * sc, 0.37 * sc), bone(ip, thumbTo, 0.37 * sc, 0.3 * sc));
    // the web between thumb and index, and the heel of the palm on the back strap
    bones.push(bone(mcp, kI, 0.3 * sc, 0.32 * sc), bone(wrist, g.at(s1 + 1.3 * sc, 248 * D, 0.5 * sc), 0.62 * sc, 0.55 * sc));
    // the web of the hand high under the tang, over the back strap's top
    bones.push(bone(g.at(sTop + 0.1 * sc, 262 * D, 0.45 * sc), g.at(sTop + 0.15 * sc, 212 * D, 0.5 * sc), 0.42 * sc, 0.42 * sc), bone(wrist, g.at(sTop + 0.1 * sc, 262 * D, 0.45 * sc), 0.6 * sc, 0.42 * sc));
    // the wrist and the glove's cuff, back toward the elbow
    const w2 = wrist.clone().add(toElbow.clone().multiplyScalar(2.2 * sc)), w3 = wrist.clone().add(toElbow.clone().multiplyScalar(3.0 * sc));
    bones.push(bone(wrist, w2, 0.95 * sc, 1.02 * sc), bone(w2, w3, 1.1 * sc, 1.12 * sc));
    return { bones, wrist: w3 };
  } else {
    const rows = { index: s1 - 0.12 * sc, middle: s1 + 0.72 * sc, ring: s1 + 1.48 * sc, little: s1 + 2.18 * sc };
    const over = 0.8 * sc; // round the right hand's fingers
    const sW = s1 + 1.5 * sc, wrist = g.at(sW, 318 * D, 1.45 * sc);
    for (const [name, s] of Object.entries(rows)) {
      const r = RADII[name], j = walkFinger(g, s, 18 * D, 1, over + (r[0] + 0.14) * sc, over + r[1] * sc, FINGERS[name].map((l) => l * sc), 0.03);
      bones.push(...fingerBones(j, r, sc, { p: g.C, d: g.A }));
      const base = g.at(sW + (s - sW) * 0.45, 338 * D, over + 0.35 * sc);
      bones.push(bone(base, j[0], 0.5 * sc, r[0] * 1.05 * sc), bone(wrist, base, 0.62 * sc, 0.52 * sc));
    }
    // the thumb: from the heel of the hand forward along the frame's left, under the right thumb
    const cmc = g.at(sW - 0.9 * sc, 330 * D, 0.95 * sc), mcp = g.at(s1 - 0.55 * sc, 8 * D, 0.62 * sc);
    const ip = mcp.clone().lerp(thumbTo, 0.55).add(v3(0.04, 0.02, 0));
    bones.push(bone(wrist, cmc, 0.66 * sc, 0.6 * sc), bone(cmc, mcp, 0.58 * sc, 0.45 * sc), bone(mcp, ip, 0.42 * sc, 0.37 * sc), bone(ip, thumbTo, 0.37 * sc, 0.3 * sc));
    bones.push(bone(wrist, g.at(s1 + 1.9 * sc, 345 * D, over + 0.3 * sc), 0.62 * sc, 0.5 * sc));
    const w2 = wrist.clone().add(toElbow.clone().multiplyScalar(2.2 * sc)), w3 = wrist.clone().add(toElbow.clone().multiplyScalar(3.0 * sc));
    bones.push(bone(wrist, w2, 0.95 * sc, 1.02 * sc), bone(w2, w3, 1.1 * sc, 1.12 * sc));
    return { bones, wrist: w3 };
  }
}

// range-day-thirty-eight, round 4: one hand on a pistol's grip as an explicit mesh (src/scene/handmesh.mjs), its bones of fixed
// length. side 'strong' is the right hand, 'support' the left. Returns the pieces (palm, fingers, thumb) as one geometry, the wrist
// joint, the hand's long axis (wrist to middle knuckle) and, for the other hand to rest on, its solid as a distance function.
// Sizes (inches): the palm 2.36 by 1.57 at the wrist and 3.35 by 1.1 at the knuckles (US Army ANSUR II men: hand breadth 88 mm,
// wrist circumference 176 mm; a glove adds a little); the thumb 1.3 in from its knuckle to the next joint and 1.0 in to its tip
// (about 58 mm knuckle to tip).
function pistolHand(H, g, side, { thumbTo, indexTo, guardBottom }) {
  const sc = H.fingerIn / 0.8, D = Math.PI / 180, pieces = [], solids = [];
  const s1 = g.sAtUp(guardBottom - 0.42 * sc), sTop = -g.len / 2;
  const strong = side === 'strong';
  const over = strong ? 0 : 0.8 * sc; // the support hand lies over the strong hand's fingers
  const rows = strong ? { middle: s1, ring: s1 + 0.8 * sc, little: s1 + 1.56 * sc } : { index: s1 - 0.12 * sc, middle: s1 + 0.72 * sc, ring: s1 + 1.48 * sc, little: s1 + 2.18 * sc };
  const thK = strong ? 158 * D : 18 * D, dirF = strong ? -1 : 1;
  const thW = strong ? 262 * D : 322 * D, sW = strong ? s1 + 0.55 * sc : s1 + 1.2 * sc;
  const wrist = g.at(sW, thW, (strong ? 0.85 : 1.2) * sc);
  const knuckles = {}, fingerJ = {};
  const outward = (p) => { const rel = p.clone().sub(g.C); return rel.addScaledVector(g.A, -rel.dot(g.A)).normalize(); };
  for (const [name, s] of Object.entries(rows)) {
    const r = RADII[name], j = walkFinger(g, s, thK, dirF, over + (r[0] + 0.1) * sc, over + r[1] * sc * 0.98, FINGERS[name].map((l) => l * sc), strong ? 0.06 : 0.03);
    knuckles[name] = j[0]; fingerJ[name] = j;
  }
  if (strong) { // the index finger straight along the frame's right, its knuckle at the grip's top on the right
    const ri = RADII.index, kI = g.at(s1 - 0.85 * sc, 166 * D, (ri[0] + 0.1) * sc), dir = indexTo.clone().sub(kI).normalize();
    const L = FINGERS.index.map((l) => l * sc), j1 = kI.clone().addScaledVector(dir, L[0]), j2 = j1.clone().addScaledVector(dir, L[1]).add(v3(0, -0.04, 0)), j3 = j2.clone().addScaledVector(dir, L[2]).add(v3(0, -0.06, 0));
    knuckles.index = kI; fingerJ.index = [kI, j1, j2, j3];
  }
  // the fingers: round lofts through their joints, starting a little inside the palm
  for (const name of ['index', 'middle', 'ring', 'little']) {
    const j = fingerJ[name], r = RADII[name];
    const inPalm = j[0].clone().lerp(wrist, 0.12);
    const w = [r[0] * 1.02, r[0], r[1], r[2], r[3]].map((x) => x * sc * 0.96), t = w.map((x) => x * 0.88);
    // the back of each ring faces out from the grip where that ring is, so the finger keeps its flat side to the grip as it wraps
    pieces.push(loft(chainRings([inPalm, ...j], w, t, (q) => outward(q)), { n: 12, capStart: false }));
    solids.push(...[0, 1, 2].map((i) => bone(j[i], j[i + 1], r[i] * sc, r[i + 1] * sc)));
  }
  // the palm: a flat loft from the wrist to the knuckle line, square to the hand's long axis, its width along the knuckle line
  const kIdx = knuckles.index, kLit = knuckles.little, kMid = kIdx.clone().lerp(kLit, 0.5);
  const across = kLit.clone().sub(kIdx).normalize();
  const axis = kMid.clone().sub(wrist).normalize();
  const backAt = (p) => { const o = outward(p); return o.addScaledVector(axis, -o.dot(axis)).normalize(); };
  const ringAt = (c, w, t, e = 3.2) => { const v = backAt(c), u = across.clone().addScaledVector(v, -across.dot(v)).addScaledVector(axis, -across.dot(axis)).normalize(); return { c, u, v, w, t, e }; };
  const span = kIdx.distanceTo(kLit) / 2 + 0.42 * sc;
  const palmMid = wrist.clone().lerp(kMid, 0.55).addScaledVector(backAt(wrist.clone().lerp(kMid, 0.55)), 0.12 * sc);
  pieces.push(loft([
    ringAt(wrist, 1.15 * sc, 0.78 * sc, 2.6),
    ringAt(wrist.clone().lerp(palmMid, 0.5), 1.35 * sc, 0.72 * sc, 2.8),
    ringAt(palmMid, span * 0.98, 0.6 * sc),
    ringAt(kMid.clone().addScaledVector(axis, -0.15 * sc), span, 0.52 * sc),
  ], { n: 16, capStart: false, capEnd: true }));
  solids.push(bone(wrist, palmMid, 0.75 * sc, 0.6 * sc), bone(palmMid, kMid, 0.6 * sc, 0.5 * sc));
  // the thumb: its base (the ball of the thumb) by the wrist on the palm side, its two bones forward toward thumbTo, of fixed length
  const cmc = strong ? g.at(sTop + 0.45 * sc, 292 * D, 0.55 * sc) : g.at(sW - 0.8 * sc, 340 * D, 0.95 * sc);
  const mcp = strong ? g.at(sTop - 0.25 * sc, 322 * D, 0.42 * sc) : g.at(s1 - 0.4 * sc, 8 * D, 0.62 * sc);
  const td = thumbTo.clone().sub(mcp).normalize(), ip = mcp.clone().addScaledVector(td, 1.3 * sc), tip = ip.clone().addScaledVector(td, 1.0 * sc).add(v3(0, -0.04, 0));
  const tBack = outward(mcp).add(v3(0, 1, 0)).normalize();
  pieces.push(loft(chainRings([wrist.clone().lerp(cmc, 0.35), cmc, mcp, ip, tip], [0.78, 0.62, 0.45, 0.4, 0.33].map((x) => x * sc), [0.6, 0.5, 0.4, 0.36, 0.3].map((x) => x * sc), tBack), { n: 12, capStart: false }));
  solids.push(bone(cmc, mcp, 0.55 * sc, 0.45 * sc), bone(mcp, ip, 0.42 * sc, 0.38 * sc), bone(ip, tip, 0.38 * sc, 0.3 * sc));
  const solid = (x, y, z) => { let d = Infinity; for (const b of solids) d = Math.min(d, b.f(x, y, z)); return d; };
  return { geo: merge(pieces), wrist, axis, across, knuckleSpan: kIdx.distanceTo(kLit) + 0.84 * sc, thumb: { mcp, tip, length: 2.3 * sc }, solid };
}

// The glove's cuff: a ring round the wrist and about an inch up the forearm (toward the elbow, a unit vector), its edge a slight hem.
function cuffMesh(H, wrist, toElbow, back) {
  const sc = H.fingerIn / 0.8;
  const v = back.clone().addScaledVector(toElbow, -back.dot(toElbow)).normalize(), u = new THREE.Vector3().crossVectors(toElbow, v).normalize();
  const at = (k, w, t) => ({ c: wrist.clone().addScaledVector(toElbow, k * sc), u, v, w: w * sc, t: t * sc, e: 2.3 });
  return loft([at(-0.25, 1.1, 0.76), at(0.4, 1.16, 0.84), at(1.0, 1.24, 0.95), at(1.15, 1.3, 1.0), at(1.22, 1.25, 0.96)], { n: 16, capStart: true, capEnd: false });
}

// The front hand on a rifle's handguard: the palm under it, the thumb along its left, the fingers up round its right.
function guardHandBones(H, hg, toElbow) {
  const sc = H.fingerIn / 0.8, bones = [], at0 = hg.a + (hg.b - hg.a) * 0.55;
  const ring = (along, th, o) => G(along, hg.up + Math.sin(th) * (hg.r + o), Math.cos(th) * (hg.w / 2 + o));
  // th: 0 is the left side, -90 degrees underneath, 180 the right
  const names = ['index', 'middle', 'ring', 'little'];
  const wrist = ring(at0 - 2.4 * sc, -1.0, 1.0 * sc);
  names.forEach((name, i) => {
    const a = at0 + 1.0 * sc - i * 0.8 * sc, r = RADII[name], L = FINGERS[name].map((l) => l * sc);
    const g = { at: (s, th, o) => ring(a - s * 0.15, th, o) };
    const j = walkFinger(g, 0, -1.25, -1, (r[0] + 0.15) * sc, r[1] * sc, L, 0.15);
    bones.push(...fingerBones(j, r, sc));
    const base = ring(a - 1.3 * sc, -0.85, 0.65 * sc);
    bones.push(bone(base, j[0], 0.5 * sc, r[0] * sc), bone(wrist, base, 0.62 * sc, 0.52 * sc));
  });
  const tb = ring(at0 - 1.5 * sc, -0.35, 0.5 * sc), tt = ring(at0 + 1.2 * sc, 0.2, 0.32 * sc);
  bones.push(bone(wrist, tb, 0.66 * sc, 0.5 * sc), bone(tb, tt, 0.42 * sc, 0.3 * sc));
  const w2 = wrist.clone().add(toElbow.clone().multiplyScalar(2.2 * sc)), w3 = wrist.clone().add(toElbow.clone().multiplyScalar(3.0 * sc));
  bones.push(bone(wrist, w2, 0.95 * sc, 1.02 * sc), bone(w2, w3, 1.1 * sc, 1.12 * sc));
  const R = Math.max(hg.r, hg.w / 2);
  const cut = (x, y, z) => { const al = -z, d = Math.hypot(x / (hg.w / 2 / R), y - hg.up) - R; return Math.max(d, Math.abs(al - (hg.a + hg.b) / 2) - (hg.b - hg.a) / 2); };
  return { bones, wrist: w3, cut };
}

// The carried gun: a group the scene adds, set from the gun the player carries; follow() places it in the eye's frame each frame.
// The hands' surfaces for each gun, made once (a quarter of a second or so) and kept, so changing guns back and forth is free.
const MESHES = new Map();

export function buildCarried({ look, envMap = null }) {
  const C = look.carry;
  const fig = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v);
  const H = { fingerIn: fig(C.hand.fingerIn), thumbIn: fig(C.hand.thumbIn), firstFingerBelowTopIn: fig(C.hand.firstFingerBelowTopIn) };
  const group = new THREE.Group(); group.visible = false; group.name = 'carried';
  const held = new THREE.Group(); group.add(held); // the gun and the hands, in the gun's frame (inches turned to metres)
  const arms = new THREE.Group(); group.add(arms); // the forearms, in the eye's frame (metres)
  const gloveM = new THREE.MeshStandardMaterial({ color: new THREE.Color(fig(C.hand.gloveColor)), roughness: 0.8, metalness: 0, envMap, envMapIntensity: 1.1, normalMap: cloth(), normalScale: new THREE.Vector2(0.5, 0.5), side: THREE.DoubleSide, vertexColors: true });
  const gloveFlat = gloveM.clone(); gloveFlat.vertexColors = false;
  const sleeveM = new THREE.MeshStandardMaterial({ color: new THREE.Color(fig(C.hand.sleeveColor)), roughness: 0.92, metalness: 0, envMap, envMapIntensity: 0.7, normalMap: cloth(), normalScale: new THREE.Vector2(0.5, 0.5) });
  let key = '', pose = null;
  const clear = (g) => { for (const c of [...g.children]) { g.remove(c); if (c.geometry && !c.userData.keep) c.geometry.dispose(); } };
  function set({ gunId, kind, drawing, sight, sightId, visible }) {
    group.visible = Boolean(visible && drawing);
    const k = `${gunId}|${sightId || (sight && sight.kind) || ''}|${drawing ? 'd' : ''}`;
    if (!drawing || k === key) return;
    key = k;
    clear(held); clear(arms);
    const pistol = kind === 'pistol';
    const P = pistol ? C.pistol : C.rifle;
    pose = { right: fig(P.rightM), down: fig(P.downM), ahead: fig(P.aheadM), pitch: fig(P.pitchDownDeg) * D2R, yaw: fig(P.yawLeftDeg) * D2R, cant: fig(P.cantDeg) * D2R, elbows: fig(P.elbowsM) };
    const parts = gunBody(drawing, { sightKind: sight ? sight.kind : 'iron', full: false, envMap });
    const prisms = gunPrisms(drawing, parts, { sightKind: sight ? sight.kind : 'iron' });
    held.add(...parts.children, ...prisms.children);
    if (!pistol) held.add(...gunOptic(drawing, sight, { full: false, envMap }).children);
    // the hands on this gun, in its frame in inches; the forearms run back from each wrist toward its elbow, so the gun is placed
    // in the eye's frame first and each elbow brought into the gun's frame
    place(new THREE.Quaternion(), new THREE.Vector3());
    held.updateMatrix();
    const inv = held.matrix.clone().invert();
    const elbow = (sgn) => v3(pose.right + sgn * pose.elbows[0], pose.elbows[1], pose.elbows[2]);
    const elbowIn = (sgn) => elbow(sgn).applyMatrix4(inv).multiplyScalar(1 / IN);
    // round 4: the elbow solved from the shoulder (eye frame, metres) and the wrist, upper arm and forearm of fixed length, the elbow
    // falling down and out
    const elbowFor = (sgn, w) => {
      const SH = fig(C.body.shoulderM), S = v3(sgn * SH[0], SH[1], SH[2]), a = fig(C.body.upperArmM), b = fig(C.body.forearmM);
      const to = w.clone().sub(S), d = Math.min(to.length(), a + b - 1e-4), dir = to.normalize();
      const x = (a * a - b * b + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, a * a - x * x));
      const pole = v3(sgn * 0.15, -1, 0.1); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      return S.addScaledVector(dir, x).addScaledVector(pole, hgt);
    };
    const hands = [];
    const grip = gripOf(drawing);
    const cacheKey = k;
    let built = MESHES.get(cacheKey);
    if (!built) {
      built = [];
      if (grip) {
        const g = gripFrame(grip);
        const frameAt = -grip.top.z;
        const fr = drawing.parts.find((q) => q.k === 'slab' && q.name === 'frame');
        const gd = drawing.parts.find((q) => q.k === 'slab' && q.name === 'trigger guard');
        const upHi = fr ? Math.max(...fr.pts.map((q) => q[1])) - 0.3 : grip.top.y + 0.85, upLo = fr ? Math.min(-0.45, Math.max(...fr.pts.map((q) => q[1])) - 0.75) : grip.top.y + 0.4;
        const guardBottom = gd ? Math.min(...gd.pts.map((q) => q[1])) : grip.top.y - 0.6;
        const thumbAt = frameAt + (pistol ? 3.0 : 1.7), indexAt = frameAt + (pistol ? 3.2 : 2.3);
        const cutGun = gunCut(g, drawing);
        const toE = (sgn, from) => elbowIn(sgn).sub(from).normalize();
        if (pistol) {
          // round 4: explicit hands; each forearm from a fixed shoulder to its wrist through its elbow, the bones of fixed length
          const strong = pistolHand(H, g, 'strong', { thumbTo: G(thumbAt + 0.3, upHi, sideAt(drawing, thumbAt, upHi) + 0.34), indexTo: G(indexAt + 1.6, upLo, -(sideAt(drawing, indexAt, upLo) + 0.36)), guardBottom });
          const support = pistolHand(H, g, 'support', { thumbTo: G(thumbAt + 0.6, upLo - 0.05, sideAt(drawing, thumbAt, upLo) + 0.36), guardBottom });
          pushOut(strong.geo, cutGun, 0.02);
          pushOut(support.geo, (x, y, z) => Math.min(cutGun(x, y, z), strong.solid(x, y, z)), 0.03);
          for (const [h, side] of [[strong, 'strong'], [support, 'support']]) {
            const sgn = side === 'strong' ? 1 : -1;
            const wEye = h.wrist.clone().multiplyScalar(IN).applyMatrix4(held.matrix);
            const eEye = elbowFor(sgn, wEye);
            const toElbow = eEye.clone().applyMatrix4(inv).multiplyScalar(1 / IN).sub(h.wrist).normalize();
            const cuff = cuffMesh(H, h.wrist, toElbow, g.X.clone().multiplyScalar(-sgn));
            built.push({ geo: merge([h.geo, cuff]), wrist: h.wrist.clone().addScaledVector(toElbow, 1.0 * H.fingerIn / 0.8), joint: h.wrist.clone(), elbowEye: eEye, axis: h.axis, across: h.across, side, hand: h });
          }
        } else {
          const strong = pistolHandBones(H, g, 'strong', { thumbTo: G(thumbAt, upHi, sideAt(drawing, thumbAt, upHi) + 0.34), indexTo: G(indexAt + 1.0, upLo, -(sideAt(drawing, indexAt, upLo) + 0.36)), guardBottom, toElbow: toE(1, g.at(0, 1.5 * Math.PI, 1)) });
          const sF = handField(strong.bones, { cut: cutGun });
          const { lo, hi } = bonesBox(strong.bones, 0.15);
          built.push({ geo: fieldMesh(sF, lo, hi, 0.075, { relax: 2 }), wrist: strong.wrist, side: 'strong' });
        }
      }
      if (!pistol) {
        const hg = handguardOf(drawing);
        if (hg) {
          const fh = guardHandBones(H, hg, elbowIn(-1).sub(G(hg.a + (hg.b - hg.a) * 0.3, hg.up - 1, 0)).normalize());
          const f = handField(fh.bones, { cut: fh.cut });
          const { lo, hi } = bonesBox(fh.bones, 0.15);
          built.push({ geo: fieldMesh(f, lo, hi, 0.075, { relax: 2 }), wrist: fh.wrist, side: 'support' });
        }
      }
      for (const b of built) b.geo.scale(IN, IN, IN);
      MESHES.set(cacheKey, built);
    }
    for (const b of built) { const m = new THREE.Mesh(b.geo, b.hand ? gloveFlat : gloveM); m.userData.keep = true; held.add(m); hands.push(b); }
    // the forearms: in dark sleeves from inside each glove's cuff back to its elbow, below the view's lower edge (eye frame, metres)
    for (const h of hands) {
      const w = h.wrist.clone().multiplyScalar(IN).applyMatrix4(held.matrix);
      const e = h.elbowEye || elbow(h.side === 'strong' ? 1 : -1);
      const w0 = w.clone().lerp(e, -0.04), mid = w.clone().lerp(e, 0.5).add(v3(0, -0.02, 0));
      arms.add(new THREE.Mesh(limb([w0, w.clone().lerp(e, 0.18), mid, e], h.elbowEye ? 0.025 : 0.029, 0.045, { per: 5, radial: 14 }), sleeveM));
    }
  }
  // the gun's place in the eye's frame, swayed by the walk
  const base = new THREE.Quaternion(), e = new THREE.Euler();
  function place(sway, shift) {
    if (!pose) return;
    e.set(-pose.pitch, pose.yaw, pose.cant, 'YXZ');
    base.setFromEuler(e);
    held.quaternion.copy(sway).multiply(base);
    held.position.set(pose.right, -pose.down, -pose.ahead).add(shift);
    // the drawings put the gun's left at +x (src/scene/gun.mjs), the eye's frame its right: mirrored across, so the gun's right side
    // (the decocking lever, the ejection port) is on the shooter's right and the right hand on the right (range-day-thirty-eight)
    held.scale.set(-1, 1, 1);
    arms.quaternion.copy(sway); arms.position.copy(shift);
  }
  const sway = new THREE.Quaternion(), shift = new THREE.Vector3(), se = new THREE.Euler();
  // follow the eye: the group takes the camera's place and turn; the walk sways the gun (pace: yards a second now, phase: seconds)
  function follow(camera, { pace = 0, t = 0 } = {}) {
    if (!group.visible) return;
    const W = C.sway, amp = Math.min(1, pace / fig(W.fullAtYdPerS)), f = fig(W.stepsPerYd) * Math.max(0.6, pace) * t * Math.PI;
    se.set(Math.sin(f * 2) * fig(W.pitchDeg) * D2R * amp, Math.sin(f) * fig(W.yawDeg) * D2R * amp, 0);
    sway.setFromEuler(se);
    shift.set(Math.sin(f) * fig(W.sideM) * amp, -Math.abs(Math.sin(f)) * fig(W.bobM) * amp, 0);
    place(sway, shift);
    group.position.copy(camera.position); group.quaternion.copy(camera.quaternion);
  }
  return { group, set, follow, get key() { return key; }, debug: { get hands() { return MESHES.get(key) || []; } } };
}
