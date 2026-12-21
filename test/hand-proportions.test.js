// range-day-thirty-eight: the carried gun's hands and arms against real bodies. Dan rejected the 3D hands twice ("Hands are still a
// fucking freakshow"; "better but still a freak show"); the second time the session had judged them only by its own eye. What made
// them wrong was measurable: forearms a third too long, the gun near eye level with the elbows hanging low so each wrist bent about
// 60 degrees, thumbs about 95 mm long, the right hand built on the shooter's left (the drawings put a gun's left at +x and the 3D
// scene its right), so the forearms crossed. This test builds the carried hands for every gun the match draws in 3D and checks them
// against the US Army's ANSUR II measurements in data/look.json (carry.body), so none of that can come back without a red check.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const look = JSON.parse(fs.readFileSync(path.join(root, 'data/look.json'), 'utf8'));
const rifles = JSON.parse(fs.readFileSync(path.join(root, 'data/rifles.json'), 'utf8'));
const fig = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v);

// The scene code draws two small textures on a canvas; in Node a stand-in canvas that draws nothing is enough to build the meshes.
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: (t, k) => (k === 'createImageData' || k === 'getImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : () => ({ addColorStop() {} })), set: () => true }) }) };

async function measure(id) {
  const THREE = await import('three');
  const { buildCarried } = await import(path.join(root, 'src/scene/carry.mjs'));
  const { flatten } = require(path.join(root, 'lib/data.js'));
  const r = rifles[id];
  const c = buildCarried({ look });
  c.set({ gunId: id, kind: r.kind === 'pistol' ? 'pistol' : 'rifle', drawing: flatten(r.drawing), sight: null, visible: true });
  const held = c.group.children[0]; held.updateMatrix();
  const IN = 0.0254, eye = (p) => p.clone().multiplyScalar(IN).applyMatrix4(held.matrix);
  return c.debug.hands.map((h) => {
    const W = eye(h.joint), axis = eye(h.joint.clone().add(h.axis)).sub(W).normalize();
    const a2 = eye(h.joint.clone().add(h.across)).sub(W).normalize(), across = a2.addScaledVector(axis, -a2.dot(axis)).normalize();
    const back = new THREE.Vector3().crossVectors(axis, across), fore = W.clone().sub(h.elbowEye), fd = fore.clone().normalize();
    return {
      side: h.side, wrist: W, elbow: h.elbowEye, forearm: fore.length(),
      sideways: Math.abs(Math.asin(fd.dot(across))) * 180 / Math.PI, bend: Math.abs(Math.asin(fd.dot(back))) * 180 / Math.PI,
      thumb: h.hand ? h.hand.thumb.mcp.distanceTo(h.hand.thumb.tip) * 25.4 : null, span: h.hand ? h.hand.knuckleSpan * 25.4 : null,
    };
  });
}

// the match carries the guns with a magazine figure (public/line.js); those drawn are carried in 3D
const drawn = Object.keys(rifles).filter((id) => rifles[id] && rifles[id].drawing && rifles[id].magazineRounds);
const forearm = fig(look.carry.body.forearmM);

for (const id of drawn) {
  const pistol = rifles[id].kind === 'pistol';
  test(id + ': the carried hands and arms are the size and shape of a real person\'s', async () => {
    const hands = await measure(id);
    assert.ok(hands.length >= (pistol ? 2 : 1), 'both hands are built');
    for (const h of hands) {
      assert.ok(Math.abs(h.forearm - forearm) / forearm < 0.12, `${h.side} forearm ${h.forearm.toFixed(3)} m; ANSUR II elbow to wrist is ${forearm} m`);
      assert.ok(h.bend <= 35, `${h.side} wrist bent ${h.bend.toFixed(1)} degrees toward the palm or back; a two-handed grip keeps it under 35`);
      assert.ok(h.sideways <= 35, `${h.side} wrist turned ${h.sideways.toFixed(1)} degrees sideways; a wrist turns at most about 35 that way`);
      if (h.thumb !== null) assert.ok(h.thumb >= 50 && h.thumb <= 72, `${h.side} thumb ${h.thumb.toFixed(0)} mm from its knuckle to its tip; a real one is about 55 to 65`);
      if (h.span !== null) assert.ok(h.span >= 70 && h.span <= 100, `${h.side} hand ${h.span.toFixed(0)} mm across the knuckles; ANSUR II hand breadth is 88 mm`);
    }
    const s = hands.find((h) => h.side === 'strong'), o = hands.find((h) => h.side === 'support');
    if (s && o) {
      assert.ok(s.elbow.x > 0.05 && o.elbow.x < -0.05, 'the right elbow is right of the middle and the left elbow left of it');
      assert.ok(s.wrist.x > o.wrist.x, `the right wrist (x ${s.wrist.x.toFixed(3)} m) is right of the left one (x ${o.wrist.x.toFixed(3)} m): the forearms do not cross`);
    }
  });
}

test('the glove is light enough to read on a phone', () => {
  const c = fig(look.carry.hand.gloveColor).replace('#', ''), lin = (k) => { const v = parseInt(c.slice(k, k + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
  assert.ok(L >= 0.07, `the glove color ${c} has relative luminance ${L.toFixed(3)}; under 0.07 it shows as black at phone size`);
});

// range-day-thirty-eight: a sleeve wider than its glove's cuff pushed through the cuff's sides and showed as a pale patch on the
// rifle view's left sleeve. Every sleeve point along a cuff's length must lie inside that cuff (its oval section, with a margin for
// the mesh's flat facets), for every gun the match carries in 3D.
for (const id of drawn) {
  test(id + ': each sleeve stays inside its glove\'s cuff', async () => {
    const THREE = await import('three');
    const { buildCarried } = await import(path.join(root, 'src/scene/carry.mjs'));
    const { flatten } = require(path.join(root, 'lib/data.js'));
    const r = rifles[id];
    const c = buildCarried({ look });
    c.set({ gunId: id, kind: r.kind === 'pistol' ? 'pistol' : 'rifle', drawing: flatten(r.drawing), sight: null, visible: true });
    const held = c.group.children[0], arms = c.group.children[1];
    held.updateMatrix(); arms.updateMatrix();
    const toGun = held.matrix.clone().invert();
    const hands = c.debug.hands;
    assert.strictEqual(arms.children.length, hands.length, 'one sleeve for each hand');
    hands.forEach((h, i) => {
      const cf = h.cuff; assert.ok(cf, h.side + ' hand has a cuff');
      const p = arms.children[i].geometry.attributes.position, q = new THREE.Vector3();
      const last = cf.rings[cf.rings.length - 1].k;
      let worst = 0;
      for (let j = 0; j < p.count; j++) {
        q.fromBufferAttribute(p, j).applyMatrix4(arms.matrix).applyMatrix4(toGun).multiplyScalar(1 / 0.0254).sub(cf.wrist);
        const k = q.dot(cf.toElbow);
        if (k < cf.rings[0].k || k > last) continue;
        let a = 0; while (a + 1 < cf.rings.length - 1 && cf.rings[a + 1].k < k) a++;
        const r0 = cf.rings[a], r1 = cf.rings[a + 1], f = (k - r0.k) / (r1.k - r0.k || 1);
        const w = r0.w + (r1.w - r0.w) * f, t = r0.t + (r1.t - r0.t) * f;
        const s = Math.pow(Math.abs(q.dot(cf.u)) / w, cf.e) + Math.pow(Math.abs(q.dot(cf.v)) / t, cf.e);
        worst = Math.max(worst, s);
      }
      assert.ok(worst <= 0.92, `${h.side} sleeve reaches ${worst.toFixed(2)} of the way out of its cuff (over 0.92 it shows through the glove)`);
    });
  });
}
