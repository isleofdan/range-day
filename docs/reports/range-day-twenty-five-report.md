# range-day-twenty-five: field report

Cloud session, from the Wall card `range-day` (brief event 3420), 6–7 Dec 2026. The firing line and the zero bench
playable with a game controller (Dan's GameSir G8 Plus), added to touch and tilt.

Change: pull request #81, https://github.com/isleofdan/range-day/pull/81, merged as c3b5c44 on Dan's line "yes, merge and
deploy range-day-twenty-five", deployed by the Deploy workflow (run 47639835068) at 19:43 JST 6 Dec (10:43 UTC).

## What stands

- `public/pad.js`: reads the controller through the browser's standard gamepad interface, polled once a frame on the line's
  own frame loop; no added library. Every action calls the same function its on-screen control calls.
- The buttons:
  - right trigger: Fire, one shot per squeeze (past half its travel; must come back under three tenths before the next)
  - left trigger: Steady while held
  - right / left bumper: next / previous target (at the bench, the paper's distance)
  - d-pad: the sight's knobs, up/down elevation, left/right windage, repeating while held on the knobs' own timing
    (400 ms, then each wait 0.75 of the last, never under 30 ms)
  - Y / A: zoom in / out (the spotting scope's zoom at the scope; otherwise the sight's zoom or magnifier)
  - X: start / stop a pistol's shot timer
  - B: left free
- "Controller" shows in the view's top-left corner while one is connected. The button list is in the line's description
  (tap the short line at the top) and on the zero bench, under the click help.
- The firing line on a sideways phone is not laid out for it (see "What the next session needs").

## What the brief got wrong

1. It did not say the controller holds the phone sideways. The G8 Plus clips the phone in landscape; the firing line is
   laid out for an upright phone. At 915×412 the fixed Steady/Fire bar covers the bottom of the view, the view is about a
   third of the width, and the knobs sit about 100 px below the screen (`sideways-line-915.png`). Dan raised it mid-session
   and chose to leave it to its own session.
2. "Walk Dan through the result" was placed before the merge. Nothing is visible to him until the deploy, so the walkthrough
   belongs after it; the session first ran it before, with screenshots, which was wrong (see Deliberate divergences 5).

## Deliberate divergences

1. **The zero bench has its own small poll loop**, started when a controller connects; the bench has no frame loop to hang it
   on. DO NOT REVERSE without giving the bench a frame loop.
2. **B is left free.** On Android a controller's B can act as the system's Back, which would leave the firing line. Untested.
3. **Zoom and timer buttons do nothing at the spotting scope where the screen shows no such control**, as on screen.
4. **Two screenshot-script fixes** (`scripts/screenshots.mjs`): Fire is pressed by a pointer-down event and "Show the
   conditions" set by its change event, because Playwright's click and check stalled 30 s at 1280 px in the Full picture
   (the same stall was on main's run of 6aab2a3).
5. **The walkthrough ran after the deploy, not before.** The first attempt showed Dan screenshots of unshipped work with
   "reply next"; Dan stopped it. A turn check now refuses that (isleofdan/claude-config branch `ccr-2070d764-vnva91`,
   commit a95411e, check `walkthrough_not_live`; Taste `31tmwtnhcwdahnimejx6`).

## Verify results

- Tests: `test/pad.test.js`, 11 tests (a made-up pad answered through the browser's own pad list): all pass. Non-browser suite
  117 pass; all 16 browser files pass (140 tests), touch and tilt unchanged with no controller. CI on the merged head: all
  16 jobs green (one re-run of `tests (near)`, which failed once on the picture-placement check and passed on re-run, Dan's
  yes; it had passed on the previous commit and locally).
- Frame time at 412 px (`scripts/frame-pairs.mjs`, before vs after, budget +25%): rifle Full 233.3 vs 233.4 ms, Light 83.4
  vs 83.4, Plain 16.7 vs 16.7; pistol Full 216.7 vs 216.8, Light 83.4 vs 91.7, Plain 16.7 vs 16.7. No change beyond noise.
- Deploy: signed in through the sign-in form; `/alive/guns` "18 records, 18 in the game … differs from data/rifles.json:
  none".
- Dan on his phone with the GameSir, after the deploy, 7 Dec 2026:
  - "Controller" in the corner: yes
  - left trigger held + right trigger once: one shot fired, Steady on
  - right bumper: target changed; d-pad up ×3: elevation up three clicks
  - scoped rifle, Y twice then A once: zoomed in two steps, back out one
  - pistol, X then right trigger: timer started and recorded the shot
- Screenshots (this folder, `range-day-twenty-five/`): `pad-line-412`, `pad-line-1280`, `pad-line-tilt-412`,
  `pad-mapping-412`, `pad-pistol-timer-412`, `pad-zero-412`, `pad-zero-mapping-412`, `sideways-line-915`. Gap: the
  1280 px shots of the tilt, mapping, timer and bench states were not taken (the screenshot script stalled at 1280 in the
  tilt state); the CI screenshot shards cover those screens at both sizes without a controller.

## UI review

- Firing line: the only new element is the small "Controller" label, top-left of the view, shown only while a pad is
  connected; it moves the pistol timer readout down 28 px so they do not overlap. Plain words; nothing pushed at Dan.
- Line description and zero bench: one paragraph "With a game controller" listing the buttons in plain words.
- Sideways phone: not reviewed as usable; known gap above.

## Asks

1. The sideways layout for playing with the controller: its own session? Recommended: yes, next, with the measurements above
   as its starting point.
2. Add the turn check that refuses walkthroughs of unshipped work to the shared settings (a draft pull request in
   isleofdan/claude-config)? Recommended: yes.

## What the next session needs

- The firing line laid out for a sideways phone (915×412 and similar): Steady and Fire beside the view rather than under it,
  the knobs on screen, the view as large as the height allows. Proven with screenshots at 915×412 and the two usual sizes.
- Whether B can be used (test Back on Dan's phone) if a button is wanted for something.
- Dan's direction on the card (event 3422, 6 Dec 2026), queued after this report: the firing line picks the target the
  sight settles on, on its own. The bumpers stay as the manual override this session built.
- The result checker on agent-machine-dan fails its sign-in (401); see the card.

## Closing message to Dan

Done. The GameSir now plays Range Day: triggers fire and steady, bumpers change targets, the d-pad turns the knobs, Y and A
zoom, X runs a pistol's timer. You checked each on your phone. Touch and tilt work as before. The one thing still missing is
a layout for the phone held sideways in the controller; that is the next session.
