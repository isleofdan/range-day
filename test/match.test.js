'use strict';
// range-day-twenty-seven: the match stage (data/courses.json, cta-piru.matchStage) and its rules (public/match.js), in Node.
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const M = require('../public/match.js');
const { flat } = require('../lib/data').load();

const root = path.join(__dirname, '..');
const course = flat.courses['cta-piru'];
const stage = M.stageOf(course, flat.look, flat.physics);

test('range-day-twenty-seven step 1: one stage on the canyon course, about 30 by 20 yards, four or five walls, steel, ring paper and two no-shoots 3 to 25 yards from the walking area', () => {
  const A = stage.walk;
  assert.strictEqual(A.xMax - A.xMin, 30);
  assert.strictEqual(A.yMax - A.yMin, 20);
  assert.ok(stage.walls.length >= 4 && stage.walls.length <= 5, `${stage.walls.length} walls`);
  const kinds = stage.targets.map((t) => t.kind);
  assert.ok(kinds.filter((k) => k === 'steel').length >= 2);
  assert.ok(kinds.filter((k) => k === 'paper').length >= 2);
  assert.strictEqual(kinds.filter((k) => k === 'noshoot').length, 2);
  for (const t of stage.targets) {
    // the distance from the nearest point of the walking area
    const dx = Math.max(A.xMin - t.x, 0, t.x - A.xMax), dy = Math.max(A.yMin - t.y, 0, t.y - A.yMax);
    const d = Math.hypot(dx, dy);
    assert.ok(d >= 3 && d <= 25, `${t.id} stands ${d.toFixed(1)} yd from the walking area`);
  }
  // the start is free, and every wall stands inside or on the edge of the walking area
  assert.ok(M.free(stage, stage.start.x, stage.start.y));
  for (const w of stage.walls) for (const [x, y] of [[w.x1, w.y1], [w.x2, w.y2]]) assert.ok(x >= A.xMin && x <= A.xMax && y >= A.yMin && y <= A.yMax, w.id);
  // only the canyon course has a stage
  assert.strictEqual(flat.courses['angeles-sylmar'].matchStage, undefined);
});

test('range-day-twenty-seven step 1: the stage\'s place and each target\'s ground are the ones scripts/place-stage.mjs reads from the survey; the walking area lies within the figure the data gives for its level', () => {
  const F = JSON.parse(execFileSync('node', [path.join(root, 'scripts', 'place-stage.mjs'), '--figures'], { cwd: root }).toString());
  assert.strictEqual(stage.firing.easting, F.easting);
  assert.strictEqual(stage.firing.northing, F.northing);
  assert.strictEqual(stage.firing.groundM, F.groundM);
  for (const t of stage.targets) assert.strictEqual(t.groundFt, F.targets.find((x) => x.id === t.id).groundFt, t.id);
  const all = F.grid.flat();
  assert.ok(Math.max(...all) - Math.min(...all) <= course.matchStage.walk.levelSpreadFt, 'the walking area is as level as the data says');
});

test('range-day-twenty-seven step 2: a wall blocks walking; the player slides along it and never passes through, however long the step', () => {
  // straight at the left wall (y = 8, x from -15 to -6) from in front of it
  let p = { x: -10, y: 5, heading: 0 };
  for (let i = 0; i < 100; i++) p = M.step(stage, p, 0.2, 0);
  assert.ok(p.y < 8 - stage.wallThickYd / 2 - stage.bodyRadiusYd + 1e-6, `stopped at ${p.y}`);
  // straight on, the walk ends at the wall's face, whatever its steps' size and phase (range-day-thirty-nine: it stopped up to a
  // piece short, so the browser test's wall check passed or failed by where the frames happened to fall)
  const face = 8 - stage.wallThickYd / 2 - stage.bodyRadiusYd;
  for (const pace of [0.05, 0.13, 0.2, 0.31]) for (const y0 of [5, 5.07, 5.11, 5.19]) {
    let r = { x: -10, y: y0, heading: 0 };
    for (let i = 0; i < 200; i++) r = M.step(stage, r, pace, 0);
    assert.ok(r.y <= face + 1e-9 && r.y > face - 1e-4, `steps of ${pace} yd from y ${y0}: stopped at ${r.y.toFixed(4)}, the face ${face.toFixed(4)}`);
    assert.ok(Math.abs(r.x + 10) < 1e-12, 'straight on: no sideways drift');
  }
  // one huge step (a stalled frame) does not jump the wall either
  const q = M.step(stage, { x: -10, y: 5, heading: 0 }, 10, 0);
  assert.ok(q.y < 8, `one long step ended at ${q.y}`);
  assert.ok(q.blocked);
  // walking at it on a slant slides along it
  let s = { x: -10, y: 7.2, heading: 45 };
  const x0 = s.x;
  for (let i = 0; i < 20; i++) s = M.step(stage, s, 0.2, 0);
  assert.ok(s.x > x0 + 1 && s.y < 8, 'slid along the wall');
  // the area's edges hold too
  let e = { x: 0, y: 1, heading: 180 };
  for (let i = 0; i < 50; i++) e = M.step(stage, e, 0.2, 0);
  assert.ok(e.y >= stage.walk.yMin);
});

test('range-day-twenty-seven step 3: a wall stops a line of sight and a bullet; the open line does not', () => {
  // from behind the left wall, the left steel is hidden; from the open middle it is not
  const steel1 = stage.targets.find((t) => t.id === 'steel-1');
  assert.ok(M.wallOnLine(stage, -10, 4, steel1.x, steel1.y), 'behind the left wall');
  assert.ok(!M.sees(stage, { x: -10, y: 4, heading: 0 }, steel1));
  assert.ok(M.sees(stage, { x: -10, y: 12, heading: 0 }, steel1));
  const w = M.wallOnLine(stage, -10, 4, steel1.x, steel1.y);
  const dist = Math.hypot(steel1.x + 10, steel1.y - 4) * w.along;
  assert.ok(dist > 3 && dist < 4, `the wall's near face is ${dist.toFixed(2)} yd away`);
});

test('range-day-twenty-seven step 3: where a target stands from the player follows the heading', () => {
  const p = { x: 0, y: 0, heading: 0 };
  assert.deepStrictEqual(Object.values(M.relative(p, 0, 10)).map((v) => Math.round(v * 1000) / 1000), [10, 0, 10]);
  const r = M.relative({ x: 0, y: 0, heading: 90 }, 0, 10); // turned right: a point straight downrange is on the left
  assert.ok(Math.abs(r.ahead) < 1e-9 && Math.abs(r.right + 10) < 1e-9);
  assert.ok(Math.abs(M.headingTo(p, 10, 10) - 45) < 1e-9);
});

test('range-day-twenty-seven step 3: a paper hit records its ring from the B-8\'s diameters', () => {
  assert.strictEqual(M.ringOf(stage, 0, 0.5), 'x');
  assert.strictEqual(M.ringOf(stage, 1.5, 0), '10');
  assert.strictEqual(M.ringOf(stage, 0, -2.7), '9');
  assert.strictEqual(M.ringOf(stage, 3.9, 0), '8');
  assert.strictEqual(M.ringOf(stage, 9, 0), null);
  assert.strictEqual(M.ringWords('x'), 'the X ring');
});

test('range-day-twenty-seven step 4: the score is time, plus 5 s a no-shoot hit, plus 10 s a required target never hit on a run ended early', () => {
  const all = stage.targets.filter((t) => t.scoring).map((t) => ({ id: t.id, kind: t.kind }));
  // a clean run: 21.4 s, nothing added
  const clean = M.score(stage, 21.4, all, false);
  assert.deepStrictEqual([clean.timeS, clean.penaltyS, clean.totalS], [21.4, 0, 21.4]);
  // one no-shoot hit: 21.4 + 5 = 26.4
  const ns = M.score(stage, 21.4, [...all, { id: 'no-shoot-1', kind: 'noshoot' }], false);
  assert.deepStrictEqual([ns.noShoots, ns.penaltyS, ns.totalS], [1, 5, 26.4]);
  // ended early with two steel standing and one no-shoot hit: 15 + 2 × 10 + 5 = 40
  const early = M.score(stage, 15, [...all.filter((h) => h.id !== 'steel-2' && h.id !== 'steel-3'), { id: 'no-shoot-2', kind: 'noshoot' }], true);
  assert.deepStrictEqual([early.missed.sort(), early.penaltyS, early.totalS], [['steel-2', 'steel-3'], 25, 40]);
  assert.strictEqual(M.remaining(stage, all).length, 0);
});
