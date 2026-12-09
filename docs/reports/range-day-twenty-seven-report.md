# FIELD REPORT — range-day-twenty-seven — 2026-12-09

**The match is live, and Dan's phone check passed, with one design fault he found.** Holding Steady zooms the view about ten times on every match gun, although none of their sights magnifies (details below). Fixing that is the next session's first job.
- Change pull request: https://github.com/isleofdan/range-day/pull/87. It was merged on Dan's typed line at 20:30 JST (11:30 UTC) and deployed by the Deploy workflow, run 48292037996, which succeeded.
- The production check (run 48293397664) passed.
- **The independent check could not run.** All three result-check runs (jobs 20261209-115655-d5d161, 20261209-115856-6dd1e4 and 20261209-120002-7ec653, pull request #87) failed with "codex exec exited 1: workspace routing discovery unauthorized (401)". The checker's Codex sign-in on agent-machine-dan is still refused (card codex-checker-login). Nothing in this report was checked by it, so it is not a pass.

## What stands

- **`/match`** is a third mode of the firing line's page, after the playback. The sights, the engine (`public/engine.js`), recoil, sound, records, the automatic pick and the controller are all the line's own. No screen has maths of its own.
- **The stage** (`data/courses.json` `matchStage`; its rules in `public/match.js`):
  - one bay, about 30 by 20 yards, beside the canyon course's shelter;
  - five walls, which stop both walking and bullets;
  - three falling steel, three ringed papers and two no-shoots.
- **Walking:** first person, gun at the ready.
  - Move with the on-screen stick, the controller's left thumbstick, or W/A/S/D and the arrow keys.
  - Look around by dragging the view, with the right thumbstick, or by tilting the phone.
  - Steady, or the left trigger, brings the gun up to its own sight picture. With the gun up, the right thumbstick moves the aim finely.
- **The clock:** a random 1.5 to 3 s after Start comes the shot timer's beep, and the clock starts. It stops by itself on the last required hit (every steel down, every paper hit).
- **The score:** time + 5 s per no-shoot hit + 10 s per required target never hit (when the run is ended early). The end screen spells out the time, each penalty in words, and the total, with "Run it again" and "Back to home".
- **Reload:** B, or the on-screen Reload button.
  - It takes about 2 s, with a clicking sound, and the rounds come out of the day's box.
  - An empty gun only clicks, and Fire is grey outside a run.
  - Each gun's magazine count is a sourced figure (`magazineRounds` in `data/rifles.json`): the Jericho 16, the XD-S 7, the two XDs 16, the 1911 8, the BCM 30 (an estimate, marked), the Tavor SAR and the X95 30.
- **Home:** a **Match** button for the eight guns the stage is shot with.
- **Records:** runs and shots go into the open day (`matches`, `matchGun`, and shots with `place: "match"`; see `docs/RECORDS.md`). The day's page lists the runs and has a "Back to the match" button.
- **The gun records in the Spine:** the eight match guns' `fields.game` were updated with `magazineRounds`, after reading them with `list_records`; nothing else changed. `/alive/guns` on the live site, read by Dan: "guns from the Spine: 18 records, 18 in the game, 0 not modeled · … · differs from data/rifles.json: none".

## UI review

Each screen was checked against the eight `ui-review` questions. The screenshots are in `docs/reports/screenshots/`: `match-walking`, `match-gun-up`, `match-end`, `day-match` and `home-match`, phone and computer. The sideways views at 800×330, 740×340 and 915×412 were looked at in this session.

**The match, walking (gun carried)**
1. Speed of the frequent action: walking and looking are one thumb each (the stick, or the controller's two sticks).
2. Recovery: "End the run" is always one tap; letting go of Steady returns you to walking.
3. Finding the tool: Start and Reload sit under the view upright, and in the right column sideways.
4. Orientation: a walled bay, with the targets visible downrange.
5. Feedback: the line under the view counts steel down and papers hit.
6. Interruption: none. The clock stops by itself.
7. Thumb reach: the stick sits at the lower left of the view. At 800×330 every control is reachable (tested).
8. Defaults: the first gun and its first sight and load.
- **Found and fixed before the merge:** Fire looked live before the beep and after the end (it is now grey); and the first hint gave the firing line's "hold off the target" instruction while walking (it now says how to walk and look).

**The match, gun up.** One fault, found by Dan; see "What the brief got wrong". Otherwise:
1. Speed: Fire is one tap or the right trigger.
2. Recovery: let go of Steady.
3. Finding the tool: the target tag shows the target the aim settled on and its distance.
4. Orientation: **fails.** The view jumps about ten times closer.
5. Feedback: hits ring and fall; holes show on paper.
6. Interruption: reload blocks Fire for about 2 s, as it should.
7. Thumb reach: as walking.
8. Defaults: the target nearest the eyes' line.

**The end screen:** time, each penalty in words, and the total. The two buttons are side by side and fit at 800×330 after the fix.

**Home and the day's page:** the Match button sits under Zero bench and Firing line. The day's page lists the runs with their times.

## What the brief got wrong

- **The pistol bay as the model for the gun-up view carried the line's narrow sight view into a walking game.** The line shows an iron sight's view at 35 ft wide at 100 yards (about 6.7 degrees) and the red dot's at 50 ft (about 9.5 degrees). The match walks at 70 degrees. So Steady zoomed about ten times, for every match gun. Dan, on his phone, 9 Dec: "suddenly the view zooms compared to where I was running … I'm doing this shit with iron fucking sights … I don't know where the fuck I'm aiming. It's this discontinuity in my field of view." The aim itself does not jump: the center of the view stays where the eyes looked. The magnification is the whole fault, and it is a fault of this session's build: the brief did not ask for it, and the session never looked at the change between the two views.

## Deliberate divergences

- The gun cannot walk while up: bring it up, shoot, let go, walk.
- A match shot writes no data-book line and no cold-bore line: a stage is not a zeroing record.
- B reloads in the match only, as the brief says. The on-screen Reload stays beside it, in case Android ever treats B as Back (on Dan's phone it did not).

## Verify results

- **Automated tests** (`test/match-browser.test.js`), 6 of 6 passing:
  - a scripted run equals the worked example (21.4 s), with each strike within 0.02 in of the engine's own figure;
  - a no-shoot hit gives 26.4 s; ending early at 15 s gives 55 s (4 targets never hit × 10 s);
  - a wall stops walking at its face, and a shot at steel behind a wall records `wall: 'left-wall'`;
  - reload: the box falls by one magazine at the start, an empty gun clicks, Fire does nothing while reloading, the gun is full after about 2 s, and the box falls by a second magazine;
  - every control is touchable at 800×330, 740×340, 915×412, 412×915 and 1280×800, with the gun carried and mounted (a 36 px floor; the line's own sideways buttons are 38 px);
  - the home door shows for exactly the eight guns.
- **The Checks workflow on #87** (head 3d12cd8): 15 of 15 jobs succeeded, including six screenshot shards (`docs/reports/screenshots/` refreshed for the match states).
- **The local full suite** was stopped at the session's two-hour limit for one command. Before that, two `spine-guns` tests failed with "address already in use" (port 8995), from a screenshot run in this session using a nearby port at the same time. Both pass in the Checks workflow.
- **Frame times** (`scripts`-style measurement in a scratch script, headless Chromium with software drawing; no graphics chip, so a phone is faster; the average and the 95th percentile, in ms):

| size | picture | main /line | branch /line | /match carried | /match gun up |
|---|---|---|---|---|---|
| 412×915 | full | 189.9 / 250 | 182.3 / 250.1 | 253.9 / 383.3 | 161.3 / 200 |
| 412×915 | light | 81 / 100 | 79 / 100 | 79.4 / 100 | 77.4 / 100 |
| 412×915 | plain | 16.6 / 16.7 | 16.6 / 16.7 | 16.7 / 16.7 | 16.6 / 16.7 |
| 800×330 | full | 148.6 / 200 | 148.9 / 183.4 | 213.1 / 266.7 | 157.9 / 216.7 |
| 800×330 | light | 68.9 / 83.4 | 60.9 / 83.4 | 75.1 / 83.4 | 69.2 / 83.4 |
| 800×330 | plain | 16.6 / 16.7 | 16.6 / 16.7 | 16.6 / 16.7 | 16.6 / 16.7 |

  The firing line is unchanged against `main`. Walking in the full picture is 34 to 43% slower than the line (the wide view draws more of the course). The light and plain pictures match the line.
- **Production check:** run 48293397664 succeeded. Plain picture: the view drew 1,489 samples in 79 colors, and the Aim switch and Fire were there. Full picture: drew.
- **Deploy:** sign-in 303, the picture file 200 (629,096 bytes), `POST /crash-test` 500. The deploy's own `/alive/guns` read at 11:32 UTC listed the eight guns as differing, because the Spine records were updated after the deploy, as the rules order. Dan's read at 11:52 UTC: "differs … none".
- **Dan's phone check with the controller** (9 Dec, 20:40 to 20:55 JST):
  - the Match button shows for the XD-S;
  - both thumbsticks walk and look as expected;
  - B reloaded and was not taken as Back;
  - the end screen shows the time, each penalty and the total, with both buttons.
  - He then reported the Steady zoom.
- **`check_result`:** three runs, all failed with the 401 above. The first (20261209-115655-d5d161) was sent with a placeholder report before this report was written; the second and third checked this report (event 3566).

## Asks

1. **Open and merge this session's notes** (the report and the PLAN.md note; no code, so merging deploys nothing)? Recommended: yes. Opening it from this session needs Dan's yes for the GitHub request.
2. **For the planning chat: the Steady zoom.** Dan, 9 Dec: "Maybe it doesn't need to be dealt with in this session. Maybe it just goes on the card for the next." It is on the card. Recommended fix: keep the walking field of view for every sight that does not magnify (iron, red dot, SeeAll), with the sight drawn at that scale; the 3x magnifier is the only sight that narrows.
3. **For the planning chat: magazine counts.** California sells these guns with 10-round magazines; the game uses the makers' standard counts (16, 7, 8, 30). Recommended: keep the makers' counts unless Dan's own magazines are 10-rounders. In that case each gun's record takes 10, with that basis written beside it.

## What the next session needs

- **The zoom fix, proven by this test** (written into `test/match-browser.test.js` in that session):
  - Scope: for each of the eight match guns and each of its sights that does not magnify.
  - Read the scene's field of view and the screen position of one fixed stage point on the frame before Steady and on the frame after.
  - Fail if the field changes by more than 1% or the point moves more than 2 px.
  - The magnifier is the only sight allowed to narrow.
- **Walking in the full picture is 34 to 43% slower than the line in the test browser.** Measure it on Dan's phone before any work on it.
- Still queued: moving steel, a second stage, transitions between stages, the long-range rifles in the match, and picture work.

## Closing message to Dan

The match is live, and every phone check you ran passed: the Match button, both thumbsticks, B to reload, and the end screen. The jump in view when you hold Steady is on the card as the next session's first job. The fix is to keep the view exactly as wide as when you're walking, with a test that fails if it ever jumps again.

Needed from you
1. Open and merge this session's notes (the report; no code, nothing deploys)? yes / not yet
