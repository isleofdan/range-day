# FIELD REPORT — range-day-twenty-one — 29 Nov 2026

Every rifle now sounds like itself. A shot's boom, crack and the action's
noise after it are worked out from the firing rifle's own figures: the
bullet's weight and true speed from its barrel, the bore, the barrel's
length, and a new field saying how its action works. And the two bugs Dan
hit on his phone are fixed: a second finger on the view no longer jerks
the aim, and the dirt mound behind each steel plate now stands clear of the
plate. Everything is in pull
request [#69](https://github.com/isleofdan/range-day/pull/69), merged as
`a82bab1` on Dan's typed line and live at range-day-dan.fly.dev since the
Deploy run of 29 Nov 2026, 01:29 UTC. The thirteen gun records in the
Spine carry the new `action`, and the live app reads them with no
difference from `data/rifles.json`. This report and the PLAN.md note
go in through the notes pull request
[#70](https://github.com/isleofdan/range-day/pull/70).

Executor: a Claude Code cloud session, opened by Dan from the Wall card
`range-day`, in Auto mode (the brief's mode; the session could edit,
commit and push). Independent checker: the Codex result checker, reached
through the Spine tool `check_result`; its rounds and verdicts are under
"Verify results". Sources were read through the search engine's indexed text,
as the brief allowed; no page fetch and no environment change was made.

## What stands

- **The two-finger aim bug** (`public/line.js`, step 1). A drag on the
  view now belongs to the finger that started it: the view's touch handlers
  record that finger, ignore a second finger's touch, move and lift, and end
  only when the first finger lifts. Before, every new finger re-anchored the
  drag and every finger's movement pulled the view, so a second finger
  mid-drag made the view jump back and forth. The spotting scope's drag
  goes through the same handlers and shares the guard. The zero bench has
  no such drag (`public/zero.js` has no pointer handlers on its view), so
  nothing there changed. A one-finger drag moves the aim exactly as before.
- **The steel-plate flicker** (`src/scene/things.mjs`, step 2). Each
  plate's dirt mound was placed as if it were neither turned nor bumped,
  0.2 m behind the plate. Turned (a random angle) and bumped, its nearest
  point stood anywhere from 18 cm in front of the plate's back to 12 cm
  behind it, well inside the 4 depth steps the repository's own rule asks
  for (`data/look.json`, depth) from 500 yards out. On a phone's 24-bit
  depth, dirt that close behind the steel shows through it in shifting dots.
  Each mound now works out its own nearest point from its vertices and is
  set back by 4 depth steps at its plate's distance plus the reach of the
  plate's swing when hit (its bottom edge swings back by up to the plate's
  height × sin 0.35, 16 to 31 cm here), and never less than the 0.2 m it
  stood back before. Its shape and size are unchanged; only its place
  moves back. The plates and their posts do not move, and no shot lands
  anywhere different. The swing's angle is now one named figure
  (`PLATE_SWING_MAX_RAD`) shared by the swing and the stand-off.
- **How each rifle's action works** (`data/rifles.json`, step 3).
  - All 13 rifles carry `action`: semi-automatic for the BCM, both
    Tavors, the Tavor 7, the JP-15, both AK-pattern rifles and the Vepr;
    bolt for the Remington .22, the Tikka, the Vudoo and the Barrett;
    straight-pull for the Blaser R8.
  - Each carries its page and the words read there (Brownells, IWI and
    American Rifleman, Wikipedia for the AK-pattern rifles whose model is
    not identified, Chuck Hawks for the Remington, Bass Pro for the
    Tikka, SSUSA for the Vudoo, Barrett, Blaser).
  - `lib/guns.js` accepts the field and refuses a kind it does not know.
    It stays optional there, so a gun record written before it still
    loads (it then makes no mechanism noise). `test/data.test.js` fails
    a playable rifle without one, and proves the check bites.
- **The shot's sound as numbers** (`lib/sound.js`, step 4).
  - `profile(data, rifle, load)` answers the boom (gain, start and end
    pitch, length), the crack (gain, filter start and end, length) and
    the action's noise (a list of short timed bursts).
  - Muzzle energy is grains × speed² ÷ 450,400, with the speed the engine
    flies: the load's speed from the barrel it is fired from (a build's
    or a barrel swap's, through `public/builds.js`'s `loadFor`).
  - Energy sets the boom's weight, pitch and length on a log scale from
    80 to 5,500 ft-lb; the bore deepens the crack; a shorter barrel
    makes the crack louder; the action picks the mechanism's noise.
    Every mapping's basis is written at the top of the file, with the
    loudness pages it rests on.
  - The same file runs in node for the tests and in the page, served at
    `/sound.js` behind the cookie.
- **Wired in** (step 5). The three places a shot sound is made — the live
  shot and the day played back (`public/line.js`), the bench shot
  (`public/zero.js`) — were reconfirmed by search and each passes the
  firing rifle and load. Each keeps its loudness (line 1, bench 0.5). No
  profile (an unknown rifle, or `/sound.js` missing) plays the old
  generic bang, figure for figure. The steel's ring, the miss's thud and
  the turret click are unchanged.
- **The retired UTG 2-7x44's reticle** (`data/sights.json`, step 6a) now
  says `focalPlane` "second" and `trueAtPower` 10, from the same Leapers
  manual the BugBuster cites. No rifle offers this scope; nothing changes
  on screen.
- **The leftover branches** (step 6b): sorted, not deleted. See
  Deliberate divergences.

## What the brief got wrong

- **The brief changed after this session began.** The session opened on
  the card's newest brief at the time (event 3193: sounds and cleanups).
  A revised brief (event 3197, 23:42 UTC) added the two-finger bug and the
  plate flicker. Both are done here, after the sound work.
- **The plate flicker's numbers.** The brief put each mound's nearest
  surface about 2 cm behind the plate. Read from the built scene, the
  mounds are also turned at random, which brings their wider side forward:
  the nearest points ran from 18 cm in front of the plate's back to 12 cm
  behind it. The fix follows the code, as the brief said to.
- **"Markedly nonzero before" (verify 3's pixel count).** In this test
  browser, which draws in software, no plate-face pixel changed with the
  mound either before or after the fix (0 of about 126,000 to 143,000 per
  plate over twelve frames). It does not reproduce the phone's depth
  precision, as range-day-ten-c also found. The proof of the fault and the
  fix is the geometry test.
- **"The .338 Lapua and .375 H&H loads highest."** Worked out from the
  data, the .300 Norma Magnum 230 gr load from the Barrett's 26-inch
  barrel (4,550 ft-lb) carries more than the .375 H&H 300 gr DGX (4,365)
  and the .338 Lapua 300 gr (4,614 sits just above it). The top six loads
  are the three magnum cartridges together, with a .338 Lapua load the
  highest. The test asserts that order, not the brief's.
- **"A function you add to lib/ … nothing browser-bound in it"** — met,
  but the page needs the same numbers: a workbench build changes the
  barrel and the speed on the device, which the server never sees. So the
  lib file is also served to the page at `/sound.js`, the way
  `public/builds.js` already serves both.
- **Step 6b, deleting the leftover branches.** This app's own rules forbid
  a session from deleting a branch (`CLAUDE.md`: "Deleting a branch, here
  or on GitHub: leave it; Dan deletes branches"; `.claude/settings.json`
  denies `git push --delete`). A typed line cannot lift a permission rule
  inside the session. See Deliberate divergences.
- **The typed line leaves out the gun records.** Adding `action` changes
  every rifle's figures, and the app's rule is that such a change is
  written to each gun's Spine record in the same session
  (`CLAUDE.md`, "A rifle's figures change in two places"). The line asked
  of Dan names it.

## Deliberate divergences

- **Branches.** The work is on `claude/range-day-card-brief-acm5zj`, the
  branch this cloud session was given, not `range-day-twenty-one`. The
  notes go on the same branch, restarted from main after the merge,
  instead of a new `range-day-twenty-one-notes`, so no stray copy is
  left.
- **No branch deleted.** Of the 55 branches on GitHub besides this
  session's: `main`; 51 whose last commit is in a merged pull request;
  `range-day-twenty-notes`, whose two files match main exactly (its
  content went in through #68); and two kept because their commits are
  not on main: `range-day-eight-fetch` (the Ground workflow's downloaded
  candidate surfaces) and `range-day-eight-notes` (checker rounds of
  range-day-eight). The 52 fully merged ones are listed below for Dan, who
  deletes branches.
- **The 3D-scene file's tests counted from GitHub**, as range-day-twenty
  did: they run in software graphics here and take most of an hour (the
  two new mound tests also ran here on their own, before and after the
  fix).
- **Two older tests steadied, outside the brief's steps**, each its own
  commit, kept because without them this pull request's checks fail for
  reasons that are not its code, and approved by Dan's typed line by
  name ("with its two test fixes"):
  - `test/near.test.js` ("a steel hit writes one book line"): its count
    began before a probe shot that, with the day's random weather,
    sometimes hits the plate and writes its own line. It failed this pull
    request's `tests (near)` job (run on `60e0e87`) and failed 1 run in 6
    on main's own code here. The count now begins after the probe; the
    assertion is unchanged.
  - `test/day.test.js` (verify 6, "Back to the range"): it read the firing
    line's day the moment the Fire button appeared, before the page's
    script had set it; seen here ("RangeDayLine is not defined", line
    225). It now waits for the page's day, as the other tests do.
  Neither weakens what the test proves.
- **The PLAN.md close-out note** is in this pull request (`6d7cf65`) and
  is completed with the deploy's results in the notes pull request, the
  order `CLAUDE.md` fixes.

**The 52 fully merged branches** (none carries work that is not on main; checked with each branch's last commit against the merged pull requests' heads, and for `range-day-twenty-notes` its files against main): `ccr-6d28eeff-txft9m`, `ccr-70012eb7-4n8xri`, `ccr-8bf11ea5-zc6c5m`, `ccr-8bf11ea5-zc6c5m-notes`, `ccr-f2ea3998-tpyxa0`, `ccr-f981108b-yg0v0x`, `ccr-f981108b-yg0v0x-notes`, `claude/range-day-card-brief-5l031p`, `claude/range-day-card-brief-5s1ozs`, `claude/range-day-card-brief-g7vyih`, `claude/range-day-card-brief-jkjltu`, `claude/range-day-card-brief-phtl7g`, `claude/range-day-card-brief-t0goqt`, `claude/range-day-card-brief-t0goqt-notes`, `claude/range-day-card-brief-tu25t4`, `claude/range-day-card-brief-tu25t4-notes`, `claude/range-day-card-brief-w0mcee`, `claude/range-day-card-brief-xmfvcf`, `claude/range-day-card-brief-xmfvcf-aperture`, `claude/range-day-card-brief-xmfvcf-b-notes`, `claude/range-day-card-brief-xmfvcf-c-notes`, `claude/range-day-card-brief-xmfvcf-fenced`, `claude/range-day-card-brief-xmfvcf-hood`, `claude/range-day-card-brief-xmfvcf-notes`, `claude/range-day-four-notes`, `claude/range-day-one-notes`, `claude/range-day-three-notes`, `claude/range-day-two-fire`, `claude/range-day-two-notes`, `range-day-eight`, `range-day-eight-close`, `range-day-nine`, `range-day-nine-b`, `range-day-nine-b-notes`, `range-day-nine-notes`, `range-day-owners`, `range-day-seven-a`, `range-day-seven-b`, `range-day-seven-c`, `range-day-seven-notes`, `range-day-six`, `range-day-six-checks-limit`, `range-day-six-notes`, `range-day-six-notes-skip`, `range-day-ten`, `range-day-ten-b`, `range-day-ten-b-notes`, `range-day-ten-c`, `range-day-ten-c-notes`, `range-day-ten-notes`, `range-day-test-waits`, `range-day-twenty-notes`.

## Verify results

1. **The full test run, before and after**, complete: every test file,
   the 3D-scene file's tests counted from GitHub's runs (that file takes
   most of an hour in this container's software drawing).
   - Main at `e10cd47`: 216 tests, 0 failed, 0 skipped. Here: 202 tests,
     202 passed, 0 failed, every file but `test/scene.test.js`. On GitHub:
     `test/scene.test.js`'s 14 tests, its three groups all passed, in
     [run 46190369900](https://github.com/isleofdan/range-day/actions/runs/46190369900)
     on `852820f`, the code main holds (`e10cd47` added only the
     range-day-twenty report and its PLAN.md note to it).
   - This branch at `3b4ab95`: 228 tests, 0 failed, 0 skipped. Here: 212
     tests, 212 passed, 0 failed. On GitHub: `test/scene.test.js`'s 16
     tests, its three groups all passed, in
     [run 46207740305](https://github.com/isleofdan/range-day/actions/runs/46207740305),
     whose 13 jobs were all green. `6d7cf65` after it adds only the
     PLAN.md note.
   - The twelve new: two in `test/data.test.js` (the action field; the
     2-7x44's reticle), four in `test/sound.test.js`, two in
     `test/sound-browser.test.js`, two in `test/twofinger.test.js`, two in
     `test/scene.test.js` (the mounds). `test/guns.test.js` gained two
     assertions inside an existing test.
   - `test/fitted-strikes.json` is unchanged byte for byte (sha256
     `af0fea84…3efef9` on main and on this branch; `git diff e10cd47 --
     test/fitted-strikes.json` is empty).
   - Two older tests were steadied (see Deliberate divergences). Two
     other failures on GitHub, on the superseded `9645a0e`, came from
     jobs running across midnight UTC, when the game closes a day left
     open past its date (noted on the pull request).
2. **The two-finger bug, in a real browser signed in through the sign-in
   page** (`test/twofinger.test.js`): touches sent to the view as a phone
   sends them, down A, move A, down B, move B, up B, move A, up A, on the
   rifle and at the spotting scope. Finger B's three events left the aim
   exactly where it was, and finger A's drag landed where the same moves
   from one finger land (rifle: up 10.554 then 31.663, right -21.109 then
   -42.218 minutes of angle, both ways). On the old handlers the same test
   fails: finger B's move pulled the aim to 63.327 / -84.436.
3. **The plate flicker**: each mound's nearest vertex, read from the built
   scene on the canyon course (the rifle-line course has no 3D picture and
   so no mounds: `data/courses.json` gives it `pictureReady` false, "the
   rifle line keeps the plain picture", and `public/line.js` builds the
   scene only where `pictureReady` is true), against 4 depth steps at its plate's
   distance plus the swing's reach:

   | Plate | Before | After | Needed |
   | - | - | - | - |
   | 100 yd | 14.9 cm in front | 20.0 cm behind | 16.1 cm |
   | 200 yd | 16.1 cm in front | 20.0 cm behind | 17.3 cm |
   | 300 yd | 6.1 cm in front | 20.0 cm behind | 19.3 cm |
   | 400 yd | 6.0 cm behind | 22.1 cm behind | 22.1 cm |
   | 500 yd | 10.3 cm behind | 25.7 cm behind | 25.6 cm |
   | 600 yd | 11.7 cm behind | 35.3 cm behind | 35.3 cm |
   | 700 yd | 1.7 cm in front | 40.7 cm behind | 40.4 cm |
   | 800 yd | 8.4 cm in front | 46.6 cm behind | 46.4 cm |
   | 900 yd | 17.9 cm in front | 63.6 cm behind | 63.6 cm |
   | 1,000 yd | 18.1 cm in front | 71.2 cm behind | 71.2 cm |

   The test fails on the old placement at all ten plates and passes after.
   The pixel count (a strong-scope view of each plate from 700 to 1,000
   yards, twelve frames with the aim wandering, Full and Light): 0 face
   pixels changed with the mound, before and after (see "What the brief
   got wrong").
4. **The energy table** (`test/sound.test.js`, printed by the test):
   every playable rifle's every load, the muzzle energy from the load's
   grains and its speed from that rifle's barrel, lowest first.

   | Load @ rifle | Caliber | Grains | ft/s | Barrel in | ft-lb |
   | - | - | - | - | - | - |
   | cci-sv-40 @ remington-22 | .22 LR | 40 | 1070 | 20 | 102 |
   | cci-sv-40 @ vudoo-v22-ravage | .22 LR | 40 | 1070 | 16.5 | 102 |
   | hornady-545-60 @ ak-545 | 5.45x39 | 60 | 2810 | 16.3 | 1052 |
   | imi-razorcore-69 @ bcm-ar15 | 5.56x45 | 69 | 2700 | 16 | 1117 |
   | imi-razorcore-69 @ iwi-tavor-sar | 5.56x45 | 69 | 2700 | 16.5 | 1117 |
   | imi-razorcore-69 @ iwi-x95 | 5.56x45 | 69 | 2700 | 16.5 | 1117 |
   | imi-m193 @ bcm-ar15 | 5.56x45 | 55 | 3066 | 16 | 1148 |
   | imi-m193 @ iwi-tavor-sar | 5.56x45 | 55 | 3066 | 16.5 | 1148 |
   | imi-m193 @ iwi-x95 | 5.56x45 | 55 | 3066 | 16.5 | 1148 |
   | federal-gmm-69 @ bcm-ar15 | 5.56x45 | 69 | 2750 | 16 | 1159 |
   | federal-gmm-69 @ iwi-tavor-sar | 5.56x45 | 69 | 2750 | 16.5 | 1159 |
   | federal-gmm-69 @ iwi-x95 | 5.56x45 | 69 | 2750 | 16.5 | 1159 |
   | imi-razorcore-77 @ bcm-ar15 | 5.56x45 | 77 | 2740 | 16 | 1283 |
   | imi-razorcore-77 @ iwi-tavor-sar | 5.56x45 | 77 | 2740 | 16.5 | 1283 |
   | imi-razorcore-77 @ iwi-x95 | 5.56x45 | 77 | 2740 | 16.5 | 1283 |
   | sb-124 @ ak-762 | 7.62x39 | 124 | 2337 | 16.3 | 1504 |
   | yugo-m67 @ ak-762 | 7.62x39 | 123 | 2405 | 16.3 | 1580 |
   | hornady-6arc-105-bthp @ jp-15-6arc | 6mm ARC | 105 | 2660 | 18 | 1650 |
   | ppu-123 @ ak-762 | 7.62x39 | 123 | 2460 | 16.3 | 1653 |
   | hornady-6arc-108-eldm @ jp-15-6arc | 6mm ARC | 108 | 2660 | 18 | 1697 |
   | silver-bear-123 @ ak-762 | 7.62x39 | 123 | 2543 | 16.3 | 1766 |
   | hornady-65cm-140-eldm @ tikka-t3x-ctr | 6.5 Creedmoor | 140 | 2710 | 24 | 2283 |
   | federal-gm308m-168 @ iwi-tavor-7 | 7.62x51 | 168 | 2480 | 16.5 | 2294 |
   | hornady-65cm-147-eldm @ tikka-t3x-ctr | 6.5 Creedmoor | 147 | 2695 | 24 | 2370 |
   | hornady-308-168-eldm @ iwi-tavor-7 | 7.62x51 | 168 | 2530 | 16.5 | 2388 |
   | sb-180-sp @ molot-vepr-54r | 7.62x54R | 180 | 2460 | 20.5 | 2418 |
   | federal-gm308m-168 @ barrett-mrad-mk22 | 7.62x51 | 168 | 2559 | 20 | 2443 |
   | sb-174-hpbt @ molot-vepr-54r | 7.62x54R | 174 | 2525 | 20.5 | 2463 |
   | wolf-174 @ molot-vepr-54r | 7.62x54R | 174 | 2558 | 20.5 | 2528 |
   | hornady-308-168-eldm @ barrett-mrad-mk22 | 7.62x51 | 168 | 2609 | 20 | 2539 |
   | wolf-203-sp @ molot-vepr-54r | 7.62x54R | 203 | 2380 | 20.5 | 2553 |
   | federal-gm308m-168 @ blaser-r8 | 7.62x51 | 168 | 2623 | 22.8 | 2566 |
   | silver-bear-174 @ molot-vepr-54r | 7.62x54R | 174 | 2592 | 20.5 | 2595 |
   | ppu-182 @ molot-vepr-54r | 7.62x54R | 182 | 2555 | 20.5 | 2638 |
   | hornady-308-168-eldm @ blaser-r8 | 7.62x51 | 168 | 2673 | 22.8 | 2665 |
   | hornady-65prc-147-eldm @ blaser-r8 | 6.5 PRC | 147 | 2955 | 25.5 | 2850 |
   | hornady-65prc-143-eldx @ blaser-r8 | 6.5 PRC | 143 | 3005 | 25.5 | 2867 |
   | hornady-300nm-225-eldm @ barrett-mrad-mk22 | .300 Norma Magnum | 225 | 2906 | 26 | 4219 |
   | hornady-375hh-300-dgx @ blaser-r8 | .375 H&H Magnum | 300 | 2560 | 25.5 | 4365 |
   | norma-300nm-230 @ barrett-mrad-mk22 | .300 Norma Magnum | 230 | 2985 | 26 | 4550 |
   | federal-gm338lm2-300 @ barrett-mrad-mk22 | .338 Lapua Magnum | 300 | 2632 | 26 | 4614 |
   | hornady-375hh-270-sprp @ blaser-r8 | .375 H&H Magnum | 270 | 2830 | 25.5 | 4801 |
   | hornady-338lm-285-eldm @ barrett-mrad-mk22 | .338 Lapua Magnum | 285 | 2797 | 26 | 4950 |

   The two .22 LR loads (102 ft-lb) are at the bottom and a .338 Lapua
   load (4,950 ft-lb) at the top; the six highest are the three magnum
   cartridges together (see "What the brief got wrong").
5. **In a real browser, signed in through the sign-in page**
   (`test/sound-browser.test.js`): the Remington .22, the BCM 5.56 and
   the Barrett's .338 Lapua barrel each fired once on the firing line by
   pressing Fire as a finger does. Each shot played its own profile, equal
   to the one `lib/sound.js` works out in node:

   | Rifle, load | Energy | Boom: gain, pitch, length | Crack: gain, filter, length | Action |
   | - | - | - | - | - |
   | Remington .22, CCI 40 gr | 102 ft-lb | 0.161, 125.7 to 56.6 Hz, 0.142 s | 0.195, 7,609 to 300 Hz, 0.12 s | bolt (0.55, 0.68, 0.92, 1.05 s) |
   | BCM 5.56, IMI M193 55 gr | 1,148 ft-lb | 0.58, 82.8 to 37.2 Hz, 0.359 s | 0.731, 7,640 to 300 Hz, 0.32 s | semi-automatic (0.07 s) |
   | Barrett .338 Lapua, Hornady 285 gr | 4,950 ft-lb | 0.832, 56.9 to 25.6 Hz, 0.491 s | 0.816, 5,397 to 300 Hz, 0.441 s | bolt (0.55, 0.68, 0.92, 1.05 s) |

   The boom grows louder, deeper and longer from the .22 to the 5.56 to
   the .338; the .338's wider bore gives the lower crack; the .22's crack
   is a quiet pop. The zero bench's shot with the 5.56 played the 5.56's
   profile at the bench's own half loudness (0.5), and a .338 Lapua day,
   packed up and played back, played the .338's profile at full loudness.
   These are the numbers the sound is made from; no one has listened to
   them here.
6. **The fallback**: a rifle and load the profile does not know, and a
   page with `/sound.js` taken away, both play the old bang, figure for
   figure (boom 0.8 at 90 to 40 Hz over 0.35 s; crack 0.9 at 6,000 to 300
   Hz over 0.45 s; no mechanism), not silence.
7. **The deploy**: on Dan's typed line (29 Nov 2026: "yes, merge and
   deploy range-day-twenty-one with its two test fixes, write the thirteen
   gun records, then merge its notes"), #69 merged as `a82bab1` after all
   13 checks passed on `6d7cf65` (run 46209823976). The thirteen gun
   records were written to the Spine with `import_records` in four
   batches (3, 4, 4 and 2 updated; 0 inserted, 0 rejected), each the
   record as `npm run gun-records` prints it, the same as main's records
   but for the added `action`. Deploy run
   [46211315002](https://github.com/isleofdan/range-day/actions/runs/46211315002)
   passed every step; its guns line: "guns from the Spine: 18 records, 13
   in the game, 5 not modeled · read in 559 ms (limit 5000 ms) at
   2026-11-29T01:29:19Z · differs from data/rifles.json: none". The same
   run signed in through the form (303, then "This is Range Day"), found
   the picture file (617,892 bytes) and sent a test crash to Sentry (500).
   Production check run
   [46211435159](https://github.com/isleofdan/range-day/actions/runs/46211435159):
   passed (its step "Open the live firing line in a browser").

**Result check.** Round 1, job 20261129-010623-e23c77 (31 s, on report
event 3199): FINDINGS, seven. Each answered in this report: (1) the
PLAN.md close-out note was missing: added to the pull request
(`6d7cf65`); (2) the before and after counts left out the scene file:
now complete above; (3) the mound test covered one course: the other has
no 3D picture, evidence in verify 3; (4, 5) the verdict and the
production evidence were left open-ended: this paragraph records the
verdicts, and verify 7 gives the deploy's evidence;
(6, 7) the steadied day and near tests are outside the brief's steps:
kept, with their reasons under Deliberate divergences. Round 2 (on the revised
report): FINDINGS, three. (1, 2) the deploy evidence was still missing:
it is verify 7 above, filled in after Dan's yes; (3) the two steadied
tests are outside the brief's steps: Dan's typed line approved them by
name ("with its two test fixes"). Round 3, job 20261129-013217-00eb84
(27 s): FINDINGS, seven. Four (the heading, the closing message, the full
energy table, the run links) were about a shortened copy sent to the
checker; this full report has each. One asked for this record of the
check. Two (the steadied day and near tests) stand on Dan's typed line,
which approved them by name; the brief predates them. Round 4, job
20261129-013430-9e5b8c (19 s, on this full report): FINDINGS, two, the
same two test fixes, asking that they be removed or a revised brief
include them. The result check therefore did not reach PASS. The two
fixes stay: Dan approved them by name in the line that merged and
deployed this work, they are live, and taking them out would bring back
the two failures they fix (`tests (near)` on `60e0e87`, and the day
test's race).

## Numbered asks

None. Dan's line answered the one ask this report carried.

## What the next session needs

- **The three new collection scopes** (the card's queue).
- **Open:**
  - The 52 fully merged branches listed above are Dan's to delete; none
    carries unmerged work.
  - The sound was proven by its numbers in a browser, not by ear; Dan's
    phone is the first ear.

## Closing message to Dan

Every rifle now sounds like itself, and it's live. Open Range Day on your phone, pick a rifle and fire one shot on the firing line: a .22 gives a short pop, the 5.56 a sharp crack, and the Barrett's .338 Lapua a deep boom, each followed by the rifle's own action (a bolt worked by hand, a semi-automatic's clack, the Blaser's straight pull). Have your phone's sound up to hear it. The two phone bugs are fixed too: a second finger on the view no longer jerks the aim, and the dirt behind each steel plate stands far enough back that it can't show through.

Needed from you:

1. Nothing. Next you'll see the three new scopes, in the session you open from the card.
