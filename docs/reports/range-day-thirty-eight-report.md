# FIELD REPORT — range-day-thirty-eight — 2026-12-21

Change pull request: https://github.com/isleofdan/range-day/pull/120 (branch `claude/hopeful-allen-yqxesz`). Cloud session, auto mode, run in two parts: the first part handed over at its context limit (`docs/reports/range-day-thirty-eight-handover.md`, Dan's "yes"), the second picked up from that handover on the same branch. This is the report corrected after the result check of job 20261221-073149-f29fc7, and again after jobs 20261221-073423-56781c and 20261221-073622-a9916f.

## What stands

- **Lit 3D hands and gun in the match's walking view, for every gun the match carries (7.1).**
  - Hands are lofted meshes on fixed-length bones (`src/scene/handmesh.mjs`, `src/scene/carry.mjs`). Elbows are solved from fixed shoulders with the US Army ANSUR II arm lengths (`data/look.json`, `carry.body`). The carried gun is mirrored across so the right hand is on the shooter's right.
  - Rifles: the right hand is built the same way, and the left hand (`guardHand`) closes round the handguard. The carry pose sits 0.16 m down with the muzzle 8 degrees down.
  - Round 5: the sleeve starts inside the glove's cuff (oval, matched to the cuff's smallest ring), so the pale patch on the rifle view's left sleeve is gone. `test/hand-proportions.test.js` checks every sleeve stays inside its cuff.
- **The five pistols drawn from side pictures** (`scripts/pistol-drawings.py`, outlines traced by program into `scripts/pistol-traces.json`, colors from `docs/GUNS-LOOK.md`):

  | pistol | picture | overall length, source | overlap (floor 0.85) | Dan |
  |---|---|---|---|---|
  | IWI Jericho 941 | IWI's side photograph | 8.2 in, IWI | 0.924 | round 3, "Yes, the Jericho passes" |
  | Springfield XD 5 in Tactical | Springfield's picture | 8.3 in, Springfield | 0.986 | round 6, "yes" |
  | Springfield XD 3 in subcompact | Springfield's picture | 6.25 in, Springfield | 0.984 | round 6, "yes" |
  | Springfield XD-S 3.3 | Springfield's picture (black Mod.2; drawn two-tone) | 6.3 in, Springfield | 0.991 | round 6, "yes" |
  | Dan Wesson 1911 | a dealer's picture of the Discretion .45, supplied by Dan | 9.5 in, The Truth About Guns | 0.949 | rounds 7–10, "yes" |

  The 1911 took three corrections from Dan, each marked on the picture and redrawn from the picture's pixels: the slide windows (silver barrel only below the line he drew, black slide above); the muzzle end ("be a bit more precise"); then the bushing and spring plug in barrel metal with background above the slide's top corner.
- **The drag setting (7.3).** "When you drag a finger on the view": "The picture follows your finger (as before)" (the default) or "The view turns toward your finger". It flips both axes in every view a drag moves (the sight view, the wide view, the spotting scope, the match's walking view) and is kept on the device under `drag-way` (`docs/RECORDS.md`).
- **Frame time, match view (7.2):** no change beyond noise (table under Verify results).
- **Found and fixed on the way:**
  - A blocked walking step is now carried up to the wall's face (`public/match.js`, `step`). Before, the whole step was dropped, so the walker stopped up to 0.15 yd short.
  - Five tests that failed only on GitHub's slower machine, each read too early: the wall test (now waits until the walk reaches the wall, not a fixed 2.5 s; y 7.582 against 7.644 on GitHub), two range-day-ten same-scale tests in `test/near.test.js` (now read after two real frames, not 250 ms; the same failure showed on `main`'s checks of 18 Dec), and two day-page tests in `test/day.test.js` (now wait for the line's data, with 120 s page loads).
  - `scripts/check.mjs` cut its own failure report off on GitHub (it exited before the long report finished writing), so the failing test's name never showed. It now sets the exit code instead.
  - The gun-records test failed on the listing's size (now 1.1 MB, over the default 1 MB buffer).
  - The records copy after deploy (`scripts/copy-gun-records.js`) now lists the five pistols. Their Spine records differ from `data/rifles.json` only in `drawing`, read back with `list_records` on 2026-12-20.
  - The gun studio frames a pistol whole (`scripts/gun-studio.mjs`).
  - **Proposed in a separate pull request, #122** (https://github.com/isleofdan/range-day/pull/122, commit bf0b091, open, not merged): #120 was already merged, so these two follow-ups go in their own change. Its diff, whole: `.gitignore` +2 lines (`__pycache__/`); `scripts/__pycache__/rifle-drawings.cpython-313.pyc` deleted (88,960 bytes to 0); `test/drawing-approval.test.js` 2 lines in, 1 out (the test now requires `v.verdict === 'accepted'` for the drawing in the app, where before it took "accepted" or "rejected"). Proof: with the 1911's current verdict flipped to rejected, `node --test test/drawing-approval.test.js` gave 23 pass, 1 fail ("pistol: Dan Wesson 1911: Dan's verdict on the drawing in the app is \"rejected\", not accepted"); restored, 24 pass, 0 fail. All 15 Checks jobs on bf0b091 passed (tests: bench, browser, day, near, playback, rest, scene-rest, scene-scale, scene-shots; screenshots shards 1–6). Until #122 merges, the byte-code file stays on `main`.
- **Live.** Merged as #120 (3981f06) on Dan's typed line "yes, merge range-day-thirty-eight" at 16:16 JST (07:16 UTC). Deploy run 50749928528, started on Dan's "yes, deploy and copy gun records": every step green, including the checks, the sign-in through the live form, the picture file in the image and a crash reaching Sentry. Copy gun records run 50750262830: success; the live `/alive/guns` read "differs from data/rifles.json: none" at 16:29 JST (07:29 UTC), after the writes. Before the copy it named the four pistols whose drawings changed, the Jericho among them.
- **The rendered check, local and marked so.** This cloud session cannot reach the live address (its network does not allow it, and the sign-in needs the passphrase, which a session never holds). As the brief allows, the merged commit 3981f06 was rendered locally, signed in through the form at 412×915: the match's walking view with the Dan Wesson 1911 in hand, Full picture, drawn (`merged-walking-dan-wesson-1911-412x915.png`), and the drag setting flipped to "The view turns toward your finger", kept on the device as `"against"` (`merged-drag-way-flipped-412x915.png`). Console errors: none.

## UI review

Screens touched: the match's walking view (the carried gun and hands) and the Setting section on the firing line and match pages (the drag setting).

1. Speed of the frequent action: the drag setting is one choice, set once; dragging itself is unchanged. The walking view has no new control.
2. Recovery: choosing the other option puts the drag back; the default is the old behavior, so nothing changes unless the player chooses.
3. Finding the tool: it sits in Setting beside "How far the aim moves when the phone tilts", the other aiming setting, on the same page as the view it changes.
4. Orientation: the label names the gesture ("When you drag a finger on the view") and the default choice says "(as before)".
5. Feedback: the next drag moves the view the chosen way. If the phone refuses storage, a note under the box says the choice holds only while the page is open.
6. Interruption: nothing new interrupts; the choice is kept across a reload (`test/drag-way.test.js`).
7. Thumb reach: a full-width box at 412 px. The first wording cut off on the phone, so both choices were shortened to fit (`drag-way-*-412x915.png`).
8. Defaults/prefill: defaults to the drag as it always was; no prompt.

What I did not add, and why: no on-screen toggle over the view (it would cover the picture; the choice is set once); no separate settings for each axis or each view (Dan asked for one toggle).
Which of the eight came from Dan's requests: 3 and 8 (a toggle he can reach, the old way kept).

Pictures (`docs/reports/range-day-thirty-eight/`): `drag-way-with-412x915.png`, `drag-way-against-412x915.png`, `drag-way-with-1280x800.png`, `drag-way-against-1280x800.png`; walking view with gun in hand: `walking-iwi-jericho-941-412x915.png`, `round5-sleeve-bcm-412x915.png`, `round5-sleeve-sar-412x915.png`, `round3-carried-1280x800.png`; each pistol's review page `round6-*-sheet.png`, `round7-dan-wesson-1911-sheet.png`, `round8-dan-wesson-windows.png`, `round10-dan-wesson-muzzle.png`.

## What the brief got wrong

- It took the four remaining pistols to have reachable maker pictures. Dan Wesson's site refuses automated downloads, so Dan saved the 1911 picture by hand: a dealer's picture of the Discretion, the model the record names only as likely.
- It said the copy workflow would carry the pistols' drawings to the Spine. The copy listed only the seven rifles; the pistols were added this session.
- PLAN.md on `main` holds range-day-thirty-seven's close-out note; this session did not read PR #119, which the brief check flagged as open. GitHub reads were kept to this session's own pull request.

## Deliberate divergences

1. The review pages label the 3D views "side on (shown mirror-image)" rather than left or right. The studio still draws every gun mirrored (below).
2. Fixes outside the brief: the walking-at-a-wall fix in `public/match.js`, and the test-timing and checks-report fixes listed under What stands. Each check failed on GitHub (the near tests on `main` too), and a failing check blocks the merge.
3. The drag setting's words were shortened after the first phone picture cut the second choice off. Dan passed the shortened words.
4. The byte-code file `scripts/__pycache__/rifle-drawings.cpython-313.pyc` came in with #120 (the drawing scripts rewrite it on every run). #120 was already merged when the check found it, and merged history is never rewritten, so it is taken out by pull request #122, with `__pycache__/` ignored so it cannot come back.
5. The `PLAN.md` close-out note is not in #120: the app's rules put it, with this report, in a separate notes-only close-out pull request after the deploy, which is #121 (https://github.com/isleofdan/range-day/pull/121).

## Verify results

- Dan's verdicts, all in `docs/approvals/drawings.json`:
  - Jericho: accepted, round 3.
  - Pistol hands: accepted, round 4.
  - Rifle hands: accepted.
  - Sleeve fix: accepted, round 5.
  - The three Springfields: accepted, round 6.
  - Dan Wesson 1911: accepted, rounds 7–10.
  - The drag setting's place and wording: passed ("Y").
- **Frame time, match view** (`scripts/match-frame-time.mjs`; 412×915 at twice the pixels; test browser drawing in software; Full picture; median of 3 passes; ms per frame). Before is `main` 2ecefe8; after is this branch. The after run was paused twice for renders, which lengthens the pass in progress at each pause.

  | gun, state | before: loop / render | after: loop / render |
  |---|---|---|
  | Jericho, walking | 583 / 571 | 567 / 630 |
  | Jericho, moving | 567 / 505 | 550 / 557 |
  | Jericho, gun up | 700 / 607 | 700 / 570 |
  | BCM, walking | 567 / 560 | 600 / 558 |
  | BCM, moving | 617 / 519 | 533 / 517 |
  | BCM, gun up | 800 / 550 | 833 / 577 |

  No change beyond the pass-to-pass spread, which is up to 130 ms. Files: `docs/reports/range-day-thirty-eight/frame-time-before.txt`, `frame-time-after.txt`.
- **Drag setting** (`test/drag-way.test.js`, signed in through the sign-in page, 412×915 touch), 4/4 views: the sight view, the wide view, the spotting scope and the match's walking view. In each, the default moves as before, the flipped choice moves exactly opposite on both axes, and the choice survives a reload.
- **Full `npm test`**, from 22:09 JST (13:09 UTC) on 2026-12-20, 34 minutes: 353 of 355 passed. The two failures were fixed and re-run: `test/guns.test.js` 14/14, and the wall and walking tests (`match-browser`, `match`, `notch-sights`, `pace`, `pad`) 39/39. Also `drawing-approval` 24/24 and `hand-proportions` green.
- **The whole `npm test` again, after those fixes: passed.** The Deploy workflow's "Run the checks" step runs `npm ci` then `npm test` (every `test/*.test.js`) on the merged commit 3981f06; in Deploy run 50749928528 that step passed before the deploy (https://github.com/isleofdan/range-day/actions/runs/50749928528). The Checks workflow, which runs the same files in nine groups plus the six screenshot shards, also passed all 15 jobs on #120's last head (a827ae9).
- **PR checks:** all 15 green on #120's last head (a827ae9): tests (bench, browser, day, near, playback, rest, scene-rest, scene-scale, scene-shots) and screenshots shards 1–6. The earlier heads failed on the GitHub-only timing problems listed under What stands, each fixed and re-run.

## Result check

Four runs (jobs 20261221-073149-f29fc7, -073423-56781c, -073622-a9916f, -080011-6b2cde). The last left two findings, both about the already-merged #120: the wall fix and the byte-code file, recorded above as divergences 2 and 4. Dan, 21 Dec 17:09 JST (08:09 UTC): "yes, accept the report".

## Asks

1. Correction (21 Dec 2026): an earlier version of this ask said the zero bench shows mirrored 3D guns. That was never checked and is wrong: the zero bench draws no 3D gun at all. What is checked: the review pictures you judged the drawings on show each 3D gun as a mirror image (labelled "side on (shown mirror-image)"). The firing line's wide view also draws a 3D gun lying on the bench; whether it is mirrored there has not been checked. Should a later session check every place a 3D gun is drawn, put any mirrored one the right way round, and show you one picture of each? Recommended: yes. Dan, 21 Dec 18:42 JST (09:42 UTC): "yes".

## What the next session needs

- Dan's answer to the ask above.
- `scripts/reference-diff.py` reads silver parts on a white background as background (the 1911's trigger and barrel came out red on its overlay). When a traced picture has its own transparency, the check should take the outline from it; the next session that traces a picture makes that change.
- On the line, the hint words still say "rifle" and "shoulder" for a pistol (carried over from range-day-thirty-seven).

## Closing message to Dan

It's live. Range Day now has the lit 3D hands and gun in the match's walking view for every gun, all five pistols as you passed them, and the setting for which way dragging turns the view. The pistol drawings are copied into your gun records, and the live records-comparison page shows no differences. The field report is filed on the range-day card.

**Needed from you**
1. Now: should a later session check every place a 3D gun is drawn (the review pictures, the firing line's wide view, the match) and put any mirrored one the right way round? If yes, the next session does it and shows you one picture of each. If not, it stays as it is. Recommended: yes.
