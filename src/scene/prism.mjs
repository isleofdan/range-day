// range-day-thirty-eight: the drawing's prisms, a part kind src/scene/gun.mjs (gunBody) does not draw: a cross-section in the
// across-and-up plane ([across, up] corners, inches; across toward the gun's left) run along the bore from a to b. It draws what a
// side-on outline cannot: a pistol slide's flat upper sides sloping inward to its narrow top (Dan, 20 Dec 2026, on the Jericho 941:
// "the slight inward sloping of the slide ahead of the serrations"). Kept out of gunBody so the rifle drawings Dan passed are not
// touched (test/drawing-approval.test.js hashes gunBody's code). Each prism takes the surface of the part gunBody drew in the same
// color and finish, so it is lit and textured as the slide is.
import * as THREE from 'three';

// The parts gunBody draws, in the order of its meshes (it skips a prism, and an iron-only or optic-only part not shown).
function drawnParts(drawing, sightKind) {
  const iron = sightKind === 'iron';
  return drawing.parts.filter((p) => ['slab', 'tube', 'pin'].includes(p.k) && !((p.only === 'iron' && !iron) || (p.only === 'optic' && iron)));
}

export function gunPrisms(drawing, body, { sightKind = 'iron', IN = 0.0254 } = {}) {
  const group = new THREE.Group();
  const drawn = drawnParts(drawing, sightKind), meshes = body.children;
  const like = (p) => { const i = drawn.findIndex((q) => q.c === p.c && (q.f || 'polymer') === (p.f || 'polymer')); return i >= 0 && meshes[i] ? meshes[i].material : new THREE.MeshStandardMaterial({ color: new THREE.Color(p.c), roughness: 0.5, metalness: 0.5 }); };
  for (const p of drawing.parts) {
    if (p.k !== 'prism') continue;
    const shape = new THREE.Shape(p.prof.map(([x, y]) => new THREE.Vector2(x, y)));
    const bev = Math.min(p.bevel ?? 0.02, 0.08);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, p.b - p.a - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2 });
    geo.translate(0, 0, bev - p.b); // its front at -b (downrange), its back at -a
    geo.scale(IN, IN, IN);
    const mesh = new THREE.Mesh(geo, like(p));
    mesh.position.x = (p.x || 0) * IN;
    group.add(mesh);
  }
  return group;
}
