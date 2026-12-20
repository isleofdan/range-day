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

// One hand closed round a grip (a rounded bar along axis, width w across, depth d front to back), in the gun's frame, inches.
// side 'strong' is the right hand (the back of the hand on the grip's right, the fingers round the front strap, the trigger finger
// straight along the frame's right, the thumb along its left); 'support' the left (its palm filling the grip's left, its fingers
// over the right hand's, its thumb forward along the frame under the other).
function gripHand(H, grip, side, { thumbTo, indexTo }) {
  const geos = [];
  const A = grip.bot.clone().sub(grip.top).normalize(); // down the grip
  const X = v3(1, 0, 0);                              // across, to the gun's left
  const F = new THREE.Vector3().crossVectors(X, A).normalize(); // forward, square to the grip's line (toward the muzzle side)
  const hw = grip.width / 2, hd = grip.depth / 2, len = grip.top.distanceTo(grip.bot);
  const C = grip.top.clone().add(grip.bot).multiplyScalar(0.5);
  // a point by the grip: s inches down its line from its middle, th round it (0 its left side, 90 degrees its front strap, 180 its
  // right side, 270 its back strap), o inches out from its surface
  const at = (s, th, o) => C.clone().add(A.clone().multiplyScalar(s)).add(X.clone().multiplyScalar(Math.cos(th) * (hw + o))).add(F.clone().multiplyScalar(Math.sin(th) * (hd + o)));
  const r = H.fingerIn / 2, P2 = Math.PI / 2;
  const strong = side === 'strong';
  // the wrist: where the forearm meets the hand, behind the grip low (the right) or at its left, low and forward (the left)
  const wrist = strong ? at(len * 0.3, Math.PI + 1.2, 0.9) : at(len * 0.32, -0.2, 0.95);
  // the three lower fingers (middle, ring, little), spaced down the grip from just under the guard, each from its knuckle; the
  // left hand's lie over the right hand's, a finger's thickness out
  const s0 = -len / 2 + H.firstFingerBelowTopIn, gap = H.fingerIn * 1.0;
  const knuckles = [];
  [1, 0.96, 0.85].forEach((k, i) => {
    const rr = r * k, o = strong ? rr + 0.01 : rr + H.fingerIn * 0.95, s = s0 + i * gap + (strong ? 0 : 0.15);
    const ths = strong ? [Math.PI - 0.05, P2 + 0.6, P2 - 0.2, 0.6 + i * 0.12] : [0.15, P2 - 0.5, P2 + 0.3, Math.PI - 0.55 - i * 0.1];
    const pts = ths.map((th, j) => at(s + j * 0.05, th, o + (j === 0 ? 0.12 : 0)));
    knuckles.push(pts[0]);
    geos.push(limb(pts, rr * 1.08, rr * 0.86, { knuckle: 0.1, per: 8 }));
  });
  // the hand's body: a flat rounded slab from the wrist to the knuckles, as wide as the knuckles (its back the side seen)
  const kMid = knuckles[0].clone().lerp(knuckles[2], 0.4), along = kMid.clone().sub(wrist), L = along.length();
  const u = along.clone().normalize(), w = knuckles[2].clone().sub(knuckles[0]).normalize(), nrm = new THREE.Vector3().crossVectors(u, w).normalize();
  w.crossVectors(nrm, u).normalize();
  geos.push(pad(wrist.clone().lerp(kMid, 0.55), u, w, nrm, L * 0.6, H.fingerIn * 2.0, H.fingerIn * 0.55));
  if (strong) {
    // the thumb's root over the back strap's top, the thumb along the frame's left toward thumbTo; the trigger finger from its
    // knuckle straight along the frame's right, outside the guard
    const root = at(-len / 2 + 0.75, Math.PI + 1.45, 0.25), base = at(-len / 2 + 0.45, -1.2, 0.3);
    geos.push(pad(wrist.clone().lerp(root, 0.6), root.clone().sub(wrist).normalize(), A, X, wrist.distanceTo(root) * 0.55, 0.65, 0.55));
    geos.push(limb([root, base, base.clone().lerp(thumbTo, 0.5).add(v3(0.08, 0.05, 0)), thumbTo], H.thumbIn * 0.5, H.thumbIn * 0.4, { knuckle: 0.06, per: 8 }));
    const k0 = at(s0 - gap * 0.95, Math.PI - 0.15, r + 0.08);
    geos.push(limb([k0, k0.clone().lerp(indexTo, 0.45).add(v3(-0.05, 0.03, 0)), indexTo], r * 1.06, r * 0.86, { knuckle: 0.08, per: 8 }));
  } else {
    // the thumb from the base of the left hand forward along the frame, under the right thumb
    const root = at(s0 - 0.2, 0.35, 0.6);
    geos.push(pad(wrist.clone().lerp(root, 0.55), root.clone().sub(wrist).normalize(), A, X, wrist.distanceTo(root) * 0.55, 0.7, 0.55));
    geos.push(limb([root, root.clone().lerp(thumbTo, 0.5).add(v3(0.06, 0.04, 0)), thumbTo], H.thumbIn * 0.5, H.thumbIn * 0.4, { knuckle: 0.06, per: 8 }));
  }
  return { geos, wrist };
}

// The front hand on a rifle's handguard: the palm under it, the thumb along its left, the fingers up round its right.
function guardHand(H, hg) {
  const geos = [], r = H.fingerIn / 2, at0 = hg.a + (hg.b - hg.a) * 0.55, R = Math.max(hg.r, hg.w / 2);
  const ring = (along, th, o) => G(along, hg.up + Math.sin(th) * (hg.r + o), Math.cos(th) * (hg.w / 2 + o));
  // th: 0 is the left side, -90 degrees underneath, 180 the right
  [1, 0.97, 0.92, 0.8].forEach((k, i) => {
    const a = at0 + 0.9 - i * H.fingerIn * 1.02, rr = r * k;
    const pts = [-1.3, -1.8, -2.4, -2.9, -3.3].map((th) => ring(a, th, rr + 0.03));
    geos.push(limb(pts, rr * 1.05, rr * 0.88, { knuckle: 0.08 }));
  });
  geos.push(pad(ring(at0 - 0.4, -1.0, 0.45), v3(1, 0, 0), v3(0, 0, -1), v3(0, 1, 0), 0.9, 1.6, 0.55));
  const tb = ring(at0 - 1.6, -0.3, 0.42), tt = ring(at0 + 1.2, 0.25, 0.3);
  geos.push(limb([tb, tb.clone().lerp(tt, 0.5).add(v3(0.1, 0.05, 0)), tt], H.thumbIn * 0.5, H.thumbIn * 0.4, { knuckle: 0.06 }));
  return { geos, wrist: ring(at0 - 2.6, -0.8, 1.1), R };
}

// The carried gun: a group the scene adds, set from the gun the player carries; follow() places it in the eye's frame each frame.
export function buildCarried({ look, envMap = null }) {
  const C = look.carry;
  const fig = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v);
  const H = { fingerIn: fig(C.hand.fingerIn), thumbIn: fig(C.hand.thumbIn), firstFingerBelowTopIn: fig(C.hand.firstFingerBelowTopIn) };
  const group = new THREE.Group(); group.visible = false; group.name = 'carried';
  const held = new THREE.Group(); group.add(held); // the gun and the hands, in the gun's frame (inches turned to metres)
  const arms = new THREE.Group(); group.add(arms); // the forearms, in the eye's frame (metres)
  const gloveM = new THREE.MeshStandardMaterial({ color: new THREE.Color(fig(C.hand.gloveColor)), roughness: 0.86, metalness: 0, envMap, envMapIntensity: 0.25, normalMap: cloth(), normalScale: new THREE.Vector2(0.35, 0.35) });
  const sleeveM = new THREE.MeshStandardMaterial({ color: new THREE.Color(fig(C.hand.sleeveColor)), roughness: 0.92, metalness: 0, envMap, envMapIntensity: 0.2, normalMap: cloth(), normalScale: new THREE.Vector2(0.5, 0.5) });
  let key = '', pose = null;
  const clear = (g) => { for (const c of [...g.children]) { g.remove(c); if (c.geometry) c.geometry.dispose(); } };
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
    held.add(...parts.children);
    if (!pistol) held.add(...gunOptic(drawing, sight, { full: false, envMap }).children);
    // the hands on this gun, in its frame in inches
    const hands = [];
    const grip = gripOf(drawing);
    if (grip) {
      // the thumbs and the trigger finger lie along the gun's side ahead of the grip: on a pistol the frame's side under the slide
      // (the right thumb high, the left under it, the trigger finger along the right over the guard); on a rifle the receiver's
      const frameAt = -grip.top.z, top = grip.top.y;
      const fr = pistol && drawing.parts.find((q) => q.k === 'slab' && q.name === 'frame');
      const upHi = fr ? Math.max(...fr.pts.map((q) => q[1])) - 0.22 : top + 0.85, upLo = fr ? Math.min(...fr.pts.map((q) => q[1])) + 0.08 : top + 0.4;
      const thumbAt = frameAt + (pistol ? 2.2 : 1.7), indexAt = frameAt + (pistol ? 2.7 : 2.3);
      const strong = gripHand(H, grip, 'strong', { thumbTo: G(thumbAt, upHi, sideAt(drawing, thumbAt, upHi) + H.thumbIn * 0.42), indexTo: G(indexAt, upLo, -(sideAt(drawing, indexAt, upLo) + H.fingerIn * 0.45)) });
      hands.push({ ...strong, side: 'strong' });
      if (pistol) hands.push({ ...gripHand(H, grip, 'support', { thumbTo: G(frameAt + 3.1, upLo, sideAt(drawing, frameAt + 3.1, upLo) + H.thumbIn * 0.45) }), side: 'support' });
    }
    if (!pistol) { const hg = handguardOf(drawing); if (hg) hands.push({ ...guardHand(H, hg), side: 'support' }); }
    for (const h of hands) for (const geo of h.geos) { geo.scale(IN, IN, IN); held.add(new THREE.Mesh(geo, gloveM)); }
    place(new THREE.Quaternion(), new THREE.Vector3());
    // the forearms: from each wrist back to its elbow, below the view's lower edge (in the eye's frame, metres), the glove's cuff
    // over the sleeve's end
    held.updateMatrix();
    for (const h of hands) {
      const w = h.wrist.clone().multiplyScalar(IN).applyMatrix4(held.matrix);
      const e = h.side === 'strong' ? v3(pose.right + pose.elbows[0], pose.elbows[1], pose.elbows[2]) : v3(pose.right - pose.elbows[0], pose.elbows[1], pose.elbows[2]); // the elbows either side of the gun
      const mid = w.clone().lerp(e, 0.5).add(v3(0, -0.02, 0));
      arms.add(new THREE.Mesh(limb([w, w.clone().lerp(e, 0.18), mid, e], 0.029, 0.04, { per: 5, radial: 14 }), sleeveM));
      arms.add(new THREE.Mesh(limb([w.clone().lerp(e, -0.03), w.clone().lerp(e, 0.09)], 0.031, 0.032, { per: 3, radial: 14 }), gloveM));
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
  return { group, set, follow, get key() { return key; } };
}
