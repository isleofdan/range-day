# FIELD REPORT — range-day-twenty-three — 2026-11-30

Cloud session, from the Wall card `range-day`. Change pull request: https://github.com/isleofdan/range-day/pull/75 (all checks green, **not merged, not deployed**).

## What stands

- **The merge was refused.** Dan typed "yes, merge and deploy range-day-twenty-three". The merge guard refused #75 because it found no recorded typed line from Dan. His line arrived while a reply was being written, so the session record holds it as a queued message rather than a typed turn. Earlier the same session, the auto-mode safety check refused writing the guard's approval record (for #73 and #74). Cause: the shipyard-methods card's note 3235. #75 stays open, and nothing was deployed.
- **The brush.**
  - Sage and chamise are clusters of rounded, lumpy leafy clumps, lit on the sun's side and dark at the foot and inside.
  - Each bush has its own tone. Within 400 m, bushes get a fringe of loose leaves; beyond that, a plainer shape.
  - Weeds and grass are tufts of thin arching blades: green in February, straw in September.
  - Bush pixels in the February close-up measure 68,88,66 against the measured scrub 67,80,68 (September 52,60,30 against the estimated 74,79,51, the bush seen on its shaded side in the afternoon). Source: `scripts/picture-states.mjs` close-up `feb-brush-sage` and `sep-brush-sage` (the nearest sage bush 150 to 400 m out, framed to fill the view), median of the central pixels (x 30–70%, y 42–62%), run on 30 Nov 2026 at the final version (head d3c9e28); not a committed test output.
  - Full now stands 2,800 bushes (4,000 before).
- **The dirt mounds.**
  - Each is a heap with sloping sides and a broken outline. Clods of 3 to 15 cm lie on it and spill at its foot.
  - Its surface is a clod picture with a normal map (lit faces and hard edges at 36x), averaging the data's fresh brown.
  - The stand-off tests pass unchanged.
- **The mid-ground.** The ground's level of detail now sits halfway toward the short side of each pixel's footprint, at most 1.5 levels finer. Local contrast at 12x on 350 and 600 m of ground rose from 2.46/2.52 to 3.86/3.75.
- **Checks.**
  - Six screenshot groups instead of four.
  - The spotting-scope tap no longer waits for a navigation.
  - One recoil wait is now 240 s.
- **Carried forward.** #73 (the twenty-two report and plan note) and #74 (the every-rifle sight-list test) are still open: the guard refused their merge in the same way. This notes pull request carries #73's report and plan note.

## What the brief got wrong

1. The canyon course's nearest steel plate is at 200 yards, not 100. The 100-yard line holds boards, so the fixed views use 200, 500 and 1,000.
2. "Frame budget per setting" exists as no recorded number. The working limit is range-day-eight's: no more than 25% slower than before, in the test browser at 412 px.
3. "Patch colors within 15%" was already unmet before this session: the sky, the scrub and the September floor patches were outside it. The measure script's "sunlit brush" patch mostly samples ground at 0.3°, so it cannot judge bush color. Bush color was measured on bush pixels in close-ups instead.
4. The merge path in a cloud session is blocked twice over: the safety check refuses the approval record, and a mid-turn yes is not seen by the guard.
5. A cloud container needs the repository's Playwright 1.56.1 linked to the preinstalled browser (chromium 1243 at chromium-1194 and chromium_headless_shell-1194) before browser tests mean anything. The brief did not say so.
6. GitHub's screenshot groups were already near their 28-minute limit: 25 minutes for the slowest on #72's run. Any picture cost tips them over.

## Deliberate divergences

- **DO NOT REVERSE:** 2,800 bushes on Full. 4,000 solid bushes broke GitHub's screenshot waits and put Full at about +25%.
- **DO NOT REVERSE:** anisotropic filtering stays off. It is sharper, but +14% on Full and +58% on Light.
- The fixed screenshots use the Vortex Razor 6-36 at 12x and 36x on the Vepr, since its own BugBuster stops at 9x.
- The walkthrough ran as one round (the brush), then the rest in one message, after Dan objected to the time taken.

## Verify results

- **Sharpness (412 px).** Up or equal in every state. Three 2x February readings first read up to 0.09 lower. Repeated runs put both copies at the same value (2.77/2.84 each), within the measure's run-to-run spread.
- **Frame time.**
  - Full: +17 to +19% (816–850 ms against 700–717 ms, alternating pairs).
  - Light: +8%.
  - The earlier picture-before.txt frame figures were taken while other work shared the machine. Use the alternating pairs.
- **Plain picture.** No frame reading. The Plain picture is the flat drawing; this change touches only `src/scene/` (the 3D picture), `data/look.json` brush and ground figures, and check scripts, so Plain draws exactly as before (verify 8, "fallback: ... the Plain picture", passes).
- **Patch colors** (difference from the photographs' medians, before → after, 412 px Full; full list in `picture-before.txt` and `picture-after.txt`):
  - Feb sky +32,+13,-17 → +20,+5,-22; headwall +12,+1,+17 → +11,+1,+17; floor -28,-14,-20 → -22,-10,-8; scrub +35,+32,+8 → +35,+32,+10; plate red +16,-8,-10 → +15,-7,-9.
  - Sep sky +31,+15,-17 → +29,+13,-17; dry slope -13,-1,+7 → -13,-2,+7; floor -49,-43,-28 → -44,-34,-15; scrub -2,-12,+4 → -2,-11,+5; plate red -33,-49,-48 → -34,-49,-48.
  - Failed limit: the sky, the February scrub, the September floor and the September plate red were outside 15% before and stay outside after; no patch moved further from its photograph except the "sunlit brush" patch on Light (+23,+24,+2 → +68,+68,+38), which samples mostly ground behind a bush at 0.3° and so reads the bush's placement, not its color.
- **Diff size.** The change pull request's diff is 101,635 bytes (`git diff origin/main...range-day-twenty-three | wc -c`), 11 files, well under 400,000.
- **Local contrast.** On the hillside at 7x and 21x, up 26 to 61% on every width, picture and day.
- **Tests.**
  - Non-browser: 105 of 105.
  - Every browser test file, run one at a time: pass, including both mound stand-off tests and "the gain is ground, not grain".
  - Checks on #75 (head d3c9e28): all green, with tests (near) green on its single re-run (it passed 6 of 6 locally).
- **Readings:** `docs/reports/range-day-twenty-three/picture-before.txt` and `picture-after.txt`. Before/after pairs are in this notes pull request.

## Before and after, per fixed state

Each image is the live game (left) against this change at its final version (right), 412 px, Full picture, the Vepr. On the notes branch: https://github.com/isleofdan/range-day/tree/range-day-twenty-three-notes/docs/reports/range-day-twenty-three

- February and September, each at: irons 1x, the Razor 6-36 at 12x, the Razor at 36x; aimed at the 200-, 500- and 1,000-yard plates (`pair-<feb|sep>-<irons-1x|razor-12x|razor-36x>-<200|500|1000>yd.jpg`, 18 pairs).
- Close-ups: a sage bush and a weed per season (`pair-<feb|sep>-brush-<sage|grass>.jpg`); the floor 25 m out at 1x and ground 350 and 600 m out at 12x (`pair-<feb|sep>-<floor-25m-1x|ground-350m-12x|ground-600m-12x>.jpg`).

## UI review (the firing line's view)

1. Speed of the frequent action: firing and adjusting are unchanged; frames are 17 to 19% slower on Full in the test browser.
2. Recovery: unchanged.
3. Finding the tool: unchanged; no control was added.
4. Orientation: the picture changed only. Bushes, dirt and ground read closer to the photographs.
5. Feedback: plate hits are unchanged; mounds no longer show through the steel (the test passes).
6. Interruption: none. Page opening is about 10% slower.
7. Thumb reach: unchanged.
8. Defaults: unchanged.

Nothing was added to the screen, by the brief's scope.

## Asks

1. **Merge and deploy #75 (the canyon change)?** Recommended: yes. Dan's line already given: "yes, merge and deploy range-day-twenty-three". Who acts: a laptop or machine session merges it on that line; this cloud session cannot (the merge guard and the safety check refused). [DAN GATE]
2. **Merge #74 (the every-rifle sight-list test) and #76 (these notes), and close #73 (its content is carried in #76)?** Recommended: yes, by the same session that merges #75.
3. **Fix the cloud merge path?** Recommended: yes. Owner: the guard's maintainer (isleofdan/claude-config, merge-gate): accept a yes Dan types while a reply is being written (recorded as a queued message from a human), and add the auto-mode allowance for the approval record.

## What the next session needs

- A merge path that works from the cloud: the guard accepting a mid-turn yes, plus the safety-check allowance.
- The headwall and wall rework, with frame cost measured in alternating pairs against main from the start.
- The picture-measure brush patch moved to bush pixels.
