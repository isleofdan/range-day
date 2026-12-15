// range-day-thirty-five: a rifle drawn from its own record (data/rifles.json, drawing), as docs/GUNS-LOOK.md describes it from
// reference photographs. A drawing is a list of parts in the rifle's own frame, in inches: along runs from the butt's end forward to
// the muzzle, up from the bore line, across to the rifle's left (its left side is the one a right-hander sets uppermost on a bench).
//   slab  a side profile (pts: [along, up] corners, a third figure rounding that corner by so many inches) given thickness w across
//         (centred at x), its edges eased by bevel, with holes cut through it (each a list of corners as pts); the shape of every
//         stock, body, grip, magazine, rail and sight blade
//   tube  a round part along the bore line (from a to b, radius r, r1 at its front end where it tapers, centred up y and across x);
//         barrels, muzzle devices, gas tubes, handguards that are round
// Each part has its color c (a hex string) and finish f: "polymer" (matte), "metal" (a little sheen) or "wood" (a soft sheen).
// A part marked only "iron" is drawn when the rifle carries its iron sights, "optic" when it carries an optic; the optic itself
// (a scope, a red dot) is drawn over drawing.optic's place on the rail from the sight's own kind and size, the same for every rifle.
import * as THREE from 'three';

const FINISH = { polymer: { shininess: 6, specular: 0x141414 }, metal: { shininess: 40, specular: 0x3a3a3a }, wood: { shininess: 18, specular: 0x2a2420 } };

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
export function gunBody(drawing, { sightKind, full, IN = 0.0254 }) {
  const group = new THREE.Group(), mats = new Map();
  const mat = (c, f) => { const k = `${c}|${f}`; if (!mats.has(k)) mats.set(k, new THREE.MeshPhongMaterial({ color: new THREE.Color(c), ...(FINISH[f] || FINISH.polymer) })); return mats.get(k); };
  const iron = sightKind === 'iron';
  for (const p of drawing.parts) {
    if ((p.only === 'iron' && !iron) || (p.only === 'optic' && iron)) continue;
    let mesh;
    if (p.k === 'slab') {
      const bevel = Math.min(p.bevel ?? 0.08, p.w * 0.45);
      const shape = outline(p.pts);
      for (const h of p.holes || []) shape.holes.push(outline(h, new THREE.Path())); // a hole through the part: a thumbhole, a folding stock's frame
      const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, p.w - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: bevel > 0 ? 2 : 0, curveSegments: 6 });
      geo.translate(0, 0, -(p.w - bevel * 2) / 2);
      geo.scale(IN, IN, IN);
      // the outline's x is along the rifle, its y up; the extrusion runs across: turned so along runs downrange (negative z)
      geo.rotateY(Math.PI / 2);
      mesh = new THREE.Mesh(geo, mat(p.c, p.f));
      mesh.position.x = (p.x || 0) * IN;
    } else if (p.k === 'tube') {
      const len = p.b - p.a, geo = new THREE.CylinderGeometry((p.r1 ?? p.r) * IN, p.r * IN, len * IN, p.seg || 20, 1);
      geo.rotateX(-Math.PI / 2); // the cylinder's top (r1) toward the muzzle
      mesh = new THREE.Mesh(geo, mat(p.c, p.f));
      mesh.position.set((p.x || 0) * IN, (p.y || 0) * IN, -(p.a + len / 2) * IN);
    } else continue;
    mesh.castShadow = full; mesh.receiveShadow = full;
    group.add(mesh);
  }
  return group;
}

// The optic over the rail, from the sight's own kind and size: a scope's tube with its bells and turrets, a small red dot's box
// with its window, a magnifier's short tube ahead of it; each sits on its mount over drawing.optic (along: the optic's middle, up:
// the rail's top), black. A drawing figure, not a measurement of the sight.
export function gunOptic(drawing, sight, { full, IN = 0.0254 }) {
  const group = new THREE.Group();
  if (!sight || !drawing.optic || sight.kind === 'iron') return group;
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1d1f, shininess: 30, specular: 0x2a2a2a });
  const o = drawing.optic, z = (a) => -a * IN;
  const tube = (r, r1, a, b, y) => { const g = new THREE.CylinderGeometry(r1 * IN, r * IN, (b - a) * IN, 24); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, black); m.position.set(0, y * IN, z((a + b) / 2)); m.castShadow = full; return m; };
  const box = (w, h, l, a, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * IN, h * IN, l * IN), black); m.position.set(0, y * IN, z(a)); m.castShadow = full; return m; };
  const high = sight.zoom ? sight.zoom.high || 1 : 1;
  if (sight.kind === 'scope') {
    const len = high >= 8 ? 12.5 : high >= 4 ? 11 : 7.5, tubeR = ((sight.tubeMm || 30) / 25.4) / 2, objR = high >= 8 ? 0.95 : high >= 4 ? 0.8 : 0.62, y = o.up + 0.55 + objR;
    const a0 = o.along - len / 2;
    group.add(tube(0.72, 0.72, a0, a0 + 2.2, y), tube(0.72, tubeR, a0 + 2.2, a0 + 3.2, y), tube(tubeR, tubeR, a0 + 3.2, a0 + len - 3.2, y), tube(tubeR, objR, a0 + len - 3.2, a0 + len - 2.0, y), tube(objR, objR, a0 + len - 2.0, a0 + len, y));
    group.add(box(0.9, 0.7, 1.1, o.along - 1.3, y + tubeR + 0.25), box(0.7, 0.9, 1.1, o.along - 1.3, y)); // the turrets
    for (const a of [a0 + 3.8, a0 + len - 4.0]) group.add(box(0.85, y - o.up, 0.8, a, o.up + (y - o.up) / 2)); // the rings and their bases
  } else {
    // a small red dot (or the SeeAll's low block): its box, a round window at the back, its mount to the rail
    const h = sight.kind === 'seeall' ? 0.7 : 1.4;
    group.add(box(1.0, 0.45, 1.9, o.along, o.up + 0.22), box(1.05, h, 1.6, o.along, o.up + 0.45 + h / 2));
    if (sight.kind === 'magnifier') group.add(tube(0.6, 0.66, o.along + 2.2, o.along + 6.2, o.up + 1.4), box(1.0, 0.8, 1.6, o.along + 4.2, o.up + 0.4));
  }
  return group;
}
