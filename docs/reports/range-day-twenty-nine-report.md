# FIELD REPORT — range-day-twenty-nine — 2026-12-10

Result check: it ran this time, the first time since the 401s began on 5 Dec. Both runs came back FINDINGS; each finding was fixed or answered in this report (see "Verify results").

## What stands

- **The hands were redrawn and put live, and Dan rejected the pistol's.**
  - #93 rebuilt the gun-up hands as hand-shaped outlines in `public/line.js`: `pistolHands`, `rifleHand`, and shared helpers for gloves, fingers, knuckles and sleeves. #93 was merged and deployed on Dan's "Y", 10 Dec, 21:51 JST (12:51 UTC), and the production check passed.
  - Dan after the deploy, on the pistol: "They look like a playdough AI hallucination". On the Tavor: "Passable on the Tavor screenshot I saw earlier".
  - This is the third rejected round of the same hands: blocks (#90), gloves (#91), outlines (#93).
- **Dan's phone check of the red dot.** Raising it, the view "Stayed up. Looks good up. Looks like shit down."
  - "Down" is the walking (carried) view. It was still the session-twenty-seven placeholder: a dark wedge with a brown oval.
- **#94 (open, a draft, not merged):**
  - Walking shows no gun; Steady brings it up from below. Screenshots: `docs/reports/range-day-twenty-nine/carried-none-dot-412x915.png` and `carried-none-pistol-412x915.png`.
  - A new check, `test/drawing-approval.test.js`. It hashes the code of each drawing meant to look real (pistol hands, rifle hands, carried gun) and fails unless `docs/approvals/drawings.json` records that exact hash with Dan's own words on the screenshots he saw.
  - The check also fails if a hand drawing or carried-gun drawing in `line.js` is missing from that record.
  - Recorded so far: pistol hands rejected, rifle hands accepted, carried gun waiting on Dan.
  - Proof, run locally on #94's head (`node --test test/drawing-approval.test.js`): pass 3, fail 1. The one failure reads "carried gun changed (code hash 001bc9e7b1039e77) with no verdict from Dan on file". With one character of the pistol-hand code changed, both hand cases fail with their new hashes.
  - Status now: `tests (rest)` on #94 is red on that one case. The decision needed is Dan's verdict on the walking view (ask 2).
- **Frame time** (headless software graphics, mean ms per frame, median of 3 alternating pairs, before #93 → after; `scripts/match-frames.mjs`, raw output in `docs/reports/range-day-twenty-nine/frame-times.txt`):

  | Size | Gun | Carried | Gun up |
  |---|---|---|---|
  | 412×915 | XD-S | 405.5 → 381.4 (−6%) | 419.7 → 450.0 (+7%) |
  | 412×915 | Tavor, red dot | 365.8 → 383.6 (+5%) | 405.3 → 411.7 (+2%) |
  | 800×330 | XD-S | 311.7 → 310.8 (0%) | 331.9 → 355.0 (+7%) |
  | 800×330 | Tavor, red dot | 336.7 → 333.9 (−1%) | 365.0 → 355.8 (−3%) |

  Software drawing is slow and noisy. The gun-up pistol is the only steady rise, about 7%. Nothing was tuned to the benchmark.

## What the brief got wrong

- It asked for the hands "from a real reference outline" but named no reference the rules allow. Downloaded images are barred, so the outlines were drawn from coordinates the session chose. That frame has now failed three times; see ask 1.
- It scoped the visual check to the gun-up close-ups. The walking view, which the player sees most, was in nobody's checklist for two sessions.

## Deliberate divergences

- **This report's "next" follows the card, not the brief.** The brief named moving steel. Dan's later order on the card (event 3630) puts the right-hat aiming and the pistol sights first.
- **The report goes in #94, not a separate notes-only pull request.** #94 is waiting on Dan's verdict and is not deployed, so there is no deploy result to wait for. Dan's word, 10 Dec, was to send the open questions back through this report.
- **The walking view changed, though the brief limited the work to the gun-up hands.** Dan rejected the walking view on his phone check ("Looks like shit down"). The fix is in #94, held open for his verdict.
- **A drawing-approval check was added, though the brief did not ask for one** (`test/drawing-approval.test.js`, `docs/approvals/drawings.json`). It is the prevention from the error analysis Dan's standing rule required after the hands were rejected. It is in #94.
- **The hand redraw, its screenshots and the frame-time script are in #93** (merged as a14ac30), not in #94. The full and close screenshots are in `docs/reports/range-day-twenty-nine/` on main.
- **No fourth flat drawing of the pistol hands.** Error analysis ran twice (two-strikes rule). The pistol frame is handed back as ask 1.
- DO NOT REVERSE (still standing from twenty-eight):
  - the sights 17% below the middle;
  - `sightPictureDeg` 20;
  - `peepHousingTimesRing`;
  - the red dot's least size of 1.8 px;
  - the raise is drawing only;
  - the no-zoom test.
- DO NOT REVERSE (new): `test/drawing-approval.test.js` and its coverage case. A session never writes Dan's verdict without his words.

## Verify results

- **Match suites:**
  - Before #93: 8/8 (`match-browser`, which includes no-zoom, the sight line and the five-size touch test at 800×330, 740×340, 915×412, 412×915 and 1280×800).
  - After #93: 8/8.
  - With #94: 15/15 (`match-browser` and `match`).
- **Other test files, local:** every one passed. `scene.test.js` was stopped locally after 853 s because software 3D is too slow; CI ran it green.
- **CI on #93:** green on 5f79c05. On 168d362 (screenshots only), `tests (near)` failed in the firing line's scope-scale tests (`near.test.js:290` and `:316`). That code is not touched by the match drawing. One re-run passed, on Dan's "Y". The cause of that flake was not investigated.
- **Deploy:** run 48549617158 succeeded, "alive since 2026-12-10T12:50:55Z · a14ac30". The production check, run 48550006782, passed.
- **Dan's phone:**
  - Red dot raise: no jump ("Stayed up").
  - Gun up: "Looks good up".
  - Walking view: "Looks like shit down".
  - Fire-and-hit and the 3x magnifier: not run this session.
- **Close-ups and full screenshots:** `docs/reports/range-day-twenty-nine/`. Pistol, red dot and peep, at 412×915, 800×330 and 1280×800, full and close.
- **Result check (Spine `check_result`):**
  - Job 20261210-131941-b75885 on #94: FINDINGS (6). #94 does not carry the hand redraw, which is in #93. The measurement output was not committed. The walking view and the approval check are outside the brief.
  - Job 20261210-132134-43d515 on #93: FINDINGS (5).
    - The raw frame-time output is in #94, not #93 (`docs/reports/range-day-twenty-nine/frame-times.txt`).
    - #94's claims needed a quoted test output; it is added above.
    - This line was missing its verdict.
    - A "stays red until" line was reworded to state the status now.
    - `scripts/match-frames.mjs` set a fixed sign-in word for its throwaway local servers; it now makes a random one each run (in #94).
  - The scope findings are answered under "Deliberate divergences". The report was not re-checked after these fixes.

## UI review (the match: walking and gun up)

Screenshots per state:
- walking: `carried-none-*-412x915.png`
- gun up: `pistol-412x915.png`, `dot-412x915.png`, `peep-412x915.png`
- computer size: the `-1280x800` files

1. **Speed of the frequent action.** Steady then Fire, one thumb each, or the left trigger and right trigger on the controller. Unchanged.
2. **Recovery from a mistake.** Letting go of Steady lowers the gun; a wasted shot costs only time. Nothing to undo.
3. **Finding the tool at the moment of need.** Steady, Fire and Reload sit under the view where the thumbs are. Unchanged.
4. **Orientation.** Walking now shows the stage alone. The line under the view says "hold Steady to bring the gun up".
5. **Feedback.** The gun rising is the feedback for Steady; the shot line and the steel falling are the feedback for Fire.
6. **Interruption.** The clock stops only on the last hit or End the run. Unchanged.
7. **Thumb reach.** The walking stick is at the lower left and the buttons below the view. The five-size touch test passes.
8. **Defaults and prefill.** The gun the day was set up with, its sight and its load come in from the home page. Unchanged.

- **Not added:** a lowered gun in the walking view. A version was drawn and looked at: the sight's tip floated at the bottom edge. It needs a held-gun model, not another flat drawing (ask 1).
- **Dan's requests on this screen** came from 4 (orientation: where the gun is) and from realism, which none of the eight covers.

## Asks

1. **The pistol hands, and a gun in the walking view:** build them as lit 3D hands and gun in the scene, as first-person games do, instead of a fourth flat drawing? Recommended: yes. Three flat versions were rejected, and the Tavor's flat gloves pass only because they are dark and small. Either way, Dan rules from screenshots before anything goes live; the new check enforces that.
2. **The walking view in #94 (no gun drawn while walking):** put it live as it is, until ask 1 delivers a gun? Recommended: yes. Dan rejected the placeholder, and an empty view hides nothing he needs. His words get recorded in `docs/approvals/drawings.json`, which turns the check green.
3. **Which pistol is the compact?** (Dan, 10 Dec: "clarify which XD is the compact and which is the full size" on the pick-a-pistol page.) The data cannot tell:
   - two XDs, listed only as "first of two" and "second of two", both estimated at a 4 in barrel;
   - the XD-S at 3.3 in;
   - the Spine gun records carry no size.

   Recommended: the chat asks Dan which one is the compact. The coding session then renames them, sets the barrel lengths from Springfield's figures for that model, and makes the same change in `data/rifles.json` and the Spine records in one session.

## What the next session needs

- The next coding session, by Dan's order on the card (event 3630), with the brief to come from the chat:
  - the controller's right-side hat aims in the firing line too;
  - the pistol sights' look (proportions, position).
  - Moving steel is the build after that.
- Carry these into the next session:
  - Dan's answers to asks 1 to 3.
  - The two phone checks not run here: fire and hit with the red dot, and the 3x magnifier still narrowing.
  - #94's status. If merged, the walking view is empty. If not, it is the placeholder.
- **Dan's request, 10 Dec (controller zoom):** "Clicking in and out on Y and A is no good. Holding down the right button on the back of the controller to smoothly zoom in and left to zoom out, but not too fast, would be better." Not built here; it belongs with the next session's controller work.
  - What is known: Y and A step the zoom one click per press (`public/pad.js`, `zoomIn`/`zoomOut`, buttons 3 and 0).
  - The GameSir G8 Plus has two back buttons, L4 and R4. GameSir describes them as remappable macro buttons ([GameSir product page](https://gamesir.com/products/g8-plus-bluetooth-mobile-controller)). An unofficial copy of the manual says mapping works "in Receiver and Wired mode only" ([manuals.plus](https://manuals.plus/gamesir/g8-plus-bluetooth-mobile-controller-manual.pdf)).
  - So it is not known whether the phone's browser sees the back buttons at all over Bluetooth. The session's first step is to read what Chrome on Dan's phone reports when each back button is held.
  - Then: a held zoom in or out at a steady, gentle rate, on the back buttons if they appear and on Y/A either way.
- Any change to a hand or carried-gun drawing needs Dan's words on screenshots before it can pass the checks. Plan a screenshot round with him in the session.
- Setup: this cloud environment's setup script fails because the `claude-config` repository is not in the environment's repository list. This session added it by hand.
