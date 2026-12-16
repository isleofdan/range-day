# FIELD REPORT — range-day-thirty-five — 16 Dec 2026

Cloud Claude Code session in auto mode, started from the Wall card `range-day` (brief event 3971). Branch `claude/zealous-shannon-i0v7fh`, off `main` at 49776e7. Change pull request: https://github.com/isleofdan/range-day/pull/110, merged on Dan's "y" (commit 67ce943) and deployed at 19:04 JST (10:04 UTC) on 16 Dec (Deploy run https://github.com/isleofdan/range-day/actions/runs/49769329192, success, including its sign-in-through-the-form step). The new rifle drawings are still not on Dan's screen: the live site takes its rifles from the Spine gun records, and those do not hold the drawings yet (see Deliberate divergences). The one change already live is the wooden Vepr's 23.2-inch barrel, made on its Spine record. Dan ended the session after this rifle ("I'm thinking we need to end the session … move this work to a new session", 16 Dec).

## What stands

- **`docs/GUNS-LOOK.md`** is installed verbatim from section 11 of the brief (commit 1e05d00).
- **The record corrections are in `data/rifles.json` and on the live Spine gun records** (commit 76a6f94). Read back with `list_records` (type gun) on 16 Dec 2026, 18:21 JST (09:21 UTC): record 31a05e3d15d9 is named "Molot Vepr, 5.45x39" (updated 2026-12-15T11:22:56Z), 4e6701ae0893 "Molot Vepr, 7.62x39" (11:22:56Z) and d704abeedbbf "Remington semi-auto .22 LR, heavy barrel" (11:23:12Z), with gameIds ak-545, ak-762 and remington-22:
  - The .22 is "Remington semi-auto .22 LR, heavy barrel". Its bolt-action wording in `data/workbench.json`, `data/loads.json`, the README and two sound tests is corrected.
  - The two AK-pattern rifles are "Molot Vepr, 5.45x39" and "Molot Vepr, 7.62x39".
- **A rifle is drawn from its own record.**
  - **Record:** `data/rifles.json` gains an optional `drawing` section: its length, its parts as slabs, pins and tubes in inches along the rifle and up from the bore, each with its basis as an estimate, and the optic's place.
  - **Checks:** `lib/guns.js` (`drawingFault`) checks the section, and `test/guns.test.js` covers it.
  - **Builder:** `src/scene/gun.mjs` builds the 3D rifle from the section, lit with a small sky to reflect and with a soft contact shadow. The bench, the shoulder and the view behind the sight all use it. Rifles with no drawing keep their old look.
  - **Firing line:** `public/line.js` passes the drawing to the scene.
  - **Bench placement:** a drawn rifle lies on the bench turned 38 degrees, 0.22 m forward and 0.1 m right, so the whole rifle shows in the head-up view (`src/scene/things.mjs`).
  - **The generator script:** `scripts/rifle-drawings.py` writes the drawing sections, so every figure is made the same way each time.
  - **The picture tools:** `scripts/gun-looks.mjs` takes the in-game pictures at both sizes, and `scripts/before-after.py` sets them side by side.
- **Five rifles are drawn and passed by Dan.** Each is its own commit, with his words in `docs/approvals/drawings.json`. Proof in code: `test/drawing-approval.test.js`, `test/guns.test.js` and `test/data.test.js` pass 48 of 48 on the final commit; the approval test fails unless each drawing in `data/rifles.json` has Dan's verdict for its current hash. The pull request's file list holds `src/scene/gun.mjs`, `lib/guns.js`, `scripts/rifle-drawings.py`, `scripts/gun-looks.mjs` and `scripts/before-after.py` (the checker's copy of the diff was cut short inside `data/rifles.json`).

  | Rifle | Drawings | Dan's words on the one that passed | Commit |
  |---|---|---|---|
  | IWI Tavor X95 | 8 | "Nice job! Those last details rounded it out well" | adb74ba |
  | IWI Tavor SAR | 5 | "Awesome" | 93d1c72 |
  | BCM AR-15 carbine | 1 | "y" | 1611281 |
  | Molot Vepr, 7.62x54R (the wooden one) | 2 | "yes" | 9f72517 |
  | Molot Vepr, 7.62x39 | 1 | "yes" | 08b3a38 |

- **Where the list stopped.**
  - **The Vepr 5.45's second drawing was rejected.** Dan: "the 545 looks a little cartoonish and blocky. You didn't put enough curve into the magazine". It was drawn from the sharper photograph Dan sent; the first, from his floor photograph, was superseded by that photograph and never got a verdict. It is not in `data/rifles.json`, so the game still draws the 5.45 the old way. Dan's words are kept under `notInTheApp` in `docs/approvals/drawings.json`.
  - **The 7.62x39's trigger guard.** Dan asked, after passing the 7.62x39, that its trigger guard meet the grip, and the same for the 5.45. The attempt on the 7.62x39 was rejected: "Still doesn't meet on the 762.39". The game keeps the passed first drawing. The rejected guard change is only in `scripts/rifle-drawings.py`, for the next session to finish.
  - **The .22 was not reached.**
- **Dan's reference photographs** were used to measure the SAR, the X95, the wooden Vepr, the 7.62x39 and the 5.45, on grids laid over them. None is in the repository; each drawing's basis says "reference photographs". The BCM was drawn without a photograph, from `docs/GUNS-LOOK.md` and the AR-15's standard layout, and its basis says so.
- **The wooden Vepr's barrel is 23.2 inches** (Dan, 16 Dec 2026: "23.2"), the VPR-76254-03 model, in `data/rifles.json` and on its Spine gun record (59a0a721364f, read back from `update_record`, updated 2026-12-16T09:24:08Z; only `game.barrelIn` changed). Its loads' speeds rise 69 feet per second from 20.5 inches (Silver Bear 174 grain hollow point 2508 to 2577; PPU 182 grain 2535 to 2604; Silver Bear 180 grain soft point 2413 to 2482). Production reads the Spine record, so the live game already fires at the new speeds.
- **The match view** shows each drawn rifle only as a changed color. Dan: "More detail for match later would be great too." This is queued, not done (Ask 2).

## UI review (the firing line: a rifle on the bench, at the shoulder, behind the sight)

1. **Speed of the frequent action:** not changed. Picking up, shouldering and firing take the same steps. The drawing costs the same bench and shoulder views.
2. **Recovery:** not applicable. There is nothing new to undo. A rifle with no drawing, or with a drawing that fails its check, falls back to the old look, so there is no broken screen.
3. **Finding the tool:** not applicable. No control was added or moved.
4. **Orientation:** better. Each rifle reads as its real model at a glance; that was Dan's test for passing it. Laid at 38 degrees on the bench, the whole rifle shows in the head-up view.
5. **Feedback:** not applicable. No action's response changed.
6. **Interruption:** not applicable. Nothing new appears on its own.
7. **Thumb reach:** not applicable. No touch target changed.
8. **Defaults / prefill:** each rifle shows its own drawing by default. A rifle with no drawing shows the old body.

**What I did not add, and why:**
- The scopes and mounts in the photographs (a red dot on the 7.62x39, a prism on a riser on the 5.45). The game draws only the sights each rifle's record lists.
- Magazines the photographs showed out of the rifle, or short ones. The game draws the magazine `docs/GUNS-LOOK.md` names.

**Which of the eight came from Dan's own requests:** 4, orientation. All of his notes were about the rifles reading as the real thing: the shapes, the angles, flat edges, the grips and guards, the magazine curve, the detail, the wood's shade.

Pictures of each state (bench, shoulder, close, at 412×915 and 1280×800) are in `docs/reports/range-day-thirty-five/`. They are named `<rifle>-bench-after-*`, `<rifle>-lean-after-*` and `<rifle>-before-after.png`. Each rejected drawing's pictures carry an `-rN` suffix.

## What the brief got wrong

1. **The 5.45 photographs.** Section 11 calls the 5.45 "all black … black AK pistol grip". In Dan's sharper photograph its two-piece handguard and grip are a dark gray, of the same two-step shape as the black-looking one in his floor photograph. That photograph also shows it with a shorter magazine than the "long, gently curved" one section 11 names.
2. **The wooden Vepr's barrel.** Section 11 describes a long barrel; the record picked the 20.5-inch model. Dan confirmed the 23.2-inch model (now in both places).
3. **The 7.62x39's optic.** Section 11 says "a compact optic mounted forward on the rail". The rifle's record lists only a KNS peep and a 3x prism (`ak762-kns-peep`, `pa-3x-acss`), so the drawing puts the game's optic on the top cover's rail over the receiver. Dan's photograph shows a red dot forward on the handguard's top rail.
4. **One rifle per round, all seven, in one session.** The X95 took eight drawings and the SAR five. Dan stopped after the fifth rifle's pass and two rejected changes. The list stopped at the 5.45, as section 7 allows.

## Deliberate divergences

- **Gun-record renames went through `update_record`, not `import_records`.** `import_records` matches a record by its name, so renaming through it would have made new records beside the old ones. `update_record` on each record's id changed only its name and the `game` section. DO NOT REVERSE.
- **The drawings are not yet on the Spine gun records.** Before the deploy, the live record check refused a `drawing` field; the deploy at 19:04 JST lifted that. The remaining blocker is size: the five updates come to about 740 KB (85 to 210 KB each, the drawing section being nearly all of it), too large to send through this session's record tool. They were prepared and checked against `data/rifles.json` on `main`: for each of the five records (ce1a836513f8, 788a4a5098c6, 7ab769cee86d, 4e6701ae0893, 59a0a721364f) the game section differs only in `drawing`, and no other record differs. Until they are written, the live site serves the Spine set, so it shows the old look.
- **A drawn rifle lies differently on the bench:** turned 38 degrees, 0.22 m forward and 0.1 m right. Laid straight, the longer drawn rifles ran out of the head-up view. Rifles with no drawing lie as before.
- **The rejected 5.45 entry moved out of `drawings`.** `test/drawing-approval.test.js` hashes every entry under `drawings` from `data/rifles.json`, and the rejected drawing is not there. So Dan's words for it sit under a new `notInTheApp` key in the same file, which the test does not read.
- **The brief-check findings were not applied** (events 3968, 3970 and 3972):
  - It said to run on the rented machine; Dan directed cloud sessions for this app.
  - It said the deploy needs a non-auto session; the deploy runs through the Deploy workflow, after Dan's typed yes, as before.
- **The report and the `PLAN.md` note rode on the change pull request** (#110) as well as this notes-only one, because Dan ended the session before the merge question; this notes-only pull request carries the deploy result.

## Verify results

1. **Approval, record and data checks:** `test/drawing-approval.test.js`, `test/guns.test.js` and `test/data.test.js` pass 48 of 48 on the final commit.
2. **Full suite.** The pull request's Checks run on head 5cae41a (https://github.com/isleofdan/range-day/actions/runs/49763470205), read at 18:50 JST (09:50 UTC): every test job passed (rest, bench, playback, browser, day, near, scene-shots, scene-scale, scene-rest), and screenshot shards 1, 2, 3, 5 and 6 of 6 passed. Shard 4 was still running at that time. In this session's own run, 227 of 228 tests passed before the session time limit stopped it. The one failure was this report's wording (`test/report-shape.test.js`), since fixed: 2 of 2.
3. **Per-rifle pictures.** Each picture sets before and after side by side for the bench, the shoulder and the close view, at 412×915 and 1280×800:
   - X95: https://github.com/isleofdan/range-day/blob/main/docs/reports/range-day-thirty-five/iwi-x95-before-after.png
   - SAR: https://github.com/isleofdan/range-day/blob/main/docs/reports/range-day-thirty-five/iwi-tavor-sar-before-after.png
   - BCM: https://github.com/isleofdan/range-day/blob/main/docs/reports/range-day-thirty-five/bcm-ar15-before-after.png
   - Wooden Vepr (7.62x54R): https://github.com/isleofdan/range-day/blob/main/docs/reports/range-day-thirty-five/molot-vepr-54r-before-after-r2.png
   - Vepr 7.62x39: https://github.com/isleofdan/range-day/blob/main/docs/reports/range-day-thirty-five/ak-762-before-after-r1.png
   - The single pictures behind each one are in the same folder.
4. **Expansion rifles:** their look is unchanged. The shared builder draws only rifles that have a `drawing` section, and none of the six has one.
5. **`/alive/guns`:** not read from this session. Until the drawings are on the Spine it would list the five drawn rifles as differing (the comparison above). The next session reads it after writing them.
8. **Deploy:** run 49769329192 succeeded at 19:04 JST (10:04 UTC), its checks and its sign-in-through-the-form step included.
6. **Frame time:** not measured, so whether the drawing cost changed is not established. The existing frame script (`scripts/picture-measure.mjs`) times the view through a sight, where the drawn rifle is not drawn. Timing the bench and shoulder views needs a new measurement, which the next session adds and runs before and after (listed under What the next session needs).
7. **Independent check (`check_result`):** the first check (job 20261216-092005-b9f3c8) returned six findings, all on this report: the record read-back, code evidence, picture links, check results, frame time and the match-view ask. This version answers each one. It is checked again on filing.

## Asks

1. **The 5.45's magazine: the long curved 30-round one, or the shorter one in your photograph?** Recommended answer: the long curved one, the magazine the 5.45's look notes name, with more curve than the rejected drawing.
2. **More detail on the rifles in the match view?** Recommended answer: yes, as its own piece of work, briefed by the chat.

## What the next session needs

- **Start from `main`**: the five passed rifles and the generator are merged there. Read `scripts/rifle-drawings.py`, `docs/GUNS-LOOK.md` and `docs/approvals/drawings.json` first.
- **Finish the 7.62x39's trigger guard.** Dan: the guard must reach the grip ("Still doesn't meet"). In the drawing the guard's rear end (along 13.7 to 13.8 inches) and the grip's front (along 12.0 to 13.85) only touch at the top. The guard's bottom bar must run back into the grip's front face.
- **Redraw the 5.45.** Dan: "a little cartoonish and blocky. You didn't put enough curve into the magazine". Its trigger guard must meet the grip, also Dan's word. Work from his sharp side-on photograph (gray two-piece handguard and grip); ask him to send it again, since photographs are not kept.
- **Draw the .22.**
- **Measure frame time** on the bench and shoulder views at 412×915, before (main) and after (this branch), and report both figures.
- **First, write each passed drawing to its Spine gun record** (the deploy is done; the records are 85 to 210 KB each, so send them one at a time, or by a route that takes a file):
  - Read the record with `list_records`.
  - Change only `fields.game`.
  - Use `update_record` by id.
  - Then `/alive/guns` must show "differs from data/rifles.json: none".
- **Environment notes:**
  - Playwright here looks for browser build 1194 but 1243 is installed; link the paths before any browser suite.
  - Run the full `npm test` in the background.
  - Use `scripts/gun-looks.mjs <dir> after <rifle-id>` and `scripts/before-after.py` for each round's pictures.
  - Run `python3 scripts/rifle-drawings.py <id>` to try a drawing, then `git checkout data/rifles.json` so the file holds only passed drawings.

## Closing message to Dan

Five rifles are redrawn and passed: the X95, the SAR, the BCM, the wooden Vepr and the Vepr 7.62x39. The wooden Vepr now has its 23.2-inch barrel, and that is already live. The 5.45, the 7.62x39's trigger guard and the .22 go to a new session. The drawings show on your screen once that session copies them into your gun records.

Needed from you: nothing to decide.
