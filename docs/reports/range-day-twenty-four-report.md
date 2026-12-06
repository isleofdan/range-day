# FIELD REPORT — range-day-twenty-four — 2026-12-06

Brief: the Wall card `range-day`, event 3366, "the pistol bay and the shot timer". Route: a Claude Code cloud session (the brief's
choice: Dan chose cloud sessions for this repository), on the branch `ccr-44e4ca71-qgonrq`. Change pull request:
[#78](https://github.com/isleofdan/range-day/pull/78). Notes: the branch `ccr-44e4ca71-qgonrq-notes` (this report, the PLAN note, the screenshots); its pull request follows the deploy, as the rules order it.

## What stands

Live on range-day-dan.fly.dev. Dan typed "yes, merge and deploy range-day-twenty-four" on 6 Dec 2026. #78 was merged (squash commit a890135) and deployed by the Deploy workflow, run [47613606867](https://github.com/isleofdan/range-day/actions/runs/47613606867), which passed. A wording fix, [#79](https://github.com/isleofdan/range-day/pull/79), followed (see "What the brief got wrong"); its Checks passed, and it was merged (6aab2a3) and deployed in run [47616194174](https://github.com/isleofdan/range-day/actions/runs/47616194174), which passed. The five pistols' game sections are in their Spine gun records.

1. **Five pistols** (step 1), in `data/rifles.json` with `kind: "pistol"`, under the names their gun records carry:
   - the IWI Jericho 941;
   - the Springfield XD-S;
   - the Springfield XD (first of two) and (second of two);
   - the Dan Wesson 1911, in .45 ACP.

   The four whose records leave the caliber blank are taken as 9 mm. That is a flagged estimate: each entry carries
   `caliberBasis`, and its record keeps `caliber: null`.

   **Loads.** Five, each with its maker's speed, test barrel, ballistic coefficient and box count, sourced or estimated:
   - 9 mm 115 gr full metal jacket (Federal AE9DP);
   - 9 mm 124 gr full metal jacket (Federal AE9AP);
   - 9 mm 115 gr and 124 gr hollow point (Speer Gold Dot);
   - .45 ACP 230 gr full metal jacket (Federal AE45A).

   **Sights.** Iron sights only, one per pistol:
   - a rear blade only as wide as the slide;
   - three dots (the XD-S's front is a red fiber);
   - elevation by front-post height and windage by drifting the rear, in its own words.

   `lib/guns.js` checks the new fields: a pistol's game section must say `kind`, and a blank caliber needs its stated basis.
2. **The pistol bay** (step 2), on each course (`pistolBay` in `data/courses.json`). It has its own firing position along the
   shelter, a standing eye height of 5.4 ft, and its own close paper and steel:

   | Course | Paper | Steel |
   |---|---|---|
   | Canyon (Piru) | 7, 15 and 25 yards | 10 and 25 yards |
   | Sylmar | 7, 15 and 25 yards | 25 and 50 yards |

   Each target stands on the surveyed ground (`scripts/place-bay.mjs`). Each line of sight clears the ground by at least
   1.3 ft, and the targets are spread so no target's board hides a farther one from the firing position (a new test). The
   rifle line's plates and paper are untouched: a rifle never sees the bay.
3. **Shooting a pistol** (step 3). On the firing line a pistol stands in its course's bay. Everything else is the rifle's own:
   - the same engine, the same recoil and the same aim wander (widened by the sight's own factor);
   - the same records: the day, the cold-bore line, and the book on a steel hit;
   - drag and tilt aiming.

   Home lists the pistols under their own door, **Pistols**, beside "The first seven" and "More rifles". The course's
   description says the pistol fires from the bay. The zero bench offers a pistol only the distances up to the bay's farthest
   paper (25 yards). A pistol day's page names the bay.
4. **The shot timer** (step 4), on a pistol's firing line only: one button, **Shot timer**, beside the target picker.
   - A tap beeps and starts a string. Every shot until the next tap records its split, in whole milliseconds from the beep or
     from the shot before, so the splits add up to the total exactly.
   - The times show along the top of the view (the last six splits) and in full on the day's page.
   - Each string is saved in the open day's `timer` list (`docs/RECORDS.md`). A string still running when the page is left is
     stopped where it stood.
   - No par time, drill or score.
5. **Pistol reports** (step 5), in `lib/sound.js` point 6. Three changes set a pistol apart:
   - a bark: its short barrel's blast, band-passed noise near 1,200 Hz, louder from a shorter barrel;
   - its crack cut by its bullet's speed against the speed of sound: the 9 mm (1,150 to 1,210 ft/s) is just over and keeps a
     thin crack; the .45 ACP (890 ft/s) is under it, with a crack lower and fainter;
   - the slide's clack, earlier and lighter than a rifle's carrier.

   So the 9 mm and the .45 differ from each other, and both differ from every rifle.

## What the brief got wrong

- It names `public/sound.js`. There is no such file: the sound's numbers are `lib/sound.js` (served as `/sound.js`), and the
  playing is `public/game.js` (`shotSound`).
- Its independent brief check never ran. The card shows three "BRIEF CHECK — FAILED" events on event 3366, each "codex exec
  exited 1: workspace routing discovery unauthorized (401)". The brief was followed as written.
- This session's container started without its setup script finishing. The script stops because `isleofdan/claude-config` is
  not among this environment's repositories, so Dan's reply guards were not installed here. I attached the repository by
  hand for reading; running its setup was refused by the session's safety check, and I did not retry.

- **A slip of this session's own, fixed in #79.** The pistols' caliber and model notes in `data/rifles.json` said whose record and whose
  purchases they came from (a name). This app's rule is that nothing in the repository says whose guns these are. The checks have no test for it,
  and the slip reached `main` in #78. #79 rewords the five notes to "the gun record" and "the set"; no figure changed.

## Deliberate divergences

1. **The Spine gun records were written after the deploy, not before.** The rule says a rifle's figures change in `data/rifles.json` and, in the same
   session, in its Spine record. The code live before the deploy knew no pistol (`kind`) and would have refused a pistol's game section, failing its read of the gun records. So the five game sections went to the Spine right after the deploys, in this session.
   - Source: `npm run gun-records` on `main` after #79.
   - Method: each record was read with `list_records`, and only `gameId` and `game` were added; `caliber` (null for the four 9 mm), `kind`, `whose` and the 1911's `notes` were kept as they stood.
   - Result: `import_records` updated 5 and rejected none.
   - Check: the 18 records were read back with `list_records` and passed through the app's own comparison (`differences` in `lib/spine-guns.js`), which reads "differs from data/rifles.json: none"; `guns.fromRecords` accepted all 18.
   - Not checked: this session's network refuses range-day-dan.fly.dev, so `/alive/guns` itself was not read. The Deploy run's own read, made before the write, listed the five pistols as "not in the Spine", as expected.
2. **The shot timer is on pistols only.** The brief puts it in the pistol work and asks for one small control out of the way of
   aiming. On a pistol's line the cell beside the target picker is free (pistols have no zoom, magnifier or leaf). A rifle's line
   has no room there without crowding.
3. **Each pistol fires at its maker's test-barrel speed.** The difference between a 3.3-inch XD-S and a 4-inch test barrel is
   not modeled. The workbench (barrels and builds) leaves the pistols out.
4. **The zero bench's pistol distances are the course's bench distances up to 25 yards.** On both courses today that is
   25 yards alone; there is no 7- or 15-yard bench paper.
5. **Moving and reactive steel is not built** (out of scope). What it should take on: the plates' swing already exists for the
   rifle line's steel. A falling plate or a dueling tree needs:
   - a state per plate in the day's record (standing or down), read forward like every other record;
   - a reset;
   - the picture's plate turned to the ground on a hit.

   It should take nothing from the engine.

## Verify results

- **Non-browser suite:** 117 pass, 0 fail (`node --test` on every file without a browser).
- **Browser files, one at a time.** Every file passed on the code before the last two commits:
  - 10 to 20 tests per file: barrels 10, bench 8, browser 20, collection22 5, day 14, expansion 9, near 6, pistol 5;
  - playback 5, scene 16, scope22 7, sound-browser 2, tilt 14, twofinger 2, workbench-browser 5.

  The pistol and day files ran again on the final code: pistol 5 pass, day 14 pass. After the last fix to home's doors, the home layout tests (browser verify 11, day verify 13) and barrels ran again here: all pass.
- **Seeded shots against the engine.** Two pistols (the Jericho and the 1911) fired 8 seeded shots at each bay target on both
  courses, every row compared with the engine's own figure in Node. On the final code every row matched exactly (largest difference
  0 in; an earlier run, before the bay's targets were re-spread, showed 5.3e-15 in, rounding), and every shot was on its target.
- **Records.** A pistol's paper shot writes the day's shot and the cold-bore line and no book line; a steel hit writes one book
  line. Drag and tilt both move the hold, and each shot carries its aim.
- **The timer, scripted.** The beep was at a set clock, with shots at 1,234, 637, 538, 693 and 553 ms apart. It gave 5 shots,
  5 splits `[1234, 637, 538, 693, 553]` and total 3,655 ms (the sum). The screen read "Timer: 5 shots in 3.66 s: 1.23, 0.64,
  0.54, 0.69, 0.55". The string was saved and read back after a reload, and the day's page lists it. A string left running is
  stopped with `endedBy: "left"`. A rifle's line has no timer.
- **The sound.** A pistol fired on the line plays its own profile (the bark, the slide), the 9 mm and the .45 differently, and
  a rifle has no bark. Per-load figures (node):

  | Pistol | Load | Speed of sound | Bark | Crack |
  |---|---|---|---|---|
  | XD-S | 9 mm 115 gr | over | 1,200 Hz × 0.93 | 5,189 Hz × 0.64 for 0.11 s |
  | XD | 9 mm 115 gr | over | 1,200 Hz × 0.84 | 5,189 Hz × 0.58 |
  | 1911 | .45 ACP 230 gr | under | 1,063 Hz × 0.71 | 2,352 Hz × 0.26 for 0.12 s |

  Every rifle's crack lasts longer than 0.32 s.
- **Frame time** at 412 px: the median of 60 frames, the median of 4 alternating before/after pairs. Before is `main`; after is
  this branch. The canyon course was used, a September afternoon:

  | Picture | Rifle (Vepr, irons) before | Rifle after | Pistol (Jericho, irons) after | Budget (+25%) |
  |---|---|---|---|---|
  | Full | 316.6 ms | 333.3 ms (+5%) | 316.6 ms | 395.8 ms |
  | Light | 133.3 ms | 133.3 ms | 133.3 ms | 166.6 ms |
  | Plain | 16.7 ms | 16.7 ms | 16.7 ms | 20.9 ms |

  `main` has no pistol, so the pistol state is held to the rifle's before-figure. The test browser draws in software in steps
  of 16.7 ms; these are its times, not a phone's.
- **Screenshots** (notes pull request, `docs/reports/screenshots/`), at 412×915 and 1280×800:
  - each course's pistol bay (`pistol-bay-cta-piru`, `pistol-bay-angeles-sylmar`);
  - the Jericho at its irons on the 15-yard paper and the 10-yard steel, February midday and September afternoon
    (`pistol-irons-*`);
  - the timer after a string (`pistol-timer`) and on the day's page (`day-timer`);
  - the zero bench with a pistol (`zero-pistol`);
  - home's pistol list (`home-pistols`), and home (`home`).

  Every state's checks passed (the text expected on screen, no sideways scroll).
- **The Checks workflow** on #78: on the final commit (49b6e0f) every test group passed (tests: day, browser, near, bench, playback, rest, scene-shots, scene-scale, scene-rest) and five of six screenshot shards. Shard 3 timed out on a rifle-only state (`line-miss-dust`, the Vepr's scope, untouched by this work) waiting for a page reload; it passes here (16.6 s and 23.0 s), and that shard was re-run and passed: the Checks run 47608661806 is green. An earlier run caught a real fault: on the Checks machine's wider font the home doors fell 22 px below a 412×915 screen on the More rifles list, because a half-width door's label wrapped; each half-door now keeps one line.
- **The independent result check did not run.** `check_result` on #78 (report event 3407) failed twice, jobs
  20261206-051056-047aaf and 20261206-051148-73f7dc, each "codex exec exited 1: workspace routing discovery unauthorized
  (401)": the same error that stopped the brief's three checks. The checker on agent-machine-dan cannot reach its workspace,
  so this work has had no independent check; the Checks workflow and the tests above are this session's own.
- **Diff size:** about 195 KB, under the 400,000-byte limit (screenshots and this report are in the notes pull request).

## UI review

The eight questions for each touched screen:
1. How fast is the frequent action?
2. How do you recover from a mistake?
3. How do you find the tool?
4. Do you know where you are?
5. What feedback do you get?
6. What happens on an interruption?
7. Is it within thumb reach?
8. What are the defaults and what is filled in?

**Home, the Pistols door** (`home-pistols-phone.png`):
1. One tap on the door, one on the pistol.
2. "The first seven" and "More rifles" doors stand in the same place to go back.
3. The door is in the rifle cards' grid, labelled "Pistols, 5".
4. The heading reads "Pistols".
5. The picked card is outlined; the sight and load lists follow it.
6. The pick is remembered on the device, as a rifle's is.
7. The cards and doors are in the top half; the two doors below are full height.
8. The pistol's first sight and first load; the course's description adds the bay.

**Firing line, a pistol** (`pistol-irons-*`, `pistol-bay-*`):
1. Steady and Fire are where they are for a rifle.
2. The sight knobs and the hold work as for a rifle; the target picker moves between paper and steel.
3. Every control is the rifle's.
4. The description and the target picker name the bay and the distances.
5. The shot's words, the paper's holes and the steel's ring are the rifle's.
6. The open day keeps every shot, as for a rifle.
7. Same as a rifle's (the within-reach list is held for every sight, the pistols' included, by `test/day.test.js` and
   `test/tilt.test.js`).
8. The first target is the nearest steel.

**Firing line, the shot timer** (`pistol-timer-phone.png`):
1. One tap starts, one stops.
2. A wrong start is stopped with the same button, and the next string starts fresh. Nothing is deleted.
3. It sits beside the target picker, the only button there.
4. The button reads "Stop timer", filled, while running.
5. The beep, then the times along the top of the view after every shot.
6. A string left running is stopped where it stood and kept.
7. In the top third, above the view; it never covers Steady or Fire.
8. Off until tapped.

**Zero bench, a pistol** (`zero-pistol-phone.png`):
1. As for a rifle.
2. As for a rifle.
3. As for a rifle.
4. The distance picker offers only 25 yards.
5. As for a rifle.
6. As for a rifle.
7. As for a rifle.
8. It starts at 25 yards, not 100.

**The day's page** (`day-timer-phone.png`):
1. Nothing new to do.
2. Nothing new to do.
3. Nothing new to do.
4. The place reads "Rifle line, the pistol bay".
5. Each timer string, with its shots, total and splits.
6. The page is read from the device.
7. Unchanged.
8. Unchanged.

**Not added:**
- par times, drills, random start delays, scores or totals dressed as a score (the brief, and the app's rule against game
  mechanics);
- the timer on a rifle (divergence 2);
- holster draw, reloads, moving steel and hit-factor scoring (out of scope).

**From Dan's own requests:** the bay itself ("yes, on the pistol bay") and a timer that stays easy ("as long as it's easy": one
button, no setup).

## Asks

1. **See it on your phone.** Open Range Day from its icon. On home, tap **Pistols**, then the IWI Jericho 941, then go to the firing line: you stand in the pistol bay with close paper and steel, and the **Shot timer** button sits beside the target picker. Recommended answer: do it.
2. **The environment's repositories.** In a Range Day session, open the cloud environment menu in the session's title bar, then
   Edit, and under Repositories add `isleofdan/claude-config`. The environment's setup script needs it and stops without it, so
   your reply guards are not installed in these sessions; new sessions pick it up. Recommended answer: do it.

## What the next session needs

- Read `/alive/guns` on the live app once (this session's network could not reach it): it should read "differs from data/rifles.json: none".
- The result checker's sign-in on agent-machine-dan: every brief and result check on this card since event 3366 fails with a 401 from Codex's workspace discovery. Once it is signed in again, `check_result` on #78 can be run after the fact.
- Moving or reactive steel, if Dan wants it: divergence 5 says what it should take on.
- Fewer prompts for Dan. `.claude/settings.json` asks him before every `gh api` call, reads included (checking whether the
  Checks passed, listing records). This session's reads alone sent him a stream of prompts he could not judge, and he said
  so. Recommended: a pull request that lets read-only GitHub calls through (GET requests) and keeps the ask for merges,
  workflow runs and other writes. That file is protected, so the change reaches `main` only on his yes to its pull request.

## Closing message to Dan

Done. Range Day now has your five pistols, a pistol bay on both courses and a shot timer, live on the app. The separate checker could not run because its sign-in on your machine agent is failing; the app's own tests all passed.

Needed from you
1. Open Range Day from its icon on your phone, tap Pistols, then the IWI Jericho 941, then go to the firing line. You stand in the pistol bay with close paper and steel, and a Shot timer button sits beside the target picker.
2. In a Range Day session, open the cloud environment menu in the session's title bar, then Edit, and under Repositories add this:
```
isleofdan/claude-config
```
