# FIELD REPORT — range-day-thirty-seven — 2026-12-19

Change pull request: https://github.com/isleofdan/range-day/pull/118 (branch `claude/wonderful-keller-mft5v0`). Cloud session, auto mode.

## What stands

- **The match's pace is under the player's control.** How far the stick is pushed sets the speed, the same rule for the on-screen stick and the controller's left stick (`public/match.js`, `pace`, straight lines through four points):

  | push | pace | figure in `data/courses.json` |
  |---|---|---|
  | 0 | standing | — |
  | 0.25 (`slowAtPush`) | slow walk, 0.6 yd/s (1.2 mph) | `slowWalkYdPerS`, estimate with basis |
  | 0.6 (`walkAtPush`) | today's brisk walk, 1.6 yd/s (3.3 mph), unchanged | `walkYdPerS` |
  | 1 (edge) | run, 4 yd/s (8.2 mph) | `runYdPerS`, estimate with basis |

  A faint dashed ring on the on-screen stick marks today's pace (inside it a walk, beyond it a run). On a computer, W/A/S/D walk at today's pace and Shift held runs.
- **The five pistols on the rifle line at both ranges.** Home gives a pistol two doors, **Pistol bay** (as before) and **Rifle line** (`/line?…&stand=rifle`). On the rifle line a pistol shoots the line's own targets, nothing added: on the canyon course paper at 50 and 100 yards and the 100-yard steel; at Sylmar paper at 50 and 100 and the 100-yard plate. It starts on the 50-yard paper. Each shot records `stand: "rifle line"` (`docs/RECORDS.md`); a day whose line shots all say so plays back on the rifle line.
- `scripts/match-frame-time.mjs` times the match view as `scripts/gun-frame-time.mjs` times the bench and shoulder; `scripts/pace-and-pistol-shots.mjs` makes this report's pictures.

## UI review

Screens touched: home (the doors), the firing line with a pistol on the rifle line, the match's walking view (the stick).

1. Speed of the frequent action: the pace is one thumb movement, no mode switch; the rifle line is one tap from home, like Pistol bay.
2. Recovery: letting go of the stick stops; a wrong door is undone with the browser's back, as before.
3. Finding the tool: the Rifle line door sits beside Pistol bay, shown only for a pistol.
4. Orientation: the line's intro says "…, the rifle line, paper at 50 and 100 yards…"; the ring shows where today's walk is.
5. Feedback: the view moves at the pace; the ring under the knob shows walk or run; hits and misses say their inches as before.
6. Interruption: nothing new interrupts; pull-only.
7. Thumb reach: the stick is unchanged in place and size; the new door is a half-row button, at least 40 px tall at 412 px (`test/pistol-rifle-line.test.js` checks it is on screen and thumb-sized).
8. Defaults/prefill: a pistol on the rifle line starts on the 50-yard paper; the stick's resting push is today's walk at the ring.

What I did not add, and why: no pace word or meter on screen (the ring and the movement itself say it; the game keeps the view clear); no new targets (the brief: nothing added to the courses); no change to the line's pistol hint words (below).
Which of the eight came from Dan's requests: 1 and 8 (pace from a slow walk to a run, today's speed kept), 3 (pistols at the rifle ranges).

Pictures (`docs/reports/range-day-thirty-seven/`): `home-pistol-doors-412x915.png`, `-1280x800.png`; `line-pistol-start-*` (start state); `line-pistol-miss-100-*` (after a mistake: held center, 20.8 in low); `line-pistol-hit-100-*` (after the frequent action: held over, a hit); `match-stick-idle-412x915.png`, `-800x330.png` (empty); `match-stick-walk-*`, `match-stick-run-*` (finger on the ring, at the edge).

## What the brief got wrong

- Nothing material. The brief says "paper and steel were added at 50 and 100 yards" for both courses; Sylmar's close targets are paper at 50 and 100 and its 100-yard steel is the first of the rifle line's plates, not a near target. Both are used.
- The brief check's findings (surface "machine", deploy soft-deny) were not acted on: the brief's first paragraph and Dan's standing ruling keep this session on cloud.

## Deliberate divergences

1. The Jericho on the rifle line reads the line's existing hint words ("Your head is up over the rifle… into your shoulder…"). The pistol bay has said the same since range-day-thirty-one. Left as it is (brief: nothing else reworked).
2. Dan's verdicts are recorded here and in `PLAN.md`, not in `docs/approvals/drawings.json`: no realistic drawing changed (that file hashes drawing code; the ring is a control's style, the door a button).
3. Dan's "Good" came after the ring pictures and a note on a test fix; it was taken as the ring's pass and he was told so.

## Verify results

- **Movement** (`test/pace.test.js`, 412×915 real finger via touch events; 800×330 made-up controller):
  - touch: slowest 0.60 yd/s, middle 1.60, fastest 4.00 (0.39 / 1.00 / 2.46 yd walked in about 0.72 s);
  - controller (left stick tilted 0.39 / 0.67 / 1.00): 0.60 / 1.60 / 4.00 yd/s;
  - keys: W 1.60, Shift+W 4.00.
- **Pistols on the rifle line** (`test/pistol-rifle-line.test.js`, seed 700, sight at its middle, landing equal to the engine's figure to 1e-6 in; held over by what the first shot showed, the second hits), for example:
  - canyon, Jericho 115 gr: 50 yd paper 6.6 in low; 100 yd paper 20.7 in low (19.7 minutes of angle held over), flight 0.291 s; 100 yd steel 20.6 in low;
  - canyon, Dan Wesson 1911 230 gr: 50 yd 9.0 in low; 100 yd 30.1 in low (28.7 minutes of angle), flight 0.363 s;
  - canyon, 100 yd paper: XD-S 21.1 in low, XD 3 in 21.5, XD 5 in 19.5;
  - Sylmar: Jericho 50 yd 6.6, 100 yd 20.7; 1911 50 yd 8.9, 100 yd 29.4; XDs 100 yd 18.9 to 22.1 in low.
- **Frame time, match view** (412×915, test browser in software, median of 3; before = main a666af8, after = this branch, back to back with nothing else running):

  | gun, view | before loop / render (ms) | after loop / render (ms) |
  |---|---|---|
  | Jericho, walking | 533.4 / 512.2 | 533.4 / 536.3 |
  | Jericho, moving | 516.7 / 507.5 | 516.7 / 493.0 |
  | Jericho, gun up | 666.6 / 529.1 | 666.7 / 546.9 |
  | X95, walking | 566.6 / 534.3 | 549.9 / 553.4 |
  | X95, moving | 533.3 / 517.3 | 516.6 / 500.3 |
  | X95, gun up | 766.6 / 536.2 | 816.6 / 530.1 |

  No change beyond the test machine's noise (the moves run both ways). Files: `frame-time-before.txt`, `frame-time-after.txt`.
- **Full `npm test`:** first run (33 min) 326 of 327 passed; the one failure was `test/match-browser.test.js` assuming full stick is the walk; it now walks at the walk's push. Second full run on the final code (identical to live 2ecefe8, 31 min, finished 13:37 JST): **327 of 327 passed, 0 failed**.
- **Looks:** Dan on the ring pictures: "Good"; on the pistol pictures: "pistols pass".
- **Pull request checks:** all 15 green on #118's head 9850303.
- **Live:** merged as #118 (2ecefe8) on Dan's typed line "yes, merge range-day-thirty-seven"; Deploy run 50440847123 succeeded, 13:03 JST (04:03 UTC); its checks read "alive since 2026-12-19T04:03:25Z · 2ecefe8", signed in through the form, and "differs from data/rifles.json: none". No rifle figure changed, so no gun-record copy was needed.

## Asks

None.

## What the next session needs

- range-day-thirty-eight (the lit-3D hands and gun in the match, pistols and rifles), briefed on the card. `scripts/match-frame-time.mjs` is ready for its before and after.
- The line's hint words for a pistol ("rifle", "shoulder", "stock") remain, in the bay and on the rifle line, whenever the planning chat queues them.
- Environment: the container's Playwright wants browser build 1194; real directories `chromium-1194/chrome-linux` → `chromium-1243/chrome-linux64` and `chromium_headless_shell-1194/chrome-linux/headless_shell` → the 1243 binary, with the two marker files, made it work (a plain directory link did not: the inner folder names differ).

## Closing message to Dan

Both changes are live (13:03 JST): in the match the stick's push sets your pace, slow walk to run, with your usual walk at the dashed ring; and your five pistols have a Rifle line door on home, for the 50- and 100-yard targets at both ranges.

Needed from you: nothing to decide.
