# FIELD REPORT — range-day-twenty-six — 9 Dec 2026

**The independent check could not run.** All three result-check runs on 9 Dec 2026 (jobs 20261209-061431-c85e8c, 20261209-061532-8c532b, 20261209-061558-d56777, pull request #83, report event 3535) failed with "codex exec exited 1: workspace routing discovery unauthorized (401)": the checker's Codex sign-in on agent-machine-dan is still refused (card `codex-checker-login`). Nothing in this report was checked by it; it is not a pass.

Cloud session, from the Wall card `range-day` (brief event 3495), 7–9 Dec 2026. The firing line laid out for a phone held sideways in the GameSir controller, and the target that picks itself from where the aim settles. Three changes, each merged and deployed on Dan's own typed line:

| Change | Merged | Deploy run, finished | Live check |
|---|---|---|---|
| #83 https://github.com/isleofdan/range-day/pull/83, sideways line and the target picked by aim, on "yes, open, merge and deploy range-day-twenty-six" | fce07ab, 23:33 JST 7 Dec (14:33 UTC) | 47843324440, 23:35 JST 7 Dec (14:35 UTC) | production check passed 23:36 JST |
| #84 https://github.com/isleofdan/range-day/pull/84, sideways laid out for the controller in the hands (small Steady and Fire), on "yes, open, merge and deploy range-day-twenty-six-b" | 1cb7f37, 10:27 JST 8 Dec (01:27 UTC) | 47962802848, 10:29 JST 8 Dec (01:29 UTC) | production check 47963073029 passed: "the firing line drew, with no browser error" |
| #85 https://github.com/isleofdan/range-day/pull/85, a spent box puts Open another box in Fire's place; the aperture hides at the spotting scope, on "yes, open, merge and deploy range-day-twenty-six-c" | b0768b4, 02:51 JST 9 Dec (17:51 UTC 8 Dec) | 48123246316, 02:53 JST 9 Dec (17:53 UTC 8 Dec) | production check 48123633530 passed 02:54 JST |

## What stands

- **Held sideways** (a screen wider than tall and at most 560 px tall), the view fills the height in the middle of the screen.
  - The left column holds the rifle line, Aim, Spotting scope, the target picker, zoom and the last shot's description, with a small Steady (48 px tall) at its foot.
  - The right column holds the page's links (Range, Zero bench, Sign out) on one short line, the two knobs (each one row: one click down and up as arrows, then one minute of angle down and up, with the knob's name and setting written on its top edge), the data book's line, and a small Fire at its foot showing the rounds left inside the button.
  - The controller's triggers do Steady and Fire; the on-screen buttons stay for touch.
  - With the box spent, "Open another box" stands where Fire stood, the size of Fire, as on the zero bench.
  - The page below the view keeps to the view's width.
- **Upright (412×915) and on a computer (1280×800)** the line is unchanged (checked by image difference against `main` outside the view, in #83).
- **The target picks itself** on every rifle and pistol line, on both courses: the target whose area holds the line of sight for half a second becomes the chosen target, set through the same function the picker and the bumpers use, so the distance, the shot's record, the data book and the shot timer follow it. A target's area is its outline grown by a quarter of its size on each side, at least half a minute of angle. Sweeping across targets changes nothing; holding off every target (holding over) changes nothing. Nothing is picked at the spotting scope or in a day played back.
- **A pick by hand** (the picker or a bumper) jumps the view to that target as before and stands until the aim settles on a different one. The chosen target, and whether it came "by aim" or "picked", stands in the view's top-right corner; the shot timer's times moved one line down for it.
- **An older fault, fixed in #85:** at the spotting scope the rear-aperture button stood under the scope's zoom, visible but not touchable; it now hides with the other sight controls, upright and sideways.
- **Turning the phone mid-day** keeps the hold, the log and the day.
- The earlier notes pull request (#82) had already been merged by Dan before this session began (13:15 UTC 7 Dec); step 1 needed nothing.

## What the brief got wrong

1. **"Around 915×412" was not Dan's screen.** In the GameSir with the browser's own bars showing, Dan's usable screen is smaller; read from his screenshot it is about 800×330 (an estimate, not a measurement). The first layout (#83) was proven only at 915×412, and on his phone Steady and Fire covered the knobs and part of the view. #84 tests every gun, sight and course at 800×330, 740×340 and 915×412.
2. **It did not say Steady and Fire matter little sideways.** Dan, after #83: the buttons "can be much smaller since, in most cases, I'll be using the GameSir controller when in landscape." #84 made them 48 px.
3. **Step 1's notes pull request #82 was already merged** before the brief was written into the session (merged 13:15 UTC, brief 13:23 UTC).
4. **A state the brief did not name:** the spent box. Sideways, "Open another box" stood under Steady (Dan's screenshot, 8 Dec). The brief's verify list named no box state; the new test now opens every line fresh and with the box spent and presses each switch beside the view.

## Deliberate divergences

1. **The automatic pick moves nothing on screen.** Only the target the hold is counted from changes; the view never jumps to an auto-picked target. A hand pick still jumps the view, as before. DO NOT REVERSE without Dan's word: a jump while aiming would pull the aim off where he put it.
2. **A hand pick stands until the aim settles on a different target** (half a second inside another target's area). This is the brief's own example, chosen.
3. **Holding over, off every target, keeps the last target.** Long-range holds sit above the target; dropping the choice there would undo the pick the moment he holds for drop.
4. **The layout switch is by shape, not by "is a phone"**: wider than tall and at most 560 px tall. A short computer window gets the sideways layout too, which suits it.
5. **No library, and the grid's areas are unchanged.** A trial that moved the book's line under the knobs put it under Fire, and was reverted.

## Verify results

- **Tests, local, browser files one at a time:** rest, browser and bench groups all pass after #85. `test/autopick.test.js`:
  - the pick settles after the dwell and does not flip during a sweep;
  - a shot after the dwell records against the picked target;
  - a hand pick (picker and bumper) overrides it;
  - the timer and the data book follow the picked target;
  - every visible control on the sideways, upright and computer line can be touched at 800×330, 740×340, 915×412, 412×915 and 1280×800, fresh and with the box spent, with each switch beside the view pressed in turn (shown failing on the layout live before #85 and passing on #85).
- **CI:** all checks passed on each of #83, #84 and #85 (15 on #85).
- **Frame time at 412 px**, before and after in alternating pairs: unchanged for rifle and pistol in every picture setting. **Sideways at 915×412, measured once:** rifle Full 133.4 → 183.4 ms, Light 50.0 → 83.3, Plain 16.7 → 16.7; pistol Full 116.7 → 183.3, Light 50.0 → 83.2, Plain 16.7 → 16.7. The cause is the larger view (about 280 px → 400 px across), now the same size as upright, where these figures already held.
- **Size of the change diffs:** each under 400,000 bytes; screenshots are only in this notes pull request.
- **Environment:** `/data/home/dan/FACTS.md` absent (cloud). The setup script exited 0 but its clone of `isleofdan/claude-config` was refused, so the reply guard was installed by hand in this session.
- **Dan on his phone, after each deploy:**
  - Check 1, sideways with the controller (#84): "Generally much better", plus the spent box under Steady, fixed in #85.
  - Check 2, the spent box (#85): Dan's new date opened a fresh day with a full box, so he saw it by screenshot instead (`b-line-sideways-empty-800x330.png`).
  - Check 3, the target picked by aim: "it seems to have been working well since yesterday."

Screenshots: `docs/reports/screenshots/range-day-twenty-six/` (first layout: `line-sideways-915x412.png`, `line-sideways-before-915x412.png`, the by-aim and picked shots; final sideways layout: the `b-` files at 800×330, 740×340 and 915×412, rifle and pistol, and the spent box light and dark; upright and computer: `line-upright-412x915.png`, `line-computer-1280x800.png`).

## UI review

**Screen: the firing line, held sideways** (`b-line-sideways-800x330.png`, `b-line-sideways-empty-800x330.png`)
1. Speed of the frequent action: Fire and Steady are the controller's triggers; the small on-screen buttons sit at the bottom corners for touch.
2. Recovery: a hand pick on the wrong target is undone by settling the aim on the right one, or by the picker or a bumper.
3. Finding the tool: knobs beside the view on the right, where a thumb off the controller lands; the picker on the left; the spent box's "Open another box" where Fire was.
4. Orientation: the chosen target and "by aim"/"picked" in the view's top-right corner; the rounds left inside Fire.
5. Feedback: the corner label changes the moment the pick changes; the last shot's description stays on the left.
6. Interruption: turning the phone keeps the hold, the log and the day.
7. Thumb reach: Steady under the left thumb, Fire under the right; nothing sits under either (tested).
8. Defaults: the target follows the aim, so the common case needs no pick at all.

**Screen: the firing line, upright and computer** (`line-upright-by-aim-412x915.png`, `line-computer-1280x800.png`): unchanged except the corner label; questions 1–8 as before this session, with 4 and 8 improved by the automatic pick.

**Not added, and why:** no setting to turn the automatic pick off (the hand pick already overrides it); no moving of the view to an auto-picked target (divergence 1); no on-screen hint about the dwell; no remapping screen (out of scope).

**Dan's requests came from:** 7 (thumb reach: small Steady and Fire) and 3 (finding the tool: the box button hidden under Steady); the brief's auto pick from 8.

## Asks

1. Open and merge the notes pull request (branch `range-day-twenty-six-notes`: this report, the `PLAN.md` note and the screenshots; no code, so merging deploys nothing)? Recommended: yes. Opening it from this session was refused by the session's safety check, so it waits on Dan's yes.

## What the next session needs

- The controller's B button is still free (Android may treat it as Back); untested.
- Queued on this card, each its own build: the tactical match mode, moving or reactive steel, picture work, new guns, scopes or ammunition, shot sounds.
- Dan's screen size sideways is an estimate read from a screenshot (800×330); tests cover 740×340 to 915×412 around it.

## Closing message to Dan

The sideways firing line and the target that picks itself from your aim are live, with small Steady and Fire, and Open another box in Fire's place when the box runs out. Everything you checked passed. The independent check could not run (its sign-in on your machine is still refused).

Needed from you
1. Open and merge this session's notes (the report and screenshots; no code, nothing deploys)? yes / not yet
