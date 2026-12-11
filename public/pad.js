/* Range Day's game controller reading (range-day-twenty-five). A controller paired with the phone (Dan's GameSir G8 Plus, the
   phone clipped in its middle) reaches the page through the browser's standard gamepad interface: navigator.getGamepads()
   gives each connected pad's buttons, each with `pressed` and an analog `value` from 0 to 1 (W3C Gamepad, "Remapping": the
   standard layout's button 0 is the bottom face button, 1 the right, 2 the left, 3 the top; 4 and 5 the left and right
   bumpers; 6 and 7 the left and right triggers; 12 to 15 the d-pad up, down, left, right). The interface carries buttons,
   triggers and sticks only: no motion, so aiming by tilt stays on the phone's own sensor.

   The reading is polled, never pushed: each screen calls poll() once a frame with the pads the browser lists and the time in
   milliseconds, and gets back what happened since the last poll, as names of actions:
     fire                 the right trigger squeezed past PULL (one shot; it must come back under LET_GO before the next)
     steadyOn, steadyOff  the left trigger past PULL, and back under LET_GO
     next, prev           the right and left bumpers (once per press)
     elUp, elDown, wdLeft, wdRight
                          the face buttons (range-day-thirty; the d-pad before): Y, A, X, B: once on the press, then again after REPEAT_FIRST_MS and ever faster while held (the same
                          timing as the on-screen knobs, public/game.js holdRepeat: 400 ms, then each wait 0.75 of the last,
                          never under 30 ms)
     zoomIn, zoomOut      the d-pad's up and down (range-day-thirty; Y and A before), once per press: used only
                          where the zoom is a switch (a magnifier flipped in or out); a zoom with a range of powers takes `zoom`
     timer                the d-pad's left (range-day-thirty; the left face button, X, before)
     reload               the right face button (B): range-day-twenty-seven, the match's reload; elsewhere B turns the windage. On
                          Android a controller's B can act as the system's Back (still untested on Dan's phone); the page
                          does not take Back over, so a Back still leaves as the player's own; Dan's check after the deploy
                          says which it does.
   The sticks (range-day-twenty-seven): `sticks` answers each stick's place as { x, y } from -1 to 1, x right and y forward (the
   standard layout's axes 0 and 1 the left stick, 2 and 3 the right; the interface's y runs down, so it is turned), with a dead
   zone of DEAD around the middle (a stick at rest reads a little off it) and the rest scaled back to the full range.
   `zoom` (range-day-thirty, Dan, 10 Dec 2026: "Clicking in and out on Y and A is no good. Holding down the right button on the
   back of the controller to smoothly zoom in and left to zoom out, but not too fast, would be better") is the zoom held now: 1 while
   a zoom-in control is held, -1 while a zoom-out control is held, 0 for neither or both. The zoom-in control is the d-pad's up,
   the zoom-out its down. The controller's back buttons cannot zoom: the controller check (/controller) on Dan's phone, 11 Dec
   2026, showed the right one sending exactly the right trigger (button 7 and axis 5), so the browser cannot tell it from Fire;
   ZOOM_IN_BACK and ZOOM_OUT_BACK stay empty. Each screen turns the held zoom into a
   steady change of power over time; how fast is the data's (look.controller.zoomTimesPerS).
   `connected` says whether a pad is there now. When the pad goes away, a held Steady is let go.

   The browser lists a pad only after one of its buttons is pressed on the page (W3C Gamepad, "Fingerprinting mitigation"), so
   the press that wakes it counts: the state before a pad first appears is "nothing pressed".

   Plain JavaScript that loads in a page (window.RangeDayPad) and in Node (require), so the tests can drive it with made-up pads. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RangeDayPad = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // range-day-thirty (Dan, 11 Dec 2026: "swap the scope calibration adjustments from the left-side 4-direction clicker ... put that over
  // on ABXY, and then move the zoom on the left side"): the face buttons turn the knobs (Y up, A down, X left, B right) and the d-pad
  // zooms (up in, down out); the pistol's shot timer moves to the d-pad's left. B is still the match's reload.
  const B = { elDown: 0, wdRight: 1, wdLeft: 2, elUp: 3, prev: 4, next: 5, steady: 6, fire: 7, zoomIn: 12, zoomOut: 13, timer: 14, reload: 1 };
  const PULL = 0.5, LET_GO = 0.3; // a trigger counts as squeezed past half its travel, and as let go under three tenths
  const REPEAT_FIRST_MS = 400, REPEAT_FACTOR = 0.75, REPEAT_MIN_MS = 30;
  const ONCE = ['next', 'prev', 'zoomIn', 'zoomOut', 'timer', 'reload'];
  const DEAD = 0.18; // a stick's dead zone: an estimate, a little over the drift a worn stick shows at rest (about 0.1 to 0.15)
  const REPEATS = ['elUp', 'elDown', 'wdLeft', 'wdRight'];
  // range-day-thirty: the back buttons' indices as the browser lists them, once the controller check has shown them (none yet)
  const ZOOM_IN_BACK = [], ZOOM_OUT_BACK = [];

  // The first connected pad the browser lists, or null.
  function pick(pads) {
    if (!pads) return null;
    for (const p of pads) if (p && p.connected !== false && p.buttons && p.buttons.length) return p;
    return null;
  }
  const valueOf = (p, i) => { const b = p.buttons[i]; if (b == null) return 0; if (typeof b === 'number') return b; return typeof b.value === 'number' && b.value > 0 ? b.value : b.pressed ? 1 : 0; };
  const axis = (p, i) => { const v = p.axes && typeof p.axes[i] === 'number' && Number.isFinite(p.axes[i]) ? p.axes[i] : 0; const a = Math.abs(v); return a <= DEAD ? 0 : (Math.sign(v) * (a - DEAD)) / (1 - DEAD); };
  const sticksOf = (p) => ({ left: { x: axis(p, 0), y: -axis(p, 1) }, right: { x: axis(p, 2), y: -axis(p, 3) } });
  const NO_STICKS = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } };
  // the zoom held now: in minus out, each counted once however many of its controls are held
  const zoomOf = (p) => (downOf(p, B.zoomIn) || ZOOM_IN_BACK.some((i) => downOf(p, i)) ? 1 : 0) - (downOf(p, B.zoomOut) || ZOOM_OUT_BACK.some((i) => downOf(p, i)) ? 1 : 0);
  const downOf = (p, i) => { const b = p.buttons[i]; if (b == null) return false; if (typeof b === 'number') return b > PULL; return Boolean(b.pressed) || (typeof b.value === 'number' && b.value > PULL); };

  function reader() {
    let had = false, fireOn = false, steadyOn = false;
    const down = {}; // button name -> pressed at the last poll
    const rep = {}; // d-pad name -> { at, wait } the next repeat
    function release() { for (const k of Object.keys(down)) down[k] = false; for (const k of Object.keys(rep)) delete rep[k]; fireOn = false; }
    return {
      poll(pads, nowMs) {
        const out = [];
        const p = pick(pads);
        if (!p) {
          if (had) { if (steadyOn) out.push('steadyOff'); steadyOn = false; release(); had = false; }
          return { connected: false, id: null, actions: out, sticks: NO_STICKS, zoom: 0 };
        }
        had = true;
        // the triggers: pressed past PULL, let go under LET_GO
        const f = valueOf(p, B.fire), s = valueOf(p, B.steady);
        if (!fireOn && f >= PULL) { fireOn = true; out.push('fire'); } else if (fireOn && f < LET_GO) fireOn = false;
        if (!steadyOn && s >= PULL) { steadyOn = true; out.push('steadyOn'); } else if (steadyOn && s < LET_GO) { steadyOn = false; out.push('steadyOff'); }
        for (const name of ONCE) { const d = downOf(p, B[name]); if (d && !down[name]) out.push(name); down[name] = d; }
        for (const name of REPEATS) {
          const d = downOf(p, B[name]);
          if (d && !down[name]) { out.push(name); rep[name] = { at: nowMs + REPEAT_FIRST_MS, wait: REPEAT_FIRST_MS }; }
          else if (d && rep[name] && nowMs >= rep[name].at) {
            // one step per poll at most: a slow frame does not let a burst of clicks through
            out.push(name); const wait = Math.max(REPEAT_MIN_MS, rep[name].wait * REPEAT_FACTOR); rep[name] = { at: nowMs + wait, wait };
          } else if (!d) delete rep[name];
          down[name] = d;
        }
        return { connected: true, id: p.id || '', actions: out, sticks: sticksOf(p), zoom: zoomOf(p) };
      },
      get steady() { return steadyOn; },
    };
  }

  // The browser's own list of pads, or null where it has none (an old browser, or a page not served securely).
  function list() {
    try { return typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : null; } catch { return null; }
  }

  // A bumper's press on a picker: the option after (or before) the one chosen, chosen as a finger would choose it (the picker's
  // own "change" follows); at either end it stays. Answers whether it moved.
  function stepSelect(sel, delta) {
    if (!sel || sel.disabled) return false;
    const ix = sel.selectedIndex + delta;
    if (ix < 0 || ix >= sel.options.length) return false;
    sel.selectedIndex = ix;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  // A face button's press on a slider (the zoom): one of the slider's own steps up or down, within its ends, given as a finger's
  // move would give it (the slider's own "input" follows). Answers whether it moved.
  function stepRange(input, delta) {
    if (!input || input.disabled) return false;
    const step = Number(input.step) || 1, lo = Number(input.min), hi = Number(input.max), was = Number(input.value);
    const next = Math.round(Math.min(hi, Math.max(lo, was + delta * step)) * 1000) / 1000;
    if (next === was) return false;
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  // range-day-thirty: a held zoom's change over dt seconds: the power multiplied by timesPerS for each second held in (divided out),
  // within the zoom's ends, kept to hundredths. Multiplying, not adding, makes each second look the same change at any power.
  function zoomed(power, held, dt, timesPerS, lo, hi) {
    if (!held || !(dt > 0)) return power;
    const next = Math.min(hi, Math.max(lo, power * Math.pow(timesPerS, held * dt)));
    return Math.round(next * 100) / 100;
  }

  return { zoomed, ZOOM_IN_BACK, ZOOM_OUT_BACK, stepSelect, stepRange, B, DEAD, PULL, LET_GO, REPEAT_FIRST_MS, REPEAT_FACTOR, REPEAT_MIN_MS, pick, reader, list };
}));
