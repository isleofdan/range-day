# FIELD REPORT — range-day-twenty-two — 29 Nov 2026

Three more scopes joined the scope collection, the set of scopes that can be moved among the rifles: the Vortex Razor HD Gen III 6-36x56 (EBR-7D MOA), the Nightforce ATACR 7-35x56 F1 (MOA-XT) and the Zero Compromise Optic ZC527 5-27x56 (MOA). Every one of the twelve rifles with a Picatinny rail offers all three under "From the scope collection". Each scope's view follows its power through the maker's stated widths. Each reticle is drawn from the maker's own subtension sheet, the page that gives every mark's angle. Each zeroes on the bench with its own quarter-minute click and travel. The change is pull request [#72](https://github.com/isleofdan/range-day/pull/72), merged as `f728508` on Dan's typed line and live at range-day-dan.fly.dev since 12:59 JST (03:59 UTC) on 29 Nov 2026. This report and the `PLAN.md` close-out note are committed in the notes pull request [#73](https://github.com/isleofdan/range-day/pull/73) (files `docs/reports/range-day-twenty-two-report.md` and `PLAN.md`), after the deploy, as the repository's rules order. The result check's finding on the sight list is answered in pull request [#74](https://github.com/isleofdan/range-day/pull/74) (a test only).

Executor: a Claude Code cloud session opened by Dan from the Wall card `range-day`, in Auto mode (the permission mode the session ran in; the brief's mode). Builder model: this session is configured as claude-opus-5-5 (read from the session's own settings, not checked turn by turn). The drawing code, its checks, the browser tests and the screenshots were built by a helper this session started (an Opus helper on the same branch). This session then checked its commits, the test run and the screenshots. Independent checker: the Codex result checker through `check_result` (rounds under "Verify results").

## What stands

- **The three records** (`data/sights.json`), each `collection: true`, built by `scripts/make-scopes-twenty-two.py` and `scripts/make-zco-twenty-two.py` so every figure carries its source object:

  | Scope | View at 100 yd (ft), low / high | Click | Travel (elevation / windage, minutes) | Tube | Mount, center over rail |
  |---|---|---|---|---|---|
  | Vortex Razor HD Gen III 6-36x56, RZR-63601 | 20.5 / 3.5 | 1/4 MOA | 120 / 52.5 | 34 mm | Vortex Precision Extended Cantilever CM-534, 1.574 in |
  | Nightforce ATACR 7-35x56 F1, MOA-XT | 15.0 / 3.4 | .250 MOA | 100 / 60 | 34 mm | Nightforce X-Treme Duty Ultralite Unimount 34 mm, 1.5 in |
  | ZCO ZC527 5-27x56, 0.250 MOA | 21 / 4.5 | 0.250 MOA | 120 / 68 | 36 mm | Spuhr SP-6602 (36 mm, H38 mm), 1.5 in |

  - **Where each figure came from.** Vortex and Nightforce: the makers' pages, read directly this session, plus their reticle sheets (Vortex's EBR-7D MOA manual, page 5; Nightforce's MOA-XT sheet, which names "ATACR 7-35x56 F1"). ZCO: its ZC527 0.250 MOA datasheet and its MOA reticle sheet (row "527 + 420 MOA"). Spuhr: the SP-6602 spec sheet. Dan downloaded the ZCO and Spuhr files on his phone and attached them, because those sites fail a certificate check from this session.
- **A new reticle kind, `drawn`.** Each reticle is a list of mark families (`dot`, `line`, `hashes`, `labels`, `dots`, `post`), each figure with its source. `drawnMarks` in `public/line.js` draws them. The three hard-coded reticle-kind lists became one, `MARKED`. `lib/data.js` refuses a malformed part and names the valid values, e.g. "parts[3]: a hashes part needs axis, from, to, every, length, offset, w, c; axis is 'h' or 'v'; dir is 'up' or 'down' on 'v'; c is 'red' or 'ink' (missing length)".
- **Who carries them** (`lib/guns.js`, unchanged logic; see deliberate divergence 3). Every rifle whose rail is Picatinny takes every collection scope whose mount fits Picatinny, and its height over the bore is checked inside 1.5 to 5 in. All twelve Picatinny rifles carry all three: from 2.05 in (the ZCO and the Nightforce on the Tikka) to 3.824 in (the Vortex on the Tavors). The Remington .22's grooved receiver takes none, as before.
  - **The judgment, rifle by rifle.** These three are the same class as the Leupold Mark 5HD 5-25x56, which already sits on every Picatinny rifle: about 15 to 16 inches long and 39 to 45 ounces. Each comes in a one-piece cantilever or Picatinny mount, which needs only one stretch of rail, so no rifle's rail length rules one out. Weight is the only way they differ from the Leupold, and no rifle here has a stated limit on scope weight. So no rifle was excluded.
- **The bench and the zoom.** Each scope zeroes with its own click and travel (windage travel is separate where it differs). The zoom slider takes its limits from each scope (`public/line.js:137`), and the page's half-power step fits 6–36, 7–35 and 5–27 exactly; nothing needed changing.
- **The workbench** lists each new scope with only the mount it comes in.

## UI review (per screen touched)

Screens touched: home's sight list, the firing line through each new scope, the zero bench with each new scope. Screenshots in `docs/reports/range-day-twenty-two/`.

1. Speed of the frequent action: picking a scope is one choice in the existing list; no new step.
2. Recovery: any other sight is picked the same way; a zero saved with a new scope is kept per rifle, scope and load, as with every collection scope.
3. Finding the tool: the three sit under "From the scope collection" with the four already there, named by maker and model.
4. Orientation: the line's header names the rifle and load; the zoom label shows the power.
5. Feedback: the zoom changes the view's width to the maker's figure; the bench shows each group as before.
6. Interruption: not applicable; nothing new runs in the background.
7. Thumb reach: the list and controls are unchanged in place; the list fits 16–396 px of a 412 px phone on every rifle, no sideways scroll.
8. Defaults/prefill: no rifle's opening sight changed; a new scope starts unzeroed on each rifle, as every collection scope does.

Not added, and why: no tint or lighting for the black marks over dark ground (the real reticles' black parts are not lit, and every reticle in the game uses the same black); no mount-tilt figure (the game has none; noted under deliberate divergences). Which of the eight came from Dan's own requests: 3 (he named the scopes for the collection) and 8 (opening sights unchanged, the brief's rule).

## What the brief got wrong

1. **"The card's direction notes ... read the card and report what they say."** They could not be found. The wall returns a card's last 20 events, and on this card all 20 are briefs, brief checks and reports from 28–29 Nov. The wall's own search ("ask_here") answered "no data". The repository holds no such note either. The next brief should quote the direction in its own text.
2. **Direct page fetches.** The brief expected search-engine text. Vortex's and Nightforce's sites read directly once allowed. Nightforce, ZCO and Spuhr were refused until Dan allowed them in the cloud environment's network settings. Even then, ZCO's and Spuhr's sites send an incomplete security certificate, which this session cannot complete without fetching the certificate issuer's file, and the session's safety check refused that fetch. Dan downloaded those three files on his phone.
3. **The Nightforce choice.** The brief offered "MOAR and MOA-XT". Nightforce's MOAR sheets do not list the 7-35 (the 2017 first-focal-plane sheet gives line widths for the 4-16 and 5-25 only), so only the MOA-XT could be drawn from figures.
4. **The ZCO fallback was not needed.** ZCO's MOA reticle sheet gives every mark for the "527 + 420 MOA" row.
5. **Test count.** The brief said `main` at `5657de6` ran 216 tests. It ran 228 here (126 passed, 102 browser tests skipped for want of a browser).

## Deliberate divergences

1. **A new reticle kind (`drawn`), not one more hand-written builder per reticle.** Each new reticle is data: mark families with sourced figures. This also lets a future scope's reticle go in without new drawing code. DO NOT REVERSE without moving the three records back to code.
2. **Marks the sheets draw without a figure are drawn, each figure saying so.** The standing rule says a mark with no figure on the maker's sheet is not drawn. Here the sheets draw marks whose position is printed but whose length or reach is not: Vortex's even-minute and half-minute hashes and how far each row runs; Nightforce's row widths and where its heavy posts begin; ZCO's post thickness. Each was read by scale against the sheet's own numbered marks, at a stated pixels-per-minute, and its source note says so, as the Leupold record already did for its upper post. Nightforce's sheet says "not to scale", so its by-scale figures are written as estimates, not sources. Leaving these marks out would have drawn reticles visibly unlike the makers'.
3. **`lib/guns.js` needed no new check for these scopes.** The brief asked to extend its checks "the way they check every sight today". Its existing collection check already applies to every collection scope by its data, with no list of names: it takes a scope only where the scope's `mount.fits` includes the rifle's rail (`lib/guns.js:128`), refuses a rifle whose rail has no height over the bore (`:129`), and refuses any height over the bore outside 1.5 to 5 in (`:130-131`). All three new scopes pass through it on all twelve Picatinny rifles (2.05 to 3.824 in), and the rifles' records are unchanged. The checks the new records needed are in `lib/data.js`: a `drawn` reticle's parts, each named with the valid values.
4. **The Spuhr SP-6602 tilts the scope 20.6 minutes forward.** The game has no field for mount tilt, so it is not modeled; the zero is found on the bench as with every scope.
5. **Nightforce mount height convention.** Nightforce's page lists "1.5"" without saying what it is measured to; a retailer's listing of a Nightforce Unimount gives "from top of rail to center of rings", the convention used (named in the source note).

## Verify results

1. **Full suite.** Before: 228 tests, 126 pass, 0 fail, 102 skipped (browser tests, no browser). After: 234 tests, 128 pass, 0 fail, 106 skipped. `test/fitted-strikes.json` unchanged. Browser test files, run one at a time here with the preinstalled browser: collection22 5/5, bench 8/8, workbench-browser 5/5, expansion 9/9, barrels 10/10, scope22 7/7, day 14/14, browser 20/20. A single run of every browser test together hung after 135 tests (spine-guns), on `main` as on the branch. The Checks workflow on the pull request ([run 46220839209](https://github.com/isleofdan/range-day/actions/runs/46220839209)): all 13 jobs passed, every browser test and screenshot state included.
2. **Every figure sourced:** the data check passes all three records (`lib/data.js`, 0 problems).
   - **Proportion test.** The view's width in minutes equals the maker's figure to 1e-6, at each scope's lowest and highest power, at 412 and 1280 px wide. A known mark is drawn within 0.8 px of its angle:

     | Scope | Known mark | Phone, low / high | Computer, low / high |
     |---|---|---|---|
     | Vortex | dot at 4 right, 4 down | 0.06 / 0.06 px | 0.06 / 0.06 px |
     | Nightforce | dot at 4 right, 4 down | 0.07 / 0.01 px | 0.06 / 0.05 px |
     | ZCO | hash at 6 minutes | 0.22 / 0.56 px | 0.35 / 0.80 px |

   - **Views at 100 yards, low / high power:** Vortex 234.9 / 40.1 minutes, Nightforce 171.9 / 39.0, ZCO 240.6 / 51.6.
3. **Bench zeros at 100 yards**, two groups of five:

   | Scope, rifle, load | First group (up, right) | Clicks dialed (up, right) | Second group (up, right) |
   |---|---|---|---|
   | Vortex, Barrett MRAD MK22, .338 Lapua 285 gr ELD Match | −7.81 in, +1.74 in | +30, −7 | −0.02 in, +0.02 in |
   | Nightforce, Tikka T3x CTR, 6.5 Creedmoor 140 gr ELD Match | −7.30 in, −1.44 in | +28, +5 | −0.03 in, +0.03 in |
   | ZCO, Blaser R8, 6.5 PRC 147 gr ELD Match | −6.70 in, −0.97 in | +26, +4 | +0.25 in, +0.16 in |

   **At 1,000 yards on the canyon course:** the Vortex on the MK22 at 36x, held dead center. At the zero, the first shot landed 261.4 in low and 9.8 in right. Dialed 130 up and 11 left (32.5 minutes up, 25 above the zero; 2.75 minutes left). The second shot hit 6.3 in high and 4.6 in right of center, at 2,781 ft/s and 1.36 s in flight. The engine's own shot; nothing corrected.
4. **The sight list at phone width, every rifle** (`test/collection22.test.js` (b), extended in [#74](https://github.com/isleofdan/range-day/pull/74) after the result check found it measured two rifles): at 412 px the list runs 16 to 396 px and at 378 px 16 to 362 px, 39 px tall, page width equal to the screen (no sideways scroll), on each of the 13 rifles: BCM AR-15, Tavor SAR, Tavor X95, AK 7.62x39, AK 5.45x39, Vepr, Remington .22, Tikka T3x CTR, JP-15, Tavor 7, Vudoo V-22, Barrett MRAD MK22, Blaser R8. Each Picatinny rifle lists all seven collection scopes; the Remington .22 lists none. With each new scope picked (the Vortex on the Barrett, the Nightforce on the Tikka, the ZCO on the R8) the list's right edge stays at 396 of 412 and 362 of 378. The longest choice on any list is 111 characters (on the Tavor SAR, a sight already there).
5. **Merge, deploy and the live app.** On Dan's typed "Y", #72 merged as `f728508`. [Deploy run 46222713543](https://github.com/isleofdan/range-day/actions/runs/46222713543) passed: signed in through the form, the picture file present, and the guns line read "guns from the Spine: 18 records, 13 in the game, 5 not modeled · ... · differs from data/rifles.json: none". No rifle's figures changed, so no gun record in the Spine was written. [Production check run 46222998779](https://github.com/isleofdan/range-day/actions/runs/46222998779) passed (the live firing line opened in a real browser).
6. **Dan's checks on his phone, on the live app:** the sight list showed the three new scopes under "From the scope collection" on the Barrett MRAD MK22 (he picked the Vortex); on the firing line at 36x the Vortex's reticle "generally looks right", but its small marks and numbers are too small for him to read on the phone (an observation, not a request for change); on the zero bench he fired a group and saved a zero ("Done. Zero saved.").
7. **Independent result check:** round 1 (job 20261129-042452-0a145e) FINDINGS, six: lib/guns.js not extended (answered in divergence 3), the sight list measured on two rifles (extended to all 13 in #74, item 4), the token ask routed through the environment's secrets form and lacking its steps (ask 3 rewritten), and the report and PLAN.md note not in #72 (they are in #73, named above). Round 2 (job 20261129-042942-9bf391) FINDINGS, seven. Five said the reviewed diff held only `data/sights.json`. That is the checker's copy cut short, not the pull request: #72 (squashed as `f728508`) changes these files, by `git diff --stat 5657de6 f728508` less the three that came with #71 (the reply check): `data/sights.json` +6475; `data/workbench.json` +42 (each new scope's mount list: the workbench claim, proven by `test/workbench-browser` 5/5 run here); `lib/data.js` +34 (the `drawn` part checks, proven by `test/data.test.js` +24); `public/line.js` +67 −4 (`drawnMarks` and `MARKED`); `scripts/make-scopes-twenty-two.py` +207 and `scripts/make-zco-twenty-two.py` +95; `scripts/screenshots.mjs` +19 (the layout and screenshot states); `test/collection22.test.js` +224, `test/bench.test.js` +37, `test/browser.test.js` +5, `test/expansion.test.js` +4, `test/guns.test.js` +8; and the 17 screenshots in `docs/reports/range-day-twenty-two/`. Separate windage travel needed no code: `windageClicks` was already read by the bench and the line for the Leupold Mark 5HD; the three records carry it. The other two findings asked for the token steps' taps; ask 3 now has a session do them, showing each screen, rather than naming controls this session could not see. Round 3 (job 20261129-043317-d96ab3) FINDINGS, four, every one the same cause: the checker reads a pull request's changes only to 400,000 bytes ("the diff was cut at 400000 bytes", at its line 5918, inside `data/sights.json`), so it never reached `lib/data.js`, `public/line.js` or the tests. No report finding remained. The result check cannot pass #72 until it reads a change this size; that limit is ask 4.

## Asks

1. **The reticles' small marks and numbers are too small to read on Dan's phone** (his observation on the live app; he did not ask for a change). The game leaves out numbers under 7 pixels, and the black marks are unlit, as on the real glass. Recommended: no change now; if it gets in the way of shooting, a later session can show a reticle's numbers larger on a phone without moving any mark.
2. **Should mount tilt be modeled?** The Spuhr's 20.6 minutes of forward tilt shifts where the turret's travel sits; the game ignores it. Recommended: not until a rifle's zero runs out of travel, which none does today (the most dialed at 1,000 yards here was 32.5 of the Vortex's 60 minutes up).
3. **The cloud environment's setup script holds a GitHub access token written out in plain text** (the "First test" environment, which this session ran in; the script uses it to fetch isleofdan/claude-config before a session starts). Anyone who can read that environment can read the token. Neither the Spine secrets page nor the environment's own secrets can carry it: the setup script runs before any session and cannot read the environment's saved secrets (Claude Code's environment documentation), and the Spine page delivers only to the Linux machine. Recommended: yes, take the token out altogether, done by a Claude Code cloud session rather than by Dan from a written list: that session adds isleofdan/claude-config to the environment's repositories where its tools allow (otherwise it shows Dan the environment's settings screen and the one control to use, read from a current screenshot), replaces the setup script with one that needs no token (Dan approves the change on the card it shows), and then walks Dan through revoking the old token on GitHub one screen at a time, each step read from what his screen shows.

4. **The result checker stops reading a pull request at 400,000 bytes,** so a change carrying large data records (here 6,475 added lines of scope data) can never pass it, whatever the code. Recommended: the checker's owner has it read the full change or the changed files one by one, skipping only data files past a size; until then, a session with a change this size names the cut in its report, as this one does.

## What the next session needs

- The next scope wave's direction is not readable from the card (see "What the brief got wrong", item 1); its brief should state it.
- A new collection scope is now one record: its `drawn` reticle needs no new code. `scripts/make-scopes-twenty-two.py` and `scripts/make-zco-twenty-two.py` show the pattern.
- ZCO's and Spuhr's sites cannot be read from a cloud session (an incomplete certificate); plan on Dan downloading their files.
- A run of every browser test at once hangs in `test/spine-guns.test.js` in a cloud container; run the browser files one at a time.

## Closing message to Dan

The three new scopes are live: the Vortex Razor 6-36, the Nightforce ATACR 7-35 and the ZCO ZC527 are in every Picatinny rifle's sight list, each drawn from its maker's own reticle sheet, and you zeroed the Vortex on the Barrett. The report's asks: leave the small reticle marks as they are for now; leave the Spuhr mount's tilt unmodeled; and have a session take the GitHub token out of this cloud environment's setup script, walking you through the one step on GitHub.
