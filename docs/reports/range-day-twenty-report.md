# FIELD REPORT — range-day-twenty — 28 Nov 2026

The expansion's two multi-caliber rifles are built: the Barrett MRAD
MK22 and the Blaser R8 straight-pull. Each carries three barrels, and
changing the barrel changes the rifle's caliber. Everything is in pull
request [#67](https://github.com/isleofdan/range-day/pull/67). On Dan's
line it was merged as `2cf8a2c`, the two gun records were written to the
Spine and [Deploy run 33](https://github.com/isleofdan/range-day/actions/runs/46197428302)
put it live (verify 4).

Executor: a Claude Code cloud session, opened by Dan from the Wall card
`range-day`. The session's own record gives its permission mode as
Auto. Independent checker: the Codex result checker, reached through the
Spine tool `check_result` (its verdict is under "Verify results"). The
loads and barrel lengths were looked up by a research helper inside this
session. Every figure it returned carries its page address and its
quoted words. I checked each one against the data before it was used.

## What stands

- **How a barrel swap works** (`lib/guns.js`, `public/builds.js`, step 2).
  - A rifle may now list `barrels` in `data/rifles.json`. Each barrel has
    an id, its caliber, a short name, its length, how hard it kicks, and
    its loads.
  - A load belongs to exactly one barrel, so the load picked decides the
    barrel. Every record the game keeps per rifle, sight and load is
    therefore kept per barrel: the zero, the shot log, the book, the
    cold-bore record, the zeroing supply and the days. No storage key
    changed and none was added.
  - The sight setting stays the rifle's. The scope stays where it was set
    when the barrel is changed, and the line's "Set the sight to this
    load's saved zero" puts it back for the other barrel.
  - Each load's speed from its barrel is the maker's speed, moved by the
    caliber's speed per inch to the barrel's length. That is the rule the
    single-barrel rifles' loads already follow. `lib/guns.js` works it out
    once, and the engine receives it through `loadFor`, as it does for a
    build.
  - A malformed barrel is refused by name, for example: a load listed by
    two barrels, a load of the wrong caliber, loads out of order, or fewer
    than two barrels.
- **Ammunition** (`data/loads.json`, step 1). Eight new loads, each figure
  sourced or estimated with its basis written out:

  | Caliber | Load | Maker's speed | Drag figure |
  | - | - | - | - |
  | .338 Lapua Magnum | Hornady Match 285 gr ELD Match (#82300) | 2,745 fps from 24 in | G7 0.394 |
  | .338 Lapua Magnum | Federal Gold Medal 300 gr Sierra MatchKing (GM338LM2) | 2,580 fps from 24 in | G7 0.387 |
  | .300 Norma Magnum | Hornady Match 225 gr ELD Match (#82176) | 2,850 fps; test barrel taken as 24 in, an estimate from Hornady's FAQ | G7 0.391 |
  | .300 Norma Magnum | Norma 230 gr Berger Hybrid | 2,985 fps from 26 in | G1 0.743 (no G7 found) |
  | 6.5 PRC | Hornady Match 147 gr ELD Match (#81620) | 2,910 fps from 24 in | G7 0.351 |
  | 6.5 PRC | Hornady Precision Hunter 143 gr ELD-X (#81621) | 2,960 fps from 24 in | G7 0.315 |
  | .375 H&H Magnum | Hornady Dangerous Game 300 gr DGX Bonded (#82334) | 2,530 fps from 24 in | G1 0.275 |
  | .375 H&H Magnum | Hornady Superformance 270 gr SP-RP (#8508) | 2,800 fps; test barrel taken as 24 in | G1 0.38 |

  For the DGX, Hornady's own page swaps its two figures; arithmetic shows
  0.275 is the drag figure. The .308 barrels reuse the two .308 match
  loads already in the game. Each new load also records its bullet's
  diameter, which sizes its hole on paper.
- **Speed per inch of barrel** (`data/workbench.json`):
  - .338 Lapua Magnum: 26.2 feet per second, sourced (RifleShooter's
    cut-down test, 300 gr bullets).
  - .300 Norma Magnum: 28, an estimate.
  - 6.5 PRC: 30, an estimate (the middle of Hornady's 25 to 35 rule).
  - .375 H&H: 20, an estimate (owners' figure for slow, heavy bullets).
- **Barrett MRAD MK22** (step 3):
  - Barrels: .338 Lapua Magnum, 26 in; .300 Norma Magnum, 26 in (Barrett's
    MK22 page); .308, 20 in (Barrett's MK22 page).
  - Optic-ready, no iron sights. It opens on the Leupold Mark 5HD, the
    scope issued with the MK22 system.
  - Rail height over the bore: 0.9 in, an estimate. Barrett publishes no
    figure.
  - Speeds from its barrels: .338 2,797 and 2,632 fps; .300 Norma 2,906
    and 2,985; .308 2,559 and 2,609.
- **Blaser R8 straight-pull** (step 4):
  - Barrels: .308, 22.8 in (Blaser's standard 580 mm); 6.5 PRC, 25.5 in;
    .375 H&H, 25.5 in.
  - The 6.5 PRC and the .375 take the magnum bolt head; the .308 takes the
    standard one. Blaser's chart: 6.5 PRC "bolt head MA (Magnum) required".
  - Open sights are an option on an R8 barrel, not standard, so the game's
    R8 has none and aims through the scope collection, opening on the
    Leupold.
  - It is mounted on Blaser's Picatinny saddle mount, 0.7 in over the
    bore, an estimate.
  - The game records no action type and no shot cadence, so "straight-pull"
    is in its name only.
- **Screens** (step 5):
  - Home's load list for these two rifles is labeled **Barrel and load**.
    Its loads stand grouped under each barrel's caliber and length, and
    each starts with the barrel's short name (".300 Norma · Hornady Match
    225 gr ELD Match"), so the closed list shows the caliber.
  - The bench's and the line's short top line start with the barrel's
    caliber (".338 Lapua · Barrett MRAD MK22"), so a phone never cuts it
    off. Their full descriptions and the day's page name the barrel in
    words (".338 Lapua Magnum barrel (26 in)").
  - Recoil follows the barrel: the .375 H&H kicks hardest in the set.
  - Home lists both under "More rifles". The whole-set list gives their
    barrels.
  - The workbench says how the caliber changes and where the barrel is
    picked. A build of these two changes only a scope's mount.
- **Home's orientation fix** (step 5). As the brief suspected, when the
  picked rifle's list was folded away, its name showed only in small
  words on the folded card. The Sight label now reads "Sight, on the
  Barrett MRAD MK22" in that case, and plain "Sight" otherwise.
- **Gun records** (step 6). `npm run gun-records -- barrett-mrad-mk22
  blaser-r8` prints the two records. Each says `whose: "no one's: one of
  the game's expansion rifles"` and carries its `barrels` in its game
  section. They are not written to the Spine yet; they are written on
  Dan's line.
- **Tests** (step 7), in `test/barrels.test.js`:
  - the figures, and each load's speed from its barrel;
  - the eleven existing rifles untouched;
  - malformed barrels refused;
  - the two records;
  - Hornady's .338 Lapua table;
  - in a browser, every barrel of both rifles zeroed and fired.

  Older tests that counted four "More rifles", or used 18 as a stand-in
  figure (now also the number of gun records), were updated.

## UI review (per screen touched)

Home with a multi-caliber rifle (`home-mrad-barrel`, `home-mrad-300nm`):
1. **Frequent action**: picking a load is one list, as before. For these
   two rifles the same list also picks the barrel.
2. **Recovery**: pick another load. Nothing is lost, and each barrel's
   zero stays.
3. **Finding**: the label changes to "Barrel and load", and the barrels
   are the list's group headings.
4. **Orientation**: the closed list starts with the barrel's short name.
   The zero line below says whether this barrel and load are zeroed.
5. **Feedback**: the zero line changes at once.
6. **Interruption**: none.
7. **Thumb reach**: both doors stay wholly on a 412×915 screen. The two
   new rifles end at 867 px, with 48 px to spare (`test/browser.test.js`
   verify 11). A separate Barrel list was tried first. It pushed the
   doors 23 px below the screen and failed that check and the day group's
   verify 13, so it was replaced by the grouped list.
8. **Defaults**: the rifle opens on its first barrel's first load, or the
   load last used with it.

Home with the picked rifle's list folded away (`home-mrad-folded`):
4. **Orientation**: the Sight label names the picked rifle. That was the
   gap the brief named. Questions 1 to 3 and 5 to 8 are unchanged from
   main.

The zero bench (`zero-mrad-338`) and the line (`line-mrad-leupold`,
`line-r8-375`):
4. **Orientation**: the short line starts with the caliber. The full
   description names the barrel and its length.
- Questions 1 to 3 and 5 to 8 are unchanged. The screens are driven by
  the data: the Leupold at the rifles' own heights, and the barrel's
  speed and recoil.

The workbench (`workbench-mrad`):
3. **Finding**: one sentence says the barrels and where the barrel is
   picked.
- The other seven questions are as on main.

Not added:
- A Barrel list of its own on home (no room on a phone; above).
- An action-type field and shot cadence. Nothing records them today; the
  next session's per-caliber sounds will want them.

Dan's own request behind this work: the approved expansion wave (card
`range-day`).

Screenshots are in `docs/reports/screenshots/`. Each state is at
412×915 (`-phone`), 378×762 (`-small`) and 1280×800 (`-computer`):
`home-more-rifles-*`, `home-mrad-barrel-*`, `home-mrad-300nm-*`,
`home-mrad-folded-*`, `zero-mrad-338-*`, `line-mrad-leupold-*`,
`line-r8-375-*`, `workbench-mrad-*`.

## What the brief got wrong

- **"Barrett MRAD MK22 … its three barrels are .338 Lapua Magnum, .300
  Norma Magnum and .308".** Barrett's MK22 page lists .338 *Norma*
  Magnum (27 in), not .338 Lapua. The .338 Lapua barrel (26 in) belongs
  to Barrett's civilian MRAD, which uses the same receiver. The build
  follows the brief, and the barrel's note says so. See Ask 2.
- **"The .375 H&H barrel crosses a caliber family" (the R8's trick).**
  True, but the 6.5 PRC barrel does too. Blaser's chart puts 6.5 PRC on
  the magnum bolt head, so of the three barrels only the .308 is in the
  standard family.
- **"Find how the game records action type and shot cadence."** It
  records neither. The only trace is a rifle's name ("Remington
  bolt-action .22 LR"). Per the brief, nothing new was built: the R8's
  straight-pull is in its name, and an action-type field is a next step.
- **"The barrel choice lives where the barrel-length choice lives
  today"** (the workbench). See Deliberate divergences.

## Deliberate divergences

- **The barrel is picked on home, in the load list, not on the
  workbench.** On the workbench, a barrel-length change makes a build: a
  separate rifle with its own records. A barrel swap on these rifles is
  the same rifle, and each barrel's zero must stay with it. Putting the
  barrel with the load gives that with no new key. The workbench names
  the barrels and says where they are picked.
- **A zero is kept per barrel and load, not per barrel alone.** The brief
  asks that each barrel keep its own zero per sight. Every rifle in the
  game keeps its zero per load (`zero:<rifle>:<sight>:<load>`), since a
  different load moves the strike in life too. A load belongs to one
  barrel, so each barrel keeps its own zeros: one for each of its loads.
  Holding one zero per barrel instead would need a new key, and it would
  be coarser than every other rifle in the game. Switching loads within
  one barrel works as it does on every rifle: the line offers "Set the
  sight to this load's saved zero".
- **No separate Barrel list.** It was built first and failed the 412-px
  fit checks (above). The grouped load list carries the same choice.
- **The .300 Norma Hornady load and the .375 SP-RP** have no published
  test-barrel length in the indexed text. Each is taken as 24 in, an
  estimate based on Hornady's FAQ ("most rifle test barrels are 24 inches
  long").
- **Rail heights over the bore** for both rifles are estimates; no maker
  figure was found. The basis is written in each entry.

## Verify results

1. **npm test, before and after.**
   - The full local run could not finish here. The 3D scene tests run in
     software graphics in this container and hit the 30-minute limit
     (the clean copy of main reached 132 tests before it was stopped).
   - So every test file except `test/scene.test.js` was run on both:
     main at `edd4d2a` gave 192 tests, 192 passed, 0 failed, 0 skipped; this branch gave 202 tests, 202 passed, 0 failed, 0 skipped (ten new, in `test/barrels.test.js`).
   - The scene file (and every other group) ran on GitHub's Checks for
     this pull request. [Run 46188983890](https://github.com/isleofdan/range-day/actions/runs/46188983890)
     on the last code commit, `a30362d`, passed 12 of its 13 jobs: the
     six test groups, the three scene groups and three screenshot shards.
     Shard 4 was cancelled when the report's own commit, `852820f`, started
     [run 46190369900](https://github.com/isleofdan/range-day/actions/runs/46190369900),
     which ran every job again on the same code: all 13 green.
   - The first run, on `ab19df2`, failed three groups. One was the phone
     fit of a separate Barrel list; the other two were older tests that
     counted the rifles or reused the figure 18. Each was fixed in a commit
     of this pull request.
   - `test/fitted-strikes.json` is byte for byte unchanged
     (`git diff edd4d2a -- test/fitted-strikes.json` is empty), and its
     test passes: the eleven rifles strike where they did, to every digit.
2. **Maker's table.** Hornady Match .338 Lapua Magnum 285 gr ELD Match:
   G7 0.394, 2,745 fps, sight 1.5 in, 200-yard zero, standard sea-level
   air. Hornady's figures as a review site relays them as
   "manufacturer-published" (ammoreports.com, search text); Hornady's own
   page did not show its table in the indexed text.

   | Distance | The engine | Hornady | Difference |
   | - | - | - | - |
   | 100 yd | +1.8 in | +1.8 in | -0.03 MOA |
   | 200 yd | 0.0 in | 0 in | 0.00 MOA |
   | 300 yd | -7.3 in | -7.2 in | -0.02 MOA |
   | 400 yd | -20.6 in | -20.3 in | -0.07 MOA |
   | 500 yd | -40.5 in | -39.8 in | -0.13 MOA |

   All are within the 0.2 MOA tolerance the other makers' checks use.
3. **Each barrel, bench and line, in a real browser signed in through the
   form.** Each barrel was picked on home, a zero saved at the bench, and
   one shot fired on the line through the Leupold. The bench's hole and
   the line's strike each equal the engine's own figure to every digit,
   and the line opens on the barrel's saved zero.

   | Rifle | Barrel | Load | Speed | Line at 100 yd (up, right, flight) |
   | - | - | - | - | - |
   | Barrett | .338 Lapua | Hornady 285 | 2,797 fps | -7.2161 in, 2.0956 in, 0.1102 s |
   | Barrett | .300 Norma | Hornady 225 | 2,906 fps | -6.5260 in, 1.8027 in, 0.1061 s |
   | Barrett | .308 | Federal 168 | 2,559 fps | -6.3464 in, 1.6694 in, 0.1227 s |
   | Blaser | .308 | Hornady 168 | 2,673 fps | -6.3846 in, 0.7013 in, 0.1168 s |
   | Blaser | 6.5 PRC | Hornady 147 | 2,955 fps | -5.5220 in, -0.8259 in, 0.1046 s |
   | Blaser | .375 H&H | Hornady 300 DGX | 2,560 fps | -5.1700 in, -2.5766 in, 0.1257 s |

   The Barrett's three barrels then held three different zeros at once,
   each under its own load's key (`zero:barrett-mrad-mk22:leupold-mark5hd-5-25:<load>`).
   The same held for the Blaser.
4. **The guns line after the deploy.**
   - Expected: "guns from the Spine: 18 records, 13 in the game, 5 not
     modeled · … · differs from data/rifles.json: none".
   - That is Deploy run 31's 16 records and 11 in the game, plus these
     two records, both in the game (PLAN.md, range-day-nineteen
     close-out).
   - Between writing the two records and the deploy, the live server
     (old code) will refuse the new records, whose `barrels` field it does
     not know. It keeps the set it last accepted, as it does for any
     refused read. The new code accepts them.
   - The deployed run's own line, [Deploy run 33](https://github.com/isleofdan/range-day/actions/runs/46197428302)
     on `2cf8a2c`, green in 89 s, word for word: "guns from the Spine: 18
     records, 13 in the game, 5 not modeled · read in 555 ms (limit 5000
     ms) at 2026-11-28T22:36:48Z · differs from data/rifles.json: none".
     The same run printed "alive since 2026-11-28T22:36:48Z · 2cf8a2c",
     "signed in: yes (sample screen: HTTP 200, \"This is Range Day\")",
     "picture file: /scene.min.js answered 200 with 617517 bytes" and
     "crash-test: 500".
   - The two records were written with `import_records`: 2 inserted, 0
     updated, 0 rejected; the Spine held 16 gun records before.
   - [Production check run 6](https://github.com/isleofdan/range-day/actions/runs/46197758720)
     (the live firing line opened in a real browser): green in 50 s.
5. **Screens.** The states under the UI review were captured at 412×915,
   378×762 and 1280×800 (`node scripts/screenshots.mjs --grep …`: "all
   checks passed"). Every state shows its text and fits the width. Each
   was looked at.

Result check: PASS, no findings (job 20261128-211448-8c8215, 20 s, on
pull request #67, against the brief's note 3177 on the card `range-day`).
An earlier job, 20261128-211359-ceaafc, was sent by mistake with a
placeholder in place of the report. Its eight findings were six about the
missing report text and two about the code: zeros per load, answered
under Deliberate divergences, and the barrel picked on home, which was
already one. The check on the full report passed.

## Numbered asks

1. Merge #67, write the two gun records, deploy, then merge the notes?
   Recommended: yes. If yes, type:

```
yes, merge and deploy range-day-twenty, write the two gun records, then merge its notes
```

2. The Barrett's .338 barrel: keep .338 Lapua Magnum (the brief's choice,
   sold by Barrett for the MRAD), or change it to .338 Norma Magnum (the
   caliber Barrett lists for the MK22 itself)? Recommended: keep .338
   Lapua. Its loads are far easier to source, and the barrel is a real
   Barrett barrel for this receiver. Nothing is needed unless Dan wants
   the change.

## What the next session needs

- **The per-caliber shot sounds** (the card's direction note of 28 Nov):
  - The sound can read the bullet's weight, speed and caliber from the
    fitted barrel's load (`RD.barrelOf`, `RD.loadFor`).
  - The game has no action-type field (bolt, semi-automatic,
    straight-pull). That session must add one to `data/rifles.json` (and
    `lib/guns.js`'s optional fields) if the action's own noise is to
    differ.
- **Then the three new collection scopes.**
- **Open:**
  - the two rifles' rail heights, if a maker or owner publishes one;
  - Hornady's own page for the .300 Norma ELD Match test barrel.

## Closing message to Dan

The two multi-caliber rifles are built and waiting on your yes: the Barrett MRAD MK22 (.338 Lapua, .300 Norma, .308) and the Blaser R8 straight-pull (.308, 6.5 PRC, .375 H&H). On home they're under "More rifles". The load list picks the barrel, and each barrel keeps its own zero.

Needed from you:

1. Merge, write the two gun records, deploy, then merge the notes? Recommended: yes. If yes, type:

```
yes, merge and deploy range-day-twenty, write the two gun records, then merge its notes
```
