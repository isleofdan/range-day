# FIELD REPORT — range-day-thirty-four — 2026-12-15

Route: cloud Claude Code session (claude.ai, environment kind anthropic_cloud), from the Wall card `range-day` (brief "START HERE — range-day-thirty-four", event of 14 Dec 13:13 UTC). Permission mode: auto. Builder: this session. Independent checker: the Spine result checker (check_result), reading change pull request #107. The fix that followed Dan's phone check is #108 (https://github.com/isleofdan/range-day/pull/108); its diff lines and test output are in Verify results, item 8.

## What stands

- **Zero bench held sideways (step 1).** When the phone is held sideways, one screen holds the whole zeroing cycle with no scrolling:
  - the target paper in the middle, as large as the height allows;
  - the distance, the group box and the supply line on the left;
  - the two sight knobs on the right, each a 2×2 block (coarse turns on top, one click below), with 44-pixel buttons;
  - Fire at the bottom right.

  It uses the same test the firing line uses (sideways and no more than 560 pixels tall). Upright is unchanged. Dan on the screenshots: "It's good". On his phone: "Good".
- **Target pick (step 2), in two pull requests.**
  - **#107 (the change the brief's step 4 merged):** an aim on a target's silhouette always picks that target, and where silhouettes overlap the nearer one wins. Off every silhouette, among the targets whose widened area holds the aim (grown by a quarter of its size, at least 0.5 minute of angle), the one with the nearest edge wins after half a second. The chosen target keeps the pick while the aim stays in its own widened area. Dan's phone check then failed: "Very inconsistent … Reliably picking up with a strong magnification, harder with, say, an ACOG".
  - **#108 (the fix after that check):** the widened area is also at least 8 screen pixels (`AUTO_GROW_PX`). Through a low-power sight a far plate is under 2 pixels wide, so a fingertip's aim could never land on it before. A chosen target now keeps the pick only while no other is nearer by more than 3 screen pixels (`AUTO_KEEP_PX`), so the pick does not flap at a midpoint. Proof: Verify results, item 8. Dan after #108: "Works now with the ACOG. Well done".
  - **Outside every target's widened area** (holding over or holding for wind), the chosen target is kept. See the deliberate divergences.
- **Right stick on the controller (step 3).** A short tap gives a small nudge, a hold ramps up smoothly over 0.6 seconds, and the speed falls with magnification (power share (lowest/current)^0.5). Tilt and touch aiming are unchanged. Dan on his phone: "Great".

  Measured through the Vepr BugBuster 3-9x with a full push, in minutes of angle (about 1 inch at 100 yards):

  | Power | Tap 0.1 s, before | Tap 0.1 s, after | Hold 1 s, before | Hold 1 s, after |
  |---|---|---|---|---|
  | 3x | 43.1 | 13.3 | 376 | 272 |
  | 9x | 13.7 | 2.4 | 140 | 57 |

- **New feel figures** in `data/look.json` under `controller`: `aimStartShare` 0.3, `aimRampS` 0.6 and `aimPowerFalloff` 0.5, each an estimate with its basis.
- Merged and deployed on Dan's typed lines:
  - #107 (4d01117), live 14:38 JST (05:38 UTC);
  - #108 (8161ed5), live 18:46 JST (09:46 UTC).

## UI review (the zero bench held sideways, and the firing line's target pick and right stick)

Pictures in `docs/reports/range-day-thirty-four/`:
- the bench at 800×330, 915×412 and 412×915, fresh, with a group, with a knob turned, and with the supply box empty;
- before pictures for both sideways sizes.

1. **Speed of the frequent action:** improved sideways. Fire, the knobs and the paper are all on one screen, with no scrolling between a shot and a click.
2. **Recovery:** unchanged. Clicks are undone by the opposite click, as before.
3. **Finding the tool:** the knobs sit together on the right, each labeled, coarse above fine.
4. **Orientation:** the distance and the group show beside the paper at all times.
5. **Feedback:**
   - The target's name in the view's corner now follows the aim every time.
   - A stick tap visibly moves the crosshair a little, rather than jumping.
6. **Interruption:** not applicable. No typing.
7. **Thumb reach:** sideways, Fire and the knobs sit under the right thumb and the group box under the left. All buttons are at least 44 pixels.
8. **Defaults:** upright stays the default layout. The stick's new feel applies to everyone, with no setting.

Closing questions:
- **What was not added, and why:** no setting for the old stick feel or the old pick, because Dan passed both.
- **What a user would still miss:** a short sideways phone (under 330 pixels tall) shrinks the paper. It was tested down to 740×340 and 800×330.

## What the brief got wrong

- **Step 2 assumed the pick failed on a dead-on aim at a single target. It did not.** In still frames, every dead-on aim picked its target. The real failures were:
  1. A mover crossing in front of a plate. The pick stayed on the plate behind, which was reproduced with mover 1 (550 yd) over plate 6 (800 yd) on the canyon course.
  2. A touch aim through a low-power sight. At the ACOG's 4x a 1,000-yard plate is under 2 pixels wide, and the old margin was under 1 pixel.

  The second showed up only on Dan's phone, which is why #108 exists.
- **The checker's worry that the deploy could not run in auto mode was unfounded.** Deploy is started by hand from this session and it ran.

## Deliberate divergences

- **DO NOT REVERSE: an aim outside every target's widened area keeps the chosen target, rather than the brief's "nearest by angle" from anywhere.** This keeps range-day-twenty-six's rule for a hold off the target. A hold over or a hold for wind on a far plate puts the aim off it, often nearer to a neighboring plate. Picking the nearest from anywhere would switch the pick to that neighbor in the middle of a correct hold. The brief's "nearest by angle" applies inside the widened areas. Hysteresis is the half-second dwell plus the 3-pixel hold. Dan's phone check passed with this behavior.
- **DO NOT REVERSE: a target's margin is at least 8 screen pixels** (`AUTO_GROW_PX`), whatever the power. Without it, touch aiming at low power cannot pick far plates. `test/deadon.test.js` (the fingertip test) fails without it.
- **DO NOT REVERSE: on a silhouette, the silhouette wins over the target already chosen, and the nearer target wins where two overlap.**
- **DO NOT REVERSE: the stick's power share uses the scope's lowest power.** When the power cannot be changed it is 1, so iron sights and fixed scopes feel as before.
- **The two test doors are for the browser tests only.**
  - `pickAt(up, right)` sets the aim and runs the pick.
  - `advanceClock(s)` moves the dwell clock forward.
- **Two pull requests for one session.** #108 followed Dan's failed phone check, and each was merged and deployed on its own typed line.

## Verify results

1. **Full suite.** Locally, `npm test` passed 312 of 312 on #107's code, with every browser suite run.
2. **Automatic checks.** All 15 passed on #107 and all 15 on #108.
3. **The pick after the touch fix.** The autopick and match-browser suites passed 16 of 16. `test/deadon.test.js` covers:
   - 700 dead-center and 4,200 off-center aims;
   - 60 live picks (slowest about 540 ms);
   - the mover-over-plate crossing;
   - 3,900 fingertip aims through the ACOG and the BugBuster at 3x and 9x, on both courses.

   The old code fails both the crossing test and the fingertip test.
4. **The stick.** `test/pad.test.js` checks that:
   - a tap moves less than before at both powers;
   - a second tap starts slow again;
   - a hold crosses at least a quarter of the view;
   - at 9x a tap moves less than at 3x, and less than half of what it did before.
5. **The bench.** `test/bench.test.js` and `test/bench-reach.js` run at 412×915, 915×412, 830×412, 762×378, 800×330 and 740×340. They check that every control is reachable with no scrolling, that nothing shifts, and that buttons are 44 pixels.
6. **Deploys.** Both runs passed every printed check:
   - Deploy run 49472437415, for 4d01117;
   - Deploy run 49510918635, for 8161ed5.

   Each showed the alive line with its commit, sign-in through the form, the picture file, `/alive/guns` "differs from data/rifles.json: none", and the crash test.
7. **Dan's phone checks.**
   - The bench sideways: "Good".
   - The target pick by touch through the ACOG: "Works now with the ACOG. Well done".
   - The right stick: "Great".

8. **#108's change, shown.** #108 (8161ed5, https://github.com/isleofdan/range-day/pull/108) changed `public/line.js` and `test/deadon.test.js` only. The lines in its diff that make both claims:

   ```
   -  const AUTO_DWELL_S = 0.5, AUTO_GROW = 0.25, AUTO_GROW_MIN_MOA = 0.5;
   +  const AUTO_DWELL_S = 0.5, AUTO_GROW = 0.25, AUTO_GROW_MIN_MOA = 0.5, AUTO_GROW_PX = 8, AUTO_KEEP_PX = 3;
   +    const least = Math.max(AUTO_GROW_MIN_MOA, AUTO_GROW_PX / pxPerMoa());
   +      if (mine.grown && mine.edge <= bestD + AUTO_KEEP_PX / pxPerMoa()) return target;
   ```

   `node --test test/deadon.test.js`, run on main after #108 (15 Dec), gave:

   ```
   ok 1 - range-day-thirty-four step 2: on both courses, for every target, at the lowest and highest power of a sight that fits, an aim dead-center on the target picks it, whichever target is chosen; so does an aim anywhere on its silhouette (at 45% of its half-sizes from the center)
   ok 2 - range-day-thirty-four step 2: live, through the line's own frame loop with the aim's wander: on both courses, for every target, at the lowest and highest power, the aim held dead-center on a target makes it the chosen target within the dwell and a few frames
   ok 3 - range-day-thirty-four step 2: where the canyon's 550-yard mover crosses in front of the 800-yard plate, a dead-on aim at either picks it whichever was chosen, the aim where both silhouettes overlap picks the mover in front; in the gap between them the chosen one keeps the pick, so it does not flap
   ok 4 - range-day-thirty-four step 2, after Dan's phone check ("harder with, say, an ACOG", aiming by touch): through the 4x ACOG and the 3-9x scope at both ends, on both courses, an aim 4 screen pixels off any target's edge (a fingertip's miss) picks that target whenever it is the nearest target by angle, whichever target is chosen
   # tests 4
   # pass 4
   # fail 0
   ```

   Test 4 is the 8-pixel margin's proof: an aim 4 pixels off the edge of a plate that is under 2 pixels wide is outside the old 0.5-minute margin. Test 3's "in the gap … does not flap" is the hold's.

## Asks

None. Each step was proven on Dan's phone and needs no decision.

## What the next session needs

- **Environment.** This container's Playwright looks for browser build 1194, but the browser here is 1243. Link the 1194 paths to the 1243 binaries before the browser suites can run.
- **Running the suite.** The full `npm test` takes longer than a foreground command allows here, so run it in the background.
- **Branches.** After a squash merge, start a fresh branch off main. Force-pushing the old branch is refused.
- **Outside this repository:** claude-config #40 (merged) stops the reply checker from making a session rewrite a reply Dan has already seen. The Spine's served copy of that checker was not updated, which is out of this session's reach.
- **Work:** the queue from the chat (match walking and running, then lit-3D hands and gun).

## Closing message to Dan

Everything from this session is live and passed on your phone: the zero bench fits sideways, aiming at a plate picks it (including by touch through the ACOG), and the right stick now nudges on a tap and speeds up on a hold. Nothing needs a decision.
