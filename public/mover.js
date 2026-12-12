/* Range Day's moving steel (range-day-thirty-one). A mover is a steel plate carried side to side along a straight track at a
   steady speed, turning back at each end (the match "mover": a plate on a motor-driven trolley on a cable or rail). Its data
   (data/courses.json, each course's `movers`): its distance (yards), the track's centre sideways (lateralYd, yards, right
   positive), the track's length (trackFt), the plate's centre height above the eye at the track's left and right ends
   (riseLeftFt, riseRightFt: the track follows the ground's slope between them), the plate's size and its speed (mph), and where
   along its round trip it is when the line's clock starts (phase, 0 to 1).

   Where it is depends only on the line's clock, so the plate drawn, the plate a bullet meets and the tests all agree: a bullet
   fired at time t meets the plate where it stands at t plus the bullet's flight time, which is why a mover has to be led.

   Plain JavaScript that loads in a page (window.RangeDayMover) and in Node (require), so the tests can drive it. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RangeDayMover = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const YD_PER_S_PER_MPH = 1760 / 3600; // a mile is 1,760 yards, an hour 3,600 seconds
  // The mover's working figures from its data entry.
  function of(m) {
    const trackYd = m.trackFt / 3, ydPerS = m.mph * YD_PER_S_PER_MPH;
    return { trackYd, ydPerS, periodS: (2 * trackYd) / ydPerS, phase: m.phase || 0, riseC: (m.riseLeftFt + m.riseRightFt) / 2, slope: (m.riseRightFt - m.riseLeftFt) / trackYd };
  }
  // Its place along the track at time t (seconds of the line's clock): yards right of the track's centre, from -trackYd/2 to
  // +trackYd/2, running right over the first half of each round trip and left over the second; and which way it runs (1 right, -1 left).
  function offset(M, t) {
    let s = (t / M.periodS + M.phase) % 1; if (s < 0) s += 1;
    return s < 0.5 ? { yd: -M.trackYd / 2 + M.trackYd * 2 * s, dir: 1 } : { yd: M.trackYd / 2 - M.trackYd * 2 * (s - 0.5), dir: -1 };
  }
  // Where it stands at time t: sideways (yards right of the track's centre) and its centre's height above the eye (feet), the
  // height following the track's slope.
  function at(M, t) { const o = offset(M, t); return { offYd: o.yd, dir: o.dir, riseFt: M.riseC + M.slope * o.yd }; }
  return { of, offset, at, YD_PER_S_PER_MPH };
}));
