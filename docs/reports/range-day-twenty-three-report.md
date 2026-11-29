# FIELD REPORT — range-day-twenty-three — 2026-11-30

Nothing on Dan's screen has changed: the work is not merged or deployed, so the live game at https://range-day-dan.fly.dev is as before. It shows once #75 is merged and deployed. Corrected a fourth time, after result check job 20261129-185256-44966a (the cloud merge path moved out of the asks). Change pull request: https://github.com/isleofdan/range-day/pull/75 (all checks green, **not merged, not deployed**). Notes pull request: https://github.com/isleofdan/range-day/pull/76.

## What stands

- **The merge was refused.** Dan typed "yes, merge and deploy range-day-twenty-three". The merge guard refused #75 because it found no recorded typed line from Dan. His line arrived while a reply was being written, so the session record holds it as a queued message. Earlier the same session, the auto-mode safety check refused writing the guard's approval record (for #73 and #74). Cause: the shipyard-methods card's note 3235. #75 stays open, and nothing was deployed.
- **The brush.**
  - Sage and chamise are clusters of rounded, lumpy leafy clumps, lit on the sun's side and dark at the foot and inside.
  - Each bush has its own tone, and a leaf fringe within 400 m.
  - Weeds are arching blade tufts: green in February, straw in September.
  - The February sage close-up measures 68,88,66 against the measured scrub 67,80,68. September: 52,60,30 against the estimated 74,79,51, seen on its shaded side. Source: `scripts/picture-states.mjs` close-ups `feb-brush-sage` and `sep-brush-sage`, median of the central pixels (x 30–70%, y 42–62%), 30 Nov 2026 at head d3c9e28; not a committed test output.
  - Full now stands 2,800 bushes (4,000 before).
- **The dirt mounds.**
  - Sloped heaps with broken outlines, clods of 3 to 15 cm on them and at their foot.
  - A clod picture and normal map averaging the data's fresh brown.
- **The mid-ground.** Local contrast at 12x on 350 and 600 m of ground rose from 2.46/2.52 to 3.86/3.75.
- **Checks.**
  - Six screenshot groups instead of four.
  - The spotting-scope tap no longer waits for a navigation.
  - One recoil wait is now 240 s.
- **Carried forward.** #73 and #74 are still open; #76 carries #73's report and plan note.

## What the brief got wrong

1. The canyon course's nearest steel plate is at 200 yards, not 100, so the fixed views use 200, 500 and 1,000.
2. "Frame budget per setting" exists as no recorded number. The working limit is range-day-eight's: no more than 25% slower, in the test browser at 412 px.
3. "Patch colors within 15%" was already unmet before this session. The "sunlit brush" patch mostly samples ground at 0.3°.
4. The cloud merge path is blocked twice over: the safety check refuses the approval record, and a mid-turn yes is not seen by the guard.
5. A cloud container needs Playwright 1.56.1 linked to the preinstalled browser before browser tests mean anything.
6. GitHub's screenshot groups were already near their 28-minute limit: 25 minutes for the slowest on #72's run.

## Deliberate divergences

- **DO NOT REVERSE:** 2,800 bushes on Full. 4,000 solid bushes broke GitHub's screenshot waits and put Full at about +25%.
- **DO NOT REVERSE:** anisotropic filtering stays off: +14% on Full, +58% on Light.
- The fixed screenshots use the Razor 6-36 at 12x and 36x on the Vepr.
- The walkthrough ran as one round, then the rest in one message, after Dan objected to the time taken.

## Verify results

- **Sharpness (412 px).** Up or equal in every state. Three 2x February readings first read up to 0.09 lower; repeated runs put both copies at the same value (2.77/2.84 each).
- **Frame time.** Full +17 to +19% (816–850 ms against 700–717 ms, alternating pairs). Light +8%.
- **Plain picture.** Frame time at 412 px: 16.7 ms before and 16.7 ms after (two alternating pairs, three runs each, all 17 ms; the screen's refresh rate), so +0%, within the limit. `scripts/midground-measure.mjs` with the Plain picture, 30 Nov 2026. Verify 8 (the Plain fallback) passes.
- **Patch colors** (difference from the photographs' medians, before → after, 412 px Full; full lists in `picture-before.txt` and `picture-after.txt` in #75):
  - February: sky +32,+13,-17 → +20,+5,-22; headwall +12,+1,+17 → +11,+1,+17; floor -28,-14,-20 → -22,-10,-8; scrub +35,+32,+8 → +35,+32,+10; plate red +16,-8,-10 → +15,-7,-9.
  - September: sky +31,+15,-17 → +29,+13,-17; dry slope -13,-1,+7 → -13,-2,+7; floor -49,-43,-28 → -44,-34,-15; scrub -2,-12,+4 → -2,-11,+5; plate red -33,-49,-48 → -34,-49,-48.
  - **Channels that moved further from the photograph** (by 1 to 5 of 255): February sky blue (-17 → -22), February scrub blue (+8 → +10), September dry slope green (-1 → -2), September scrub blue (+4 → +5), September plate red's red (-33 → -34). The Light "sunlit brush" patch moved from +23,+24,+2 to +68,+68,+38.
  - **Failed limit:** the sky, the February scrub, the September floor and the September plate red were outside 15% before and stay outside after.
- **Diff size.** #75's diff is 101,635 bytes (`git diff origin/main...range-day-twenty-three | wc -c`), 11 files.
- **Tests, run in this session one file at a time**, at #75 commit 525d205 (the mound code is unchanged since):
  - Non-browser: 105 of 105 passed.
  - Browser files passed: barrels 10/10, bench 8/8, browser 20/20, collection22 5/5, day 14/14, expansion 9/9, near 6/6 (re-run at d3c9e28), playback 5/5, scope22 7/7, sound-browser 2/2, tilt 14/14, twofinger 2/2, workbench-browser 5/5, spine-guns 7/7, scene 13/13 (run test by test).
  - Mound stand-off, verbatim: "✔ range-day-twenty-one step 2: every plate's mound stands behind the plate's back by at least stepsApart depth steps at that plate's own distance, plus the reach of the plate's swing, its nearest vertex (bumps and turn included) read from the built geometry (21034.536553ms)"; and "✔ range-day-twenty-one verify 3: through a strong scope on every plate from 700 to 1,000 yards ... no pixel of the plate's face changes with its mound drawn or hidden".
- **The Checks workflow on #75.** Run 46292755596 at head d3c9e28: https://github.com/isleofdan/range-day/actions/runs/46292755596
  - 15 of 15 jobs succeeded. "tests (near)" failed on its first attempt and passed on its single re-run.
  - Slowest jobs against the 28-minute limit: tests (scene-shots) 21 min 23 s (18:00:40–18:22:03 UTC); screenshots shard 4 of 6, 18 min 19 s; the other screenshot shards 11 min 49 s to 13 min 52 s.

## Before and after, per fixed state

The live game (left) against the final version (right), 412 px, Full, the Vepr, retaken 30 Nov 2026 at head d3c9e28. On the notes branch: https://github.com/isleofdan/range-day/tree/range-day-twenty-three-notes/docs/reports/range-day-twenty-three

- 18 pairs: February and September × irons 1x, Razor 12x, Razor 36x × the 200-, 500- and 1,000-yard plates.
- Close-ups: a sage bush and a weed per season, the floor 25 m out at 1x, and ground 350 and 600 m out at 12x.

## UI review (the firing line's view)

1. Speed of the frequent action: frames are 17 to 19% slower on Full in the test browser.
2. Recovery: unchanged.
3. Finding the tool: unchanged.
4. Orientation: the picture changed only.
5. Feedback: plate hits are unchanged.
6. Interruption: none. Page opening is about 10% slower.
7. Thumb reach: unchanged.
8. Defaults: unchanged.

## Asks

1. **Merge and deploy #75 (the canyon change)?** Recommended: yes. Dan's line is already given: "yes, merge and deploy range-day-twenty-three". Who acts: a laptop or machine session merges it on that line; this cloud session cannot. [DAN GATE]
2. **Merge #74 (the sight-list test) and #76 (these notes), and close #73 (carried in #76)?** Recommended: yes, by the same session.

## What the next session needs

- A merge path that works from the cloud: work for the merge guard's maintainer (isleofdan/claude-config, merge-gate), not a decision for Dan. The guard should accept a yes typed while a reply is being written, and the auto-mode safety check needs an allowance for the guard's approval record.
- The headwall and wall rework, with frame cost measured in alternating pairs against main from the start.
- The picture-measure brush patch moved to bush pixels.
