# FIELD REPORT — range-day-thirty-three — 2026-12-14

Route: cloud Claude Code session (claude.ai, environment kind anthropic_cloud), from the Wall card `range-day` (brief "START HERE — range-day-thirty-three", event of 14 Dec 10:40 UTC). Permission mode: auto. Builder: this session. Independent checker: the Spine result checker (check_result), reading change pull request #105.

## What stands

- **AK 7.62 peep (KNS adjustable rear peep), on the firing line:** the hard-edged black box to the foot of the view is gone. The rear sight is now drawn as its parts (`drawPeepLeaf`):
  - the round housing with the peep's hole in it, its top the data's 49.11 MOA over the aim;
  - the leaf it rises from, square-shouldered and the data's 221 MOA wide, with the notched windage wheel on its face to the right;
  - the AK rear sight base and the rounded, ribbed dust cover below, in the notch sights' style.

  It is soft (near the eye), with the range beside and above it. The ball front is drawn first, so the rear hides its stem below the hole. Dan: "The AK peep passes." On his phone: "yes, the AK peep looks right on my phone".
- **FAB flip-up front (Tavor SAR and X95), on the firing line:** the guards end at their own foot, the data's new 154.7 MOA height, on a base clamped to the Tavor's top rail (`drawFlipFront`). The whole front is drawn under the rear sight, which hides it outside the hole. Before, the guards and the post were drawn over the rear sight to the foot of the view. Through the hole the post stands on the target as before; outside it the front shows only as faint dark shapes. Dan: "The flip-up passes." On his phone: "yes, the Tavor flip-up looks right on my phone".
- **Where any sight aims is unchanged.** No engine figure, no figure that aims and no scale moved. The ring's aperture, its least size and peepHousingTimesRing are untouched.
- **New drawing figures** in `data/sights.json`, each an estimate with its basis:
  - KNS `rearBody`: shoulderBelowMoa, heightMoa, baseWidthMoa, bottomWidthMoa, wheel {rightMoa, downMoa, radiusMoa}, body "dust cover";
  - FAB `frontEars.heightMoa`;
  - FAB `frontBase` {widthMoa, heightMoa, railWidthMoa (the 0.835 in Picatinny width), railBottomWidthMoa}, body "top rail".
- Merged as #105 (aaba0bf) on Dan's typed "yes" and deployed.
- **Not changed** (Dan's choice in the card note): the AR's Troy peep and the SeeAll.

## UI review (the firing line's sight picture through the two sights; the only screen touched)

Pictures: `docs/reports/range-day-thirty-three/kns-peep-412x915.png` and `fab-flipup-412x915.png` (whole phone screen after), the `-before-412x915.png` pair (whole phone screen before), and `*-before-after-412x915.png` / `-1280x800.png` (the view before and after). The screen has one state per sight; the flip-up's small peep is the same drawing with the data's smaller hole.

1. Speed of the frequent action: not applicable; aiming and Fire are unchanged.
2. Recovery: not applicable; a drawing only, nothing to reverse.
3. Finding the tool: unchanged; no control moved.
4. Orientation:
   - AK: improved. The range shows beside and above the sight, where the box hid the lower middle of the view.
   - Flip-up: no false shapes. The pale bars outside the hole are gone; the dark around the hole is this rear sight at the eye.
5. Feedback: unchanged; shots and hits show as before.
6. Interruption: not applicable; no typing on this screen.
7. Thumb reach: unchanged; Steady and Fire are at the foot of the phone screen (the whole-screen pictures above).
8. Defaults: not applicable.

Not added, and why: no setting to switch between the old and new drawings, because Dan passed the new ones.

## What the brief got wrong

- **Item 2: "the Tavor body below … the range visible around them" cannot show on the firing line.** The FAB rear peep sits about 3.5 in from the eye, so its housing covers more than the view's 400 MOA. The front, its base and the rail are behind it, and through the 116 MOA hole only the post shows. The guards are not visible through the hole: by the data's own figures they stand 86 MOA either side of the aim, outside the hole's 58 MOA radius. range-day-twelve's test already noted this ("hidden by it, as through the real peep").
  - What was done: the guards, base and rail are drawn at real height under the rear sight, so they show fully wherever the rear sight does not cover them (the match's aimed view draws the housing as a disc with the world round it).
  - Dan passed the line's look with this explained to him.
- Section 6 named the browser suites as needing Playwright pointed at the container's browser. Concretely: this container has browser build 1243, and the repository's Playwright 1.56.1 looks for build 1194. Paths named for 1194, linked to the 1243 binaries, made every browser suite run here.
- **The Sylmar course (`angeles-sylmar`) has no 3D picture** (`pictureReady` is false), so the before/after pictures were taken on the canyon course (`cta-piru`), as the survey's were.

## Deliberate divergences

- **DO NOT REVERSE: the FAB front is drawn before (under) the rear sight.** The rear sight is at the eye and hides the front outside the hole. `test/notch-sights.test.js` fails if the post shows below the hole.
- **DO NOT REVERSE: the KNS ball front is drawn before the peep's leaf.** The leaf hides the stem below the hole; the same test fails if the stem shows there.
- **The KNS peep's hole keeps the old ring drawing exactly:** the soft fade from 0.9 to 1.25 times the aperture's radius. The leaf is cut clean round it on its own sheet. The housing's blur is the notch leaf's (0.9% of the view).
- **The approval check's coverage now names `drawPeepLeaf` and `drawFlipFront`,** so neither can change without Dan's recorded words. The new book entries are:
  - "AK 7.62 peep on the firing line" (drawPeepLeaf);
  - "flip-up irons on the firing line" (drawRingAndPost, drawFlipFront).

  drawFront is untouched, so the notch sights' approved hash stands.
- **The old rearBody branch inside drawRingAndPost was removed.** The KNS is the only sight with a rearBody, and it now returns to drawPeepLeaf first.
- **New script `scripts/line-sight-shots.mjs`:** the line's sight view for one rifle and sight at both sizes, on the full picture, signing in through the form. With `--before <dir>` it also makes a before/after picture.
- Every standing DO NOT REVERSE item is untouched:
  - the sights 17% below the middle; sightPictureDeg 20; peepHousingTimesRing; the red dot's least size;
  - the raise is drawing only;
  - the no-zoom test; the drawing-approval check and its coverage (extended, not reduced);
  - the tests opening the line with view=sight;
  - three positions; a release counts once;
  - a pistol's irons on the line are drawPistolUp;
  - a rifle notch sight's front is drawn before its rear leaf.

## Verify results

Change pull request: #105 (https://github.com/isleofdan/range-day/pull/105), merged as aaba0bf on Dan's typed "yes".

1. **All suites green.**
   - Locally before any change: `npm test` passed 157 tests with 0 failures, the browser suites skipped until Playwright was pointed at this machine's browser.
   - Locally after the change: `npm test` passed all 306 tests with 0 failures and 0 skipped (all browser suites ran, including no-zoom and the five-size touch test). The first run was made before Dan's verdicts were recorded; the drawing-approval check ran 9 of 9 green after they were.
   - On #105's final commit (db3d017), all 15 automatic checks passed (Checks run 49282482041), including every screenshot shard, and again on main after the merge (Checks run 49287752781).
2. **Aim geometry test:** `test/notch-sights.test.js`, range-day-thirty-three verify 2, at 412×915 and 1280×800, for the AK 7.62 with the KNS peep and for the Tavor SAR and X95 with the FAB flip-up.
   - Both sights: the front's top is on the aim line; the front is the data's width; the hole is the data's aperture.
   - KNS:
     - nothing is drawn over the housing, and the housing's top is at its 49.11 MOA figure;
     - the world shows beside the housing;
     - the leaf is solid across its width under its shoulders;
     - no stem shows below the hole.
   - FAB:
     - the post is hidden below the hole;
     - each guard's top is at 34.38 MOA;
     - nothing stands between guard and post above the guards' foot, and the base stands below it;
     - nothing stands beside the base.

   Tried against wrong drawings:
   - the ball drawn over the rear sight failed it ("no stem below the hole");
   - the housing 20% taller failed it ("nothing drawn over the housing");
   - the guards' foot moved up (60% of their height) failed it;
   - main's old drawing failed it ("the post is hidden below the hole");
   - the guards left unclipped passed, correctly: on the line the base and the rear sight cover their lower part, so nothing visible differs.
3. **Before and after screenshots at both sizes,** in `docs/reports/range-day-thirty-three/`: `kns-peep-before-after-412x915.png` / `-1280x800.png` and `fab-flipup-before-after-412x915.png` / `-1280x800.png`, plus whole-phone-screen pictures before and after.
4. **Dan's recorded words:** `docs/approvals/drawings.json`, the entries "AK 7.62 peep on the firing line" ("The AK peep passes.") and "flip-up irons on the firing line" ("The flip-up passes."), each naming the pictures he saw.
5. **After the deploy:**
   - Deploy run 49287780588: success, on aaba0bf.
   - Production check run 49288468485: success, on aaba0bf.
   - Dan's phone checks: the firing line through the AK 7.62's peep ("yes, the AK peep looks right on my phone") and through the Tavor's flip-up ("yes, the Tavor flip-up looks right on my phone").
6. **Result check:** PASS, job 20261214-125140-960c08 (21 seconds), Spine result checker (Codex) reading pull request #105, its checks and this report.

## Dan's words

- "The AK peep passes." (AK 7.62 peep pictures, phone and computer)
- "The flip-up passes." (flip-up pictures, phone and computer)
- "yes" (merge and put live)
- "yes, the AK peep looks right on my phone"
- "yes, the Tavor flip-up looks right on my phone"
- He asked, aside: "At what distance should this sight be zeroed on this gun?" The answer: 100 yards (a clean reference that both courses have in paper and steel, and the sight's travel is short, about 20 half-minute clicks each way by one buyer's review), with 50 yards as the other common choice. General shooting practice, not a figure from the game.

## Asks

None. Every iron sight kind from the range-day-thirty-two survey is now redrawn, except the two Dan chose to leave (the Troy peep and the SeeAll).

## What the next session needs

- The match work (variable-speed walking and running, then the lit-3D hands and gun), for a coding session, brief to come from the chat.
- Still folded into the later gun-image realism work: the 1911's own back (hammer and grip safety), and the Troy peep and SeeAll if Dan wants them redrawn then.
- Environment facts for a cloud session here:
  - Playwright 1.56.1 needs browser paths named for build 1194, linked to the container's 1243 (see "What the brief got wrong").
  - The 3D picture is on the canyon course only.
