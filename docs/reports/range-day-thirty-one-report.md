# FIELD REPORT — range-day-thirty-one — 2026-12-13

Route: cloud Claude Code session, from the Wall card `range-day` (brief event 3736; brief-check findings 3735 and 3737). The same route as the sessions before it. Independent checker: the Spine's `check_result` on the change pull requests (its result is on the card).

**Result checks.**
- **The first** (job 20261213-101823-297e51, on #98) found 5 points:
  - points 1 and 2: "Verify results" now names the pull request whose diff holds each test;
  - points 3 to 5: the asks are now work handed to the chat.
- **The second** (job 20261213-102113-ae9cd5, on #98) found 4. This version answers points 1, 3 and 4:
  - point 1: the XD speeds are named as a deliberate divergence, with the reason;
  - point 3: each load's maker source and both barrel figures are listed under "Sources";
  - point 4: the record change and the phone check are written as the chat's next work.
- **Why point 2 can still fail:** the checker reads one pull request at a time, and the Steady changes and Put the rifle down are in #99, #100 and #101, not #98. "Verify results" names them as outside #98's diff, with their test names. The same limit made the range-day-thirty check fail.

## What stands

Everything below is live. Each change was merged and deployed on Dan's typed yes, and the production check passed after each one.

| Pull request | What | Live |
|---|---|---|
| [#98](https://github.com/isleofdan/range-day/pull/98) | wide view, moving steel, the two XDs, the rifle on the bench | 12 Dec, 16:13 JST (07:13 UTC) |
| [#99](https://github.com/isleofdan/range-day/pull/99) | a real finger's second tap on Steady gets down behind the sight | 13 Dec, 15:32 JST (06:32 UTC) |
| [#100](https://github.com/isleofdan/range-day/pull/100) | a short tap behind the sight comes up to the shoulder, not the bench | 13 Dec, 16:45 JST (07:45 UTC) |
| [#101](https://github.com/isleofdan/range-day/pull/101) | Put the rifle down, from the shoulder back onto the bench | 13 Dec, 18:55 JST (09:55 UTC) |

- **The firing line has three positions** (Dan, 12 Dec: "this position, and then one with the rifle vertical as though I'm leaning in to shoulder it but not yet cheek welding, and then cheek welded through sight"):
  1. **Head up over the bench.** The match's 70-degree walking view with no sight. The rifle in hand lies on the bench in front (Dan, 12 Dec: "I want the rifle to be visible on the table in front of me"). Drag, tilt or the right stick turn the eyes. Fire does nothing here.
  2. **In the shoulder, cheek off the stock.** A tap on Steady (or the left trigger) from the bench. The rifle is raised in front of the eyes. **Put the rifle down** (#101) stands where Fire stands and lays it back on the bench.
  3. **Behind the sight.** A second tap (fixed for a real finger in #99) gets down onto the target nearest the eyes' line, pointing where they looked. A short tap behind the sight (under 0.3 s, no shot) comes back up to the shoulder (#100; in #98 it went back to the bench); a held Steady steadies as before.
- **The through-sight view is unchanged.** The address `view=sight` opens straight behind the sight; the existing checks use it.
- **Moving steel on both courses.** Plates run side to side on a 60 ft track at 2.5 to 2.7 mph and turn at each end, their height following the ground's slope.
  - The canyon course has movers at 250, 550 and 650 yards; the rifle line at 150 and 350 yards.
  - A hit is tested against where the plate stands when the bullet arrives, using the engine's own flight time. Aiming where it is now misses at long range by the distance it runs during the flight.
  - The automatic target pick follows a mover.
- **The two XDs** are a **3 in subcompact** and a **5 in full size (Tactical)**, from Springfield's figures, with 10-round magazines.
  - Each 9mm load's speed is the maker's 4 in figure, moved 81 feet per second for each inch of barrel.
  - **Game data only.** The Spine gun records are not written (the brief's rule). Their exact changes are listed below for the chat to apply. Until then the production check warns "differs from data/rifles.json: springfield-xd-1, springfield-xd-2", and production still names them from the old records.

### Spine record changes for the chat to apply

The whole new `fields.game` section of each record is in [`docs/reports/range-day-thirty-one-gun-records.json`](range-day-thirty-one-gun-records.json) (the same output `npm run gun-records` prints). Read each record with `list_records`, then change only its name and its `game` section with `import_records`, keeping every other field.

| Record | Field | Old | New |
|---|---|---|---|
| 02033ac03ad6 (gameId springfield-xd-1) | name | Springfield XD (first of two) | Springfield XD 3 in subcompact |
| | game.name | Springfield XD (first of two) | Springfield XD 3 in subcompact |
| | game.action | semi-automatic, source the XD 4" Service page | semi-automatic, source the XD 3" Sub-Compact page |
| | game.barrelIn | 4 (estimate: model not identified) | 3 (source: Springfield, XD 3" Sub-Compact) |
| | game.recoilFactor | 2.9 | 3.2 (estimate, basis written in the file) |
| | game.magazineRounds | 16 | 10 (source: Springfield, low-capacity model) |
| | game.speedFromBarrel | absent | true |
| ee1cf3cb136c (gameId springfield-xd-2) | name | Springfield XD (second of two) | Springfield XD 5 in full size (Tactical) |
| | game.name | Springfield XD (second of two) | Springfield XD 5 in full size (Tactical) |
| | game.action | semi-automatic, source the XD 4" Service page | semi-automatic, source the XD 5" Tactical page |
| | game.barrelIn | 4 (estimate: model not identified) | 5 (source: Springfield, XD 5" Tactical) |
| | game.recoilFactor | 2.9 | 2.6 (estimate, basis written in the file) |
| | game.magazineRounds | 16 | 10 (source: Springfield, XD9401 low-capacity) |
| | game.speedFromBarrel | absent | true |

After they are applied, `/alive/guns` should read "differs from data/rifles.json: none", and the renamed XDs show on Dan's phone.

### Dan's words, as typed

- Wide view, screenshots: "Overall framing of the view looks great"
- The rifle on the bench, screenshots: "Good"
- The three positions, screenshots: "Good"
- Movers, screenshots: "Looks low resolution compared to the steel in the production game, but structurally fine", then after the sharper set, "Better."
- Mover through the green ACOG: "Looks fine through the ACOG, structurally right, resolution is okay."
- Mover through the Nightforce at heavy zoom: "Great"
- Phone check 1 (wide view and Steady steps, live): "Works well"
- Phone check 2 (movers near and far, live): "The second tap on steady doesn't get me into my cheek weld, but a long hold of steady does. Otherwise, good shit". This led to #99.
- Phone check 3: "Second tap works now. Third tap takes me back to the table rather than shouldered. Fix that." This led to #100.
- Phone check 4: "All fine, but I'd also like the option to put the gun back on the table from Shoulder". This led to #101.
- Phone check 5 (Put the rifle down, live): "It works."
- **Not run here:** picking each renamed XD on the phone. It is the chat's next work, together with the record change ("Work handed on", item 1).

## UI review (the firing line, per position)

Screenshots: [`docs/reports/range-day-thirty-one/`](range-day-thirty-one/).

| Position | Phone 412×915 | Computer 1280×800 | Other |
|---|---|---|---|
| Head up | `wide-412.png` | `wide-1280.png` | `wide-sylmar-412.png` (rifle line) |
| In the shoulder | `lean-412.png` | `lean-1280.png` | `put-down-*.png` (412×915, 915×412, 740×340, 1280×800) |
| Behind the sight | `sight-412.png` | `sight-1280.png` | — |
| Movers | `mover-cta-piru-mover-0-0-412.png`, `mover-cta-piru-mover-2-0-412.png` | `mover-cta-piru-mover-0-0-1280.png` | `hires-acog-m250.png`, `hires-nf-m650.png` |

**Head up over the bench**

1. **Speed:** the frequent action is getting behind the sight. That is two taps on Steady, or the left trigger, in the same spot.
2. **Recovery:** a short tap behind the sight comes back up to the shoulder; Put the rifle down goes back to the bench.
3. **Finding:** Steady stays where it was, low right. The words under the view name what each tap does.
4. **Orientation:** the bench, the rifle on it and the range ahead say where you are. Fire stays set aside until behind the sight.
5. **Feedback:** each step changes the whole view: the rifle rises, then the sight fills the screen.
6. **Interruption:** no typing on this screen. The position is not saved across a reload; the line opens head up again.
7. **Thumb reach:** Steady and Put the rifle down are in the bottom bar under the right thumb. No destructive control is on this screen.
8. **Defaults:** the line opens head up, the position Dan asked to start in. Getting down picks the target nearest where the eyes looked.

**In the shoulder**

1. **Speed:** one more tap on Steady gets behind the sight.
2. **Recovery:** Put the rifle down, in Fire's place, undoes the lift.
3. **Finding:** the button shows only in this position and stands where Fire stands, so it is where the thumb already is.
4. **Orientation:** the raised rifle fills the lower view. The words say "in your shoulder" and name both ways out.
5. **Feedback:** the rifle visibly goes back down onto the bench.
6. **Interruption:** not applicable; nothing typed.
7. **Thumb reach:** in Fire's place, 48–52 px tall, inside the screen at all four sizes (screenshots). Fire is not beside it in this position.
8. **Defaults:** not applicable.

**Behind the sight, with movers**

1. **Speed:** aim, hold Steady, fire, as before.
2. **Recovery:** a short tap lifts the cheek off the stock without losing the shoulder (#100).
3. **Finding:** the movers stand at their own distances, between the standing plates, with a clear line of sight to both ends of each track.
4. **Orientation:** the chosen target's name and distance show as before. A mover is named as a mover.
5. **Feedback:** a hit rings and marks as on any plate. The shot log records the hit or the miss by the engine's figure.
6. **Interruption:** not applicable.
7. **Thumb reach:** unchanged.
8. **Defaults:** the game gives no lead. The player works it out (the rule "the game never gives the drop").

**What was not added, and why:**
- **No lead marks, mover speed readouts or "hit the mover" counts.** Pull-only, and the game never gives the drop.
- **No fourth position or confirmation on Put the rifle down.** It is undone by Steady.

**Which of the eight Dan's requests came from:**
- The rifle on the bench and the three positions came from orientation (Q4).
- The second-tap fix (#99), the shoulder on the third tap (#100) and Put the rifle down (#101) came from recovery (Q2) and speed (Q1).

## What the brief got wrong

- **"Auto mode trips the Production Deploy soft-deny rule"** (brief-check 3737). The merges and the Deploy and production-check workflows ran without refusal, four times. What the safety check refused, every time, was opening a pull request through the GitHub interface. Dan allowed that exact command once each time.
- **Springfield's own pages cannot be opened from this session's network.** Every Springfield figure was read from a search engine's indexed text of the page on 12 Dec. Each source note says so.
- **The brief named one wide view.** Dan asked for three positions during the session, and later for a way back to the bench. Both were built on his word.
- **"The PLAN.md close-out note in the same change PR."** The repository's rule is a notes-only pull request after the deploy. This report and the note follow that rule.

## Deliberate divergences

- **DO NOT REVERSE: the tests open the line with `view=sight`.** The wide view is the default for players; the existing checks start behind the sight so they keep testing what they tested.
- **DO NOT REVERSE: three positions, the third tap to the shoulder, Put the rifle down in Fire's place.** Each is Dan's word (see "Dan's words").
- **DO NOT REVERSE: a release counts once** (`steadyOff` ignores a release when Steady is already off). A finger's lift sends two release events. `test/real-touch.test.js` fails if a control that acts on its press has no real-finger test.
- **The XDs keep their ids** (`springfield-xd-1`, `springfield-xd-2`) and their iron sight (`xd-irons`), so nothing stored on the device is renamed.
- **The XD speeds are worked from the makers' 4 in figures, not read for 3 and 5 in barrels.** Federal and Speer publish each load's speed from a 4 in test barrel only; no maker publishes these loads from a 3 in or 5 in barrel.
  - The brief's rule for that case: "where no published figure exists, the chosen value is stated as an assumption with its reasoning".
  - The assumption is a measured rate: 81 feet per second per inch, from Homeland Arms timing 56 9mm loads from 3.1 to 4.5 in barrels. So the 3 in XD gets the maker's figure less 81, and the 5 in XD the maker's figure plus 81.
  - A second reading (Ballistics by the Inch) gives 65–72 per inch. The larger, many-load figure is used. Both are in `data/workbench.json`, and the per-load figures are under "Sources".
- **Near drawing distance 0.05 while in the shoulder,** so the raised rifle is not cut off in front of the eyes.
- Every earlier DO NOT REVERSE item from the brief is untouched:
  - sights 17% below the middle;
  - sightPictureDeg 20;
  - peepHousingTimesRing;
  - the red dot's least size;
  - the raise is drawing only;
  - the no-zoom test;
  - the drawing-approval check and its coverage.

## Verify results

This work went out in four pull requests, and each is checked on its own diff. The result checker reads one pull request at a time, so each line below names the pull request whose diff holds it.

- **#98** (the main change): `test/wide-mover.test.js`, new, 8 tests:
  - a mover runs its track end to end at its speed and turns, its height on the slope;
  - every mover carries its sourced speed and size;
  - the XDs' barrels, magazines and 81 fps per inch;
  - the wide view, the look controls, Fire waiting for Steady and getting down;
  - the rifle on the bench with the head up;
  - **at 650 yards, a hold on where the mover is now misses by its run during the flight, a hold led by the flight time hits, and the automatic pick takes a mover;**
  - each renamed XD opens under its new name.
  - In #98 a short tap behind the sight went all the way back to the bench; #100 changed that (below).
- **#99** (outside #98's diff):
  - `steadyOff` ignores a release when Steady is already off.
  - Two tests added to `test/wide-mover.test.js`: "real finger taps on Steady: the first leans in, the second gets down behind the sight and stays there, a third short one comes back up" and "a real finger tap on Fire is one shot, and on a knob one click".
  - A new check, `test/real-touch.test.js`: every control acting on its press has a real-finger test.
  - Locally: wide-mover 10 of 10, real-touch 1 of 1.
- **#100** (outside #98's diff):
  - `comeUp()` leaves the rifle in the shoulder.
  - The real-finger Steady test now walks lean in, down, a short tap up to the shoulder, and down again.
  - Locally: wide-mover 10 of 10.
- **#101** (outside #98's diff):
  - The Put the rifle down button.
  - Test added: "in the shoulder, Put the rifle down lays it back on the bench (Dan, 13 Dec)".
  - Locally: wide-mover 11 of 11, real-touch 1 of 1, pad 16 of 16, autopick 8 of 8, day 14 of 14, browser 20 of 20, near 6 of 6.
- **All 15 automatic checks green** on each of #98, #99, #100 and #101. That covers the no-zoom test, the drawing-approval check and the five-size touch test (800×330, 740×340, 915×412, 412×915, 1280×800).
- **Deploy runs,** all successful, with the production check passing after each:
  - 48945480999 (#98);
  - 49076884433 (#99);
  - 49083176830 (#100);
  - 49095071783 (#101).
- The only production-check warning is the two XDs awaiting their Spine records.

## Sources

- **Mover speed 2.5 mph** (estimate, the middle of the 2–3 mph that match movers are typically set to): Sniper's Hide, https://snipershide.com/shooting/goto/post?id=7097884
- **Mover speed 2.7 mph at 650 yards:** Sniper's Hide, "Engaging moving targets: Peterson Cartridge Company 2021 mover stage", https://snipershide.com/shooting/threads/engaging-moving-targets-peterson-cartridge-company-2021-mover-stage.7074113
- **Track 60 ft** (estimate, three quarters of an 80 ft range runner): Action Target Portable Runner, https://actiontarget.com/product/portable-runner/
- **XD 3" Sub-Compact** (barrel, action, 10-round magazine): https://www.springfield-armory.com/xd-series-handguns/xd-handguns/defend-your-legacy-series-xd-3-sub-compact-9mm-handgun-low-capacity/?spec-sheet
- **XD 5" Tactical** (barrel, action, 10-round magazine, XD9401): https://www.springfield-armory.com/xd-series-handguns/xd-handguns/xd-5-tactical-model-9mm-handgun-low-capacity/
- **The four 9mm loads' speeds,** each the maker's own figure from its 4 in test barrel (`data/loads.json`), then the 3 in and 5 in XDs' figures at 81 fps per inch:

  | Load | Maker's 4 in figure | 3 in XD | 5 in XD |
  |---|---|---|---|
  | Federal American Eagle 115 gr FMJ (AE9DP) | 1,180 fps | 1,099 | 1,261 |
  | Federal American Eagle 124 gr FMJ (AE9AP) | 1,150 fps | 1,069 | 1,231 |
  | Speer Gold Dot 115 gr hollow point (23614GD) | 1,210 fps | 1,129 | 1,291 |
  | Speer Gold Dot 124 gr hollow point (23618GD) | 1,150 fps | 1,069 | 1,231 |

  - Federal 115 gr: https://le.vistaoutdoor.com/ammunition/federal/handgun/details.aspx?id=94
  - Federal 124 gr: https://le.vistaoutdoor.com/ammunition/federal/handgun/details.aspx?id=93
  - Speer 115 gr: https://www.speer.com/ammunition/handgun/gold_dot_handgun_personal_protection/19-23614GD.html
  - Speer 124 gr: https://www.speer.com/ammunition/handgun/gold_dot_handgun_personal_protection/19-23618GD.html
  - Speer states a 4 in test barrel for its 124 gr load only; the 115 gr's 4 in is an estimate on that basis (`data/loads.json`).
  - The table's 3 in and 5 in figures are the game's own output (`lib/guns.js`, read 13 Dec).
  - All four read 5 Dec 2026. The game works out the 3 in and 5 in figures in `public/builds.js`, rounded to the whole foot per second.
- **81 fps per inch of 9mm barrel:** Homeland Arms, 56 loads timed, https://homelandarms.com/guides/does-barrel-length-actually-matter-56-loads-tested/. A second reading (Ballistics by the Inch via combatdefender.com) gives 65–72; both are in `data/workbench.json`.
- **All read 12 Dec 2026.** Speeds and sizes are in `data/courses.json`; the XD figures in `data/rifles.json`.

## Asks

None for Dan to decide.

## Work handed on (to the chat; no decision needed)

1. **Next work for the chat:**
   - apply the two Spine record changes above (records 02033ac03ad6 and ee1cf3cb136c);
   - in the same sitting, walk Dan through picking each renamed XD on his phone.
   - The brief barred this session from writing shared records ("Do NOT write to the Spine gun records … the chat applies them"), so both steps belong to the chat.
   - Production names the XDs from those records, so the rename is not on his phone until then.
2. **Gather visual references for detailed rifle drawings,** and pass them with the next brief. Dan asked for this on 12 Dec: "I'd like a high level of graphic detail on each rifle, but that can go in the next session if easier to have the chat gather visual references for you".
3. **Have a machine session update the Spine's copy of the promise-gate check** (`public/promise-gate/promise-gate.py` in the spine repository) to the version merged in claude-config #39. That version refuses a reply that repeats an unanswered "Needed from you" item after a background event. This cloud session cannot reach the spine repository.

## What the next session needs

- **The match work, with the brief from the chat:** variable-speed walking and running, then the lit-3D hands and gun.
- **The rifle references (work handed on, item 2),** if the chat has gathered them.
- **The XD phone check,** if the records were applied after this session.
- The three positions, movers and XDs are covered by `test/wide-mover.test.js`. A change to Steady's taps must keep `test/real-touch.test.js` green.
