// range-day-thirty-five: a rifle drawn from its own record (data/rifles.json, drawing), as docs/GUNS-LOOK.md describes it from
// reference photographs. A drawing is a list of parts in the rifle's own frame, in inches: along runs from the butt's end forward to
// the muzzle, up from the bore line, across to the rifle's left (its right side, x negative, is the one a right-hander sets uppermost
// on a bench and the one the bench view shows).
//   slab  a side profile (pts: [along, up] corners, a third figure rounding that corner by so many inches) given thickness w across
//         (centred at x), its edges eased by bevel, with holes cut through it (each a list of corners as pts); the shape of every
//         stock, body, grip, magazine, rail and sight blade, and (thin, a little proud of a surface) seams, slots, ribs and panels
//   tube  a round part along the bore line (from a to b, radius r, r1 at its front end where it tapers, centred up y and across x;
//         hollow when bore is given: its inside radius); barrels, muzzle devices, gas tubes, handguards that are round
//   pin   a round part across the rifle at [along, up] (radius r, w long across, centred at x): pins, screws, buttons, sling cups
// Each part has its color c (a hex string) and finish f: "polymer" (matte, finely stippled), "metal" (a dull blasted sheen) or
// "wood" (oiled walnut with its grain), and may say tex "smooth" (no stipple) or "grip" (a coarse grip texture).
// A part marked only "iron" is drawn when the rifle carries its iron sights, "optic" when it carries an optic; the optic itself
// (a scope, a red dot) is drawn over drawing.optic's place on the rail from the sight's own kind and size, the same for every rifle.
// range-day-thirty-five (Dan, on the first X95: "Blocky and cartoonish. I want much more sharp detail."): physically lit surfaces
// with a sky to reflect, fine surface texture, crisp small bevels, and the small parts a rifle shows.
import * as THREE from 'three';

const FINISH = {
  polymer: { roughness: 0.8, metalness: 0.0, tex: 'stipple', normal: 0.55, env: 0.35 },
  metal: { roughness: 0.42, metalness: 0.55, tex: 'blast', normal: 0.35, env: 0.7 },
  wood: { roughness: 0.5, metalness: 0.0, tex: 'grain', normal: 0.4, env: 0.45 },
};

// Surface textures made in code, once: a height field turned into a normal map, tiled one inch to the tile (the outline's own units).
const TEX = {};
function noiseCanvas(n, fill) {
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'), img = g.createImageData(n, n);
  const h = new Float32Array(n * n); fill(h, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const at = (i, j) => h[((j + n) % n) * n + ((i + n) % n)];
    const dx = at(x + 1, y) - at(x - 1, y), dy = at(x, y + 1) - at(x, y - 1), k = (y * n + x) * 4;
    const l = Math.hypot(dx, dy, 1);
    img.data[k] = ((-dx / l) * 0.5 + 0.5) * 255; img.data[k + 1] = ((dy / l) * 0.5 + 0.5) * 255; img.data[k + 2] = ((1 / l) * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return cv;
}
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function texture(kind) {
  if (TEX[kind]) return TEX[kind];
  const r = rnd(kind.length * 7919);
  const make = (cv, repeat) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4; return t; };
  let normal, map = null;
  if (kind === 'stipple' || kind === 'grip' || kind === 'blast') {
    // molded stipple (fine), a grip's texture (coarse pyramids), or bead-blasted metal (very fine)
    const n = 256, dots = kind === 'grip' ? 900 : kind === 'stipple' ? 5200 : 14000, rad = kind === 'grip' ? 4.2 : kind === 'stipple' ? 2.2 : 1.1, depth = kind === 'grip' ? 2.2 : kind === 'stipple' ? 0.7 : 0.35;
    normal = make(noiseCanvas(n, (h) => { for (let i = 0; i < dots; i++) { const cx = r() * n, cy = r() * n, rr = rad * (0.6 + r() * 0.8); for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) { const d = Math.hypot(x, y) / rr; if (d < 1) { const k = (((Math.round(cy + y) % n) + n) % n) * n + (((Math.round(cx + x) % n) + n) % n); h[k] += depth * (1 - d * d); } } } }), kind === 'grip' ? 1.6 : kind === 'stipple' ? 1.2 : 2);
  } else if (kind === 'grain') {
    // walnut: long dark grain lines wandering along the wood, with a little figure
    const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
    const hf = new Float32Array(n * n);
    for (let i = 0; i < 70; i++) {
      const y0 = r() * n, amp = 4 + r() * 14, f = 1 + r() * 2.5, ph = r() * 6.28, dark = 0.25 + r() * 0.6, w = 0.6 + r() * 2.2;
      g.strokeStyle = `rgba(0,0,0,${dark * 0.55})`; g.lineWidth = w; g.beginPath();
      for (let x = 0; x <= n; x += 4) { const y = y0 + Math.sin((x / n) * 6.283 * f + ph) * amp; if (x) g.lineTo(x, y); else g.moveTo(x, y); for (let k = -1; k <= 1; k++) { const yy = Math.round(y) + k; if (yy >= 0 && yy < n) hf[yy * n + Math.min(n - 1, x)] -= dark * 0.6; } }
      g.stroke();
    }
    map = make(cv, 0.35); map.colorSpace = THREE.SRGBColorSpace;
    normal = make(noiseCanvas(n, (h) => { for (let i = 0; i < hf.length; i++) h[i] = hf[i]; }), 0.35);
  }
  if (kind === 'stipple' || kind === 'grip') {
    // molded polymer is never one flat color: a faint mottle, lighter and darker by a few percent over an inch or two
    const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const g = cv.getContext('2d'); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 380; i++) { const v = Math.round(220 + r() * 35); g.fillStyle = `rgba(${v},${v},${v},0.16)`; g.beginPath(); g.arc(r() * n, r() * n, 8 + r() * 40, 0, 7); g.fill(); }
    for (let i = 0; i < 3000; i++) { const v = Math.round(200 + r() * 55); g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.fillRect(r() * n, r() * n, 1, 1); }
    map = make(cv, 0.4); map.colorSpace = THREE.SRGBColorSpace;
  }
  TEX[kind] = { normal, map };
  return TEX[kind];
}

// A sky for the metal and polymer to reflect: bright above, the pale horizon, the dun ground below; made once per renderer.
const ENV = new WeakMap();
export function gunEnvironment(renderer) {
  if (!renderer) return null;
  if (ENV.has(renderer)) return ENV.get(renderer);
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16), col = [];
  const top = new THREE.Color('#8fb4dd'), mid = new THREE.Color('#e9eef2'), low = new THREE.Color('#8a7a62');
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const y = geo.attributes.position.getY(i) / 10, c = y > 0 ? mid.clone().lerp(top, Math.pow(y, 0.6)) : mid.clone().lerp(low, Math.min(1, -y * 3));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.5) }));
  sun.position.set(-4, 7, 3); s.add(sun);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(s, 0.02).texture; pm.dispose();
  ENV.set(renderer, env);
  return env;
}

// A closed outline from corners; a corner with a radius is rounded by a curve between the points that far along its two edges.
function outline(pts, path = new THREE.Shape()) {
  const shape = path, n = pts.length;
  const at = (i) => pts[(i + n) % n];
  const toward = (p, q, d) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, t = Math.min(d, l / 2) / l; return [p[0] + dx * t, p[1] + dy * t]; };
  for (let i = 0; i < n; i++) {
    const p = at(i), r = p[2] || 0;
    const a = r ? toward(p, at(i - 1), r) : p, b = r ? toward(p, at(i + 1), r) : p;
    if (i === 0) shape.moveTo(a[0], a[1]); else shape.lineTo(a[0], a[1]);
    if (r) shape.quadraticCurveTo(p[0], p[1], b[0], b[1]);
  }
  shape.closePath();
  return shape;
}

// The parts as meshes in a group, in inches turned to metres; the frame of the bench gun: z downrange (negative), y up, x across.
export function gunBody(drawing, { sightKind, full, envMap = null, IN = 0.0254 }) {
  const group = new THREE.Group(), mats = new Map();
  const mat = (p) => {
    const f = FINISH[p.f] || FINISH.polymer, tex = p.tex === 'smooth' ? null : p.tex || f.tex, key = `${p.c}|${p.f}|${tex}`;
    if (!mats.has(key)) {
      const t = tex ? texture(tex) : null;
      const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.c), roughness: f.roughness, metalness: f.metalness, envMap, envMapIntensity: f.env });
      if (t) { m.normalMap = t.normal; m.normalScale = new THREE.Vector2(f.normal, f.normal); if (t.map) m.map = t.map; }
      mats.set(key, m);
    }
    return mats.get(key);
  };
  const iron = sightKind === 'iron';
  for (const p of drawing.parts) {
    if ((p.only === 'iron' && !iron) || (p.only === 'optic' && iron)) continue;
    let mesh;
    if (p.k === 'slab') {
      const bevel = Math.min(p.bevel ?? 0.05, p.w * 0.45);
      const shape = outline(p.pts);
      for (const h of p.holes || []) shape.holes.push(outline(h, new THREE.Path())); // a hole through the part: a thumbhole, a sight's aperture
      const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, p.w - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelOffset: -bevel * 0.8, bevelSegments: bevel > 0.12 ? 6 : bevel > 0 ? 3 : 0, curveSegments: 10 });
      geo.translate(0, 0, -(p.w - bevel * 2) / 2);
      geo.scale(IN, IN, IN);
      // the outline's x is along the rifle, its y up; the extrusion runs across: turned so along runs downrange (negative z)
      geo.rotateY(Math.PI / 2);
      mesh = new THREE.Mesh(geo, mat(p));
      mesh.position.x = (p.x || 0) * IN;
    } else if (p.k === 'tube') {
      const len = p.b - p.a, R0 = p.r, R1 = p.r1 ?? p.r;
      let geo;
      if (p.bore) {
        // a hollow tube: its outside, its inside and its two faces, so a muzzle shows its bore
        const s = [[p.bore, 0], [R0, 0], [R1, len], [p.bore, len]].map(([x, y]) => new THREE.Vector2(x, y));
        geo = new THREE.LatheGeometry([...s, s[0]], p.seg || 32);
      } else geo = new THREE.CylinderGeometry(R1, R0, len, p.seg || 32, 1);
      if (p.bore) geo.translate(0, 0, 0); else geo.translate(0, len / 2, 0);
      geo.scale(IN, IN, IN);
      geo.rotateX(-Math.PI / 2); // the cylinder's top (r1) toward the muzzle
      mesh = new THREE.Mesh(geo, mat(p));
      mesh.position.set((p.x || 0) * IN, (p.y || 0) * IN, -p.a * IN);
    } else if (p.k === 'pin') {
      const geo = new THREE.CylinderGeometry(p.r * IN, p.r * IN, p.w * IN, 20, 1);
      geo.rotateZ(Math.PI / 2); // across the rifle
      mesh = new THREE.Mesh(geo, mat(p));
      mesh.position.set((p.x || 0) * IN, p.at[1] * IN, -p.at[0] * IN);
    } else continue;
    mesh.castShadow = full; mesh.receiveShadow = full;
    group.add(mesh);
  }
  return group;
}

// The optic over the rail, from the sight's own kind and size: a scope's tube with its bells, turrets and lenses, a small red dot's
// housing with its window, a magnifier's short tube ahead of it; each sits on its mount over drawing.optic (along: the optic's
// middle, up: the rail's top), black anodized. A drawing figure, not a measurement of the sight.
export function gunOptic(drawing, sight, { full, envMap = null, IN = 0.0254 }) {
  const group = new THREE.Group();
  if (!sight || !drawing.optic || sight.kind === 'iron') return group;
  const blast = texture('blast');
  const black = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.38, metalness: 0.6, envMap, envMapIntensity: 0.9, normalMap: blast.normal, normalScale: new THREE.Vector2(0.3, 0.3) });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 0.9, metalness: 0, envMap });
  const glass = new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.9, envMap, envMapIntensity: 1.4 });
  const o = drawing.optic, z = (a) => -a * IN;
  const add = (geo, m, x, y, a) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x * IN, y * IN, z(a)); mesh.castShadow = full; group.add(mesh); return mesh; };
  const tube = (r, r1, a, b, y, m = black) => { const g = new THREE.CylinderGeometry(r1 * IN, r * IN, (b - a) * IN, 32); g.rotateX(-Math.PI / 2); return add(g, m, 0, y, (a + b) / 2); };
  const box = (w, h, l, a, y, m = black, x = 0) => add(new THREE.BoxGeometry(w * IN, h * IN, l * IN), m, x, y, a);
  const turret = (r, h, a, y, side) => { const g = new THREE.CylinderGeometry(r * IN, r * IN, h * IN, 28); if (side) g.rotateZ(Math.PI / 2); return add(g, black, side ? -side : 0, y, a); };
  const high = sight.zoom ? sight.zoom.high || 1 : 1;
  if (sight.kind === 'scope') {
    const len = high >= 8 ? 12.5 : high >= 4 ? 10.6 : 7.5, tubeR = ((sight.tubeMm || 30) / 25.4) / 2, objR = high >= 8 ? 0.95 : high >= 4 ? 0.78 : 0.62, y = o.up + 0.5 + Math.max(objR, 0.72);
    const a0 = o.along - len / 2;
    tube(0.72, 0.72, a0, a0 + 0.35, y, rubber); tube(0.72, 0.72, a0 + 0.35, a0 + 2.0, y); tube(0.72, tubeR, a0 + 2.0, a0 + 3.0, y);
    tube(0.735, 0.735, a0 + 1.2, a0 + 1.65, y, rubber); // the power ring's grip
    tube(tubeR, tubeR, a0 + 3.0, a0 + len - 3.0, y); tube(tubeR, objR, a0 + len - 3.0, a0 + len - 1.8, y); tube(objR, objR, a0 + len - 1.8, a0 + len, y);
    tube(0.66, 0.66, a0 - 0.02, a0 + 0.01, y, glass); tube(objR - 0.08, objR - 0.08, a0 + len - 0.01, a0 + len + 0.02, y, glass);
    turret(0.48, 0.55, o.along - 0.9, y + tubeR + 0.27); turret(0.48, 0.55, o.along - 0.9, y, tubeR + 0.27); // elevation on top, windage at the side
    box(1.0, 0.25, 1.6, o.along - 0.9, y + tubeR + 0.02);
    for (const a of [a0 + 3.6, a0 + len - 3.8]) { tube(tubeR + 0.12, tubeR + 0.12, a - 0.4, a + 0.4, y); box(0.9, y - tubeR - o.up, 0.75, a, o.up + (y - tubeR - o.up) / 2); }
  } else {
    // a small red dot (or the SeeAll's low block): its housing with a round window, its mount to the rail, its turrets
    const h = sight.kind === 'seeall' ? 0.7 : 1.35;
    box(1.05, 0.42, 1.9, o.along, o.up + 0.21); box(1.1, 0.12, 1.4, o.along, o.up + 0.48);
    tube(h / 2, h / 2, o.along - 0.8, o.along + 0.8, o.up + 0.55 + h / 2);
    tube(h / 2 - 0.08, h / 2 - 0.08, o.along - 0.82, o.along + 0.82, o.up + 0.55 + h / 2, glass);
    if (sight.kind !== 'seeall') { turret(0.2, 0.25, o.along, o.up + 0.55 + h + 0.1); turret(0.2, 0.25, o.along, o.up + 0.55 + h / 2, h / 2 + 0.1); }
    if (sight.kind === 'magnifier') { tube(0.6, 0.66, o.along + 2.2, o.along + 6.2, o.up + 1.2); box(1.0, 0.7, 1.6, o.along + 4.2, o.up + 0.35); }
  }
  return group;
}

// The soft shadow a rifle lying on the bench casts under itself: its outline drawn from its parts, blurred, darkest under the
// middle, laid on the bench under it and multiplied onto the bench; a canvas the size of the rifle, so it costs one quad.
export function gunContactShadow(drawing, { IN = 0.0254 } = {}) {
  const slabs = drawing.parts.filter((p) => p.k === 'slab' && !p.only), tubes = drawing.parts.filter((p) => p.k === 'tube');
  let a0 = Infinity, a1 = -Infinity, u0 = Infinity, u1 = -Infinity;
  for (const p of slabs) for (const [a, u] of p.pts) { a0 = Math.min(a0, a); a1 = Math.max(a1, a); u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
  for (const p of tubes) { a1 = Math.max(a1, p.b); u0 = Math.min(u0, -p.r); u1 = Math.max(u1, p.r); }
  const m = 1.5; a0 -= m; a1 += m; u0 -= m; u1 += m;
  const ppi = 12, W = Math.ceil((a1 - a0) * ppi), H = Math.ceil((u1 - u0) * ppi);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.filter = `blur(${Math.round(ppi * 0.35)}px)`; g.fillStyle = 'rgba(70,66,60,0.75)';
  const X = (a) => (a - a0) * ppi, Y = (u) => (u1 - u) * ppi;
  for (const p of slabs) { g.beginPath(); p.pts.forEach(([a, u], i) => (i ? g.lineTo(X(a), Y(u)) : g.moveTo(X(a), Y(u)))); g.closePath(); g.fill(); }
  for (const p of tubes) g.fillRect(X(p.a), Y((p.y || 0) + p.r), (p.b - p.a) * ppi, p.r * 2 * ppi);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry((a1 - a0) * IN, (u1 - u0) * IN);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  // in the gun's frame: the plane spans along (downrange, -z) and up (y); it lies under the gun's side that rests on the bench (+x)
  mesh.rotation.y = Math.PI / 2; mesh.position.set(0, ((u0 + u1) / 2) * IN, -((a0 + a1) / 2) * IN);
  mesh.userData.shadow = true;
  return mesh;
}
