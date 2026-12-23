# Plan

## Decisions (range-day-one, 16 Nov 2026)

- **Crash reporting is off for now.** The Sentry token that `docs/NEW-APP.md`
  step 4 needs (`/data/home/dan/.config/sentry/auth-token`) lives on the
  rented Linux machine only, and this app was built in a cloud session on
  Dan's instruction. `SENTRY_DSN` in `fly.toml` stays empty, so nothing is
  sent. Turning it on is an ask for the origin chat: a later session on the
  machine follows step 4.

- **One engine, in `public/engine.js`,** loaded by the pages as a script and
  by the tests as a module, so there is one set of maths. Fourth-order
  Runge-Kutta at 1 ms steps; ICAO standard air for the drag coefficients
  (the convention the makers' own tables follow, as the two reference
  checks show).
- **The data file is the only place a number lives**, each figure with its
  source and the date read or an estimate with its basis; `lib/data.js`
  refuses a bare number. This session read maker pages through the search
  engine's indexed text, because the cloud session's network allows web
  search but no page fetches; every source note says so.
- **Drag tables** come from the open-source py-ballisticcalc library's copy
  of the standard G1 and G7 functions, at a named commit, because
  jbmballistics.com could not be reached; the engine is checked against
  two makers' published tables to confirm them.
- **Sellier & Bellot's 174 gr 7.62x54R load uses its G7 figure** (0.240),
  because the maker's own drop table follows it to 1,000 m within 0.06
  MOA, while their G1 figure (0.477) only matches to about 700 m.
- **The Vepr's barrel is 20.5 in** in the data: the importer lists the
  thumbhole-stock model with 16.5, 20.5 and 23.2 in barrels and the brief
  describes a long barrel of about 18 in; the nearest listed length is
  used, marked an estimate.
- **A rifle needs zeroing because of its own offset** (`boreOffsetMoa` in
  `data/rifles.json`, a fixed estimate per rifle), not because of a random
  draw: so a saved zero means something and tests can repeat it.
- **Two courses, two pairings:** the canyon course (modeled on California
  Tactical Academy, Piru; steel 200 to 1,000 yards, the far plates up a
  slope set by one value, `farPlateRiseFt` = 200) with the Vepr and the
  UTG scope; the rifle line (modeled on Angeles Shooting Ranges, Sylmar;
  steel 100 to 600, level) with the AR-15 and iron sights. The other five
  rifles, the red dots, the magnifier and the drop reticle are in the data
  for later sessions.
- **The home page keeps the line "This is Range Day"**, because the kit's
  Deploy workflow greps the signed-in page for it.

## Decisions inherited from the kit (starting-kit-one, 2 Oct 2026)

- **What the kit is.** A floor, not a framework: the smallest folder that
  carries a sign-in page, a deploy, a status page, the notes files and the
  reports folder. Every new app of Dan's is copied from it.
- **Stack.** The one the three live apps share (`isleofdan/miwa-english`,
  `isleofdan/hebrew-reader`, `isleofdan/french-ear`): one plain Node 22
  server, plain HTML and CSS, no build step, no web framework, a
  `node:22-slim` Docker image, one Fly machine in Tokyo (`nrt`). The
  only runtime dependencies are the two Sentry packages (`@sentry/node`,
  `@sentry/browser`, crash reporting, kit-crash-one); Playwright only for
  screenshots.
- **The app's name** lives in `app.json` (`name`, `title`) and nowhere else.
  The Fly app is `<name>-dan`. The cookie's name comes from it too.
- **Gate.** One passphrase (`APP_PASSWORD`), a signed 30-day cookie
  (`COOKIE_SECRET`), spaces and line breaks at either end ignored, five
  wrong tries lock that address for 15 minutes. Fail closed when either is
  unset. Never HTTP basic auth.
- **Deploy.** By hand only (Actions tab, "Deploy"). Creates the app if
  missing; sets `APP_PASSWORD` from the repository secret every run; makes
  `COOKIE_SECRET` once and keeps it; one machine, `shared-cpu-1x`, 256 MB,
  always on. Then proves itself: `/alive` answers, and signing in through
  the form reaches the sample screen.
- **No database in the kit.** The kit stores nothing. An app that keeps
  records adds SQLite on a volume exactly as the three apps do
  (`docs/NEW-APP.md`, "When the app keeps records").
- **Pull-only.** Nothing pushes at Dan: no notifications, reminders,
  streaks, badges, daily goals.

## Close-out notes

(Each session appends its own, in order.)

### range-day-seven — 19 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** three stacked pull requests. Change A (#16, into `main`): the
  picture file `public/scene.min.js` is built from `src/scene/` wherever it
  is needed (`npm test`, `npm run screenshots`, `npm run check`, `npm run
  dev`, the Deploy workflow, the `Dockerfile`'s first stage, whose second
  stage copies it in and fails if it is missing), written whole and renamed
  into place; the check runs in pieces side by side, nothing dropped
  (`scripts/check.mjs`: six test groups, `test/scene.test.js` in three by
  test name, and four screenshot shards, `scripts/screenshots.mjs --shard`),
  each piece its own job on GitHub's runner, which keeps Playwright's
  browser between runs; the whole run took 6 min 50 s on the runner against
  31 to 60 minutes before, so the job limit is 14 minutes; the deploy proves
  `/scene.min.js` answers signed in with more than 300,000 bytes. Change B
  (#17, into A): the stored picture file leaves the repository and joins
  `.gitignore`. Change C (#18, into B): every board's two posts and every
  plate's post stand clear behind what they hold by a figure in
  `data/look.json` (`depth`: the camera's near and far, now read from the
  data; 24 bits; four depth steps at the farthest row, 6.5 cm, and the
  farthest plate, 40 cm), so the dark posts no longer show through the white
  boards in flickering dots (Dan's phone, 19 Nov 2026); proven by a
  geometry test that fails on `main`, a dark-column test through the scope
  over twelve frames on every board row (whole columns dark at 400 yards
  before, none after), and
  one new screenshot state (the boards at 7x). 101 tests, 52 screenshot
  states. Report: `docs/reports/range-day-seven-report.md`.
- **Decided:** the Checks workflow runs on pull requests and pushes to
  `main`, not on every branch push (the pull request's run checked the same
  commit a second time before); two screenshot states press their knobs
  from inside the page (a Playwright click waited for two steady frames,
  seconds each under the software-drawn picture: 41 presses took 10 minutes
  on the runner) and `line-shot-log` fires its own shot (it leaned on a miss
  an earlier state had left, which a shard running alone has not); the
  sideways-scroll test waits for the firing line's script before reading the
  width; `test/scene.test.js` is cut by test name, not into files; the
  camera's near and far planes live in `data/look.json` because the posts'
  stand-off is worked out from them; the stand-off is four depth steps (two
  so the surfaces never round together, two for a pixel's samples).
- **Next session needs:** the ground redone with photographed surfaces;
  the firing line's text and controls; the iron sights; each planned by a
  Personal Shipyard chat. The after-every-edit hook cannot run this app's
  tests in 30 s (`npm run test:fast`, a small build). The firing line's
  canvas is 400 px wide until its script fits it (a CSS cap would end the
  moment of sideways scroll on a slow phone). For the starting kit: the
  notes-only skip, the pieces-side-by-side check and the browser cache
  belong in its workflow too. The look at the deployed boards on Dan's phone.

### range-day-six — 19 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the canyon course's picture reads closer to a photograph of
  the place, pull request #12 (branch `range-day-six`): every pixel of
  a hillside is lit from the survey's own slopes (a normal map built from
  the 1 m heights, and from the 10 m heights beyond), so gullies, ribs and
  terraces show in the light and in shadow; the ground is sorted, pixel by
  pixel, into packed dirt, grass, scrub, bare rock and loose scree by the
  slope's steepness, the photograph's colour and the season; surface
  detail made in code (clumps, stones, rills, clods, grains, blades) is
  laid over the ground at three scales fixed to the ground, each scale
  fading out once a screen pixel covers many of its texels, so a stronger
  glass later still finds detail; the photograph is never magnified past
  its own pixels; where the sun's ray clears the ground is recorded in
  metres, so the edge of shade is clean; creases are darker; the air pales
  and blues things by their true distance and brightens toward the sun
  (in the last pass, from the depth); the brush is chaparral of three
  kinds, lit on one side and shaded on the other, each with its soft
  shadow, with grass tufts and stones on the floor inside 150 yards; the
  plates are worn steel on heaped mounds, the boards weathered on frames,
  the shelter has its corrugated roof and slab. The scene is drawn in
  linear light to a half-float texture with multisampled edges on Full,
  and the last pass applies the camera's exposure and ACES tone curve (the
  scene used to be drawn clipped into an 8-bit texture with no tone curve,
  which was most of the washed, flat look); through the scope the middle
  keeps its contrast and colour; the iron sights are out-of-focus dark
  steel with a sheen, the post's faces lit and shaded; the dot has its
  housing edge and tint. Every sight's angles are unchanged (verify 4
  measures them off the canvas). `scripts/picture-measure.mjs` reads the
  picture's sharpness, patch colours and frame time in a real browser;
  `docs/reports/picture-before.txt` and `picture-after.txt` are its
  readings. 99 tests, 51 screenshot states. The result check could not pass: the checker reads the pull request's diff cut at 400,000 bytes, and the committed 600 KB picture bundle fills it before the source files; stopping committing the bundle is a small build of its own. The Checks job's limit was raised to 60 minutes in pull request #13 on Dan's yes, after the runner cut #12's run at 25; the repeated run passed in 59 minutes, so the check must be made lighter before the next picture session.
- **Decided:** the sky's hue is pulled toward the season's measured sky
  colour (`skyTintShare` in `data/look.json`), because the physical sky
  model lit by a white sun draws a paler, greyer blue at 18 degrees up
  than the photographs show, and the Look check holds the sky to the
  measured colour; a face steeper than 45 degrees reads as rock or scree
  (38 made the grassy canyon walls rock); the photograph is sampled no
  finer than 3 of its pixels and the ground's sorting no finer than 6
  (its compression showed as blocks through 7x); a detail scale fades out
  past 12 texels a pixel; the ground mesh's rows always reach the far
  square's edge (on Light the old row count stopped the ground short of
  the 1,000-yard plate, which hung in the sky); no CC0 material scan was
  used: the detail is made in code, as the brief allows, because finding
  one needs a run of the Terrain workflow on GitHub's runner, which a
  session starts only on Dan's yes and the brief forbade routing to him;
  the Light picture keeps the same ground at half the relief's fineness,
  two detail scales, 1,200 bushes, no multisampling and no shadow map.
- **Next session needs:** the rifle line's own picture at the same
  quality (its berm, lane signs, pipe frames and beams, then
  `pictureReady`); the near targets with shootable paper together with the
  spotting scope; recording and playback; each planned by a Personal
  Shipyard chat. The look at the deployed picture on Dan's phone
  (production rendering is unverified from the cloud session). Report:
  `docs/reports/range-day-six-report.md`.

### range-day-five — 18 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the canyon course's firing line is a 3D picture of the real
  place, pull request #10 (branch `ccr-f981108b-yg0v0x`): the ground
  from the USGS 1 m lidar survey (the 2024 "CA_LosAngeles_B23" dataset)
  and the hills beyond at 10 m, coloured from the USGS aerial photograph
  of 4 May 2022 re-tinted to the season's measured palette, fetched by the
  new Terrain workflow on GitHub's runner (`scripts/terrain/`, recorded
  file by file in `data/terrain.json`, 17.1 MB in `public/terrain/`, each
  name carrying its content hash, served with a one-year cache header);
  the sun from NOAA's formula for the day's month and time, the ground's
  own shadows from the heights, a shadow map for the boards, plates and
  roof; a physical sky hazier on a humid day; the red plates at their
  surveyed places on dirt mounds, chipped where hit; the numbered boards
  in their rows; the shelter's roof; brush where the photograph is dark
  with scrub, swaying with the wind; heat shimmer and the scope's glass.
  Three pictures, one setting (`picture`, on the device): Full, Light,
  Plain; the first visit counts frames for two seconds; a browser without
  3D shows Plain and says so. The one change to what a shot does: each
  course's `altitudeFt` and every plate's `riseFt` and `lateralYd` are
  surveyed now (canyon firing position 1,040 ft, was 850; the 1,000-yard
  plate 591 ft above the eye, was 200; rifle line 1,680 ft, was 1,500),
  from a firing position and bearing of fire read off the photograph.
  The rifle line keeps the Plain picture (`pictureReady` false: its own
  things are not drawn yet). 97 tests, 46 screenshot states. Merged as `b62d299` on Dan's typed line after three result checks (two rounds of findings, each fixed; the third PASS, job 20261118-200109-4d71ee) and deployed by Deploy run 44414949499 (green, 86 s). Production rendering is unverified from the session (its proxy refuses the address); the Deploy run's alive check and sign-in passed.
- **Decided:** the heights are fetched in 500-pixel tiles (one request
  for the whole square answered 502 and then an empty image); the plates
  at 500, 700 and 800 yards on the canyon course and 300, 500 and 600 on
  the rifle line stand sideways of the line of fire, on the nearest ground
  the firing position can see at their true distance, because the
  surveyed ground hides the line to them; the 10 km far square of heights
  was added beyond the brief's 2.5 km so the ridges behind the far plates
  are drawn; close-up detail is made in code (no CC0 scan source was
  reached through npm or the runner); the camera looks along (tan right,
  tan up, −1) so a plate sits where the plain drawing puts it to within
  0.07 px; the palette colours are albedo and the light's strength is a
  figure of the data, measured against the photographs' colours;
  `CLAUDE.md`'s drawings rule is amended as the brief ordered, with the
  quoted instruction's attribution kept as the brief's exact text (the
  brief check's third finding; `CLAUDE.md` already names the same person in
  its other rules, and the ownership rule is untouched); the knobs are
  untouched (the two older browser test files open the plain picture, since
  the test browser's software 3D starved a held knob's clock); the session
  went on after one auto-mode refusal of a compound command by doing its
  allowed parts one at a time, and says so in the report. Dan, after the
  report: the rifle line's picture is its own build; the colours stay as
  they are; the drawings rule keeps the brief's exact wording.
- **Next session needs:** the rifle line's own things (the long sand
  berm, the lane signs, the pipe target frames) before its `pictureReady`
  turns on; the gun-record build, planned by a Personal Shipyard chat; the look at the deployed picture on
  Dan's phone (production rendering is unverified from the cloud session);
  the Sentry DSN from the Linux machine (unchanged). Report:
  `docs/reports/range-day-five-report.md`.

### range-day-four — 17 Nov 2026 (the same cloud session, on Dan's words in it)

- **Stands:** the box no longer ends the day, pull request #8 (branch
  `claude/range-day-card-brief-g7vyih`, restarted from `main`): when the
  box at the steel empties the firing line stays and offers "Open another
  box", which adds a box to the same day (`box.opened` counts them; the
  day's page says "2 boxes of 20 for the steel"); the zero bench fires
  from its own zeroing supply per rifle and load
  (`supply:<rifle>:<load>`), kept from one day to the next, with its own
  "Open another box"; a day ends by Pack up, or by itself when the app is
  next opened on a later date (`endedBy: "left"`). Nothing moves the
  player off a screen on a timer. 85 tests, 37 screenshot states, Checks
  green. Merged as `44945f8` on Dan's typed line after one result check
  (PASS, job 20261117-145803-5234aa) and deployed by Deploy run
  44112027183 (green, 59 s). Production rendering is unverified from the
  session (its proxy refuses the address, "CONNECT tunnel failed,
  response 403"); the Deploy run's alive check passed. Report:
  `docs/reports/range-day-four-report.md`.
- **Decided:** Dan's rule replaces range-day-three's "when the last round
  is fired the day is over" ("I seem to keep getting thrown out of zero
  bench in the middle of working there"; "give me a separate supply for
  zeroing, since one doesn't typically need to do an entirely new zeroing
  each visit to the range"); the supply starts as one box of the load and
  is not in the copy file; "Open another box" sits under the message that
  the box is empty, on both screens.
- **Next session needs:** unchanged from range-day-three; the supply is
  one more record for the gun-record build.

### range-day-three — 17 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the day and the book, pull request #6 (branch
  `claude/range-day-card-brief-g7vyih`): a day at the range is one course,
  one rifle, one load and one box (each load's `boxCount`, sourced), on a
  day drawn by month and time of day from `data/weather.json` (twelve
  months per course from Santa Clarita's and Fillmore's published
  figures; morning, midday, afternoon; a Santa Ana day with its monthly
  chance), kept on the device and resumed, ended when the box empties or
  by "Pack up" (reversed by "Back to the range"), kept with every shot
  and shown on `/day`; the data book (`/book`): one line per hit on
  steel, by itself, grouped by distance with the come-up from the saved
  zero, strike-out, notes, the span line, the book line under the sight
  setting on the firing line, "Save a copy" and "Load a copy"; the wind
  call, written into each shot's row; the cold-bore record; muzzle speed
  following the day's temperature (one figure in `data/physics.json`,
  applied in one place in the engine); the gun-record seam (`lib/guns.js`:
  `fromRecords`, `fromFiles`, `load`, `GUN_RECORDS_FILE`); no screen names
  a rifle by its id. 85 tests, 36 screenshot states at both sizes, Checks
  green. `docs/RECORDS.md` lists every record the app keeps. Merged as
  `e0848d7` on Dan's typed line after nine result checks (eight rounds of
  findings, each fixed; the ninth PASS, job 20261117-141137-618b20) and
  deployed by Deploy run 44102133656 (green, 102 s). Production rendering
  is unverified from the session (its proxy refuses the address with
  "CONNECT tunnel failed, response 403"); the Deploy run's alive check and
  the Checks run are the proof until Dan's phone is.
- **Decided:** one load per day, so the bench and the line have no load
  select (the load is named in the day block); a finished day is
  finished: the line opened again starts a new day with the same picks;
  a day with no shot leaves no record and is replaced by another choice;
  an open day with shots wins over an address and says so; a new device
  opens the first playable rifle in the set (the AR-15; the brief's rule);
  the muzzle-speed figure is 1 fps per degree F from 70 F for every load,
  an estimate until a maker publishes one; the Santa Ana day's chance,
  wind, humidity and warmth are from published counts and the National
  Weather Service's scale; the time-of-day wind shares are estimates
  (neither site publishes an hourly climatology); home's doors carry the
  month and time of day; the copy file's lines carry their rifle, sight
  and load beside the `measured` names; sight ids left the screens too
  (`aimWanderFactor`, `frontBead` in the data).
- **Next session needs:** the gun-record build (the names in the report's
  "For the gun-record build"); the look at the deployed app from a session
  that can open range-day-dan.fly.dev; photographs of the ranges; the
  re-read of the maker pages; crash reporting from the Linux machine
  (unchanged). Report: `docs/reports/range-day-three-report.md`.

### range-day-two — 17 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** all seven rifles playable and every sight drawn, merged into
  `main` by pull request #3 on Dan's typed line (squash commit 880454e)
  and deployed by Deploy run 44047985012 (green, 66 s): a zero and a shot
  log per rifle, sight and load, with records in the old per-rifle form
  read forward and left in place; home picking rifle, sight, load and
  course on their own, remembering the last choice per rifle; the red
  dot, the magnifier that flips in behind it, the 3x drop reticle, the
  notch sights with their sliding leaf, the .22's open sights and the
  Tavor's folding sights, each drawn from the data's angles; knobs that
  repeat when held, with a coarse whole-minute pair and the setting
  always under the view; the dust at its real size; each plate on its own
  berm at its own height, placed by angle, with a yardage board, hazier
  with distance. 63 tests, 23 screenshot states at both sizes, five
  makers' tables matched. Production rendering is unverified from the
  session (its proxy refuses the address); the Deploy run and the Checks
  run on GitHub are the evidence.
- **Decided:** the Tavor dot sits 3.89 in over the bore (the top of the
  sources' band, the height that puts the 50-yard zero's second crossing
  with M193 at 299 yd, nearest Dan's remembered zero); each rear leaf's
  angles are derived by the engine from the military ball load its scale
  was cut for (M43, 7N6, LPS) and marked derived; the transonic and
  subsonic spread factors apply only to a bullet that left the barrel
  above Mach 1.2; every size a drawing needs (the dust, the berms, the
  yardage boards, the brush, the notch and reticle widths) lives in the
  data as an estimate with its basis, because the result checks held the
  brief's rule to the drawing too; each rifle has a `defaultSight` (the
  Vepr's scope, the others' irons) that an address without a sight still
  opens; one value for the whole slope (`farPlateRiseFt`) is replaced by a
  height per plate, the 1,000-yard plate staying 200 ft up; on a screen
  1,100 px or wider the Steady/Fire bar stands beside the view.
- **Next session needs:** the look at the deployed app from a session
  that can open range-day-dan.fly.dev; the re-read of every maker page
  from a session that can fetch pages; photographs of the two ranges to
  set each plate's height and place; crash reporting from the Linux
  machine (unchanged). Report:
  `docs/reports/range-day-two-report.md`.

### range-day-one — 17 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the app made from the kit, merged into `main` by pull
  request #1 on Dan's typed line: the sourced data file (7 rifles, 16
  loads, 10 sights, two courses, weather, the G1 and G7 tables), one
  physics engine checked against Sellier & Bellot's and Federal's
  published tables, the home, zero bench and firing line screens, 45
  tests and the screenshot run at both sizes. The Deploy workflow was
  run once and stopped at "Create the app if it does not exist": Fly
  answered 401 Unauthorized to the stored `FLY_API_TOKEN`. Nothing is
  deployed; production rendering is unverified.
- **Decided:** see "Decisions (range-day-one)" above: one engine, every
  figure sourced or an estimate, G7 for the S&B match load, the Vepr at
  20.5 in, a fixed offset per rifle, two courses and two pairings, the
  home page keeps "This is Range Day". From the result checks: a load
  change never moves the sight (a button restores a saved zero); a
  refused storage read or write says "not saved on this device"; one aim
  state is drawn and fired.
- **Next session needs:** a valid `FLY_API_TOKEN` (an org token for the
  personal org) in the repository's secrets, then one Deploy run on
  `main` and the look at the deployed app; the rest is in
  `docs/reports/range-day-one-report.md`, "What the next session needs".

### starting-kit-one — 2 Oct 2026

- **Stands:** the kit, built and proven on a computer in a cloud session:
  sign-in page (30-day cookie, spaces ignored, rate limited), sample screen,
  status page with the alive line and the last outside error, 8 checks
  passing, screenshots at 412×915 and 1280×800 signing in through the form,
  the deploy and remove workflows (their proof steps run against a local
  copy), and `docs/NEW-APP.md`, followed literally to make a working
  `proof-app`. Not yet proven: the deploy on Fly (the first run after the
  merge; the Docker image is first built there, as this sandbox has no
  Docker daemon).
- **Decided:** the shared stack of the three apps with no database and no
  runtime dependencies; the app's name only in `app.json`; deploy by hand
  only; one `shared-cpu-1x` 256 MB machine; `main` created on GitHub from a
  one-file base commit, because the repository was empty and the work
  branch could not be merged into a branch that did not exist.
- **Next session needs:** the repository's default branch set to `main` and
  the repository marked as a template (both are settings this cloud
  session's proxy refuses: https://github.com/isleofdan/starting-kit/settings).
  Until the default is `main`, `docs/NEW-APP.md` clones `--branch main`
  explicitly.

### kit-checks-one — 2 Oct 2026

- **Stands:** checks and permission rules in the kit, so every app copied
  from it gets both. `npm run check` runs syntax (`node --check`), tests
  and screenshots in order and ends with a one-line verdict naming what
  failed. Syntax and tests (about 1.2 s on the rented Linux machine) run by
  themselves after every edit an agent makes (a Claude Code hook in
  `.claude/settings.json`); everything runs on every push and pull request
  (the "Checks" workflow). `.claude/settings.json` also holds the rules for
  what an agent may and may not touch, and `CLAUDE.md` says the same in
  words. `docs/CHECKS.md` says what runs when, with measured times.
  `docs/NEW-APP.md` says a new app inherits both, which lines narrow for a
  real audience, and how an older app adopts them. Proven on a scratch
  `proof-app`: a broken test fails the check by name; the hook fired by
  itself after an edit and showed the failure to the session; `flyctl
  deploy` and `git push origin main` were refused.
- **Decided:** the default rules: an agent may edit, run checks, commit,
  push its own branch and open a pull request; it asks before merging,
  starting a workflow, or a direct GitHub request; it never runs `fly`,
  publishes to npm, pushes to `main`, deletes branches, or changes
  repository secrets or settings. Screenshots are skipped, and said so,
  where a machine has no browser; in GitHub Actions that is a failure.
- **Next session needs:** see `docs/reports/kit-checks-one-report.md`,
  "What the next session needs".

### the-sign-one — 1 Oct 2026

- **Stands:** `SIGN.md` at the kit's root: Dan's one-page statement of
  what his software shop is for, copied byte for byte from the brief on
  the wall card `the-sign`. `README.md` and `CLAUDE.md` each gained one
  line pointing to it. Because the copy step in `docs/NEW-APP.md` copies
  the whole kit, every new app carries `SIGN.md` without further steps.
- **Decided:** the sign is Dan's text and is never edited by a session;
  apps that already exist pick it up only when Dan wants it there.
- **Next session needs:** nothing from this one. See
  `docs/reports/the-sign-one-report.md`.

### checks-stall-one — 2 Oct 2026

- **Stands:** the "Checks" workflow installs Chromium without
  `--with-deps`; the first run on the branch was green in 21 s with all
  three checks.
- **Decided:** the stall was never about `main`: `--with-deps` downloaded
  ~32 MB of fonts from Ubuntu's mirror, which crawled on some runners,
  pull-request runs included. Dropped rather than cached.
- **Next session needs:** see `docs/reports/checks-stall-one-report.md`
  (the runner image moves to Ubuntu 26 from 19 Oct 2026).

### audit-kit-fixes — 7 Oct 2026

- **Stands:** fixes 3, 14 and 15 of the production-system audit are in the
  kit's rules and checks text: fix 3 in `CLAUDE.md` ("Field reports"),
  fixes 14 and 15 in `docs/CHECKS.md` ("What runs when", "The checks"),
  each copied word for word from the audit. They wait for the last-merge
  session to merge the pull request.
- **Decided:** one commit per fix; nothing else in the kit changed.
- **Next session needs:** the pull request, which the supervising session
  opens.

## Close-out: installable-by-default — 2026-10-23 (cloud, from the Personal Shipyard thread "Phone install for Spine and all web apps")

Dan, 23 Oct 2026: "I want all web apps we create in all Claude projects to be installable as Chrome phone apps by default, except when there's a reason they shouldn't be made as such." The kit now carries it, so every app copied from it starts installable: `/manifest.webmanifest` (from `app.json`'s title, `id` and `start_url` `/`, standalone), `public/sw.js` (keeps nothing; the app is the live site), `public/install.js`, two placeholder icons; all five open without the cookie, as Chrome fetches them without it. Every screen carries the four head lines. Rule in `CLAUDE.md` (Building) and `docs/NEW-APP.md` step 3 (replace the icons). Pattern from isleofdan/kanji-study kanji-three. Proof: `npm test` 10 pass (two new); Chrome's `Page.getInstallabilityErrors` empty on `/` after signing in through the form, in a non-incognito profile. Report: `docs/reports/installable-by-default-report.md`.

**Lesson added, same day (install scopes).** `CLAUDE.md` now says one installed app per scope: Chrome on Android treats a page inside an installed app's scope as already installed, so several apps from one site each get their own page as `scope`, only the page at `/` keeps `/`, and it is installed last. Origin: Spine pull requests #28 and #29. Dan: "Capture as a generic lesson to apply across all projects when making Chrome apps to install to prevent this problem."

**Lesson corrected, same day.** The "one installed app per scope" rule above was wrong: separate scopes did not let a second page of Spine install on Dan's phone. `CLAUDE.md` now says one site is one installed app, extra icons are manifest `shortcuts`, a truly separate app needs its own origin, and browser-install claims come from a cited doc or a phone test, never memory.


## Close-out: kit-crash-one — 2026-10-26 (agent-machine-dan, OpenRig team, from the Personal Shipyard toolkit thread)

Every app made from the kit now reports its own crashes to Sentry, switched on only by a `SENTRY_DSN` in `fly.toml` (empty in the kit, so the kit and `npm test` send nothing); Sentry calls the Spine, which files one Wall card per issue. Server: `lib/crash.js`; browser: committed `public/sentry.min.js` plus `public/crash.js`; test route `POST /crash-test`; deploy step "Check a crash reaches Sentry". **Decided:** the scrub is a keep-list (only the error, how it was caught and its code location leave the app), with Sentry 11's `dataCollection` off and six gathering integrations skipped, because the checker found the reader's recipe sending five source lines per frame and machine data. The two Sentry packages are the kit's only runtime dependencies. Tests 10 → 21. **Next session needs:** this pull request merged; the first app made from the kit follows `docs/NEW-APP.md` step 4 for its DSN. Report: `docs/reports/kit-crash-one-report.md`.

## Local draft: model-neutral-policy - 2026-10-30
Verified native ChatGPT/Codex cloud is the proposed default for new suitable coding work, with specific exceptions, independent review and safe handoff. Claude/OpenRig remains available; authorization and privacy rules stay binding. Local-only draft; semantic reviewer replay and independent review pending. See docs/reports/model-neutral-policy-report.md. Nothing merged, installed or deployed.

Local independent-review correction: output-schema/PR-head evidence and secure
secret handoff tightened; 128 offline checks pass, 17 semantic cases prepared.
Rollout remains blocked on companion Spine compatibility and native instruction
loading/enforcement validation. No publication or live changes.

## Local companion preparation - 2026-10-30
Native-mode Spine compatibility and explicit root AGENTS.md entries are prepared
locally. Real-code loopback contract tests pass; native runtime enforcement and
semantic reviewer tests remain separate validation steps. No live changes.

## Local preparation: Checks runner compatibility - 2026-10-30
Pin Checks to ubuntu-24.04 after verifying the latest successful run used 24.04 and the unchanged Playwright 1.56.1 rejects the new 26.04 runner. Tests, dependencies and triggers remain unchanged. Local assertions pass; new hosted validation and publication remain pending independent review and confirmed scope. See docs/reports/checks-runner-compatibility-report.md. No merge, deployment or restart.

### range-day-eight — 20 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #20: the canyon course's ground takes its
  close-up surface from six CC0 material scans (Poly Haven
  dry_ground_rocks, withered_grass, rock_face_03, gravel_ground_01;
  ambientCG Grass001, Ground106), fetched by the one download run Dan
  allowed (Ground workflow run 44711714459; every candidate kept on the
  scratch branch `range-day-eight-fetch`), recorded in
  `data/terrain.json` (`surfaces`), laid by hex tiling at their own size
  and five times it, lit by the sun; `detailTextures` retired. The ground
  is placed from the firing position: its full map northing in a 32-bit
  float stepped every 0.25 m and smeared all fine pattern into the
  streaks Dan saw. Full is within the frame-time limit at 412 pixels;
  Light is over it through the irons (+42 to +45 percent); the bushes'
  colour patch and two February Light patches measure farther than
  before (report, verify 4).
- **Decided:** trilinear filtering only (anisotropic doubled the cost in
  the test browser); rough ground's own shade as a figure per kind of
  ground (`ground.sunCut`); Light reads colour only; the Checks jobs'
  limit is 28 minutes; the Ground workflow runs only on `…-fetch`
  branches, and any further download needs Dan's yes.
- **Next session needs:** Dan's look on his phone (the floor through the
  irons, a far hillside at 7x). Then, each planned by a Personal Shipyard
  chat: anisotropic filtering if the phone draws Full smoothly; a simpler
  Light path for its frame time; the firing line's text and controls; the
  iron sights; the rifle line's picture. Report:
  `docs/reports/range-day-eight-report.md`.

### range-day-nine — 20 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #22: the firing line arranged for shooting.
  On a phone, within reach without scrolling: a one-line summary (a tap
  opens the full description over the page), the plate with the sight's
  glass beside it, the view at its old size, where the last shot went in
  two lines (opens on a tap; "Open another box" beside it), the sight
  strip with every button 44 px or more and the rounds left, the book's
  newest line, then Steady and Fire. The wind call, notes, the day's links,
  the log and the settings are a scroll below. On a computer, a column
  beside the view. Nothing that opens or changes moves the view, the
  strip or the bar (measured 0 px). The picture and the shots are
  unchanged.
- **Decided:** the measure lives in `test/line-reach.js` and
  `scripts/line-layout.mjs`; `#setting-line` stays in the page, hidden on
  screen, for screen readers and the tests; the book's line shows the
  newest line only; the column beside the view starts at 1,100 px.
- **Next session needs:** Dan's look on his phone (is the book line above
  the bar on his screen?); "level, centered of center" in the result's
  words; then, each planned by a Personal Shipyard chat: the near targets
  with paper and the spotting scope; the sights Dan fitted; recording.
  The picture work stays paused on Dan's word. Report:
  `docs/reports/range-day-nine-report.md`.

### range-day-nine-b — 21 Nov 2026 (same session, from Dan's phone)

- **Stands:** pull request #24: the firing line fits a phone 830 pixels
  tall (Dan's own, from his screenshots). The rounds left are under the
  word Fire, each setting takes one line, the book line holds one line,
  and no third line peeks under it.
- **Decided:** the within-reach test holds 412×830 as well as 412×915;
  the text slots carry no vertical padding (tested).
- **Next session needs:** Dan's look again. At 412×760 the book line
  still falls under the bar; the next lever is the view's size on short
  screens, which only Dan can open (the picture work is paused).

### range-day-ten — 21 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #27: paper at 50 and 100 yards on both
  courses and a 12 × 18 in steel plate at 100 yards on the canyon
  (`data/courses.json`, `near`, placed on the survey by
  `scripts/place-near.mjs`); the paper is one drawing for every picture
  (`RD.drawPaper`: dark sheet, 1-inch grid, five aiming marks, a bright
  burst around each hole); a shot at paper answers from the nearest
  aiming mark, writes no book line, and the day's first one goes in the
  cold-bore record; every shot row says `target`; holes and steel marks
  are rebuilt from the open day; "Hang a fresh paper" and "Put the old
  paper back". The tripod spotting scope (`data/spotting.json`, 20–60x,
  the maker's field of view at both ends): beside the glass control, no
  reticle, a still view, a drag moves it; "Back to the rifle" replaces
  Steady and Fire in the bar. 118 tests, 81 screenshot states (111 and 73
  before). Merged as `dddb27c` on Dan's typed line after four result checks (seven findings fixed; one point, raised twice, conflicts with this file's notes order and was put to Dan as Ask 1, who kept the order) and deployed by Deploy run 44877510234 (green, 79 s; the picture file answered 200 with 617,204 bytes, sign-in 303, crash test 500).
- **Decided:** the near targets are their own list so the plates keep
  their indices; the scope's width between its ends follows a power of
  the magnification through both published figures; the picker's label
  is "Target"; the new browser tests run as their own check group
  (`near`); nothing goes in `scripts/terrain/` (a push touching it starts
  the Terrain workflow, which on this branch committed a
  `data/terrain.json` without the ground surfaces and deleted their 24
  photographs; reverted, Ask 2 of the report).
- **Next session needs:** Dan's look on his phone (the 50-yard paper, the
  scope at 20x and 60x, a far plate); the Terrain workflow made safe
  before anything touches `scripts/terrain/`; then, each planned by a
  Personal Shipyard chat: the sights Dan fitted and the Vepr's 3-9x
  scope; recording and playback. The picture work stays paused on Dan's
  word. Report: `docs/reports/range-day-ten-report.md`.

### range-day-ten-b — 21 Nov 2026 (same session, from Dan's phone)

- **Stands:** pull request #29, merged as `33ee1a6`, deployed by Deploy
  run 44885172332: the spotting scope's button stands at the right end of
  the short line's row, so the zoom sliders are not cramped (on a 412-px
  phone 120 and 107 px, were 70 and 57).
- **Decided:** the sliders' widths are held by `test/near.test.js`.
- **Next session needs:** Dan's three items, on the card: Ask 2 (the
  Terrain workflow keeps what it did not fetch), a more powerful spotting
  scope, the UTG scope's strength; each planned by a Personal Shipyard chat.

### range-day-ten-c — 21 Nov 2026 (same session, from Dan's phone)

- **Stands:** pull request #31, merged as `ed25048`, deployed by Deploy
  run 44887696828: on a phone both zoom sliders end at least 40 px from
  the screen's right edge, clear of Android's edge-swipe back gesture, and
  are longer (130 and 117 px, were 120 and 107).
- **Decided:** the gap and the lengths are held by `test/near.test.js`.
  The work is split between Claude (the real rifles' figures) and Codex
  (the picture): pull request #32, `CLAUDE.md` "Who works on what".
- **Next session needs:** the plate-flicker bug (on the card; Codex's
  side), with Dan's screen recording if he has sent one; Dan's items
  already on the card.

### range-day-eleven — 21 Nov 2026

- **Stands:** pull request #34, merged as `0793892` on Dan's typed line and deployed by Deploy run 44902508221 (green, 72 s; the alive line, sign-in through the form, the picture file and crash reporting all checked by the run): the ground-fetching
  workflows cannot delete what they did not fetch (Terrain starts only by
  hand, never on `main`; the fetch keeps every part and file it did not
  fetch, `scripts/terrain/keep.mjs`; both workflows stage by name without
  removals, and a guard refuses any staged deletion, naming it;
  `test/terrain-keep.test.js`). The Vepr carries its real scope, the UTG
  BugBuster 3-9x32 (SCP-M392AOLWQ: 1/4 MOA clicks, 120 each way, 37.7 to
  14 ft at 100 yards, the maker's figures); the 2-7x44 stays in the data,
  offered by no rifle. The spotting scope is 25-125x, modeled on the
  Barska Benchmark 25-125x88 (54 to 24 ft at 1,000 yards). 130 tests, 82
  screenshot states (121 and 81 before).
- **Decided:** the BugBuster carries the 2-7x44's zeros, settings, logs
  and book lines (same click, same height over the bore), so the Vepr
  needs no new zero; old records stay stored. A scope's view follows a
  power fitted through both published widths (the old proportional rule
  missed the 9x figure). The picture measures compared with a stored
  before-file keep their old view as a test view. The spotting scope's
  power stands under its word, keeping its slider 148 px on a phone.
- **Next session needs:** Dan's look on his phone (the BugBuster at 3x
  and 9x: a far plate is small at 9x, the maker's field of view; the
  spotting scope at 125x); then, each planned by a Personal Shipyard
  chat: the sights Dan fitted, with the reticle question (Ask 2);
  recording and playback. Codex's side: the plate flicker;
  `scripts/picture-measure.mjs` still names the 2-7x44. The picture work
  stays paused on Dan's word. Report:
  `docs/reports/range-day-eleven-report.md`.

### range-day-twelve — 21 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #36, merged as `a7e1abc` on Dan's typed line and deployed by Deploy run 44919146708 (green, 62 s; the alive line, sign-in through the form and the picture file checked by the run): the sights fitted
  to the rifles, each figure in `data/sights.json` with its page or an
  estimate with its basis: the Troy folding BattleSights on the AR-15; the
  FAB Defense flip-ups and the SeeAll Open Sight (first generation,
  triangle, a new kind of sight) on both Tavors; the KNS 0.034 in ball post
  and KNS rear peep (no sliding leaf) on the 7.62x39 rifle; the ball post
  or the XS stripe post on the 5.45 rifle; the ball post on the Vepr's
  irons (same id). The BugBuster's dots stand at their true angle: the
  maker says second focal plane, true at 10x. `lib/data.js` checks each
  sight's kind. 137 tests, 93 screenshot states (130 and 82 before).
- **Decided:** records carry only where the new sight clicks alike and sits
  at the same height (the 5.45's ball post); the AR-15, both Tavors and the
  7.62x39 rifle start unzeroed, their old records kept and readable on the
  book page under the old name; a record from before any sight could be
  chosen follows the sight it was made with (`tookThePlaceOf`). One rear
  ring per sight (the large peep). `test/scene.test.js` changed in three
  places to read the new sights from the data.
- **Next session needs:** Dan's look on his phone, sight by sight; the
  AR-15's Troy front (two guards or a round hood: Ask 2); then, each
  planned by a Personal Shipyard chat: recording and playback, the BCM's
  magnified scope once Dan names it, the .22's Primary Arms CLx 1-6x24.
  Codex's side: the plate flicker; `scripts/picture-measure.mjs` still
  names the old scope. The picture work, the drawn sights' look included,
  stays paused on Dan's word. A cloud session must link Chromium for
  Playwright before a browser test's "passed" means anything. Report:
  `docs/reports/range-day-twelve-report.md`.

### range-day-twelve-b — 21 Nov 2026 (same session, on Dan's word)

- **Stands:** pull request #39 merged as `9241fe2`, deployed by Deploy run 44922340703 (green, 87 s): the Troy and FAB rear sights flip between their large and small peeps on the firing line, kept on the device, no shot moved. Pull request #38 (`cf8d38a`): a report's line for Dan to type must be a fenced block, checked by `test/report-shape.test.js`. 140 tests, 94 screenshot states.
- **Next session needs:** as range-day-twelve; Dan's look at the flip on his phone. Report addendum in `docs/reports/range-day-twelve-report.md`.

### range-day-twelve-c — 21 Nov 2026 (same session, on Dan's word)

- **Stands:** pull request #41 merged as `66b6bbf`, deployed by Deploy run 44933020940 (green, 82 s): the Troy front sight is the HK-style round hood around the A2 post (Dan: "I think it was round"); no record changes.
- **Next session needs:** as range-day-twelve. Report addendum in `docs/reports/range-day-twelve-report.md`.


### range-day-thirteen — 21 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #43: the zero bench on one screen (the paper,
  where the group landed, both adjustment rows, Fresh paper and Save, Fire
  one and Fire five within reach at 412×830 and up, nothing scrolled; the
  paper on the left on a computer; every line of words at a fixed height;
  Fresh paper turns into Put the old paper back until the next shot; the
  holes read from the day, so a reload shows them); the scope collection
  (Trijicon ACOG 4x32 TA31F on its TA51, Vortex Razor HD Gen III 1-10x24 on
  the CM-534, Leupold Mark 5HD 5-25x56 M1C3 on the Mark IMS), offered on the
  AR-15, both Tavors, both AK rifles and the Vepr after their own sights,
  each at its rifle's rail height plus its mount's (`lib/guns.js`); each
  firing-line shot carries `flightS` (the engine's time of flight, exact) and `targetKey` for playback. 151 tests,
  105 screenshot states (140 and 94 before). Merged as `5a2547d` on Dan's typed line and deployed by Deploy run 44970621113 (green, 78 s).
- **Decided:** a scope moved to another rifle starts unzeroed there (its
  records are kept under the rifle); the .22 offers none (a grooved rimfire
  receiver); the Vortex's and the Leupold's reticles are a fine crosshair
  until their makers' drawings are read, the ACOG's drop lines likewise;
  the chevron's height is an estimate; the Leupold's elevation is held to
  its whole 120 MOA, its windage to its own 60; the zoom's power stands
  under the word "Zoom" so the slider keeps one length.
- **Next session needs:** Dan's look on his phone (the bench; each scope on
  the BCM); the three reticles' marks from the makers' documents (this
  cloud environment now reaches the makers' sites; Ask 3);
  then, each planned by a Personal Shipyard chat: pistols and their targets;
  the .22's own scope. The playback screen can read `flightS` and
  `targetKey`. The picture work stays paused on Dan's word. Report:
  `docs/reports/range-day-thirteen-report.md`.

### range-day-thirteen-b — 22 Nov 2026 (cloud session, same session as range-day-thirteen)

- **Stands:** pull request #45, merged as `fa6274a` and deployed (Deploy
  run 44986095614): the zero bench fitted to Dan's phone as measured from
  his screenshot, 378×762. Paper 304 px there (262 before); each row's name
  above its four buttons, 83 px each; the knobs' note, the save's note and
  the zeroing supply share one strip; readable inch numbers. The bench's
  reach test now holds 378×762 too.
- **Decided:** Dan's phone is 378×762, not 412×830; the supply is hidden
  while a note shows, back on the next shot.
- **Next session needs:** measure the firing line at 378×762 and add it to
  `test/line-reach.js`; Dan's look at the bench and each scope on the BCM
  on his phone. Report: the addendum in
  `docs/reports/range-day-thirteen-report.md`.


### range-day-fourteen — 22 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #47, merged as `288a0a6` and deployed (Deploy
  run 44994870417, success, 82 s). The Claude and Codex work split retired
  (its script, its three tests and its Checks job removed; `CLAUDE.md` and
  `AGENTS.md` say every file is open). The ACOG's chevron, post and 400 to
  800 m drop lines and the Leupold's whole PR2-MOA tree in
  `data/sights.json` from the makers' own reticle sheets, read as
  pictures, drawn by one marks drawing at the view's scale (the PR2-MOA
  first focal plane). **Play this day back** on a day's page: the day's
  firing-line shots replayed through the spotting scope on the firing
  line's own page and drawing, read-only (`/playback`), with the recorded
  flight, the trace, and the strike from the record. The firing line fits
  Dan's phone (378×762): the view gives up the 29 px the list needed.
  153 tests, 113 screenshot states (151 and 105 before).
- **Decided:** playback is a mode of the firing line's page, not a second
  drawing; it writes nothing and keeps no setting; a phone screen too
  short for the firing line's list gets a smaller view, never a control
  pushed under the bar; the PR2-MOA's outer posts and the sheets' number
  sizes have no figure (posts left out, number sizes estimated).
- **Next session needs:** Dan's look on his phone (the ACOG and the Leupold
  on the BCM; a day played back; the firing line at his size); the Vortex's
  marks from its maker's drawing, whose download the safety check refused
  (the environment now reaches its host). Then, each planned by a Personal
  Shipyard chat: pistols and their targets; the .22's own scope. The
  picture work stays paused and the plate flicker set aside, on Dan's
  word. Report: `docs/reports/range-day-fourteen-report.md`.

### range-day-fourteen-b and -c — 22 to 24 Nov 2026 (same session, on Dan's word)

- **Stands:** the green ACOG (TA31F-G) in the scope collection, #49 merged
  as `5b497bc` and deployed (Deploy run 44999222866); the Vortex's EBR-9 BDC
  MOA marks from Vortex's sheet (sent by Dan as a picture), #50 merged as
  `f245d82` and deployed (Deploy run 45350683176). Each reticle's lit colour
  is in the data (`litColor`).
- **Decided:** a colour variant of a scope is its own collection scope (its
  own zero); a reticle mark with no figure on the maker's sheet is not drawn
  (the Vortex's wind dots and ranging marks).
- **Next session needs:** Dan's look at both on his phone. Report: the
  addendum in `docs/reports/range-day-fourteen-report.md`.

### range-day-fifteen — 25 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** Dan's twelve guns are records in the Spine (type `gun`): the
  seven rifles, each with `gameId` and the game's figures in `game`, and
  five pistols with no `game` section. Pull request #52, merged as
  `a132f32` and deployed (Deploy run 25, 45722913828, success, 85 s; its line: "guns from the Spine: 12 records, 7 in the game, 5 not modeled · read in 2581 ms (limit 5000 ms) · differs from data/rifles.json: none"): the server reads its rifles from
  the Spine's private read-only route (`SPINE_GUNS_URL` in `fly.toml`)
  before listening and every 10 minutes, limit 5 seconds, through the one
  check in `lib/guns.js`; on a failure it keeps the last set it accepted, or
  takes `data/rifles.json`; the open route `/alive/guns` says which. The
  deploy prints that line and only warns when it is not the Spine.
  `npm run gun-records` prints the rifles' records as the file makes them.
  164 tests (153 before); screenshot states unchanged.
- **Decided:** the game keys a rifle by `fields.gameId`, never by the
  Spine's own id (a hash of type and name); a record without `game` is
  skipped and counted, never refused; a rifle's figures change in
  `data/rifles.json` and its Spine record in the same session (`CLAUDE.md`).
- **Next session needs:** nothing waiting. The result check could not pass
  before the deploy (its one standing item was the deploy's own line); Dan
  said yes to merge and deploy without it, and the line then came back
  clean. Next work, each
  planned by a Personal Shipyard chat: the workbench; pistols in the game
  and their targets; the .22's own scope. Report:
  `docs/reports/range-day-fifteen-report.md`.

### range-day-sixteen — 26–27 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** tilt aiming on the firing line (pull request #54, `738416d`,
  Deploy run 26): an Aim switch (drag or tilt), Center, a gearing setting
  (1, 4, 10, 20; a tenth at first), a steadiness line in Setting, a screen
  wake lock in tilt mode, and each shot records how it was aimed (`aim`).
  Steady smooths the tilt over 400 ms while held (#56, `2bbb41b`, Deploy
  run 27). A Production check workflow opens the live firing line in a real
  browser after a deploy (#55, run 1 green). The scene test's waits are out
  of the comment (in #56).
- **Decided:** tilt is read from the whole rotation, never from beta and
  gamma alone; a phone with no readings, or a refusal, goes back to drag
  with a line saying why; Steady in tilt mode slows the sight, never moves
  where it ends up.
- **Then (27 Nov):** Setting above the shot log, the steadiness reading over
  the view in tilt mode, measured as the angle between pointing directions
  (#58, `591df8c`, Deploy run 28). Dan's readings: hand 49.5, table 5.3
  (minutes of angle over 3 s, true angle).
- **Next session needs:** the bench test's one-line wait (local branch
  `bench-race-fix`, `dd5dd68`) in its own pull request. Report: the
  addenda in `docs/reports/range-day-sixteen-report.md`.


### range-day-seventeen — 27 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the workbench (pull request #60): `/workbench` makes what-if
  versions of a rifle (builds): another barrel length, or a collection
  scope in another mount. Each build is a rifle of its own on the device
  (`builds`; records under its id in the existing key shapes), starts
  unzeroed, is offered under its rifle on home, and fires through the one
  engine with its own speed per load and sight height (`public/builds.js`).
  The book shows a build's page beside the rifle as fitted. The figures are
  in `data/workbench.json`. The bench test's timing race is fixed (20 of 20
  runs).
- **Decided:** a build is keyed by its id, not its typed name; never
  edited, never deleted (removed and put back); barrel lengths that would
  make a short-barreled rifle are not offered; the rifles as fitted strike
  where they did, to every digit (`test/fitted-strikes.json`); the gun
  records in the Spine do not change for builds.
- **Then:** merged as `b21c9bc` on Dan's line and deployed (Deploy run 29,
  green; "differs from data/rifles.json: none"); Production check run 2 green.
- **Next session needs:** nothing waiting from this work. Report:
  `docs/reports/range-day-seventeen-report.md`.

### range-day-eighteen — 28 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #62: the .22's own scope, the Primary Arms CLx
  1-6x24 SFP with the ACSS 22LR G2 reticle (`pa-clx-1-6x24`: half-minute
  clicks, 120 each way, 1 to 6 power, 113.5 to 18.8 ft at 100 yards), every
  reticle mark measured from the maker's reticle manual (Dan sent it) and
  drawn by `ladderMarks`; second-focal-plane marks drawn at the power in
  use; in Warne 731M dovetail rings, 1.491 in over the bore
  (`scopeMount.ownScope`). The open sights stay the default and keep their
  records. Repairs: the workbench's closed mount picker shows the height
  and a short name; home with a build keeps its two doors on screen. 196
  tests (189 before); Checks green.
- **Decided:** of the CLx's two reticles (ACSS 22LR G2, duplex), neither
  cut for a centerfire cartridge, the G2 (cut for .22 LR, its manual read
  in full); a mark is measured from the maker's vector drawing at the
  scale its own stated stadia widths give; no distance or word is written
  on the glass.
- **Then:** merged as `c16313b` on Dan's line; the .22's gun record written
  in the Spine; deployed (Deploy run 30, green; "differs from
  data/rifles.json: none"); Production check run 3 green (the live firing line opened in a real browser).
- **Next session needs:** nothing waiting from this work. Report:
  `docs/reports/range-day-eighteen-report.md`.

### range-day-nineteen — 28 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #64: the expansion's four single-caliber rifles,
  each marked `expansion` in `data/rifles.json`: the Tikka T3x CTR (6.5
  Creedmoor, 24 in), JP Enterprises' JP-15 (6mm ARC, 18 in), the IWI
  Tavor 7 (7.62x51, 16.5 in) and the Vudoo V-22 Ravage (.22 LR, 16.5 in).
  Six new loads (Hornady 140 and 147 gr ELD Match; Hornady 108 gr ELD Match
  and 105 gr BLACK; Federal Gold Medal Match 168 gr and Hornady 168 gr ELD
  Match), each speed the maker's moved to the rifle's barrel by the
  caliber's speed per inch (22, 15 and 22.7 ft/s, sourced, in
  `data/workbench.json`). None of the four is sold with sights of its own:
  `lib/guns.js` lets a rifle with an empty `sights` and a Picatinny rail
  aim through the scope collection and open on a collection scope. Home
  lists the four under "More rifles", a card after the first seven that
  swaps the list in place. Their gun records say `whose: "no one's: one of
  the game's expansion rifles"`; `npm run gun-records -- <ids>` prints
  only the named ones.
- **Decided:** the JP-15 stands in for the brief's SCR-11, which JP is not
  found to sell in 6mm ARC; the Tavor 7 has no iron sights (American
  Rifleman), so it opens on the Vortex Razor 1-10; the Tikka's 24 in
  barrel (the loads' test barrel; Tikka's own page could not be read);
  the Vudoo's 16.5 in, the first length Vudoo's page lists; G7 wherever
  the maker publishes one. Home's two lists take turns in one place
  because a 412 px screen holds the first seven, the picks and the doors
  with about 40 px to spare.
- **Then:** merged as `0a04862` on Dan's line; the four gun records
  written in the Spine (`import_records`: 4 inserted, 0 rejected);
  deployed (Deploy run 31, green; "guns from the Spine: 16 records, 11 in
  the game, 5 not modeled · … · differs from data/rifles.json: none");
  Production check run 4 green (the live firing line opened in a real browser).
- **Next session needs:** the two multi-caliber rifles (Barrett MRAD MK22,
  Blaser R8: a barrel that changes a rifle's caliber is a new workbench
  mechanic) and then the three new collection scopes. Report:
  `docs/reports/range-day-nineteen-report.md`.

### range-day-twenty — 28 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request (link in the report): the expansion's two
  multi-caliber rifles. A rifle may carry `barrels` (`data/rifles.json`),
  each with its caliber, short name, length, recoil and loads; `lib/guns.js`
  checks them and works out each load's speed from its barrel (the maker's
  speed moved by the caliber's `fpsPerInch`, the single-barrel loads' rule),
  handed to the engine through `public/builds.js`'s `loadFor`. The Barrett
  MRAD MK22 (.338 Lapua Magnum 26 in, .300 Norma Magnum 26 in, .308 20 in)
  and the Blaser R8 straight-pull (.308 22.8 in, 6.5 PRC 25.5 in, .375 H&H
  25.5 in), both without iron sights, opening on the Leupold Mark 5HD.
  Eight new loads (Hornady, Federal, Norma) and four speeds per inch. Home's
  load list is **Barrel and load** for them, grouped by barrel; the bench, the line and the
  day's page name the fitted barrel; home's Sight label names the picked
  rifle when its list is folded. Hornady's .338 Lapua 285 gr ELD Match
  table matches within 0.13 minute of angle to 500 yards.
- **Decided:** a load belongs to one barrel, so the load picked decides the
  barrel and every record kept per rifle, sight and load (zero, log, book,
  cold-bore, supply, days) is per barrel with no new key; the sight setting
  stays the rifle's. The barrel is picked on home in the load list, not on
  the workbench (a build is a separate rifle with separate records; a
  barrel swap is the same rifle); a Barrel list of its own took a row a
  412 px phone does not have. A build of a multi-caliber rifle changes
  only a scope's mount. No action-type field or shot cadence exists; the
  R8's straight-pull is in its name only.
- **Then:** merged as `2cf8a2c` on Dan's line; the two gun records
  written in the Spine (`import_records`: 2 inserted, 0 rejected);
  deployed (Deploy run 33, green; "guns from the Spine: 18 records, 13 in
  the game, 5 not modeled · … · differs from data/rifles.json: none");
  Production check run 6 green (the live firing line opened in a real browser).
- **Next session needs:** the per-caliber shot sounds (the Wall card's
  direction note of 28 Nov) will want an action type per rifle (bolt,
  semi-automatic, straight-pull), which no data file has yet; then the
  three new collection scopes. Report:
  `docs/reports/range-day-twenty-report.md`.

### range-day-twenty-one — 28–29 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #69. Every rifle carries a sourced `action`
  (bolt, semi-automatic, straight-pull) in `data/rifles.json`;
  `lib/sound.js` works out each shot's sound from the load's muzzle energy
  (grains and its speed from its barrel), the bore, the barrel and the
  action, served to the page at `/sound.js`; the live shot, the day played
  back and the bench pass the firing rifle and load to `shotSound`, an
  unknown rifle making the old bang. A drag on the firing line's view now
  belongs to the finger that started it (a second finger no longer jerks
  the aim). Each steel plate's dirt mound is set back by 4 depth steps at
  its distance plus the reach of the plate's swing (`src/scene/things.mjs`,
  `PLATE_SWING_MAX_RAD`); before, turned and bumped, it reached 18 cm in
  front of the plate's back to 12 cm behind it. The retired UTG 2-7x44's
  reticle gained `focalPlane` and `trueAtPower`.
- **Decided:** the sound's mappings are estimates with their basis in
  `lib/sound.js` (the .22 to .338 loudness spread compressed so a .22 is
  heard on a phone); a gun record without `action` still loads; the mound
  stand-off includes the plate's swing. Branches are Dan's to delete (the
  52 fully merged ones are listed in the report); two are kept with
  unmerged commits (`range-day-eight-fetch`, `range-day-eight-notes`). Two
  older tests were steadied (`test/near.test.js`, `test/day.test.js`);
  Dan's merge line approved them.
- **Then:** on Dan's line ("yes, merge and deploy range-day-twenty-one
  with its two test fixes, write the thirteen gun records, then merge its
  notes"), #69 merged as `a82bab1`; the thirteen gun records were written
  to the Spine (13 updated, 0 rejected), each `game` section gaining
  `action`; the Deploy run (46211315002) passed and its guns line read "guns from
  the Spine: 18 records, 13 in the game, 5 not modeled · … · differs from
  data/rifles.json: none"; Production check run 46211435159 passed (the live
  firing line opened in a browser).
- **Next session needs:** the three new collection scopes. Report:
  `docs/reports/range-day-twenty-one-report.md` (in the notes pull
  request).

### range-day-twenty-two — 29 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** three more collection scopes, live: the Vortex Razor HD Gen III
  6-36x56 (EBR-7D MOA), the Nightforce ATACR 7-35x56 F1 (MOA-XT) and the Zero
  Compromise Optic ZC527 5-27x56 (MOA), each on its maker's mount (Vortex
  CM-534 1.574 in, Nightforce Unimount 34 mm 1.5 in, Spuhr SP-6602 36 mm
  1.5 in), offered by all twelve Picatinny rifles. Their reticles are a new
  kind, `drawn`: a list of mark families (dot, line, hashes, labels, dots,
  post) in `data/sights.json`, drawn by `drawnMarks` in `public/line.js` and
  checked part by part in `lib/data.js`.
- **Decided:** the MOA-XT for the Nightforce (its sheet names the 7-35 F1;
  the MOAR sheets do not); the ZCO's MOA reticle (its sheet's "527 + 420 MOA"
  row), no mil fallback; marks a maker draws without a printed size are drawn,
  each figure read by scale or estimated and saying so; the Spuhr's 20.6-minute
  tilt is not modeled. Dan downloaded the ZCO and Spuhr sheets on his phone
  (those sites fail a certificate check from a cloud session).
- **Then:** merged as `f728508` on Dan's line; Deploy run 46222713543 passed
  ("differs from data/rifles.json: none"); Production check run 46222998779
  passed. Dan saw the scopes in the list, the Vortex at 36x ("generally looks
  right", the small marks too small to read on his phone) and saved a zero.
- **Next session needs:** the next scope wave's direction stated in its brief
  (the card's older notes are not readable). A new collection scope is now
  one record. Report: `docs/reports/range-day-twenty-two-report.md`.

### range-day-twenty-three — 29–30 Nov 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #75 (branch `range-day-twenty-three`), all checks green, **not merged**: the merge guard refused on Dan's line "yes, merge and deploy range-day-twenty-three" because it arrived mid-turn (recorded as a queued message, not a typed turn) and the session's safety check refused writing the approval record (as it did for #73 and #74 earlier the same session). Nothing deployed. In it: bushes as rounded leafy clumps (lit side, dark inside, own tone each, leaf fringe near), weeds as arching blade tufts; plate mounds as sloped heaps of clodded turned dirt (stand-off test unchanged, passes); mid-ground ground picks its detail halfway toward the short side of a pixel's footprint (12x local contrast +50%, no frame cost). Full at 412 px +17 to +19% (2,800 bushes, was 4,000); Light +8%. Checks: six screenshot groups instead of four; the spotting-scope tap no longer waits for a navigation; one recoil wait 240 s.
- **Decided:** new figures `brush.leafLight` 2.6, `brush.richReachM` 400, `ground.matLodPull` 1.5; `brushCountFull` 2,800; anisotropic filtering stays off (re-measured: +14% Full, +58% Light).
- **Next session needs:** #75 merged and deployed on a merge the guard accepts (Dan's line typed as its own message, and the safety check allowing the approval record, or the merge done outside this guard); #73 and #74 likewise (their notes are carried here). The canyon walls and headwall rework. Report: `docs/reports/range-day-twenty-three-report.md`.

### Explore the shooting hobby: first slice

- **Stands:** local candidate only. Explore opens four shooting-hobby paths:
  modern calibers, modern equipment, dated news and reviews, and a private notebook. The first landscape concept has been set aside.
- **Decided:** take the freedom to explore from Surface Ops, not its subject.
  No required lessons, player data transfer, or change to the existing game.
- **Next:** review the candidate before a separate release decision.

### range-day-twenty-four — 5–6 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** pull request #78 (branch `ccr-44e4ca71-qgonrq`). It holds five pistols (`kind: "pistol"` in
  `data/rifles.json`: the Jericho 941, the XD-S, two XDs, the Dan Wesson 1911 in .45 ACP; the 9 mm of four is a flagged
  estimate), five 9 mm and .45 ACP loads, and iron sights only. Each course gains a **pistol bay** (`pistolBay` in
  `data/courses.json`): its own firing position, a standing eye, and close paper and steel on the surveyed ground, spread so
  none hides another. A pistol fires from the bay through the same engine and records as a rifle does. The **shot timer**
  (pistols only) saves its strings in the day's `timer`. Pistol reports are in `lib/sound.js` point 6. Merged and deployed on Dan's line (6 Dec 2026), with a wording fix, #79, merged and deployed after it; the five pistols' game sections are in their Spine gun records.
- **Decided:**
  - The timer is on pistols only (the cell beside the target picker is free there).
  - A pistol fires at its maker's test-barrel speed, and the workbench leaves pistols out.
  - The zero bench offers a pistol the distances up to the bay's farthest paper.
  - The pistols' Spine game sections are written only after the deploy, since the old live code would refuse them.
- **Next session needs:** Read `/alive/guns` once (this session could not reach the live site); it should show "differs from data/rifles.json: none". The result checker's sign-in on agent-machine-dan fails (401). Moving or reactive steel, if wanted: the report's divergence 5. Report:
  `docs/reports/range-day-twenty-four-report.md`.

### range-day-twenty-five — 6–7 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the firing line and the zero bench play with a game controller (Dan's GameSir G8 Plus) through the browser's
  standard gamepad interface (`public/pad.js`), added to touch and tilt: right trigger fires, left holds Steady, bumpers
  change target, d-pad turns the knobs, Y/A zoom, X runs a pistol's timer, B free. Merged (#81) and deployed on Dan's line,
  6 Dec 2026; Dan checked each button on his phone on 7 Dec. Frame time unchanged at 412 px.
- **Decided:** B left free (Android Back); the bench polls on its own small loop; the walkthrough comes after the deploy.
- **Next session needs:** the firing line laid out for a sideways phone (the controller holds it in landscape): at 915×412
  Steady/Fire cover the view and the knobs fall off screen. Report: `docs/reports/range-day-twenty-five-report.md`.

### range-day-twenty-six — 7–9 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the firing line laid out for a phone held sideways (wider than tall, at most 560 px tall): the view in the middle at full height, small Steady and Fire (48 px) at the foot of each side column, the knobs one row each on the right, and, with the box spent, Open another box in Fire's place. The target picks itself from where the aim settles for half a second, on every rifle and pistol line, through the same function as the picker and the bumpers; a hand pick stands until the aim settles on another target; the corner shows the target and "by aim" or "picked". Upright and computer unchanged. Merged and deployed on Dan's lines: #83, #84, #85 (9 Dec); Dan's checks passed.
- **Decided:** the automatic pick never moves the view; holding over keeps the last target; the sideways layout switches by the screen's shape; Dan's sideways screen is about 800×330 (estimate from his screenshot), so tests run at 800×330, 740×340 and 915×412.
- **Next session needs:** nothing from this work. The B button, the tactical match, moving steel, picture work and new guns stay queued. Report: `docs/reports/range-day-twenty-six-report.md`.

### range-day-twenty-seven — 9 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the match, a first playable stage at `/match`, a third mode of the firing line's page (as the playback is the
  second), so the sights, the engine, recoil, sound, records, the automatic pick and the controller are the line's own. One
  stage on the canyon course (`data/courses.json`, `matchStage`; its rules in `public/match.js`): about 30 by 20 yards beside the
  shelter, five walls that stop walking and bullets, three falling steel, three ringed papers, two no-shoots. First person, gun
  at ready; Steady (or the left trigger) brings it up to its own sight picture. The clock starts on the shot timer's beep and
  stops by itself on the last required hit. Score = time + 5 s a no-shoot hit + 10 s a target never hit (ended early). Reload on
  B or the on-screen button, about 2 s, from the day's box; each gun's magazine count is a sourced figure in
  `data/rifles.json` (`magazineRounds`). A Match door on home for the eight guns it is shot with; runs and shots go into the
  open day (`matches`, `matchGun`, shots with `place: "match"`, `docs/RECORDS.md`) and show on the day's page.
- **Decided:** the gun cannot walk while up (mount, shoot, let go, walk); a stage shot writes no book line and no cold-bore
  line; B is reload in the match only, as the brief says, with the on-screen Reload beside it in case Android treats B as Back.
  Merged and deployed on Dan's line (#87, 9 Dec); production check passed; Dan's phone check with the controller passed (the
  door, both thumbsticks, B reloads and is not Back, the end screen); `/alive/guns` reads "differs from data/rifles.json: none".
- **Next session needs:** the Steady zoom (Dan, 9 Dec, on his phone): Steady narrows the view from the walking 70 degrees to the
  sight's own 6.7 to 9.5 degrees, about ten times, for every match gun, none of which magnifies. Fix: in the match a
  non-magnifying sight keeps the walking field of view, and the sight drawn at that scale; the test that proves it is in the
  report. Report: `docs/reports/range-day-twenty-seven-report.md`.

### range-day-twenty-eight — 9–10 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** in the match, Steady keeps the walking 70-degree view for every sight that does not magnify; only the 3x magnifier
  narrows it, and the world does not move. The gun up is drawn as a gun held at the eyes: pistol slide, sights, gloved hands and
  forearms; a rifle's receiver, rail and front hand under its peep, red dot or SeeAll. The sights sit 17% of the view below its
  middle (`sightLineBelowCentre`); the gun rises over 0.22 s (`raiseS`); the right stick swings the raised gun at up to 60
  degrees a second (`gunUpTurnDegPerS`). The firing line is unchanged. Merged and deployed on Dan's yes: #89, #90, #91.
- **Decided:** the sights below the middle and the sight floor scale are deliberate (see the report's DO NOT REVERSE); the
  hands roll into the next session on Dan's word ("Let's just roll it into the next session", 10 Dec).
- **Next session needs:** the hands redrawn (Dan, 10 Dec: "the hands still look fucking horrible"; close-ups in
  `docs/reports/range-day-twenty-eight/`); Dan's unfinished phone check (red dot, fire and hit, magnifier); frame time for the
  new drawing; then moving steel. Report: `docs/reports/range-day-twenty-eight-report.md`.

### range-day-twenty-nine — 10 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the gun-up hands were redrawn as hand-shaped outlines and deployed (#93). Dan rejected the pistol's ("They look like a playdough AI hallucination") and passed the Tavor's ("Passable"). The red dot's raise holds still ("Stayed up. Looks good up."), and the walking view was rejected ("Looks like shit down"). #94 (open) draws no gun while walking and adds `test/drawing-approval.test.js`: hand and carried-gun drawings need Dan's recorded words on screenshots to pass.
- **Decided:** no fourth flat drawing of the pistol hands. Open questions go back through the report (Dan, 10 Dec).
- **Next session needs:** the right-side hat aiming in the firing line and the pistol sights' look, by Dan's order on the card (event 3630); moving steel after that. Also Dan's request for smooth held zoom on the controller (back buttons, not Y/A clicks; first check what the phone sees from the back buttons). Also Dan's answers on 3D hands and gun, #94's walking view, and which XD is the compact; the fire-and-hit and magnifier phone checks. Report: `docs/reports/range-day-twenty-nine-report.md`.

### range-day-thirty — 11 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** a controller check page (`/controller`, from Status). The right stick aims on the firing line beside drag and tilt (Dan: "Aim is good"). Y/A turn the elevation and X/B the windage, repeating while held. Holding the d-pad up or down zooms smoothly at 1.45 times a second; its left is a pistol's shot timer; B is still the match's reload. The pistol sights are redrawn (Dan: "New candidate sights are good") and the pistol hands are one plain dark shape (Dan: "Plain shape passes"), both recorded in `docs/approvals/drawings.json`. Merged and deployed on Dan's yes: #95, #96; both production checks passed.
- **Decided:** the GameSir's back buttons cannot zoom: on Dan's phone the right one sends exactly the right trigger (button 7, axis 5). The controls moved to where Dan asked after trying them. The drawing-approval check now covers the pistol's sights.
- **Next session needs:** Dan's queue, as the chat sequences it: variable-speed walking and running in the match (Dan, 11 Dec); the 3D hands and gun with a gun drawn while walking; the firing line's pre-Steady view; moving steel; the two XDs renamed and resized, with 10-round magazines as the default. Also the two phone checks not yet run (fire and hit with the red dot; the 3x magnifier). Report: `docs/reports/range-day-thirty-report.md`.

### range-day-thirty-one — 12–13 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the firing line opens head up over the bench with the rifle lying on it (the 70-degree walking view). Steady (or the left trigger) goes to the shoulder, then behind the sight. A short tap behind the sight comes back to the shoulder, and **Put the rifle down** (in Fire's place) lays it back on the bench. Moving steel runs on both courses (canyon 250/550/650 yd, rifle line 150/350 yd, 60 ft tracks, 2.5–2.7 mph, sourced). A hit is tested where the plate stands when the bullet arrives, and the automatic pick follows a mover. The two XDs are a 3 in subcompact and a 5 in full size (Tactical) with 10-round magazines, each 9mm load moved 81 fps per inch from the makers' 4 in. Merged and deployed on Dan's yes: #98, #99, #100, #101; every production check passed.
- **Decided:** three positions and the way back to the bench are Dan's word (12–13 Dec). A release counts once (`steadyOff`); `test/real-touch.test.js` requires a real-finger test for every control acting on its press. The Spine gun records were not written; their exact changes are in the report for the chat.
- **Next session needs:** the match work (variable-speed walking and running, then the lit-3D hands and gun), with the brief from the chat; detailed rifle drawings once the chat has gathered visual references; Dan's XD phone check once the chat has applied the two record changes. Report: `docs/reports/range-day-thirty-one-report.md`.

### range-day-thirty-two — 13 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the firing line draws a pistol's irons with the match's gun-up drawing (`drawPistolUp`: slide, dovetailed rear blade, real-height post, hands, the range round the gun). The four rifle notch sights (Vepr, AK 5.45 ball and XS, .22) are a leaf of its own width on its base with the range beside it, the leaf hiding the post below the notch, an AK's rounded ribbed dust cover or the .22's barrel in its wooden forend below. Merged (#103) and deployed on Dan's yes; production check passed; Dan's phone checks passed for both.
- **Decided:** Dan's words on each drawing are in `docs/approvals/drawings.json` ("The new pistol sights look good.", "The notch sights look good.", "Good enough for now."). New `rearLeaf` figures in `data/sights.json` are estimates with their basis. Peeps and the SeeAll unchanged ("Fix the four notch sights first").
- **Next session needs:** the match work (variable-speed walking and running, then the lit-3D hands and gun), brief from the chat. Report: `docs/reports/range-day-thirty-two-report.md`.

### range-day-thirty-three — 14 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the AK 7.62's KNS peep on the firing line is its round housing on a square-shouldered leaf with the windage wheel, over the AK base and ribbed dust cover, the range beside it (`drawPeepLeaf`), in place of a black box. The FAB flip-up's guards end at their own foot on a base on the top rail, all drawn under the rear sight, which hides them outside the hole (`drawFlipFront`). Aim geometry unchanged. Merged (#105) and deployed on Dan's yes; production check passed; Dan's phone checks passed for both.
- **Decided:** Dan's words in `docs/approvals/drawings.json` ("The AK peep passes.", "The flip-up passes."); the approval check now covers both new drawings. New `rearBody` and `frontBase` figures in `data/sights.json` are estimates with their basis. The Troy peep and the SeeAll unchanged.
- **Next session needs:** the match work (variable-speed walking and running, then the lit-3D hands and gun), brief from the chat. Report: `docs/reports/range-day-thirty-three-report.md`.

### range-day-thirty-four — 15 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** the zero bench held sideways fits the whole zeroing cycle on one screen (paper in the middle, distance, group and supply on the left, knobs as 2×2 blocks and Fire on the right). An aim on a silhouette always picks that target, nearer wins where they overlap, and off every target the nearest edge wins after half a second, with a 3-pixel hold and a margin of at least 8 screen pixels so a touch aim at low power can pick far plates. The right stick nudges on a tap, ramps up over 0.6 s and slows with magnification. Merged and deployed on Dan's yes: #107, #108; every production check passed; Dan's three phone checks passed ("Good", "Works now with the ACOG. Well done", "Great").
- **Decided:** the 8-pixel margin, silhouette-first pick and lowest-power stick share are DO NOT REVERSE (see the report). New `controller` feel figures in `data/look.json` are estimates with their basis.
- **Next session needs:** the queue from the chat (match walking and running, then lit-3D hands and gun). Report: `docs/reports/range-day-thirty-four-report.md`.

### range-day-thirty-five — 16 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands (merged as #110 and deployed 16 Dec, 19:04 JST; the drawings show once the Spine gun records hold them):** each rifle can carry a `drawing` section in `data/rifles.json` (parts in inches along the rifle and up from the bore, each with its basis), checked by `lib/guns.js` and built by `src/scene/gun.mjs` for the bench, the shoulder and the view behind the sight; `scripts/rifle-drawings.py` writes the sections. Five rifles drawn and passed by Dan, each its own commit: X95, SAR, BCM, the wooden Vepr (7.62x54R), the Vepr 7.62x39. `docs/GUNS-LOOK.md` installed; the .22 and the two Veprs renamed in the data and on the Spine gun records.
- **Decided:** Dan's words on every drawing, passed and rejected, are in `docs/approvals/drawings.json` (rejected ones that never reached the app under `notInTheApp`). A drawn rifle lies on the bench turned 38 degrees so the whole rifle shows head up. Dan ended the session before the merge question.
- **Next session needs:** finish the 7.62x39's trigger guard meeting the grip ("Still doesn't meet"), redraw the 5.45 ("cartoonish and blocky … not enough curve into the magazine"), draw the .22. First of all, write each passed drawing to its Spine gun record (prepared and checked: only `drawing` differs; about 740 KB in all) and check `/alive/guns`. Report: `docs/reports/range-day-thirty-five-report.md`.

### range-day-records-copy-two — 17 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** `scripts/copy-gun-records.js` copies the five drawn rifles' game sections (X95, SAR, BCM, the 7.62x39 Vepr, the 7.62x54R Vepr) from `data/rifles.json` into their Spine gun records over the Spine's private write route, checks each answer against the file, and checks name, type and other fields are untouched. `.github/workflows/copy-gun-records.yml` (by hand only) runs it inside the game's Fly machine with `flyctl ssh console` and the Deploy workflow's `FLY_API_TOKEN`, then polls `/alive/guns` until the game has read the records after the writes. The run's result is in the field report on the card.
- **Decided:** the drawings never pass through a session's typed output; the copy reads the deployed file. Merging does not deploy here (Deploy runs by hand), so the script reaches the machine through a Deploy run after the merge.
- **Next session needs:** the gun work from the chat (7.62x39 trigger guard, 5.45 redraw, the .22, frame time). A rifle's figures changed later can be copied the same way: add its gameId and record id to the script's list.

### range-day-thirty-six — 17 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** three drawings passed by Dan and committed, each on his words in `docs/approvals/drawings.json`: the Vepr 7.62x39's trigger guard now runs into the grip ("Yes it passes"); the Vepr 5.45 redrawn from his photograph, with the gray two-piece handguard and grip and a standard curved 30-round magazine ("Yes it passes"); the Remington .22 heavy barrel drawn for the first time ("Great job. Yes."), on the third try. `scripts/copy-gun-records.js` lists ak-545 and remington-22 as well. `scripts/gun-frame-time.mjs` measures the bench and shoulder views; before and after figures are in `docs/reports/range-day-thirty-six/frame-time-*.txt` (no change beyond the test machine's noise).
- **Decided:** a rifle drawn from a picture follows `docs/DRAWING-FROM-A-PICTURE.md` (Dan: "Save whatever you did here as a methodology for future use"): `scripts/reference-diff.py` lays the drawing over the picture and must pass (overlap 0.85, stock color within 40) before `scripts/gun-studio.mjs` will make Dan's pictures. Dan's photographs stay out of the repository.
- **Live:** merged as #114 (a2a8e21) on Dan's typed line and deployed 18 Dec 00:42 JST; the copy workflow's fixed count of five fixed in #115 (d386bc0); the copy run of 18 Dec 14:45 JST wrote all seven drawn rifles with 0 differences, and `/alive/guns` read "differs from data/rifles.json: none" at 14:52 JST, after the writes.
- **The .22 in olive drab (18 Dec):** Dan: "Mine is olive drab in real life." The passed outline was kept and the stock recolored from the maker's gray; Dan: "Olive 22 passes". `scripts/reference-diff.py` now requires `--picture-is own|stand-in` and compares color only against the owner's own rifle. Merged as #116 (85cfeb9), deployed 17:20 JST by Deploy run 50255660204; copy run 50255983744 wrote all seven rifles with 0 differences, and `/alive/guns` read "differs from data/rifles.json: none" at 17:30 JST.
- **Next session needs:** the planning chat's queue (the match work, variable-speed walking and running, the lit-3D hands and gun). The 7.62x39 and 5.45 drawings, passed before the overlap check existed, have not been run through it. Report: `docs/reports/range-day-thirty-six-report.md`.

### range-day-thirty-seven — 18–19 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** in the match, how far the stick is pushed sets the pace, on the on-screen stick and the controller's left stick alike (`public/match.js`, `pace`): 0.6 yd/s at a quarter push (slow walk), today's 1.6 yd/s a little past halfway, 4 yd/s at the edge (run); a faint dashed ring on the on-screen stick marks today's pace; the computer keys walk at today's pace and run with Shift. Each figure is in `data/courses.json` with its basis. The five pistols stand on the rifle line at both ranges (`/line?…&stand=rifle`; home's Rifle line door beside Pistol bay), shooting the line's own targets, nothing added, starting on the 50-yard paper; such a shot records `stand: "rifle line"` (`docs/RECORDS.md`). `scripts/match-frame-time.mjs` times the match view; before and after in `docs/reports/range-day-thirty-seven/frame-time-*.txt` (no change beyond noise).
- **Decided:** Dan's words on the pictures: the walking ring "Good"; the pistols "pistols pass". Today's walk sits at a 0.6 push so nothing Dan knew is lost.
- **Next session needs:** range-day-thirty-eight (the lit-3D hands and gun in the match, pistols and rifles), briefed on the card. The line's hint words say "rifle" and "shoulder" for a pistol (in the bay too, before this session). Report: `docs/reports/range-day-thirty-seven-report.md`.

### range-day-thirty-eight — 20–21 Dec 2026 (cloud session, from the Wall card `range-day`)

- **Stands:** lit 3D hands and gun in the match's walking view for every gun (hands on fixed-length bones, ANSUR II arm lengths, the sleeve inside the glove's cuff); the remaining four pistols drawn from side pictures and passed by Dan (the three Springfields in round 6; the Dan Wesson 1911 after three corrections, rounds 7–10), each on his words in `docs/approvals/drawings.json`; the drag setting "When you drag a finger on the view" (`drag-way`, `docs/RECORDS.md`), default as before; frame time in the match unchanged beyond noise (`docs/reports/range-day-thirty-eight/frame-time-*.txt`). `scripts/copy-gun-records.js` lists the five pistols. Five tests that read too early on GitHub's slower machine now wait for the thing they read, and `scripts/check.mjs` lets its whole failure report reach GitHub's log.
- **Live:** merged as #120 (3981f06) on Dan's typed line, 21 Dec 16:16 JST; Deploy run 50749928528 green; Copy gun records run 50750262830 wrote the pistols, and `/alive/guns` read "differs from data/rifles.json: none" at 16:29 JST.
- **Decided:** Dan's verdicts per round, as recorded; the drag setting's shortened words ("Y").
- **Next session needs:** Dan said yes (21 Dec) to checking every place a 3D gun is drawn (the review pictures, the firing line's wide view, the match), putting any mirrored one the right way round at the source, and showing him one picture of each. The zero bench draws no 3D gun. The overlap check (`scripts/reference-diff.py`) should take a traced picture's own transparency when it has one. The approval check requiring "accepted" and the removed `.pyc` are in pull request #122. The line's hint words still say "rifle" and "shoulder" for a pistol. Report: `docs/reports/range-day-thirty-eight-report.md`.
