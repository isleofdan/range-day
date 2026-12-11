# FIELD REPORT — range-day-thirty — 2026-12-11

**Result check failed twice.** Job 20261211-161216-336d9e (on #95) found 8 points; this report answers them. Job 20261211-161639-173c3c (on #96) found 5. The reasons it still fails:
- the checker reads one pull request at a time, and this work was split over two (#95: the controller check page, stick aiming, held zoom and the pistol drawings; #96: the new button layout). Its points 1, 2 and 4 name parts that are in #95's diff, not #96's;
- the left back button was never pressed alone on the controller check page, so its output can't be quoted (points 1 and 5). It is a phone check for later, under "What the next session needs".

Route: cloud Claude Code session, the same route as the sessions before it (Dan ruled the Linux machine out for Range Day). Independent checker: the Spine's `check_result` on #95 and on #96 (results in the first lines).

## What stands

- **Live, from #95** (merged and deployed on Dan's "Yes", 11 Dec):
  - **Controller check** at `/controller`, linked from Status. It shows every button and stick the phone's browser sees, live, and the same as a text block Dan can copy.
  - **Right stick aims on the firing line.** It works beside drag and tilt. At the spotting scope it moves the scope's view; in tilt it moves the tilt's centre with the hold. The feel is the match's raised gun: the push is squared, and a full push moves about 0.86 of the view across in a second. Dan: "Aim is good."
  - **Held zoom.** Holding the zoom control changes the power steadily and stops when let go (`look.controller.zoomTimesPerS`).
  - **Why the rate is gentle:** at 1.45 a second, a 3–9x scope takes about 3 s from end to end, and the 25–125x spotting scope about 4.3 s. A hand turning a scope's power ring takes about 1 to 2 s, so a short hold makes a small change.
  - **Dan's assessment:** 1.4 was "maybe a fucking nanomicron too slow"; 1.45 got "Y".
  - **Pistol sights redrawn:** a dovetailed rear sight; the slide's back with rounded corners, lit edges and a small striker cap. Dan: "New candidate sights are good."
  - **Pistol hands as one plain dark shape** in the outline of a two-handed hold. Dan asked for "an unobtrusive blob with generally suitable contours"; on the screenshots: "Plain shape passes."
- **Live, from #96** (merged and deployed on Dan's "Yes", 11 Dec), Dan's swap after trying #95:
  - **Y and A** turn the elevation up and down; **X and B** turn the windage left and right. Held, they repeat. This applies on the firing line and the zero bench.
  - **The d-pad** zooms: hold up to zoom in, hold down to zoom out. A press flips a magnifier. Left starts and stops a pistol's shot timer.
  - **B is still Reload in the match**, and turns nothing there.
  - **Zoom slightly faster:** 1.45 times a second, up from 1.4. Dan: "maybe a fucking nanomicron too slow" at 1.4; asked if the new layout and speed felt right: "Y".
  - **Where it is:** #96's diff has the layout in `public/pad.js` (`B`: elDown 0, wdRight 1, wdLeft 2, elUp 3, zoomIn 12, zoomOut 13, timer 14, reload 1). It has the rate in `data/look.json` (`controller.zoomTimesPerS` 1.45), and the words under the view in `public/line.html` and `public/zero.html`.
  - **Proof, test by test (`test/pad.test.js`, 16 of 16 on #96):**
    - the knob controls repeat on the knobs' own timing (unit test, on the names in `B`);
    - Y/A click the elevation and X/B the windage, on the firing line and the zero bench;
    - in the match, B reloads and turns no windage;
    - held d-pad up and down zoom at the data's rate and stop at the ends; a press flips a magnifier; d-pad left starts and stops a pistol's shot timer;
    - the words under the view name every control.
- **What the phone sees from the GameSir G8+** (controller check, Dan's copied text, 11 Dec):

  ```
  pad: GameSir-G8+ (Vendor: 3537 Product: 1108)
  mapping: (none)
  buttons listed: 17, axes listed: 6
  buttons pressed (index: farthest value): 7: 1.00, 10: 1.00, 11: 1.00
  axes moved (index: least to most): 0: -1.00 to 1.00, 1: -1.00 to 1.00, 2: -1.00 to 1.00, 3: -1.00 to 1.00, 5: 0.00 to 1.00
  ```

  and with only the right back button pressed:

  ```
  buttons pressed (index: farthest value): 7: 1.00
  axes moved (index: least to most): 5: 0.00 to 1.00
  ```

  - **The right stick** is axes 2 and 3, the same channels the game reads.
  - **The right back button sends exactly what the right trigger sends** (button 7 and axis 5). The browser cannot tell it from Fire, so in the game it fires. It cannot be used for zoom. GameSir's manual says the back buttons can be given another job only in its receiver or wired mode.
  - **The left back button: unknown.** It was not pressed on its own, so what it sends is not known.
  - **The browser reports no standard layout** ("mapping: (none)"), yet the buttons the game uses land where it expects. Every earlier phone check with this controller passed.

## What the brief got wrong

- **"The two back buttons … it is not known whether the phone's browser sees them."** It does not see them as buttons of their own: the right one copies the right trigger. Held zoom on the back buttons could not be built.
- **The brief put the pistol hands and 3D work out of scope.** Dan changed that mid-session by asking for a plain shape, and passed it.
- **"Confirm the suites pass as the previous session left them."** `tests (near)` was red on main in CI at `near.test.js:290` and `:316`. Locally it passed 6 of 6, twice; on #95 and #96 it passed in CI. The cause was not found. It was not a test this session changed.

## Deliberate divergences

- **The pistol hands were redrawn**, although the brief left them out (section 8), because Dan widened the scope himself mid-session:
  - first: "Hands are still horseshit";
  - then: "An unobtrusive blob with generally suitable contours would be preferable to the current pistol hands".

  He passed the result on screenshots: "Plain shape passes." It is recorded in `docs/approvals/drawings.json`.
- **The controls moved from where the brief put them**, on Dan's word after he tried them:
  - knobs from the d-pad to Y/A/X/B;
  - zoom from Y/A to the d-pad;
  - the pistol shot timer from X to the d-pad's left. That was not asked for; it moved because X now turns the windage.
- **The drawing-approval check now covers the pistol's sights** (`drawPistolUp`), as the brief suggested. A future change to them fails the checks until Dan's words on screenshots are recorded.
- **New script, `scripts/sight-shots.mjs`:** it makes the match's gun-up screenshots, full and close, at 412×915, 800×330 and 1280×800. It signs in through the form with a random passphrase each run.
- **DO NOT REVERSE (standing):**
  - the sights 17% below the view's middle;
  - `sightPictureDeg` 20;
  - `peepHousingTimesRing`;
  - the red dot's least size;
  - the raise is drawing only;
  - the no-zoom test;
  - the drawing-approval check.

  The pistol sights' position and scale were left as they were, because the first two items above fix them: the sights sit 17% below the view's middle, and the sight picture is 20 degrees across. The brief's step 4 asked for proportions and position. Only the proportions and look changed: the sights' parts against each other, the dovetail and the slide's corners.

## Verify results

- **Before any change:**
  - all passing: `pad` 12/12, `match` 7/7, `match-browser` 8/8, `tilt` 14/14, `twofinger` 2/2, `pistol` 5/5, `drawing-approval` 4/4, `data` 19/19;
  - `near` 6/6, once the 3D picture's script had been built (`npm test` builds it first; running a file on its own does not).
- **After #95:**
  - `pad` 15/15. Held zoom: 1.00 s held took 3x to 4.2x; the rate gives 4.20x. Right stick, full push for 0.66 s at 9x (a view 160 MOA across): 91.7 MOA; the rate gives 90.1. A half push gives the squared share. Drag still moves the hold. At the scope, the stick moves the scope's view. In tilt, the move is kept;
  - `server` 10/10, with `/controller` behind sign-in and installable;
  - `drawing-approval` 5/5;
  - all 15 CI checks green on #95's head (463f94c).
- **After #96:**
  - `pad` 16/16. New: X and B click the windage on the firing line; in the match, B reloads and turns no windage. Held d-pad up for 0.99 s: 3x to 4.29x, where the rate gives 4.34x;
  - all 15 CI checks green on e5c0972.
- **Deploys:**
  - #95: run 48782120880, success ("signed in: yes"). Production check run 48782483852, success ("the firing line drew, with no browser error").
  - #96: run 48818842980, success. Production check run 48819278477, success.
- **Dan's phone checks this session:**
  - controller check: the text above;
  - right-stick aiming: "Aim is good";
  - zoom speed: "a nanomicron too slow" at 1.4, then "Y" to the new layout and speed.
- **Not run on the phone:**
  - fire and hit with the red dot up;
  - the 3x magnifier still narrowing.
- **Screenshots:** `docs/reports/range-day-thirty/`:
  - pistol sights: `pistol-*`;
  - hands: `hands-blob-*`;
  - before and after, enlarged: `*-before-after-enlarged.png`.

  The controller check page is in `docs/reports/screenshots/controller-*.png`.
- **Result check:** failed twice; see the first lines.

## UI review

Three screens changed; screenshots are named under "Verify results".

**Firing line (controller):**
1. **Frequent action:** aim with the right stick, fire with the right trigger; one thumb each.
2. **Recovery:** letting go of a stick or a zoom control stops at once; a wrong click is undone by the opposite button.
3. **Finding the tool:** the help under the firing line lists every control.
4. **Orientation:** "Controller" shows in the view's corner while one is connected.
5. **Feedback:** the sight moves, the zoom figure changes to a tenth, and the knob counts change.
6. **Interruption:** nothing runs on its own.
7. **Thumb reach:** every control is on the controller.
8. **Defaults:** drag and tilt are unchanged.

**Match, gun up (pistol):**
1. Unchanged: Steady, then Fire.
2. Unchanged.
3. Unchanged.
4. The sights read as a real pistol's. The hands no longer draw the eye.
5. Unchanged.
6. Unchanged.
7. Unchanged.
8. Unchanged.

**Controller check (`/controller`):**
1. **Frequent action:** press, then copy, in one tap.
2. **Recovery:** "Start again" clears what was seen.
3. **Finding the tool:** linked from Status.
4. **Orientation:** the first lines say what to do.
5. **Feedback:** each control lights its line live.
6. **Interruption:** none.
7. **Thumb reach:** large buttons.
8. **Defaults:** "Nothing yet" before a press.

## Error analysis (Dan, 11 Dec: "Too much text. Fucking make it simple. … Don't make me fucking read to search for it. Save error analysis for later.")

- **What happened:** the reply on the back buttons, which asked Dan to try the right stick and the held zoom, ran to three paragraphs of explanation (button numbers, axes, the GameSir manual). The one thing he had to do was buried, and "held Y and A" was never said as "press and keep holding Y".
- **Mechanism that failed:** the house rules already say plain words, steps one per round, and nothing he must find in prose. They are text rules the writer applies by attention, and attention went to explaining the finding.
- **Class:** an over-long phone-step reply. It is a repeat of the "self-explaining, scannable outputs" class in Dan's preferences.
- **Fix in this session:** after his words, every reply was a short verdict line, a three-line control list and one question.
- **Prevention (ask 1):** from the second instance, the rule is an enforcer, not more text. The reply guard (the stop-hook check that already refuses replies) should also refuse a phone-step reply whose text above "Needed from you" is long. It lives in `isleofdan/claude-config`, outside this repository.

## Asks

1. **The reply guard refuses long phone-step replies?** It would refuse a reply that asks Dan to try something on his phone when the part above the reply's closing block of asks runs past about 6 lines. The change goes in the claude-config repository, by a session briefed there. Recommended: yes. Text rules have not held, and the guard already refuses other reply shapes.
   - **Dan's answer, 11 Dec:** "Yes".

## What the next session needs

- **Dan's queue for Range Day**, sequenced by the chat writing the next brief:
  - **Variable-speed walking and running in the match.** Dan, 11 Dec: "For the next session I want to add variable speed walking and running for Match. Right now it's just one slow speed." Today speed follows the stick's push up to a brisk walk, 1.6 yards a second; there is no run. The card note (event 3683) lists the open design points.
  - **The 3D build:** lit 3D pistol hands and gun, with the gun drawn and visible while walking, before Steady (card event 3670). The plain-shape hands are the stand-in until then.
  - **The firing line's pre-Steady view** (card event 3670).
  - **Moving steel.**
  - **The two XDs** renamed to a subcompact (3 in) and a full size (5 in) from Springfield's figures, in the data and the Spine gun records in one session. **10-round magazines** as the stated default (card event 3671).
- **Controller facts for any controller work:**
  - The right back button copies the right trigger. What the left one sends is unknown (not pressed alone).
  - Today's layout:
    - triggers: Fire and Steady;
    - bumpers: target;
    - Y/A/X/B: the knobs;
    - d-pad: zoom and the timer;
    - sticks: walk and aim;
    - B: the match's reload.
- **Phone checks still to run:**
  - fire and hit with the red dot up;
  - the 3x magnifier still narrowing;
  - the left back button pressed alone on the controller check page.
- **Setup:** the environment's setup script still fails because `claude-config` is not in the environment's repository list. This session attached it by hand; running its install by hand was refused by the session's safety check. The script is right; the environment needs the repository added in its settings.
- **Locally**, Playwright 1.56.1 expects a browser folder that this container does not have. A link to the installed one let the browser tests run. CI is unaffected.
