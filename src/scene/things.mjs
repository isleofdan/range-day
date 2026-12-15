// The things on the range: the red steel plates on their posts, each in
// front of a heaped dirt mound; the white numbered boards in their rows on
// their frames; the shelter's roof over the bench; the chaparral standing
// where the photograph is dark with scrub (low sage, taller chamise-like
// shrubs, dry grass clumps), lit by the sun with a lit side and a shaded
// side, each with its soft shadow on the ground, swaying with the wind;
// grass tufts and stones on the floor. Sizes come from data/look.json and
// data/physics.json; the plates' places from data/courses.json.
import * as THREE from 'three';
import { YD, FT } from './terrain.mjs';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gunBody, gunOptic, gunContactShadow } from './gun.mjs';

const IN = 0.0254;
const hex = (h) => new THREE.Color(h);
const seeded = (seed) => { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// Smooth lattice noise in three dimensions, from -1 to 1 (for the mound's and the bushes' irregular shapes).
function noise3(seed) {
  const h = (x, y, z) => { let n = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144665) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 * 2 - 1; };
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = s(x - xi), v = s(y - yi), w = s(z - zi);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
      l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
  };
}

// range-day-twenty-three: the turned dirt of a plate's mound as docs/LOOK.md describes it through glass ("the dirt shows
// as clods and crumbs with hard small shadows"): a tileable height field of clods heaped on crumbs, from which come a colour
// picture (each clod a little lighter or darker, the gaps between them dark) and a picture of the surface's slope (a normal
// map), so the sun lights each clod's sunward face and leaves a hard dark edge on the other. The colour's average is the
// data's fresh brown (data/look.json, palette cta-piru moundDirt); only the variation around it is made here.
function clodTextures(colorHex, size, seed) {
  const rnd = seeded(seed);
  const H = new Float32Array(size * size), id = new Float32Array(size * size);
  const at = (x, y) => (((y % size) + size) % size) * size + (((x % size) + size) % size);
  // crumbs: fine grains at two sizes, the larger in patches
  const cn = noise3(seed + 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = rnd() * 0.1 + Math.max(0, cn(x / 3, y / 3, 0)) * 0.25 * (0.5 + 0.5 * cn(x / 40, y / 40, 5));
  const clods = Math.round(size * size / 380);
  for (let c = 0; c < clods; c++) {
    const cx = rnd() * size, cy = rnd() * size, r = 1.5 + rnd() * rnd() * rnd() * size * 0.11, top = r * (0.45 + rnd() * 0.3), shade = (rnd() - 0.5) * 0.28, ax = 0.7 + rnd() * 0.6, ang = rnd() * 3.14;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      const dx = x - cx, dy = y - cy, u = (dx * ca + dy * sa) / ax, v = (-dx * sa + dy * ca) * ax, d = Math.hypot(u, v) / r;
      if (d >= 1) continue;
      const hgt = top * Math.sqrt(1 - d * d) * (0.85 + rnd() * 0.15) / (size * 0.05) + 0.1;
      const k = at(x, y);
      if (hgt > H[k]) { H[k] = hgt; id[k] = shade; }
    }
  }
  // the gaps: how far each texel sits below the mean of its neighbourhood (5 texels each way)
  const mean = new Float32Array(size * size), R = 5;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let s = 0; for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) s += H[at(x + i, y + j)]; mean[y * size + x] = s / 36; }
  const base = hex(colorHex);
  const col = new Float32Array(size * size);
  let sum = 0;
  for (let i = 0; i < size * size; i++) { const gap = Math.max(0, mean[i] - H[i]); col[i] = (1 + id[i]) * Math.max(0.35, 1 - gap * 2.4); sum += col[i]; }
  const norm = (size * size) / sum; // so the picture's average is the data's colour
  const cc = document.createElement('canvas'); cc.width = cc.height = size; const cg = cc.getContext('2d'); const ci = cg.createImageData(size, size);
  const nc = document.createElement('canvas'); nc.width = nc.height = size; const ng = nc.getContext('2d'); const ni = ng.createImageData(size, size);
  // three.js keeps a Color in linear light; the picture is written in sRGB
  const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
  const bl = [base.r, base.g, base.b];
  const steep = 3.2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, k = col[i] * norm;
    ci.data[i * 4] = Math.round(255 * srgb(Math.min(1, bl[0] * k))); ci.data[i * 4 + 1] = Math.round(255 * srgb(Math.min(1, bl[1] * k))); ci.data[i * 4 + 2] = Math.round(255 * srgb(Math.min(1, bl[2] * k))); ci.data[i * 4 + 3] = 255;
    const dx = (H[at(x + 1, y)] - H[at(x - 1, y)]) * steep, dy = (H[at(x, y + 1)] - H[at(x, y - 1)]) * steep, l = Math.hypot(dx, dy, 1);
    ni.data[i * 4] = Math.round(127.5 + 127.5 * (-dx / l)); ni.data[i * 4 + 1] = Math.round(127.5 + 127.5 * (dy / l)); ni.data[i * 4 + 2] = Math.round(127.5 + 127.5 * (1 / l)); ni.data[i * 4 + 3] = 255;
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(nc); normalMap.colorSpace = THREE.NoColorSpace;
  for (const t of [map, normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return { map, normalMap };
}

// range-day-twenty-three: a mound of turned dirt, built in metres (width w across, height ht, depth dp toward the shooter),
// its foot at y = 0: a heap whose outline is broken by lumps at two scales, with clods (faceted lumps of 3 to 15 cm) lying
// on its surface and spilled at its foot, so its silhouette and its sunlit face read as dirt, not a smooth lump. One
// geometry, so the stand-off below reads every clod from the mound's own vertices.
function moundGeometry(w, ht, dp, rnd, full, seed) {
  const n1 = noise3(seed), n2 = noise3(seed + 7);
  const g = new THREE.SphereGeometry(1, full ? 44 : 26, full ? 18 : 11, 0, Math.PI * 2, 0, Math.PI / 2);
  const pa = g.attributes.position;
  // a heap's profile: sides sloping out to the foot (dumped dirt at its angle of rest), not a hemisphere's upright walls
  const shape = (x, y, z) => { const k = 1 + 0.17 * n1(x * 1.8 + 3, y * 1.8, z * 1.8) + 0.07 * n2(x * 5.5, y * 5.5 + 9, z * 5.5); const rho = Math.min(1, Math.hypot(x, z)); const up = (1 - rho ** 1.7) ** 1.1 * (1 + 0.12 * n2(x * 3 + 5, 0, z * 3)); return [x * k * w / 2, up * k * ht, z * k * dp / 2]; };
  for (let i = 0; i < pa.count; i++) { const [x, y, z] = shape(pa.getX(i), pa.getY(i), pa.getZ(i)); pa.setXYZ(i, x, y, z); }
  g.computeVertexNormals();
  const parts = [g.toNonIndexed()];
  const clods = full ? 70 : 22;
  for (let c = 0; c < clods; c++) {
    // a point on the heap (more on the face toward the shooter and the top), or at its foot
    const spill = rnd() < 0.3, az = rnd() * Math.PI * 2, el = spill ? 0.02 : Math.asin(rnd() ** 0.8) ;
    const ux = Math.cos(el) * Math.cos(az), uy = Math.sin(el), uz = Math.cos(el) * Math.sin(az);
    let [x, y, z] = shape(ux, uy, uz);
    if (spill) { const out = 1.05 + rnd() * 0.25; x *= out; z *= out; y = 0; }
    const r = (0.015 + rnd() * rnd() * 0.06) * (full ? 1 : 1.4);
    const cg = new THREE.IcosahedronGeometry(1, 0);
    const cp = cg.attributes.position;
    const sx = r * (0.8 + rnd() * 0.5), sy = r * (0.55 + rnd() * 0.35), sz = r * (0.8 + rnd() * 0.5), rot = rnd() * 6.3;
    for (let i = 0; i < cp.count; i++) { const vx = cp.getX(i) * sx, vy = cp.getY(i) * sy, vz = cp.getZ(i) * sz; cp.setXYZ(i, x + vx * Math.cos(rot) - vz * Math.sin(rot), y + vy - r * 0.25, z + vx * Math.sin(rot) + vz * Math.cos(rot)); }
    cg.computeVertexNormals();
    parts.push(cg);
  }
  return mergeGeometries(parts);
}

// --- the plates ----------------------------------------------------------------------------------
// Each plate's centre is exactly where the course data puts it: lateralYd
// right of the line, riseFt above the eye, yards downrange; the same figures
// the engine and the plain picture use. Half-inch steel with its edges and
// back showing bare metal, the red paint worn pale at the edges and around
// old strikes; the post runs to the ground's mesh; a heaped dirt mound behind.
// The largest angle a struck plate swings through (the swing in step() below, radians); the mound behind stands clear of it.
export const PLATE_SWING_MAX_RAD = 0.35;
// One step of the depth buffer at a distance of z metres (data/look.json, depth: z² × (1/near − 1/far) / (2^bits − 1)).
const depthStepM = (z, D) => (z * z * (1 / D.cameraNearM - 1 / D.cameraFarM)) / (2 ** D.bits - 1);

export function buildPlates({ plates, eyeM, look, physics, groundAt, full }) {
  const P = look.palette['cta-piru'], T = look.things;
  const group = new THREE.Group();
  const out = [];
  const steel = new THREE.MeshLambertMaterial({ color: 0x4a4440 });
  const moundTex = clodTextures(P.moundDirt, full ? 256 : 128, 5);
  plates.forEach((p, i) => {
    const w = p.widthIn * IN, h = p.heightIn * IN;
    const x = p.lateralYd * YD, y = eyeM + p.riseFt * FT, z = -p.yards * YD;
    const rnd = seeded(100 + i);
    // the painted face: a canvas painted red, worn pale at the edges and chipped where bullets struck
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = Math.round((128 * h) / w);
    const g = cv.getContext('2d');
    const wear = [];
    for (let k = 0; k < 40; k++) { const side = Math.floor(rnd() * 4); const t = rnd(); wear.push({ x: side === 0 ? 0 : side === 1 ? cv.width : t * cv.width, y: side === 2 ? 0 : side === 3 ? cv.height : t * cv.height, r: 1.5 + rnd() * 5, rust: rnd() < 0.35 }); }
    const old = []; for (let k = 0; k < 7; k++) old.push({ x: rnd() * cv.width, y: rnd() * cv.height, r: 2 + rnd() * 2.5 });
    const paint = () => {
      g.fillStyle = P.paintRed; g.fillRect(0, 0, cv.width, cv.height);
      const e = g.createLinearGradient(0, 0, 0, cv.height); e.addColorStop(0, 'rgba(255,255,255,0.08)'); e.addColorStop(1, 'rgba(0,0,0,0.10)'); g.fillStyle = e; g.fillRect(0, 0, cv.width, cv.height);
      for (const m of wear) { g.fillStyle = m.rust ? 'rgba(120,70,40,0.7)' : P.strikeMark; g.beginPath(); g.arc(m.x, m.y, m.r, 0, 7); g.fill(); }
      for (const m of old) { g.fillStyle = 'rgba(217,213,204,0.55)'; g.beginPath(); g.arc(m.x, m.y, m.r, 0, 7); g.fill(); g.fillStyle = 'rgba(90,60,45,0.45)'; g.beginPath(); g.arc(m.x + m.r * 0.3, m.y + m.r * 0.3, m.r * 0.5, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(60,40,35,0.35)'; g.lineWidth = 2; g.strokeRect(1, 1, cv.width - 2, cv.height - 2);
    };
    paint();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.MeshLambertMaterial({ map: tex });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, T.plateThicknessIn * IN), [steel, steel, steel, steel, face, steel]);
    plate.castShadow = full; plate.receiveShadow = false;
    // the plate hangs from its top edge, so a hit swings it
    const pivot = new THREE.Group();
    pivot.position.set(x, y + h / 2, z);
    plate.position.set(0, -h / 2, 0);
    pivot.add(plate);
    group.add(pivot);
    if (p.mover) {
      // range-day-thirty-one: a mover hangs from a trolley on its track, a dark rail its length along the course's slope above the
      // plate's top, carried on two posts at its ends; no post or mound of its own. moveTo sets its place along the track.
      const half = (p.trackFt * FT) / 2, slope = p.mover.slope / 3; // the track's rise in feet per yard, as metres per metre
      const railY = y + h / 2 + 0.12, railW = 0.05, len = Math.hypot(2 * half, 2 * half * slope);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, railW, railW), steel);
      rail.position.set(x, railY, z); rail.rotation.z = Math.atan(slope); rail.name = `mover-rail-${i}`;
      group.add(rail);
      for (const e of [-half, half]) {
        const ex = x + e, ey = railY + e * slope, eg = groundAt(ex, z);
        const post = new THREE.Mesh(new THREE.BoxGeometry(railW * 1.6, Math.max(0.05, ey - eg), railW * 1.6), steel);
        post.position.set(ex, (ey + eg) / 2, z - 0.1); post.castShadow = full; group.add(post);
      }
      const hang = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), steel); hang.position.set(0, 0.06, 0); pivot.add(hang);
      plate.name = `plate-${i}`; plate.castShadow = full;
      out.push({ pivot, plate, canvas: cv, g, tex, w, h, swing: 0, paint, strikes: [], mover: true });
      return;
    }
    const ground = groundAt(x, z);
    const postTop = y - h / 2;
    // the post stands behind the plate by the data's stand-off (data/look.json, depth: so the picture tells the two apart at the farthest plate), its nearest face that far behind the plate's back
    const postW = T.postWidthIn * IN;
    const post = new THREE.Mesh(new THREE.BoxGeometry(postW, Math.max(0.05, postTop - ground), postW), steel);
    post.position.set(x, (postTop + ground) / 2, z - (T.plateThicknessIn * IN) / 2 - look.depth.platePostStandOffM - postW / 2);
    post.name = `plate-post-${i}`; plate.name = `plate-${i}`;
    post.castShadow = full;
    group.add(post);
    // the mound of heaped dirt behind the plate: turned dirt in clods, its outline broken (range-day-twenty-three)
    const sx = (T.moundWidthFt * FT) / 2, sz = (T.moundWidthFt * FT) / 2.6;
    const mg = moundGeometry(sx * 2, T.moundHeightFt * FT, sz * 2, rnd, full, 300 + i);
    const pa = mg.attributes.position;
    const mmat = new THREE.MeshLambertMaterial({ map: moundTex.map.clone(), normalMap: moundTex.normalMap.clone(), normalScale: new THREE.Vector2(1.6, 1.6) });
    // the colour picture spans about 0.6 m of dirt (clods 1.5 to 8 cm across), wrapped round the heap
    for (const t of [mmat.map, mmat.normalMap]) { t.repeat.set(12, 3); t.needsUpdate = true; }
    const mound = new THREE.Mesh(mg, mmat);
    mound.rotation.y = rnd() * 3;
    // range-day-twenty-one: the mound stands clear of the plate by the depth rule (data/look.json, depth: stepsApart steps,
    // worked out at this plate's own distance) plus the reach of the plate's swing (its bottom edge swings back by up to
    // h × sin(PLATE_SWING_MAX_RAD)), and never less than the 0.2 m it stood back before. Its nearest point toward the shooter,
    // bumps, clods and turn included, is found from its own vertices (built in metres since range-day-twenty-three); the
    // mound keeps its shape and size and is set back that far.
    // (Before: placed as if unturned and unbumped, its nearest point stood 6 to 18 cm in front of the plate's back to 12 cm
    // behind it, under the 4 steps from 500 yards out.)
    const cy = Math.cos(mound.rotation.y), sy = Math.sin(mound.rotation.y);
    let reach = -Infinity;
    for (let k = 0; k < pa.count; k++) reach = Math.max(reach, -pa.getX(k) * sy + pa.getZ(k) * cy);
    const back = z - (T.plateThicknessIn * IN) / 2;
    const standOff = Math.max(0.2, look.depth.stepsApart * depthStepM(Math.hypot(x, z), look.depth) + h * Math.sin(PLATE_SWING_MAX_RAD));
    const mz = back - standOff - reach;
    mound.position.set(x, groundAt(x, mz) - 0.05, mz);
    mound.name = `plate-mound-${i}`;
    mound.castShadow = full; mound.receiveShadow = full;
    group.add(mound);
    out.push({ pivot, plate, canvas: cv, g, tex, w, h, swing: 0, paint, strikes: [] });
  });
  // a strike mark: a pale chip at the hit's place on the plate (inches up and right of the centre); `quiet` paints it without the
  // swing (the day's earlier hits, put back when the picture is built)
  const strike = (ix, upIn, rightIn, quiet) => {
    const s = out[ix]; if (!s) return;
    s.strikes.push({ upIn, rightIn });
    s.paint();
    s.g.fillStyle = P.strikeMark;
    for (const m of s.strikes) {
      const px = (0.5 + (m.rightIn * IN) / s.w) * s.canvas.width, py = (0.5 - (m.upIn * IN) / s.h) * s.canvas.height;
      const r = (0.45 * IN / s.w) * s.canvas.width; // a chip about 0.9 in across
      s.g.beginPath(); s.g.arc(px, py, Math.max(1.5, r), 0, 7); s.g.fill();
      s.g.fillStyle = 'rgba(80,70,65,0.5)'; s.g.beginPath(); s.g.arc(px + r * 0.3, py + r * 0.3, Math.max(0.8, r * 0.45), 0, 7); s.g.fill(); s.g.fillStyle = P.strikeMark;
    }
    s.tex.needsUpdate = true;
    if (!quiet) s.swing = 1;
  };
  // range-day-fourteen, for playing a day back: the plate's marks set to exactly these (a step back takes later ones off), the
  // plate swinging when `swing` (the hit just landing), else still. The same chip drawing as strike's.
  const setStrikes = (ix, marks, swing) => {
    const s = out[ix]; if (!s) return;
    s.strikes = [];
    if (!marks.length) { s.paint(); s.tex.needsUpdate = true; if (!swing) s.swing = 0; return; }
    marks.forEach((m, i) => { if (i < marks.length - 1) s.strikes.push({ upIn: m.upIn, rightIn: m.rightIn }); });
    const last = marks[marks.length - 1];
    strike(ix, last.upIn, last.rightIn, !swing);
  };
  // range-day-twenty-seven: a falling steel (the match's) goes over backward from its hinge at the foot when hit and lies there until
  // stood up again; the fall takes FALL_S, speeding up as a toppling plate does.
  const FALL_S = 0.35;
  const fall = (ix, down) => {
    const s = out[ix]; if (!s) return;
    if (!s.hinge) { // hang the plate from its foot instead of its top edge: the pivot moves to the foot, the plate above it
      s.hinge = true; s.pivot.position.y -= s.h; s.plate.position.y = s.h / 2;
    }
    s.swing = 0; s.down = Boolean(down); s.fallT = down ? 0 : null;
    if (!down) s.pivot.rotation.x = 0;
  };
  const step = (dt) => { for (const s of out) {
    if (s.down) { if (s.fallT != null) { s.fallT = Math.min(FALL_S, s.fallT + dt); const k = s.fallT / FALL_S; s.pivot.rotation.x = -(Math.PI / 2) * k * k; if (k >= 1) s.fallT = null; } continue; }
    if (s.swing > 0) { s.swing = Math.max(0, s.swing - dt / 1.4); s.pivot.rotation.x = -PLATE_SWING_MAX_RAD * s.swing * Math.sin((1 - s.swing) * 14) * Math.exp(-(1 - s.swing) * 2); }
  } };
  // range-day-thirty-one: a mover's place: its centre xYd yards right of downrange and riseFt feet above the eye
  const moveTo = (ix, xYd, riseFt) => { const s = out[ix]; if (!s || !s.mover) return; s.pivot.position.x = xYd * YD; s.pivot.position.y = eyeM + riseFt * FT + s.h / 2; };
  return { group, strike, setStrikes, step, fall, moveTo, plates: out };
}

// --- the boards ----------------------------------------------------------------------------------
// Weathered white boards side by side in their rows, each on a frame of
// two dark posts, with its blue stencilled number at its foot and a paper
// target stapled on, peppered with holes, as scenery: one geometry, one
// atlas; the frames one instanced mesh.
export function buildBoards({ look, groundAt, full, skip = [] }) {
  const T = look.things, P = look.palette['cta-piru'];
  const rows = T.boardRowsYards;
  const per = T.boardsPerRow;
  const labels = [];
  for (const yd of rows) for (let i = 1; i <= per; i++) labels.push(yd === 100 ? String(i).padStart(2, '0') : yd === 200 ? `2·${String(i).padStart(2, '0')}` : `${yd}${i}`.slice(0, 3));
  for (let i = 1; i <= T.nearGroupBoards * 2; i++) labels.push(String(i).padStart(2, '0'));
  const cellW = 96, cellH = 144, cols = 16, rowsA = Math.ceil(labels.length / cols);
  const atlas = document.createElement('canvas'); atlas.width = cellW * cols; atlas.height = cellH * rowsA;
  const g = atlas.getContext('2d');
  g.fillStyle = P.boardWhite; g.fillRect(0, 0, atlas.width, atlas.height);
  labels.forEach((t, k) => {
    const cx = (k % cols) * cellW, cy = Math.floor(k / cols) * cellH;
    const rnd = seeded(k * 31 + 7);
    // weathering: grey streaks down the board, a darker foot, nail heads
    for (let i = 0; i < 9; i++) { const x = cx + rnd() * cellW, w = 1 + rnd() * 4; const gr = g.createLinearGradient(0, cy, 0, cy + cellH); gr.addColorStop(0, 'rgba(120,118,110,0)'); gr.addColorStop(1, `rgba(120,118,110,${0.1 + rnd() * 0.25})`); g.fillStyle = gr; g.fillRect(x, cy, w, cellH); }
    g.fillStyle = 'rgba(100,95,85,0.25)'; g.fillRect(cx, cy + cellH - 10, cellW, 10);
    g.fillStyle = '#5a5650'; for (const [nx, ny] of [[6, 6], [cellW - 6, 6], [6, cellH - 6], [cellW - 6, cellH - 6]]) { g.beginPath(); g.arc(cx + nx, cy + ny, 1.5, 0, 7); g.fill(); }
    // the paper target, curling at one corner, with its rings and bullet holes
    const px = cx + 14 + rnd() * 6, py = cy + 10 + rnd() * 6, pw = 64, ph = 76;
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(px + 2, py + 3, pw, ph);
    g.fillStyle = '#f7f5ee'; g.fillRect(px, py, pw, ph);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1.2; for (const r of [26, 18, 10, 4]) { g.beginPath(); g.arc(px + pw / 2, py + ph / 2 - 4, r, 0, 7); g.stroke(); }
    g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(px + pw / 2, py + ph / 2 - 4, 4, 0, 7); g.fill();
    for (let i = 0; i < 5 + Math.floor(rnd() * 8); i++) { const hx = px + 4 + rnd() * (pw - 8), hy = py + 4 + rnd() * (ph - 8); g.fillStyle = '#1e1c1a'; g.beginPath(); g.arc(hx, hy, 1.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(hx - 0.8, hy - 0.8, 0.8, 0, 7); g.fill(); }
    g.fillStyle = '#c9c4b8'; g.beginPath(); g.moveTo(px + pw, py + ph); g.lineTo(px + pw - 10, py + ph); g.lineTo(px + pw, py + ph - 10); g.closePath(); g.fill();
    g.fillStyle = P.boardNumberBlue; g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, cx + cellW / 2, cy + cellH - 24);
  });
  const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = full ? 8 : 2;
  const bw = T.boardWidthIn * IN, bh = T.boardHeightIn * IN, gap = T.boardGapIn * IN;
  const pos = [], uv = [], nrm = [], idx = [];
  const frames = [];
  const POST_W = 0.05; // a board's frame post, 5 cm square
  let k = 0, label = 0;
  // `skip` (range-day-ten): the boards that carry a shootable paper are drawn by buildPapers instead, at the paper's own place
  const addBoard = (x, z, dropM, name) => {
    if (skip.includes(name)) { label++; return; }
    const ground = groundAt(x, z) - dropM;
    const y0 = ground + 0.15, y1 = y0 + bh;
    const u0 = ((label % cols) * cellW) / atlas.width, u1 = u0 + cellW / atlas.width;
    const v1 = 1 - (Math.floor(label / cols) * cellH) / atlas.height, v0 = v1 - cellH / atlas.height;
    label++;
    const quad = [[x - bw / 2, y0, z], [x + bw / 2, y0, z], [x + bw / 2, y1, z], [x - bw / 2, y1, z]];
    for (const q of quad) { pos.push(...q); nrm.push(0, 0, 1); }
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
    // the two posts stand behind the sheet by the data's stand-off (data/look.json, depth), their nearest face that far behind it, so the picture tells post from sheet at the farthest row (half a centimetre behind, they showed through the white in flickering dots)
    const pz = z - look.depth.boardPostStandOffM - POST_W / 2;
    frames.push([x - bw * 0.35, ground, pz, y1 - 0.1 - ground], [x + bw * 0.35, ground, pz, y1 - 0.1 - ground]);
  };
  for (const yd of rows) {
    const z = -yd * YD, drop = 0; // the first line sits in its notch (the terrace is in the ground); the others stand on the ground
    const total = per * bw + (per - 1) * gap;
    for (let i = 0; i < per; i++) addBoard(-total / 2 + bw / 2 + i * (bw + gap), z, drop, `row-${yd}-${i + 1}`);
  }
  // the two nearer groups of four, on low mounds, left and right
  for (const side of [-1, 1]) for (let i = 0; i < T.nearGroupBoards; i++) addBoard(side * 9 * YD + (i - 1.5) * (bw + gap), -T.nearGroupYards * YD, -0.4, `near-${side < 0 ? 'left' : 'right'}-${i + 1}`);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
  mesh.castShadow = full;
  mesh.frustumCulled = false; mesh.name = 'boards';
  const group = new THREE.Group();
  group.add(mesh);
  // the frames: two dark posts under each board
  const postGeo = new THREE.BoxGeometry(POST_W, 1, POST_W); postGeo.translate(0, 0.5, 0);
  const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshLambertMaterial({ color: 0x4a3f36 }), frames.length);
  const m = new THREE.Matrix4();
  frames.forEach(([x, y, z, hgt], i) => { m.makeScale(1, hgt, 1); m.setPosition(x, y, z); posts.setMatrixAt(i, m); });
  posts.castShadow = full; posts.frustumCulled = false; posts.name = 'board-posts';
  group.add(posts);
  return group;
}

// --- the near paper (range-day-ten) ---------------------------------------------------------------
// Each shootable sheet at exactly the place the course data gives it (lateralYd, riseFt above the eye, yards downrange; the same
// figures the engine and the plain picture use), on its own weathered white board (data/look.json things and paper: the board's
// size, the sheet's centre above the board's foot), the board on two dark posts down to the ground's mesh. The sheet is painted by
// the page's one paper drawing (`paint`, game.js drawPaper) on its own canvas, repainted when its holes change. The sheet stands in
// front of the board, and the posts behind it, by the data's stand-off (data/look.json, depth), as the other boards do.
// --- the match stage's walls (range-day-twenty-seven) ------------------------------------------------------
// Plywood panels on 2x4 frames, each a box from the ground to heightM, thickM through, along its segment in the stage's frame
// (x yards right, y yards downrange; the scene's x right and z uprange). The plywood's grain and its sheet seams are painted.
export function buildWalls({ walls, heightM, thickM, groundAt, full }) {
  const group = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d'); const rnd = seeded(41);
  g.fillStyle = '#b89a6e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${110 + rnd() * 40},${80 + rnd() * 30},${50 + rnd() * 20},${0.15 + rnd() * 0.2})`; g.lineWidth = 0.5 + rnd() * 2; const y = rnd() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + (rnd() - 0.5) * 12, 170, y + (rnd() - 0.5) * 12, 256, y + (rnd() - 0.5) * 8); g.stroke(); }
  g.fillStyle = 'rgba(60,45,30,0.55)'; g.fillRect(0, 0, 3, 256); // the seam between two sheets
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const frame = new THREE.MeshLambertMaterial({ color: 0x8a6d48 });
  walls.forEach((w) => {
    const x1 = w.x1 * YD, z1 = -w.y1 * YD, x2 = w.x2 * YD, z2 = -w.y2 * YD;
    const len = Math.hypot(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const ground = Math.min(groundAt(x1, z1), groundAt(x2, z2), groundAt(mx, mz)) - 0.1; // down into the ground where it dips
    const h = heightM + (0 - ground);
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(len / 1.22, h / 2.44); // a sheet of plywood is 4 by 8 feet
    const face = new THREE.MeshLambertMaterial({ map: t });
    const box = new THREE.Mesh(new THREE.BoxGeometry(len, h, thickM), [frame, frame, frame, frame, face, face]);
    box.position.set(mx, ground + h / 2, mz);
    box.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    box.castShadow = full; box.receiveShadow = full; box.name = `wall-${w.id}`;
    group.add(box);
  });
  return group;
}

export function buildPapers({ papers, eyeM, look, groundAt, full, paint }) {
  const T = look.things, P = look.paper, D = look.depth;
  const group = new THREE.Group();
  const out = [];
  const boardTex = (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 144; const g = c.getContext('2d'); const rnd = seeded(77); g.fillStyle = look.palette['cta-piru'].boardWhite; g.fillRect(0, 0, 96, 144); for (let i = 0; i < 9; i++) { const x = rnd() * 96, w = 1 + rnd() * 4; const gr = g.createLinearGradient(0, 0, 0, 144); gr.addColorStop(0, 'rgba(120,118,110,0)'); gr.addColorStop(1, `rgba(120,118,110,${0.1 + rnd() * 0.25})`); g.fillStyle = gr; g.fillRect(x, 0, w, 144); } g.fillStyle = 'rgba(100,95,85,0.25)'; g.fillRect(0, 134, 96, 10); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const postMat = new THREE.MeshLambertMaterial({ color: 0x4a3f36 });
  papers.forEach((p, j) => {
    const x = p.lateralYd * YD, y = eyeM + p.riseFt * FT, z = -p.yards * YD;
    const bw = T.boardWidthIn * IN, bh = T.boardHeightIn * IN;
    const foot = y - P.sheetCentreAboveBoardFootIn * IN;
    // the board's own number at its foot, as the row's boards carry theirs (the board it stands in for: "row-100-15" is 15, "near-left-3" is 03)
    const num = /^row-100-(\d+)$/.exec(p.board || '') ? String(Number(p.board.split('-')[2])).padStart(2, '0') : /^near-\w+-(\d)$/.exec(p.board || '') ? String(Number(p.board.split('-')[2])).padStart(2, '0') : '';
    const bt = boardTex.clone(); bt.image = (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 144; const g2 = c.getContext('2d'); g2.drawImage(boardTex.image, 0, 0); if (num) { g2.fillStyle = look.palette['cta-piru'].boardNumberBlue; g2.font = 'bold 30px system-ui, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(num, 48, 120); } return c; })(); bt.needsUpdate = true;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshLambertMaterial({ map: bt, side: THREE.DoubleSide }));
    board.position.set(x, foot + bh / 2, z - D.boardPostStandOffM);
    board.castShadow = full; board.receiveShadow = full; board.name = `paper-board-${j}`;
    group.add(board);
    const ground = groundAt(x, z);
    for (const sx of [-0.35, 0.35]) {
      const hgt = Math.max(0.05, foot + bh - 0.1 - ground);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, hgt, 0.05), postMat);
      post.position.set(x + sx * bw, ground + hgt / 2, z - 2 * D.boardPostStandOffM - 0.025);
      post.castShadow = full; group.add(post);
    }
    const cv = document.createElement('canvas'); const ppi = 24; cv.width = Math.round(p.widthIn * ppi); cv.height = Math.round(p.heightIn * ppi);
    const g = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = full ? 8 : 2;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(p.widthIn * IN, p.heightIn * IN), new THREE.MeshLambertMaterial({ map: tex }));
    sheet.position.set(x, y, z); sheet.name = `paper-${j}`;
    sheet.receiveShadow = full;
    group.add(sheet);
    const set = (holes) => { g.clearRect(0, 0, cv.width, cv.height); paint(g, cv.width, cv.height, p, holes || []); tex.needsUpdate = true; };
    set([]);
    out.push({ sheet, set, world: { x, y, z } });
  });
  return { group, setPaper: (j, holes) => { if (out[j]) out[j].set(holes); }, world: (j) => out[j].world, papers: out };
}

// --- the shelter --------------------------------------------------------------------------------
// The roof over the bench and the bench top ahead of the eye: what the view
// sees at the top and bottom at 1x, and the roof's shadow on the first yards.
// A corrugated roof on steel posts, a concrete slab, a green steel bench.
export function buildShelter({ look, full }) {
  const T = look.things, P = look.palette['cta-piru'];
  const group = new THREE.Group();
  const w = T.shelterWidthFt * FT, d = T.shelterDepthFt * FT, hgt = T.shelterRoofFt * FT;
  // corrugations: light and dark stripes running front to back on the roof's underside
  const rc = document.createElement('canvas'); rc.width = 256; rc.height = 16;
  const rg = rc.getContext('2d');
  for (let x = 0; x < 256; x++) { const v = Math.round(118 + 28 * Math.sin((x / 256) * Math.PI * 2 * 16)); rg.fillStyle = `rgb(${v},${v + 2},${v + 5})`; rg.fillRect(x, 0, 1, 16); }
  const roofTex = new THREE.CanvasTexture(rc); roofTex.colorSpace = THREE.SRGBColorSpace; roofTex.wrapS = roofTex.wrapT = THREE.RepeatWrapping; roofTex.repeat.set(w / 2.4, 1); roofTex.anisotropy = 4;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), new THREE.MeshLambertMaterial({ map: roofTex, side: THREE.DoubleSide }));
  roof.position.set(0, hgt, -d / 2 + 1.2);
  roof.castShadow = full; roof.receiveShadow = full;
  group.add(roof);
  // a purlin under the roof's front edge
  const purlin = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.08), new THREE.MeshLambertMaterial({ color: 0x55585c }));
  purlin.position.set(0, hgt - 0.09, -d + 1.3); purlin.castShadow = full; group.add(purlin);
  for (const x of [-w / 2 + 0.3, -w / 6, w / 6, w / 2 - 0.3]) for (const z of [1.0, -d + 1.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, hgt, 0.1), new THREE.MeshLambertMaterial({ color: 0x5a5c5e }));
    post.position.set(x, hgt / 2, z); post.castShadow = full; group.add(post);
  }
  const benchMat = new THREE.MeshLambertMaterial({ color: hex(P.benchGreen) });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.9), benchMat);
  bench.position.set(0, T.benchHeightFt * FT, -T.benchAheadFt * FT - 0.45);
  bench.castShadow = full; bench.receiveShadow = full;
  group.add(bench);
  for (const x of [-0.5, 0.5]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, T.benchHeightFt * FT, 0.8), benchMat); leg.position.set(x, (T.benchHeightFt * FT) / 2, -T.benchAheadFt * FT - 0.45); group.add(leg); }
  // the concrete slab, speckled
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d'); sg.fillStyle = '#a9a49c'; sg.fillRect(0, 0, 128, 128);
  const rnd = seeded(3); for (let i = 0; i < 1500; i++) { const v = Math.round(140 + rnd() * 60); sg.fillStyle = `rgba(${v},${v - 3},${v - 8},0.5)`; sg.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 2, 1 + rnd() * 2); }
  const slabTex = new THREE.CanvasTexture(sc); slabTex.colorSpace = THREE.SRGBColorSpace; slabTex.wrapS = slabTex.wrapT = THREE.RepeatWrapping; slabTex.repeat.set(w / 1.5, d / 1.5);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), new THREE.MeshLambertMaterial({ map: slabTex }));
  slab.position.set(0, 0.02, -d / 2 + 1.2); slab.receiveShadow = full;
  group.add(slab);
  return group;
}

// --- the gun on the bench (range-day-thirty-one) -----------------------------------------------------
// Dan, 12 Dec 2026: "In the head up over rifle view, I want the rifle to be visible on the table in front of me." The gun lies
// on the bench top, muzzle downrange, under the eyes, drawn only while the head is up (the firing line's wide view): behind the
// sight the eye is at the sight and the gun is not drawn. Made in code from plain shapes in dark finishes: a rifle (stock, grip,
// receiver, magazine, handguard, barrel, and a scope on top when the sight is one) its overall length from the gun's own barrel;
// a pistol (slide, frame, grip) for a pistol. set({ kind, barrelIn, scope, visible }) rebuilds it for the gun in hand.
export function buildBenchGun({ look, full, envMap = null }) {
  const T = look.things, IN = 0.0254;
  const group = new THREE.Group(); group.visible = false;
  const gun = new THREE.Group(); group.add(gun); // the gun in its own frame (inches turned to metres); group places it
  const topY = T.benchHeightFt * FT + 0.025, z0 = -T.benchAheadFt * FT;
  const black = new THREE.MeshLambertMaterial({ color: 0x34383b }), dark = new THREE.MeshLambertMaterial({ color: 0x464a4c }), steel = new THREE.MeshLambertMaterial({ color: 0x5a5d60 });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * IN, h * IN, d * IN), m); b.position.set(x * IN, y * IN, z * IN); b.castShadow = full; b.receiveShadow = full; return b; };
  const tube = (r, len, m, x, y, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * IN, r * IN, len * IN, 16), m); c.rotation.x = Math.PI / 2; c.position.set(x * IN, y * IN, z * IN); c.castShadow = full; return c; };
  let key = '', pose = 'bench', lineUpIn = 5.6, drawn = null, drawnSeq = 0; // lineUpIn: the sight line over the gun's frame (range-day-thirty-five: a drawn rifle's frame is its bore)
  const benchAt = { position: new THREE.Vector3(), rotation: new THREE.Euler() };
  // range-day-thirty-one (Dan, 12 Dec: "one with the rifle vertical as though I'm leaning in to shoulder it but not yet cheek
  // welding"): leaning in, the gun is upright in the shoulder under the eye, its butt a little behind and below the eye, its
  // sight line SHOULDER_DROP_M under the eye, pointing where the eye looks; the head is not yet down on the stock.
  // range-day-thirty-five: a drawn rifle lies a little farther along the bench than the plain one did, so its whole length is in the
  // head-up view (the plain gun's butt sat under the picture's lower edge, and a short bullpup showed only its front half),
  // and it lies at an angle across the bench, muzzle downrange and to the left, butt toward the right hand, as one is set down, so
  // from the low eye its side shows and not only its butt
  const DRAWN_FORWARD_M = 0.22, DRAWN_RIGHT_M = 0.1, DRAWN_YAW = (38 * Math.PI) / 180;
  const SHOULDER_DROP_M = 0.11, SHOULDER_BACK_M = 0.06, SHOULDER_RIGHT_M = 0.0;
  const offset = new THREE.Vector3(), q = new THREE.Quaternion();
  function follow(camera) {
    if (pose !== 'shoulder') return;
    offset.set(SHOULDER_RIGHT_M, -SHOULDER_DROP_M - lineUpIn * IN, SHOULDER_BACK_M).applyQuaternion(camera.quaternion);
    group.position.copy(camera.position).add(offset); group.quaternion.copy(camera.quaternion);
  }
  function set({ kind, barrelIn, scope, visible, shoulder, drawing, sight, sightUpIn }) {
    group.visible = Boolean(visible);
    pose = shoulder ? 'shoulder' : 'bench';
    if (pose === 'bench') { group.position.copy(benchAt.position); group.quaternion.setFromEuler(benchAt.rotation); }
    for (const c of gun.children) if (c.userData.shadow) c.visible = pose === 'bench';
    if (drawing !== drawn) { drawn = drawing; drawnSeq++; }
    const k = `${kind}|${barrelIn}|${scope}|${drawing ? drawnSeq : ''}|${drawing && sight ? sight.kind + (sight.zoom ? sight.zoom.high : '') + (sight.tubeMm || '') : ''}`;
    if (k === key) return;
    key = k;
    for (const c of [...gun.children]) { gun.remove(c); c.geometry.dispose(); }
    const g = new THREE.Group();
    // range-day-thirty-five: a rifle whose record carries a drawing is drawn from it (src/scene/gun.mjs): its own outline, color and
    // furniture, the optic from the sight it carries; its frame is the bore line, so the sight line is the sight's own height over it
    if (kind !== 'pistol' && drawing) {
      g.add(...gunBody(drawing, { sightKind: sight ? sight.kind : 'iron', full, envMap }).children, ...gunOptic(drawing, sight, { full, envMap }).children);
      lineUpIn = sightUpIn || 2.5;
      const shadow = gunContactShadow(drawing); g.add(shadow);
      const half = Math.max(...drawing.parts.filter((p) => p.k !== 'pin').map((p) => (p.k === 'slab' ? Math.abs(p.x || 0) + p.w / 2 : Math.abs(p.x || 0) + p.r)));
      benchAt.rotation.set(0, DRAWN_YAW, -Math.PI / 2, 'YXZ'); benchAt.position.set(DRAWN_RIGHT_M, topY + half * IN, z0 - DRAWN_FORWARD_M);
      shadow.position.x = (half + 0.02) * IN; // on the bench under the gun's lower side
      gun.add(...g.children);
      if (pose === 'bench') { group.position.copy(benchAt.position); group.quaternion.setFromEuler(benchAt.rotation); }
      for (const c of gun.children) if (c.userData.shadow) c.visible = pose === 'bench';
      return;
    }
    lineUpIn = 5.6;
    // the gun's own frame: z runs downrange (negative), y up through its sights, inches; laid on its side on the bench top (its
    // left side up for a rifle, as a right-hander sets one down), so from the eyes above it shows its outline: stock, grip, magazine
    if (kind === 'pistol') {
      const bl = barrelIn || 4, len = bl + 3.2;
      g.add(box(1.0, 1.1, len, black, 0, 2.6, -len / 2));            // slide
      g.add(box(0.95, 0.7, len - 1.2, dark, 0, 1.75, -len / 2 - 0.4)); // frame and dust cover
      const grip = box(1.15, 3.6, 1.9, dark, 0, 0.3, -1.2); grip.rotation.x = -0.3; g.add(grip);
      g.add(box(0.15, 0.2, 0.15, steel, 0, 3.25, -len + 0.3));        // front sight
      g.add(box(0.8, 0.25, 0.3, steel, 0, 3.25, -0.4));               // rear sight
      benchAt.rotation.set(0, 0, Math.PI / 2); benchAt.position.set(0, topY + 0.5 * IN, z0 - 0.15); // a pistol lies on its side on the bench
    } else {
      const bl = barrelIn || 16, rec = 7.5, stock = 11, hg = Math.min(bl - 1, 13);
      // stock, butt at the near end
      g.add(box(1.6, 3.2, stock, dark, 0, 3.4, -stock / 2));
      g.add(box(1.7, 4.4, 0.6, black, 0, 3.0, -0.3));               // butt pad
      const grip = box(1.2, 3.4, 1.5, dark, 0, 0.9, -stock - 1.6); grip.rotation.x = 0.35; g.add(grip);
      g.add(box(1.25, 2.0, rec, black, 0, 3.4, -stock - rec / 2));  // receiver
      const mag = box(0.95, 4.6, 2.4, dark, 0, 0.8, -stock - rec + 2.2); mag.rotation.x = -0.2; g.add(mag);
      g.add(tube(0.85, hg, dark, 0, 3.7, -stock - rec - hg / 2));    // handguard
      g.add(tube(0.33, bl - hg + 1.5, steel, 0, 3.7, -stock - rec - hg - (bl - hg + 1.5) / 2)); // barrel past the handguard
      g.add(box(0.9, 0.6, rec + hg, black, 0, 4.75, -stock - (rec + hg) / 2)); // top rail
      if (scope) { g.add(tube(0.6, 12, black, 0, 6.3, -stock - rec / 2 - 2)); g.add(tube(0.95, 3, black, 0, 6.3, -stock - rec / 2 - 9)); g.add(tube(0.8, 2.5, black, 0, 6.3, -stock - rec / 2 + 4.5)); g.add(box(0.8, 1.2, 0.8, dark, 0, 5.5, -stock - 2)); g.add(box(0.8, 1.2, 0.8, dark, 0, 5.5, -stock - rec + 0.5)); }
      else { g.add(box(0.5, 1.3, 0.8, black, 0, 5.6, -stock - 0.8)); g.add(box(0.4, 2.2, 0.6, black, 0, 5.4, -stock - rec - hg + 0.6)); } // rear and front sights
      benchAt.rotation.set(0, 0, -Math.PI / 2); benchAt.position.set(-0.02, topY + 0.85 * IN, z0 - 0.05);
    }
    gun.add(...g.children);
    if (pose === 'bench') { group.position.copy(benchAt.position); group.quaternion.setFromEuler(benchAt.rotation); }
  }
  return { group, set, follow, get pose() { return pose; } };
}

// --- the brush ----------------------------------------------------------------------------------
// Chaparral where the photograph is dark with scrub, at the heights
// data/physics.json gives: three kinds (low rounded sage, taller open
// chamise-like shrubs, dry grass clumps), each a few crossed leafy quads
// whose normals point out from the bush's middle, so the sun lights one
// side and leaves the other in shade; coloured within the season's measured
// scrub and grass colours; each with a soft shadow on the ground under it,
// stretched away from the sun; swaying with the wind of its stretch. On the
// floor inside 150 yards, grass tufts and stones. One instanced mesh per
// kind.
export function buildBrush({ look, physics, photoImage, photo, frame, groundAt, month, full, sunDir, seed = 11 }) {
  const T = look.things, S = physics.scenery, P = look.palette['cta-piru'], B = look.brush;
  const count = full ? T.brushCountFull : T.brushCountLight;
  // sample the photograph on a small canvas
  const sz = 512;
  const cv = document.createElement('canvas'); cv.width = cv.height = sz;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(photoImage, 0, 0, sz, sz);
  const px = g.getImageData(0, 0, sz, sz).data;
  const side = photo.width * photo.spacingM;
  const photoAt = (e, n) => { const ix = Math.floor(((e - photo.originE) / side) * sz), iy = Math.floor(((photo.originN - n) / side) * sz); if (ix < 0 || iy < 0 || ix >= sz || iy >= sz) return null; const k = (iy * sz + ix) * 4; const L = (0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]) / 255; const gr = (px[k + 1] - (px[k] + px[k + 2]) / 2) / 255; return { L, gr, dark: Math.max(0, 1 - L / 0.42) + Math.max(0, gr * 2) }; };
  const rnd = seeded(seed);
  const green = look.greenByMonth[String(month)];
  const scrubCol = hex(P.green.scrub).lerp(hex(P.dry.scrub), 1 - green);
  const grassCol = hex(P.green.weeds).lerp(hex(P.dry.sunlitSlope), 1 - green);
  const kinds = {
    sage: { col: scrubCol.clone().multiplyScalar(B.sageBrightness * B.leafLight), hFt: [S.brushHeightFt.low, S.brushHeightFt.low + (S.brushHeightFt.high - S.brushHeightFt.low) * 0.5], wide: 1.5, leaf: leafTexture(rnd, 'sage'), fringe: leafTexture(rnd, 'sage', true), shadow: 1 },
    chamise: { col: scrubCol.clone().multiplyScalar(B.chamiseBrightness * B.leafLight), hFt: [S.brushHeightFt.low + (S.brushHeightFt.high - S.brushHeightFt.low) * 0.4, S.brushHeightFt.high], wide: 0.9, leaf: leafTexture(rnd, 'chamise'), fringe: leafTexture(rnd, 'chamise', true), shadow: 1 },
    grass: { col: grassCol.clone(), hFt: [B.grassClumpFt.low, B.grassClumpFt.high], wide: 1.3, leaf: null, shadow: 0.75 },
  };
  const halfAngle = (look.mesh.halfAngleDeg * Math.PI) / 180;
  const farM = T.brushFarYards * YD, nearM = S.brushNearestYd * YD;
  const uniforms = { time: { value: 0 }, wind: { value: 0 } };
  const group = new THREE.Group();
  // the shadow on the ground under a bush: a soft dark disc, multiplied onto the ground, stretched away from the sun
  const shC = document.createElement('canvas'); shC.width = shC.height = 64;
  const shG = shC.getContext('2d'); const shGr = shG.createRadialGradient(32, 32, 2, 32, 32, 32); shGr.addColorStop(0, `rgb(${Math.round((1 - B.shadowDarkness) * 255)},${Math.round((1 - B.shadowDarkness) * 255)},${Math.round((1 - B.shadowDarkness) * 255)})`); shGr.addColorStop(1, 'rgb(255,255,255)');
  shG.fillStyle = 'rgb(255,255,255)'; shG.fillRect(0, 0, 64, 64); shG.fillStyle = shGr; shG.beginPath(); shG.arc(32, 32, 32, 0, 7); shG.fill();
  const shadowTex = new THREE.CanvasTexture(shC); shadowTex.colorSpace = THREE.NoColorSpace;
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const sunFlat = new THREE.Vector3(sunDir.x, 0, sunDir.z); const sunLen = sunFlat.length(); if (sunLen > 0.001) sunFlat.divideScalar(sunLen);
  const stretch = Math.min(3, Math.max(0.4, sunLen / Math.max(0.15, sunDir.y)));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tc = new THREE.Color();
  const shadows = [];
  let placedAll = 0;
  const kindCounts = { sage: Math.round(count * B.share.sage), chamise: Math.round(count * B.share.chamise), grass: Math.round(count * B.share.grass) };
  for (const [name, kind] of Object.entries(kinds)) {
    const n = kindCounts[name];
    // range-day-twenty-three: a bush is a rounded leafy mass (sage, chamise), a weed or grass clump a tuft of curved blades;
    // both carry their own shade (darker at the foot and inside) in their vertex colours, and `bend` (0 at the foot, 1 at the
    // top) for the sway
    // two shapes per kind: the full one inside B.richReachM (where a strong glass shows a bush large), a plainer one beyond
    // (fewer lobes or blades), so thousands of far bushes do not cost the frame what a hundred near ones do
    const shapeOf = (rich) => (name === 'grass' ? tuftGeometry(kind.wide, rnd, full && rich) : bushGeometry(kind.wide, name, rnd, full && rich));
    const geo = shapeOf(true), geoFar = shapeOf(false);
    const makeMat = (map) => {
      const mat = new THREE.MeshLambertMaterial(!map
        ? { color: kind.col, vertexColors: true, side: THREE.DoubleSide }
        : { map, color: kind.col, vertexColors: true, alphaTest: full ? 0.35 : 0.5, alphaToCoverage: full, side: THREE.DoubleSide });
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float time, wind; attribute float phase; attribute float bend;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sway = sin(time * (1.4 + phase * 0.3) + phase * 6.0) * wind * 0.012 * bend; transformed.x += sway; transformed.z += sway * 0.4;');
      };
      mat.customProgramCacheKey = () => 'range-day-brush-23';
      return mat;
    };
    const mat = makeMat(kind.leaf);
    // the far bushes without the leaf edges' smoothing (alpha to coverage): a few pixels across, they do not show it, and it costs
    const matFar = name === 'grass' ? mat : makeMat(kind.leaf); matFar.alphaToCoverage = false;
    const mesh = new THREE.InstancedMesh(geo, mat, n), meshFar = new THREE.InstancedMesh(geoFar, matFar, n);
    const phases = new Float32Array(n), phasesFar = new Float32Array(n);
    const richM = name === 'grass' ? B.floorReachYd * YD : B.richReachM;
    let placed = 0, nearN = 0, farN = 0, tries = 0;
    while (placed < n && tries < n * 40) {
      tries++;
      let x, z, d;
      if (name === 'grass' && rnd() < B.floorTuftShare) {
        // a tuft on the floor inside the first boards, sparse
        d = 8 + rnd() * (B.floorReachYd * YD - 8); x = (rnd() - 0.5) * 60; z = -d;
        if (Math.abs(x) < 1.5) continue;
      } else {
        d = nearM + Math.sqrt(rnd()) * ((name === 'grass' ? B.grassFarYd * YD : farM) - nearM);
        const a = (rnd() * 2 - 1) * halfAngle * 0.6;
        x = d * Math.sin(a); z = -d * Math.cos(a);
        const mp = frame.toMap(x, z);
        const ph = photoAt(mp.e, mp.n);
        if (!ph) continue;
        if (name === 'grass') { if (ph.dark > 0.5 || ph.L > 0.5 || rnd() > 0.6) continue; }
        else if (rnd() > ph.dark * 0.9 + 0.03) continue;
        // not on the range floor between the line and the first boards, which is cleared
        if (Math.abs(x) < 40 && d < 110) continue;
      }
      const hgt = (kind.hFt[0] + rnd() * (kind.hFt[1] - kind.hFt[0])) * FT;
      v.set(x, groundAt(x, z) - 0.05, z);
      q.setFromAxisAngle(up, rnd() * Math.PI);
      // the shape carries the kind's width (range-day-twenty-three); the scale sets the height and varies the width a little
      const spread = 0.85 + rnd() * 0.4, wd = hgt * kind.wide * spread;
      sc.set(hgt * spread, hgt, hgt * spread);
      m.compose(v, q, sc);
      // each plant its own tone: a little lighter or darker, a little greener or greyer (no two bushes the same colour)
      const tone = 0.82 + rnd() * 0.36, tint = (rnd() - 0.5) * 0.16; tc.setRGB(tone * (1 - tint * 0.5), tone, tone * (1 - tint));
      if (d < richM) { mesh.setMatrixAt(nearN, m); mesh.setColorAt(nearN, tc); phases[nearN++] = rnd(); } else { meshFar.setMatrixAt(farN, m); meshFar.setColorAt(farN, tc); phasesFar[farN++] = rnd(); }
      if (kind.shadow) shadows.push([x, v.y + 0.04, z, wd * kind.shadow]);
      placed++;
    }
    mesh.count = nearN; meshFar.count = farN;
    geo.setAttribute('phase', new THREE.InstancedBufferAttribute(phases, 1));
    geoFar.setAttribute('phase', new THREE.InstancedBufferAttribute(phasesFar, 1));
    // the fringe: the same bushes again, a little larger, in a picture of loose leaves only, so the outline is leaves
    if (kind.fringe && full) {
      const fgeo = geo.clone(), fp = fgeo.attributes.position, fu = fgeo.attributes.uv;
      for (let i = 0; i < fp.count; i++) { fp.setXYZ(i, fp.getX(i) * 1.13, Math.max(0, 0.45 + (fp.getY(i) - 0.45) * 1.13), fp.getZ(i) * 1.13); fu.setXY(i, fu.getX(i) * 1.3 + 0.37, fu.getY(i) * 1.3 + 0.21); }
      const fmat = makeMat(kind.fringe); fmat.alphaToCoverage = false; // a few loose leaves: the edge smoothing costs more than it shows
      const fmesh = new THREE.InstancedMesh(fgeo, fmat, n);
      fmesh.instanceMatrix = mesh.instanceMatrix; fmesh.instanceColor = mesh.instanceColor; fmesh.count = nearN;
      fmesh.castShadow = false; fmesh.receiveShadow = false; fmesh.frustumCulled = false;
      fmesh.name = `brush-${name}-fringe`;
      group.add(fmesh);
    }
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.name = `brush-${name}`;
    group.add(mesh);
    meshFar.castShadow = false; meshFar.receiveShadow = false; meshFar.frustumCulled = false;
    meshFar.name = `brush-${name}-far`;
    group.add(meshFar);
    placedAll += placed;
  }
  // the shadows, one flat disc per bush
  const discGeo = new THREE.PlaneGeometry(1, 1); discGeo.rotateX(-Math.PI / 2);
  const discs = new THREE.InstancedMesh(discGeo, shadowMat, Math.max(1, shadows.length));
  shadows.forEach(([x, y, z, wd], i) => {
    const along = new THREE.Vector3(-sunFlat.x, 0, -sunFlat.z);
    const ang = Math.atan2(along.x, along.z);
    v.set(x + along.x * wd * 0.25 * stretch, y, z + along.z * wd * 0.25 * stretch);
    q.setFromAxisAngle(up, ang);
    sc.set(wd * 1.1, 1, wd * (0.7 + 0.5 * stretch));
    m.compose(v, q, sc); discs.setMatrixAt(i, m);
  });
  discs.count = shadows.length; discs.frustumCulled = false; discs.renderOrder = 1; discs.name = 'brush-shadows';
  group.add(discs);
  // stones on the floor inside the first boards
  const stones = buildStones({ look, groundAt, rnd, full });
  group.add(stones);
  return { mesh: group, uniforms, placed: placedAll };
}

// range-day-twenty-three. A bush, 1 m tall and `wide` m across at scale 1, its foot at y = 0: a rounded mass of leafy lobes
// (docs/LOOK.md: "dense grey-green sage scrub", "scattered bushes"), sage low and round, chamise taller and more open. Each
// lobe's normals point out from the bush's middle, so the sun lights the bush's sunward side as one mass and leaves the far
// side in shade; its vertex colour darkens toward the foot and toward the middle, so the inside of the bush is dark where
// the leaves part; its leaf picture (alpha) breaks the outline into leaves.
function bushGeometry(wide, kind, rnd, full, shell = 0) {
  const lobes = kind === 'sage' ? (full ? 5 : 2) : (full ? 4 : 2);
  const centre = new THREE.Vector3(0, 0.5, 0);
  const parts = [];
  for (let l = 0; l < lobes; l++) {
    const g = new THREE.IcosahedronGeometry(1, full ? 1 : 0);
    // lobes round in themselves (the bush's width comes from where they sit, not from squashing them), sage's crowded low
    // and wide, chamise's fewer and stacked higher
    const a = (l / lobes) * Math.PI * 2 + rnd() * 0.8, out = l === 0 ? 0 : (0.5 * wide - 0.3) * (0.55 + rnd() * 0.45);
    const r = (kind === 'sage' ? 0.3 + rnd() * 0.12 : 0.2 + rnd() * 0.1) * (full ? 1 : 1);
    const cy = kind === 'sage' ? 0.42 + rnd() * 0.2 - (out / wide) * 0.3 : 0.3 + rnd() * 0.5;
    const cx = Math.cos(a) * out, cz = Math.sin(a) * out;
    const pa = g.attributes.position;
    const pos = [], nrm = [], col = [], uv = [], bend = [];
    const bump = noise3(Math.floor(rnd() * 1e6));
    for (let i = 0; i < pa.count; i++) {
      // a lumpy lobe: its outline broken into leaf clusters
      const lump = (1 + 0.28 * bump(pa.getX(i) * 2.6, pa.getY(i) * 2.6, pa.getZ(i) * 2.6)) * (1 + shell);
      const vx = cx + pa.getX(i) * r * lump, vy = Math.max(0, cy + pa.getY(i) * r * lump), vz = cz + pa.getZ(i) * r * lump;
      pos.push(vx, vy, vz);
      const n = new THREE.Vector3(vx, vy, vz).sub(centre); n.y += 0.15; n.normalize(); nrm.push(n.x, n.y, n.z);
      // the shade of the bush itself: the foot and the middle are dark (leaves shade leaves)
      const reach = Math.min(1, Math.hypot(vx / (0.5 * wide), (vy - 0.5) / 0.5, vz / (0.5 * wide)));
      const k = (0.62 + 0.38 * Math.min(1, vy / 0.45)) * (0.8 + 0.2 * reach);
      col.push(k, k, k);
      // the leaves laid by the vertex's place in the bush, seen along the axis the lobe faces there (no pinch, swirl or streak)
      const ax = Math.abs(pa.getX(i)), ay = Math.abs(pa.getY(i)), az = Math.abs(pa.getZ(i)), L = 2.6;
      if (ay >= ax && ay >= az) uv.push(vx * L, vz * L); else if (ax >= az) uv.push(vz * L, vy * L); else uv.push(vx * L, vy * L);
      bend.push(Math.min(1, vy));
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    lg.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    lg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    lg.setAttribute('bend', new THREE.Float32BufferAttribute(bend, 1));
    parts.push(lg);
  }
  return mergeGeometries(parts);
}

// range-day-twenty-three. A weed or grass clump, 1 m tall and `wide` m across at scale 1: blades that rise from one foot and
// arch outward, the outer ones lower and bending over, each a ribbon narrowing to its tip; darker at the foot, where the
// blades shade one another, lighter at the tips. No picture: the blades are the shape.
function tuftGeometry(wide, rnd, full) {
  const blades = full ? 22 : 7, segs = full ? 3 : 2;
  const pos = [], nrm = [], col = [], bend = [], idx = [];
  for (let b = 0; b < blades; b++) {
    // each blade leaves the foot at a lean and curls further over along its length (outer blades more), so the clump is a
    // fountain of arching blades, not a fan of straight strokes
    const az = rnd() * Math.PI * 2, outer = rnd();
    const lean = 0.05 + outer * 0.55, curl = 0.3 + outer * 1.3 + rnd() * 0.4, len = 0.55 + rnd() * 0.5 - outer * 0.2;
    const w0 = (0.006 + rnd() * 0.006) * (full ? 1 : 1.7), tone = 0.85 + rnd() * 0.3;
    const dx = Math.cos(az), dz = Math.sin(az), px = -dz, pz = dx;
    let hx = 0.1 * wide * Math.sqrt(rnd()) / 1.3, y = 0;
    const base = pos.length / 3, stepL = len / segs;
    for (let k = 0; k <= segs; k++) {
      const t = k / segs;
      if (k > 0) { const ang = lean + curl * (t - 0.5 / segs); hx += Math.sin(ang) * stepL * (wide / 1.3); y += Math.cos(ang) * stepL; }
      const yy = Math.max(0, y), cx = dx * hx, cz = dz * hx, w = w0 * (1 - t * 0.92);
      pos.push(cx - px * w, yy, cz - pz * w, cx + px * w, yy, cz + pz * w);
      const n = new THREE.Vector3(dx * 0.45, 1, dz * 0.45).normalize();
      nrm.push(n.x, n.y, n.z, n.x, n.y, n.z);
      const c = tone * (0.62 + 0.55 * t);
      col.push(c, c, c * 0.97, c, c, c * 0.97);
      bend.push(yy, yy);
      if (k < segs) { const i = base + k * 2; idx.push(i, i + 1, i + 3, i, i + 3, i + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('bend', new THREE.Float32BufferAttribute(bend, 1));
  g.setIndex(idx);
  return g;
}

// The leaf picture of a bush: a brightness mask (the palette gives the colour) on a transparent ground, wrapped round each
// lobe; sage as dense small rounded leaves, chamise as finer needle-like leaves in sprays, with gaps where the dark inside
// shows.
function leafTexture(rnd, kind, fringe = false) {
  const lc = document.createElement('canvas'); lc.width = lc.height = 128;
  const lg = lc.getContext('2d');
  const leaf = (x, y, r, v, ar) => { lg.fillStyle = `rgb(${v},${v},${Math.round(v * 0.92)})`; const rot = rnd() * 3; for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { lg.beginPath(); lg.ellipse(x + ox, y + oy, r, r * ar, rot, 0, 7); lg.fill(); } };
  // a first layer of leaves in shadow (the inside of the bush, seen where the outer leaves part), then the outer leaves,
  // lit; what stays clear is the ragged outline
  const n = kind === 'sage' ? 520 : 650;
  // the fringe: a few leaves only, lit, on a clear ground: the loose leaves standing out of the bush's outline
  for (const [count, lo, span] of fringe ? [[Math.round(n * 0.22), 165, 90]] : [[n, 95, 45], [n, 175, 80]]) for (let i = 0; i < count; i++) {
    const x = rnd() * 128, y = rnd() * 128;
    if (kind === 'sage') leaf(x, y, 2 + rnd() * 3.5, Math.round(lo + rnd() * span), 0.6);
    else leaf(x, y, 1.2 + rnd() * 2.6, Math.round(lo + rnd() * span), 0.35);
  }
  const t = new THREE.CanvasTexture(lc); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

// Stones on the floor: small irregular lumps, the colour of bare rock, inside the first boards.
function buildStones({ look, groundAt, rnd, full }) {
  const B = look.brush, P = look.palette['cta-piru'];
  const n = full ? B.stones : Math.round(B.stones / 3);
  const geo = new THREE.IcosahedronGeometry(0.5, 1);
  const pa = geo.attributes.position;
  for (let k = 0; k < pa.count; k++) { const f = 0.8 + rnd() * 0.4; pa.setXYZ(k, pa.getX(k) * f, pa.getY(k) * 0.6 * f, pa.getZ(k) * f); }
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: hex(P.green.rockSun).multiplyScalar(0.9) }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const d = 6 + rnd() * (B.floorReachYd * YD - 6), x = (rnd() - 0.5) * 70, z = -d;
    const s = (B.stoneSizeIn.low + rnd() * rnd() * (B.stoneSizeIn.high - B.stoneSizeIn.low)) * IN;
    v.set(x, groundAt(x, z) + s * 0.1, z); q.setFromAxisAngle(up, rnd() * 6.3); sc.set(s, s, s);
    m.compose(v, q, sc); mesh.setMatrixAt(i, m);
  }
  mesh.castShadow = false; mesh.frustumCulled = false; mesh.name = 'stones';
  return mesh;
}
