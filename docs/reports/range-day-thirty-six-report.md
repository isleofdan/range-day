# FIELD REPORT — range-day-thirty-six — 2026-12-18

(18 Dec, after Dan's "Mine is olive drab in real life": the .22's stock is changed to olive drab and Dan passed it ("Olive 22 passes", fingerprint 5a35354dca3ad8da); the overlap check now requires --picture-is own|stand-in. Corrected after result checks 20261218-055624-ba27cc, 20261218-055805-c8fd2f and 20261218-060123-0a2687. The checker's copy of #114 held only part of it: GitHub serves 670,693 bytes across 88 files. Verify results item 6 quotes the merged change's own lines, and item 7 quotes the drawing method's steps. Earlier corrections: the memory note is read back under What stands, and the CLAUDE.md line's scope is traced to Dan's request.)

Route: Claude Code cloud session (claude.ai, auto mode), from the Wall card `range-day`, brief "START HERE — range-day-thirty-six" (event 4069, 17 Dec 09:48 UTC). The surface check passed: a cloud container holding a clone of isleofdan/range-day whose default branch is main. Builder: this session. Independent checker: the Spine result checker (`check_result`), reading change pull request [isleofdan/range-day#114](https://github.com/isleofdan/range-day/pull/114). The follow-up fix is [isleofdan/range-day#115](https://github.com/isleofdan/range-day/pull/115).

## What stands

- **The Vepr 7.62x39's trigger guard meets the grip (step 7.2).** The guard's bottom bar now runs back into the grip's front face. Dan: "Yes it passes".
- **The Vepr 5.45 is redrawn from Dan's side-on photograph (step 7.3).** It has:
  - the mid-gray two-piece handguard and grip, rounded;
  - a standard curved 30-round magazine of the AK-74 pattern, whose edges are arcs about one centre (Dan chose "standard 30 round mag");
  - the trigger guard meeting the grip.

  Dan: "Yes it passes".
- **The Remington .22, heavy barrel, is drawn for the first time (step 7.4).** It passed on the third drawing. Dan: "Great job. Yes."
  - The drawing was traced from his side-on product picture of the gray heavy-barrel model.
  - The scale is 28.05 pixels an inch, against an overall length of 36.5 inches (Gritr Sports; The Truth About Guns).
  - The stock was passed gray, its color sampled from the maker's picture of the gray model. Dan's rifle is olive drab (18 Dec), so the stock is now olive drab. Dan: "Olive 22 passes" (18 Dec, fingerprint 5a35354dca3ad8da). Live: merged as #116 (85cfeb9), deployed by run 50255660204 (17:20 JST, 08:20 UTC); copy run 50255983744 wrote all seven rifles with 0 differences, and the live check read "differs from data/rifles.json: none" at 17:30 JST (08:30 UTC).
  - The first two drawings were rejected and are on file under `notInTheApp`:
    - the first: "No. Let me find a better picture";
    - the second: "are you fatigued? Do we need to move to a new session? This is still way the fuck off in ways you should be able to see from the latest pictures I gave you."
- **Drawing from a picture is now a method, with a lock.** On Dan's word ("Save whatever you did here as a methodology for future use"):
  - `docs/DRAWING-FROM-A-PICTURE.md` holds the steps.
  - `scripts/reference-diff.py` lays a drawing over its reference picture at the same scale. It scores the overlap (pass at 0.85) and, for a picture of the owner's own rifle, the stock color (within 40 in each channel), and writes an overlay picture. Since 18 Dec it requires `--picture-is own|stand-in`: a maker's picture of the model gives the shape only.
  - `scripts/gun-studio.mjs` refuses to make Dan's pictures of any drawing whose basis says "reference photographs" unless that drawing has a pass on file in `docs/approvals/reference-diff.json`.
  - `CLAUDE.md` carries a one-line rule pointing at the method.
  - A memory note for this repository points at it too. It is kept in Claude Code's memory, not in the repository, so it is not in the diff. Read back on 18 Dec: note `feedback_drawing_from_a_picture.md`, version 8cade1d8ecdf, saved 2026-12-18T07:51:05Z, after the olive correction. Its first line reads "Any rifle drawing made from a reference picture follows docs/DRAWING-FROM-A-PICTURE.md", and it now says a maker's picture of the model is a stand-in for shape only.
- **Frame time is measured for the bench and shoulder views (steps 7.1 and 7.5).** `scripts/gun-frame-time.mjs` does the measuring; the figures are under Verify results, item 3.
- **The records copy covers the 5.45 and the .22 (step 7.6).** `scripts/copy-gun-records.js` lists ak-545 → 31a05e3d15d9 and remington-22 → d704abeedbbf. The copy has run, and the live game reads all seven drawn rifles from the Spine with no difference from `data/rifles.json` (Verify results, item 4).
- **Merged and live.**
  - #114 was merged on Dan's typed line "yes, merge range-day-thirty-six", with all 15 checks green, as a2a8e21. It was deployed by Deploy run 50091524276 and live from 00:42 JST on 18 Dec (15:42 UTC on 17 Dec).
  - #115, the copy workflow's count fix, was merged on Dan's "yes" with all 15 checks green, as d386bc0. It needs no deploy: the workflow runs from main.

## UI review (the bench, the shoulder and the close view, for the three rifles drawn)

No controls changed. The work is the rifle's look in three views. Pictures are in `docs/reports/range-day-thirty-six/`. For each rifle (`ak-762`, `ak-545`, `remington-22`) there are before and after pictures, all in the game:
- the bench: `<id>-bench-{before,after}-{412x915,1280x800,close}.png`;
- the shoulder: `<id>-lean-{before,after}-{412x915,1280x800,close}.png`;
- the studio views: `<id>-{side,left,whole,close}-after.png` and `<id>-studio-after.png`.

Before pictures of the .22 show its old, undrawn look.

1. **Speed of the frequent action:** not applicable. No action or control changed.
2. **Recovery:** not applicable. Nothing the player does changed.
3. **Finding the tool:** not applicable. No control moved.
4. **Orientation:** the rifle on the bench and at the shoulder now looks like the rifle the player chose. That helps recognition when switching rifles; nothing else changed.
5. **Feedback:** not applicable. Shots and hits read as before.
6. **Interruption:** not applicable. No typing.
7. **Thumb reach:** not applicable. No buttons changed. The 412×915 pictures show the rifle in the same place at both sizes.
8. **Defaults and prefill:** not applicable. No inputs.

Closing questions:
- **What was not added, and why:**
  - No in-game choice between the old and new looks, and no gray-or-olive color setting for the .22, because Dan passed one look per rifle.
  - No speed work on the .22's slightly slower bench view, because the brief limits step 7.5 to measurement.
- **Which of the eight Dan's requests came from:** none. All three of his requests this session were about looks: "Still doesn't meet", "cartoonish and blocky", and getting the .22 right.

## What the brief got wrong

1. **The .22's look: the brief was right and this session was wrong.** `docs/GUNS-LOOK.md` describes the .22 as olive drab. The drawing passed on 17 Dec was gray, its color sampled from a maker's picture of the gray model, and this report first filed the description as the brief's error. Dan, 18 Dec: "Mine is olive drab in real life." The stock is now olive drab, passed by Dan ("Olive 22 passes"). `docs/GUNS-LOOK.md` stays as it is.
2. **"Ask him to attach his photographs of it" (step 3).** Dan had no clear side-on photograph of his own .22. He sent two maker's product pictures of the Remington 597 instead: a gray sporter with iron sights, and the gray heavy barrel with a scope. The second, on a clear background, is what the passing drawing was traced from.
3. **"Change the script only by adding entries to its rifle list" (rule 5) was not enough.** The workflow around the script, `.github/workflows/copy-gun-records.yml`, required exactly five "0 differences" lines. The first copy run (50091995298) wrote and read back all seven rifles with 0 differences, then failed on that count and skipped the live check. #115 makes the workflow expect one line per rifle in the script's list. The script's own closing line still says "all five match": that text is fixed in the script, which the rule kept unchanged, and the check now accepts it whatever the number.
4. **The expected permission prompts.** Step 10 expected the auto-mode check to stop each workflow start with a prompt for Dan. Both the Deploy start and the two copy starts went through, and this session was shown no refusal. Whether Dan saw a prompt is not known from here.

## Deliberate divergences

- **DO NOT REVERSE: the overlap check gates Dan's pictures of a drawing made from a picture.** Two .22 drawings reached Dan without ever being compared with the picture he supplied, and both were far off. The second had the wrong scale (25.5 pixels an inch against the picture's 28.05). The third drawing was traced and checked with `scripts/reference-diff.py` and passed on first showing. The lock is in `scripts/gun-studio.mjs`. `--unchecked=<reason>` overrides it, and the reason is printed on the output.
- **New tools beyond the brief:**
  - `scripts/gun-studio.mjs` makes pictures of a drawing on its own (side, left, whole, close).
  - `scripts/reference-diff.py` is the overlap check.
  - `docs/approvals/reference-diff.json` is its record.

  All three are needed by the method Dan asked to keep.
- **`CLAUDE.md` gains one rule line** pointing at `docs/DRAWING-FROM-A-PICTURE.md`, so every session on this app reads it. This is outside the brief's steps. The scope change is Dan's own request in this session, typed after he passed the .22: "Save whatever you did here as a methodology for future use." A method that only this session knew would not bind the next one. It was merged in #114 on his typed line "yes, merge range-day-thirty-six", and the pull request's description names the change.
- **The copy workflow's count fix (#115)**, as above under item 3 of what the brief got wrong.
- **DO NOT REVERSE: the overlap check requires `--picture-is own|stand-in` (18 Dec).** The .22 was passed gray because its color was taken from a maker's picture of the gray model; Dan's rifle is olive drab. A stand-in picture now gives the shape only, and its color is not compared. The same correction went into `docs/DRAWING-FROM-A-PICTURE.md` (steps 1, 3, 4 and 6), into `CLAUDE.md`'s drawing line, and into the repository's memory note. It was merged in #116 on Dan's "Put olive 22 live".
- **The 7.62x39 and 5.45 drawings were passed before the overlap check existed** and were not run through it. They stay as Dan passed them.
- **The test browser was patched outside the repository.** This container's Playwright expected browser build 1194, and 1243 was installed. Links from the 1194 paths to the 1243 binaries were made under `/opt/pw-browsers`, outside the repository.

## Verify results

1. **Every drawing that ships carries Dan's pass for its current hash.** In `docs/approvals/drawings.json`:

   | Rifle | Hash | Verdict |
   |---|---|---|
   | ak-762 | 426daa86a7079ef8 | accepted |
   | ak-545 | 50543245622b962e | accepted |
   | remington-22 | 0de3e1df1cb0d68d (gray, 17 Dec), then 5a35354dca3ad8da (olive drab, 18 Dec) | accepted |

   `node --test test/drawing-approval.test.js test/guns.test.js test/data.test.js` gave "# pass 50 / # fail 0" with the .22 in place (commit a152e2e).
2. **The full `npm test` passed:** 322 of 322 locally, on the branch with every drawing in (4a77c89, the head that was merged), duration 1,931 s. The automatic checks passed 15 of 15 on #114's head and 15 of 15 on #115's.
3. **Frame time.** Measured by `scripts/gun-frame-time.mjs` in the test browser with software 3D, at 412×915 and twice the pixels, Full picture, median of 3 passes. Raw output: `docs/reports/range-day-thirty-six/frame-time-{before,after,after-22}.txt`. Software rendering is slow, so only the comparison means anything. Figures are a frame's loop / render time, in milliseconds.

   | Rifle, view | Before (main) | After (this branch) |
   |---|---|---|
   | ak-762, bench | 499.9 / 496.3 | 516.6 / 526.8 |
   | ak-762, shoulder | 500.0 / 503.9 | 516.6 / 517.9 |
   | ak-545, bench | 483.4 / 497.1 (old look) | 516.6 / 504.6 |
   | ak-545, shoulder | 500.0 / 480.8 (old look) | 500.0 / 495.3 |
   | remington-22, bench | 500.0 / 490.6 (old look) | 566.5 / 544.4 |
   | remington-22, shoulder | 483.3 / 486.2 (old look) | 516.7 / 526.2 |
   | iwi-x95, bench (unchanged rifle) | 500.0 / 494.8 | 516.6 / 504.2 |
   | molot-vepr-54r, bench (unchanged rifle) | 500.0 / 500.5 | 533.2 / 535.5 |

   The rifles whose drawing did not change also read 3–7% higher in the "after" run, so most of the rise is the machine, not the drawings. The .22's bench figure (566.5 against 500.0, +13%) is the one rise above that. It is listed under what the next session needs; no speed work was started.
4. **The records copy and the live check** (copy run 50234559638, on d386bc0, 18 Dec, 14:45 JST / 05:45 UTC). Verbatim from its log:

   ```
   writes start at 2026-12-18T05:45:03Z
   bcm-ar15: 0 differences
   iwi-tavor-sar: 0 differences
   iwi-x95: 0 differences
   ak-762: 0 differences
   molot-vepr-54r: 0 differences
   ak-545: 0 differences
   remington-22: 0 differences
   read back: all five match data/rifles.json, with name, type and other fields unchanged
   writes end at 2026-12-18T05:45:12Z (flyctl exit 0)
   live check, read at 2026-12-18T05:52:50Z, after the writes (2026-12-18T05:45:12Z):
   guns from the Spine: 18 records, 18 in the game, 0 not modeled · read in 49 ms (limit 5000 ms) at 2026-12-18T05:52:50Z · differs from data/rifles.json: none
   ```

   The first copy run (50091995298, 00:43 JST on 18 Dec / 15:43 UTC on 17 Dec) gave the same seven "0 differences" lines, then failed on the fixed count of five, which #115 fixed.

   The deploy's own checks (run 50091524276) passed:
   - "alive since 2026-12-17T15:42:47Z · a2a8e21";
   - the sign-in form;
   - the picture file at 674,872 bytes;
   - the crash test (500).

   Before the copy, the deploy's live line read "differs from data/rifles.json: ak-545, ak-762, remington-22", as expected.
5. **The overlap check on the passed .22:** a match of 0.923 against a 0.85 floor, with the stock color within 2 in every channel of the picture's (`docs/approvals/reference-diff.json`). The second, rejected drawing scored 0.718, and its color was off by 29, 24 and 56.

6. **Lines of the merged change, quoted, because the change is too long for a reader's copy.** `data/rifles.json` alone changed by 8,058 lines of drawing parts. `git diff f3e404a a2a8e21` (main before #114, then #114 merged) touched 88 files. These are its lines for the claims above.

   `scripts/copy-gun-records.js` (step 7.6):
   ```
   +  // range-day-thirty-six: the 5.45 redrawn and the .22 (records read back in range-day-thirty-five)
   +  ['ak-545', '31a05e3d15d9'],
   +  ['remington-22', 'd704abeedbbf'],
   ```
   `scripts/gun-frame-time.mjs` (steps 7.1 and 7.5) is a new file of 58 lines. Its head:
   ```
   +// range-day-thirty-six: the frame time of the two views where a drawn rifle shows, the rifle lying on the bench with the head up
   +// and the rifle in the shoulder, at phone size (412x915). scripts/picture-measure.mjs times only the view through a sight, where the
   +const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['iwi-x95', 'iwi-tavor-sar', 'bcm-ar15', 'molot-vepr-54r', 'ak-762', 'ak-545', 'remington-22'];
   ```
   The gate in `scripts/gun-studio.mjs` (a new file of 91 lines):
   ```
   +let refBook = {}; try { refBook = JSON.parse(readFileSync(join(root, 'docs', 'approvals', 'reference-diff.json'), 'utf8')); } catch {}
   +  if (!dr || !JSON.stringify(dr).includes('reference photographs')) continue;
   +  if (rec && rec.drawing === fp) { console.log(`${id}: reference diff passed (match ${rec.match}, ${rec.date})`); continue; }
   +  if (unchecked) { console.log(`${id}: NOT CHECKED AGAINST THE REFERENCE PICTURE (${unchecked})`); continue; }
   +  console.error(`REFERENCE DIFF MISSING: ${id}'s drawing has no pass in docs/approvals/reference-diff.json for the drawing as it stands; run scripts/reference-diff.py first`);
   ```
   `scripts/reference-diff.py` is a new file of 156 lines.

   The gate run on 18 Dec on main. With a copy of `data/rifles.json` in which only the .22's `lengthIn` was changed, from 36.5 to 36.6:
   ```
   REFERENCE DIFF MISSING: remington-22's drawing has no pass in docs/approvals/reference-diff.json for the drawing as it stands; run scripts/reference-diff.py first
   exit 1
   ```
   With the drawing as passed:
   ```
   remington-22: reference diff passed (match 0.923, 2026-12-17)
   ```
   `python3 scripts/reference-diff.py remington-22 <Dan's picture> <overlay>` on the same day:
   ```
   stock color: picture #727172, drawing #707071 (off by [2, 1, 1])
   remington-22: 28.05 pixels per inch, picture tilted 0.00 degrees; match 0.923 (minimum 0.85); worst stretches (inches from butt): 14-16 0.85, 12-14 0.86, 18-20 0.87, 0-2 0.87, 10-12 0.87
   reference diff passed; recorded in docs/approvals/reference-diff.json
   ```
   That run rewrote only the record's date, which was put back.

   The approval records in `docs/approvals/drawings.json`, read from main:
   ```
   rifle: Molot Vepr, 7.62x39 | 426daa86a7079ef8 accepted 2026-12-17 "Yes it passes", answering "Does the 7.62x39's trigger guard …
   rifle: Molot Vepr, 5.45x39 | 50543245622b962e accepted 2026-12-17 "Yes it passes", answering "Does the redrawn Vepr 5.45 pass? …
   rifle: Remington semi-auto .22 LR, heavy barrel | 0de3e1df1cb0d68d accepted 2026-12-17 "Great job. Yes.", answering "Does the .22's redraw pass?"
   notInTheApp .22 | 11d35e4110348b38 rejected "No. Let me find a better picture", answering …
   notInTheApp .22 | not recorded rejected "are you fatigued?  Do we need to move to a new se…
   ```
   The second rejection's fingerprint was not taken before that drawing was replaced, so its entry says "not recorded". `test/drawing-approval.test.js` passes with these entries (item 1).

7. **The method document's steps as merged in #114** (`sed -n 22,68p docs/DRAWING-FROM-A-PICTURE.md` at a2a8e21; steps 1, 3, 4 and 6 were changed in #116 for stand-in pictures, item 8; the document is a new file of 87 lines in #114, with sections "Why this method exists", "The steps", "What made it work" and "Limits"):

   1. **Get the picture onto disk, outside the repository.** The rifle side-on,
      on a plain or transparent background. A maker's product image is ideal.
      Dan's pictures are saved from the conversation into the scratchpad and
      never committed.
   2. **Set the scale from the picture, not from memory.** Measure the rifle's
      length in pixels from butt to muzzle. Take its overall length in inches
      from a cited maker or retailer page. Pixels an inch = pixels ÷ inches.
      Write the source into the drawing's `lengthIn`.
   3. **Trace the outline.** Run
      `python3 scripts/reference-diff.py <id> <picture> <overlay.png> --trace`
      (add `--mirror` when the muzzle points left). It prints the picture's top
      and bottom edge every half inch, in the drawing's own units (inches
      from the butt, inches up from the bore line). The drawing's points in
      `scripts/rifle-drawings.py` come from those numbers.
   4. **Take colors from the picture's pixels.** Sample the stock, metal and
      furniture in the picture and use those values. Never use a color you
      remember, or one a summary describes.
   5. **Try the drawing.** Run `python3 scripts/rifle-drawings.py <id>`, which
      writes `data/rifles.json`. Revert that file unless the drawing is passed.
   6. **Run the overlap check until it passes.** Run
      `python3 scripts/reference-diff.py <id> <picture> <overlay.png>`. It lays
      the drawing over the picture at the same scale and reports:
      - the overall match (the shared area divided by the combined area), with
        a pass floor of 0.85;
      - the worst two-inch stretches;
      - the stock color against the picture's, off by no more than 40 in any
        channel.
      The overlay picture shows the mismatch: blue where only the picture
      has rifle, red where only the drawing has rifle. Fix the worst
      stretches first. A pass is recorded in
      `docs/approvals/reference-diff.json` against the drawing's fingerprint.
   7. **Make Dan's pictures.** Run
      `node scripts/gun-studio.mjs <dir> <tag> <id>`. It refuses any drawing
      whose basis says "reference photographs" but has no overlap pass for the
      drawing as it now stands. `--unchecked=<reason>` overrides that, and the
      reason is printed on the output.
   8. **Show Dan three things at once:**
      - his picture beside the drawing, at the same scale and facing the same
        way, with the overlap picture;
      - the studio views (`<id>-studio-after.png`);
      - the in-game before and after (`scripts/before-after.py`).

      Ask one question: does it pass?
   9. **Record his words.** Every verdict goes in
      `docs/approvals/drawings.json`, with the fingerprint taken from the
      "code hash" in `test/drawing-approval.test.js`'s failure text. Rejected
      drawings go under `notInTheApp`.

   **On the checker's copy of #114.** On 18 Dec GitHub served the whole diff of #114: `gh api repos/isleofdan/range-day/pulls/114 -H "Accept: application/vnd.github.diff" | wc -c` gave 670,693 bytes across 88 files. The checker's copy held a part of it: 5,607 lines in check 20261218-055805-c8fd2f, and 3 files in check 20261218-060123-0a2687. The lines it could not see for steps 7.1 (`scripts/gun-frame-time.mjs`) and 7.6 (`scripts/copy-gun-records.js`) are quoted in item 6. The `CLAUDE.md` line is Dan's own request, under Deliberate divergences. It was merged on his typed line and is now on main, so it cannot be taken out of #114.

8. **The olive drab .22 (18 Dec).** `scripts/reference-diff.py` on the olive drawing:
   ```
   (no --picture-is)  reference-diff.py: error: the following arguments are required: --picture-is
   --picture-is own   stock color: picture #727172, drawing #565a3b (off by [28, 23, 55]) ... REFERENCE DIFF FAILED  (color)
   --picture-is stand-in   stock color: not compared (the picture is a stand-in for the rifle; the drawing's #565a3b must come from the rifle's own description)
                      remington-22: 28.05 pixels per inch, picture tilted 0.00 degrees; match 0.923 (minimum 0.85) ... reference diff passed
   ```
   `node --test test/drawing-approval.test.js test/data.test.js test/guns.test.js`: "# pass 50 / # fail 0" with Dan's pass recorded. The automatic checks passed 15 of 15 on #116's head (0469706). #116 was merged as 85cfeb9 on Dan's "Put olive 22 live". Deploy run 50255660204 passed its checks (sign-in form 303, crash test 500); its live line read "differs from data/rifles.json: remington-22", as expected before the copy. Copy run 50255983744 (writes ended 08:21:48 UTC) gave seven "0 differences" lines, and its live check, read at 17:30 JST (08:30:31 UTC), gave "differs from data/rifles.json: none".

## Asks

1. **Merge this report's final update?** It records the olive .22 as live; nothing in the game changes. Recommended: yes.

## What the next session needs

- **Work:** the planning chat's queue: the match work, variable-speed walking and running, and the lit-3D hands and gun.
- **If a rifle is drawn or redrawn from a picture:** follow `docs/DRAWING-FROM-A-PICTURE.md`; `scripts/gun-studio.mjs` enforces the check.
- **Frame time:** the .22's bench view measured about 13% slower than before (566.5 against 500.0 ms a frame). Its shoulder view, and the other rifles, rose about as much as the unchanged rifles did. If it matters on the phone, a place to start is the .22's stock outline (26 points, most with rounded corners); whether it costs more than the other drawings' parts was not measured.
- **Environment:** this container's Playwright looks for browser build 1194, and 1243 is installed. Link the 1194 paths to the 1243 binaries before the browser suites run. The full `npm test` takes about 32 minutes; run it in the background.
- **Branches:** after a squash merge, restart the session branch from main.

## Closing message to Dan

The olive drab .22 is live, and all seven drawn rifles match your gun records. Everything from this session is now live.

Needed from you:
1. Merge the report's final update? It records the olive .22 as live; nothing in the game changes. Recommended: yes.
