/* Range Day's match (range-day-twenty-seven): the rules of the stage, in one place, for the firing line's match mode
   (public/line.js) and the tests. The stage is data (data/courses.json, cta-piru.matchStage); this file only reads it.

   The stage's frame: the origin is the middle of the walking area's back (uprange) edge; x is yards to the right, y yards
   downrange along the course's bearing of fire. The player stands at (x, y) and faces `heading` degrees: 0 straight downrange,
   positive turned to the right. Walls are segments of the frame, wallHeightFt tall: nothing walks through them, and a line of
   sight or a bullet that crosses one stops there.

   What lives here: the stage made ready from the data (each target's centre above the origin's ground), walking with the walls
   and the area's edges in the way, where a target stands from the player (yards ahead, yards to the right, feet up), whether a
   line crosses a wall, a paper hit's ring, and a run's score. No drawing, no records, no engine: those are the firing line's.

   Plain JavaScript that loads in a page (window.RangeDayMatch) and in Node (require), so the tests use the same functions. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RangeDayMatch = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const IN = 1 / 36; // yards per inch
  const RING_NAMES = ['x', '10', '9', '8', '7', '6', '5'];

  // The stage made ready from the flat data: course is the flat course (with matchStage), look and physics the flat data files
  // (the centre of a target above its own ground: a steel plate on its post, a paper sheet on its board, as the course's own targets).
  function stageOf(course, look, physics) {
    const S = course.matchStage;
    const centreFt = (t) => (t.kind === 'steel' ? (t.heightIn * physics.scenery.postHeightShareOfPlate + t.heightIn / 2) / 12 : look.paper.boardFootAboveGroundM / 0.3048 + look.paper.sheetCentreAboveBoardFootIn / 12);
    return {
      name: S.name, words: S.words, firing: { ...course.firing, ...S.firing, bearingDeg: course.firing.bearingDeg },
      eyeHeightFt: S.eyeHeightFt, walk: S.walk, start: S.start, bodyRadiusYd: S.bodyRadiusYd, walkYdPerS: S.walkYdPerS, slowWalkYdPerS: S.slowWalkYdPerS, slowAtPush: S.slowAtPush, walkAtPush: S.walkAtPush, runYdPerS: S.runYdPerS, turnDegPerS: S.turnDegPerS, gunUpTurnDegPerS: S.gunUpTurnDegPerS, viewDeg: S.viewDeg, sightPictureDeg: S.sightPictureDeg, peepHousingTimesRing: S.peepHousingTimesRing, sightLineBelowCentre: S.sightLineBelowCentre, raiseS: S.raiseS, dotWindowDeg: S.dotWindowDeg, lookPitchDeg: S.lookPitchDeg,
      wallHeightFt: S.wallHeightFt, wallThickYd: S.wallThickIn * IN, rules: S.rules, rings: S.rings,
      walls: S.walls.map((w) => ({ id: w.id, x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2 })),
      // centreFt: the target's centre above the origin's ground (the walking area's level); scoring: whether the clock waits for it
      targets: S.targets.map((t) => ({ id: t.id, kind: t.kind, x: t.x, y: t.y, groundFt: t.groundFt, widthIn: t.widthIn, heightIn: t.heightIn, centreFt: t.groundFt + centreFt(t), scoring: t.kind !== 'noshoot' })),
    };
  }

  // The nearest distance from a point to a segment, in yards.
  function toSegment(px, py, w) {
    const vx = w.x2 - w.x1, vy = w.y2 - w.y1, L = vx * vx + vy * vy;
    const t = L ? Math.max(0, Math.min(1, ((px - w.x1) * vx + (py - w.y1) * vy) / L)) : 0;
    return Math.hypot(px - (w.x1 + t * vx), py - (w.y1 + t * vy));
  }
  // Whether the player may stand at (x, y): inside the walking area, and not nearer a wall than its half-thickness and the body.
  function free(stage, x, y) {
    const A = stage.walk;
    if (x < A.xMin || x > A.xMax || y < A.yMin || y > A.yMax) return false;
    const reach = stage.bodyRadiusYd + stage.wallThickYd / 2;
    return stage.walls.every((w) => toSegment(x, y, w) >= reach);
  }
  // One step of walking: the player at p moves by (ahead, right) yards in its own heading's terms. Where the step is blocked, it
  // slides along the wall or the edge (the step's part along each axis of the stage tried alone); where nothing goes, it stays.
  // Answers the new place and whether the full step was blocked.
  function step(stage, p, ahead, right) {
    const h = (p.heading * Math.PI) / 180;
    const dx = ahead * Math.sin(h) + right * Math.cos(h), dy = ahead * Math.cos(h) - right * Math.sin(h);
    // a long step (a slow frame) goes in pieces no longer than a quarter of the body, so it cannot pass through a wall
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (stage.bodyRadiusYd / 2)));
    let x = p.x, y = p.y, blocked = false;
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sy = dy / n;
      if (free(stage, x + sx, y + sy)) { x += sx; y += sy; continue; }
      blocked = true;
      // a slide is a move along one axis that the piece has; straight at a wall there is none (range-day-thirty-nine: the empty
      // slide counted as free and stopped the walk up to a piece short of the face, so the bisection below never ran)
      if (sx && free(stage, x + sx, y)) { x += sx; continue; }
      if (sy && free(stage, x, y + sy)) { y += sy; continue; }
      // range-day-thirty-eight: a piece that would cross the wall's face goes as far as the face, not nowhere (dropping it whole
      // stopped a run up to a piece short of the wall: 0.05 yd at full stick on a slow frame)
      let lo = 0, hi = 1;
      for (let k = 0; k < 20; k++) { const f = (lo + hi) / 2; if (free(stage, x + f * sx, y + f * sy)) lo = f; else hi = f; }
      x += lo * sx; y += lo * sy;
    }
    return { x, y, heading: p.heading, blocked };
  }
  // range-day-thirty-seven (Dan: the match's speed under the player's control, from a slow walk up to a run): the pace in yards a
  // second for a push of the stick from 0 (at rest) to 1 (its edge), the same for the controller's left stick and the on-screen
  // stick. It runs straight through four points: nothing at rest, the slow walk at slowAtPush, the brisk walk (the pace before
  // this session, at full stick then) at walkAtPush, the run at the edge.
  function pace(stage, push) {
    const m = Math.max(0, Math.min(1, push || 0));
    const pts = [[0, 0], [stage.slowAtPush, stage.slowWalkYdPerS], [stage.walkAtPush, stage.walkYdPerS], [1, stage.runYdPerS]];
    for (let i = 1; i < pts.length; i++) if (m <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + ((m - a) / (b - a)) * (vb - va); }
    return stage.runYdPerS;
  }
  // Where a stage point stands from the player: yards ahead along its heading, yards to its right, both on the level.
  function relative(p, x, y) {
    const h = (p.heading * Math.PI) / 180, dx = x - p.x, dy = y - p.y;
    return { ahead: dx * Math.sin(h) + dy * Math.cos(h), right: dx * Math.cos(h) - dy * Math.sin(h), dist: Math.hypot(dx, dy) };
  }
  // A heading turned to face a stage point from the player.
  const headingTo = (p, x, y) => (Math.atan2(x - p.x, y - p.y) * 180) / Math.PI;
  // The first wall the line from (ax, ay) to (bx, by) crosses: { wall, along } with along the share of the line (0 to 1) where it
  // crosses, or null. A wall's thickness is counted: the line is stopped at the wall's near face.
  function wallOnLine(stage, ax, ay, bx, by) {
    let best = null;
    const half = stage.wallThickYd / 2, len = Math.hypot(bx - ax, by - ay) || 1;
    for (const w of stage.walls) {
      const rx = bx - ax, ry = by - ay, sx = w.x2 - w.x1, sy = w.y2 - w.y1;
      const den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((w.x1 - ax) * sy - (w.y1 - ay) * sx) / den, u = ((w.x1 - ax) * ry - (w.y1 - ay) * rx) / den;
      if (u < -1e-9 || u > 1 + 1e-9 || t < 0 || t > 1) continue;
      // the near face: back from the centreline by the half-thickness over the crossing's slant
      const sin = Math.abs(den) / (len * Math.hypot(sx, sy));
      const along = Math.max(0, t - half / (len * Math.max(0.05, sin)));
      if (!best || along < best.along) best = { wall: w, along };
    }
    return best;
  }
  // Whether the player sees a target's centre (no wall between).
  const sees = (stage, p, t) => !wallOnLine(stage, p.x, p.y, t.x, t.y);

  // A paper hit's ring: the highest ring whose circle holds the hole's centre ('x', '10', … '5'), or null outside the rings (on
  // the paper). upIn and rightIn are from the bullseye's centre, which is the sheet's centre.
  function ringOf(stage, upIn, rightIn) {
    const r = Math.hypot(upIn, rightIn);
    for (const name of RING_NAMES) if (r <= stage.rings[name] / 2) return name;
    return null;
  }
  const ringWords = (ring) => (ring == null ? 'on paper outside the rings' : ring === 'x' ? 'the X ring' : `the ${ring} ring`);

  // Whether a run is done: every steel down and every scoring paper hit at least once. hits: the run's list of { id, kind, ... }.
  function remaining(stage, hits) {
    const hit = new Set(hits.filter((h) => h.kind !== 'noshoot').map((h) => h.id));
    return stage.targets.filter((t) => t.scoring && !hit.has(t.id));
  }
  // The score of a run: the time on the clock, 5 s for each no-shoot hit, and, for a run ended early, 10 s for each target the
  // clock still waited for. Every figure in seconds, the total the sum; the penalties named in plain words.
  function score(stage, timeS, hits, endedEarly) {
    const R = stage.rules;
    const noShoots = hits.filter((h) => h.kind === 'noshoot').length;
    const missed = endedEarly ? remaining(stage, hits) : [];
    const lines = [];
    if (noShoots) lines.push({ words: `${noShoots} hit${noShoots === 1 ? '' : 's'} on a no-shoot, ${R.noShootS} seconds each`, s: noShoots * R.noShootS });
    if (missed.length) lines.push({ words: `${missed.length} target${missed.length === 1 ? '' : 's'} never hit (${missed.map((t) => t.id.replace(/-/g, ' ')).join(', ')}), ${R.missedTargetS} seconds each`, s: missed.length * R.missedTargetS });
    const penaltyS = lines.reduce((a, l) => a + l.s, 0);
    const t = Math.round(timeS * 100) / 100;
    return { timeS: t, noShoots, missed: missed.map((x) => x.id), penalties: lines, penaltyS, totalS: Math.round((t + penaltyS) * 100) / 100 };
  }

  return { stageOf, free, step, pace, relative, headingTo, wallOnLine, sees, ringOf, ringWords, remaining, score, toSegment, RING_NAMES };
}));
