# Drawing a rifle from a reference picture

The method that produced the .22's passing drawing in range-day-thirty-six,
on the first try after the method existed. Two earlier drawings of the same
rifle had been rejected, and neither had been checked against the picture
it was meant to copy. Use this method for every rifle drawing made from a
picture (Dan's photograph or a maker's product image). Dan's words on the
result: "Great job. Yes."

## Why this method exists

Drawing from memory, or from a description of a picture, produced shapes
and colors that looked plausible but were wrong. The second .22 drawing
had the wrong scale (25.5 pixels an inch against the picture's 28.05) and
an olive color taken from a photograph that never arrived. Nothing in the
work compared the drawing with the picture, so the error reached Dan. This
method makes that comparison a gate: a drawing that does not match its
picture cannot be shown to Dan.

## The steps

1. **Get the picture onto disk, outside the repository.** The rifle side-on,
   on a plain or transparent background. A maker's product image is ideal.
   Dan's pictures are saved from the conversation into the scratchpad and
   never committed. Note whether it shows Dan's own rifle or only another of
   the same model (a stand-in): the check in step 6 asks.
2. **Set the scale from the picture, not from memory.** Measure the rifle's
   length in pixels from butt to muzzle. Take its overall length in inches
   from a cited maker or retailer page. Pixels an inch = pixels ÷ inches.
   Write the source into the drawing's `lengthIn`.
3. **Trace the outline.** Run
   `python3 scripts/reference-diff.py <id> <picture> <overlay.png> --picture-is own|stand-in --trace`
   (add `--mirror` when the muzzle points left). It prints the picture's top
   and bottom edge every half inch, in the drawing's own units (inches
   from the butt, inches up from the bore line). The drawing's points in
   `scripts/rifle-drawings.py` come from those numbers.
4. **Take colors from the rifle, not from a stand-in.** When the picture is
   Dan's own rifle, sample the stock, metal and furniture in it and use those
   values. When it is a stand-in, its colors are another rifle's: take the
   colors from `docs/GUNS-LOOK.md` and Dan's word, and say in the drawing's
   basis where the shade comes from. Never use a color you remember, or one a
   summary describes. (Range-day-thirty-six: the .22 was first passed gray,
   sampled from a maker's picture of the gray model; Dan's is olive drab.)
5. **Try the drawing.** Run `python3 scripts/rifle-drawings.py <id>`, which
   writes `data/rifles.json`. Revert that file unless the drawing is passed.
6. **Run the overlap check until it passes.** Run
   `python3 scripts/reference-diff.py <id> <picture> <overlay.png> --picture-is own|stand-in`
   (required; it refuses to run without it). It lays
   the drawing over the picture at the same scale and reports:
   - the overall match (the shared area divided by the combined area), with
     a pass floor of 0.85;
   - the worst two-inch stretches;
   - the stock color against the picture's, off by no more than 40 in any
     channel, for Dan's own rifle only; with a stand-in it prints that the
     color was not compared.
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

## What made it work

- **The comparison is a program, not an impression.** One number decides
  whether Dan sees the drawing, and the overlay shows where it is wrong.
- **Every figure is read from the picture or a cited page.** Nothing comes
  from recollection or from an earlier summary of the conversation.
- **The gate sits in the tool Dan's pictures come from.** It holds even
  when a later session never reads this page.
- **Dan sees his own picture next to the drawing.** He judges the match
  directly, without having to imagine it.

## Limits

The check compares only the side outline and the stock color. It says
nothing about depth, the far side, or small parts under about a quarter
inch, so Dan's eye stays the final judge. A scope in the picture is cut
off with `--clip-up`, because the drawing's optic comes from the optic
record.
