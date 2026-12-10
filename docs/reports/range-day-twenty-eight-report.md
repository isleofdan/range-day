# FIELD REPORT — range-day-twenty-eight — 2026-12-10

Result check: not called this session. The Spine connector's `check_result` has failed with a 401 since 5 Dec, and the Stratex (Taste) connector needed a fresh sign-in mid-session; the session closed on Dan's word ("Let's just roll it into the next session") before either was retried.

## What stands

- **Steady no longer zooms.** In the match (`/match`), every sight that does not magnify (iron sights, red dots, the SeeAll) keeps the walking 70-degree view with the gun up. Only the 3x magnifier narrows it. The world does not move when the gun comes up. Dan confirmed on his phone, 9 Dec: "Yes".
- **The gun up looks like a held gun** (Dan, 9 Dec: "the sight looks like shit and pops up too high").
  - The pistol shows its slide, rear sight and front post (the post only as tall as the notch), with both hands and the forearms. The rifles show the receiver and rail, with the front hand on the handguard. The peep is a soft ring, and the red dot is a small housing on the rail with the world clear around it.
  - The sights sit 17% of the view's height below its middle (`data/courses.json` `sightLineBelowCentre`; 12% in #90, lowered on Dan's "a bit too high").
  - The gun rises into place over 0.22 s (`raiseS`) instead of appearing in one frame.
  - With the gun up, the controller's right stick swings it at up to 60 degrees a second (`gunUpTurnDegPerS`; it was a bare 6 in code). The push is squared, so a small push is still fine.
- **The hands are dark gloves with no finger detail.** Dan, 10 Dec: "Much better, but the hands still look fucking horrible". On his word this rolls into the next session (see "What the next session needs").
- **The firing line is unchanged.** Every change is inside the match's wide view.
- **Merged and deployed on Dan's yes:**
  - #89, the Steady zoom fix (9 Dec);
  - #90, the gun drawn up with the sights lower and the raise (10 Dec);
  - #91, the gloves, the lower sights and the faster stick (10 Dec).
  - Each had green checks, a successful Deploy and a passing production check.

## UI review (the match's gun-up view)

Screenshots: `docs/reports/screenshots/match-gun-up-*.png` (phone 412×915 and computer 1280×800), with close-ups of the hands in `docs/reports/range-day-twenty-eight/hands-pistol.png` and `hands-rifle.png`.

1. **What is it for?** Aiming at a target in the walking view without losing your place.
   - It does: the view keeps its width and the world stays still.
2. **What does the eye land on first?** The front sight on the target, just below the middle.
   - Pistol: the red fiber dot in the rear notch.
   - Rifle: the red dot or the peep ring.
3. **Is the aim point unmistakable?** Yes for the pistol, the peep and the SeeAll.
   - The red dot's dot is 1.8 px at the phone size: visible, but small.
4. **Does anything cover what matters?** No. The hands and gun sit below the sight line, and the targets above it stay clear.
5. **Does it read as a gun held at the eyes?** The gun and sights do. The hands do not, on Dan's word and on a close look:
   - **Pistol:** the hands are two smooth rounded blocks like boxing gloves. The thumbs are two leaf shapes sticking up past the slide. Nothing wraps the grip, there are no knuckles or wrists, and the forearms are flat bars.
   - **Rifle:** the front hand is a rounded cube that floats beside the rail, touching nothing.
6. **Does it move right?** The raise is quick and settles into the line.
   - Phone check: the pistol no longer jumps or zooms.
   - Not yet tried by Dan: the red dot and the magnifier.
7. **Is it the same across sizes?** It scales with the view, so the phone held sideways (800×330) gets the same picture.
8. **Plain words?** No new words on screen.

## What the brief got wrong

- **"The sight picture drawn at that scale."** Read literally at 70 degrees, a front post is about 1 px wide on a phone, a pistol slide about 13 px, and a 2-minute red dot less than a pixel. The sights are drawn at a floor of a 20-degree view (`sightPictureDeg`, with its basis written in the data). The aim point is the sight's centre at either scale, so no shot moves.
- **The brief treated the zoom as the whole fault.** Once it was gone, the picture itself was the next fault: no gun, sights at the dead centre, and the gun appearing in one frame. Dan named these on his phone. The next brief should treat the match's gun-up picture as a drawing job in its own right.

## Deliberate divergences — DO NOT REVERSE

- **The sights sit below the view's middle** (17%), and the gun aims at the point that was there while walking, so nothing in the world moves. Putting them back at the centre is what Dan called "pops up too high".
- **The sight floor scale** (`sightPictureDeg` 20), the peep's housing (`peepHousingTimesRing`) and the red dot's least size (1.8 px). Without them the sights are too small to aim with on a phone.
- **The raise is drawing only.** The aim is set at once on Steady, and only the picture travels.

## Verify results

- **Tests:**
  - New test: for all eight match guns, the field does not change and a stage point moves under 2 px on Steady. It failed on the code before the fix.
  - Second test: the sights sit on the data's line below the middle, the gun is not fully up on the first frame and does finish coming up.
  - Magnifier test: it narrows, and the middle stays.
  - The full match suite passes locally (8 of 8) and in the checks on #89, #90 and #91.
- **Five-size touch test:** passes (800×330, 740×340, 915×412, 412×915, 1280×800).
- **Production checks:** passed after each deploy (runs 48319428424, 48478011342, 48515706715).
- **Frame times** (measured on #89's drawing in headless software graphics, mean ms):
  - At 412×915, full picture, gun up: about 366 against main's 268.
  - Walking: about 344 against main's 360.
  - Light and plain pictures: unchanged.
  - Not re-measured for the drawing added in #90 and #91.
- **Dan's phone checks, with the controller:**
  - The pistol: no jump in width (passed, 9 Dec).
  - The redrawn gun: "still an improvement" (10 Dec), then "Much better".
  - The red dot, firing a hit, and the magnifier still zooming: not walked through. The session closed on Dan's word first.

## Asks

1. **The hands, next session: redraw them from a real reference outline, or show less of them?** Recommended: redraw from an outline:
   - **Pistol:** the firing hand's web high on the back of the grip, the support thumb laid along the frame under the slide, and the fingers wrapping the front of the grip, visible below the trigger guard. Wrists, then forearms in sleeves narrowing toward the gun.
   - **Rifle:** the front hand wrapped around the handguard, actually touching it.
   - Done at the phone's real resolution, with close-up screenshots checked before Dan sees it.
2. **Frame time for the new drawing.** Recommended: measure it in the next session at 412×915 and 800×330, carried and up, against main. It may cost a little on the full picture.

## What the next session needs

- The hands, as ask 1, with the close-ups in `docs/reports/range-day-twenty-eight/` as the starting point. The drawing is in `public/line.js`: `heldHand`, `forearm`, `drawPistolUp`, `drawRifleBody`.
- Dan's unfinished phone check: the red dot (no jump), fire and hit, and the magnifier still zooming.
- Then moving steel, as the card's queue had it.

## Closing message to Dan

The view no longer zooms on Steady, and the gun now comes up as a gun held at the eyes, a little lower, with a quick rise and a faster right stick. All of it is live. The hands are the one thing left, and they go to the next session with close-ups of what's wrong.

Needed from you: open and merge the notes-only pull request carrying this report? yes / not yet
