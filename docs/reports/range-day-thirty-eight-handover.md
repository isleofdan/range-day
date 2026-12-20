# HANDOVER — range-day-thirty-eight — 2026-12-20

The first session on the range-day-thirty-eight brief (the card's START HERE note of 2026-12-20 09:43 UTC) stopped part-way
because its context was running out, with Dan's agreement ("yes" to finishing the rifle round there and handing the rest over).
A fresh session picks up the same brief from here, on the same branch: `claude/hopeful-allen-yqxesz`. No pull request is open
yet, nothing is merged or deployed, and nothing has changed on the live site.

## What stands (all pushed to the branch)

- **Jericho 941 drawing (7.1):** accepted by Dan in round 3 ("Yes, the Jericho passes"). The slide's upper flats slope in ahead
  of the rear serrations. This uses a new part kind, `prism` (`src/scene/prism.mjs`; `lib/guns.js` accepts it). The
  reference-diff match is 0.924.
- **Pistol hands (Jericho):** accepted by Dan in round 4 ("Good enough for now") after rejections in rounds 1–3.
  - They are rebuilt as explicit lofted meshes (`src/scene/handmesh.mjs`, `pistolHand` and `cuffMesh` in `carry.mjs`).
  - Each finger keeps its flat side to the grip as it wraps.
  - Elbows are solved from fixed shoulders, with arm lengths from the US Army's ANSUR II survey (`data/look.json`,
    `carry.body`).
  - The carried gun is mirrored across, so the right hand is on the shooter's right (see the finding below).
- **Rifle hands (BCM, SAR, X95):** accepted by Dan ("Good enough for now").
  - Right hand: the same construction, with the wrist 190 degrees round the grip and 1.2 in out. Behind the grip, a real
    forearm can't reach it without a 45-degree wrist bend.
  - Left hand: a new `guardHand` on the handguard.
  - Elbows swing to where the wrist bends least.
  - The rifle carry is now 0.16 m down with the muzzle 8 degrees down. At 0.20 m and 22 degrees the rifles were below the
    picture's edge.
  - `handguardOf` now reads the SAR's two side panels as its forend and the X95's handguard plus housing as one section.
  - On a bullpup, the right hand's fingers sit under the grip's top, not under the foot of its long trigger guard.
- **Checks added:**
  - `test/hand-proportions.test.js`: forearm, wrist bend, elbows, thumb, knuckle width and glove brightness against ANSUR II,
    for every gun the match carries.
  - `scripts/carry-studio.mjs` refuses a reference photo whose hands are under 300 by 300 pixels.
  - The approval test's coverage now includes `handmesh.mjs`.
- **Fixed, not from the brief:** a console error, "THREE.Object3D.add: object not an instance", shown every time a rifle was
  carried. It came from `held.add()` with no optic, and it predated this session.

## What is left of the brief

1. **7.1, the other four pistols:** the Springfield XD-S, the two XDs and the Dan Wesson 1911. They have no `drawing` in
   `data/rifles.json`, so the match shows no gun in hand for them. Trace them from pictures with `scripts/pistol-drawings.py`,
   per `docs/DRAWING-FROM-A-PICTURE.md`. One round each with Dan, verdicts in `docs/approvals/drawings.json`.
2. **The pale patch on the left sleeve** near the wrist, in the rifle view: the glove's cuff is wider than the sleeve where the
   sleeve starts. Dan accepted the rifles with this still showing. It is the first look fix.
3. **7.2, frame time** before and after, with `scripts/match-frame-time.mjs`. The "before" comes from a worktree of `main`.
4. **7.3, the drag-direction setting**, as its own commit.
5. **Full `npm test`** (about 32 minutes) in the background, then the close-out, in the brief's order:
   - pull request;
   - merge only on Dan's typed "yes, merge range-day-thirty-eight";
   - Deploy;
   - live check;
   - field report;
   - `check_result`.
6. **The pistols' new `drawing`** goes to the Spine gun records through `.github/workflows/copy-gun-records.yml` after the
   deploy. `/alive/guns` must read "differs from data/rifles.json: none".

## Findings for the report

- **Every 3D gun is drawn as its mirror image.** The drawings put a gun's left at +x; three.js puts the shooter's right at +x.
  It is fixed for the carried gun only, with `held.scale.set(-1, 1, 1)`. The zero bench's 3D gun is still mirrored: an ask
  for Dan.
- **A "rejected" verdict still passes the approval test** (it checks only that the hash is recorded), so a rejected drawing
  could ship. Propose making the test require "accepted".
- **No rifle reference photo with hands of 300 pixels or more was reachable.** Wikimedia answers 429 to this session, and
  IWI's X95 photo is 800×464. The rifle round was judged against that small photo. The next session should ask Dan for a
  photo download (one link per message).
- **The hands error analysis** is recorded in Taste constraint vs5smi2pr6is80gisdzd (a new instance, plus the enforcers
  above).

## Dan's decisions this session

- **Jericho drawing:** accepted, round 3.
- **Pistol hands:** accepted, round 4 ("Good enough for now").
- **Rifle hands:** accepted ("Good enough for now").
- **Handing the rest to a fresh session:** "yes".
