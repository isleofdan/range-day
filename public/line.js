'use strict';
/* The firing line: the view through the sight. The aim wanders the way a
   rested rifle does (small, slow, worse just after a shot); the player
   drags to hold off, holds Steady, presses Fire. The bullet takes its real
   flight time through the engine; a miss throws dust where it landed, a hit
   rings late by the flight time plus the sound's trip back. Recoil knocks
   the view off the plate for a moment. No drop or wind figure is given:
   wind shows only as heat shimmer leaning, brush moving and the dust's
   drift, unless the setting "Show the conditions" is on.

   Every shot comes out of the day's box (one load, so the load is fixed
   while the day is open); when the box is empty the day is over. A hit on
   steel writes one line in the data book by itself; the day's first shot
   at a plate goes in the cold-bore record; the wind call stated before the
   shot is written into its row and never changed.

   World coordinates on screen: minutes of angle (MOA) right and up of the
   aimed plate's center. The view's center is the reticle. */
(async function () {
  const E = RD.E;
  const d = await RD.data();
  const q = RD.qs();
  // range-day-fourteen: a day played back through the spotting scope (/playback?id=<day>): this same page and drawing, read-only.
  // The day's record is read and never written; the drawing is given a copy of the day whose shots are only those landed so far
  // in the playback, so the marks, the holes, the swing and the dust are the firing line's own. Nothing on the device is written.
  const PLAYBACK = location.pathname === '/playback';
  let played = null;
  if (PLAYBACK) {
    document.body.classList.add('playback');
    document.title = document.title.replace('firing line', 'a day played back');
    played = q.id ? RD.dayById(q.id) : null;
    const lineShots = played ? played.shots.filter((x) => x.place === 'line') : [];
    if (!lineShots.length) {
      // the states with nothing to show: one line and the way back
      const refused = !played && (RD.dayReadFailed() || RD.daysReadFailed());
      const bench = played ? played.shots.filter((x) => x.place === 'bench').length : 0;
      document.body.classList.add('playback-empty');
      document.getElementById('play-empty').hidden = false;
      document.getElementById('play-empty-text').textContent = refused ? 'This day is not saved on this device: the browser refused to read its storage, so there is nothing to play back.'
        : !played ? 'There is no such day on this device, so there is nothing to play back.'
        : `No shots on the firing line that day${bench ? ` (${bench} at the bench, which are not played back)` : ''}, so there is nothing to play back.`;
      document.getElementById('play-empty-back').href = played ? `/day?id=${encodeURIComponent(played.id)}` : '/day';
      window.RangeDayLine = { playback: { empty: true } };
      return;
    }
  }
  // range-day-twenty-seven: the match (/match): a stage on the canyon course, walked through freely and shot against the clock. It
  // is this same page and engine in a third mode, as the playback is the second: the walking view, the gun brought up (Steady) to
  // its own sight picture, the shot through the engine, the records into the open day. Its rules live in public/match.js.
  const MATCH = location.pathname === '/match';
  const MM = window.RangeDayMatch;
  const MATCH_COURSE = Object.keys(d.courses).find((k) => d.courses[k].matchStage) || null;
  if (MATCH) { document.body.classList.add('match'); document.title = document.title.replace('firing line', 'the match'); }
  const lastLineSight = played ? played.shots.filter((x) => x.place === 'line' && x.sight).map((x) => x.sight).pop() : null;
  const entered = PLAYBACK ? { day: { ...JSON.parse(JSON.stringify(played)), shots: [] }, c: RD.chooseFrom(d, { course: played.course, rifle: played.rifle, load: played.load, sight: lastLineSight }), saved: true, redirected: false }
    : RD.enterDay(d, RD.chooseFrom(d, MATCH ? { ...q, course: MATCH_COURSE } : q), q);
  const c = entered.c;
  let day = entered.day;
  const { courseId, rifleId, sightId } = c;
  const rifle = d.rifles[rifleId];
  // The match is shot with a gun that has a magazine figure (the pistols and the 5.56 rifles) on the course with the stage. A day open
  // with another gun or on another course keeps its own: the page says so and offers the way back, and changes nothing.
  if (MATCH && (!d.courses[courseId].matchStage || !rifle.magazineRounds)) {
    const guns = Object.values(d.rifles).filter((r) => r && r.magazineRounds).map((r) => r.name.replace(/,.*$/, '')).join(', ');
    document.body.classList.add('match-empty');
    document.getElementById('play-empty').hidden = false;
    document.getElementById('play-empty-text').textContent = `The match is shot on the canyon course with one of these: ${guns}. ${entered.redirected || !entered.fresh ? `A day is open with the ${RD.rifleWords(d, rifleId, entered.c.loadId)} on the ${d.courses[courseId].name.replace(/ \(.*\)$/, '')}; pack it up from the day's page first, or go back.` : `The ${rifle.name} is not one of them; pick one on home.`}`;
    const back = document.getElementById('play-empty-back'); back.href = '/'; back.textContent = 'Back to home';
    window.RangeDayLine = { match: { empty: true } };
    return;
  }
  // range-day-twenty-four: a pistol stands in the course's pistol bay (data/courses.json, pistolBay): its own firing position along
  // the shelter, a standing eye, and its own close targets, steel in the plates' place and paper in the near targets'. Everything
  // below (the picker, the engine, the picture, the records) reads this course as it reads the rifle line's; a rifle never sees the bay.
  // range-day-thirty-seven (Dan, 18 Dec 2026: "I'd like the pistols available to me at the rifle shooting ranges so I can try to
  // reach out to 50 or even 100 yards with them"): a pistol may stand on the rifle line instead (/line?…&stand=rifle). It shoots
  // the rifle line's own targets, nothing added, and starts on the nearest paper; its shots say so (stand: "rifle line"), and a
  // playback whose line shots all say so is played back on the rifle line.
  const ON_RIFLE_LINE = !MATCH && rifle.kind === 'pistol' && (PLAYBACK ? played.shots.some((x) => x.place === 'line') && played.shots.filter((x) => x.place === 'line').every((x) => x.stand === 'rifle line') : q.stand === 'rifle');
  const PISTOL = !MATCH && rifle.kind === 'pistol' && Boolean(d.courses[courseId].pistolBay) && !ON_RIFLE_LINE;
  const STAGE = MATCH ? MM.stageOf(d.courses[courseId], d.look, d.physics) : null;
  const course = MATCH ? stageCourse(courseId, d.courses[courseId]) : PISTOL ? bayCourse(courseId, d.courses[courseId]) : { id: courseId, ...d.courses[courseId] };
  // range-day-twenty-seven: the stage as a course: its steel in the plates' place and its paper and no-shoots in the near targets'. Each
  // target keeps its place on the stage (st); its distance, sideways place and height are worked out from where the player stands and
  // faces when the gun comes up (placeTargets below), so the sights, the engine and the pick read it as any course's target.
  function stageCourse(id, c) {
    const as = (t) => ({ st: t, yards: t.y, lateralYd: t.x, riseFt: t.centreFt - STAGE.eyeHeightFt, widthIn: t.widthIn, heightIn: t.heightIn, kind: t.kind === 'steel' ? 'steel' : 'paper', noShoot: t.kind === 'noshoot' });
    return { ...c, id, movers: [], bay: true, match: true, bayName: STAGE.name, eyeHeightFt: STAGE.eyeHeightFt, firing: { ...c.firing, ...STAGE.firing }, plates: STAGE.targets.filter((t) => t.kind === 'steel').map(as), near: STAGE.targets.filter((t) => t.kind !== 'steel').map(as) };
  }
  function bayCourse(id, c) {
    const B = c.pistolBay;
    const steel = B.targets.filter((t) => RD.kindOf(t) === 'steel').sort((a, b) => a.yards - b.yards);
    const paper = B.targets.filter((t) => RD.kindOf(t) === 'paper');
    return { ...c, id, movers: [], bay: true, bayName: B.name, eyeHeightFt: B.eyeHeightFt, firing: { ...c.firing, ...B.firing }, plates: steel, near: paper }; // steelTo stays the course's: the day's wind stretches are the whole range's
  }
  const sight = d.sights[sightId];
  // A sliding rear leaf (the AK-pattern rifles and the Vepr's irons): its settings and each one's angle, from the rifle's record.
  const leaf = RD.leafOf(d, rifleId, sightId);
  const loadId = c.loadId;
  if (!PLAYBACK) RD.remember(c);
  const weather = day.weather;
  // The targets (range-day-ten): the steel plates every 100 yards (course.plates, in their order: the 3D picture and the tests count
  // them by index) and the near targets (course.near: paper at 50 and 100 yards, and on the canyon a 100-yard plate). The picker
  // lists the near ones first; each option's value is the target's key: a plate keeps its index ("0", "1", …), a near target is
  // "near-0", "near-1", …. A target says paper or steel; one without the word is steel.
  const plates = course.plates;
  const P = d.look.paper;
  // range-day-thirty-one: then the moving steel (course.movers, public/mover.js), keyed "mover-0", "mover-1", …: each stands in the
  // targets' frame at its track's centre (lateralYd, and riseFt the centre's height), and moves along the track with the line's clock.
  const MV = window.RangeDayMover;
  const movers = (course.movers || []).map((m, i) => ({ ...m, riseFt: (m.riseLeftFt + m.riseRightFt) / 2, kind: 'steel', key: `mover-${i}`, mover: MV.of(m) }));
  const targets = [...(course.near || []).map((t, i) => ({ ...t, kind: RD.kindOf(t), key: `near-${i}` })), ...plates.map((p, i) => ({ ...p, kind: 'steel', key: String(i) })), ...movers];
  // The 3D picture's steel: the plates in their order, then the near steel, then the movers; its paper: the near paper.
  const steelTargets = [...targets.filter((t) => t.kind === 'steel' && /^\d/.test(t.key)), ...targets.filter((t) => t.kind === 'steel' && t.key.startsWith('near')), ...movers];
  steelTargets.forEach((t, i) => { t.steelIx = i; });
  const paperTargets = targets.filter((t) => t.kind === 'paper');
  paperTargets.forEach((t, j) => { t.paperIx = j; });
  let target = ON_RIFLE_LINE ? targets.filter((t) => t.key.startsWith('near')).sort((a, b) => a.yards - b.yards)[0] || targets.find((t) => t.key === '0') : targets.find((t) => t.key === '0'); // the first plate, as before the near targets; a pistol on the rifle line, the nearest paper
  let mag = sight.zoom.low;
  let setting = RD.getSight(rifleId, sightId);
  // The magnifier behind the dot (the Tavor SAR): flipped in or out. It has no
  // adjustments and no zero of its own; it only magnifies the dot's view.
  const magnifier = c.magnifierId && sight.kind === 'dot' ? d.sights[c.magnifierId] : null;
  const magnifierIn = () => Boolean(magnifier && setting.magnifier);
  // A rear sight with two peeps (range-day-twelve-b: the Troy and the FAB): which one is up, large (0) or small (1), kept in the
  // sight's setting; both stand in the same plane, so the flip changes only the ring the eye sees, never the shot.
  const apertures = sight.apertures && sight.apertures.length > 1 ? sight.apertures : null;
  const apertureIx = () => (apertures ? Math.min(apertures.length - 1, Math.max(0, setting.aperture || 0)) : 0);
  const ringMoa = () => (apertures ? apertures[apertureIx()].apertureMoa : sight.apertureMoa);
  const seed = RD.hash(courseId);
  const terrainRand = E.seeded(seed);
  const $ = (id) => document.getElementById(id);

  // If a zero is saved for this rifle and load, the sight starts there.
  function applyZero() {
    const z = RD.getZero(rifleId, sightId, loadId);
    let written = true;
    if (z && z !== RD.store.FAILED) { setting = { ...setting, elevationClicks: z.elevationClicks, windageClicks: z.windageClicks, ...(leaf && z.leafIx != null ? { leafIx: z.leafIx } : {}) }; written = RD.setSight(rifleId, sightId, setting); }
    showSetting(); zeroNote();
    if (!written) $('zero-note').textContent = 'Sight setting not saved on this device: the browser refused to store it. It holds while this page is open.';
  }
  // The note under the knobs: where the sight stands against this load's saved zero.
  function zeroNote() {
    const z = RD.getZero(rifleId, sightId, loadId);
    const btn = $('use-zero');
    if (z === RD.store.FAILED) { $('zero-note').textContent = 'Zero not saved on this device: the browser refused to read its storage. The sight starts at its middle and holds while this page is open.'; btn.hidden = true; return; }
    if (!z) { $('zero-note').textContent = 'No zero saved for this load: the sight is wherever it was last left. The zero bench is the place to fix that.'; btn.hidden = true; return; }
    const at = z.elevationClicks === setting.elevationClicks && z.windageClicks === setting.windageClicks && (!leaf || (z.leafIx || 0) === (setting.leafIx || 0));
    $('zero-note').textContent = at ? `Sight at the saved ${z.zeroYards}-yard zero for this load. Every click from here is yours.` : `The sight is not at this load's saved ${z.zeroYards}-yard zero (elevation ${RD.clicksText(z.elevationClicks, sight.clickMoa, 'up', 'down')}, windage ${RD.clicksText(z.windageClicks, sight.windageClickMoa, 'right', 'left')}); it stays where you left it.`;
    btn.hidden = at;
  }

  const steelYards = steelTargets.map((t) => t.yards), paperYards = paperTargets.map((t) => t.yards);
  $('intro').textContent = `${course.name.replace(/ \(modeled on.*\)$/, '')}${course.bay ? `, ${course.bayName}` : ON_RIFLE_LINE ? ', the rifle line' : ''}, ${paperYards.length ? `paper at ${paperYards.join(' and ')} yards, ` : ''}steel ${Math.min(...steelYards)} to ${Math.max(...steelYards)} yards. ${RD.rifleWords(d, rifleId, loadId)} with ${sight.name.replace(/ \(.*\)$/, '')}, ${d.loads[loadId].name.replace(/ \(.*\)$/, '')}.`;
  // The day in words and one number: the month, the time of day, the temperature. Never the wind.
  const dayLine = () => {
    let t = RD.dayWords(weather, d.weather);
    if (entered.redirected) t += ` A day is already open with the ${RD.rifleWords(d, rifleId, loadId)} and ${d.loads[loadId].name} on the ${course.name.replace(/ \(modeled on.*\)$/, '')}, so that day is shown, not the one the address asked for.`;
    if (!entered.saved || RD.dayReadFailed()) t += ' The day is not saved on this device (the browser refused its storage); it holds while this page is open.';
    $('day-line').textContent = t;
    lineShort(t !== RD.dayWords(weather, d.weather));
  };
  // The short line at the top (range-day-nine): the rifle, the load's weight, the course and the day in a few words; a tap opens the
  // full description above over the page and a second tap closes it. A note about the day (another day shown, storage refused) is flagged here.
  function lineShort(note) {
    const grains = /(\d+ gr)\b/.exec(d.loads[loadId].name);
    const words = `${RD.rifleShort(d, rifleId, loadId)}, ${grains ? grains[1] : d.loads[loadId].name.replace(/ \(.*\)$/, '')}, ${course.name.replace(/ \(.*\)$/, '')} · ${weather.tempF} F, ${RD.dayWords(weather, d.weather).replace(/^A (\w+)(, dry)? /, '').replace(/, -?\d+ F\.$/, '')}`; // "44 F, November morning": the temperature first, so a narrow screen cuts the month, not the figure
    $('line-short').textContent = note ? `A note on this day (tap to read) · ${words}` : words;
  }
  $('line-head').addEventListener('click', () => {
    const open = $('line-full').hidden;
    $('line-full').hidden = !open; $('line-head').setAttribute('aria-expanded', String(open));
  });
  dayLine();
  $('plate').innerHTML = targets.map((t) => `<option value="${t.key}">${t.yards} yards (${t.kind === 'paper' ? 'paper' : `${t.mover ? 'moving ' : ''}${t.widthIn} × ${t.heightIn} in steel`})</option>`).join('');
  $('plate').value = target.key;
  const zeroHref = () => `/zero${RD.params(c)}`;
  $('to-zero').href = zeroHref();
  $('to-book').href = `/book${RD.params(c)}`;
  $('to-day').href = `/day?id=${encodeURIComponent(day.id)}`;
  if (sight.zoom.high === sight.zoom.low) $('zoomrow').hidden = true;
  else { $('zoom').min = sight.zoom.low; $('zoom').max = sight.zoom.high; $('zoom').value = mag; }
  const zoomText = () => { $('zoom-text').textContent = `${Math.round(mag * 10) / 10}×`; }; // range-day-thirty: a held zoom gives any power; the words give it to a tenth
  zoomText();

  // --- state of the view ----------------------------------------------------------------
  const hold = { up: 0, right: 0 };      // where the player holds the reticle, MOA from the plate center
  const wander = { up: 0, right: 0, vu: 0, vr: 0, breath: 0 };
  const recoil = { up: 0, right: 0 };
  let steady = false, lastShotAt = -10, now = 0, last = performance.now() / 1000;
  const dust = [];                         // {rightMoa, upMoa, bornAt, yards}
  const pending = [];                      // shots in flight
  // The marks on the steel and the holes in the paper are read from the open day (RD.steelMarks, RD.paperHoles), so a reload loses none.
  let log = RD.getLog(rifleId, sightId, loadId);
  let flash = 0;
  let lastShotInput = null;
  let windCall = RD.wireWindCall(document); // a function answering the call as it stands

  const canvas = $('view');
  let view = RD.fitCanvas(canvas, 640);
  // range-day-fourteen: on a phone screen too short for the within-reach list (Dan's phone, 378x762, measured from his screenshot:
  // the book line fell 29 px under Steady and Fire), the view gives up exactly the height that is missing, never below 280 px, so
  // everything stays above the bar; where it all fits the view keeps the screen's width, as before.
  const SIDEWAYS = window.matchMedia('(orientation: landscape) and (max-height: 560px)'); // the same test as app.css's sideways layout
  function fitView() {
    view = RD.fitCanvas(canvas, 640);
    // held sideways (range-day-twenty-six) the view's column is already the screen's height, and Steady and Fire stand beside it
    if (PLAYBACK || window.innerWidth >= 1100 || SIDEWAYS.matches) return;
    const bar = document.querySelector('.firebar').getBoundingClientRect(), book = document.querySelector(MATCH ? '.reach .slot.result' : '.reach .slot.book').getBoundingClientRect(); // the match: where the last shot went is the last thing within reach, under its panel
    const over = book.bottom + window.scrollY - bar.top; // the book line's bottom with the page at its top, against the fixed bar's top
    if (bar.height > 0 && over > 0) view = RD.fitCanvas(canvas, Math.max(280, Math.floor(view.size - over - 2)));
  }
  window.addEventListener('resize', () => { fitView(); if (typeof fitScene === 'function') fitScene(); });
  // A browser that hands a reset 2D canvas back (Chrome's contextrestored) gets the view fitted again, its size and its scale.
  canvas.addEventListener('contextrestored', () => { fitView(); if (typeof fitScene === 'function') fitScene(); });
  const plate = () => target;
  const inchPerMoa = (y) => E.inchesPerMoa(y);
  // Each plate's own height above the firing line (data/courses.json, riseFt):
  // the engine is given it (targetRiseFt) and the drawing uses the same figure.
  const riseOf = (p) => p.riseFt;
  const losAngle = (p) => Math.atan2(riseOf(p), p.yards * 3);
  const sideAngle = (p) => Math.atan2(p.lateralYd, p.yards);
  const toMoa = (rad) => (rad * 180 * 60) / Math.PI;
  // The plate's rectangle in MOA.
  const plateMoa = (p) => ({ w: p.widthIn / inchPerMoa(p.yards), h: p.heightIn / inchPerMoa(p.yards) });
  // Where a plate sits, in MOA relative to the aimed plate's center: by its
  // angle as seen from the firing line, sideways and upward.
  function plateAt(p) {
    const a = plate();
    return { up: toMoa(losAngle(p) - losAngle(a)), right: toMoa(sideAngle(p) - sideAngle(a)) };
  }
  // range-day-thirty-one: where a target stands now, in MOA from the chosen target's centre: a mover at its place on its track this
  // moment (moverOffMoa), any other where it stands.
  const posOf = (t) => { const at = t === target ? { up: 0, right: 0 } : plateAt(t); return t.mover ? { up: at.up + moverUpMoa(t, now), right: at.right + moverOffMoa(t, now) } : at; };
  // A mover's place at a moment against its track's centre, in MOA as seen from the line: sideways, and up (the track's slope).
  const moverOffMoa = (t, time) => toMoa(Math.atan2(t.lateralYd + MV.at(t.mover, time).offYd, t.yards) - Math.atan2(t.lateralYd, t.yards));
  const moverUpMoa = (t, time) => toMoa(Math.atan2(MV.at(t.mover, time).riseFt, t.yards * 3) - Math.atan2(t.riseFt, t.yards * 3));
  // The ground: the plates stand on it, so between plates it runs straight
  // from one plate's height to the next (from the firing line's own level at
  // 0 yards, and on past the last plate at the last stretch's slope).
  function groundRiseFt(yards) {
    const pts = [{ yards: 0, riseFt: 0 }, ...plates];
    for (let i = 1; i < pts.length; i++) if (yards <= pts[i].yards) { const a = pts[i - 1], b = pts[i]; return a.riseFt + ((b.riseFt - a.riseFt) * (yards - a.yards)) / (b.yards - a.yards); }
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    return b.riseFt + ((b.riseFt - a.riseFt) * (yards - b.yards)) / (b.yards - a.yards);
  }
  const groundUpMoa = (yards) => toMoa(Math.atan2(groundRiseFt(yards), yards * 3) - losAngle(plate()));
  // Haze: things pale toward the sky's colour with distance.
  const hazeOf = (yards) => Math.max(0, Math.min(0.62, 0.05 + 0.5 * (yards / 1000)));
  const mix = (a, b, f) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',')})`;
  const HAZE = [205, 200, 190];
  // The field of view across the drawn view, in MOA: the sight's at this zoom; the magnifier's when it is flipped in.
  // --- the spotting scope (range-day-ten) ---------------------------------------------------------------------
  // A tripod scope beside the rifle, looked through between shots: no reticle, the view still (no wander, no breathing, no recoil),
  // pointed at the chosen target and moved by a drag, its zoom across its whole range. Its field of view at each end is the maker's
  // (data/spotting.json); between them the width follows a power of the magnification through both figures (the rifle scopes'
  // rule, width × power constant, is the same rule with the power 1; the maker's figures for this scope give about 0.54).
  const SP = d.spotting;
  let spotting = false, spotMag = SP.zoom.low;
  const spotAim = { up: 0, right: 0 };
  const spotPower = Math.log(SP.fovFtAt1000.low / SP.fovFtAt1000.high) / Math.log(SP.zoom.high / SP.zoom.low);
  const spotFovMoa = (m) => (SP.fovFtAt1000.low * Math.pow(m / SP.zoom.low, -spotPower) * 12) / E.inchesPerMoa(1000);
  // range-day-twenty-eight: in the match, a sight that does not magnify (iron sights, the red dots, the SeeAll) keeps the walking
  // field of view when the gun comes up: Dan, 9 Dec 2026, on his phone, "suddenly the view zooms compared to where I was running …
  // I'm doing this shit with iron fucking sights". Only the magnifier (or a scope) narrows the view there. The firing line's views
  // are the sight's own, as before.
  const matchWide = () => MATCH && !spotting && !magnifierIn() && sight.kind !== 'scope' && !(sight.zoom && sight.zoom.low > 1);
  // range-day-thirty-one: the firing line's wide view (Dan, 11 Dec 2026: "a firing line view sitting at the rifle — head centered above
  // it, not yet leaning into a cheek weld looking through the sight — akin to the pre-steady match view, with a wide view of the range
  // and the ability to look around"). The line opens in it: the eyes' own field (the match's walking field, viewDeg), no sight, looked
  // around by drag, tilt or the right stick. A tap on Steady (or the left trigger) gets down behind the sight, onto the target nearest
  // the eyes' line and pointing where they looked; a short tap on Steady behind the sight lifts the cheek off the stock, the rifle still in
  // the shoulder and the eyes where the sight pointed. Held, Steady steadies as it always has. The through-sight view does not change. `look` is where the eyes point, in the
  // same frame as the hold (minutes of angle from the chosen target's centre). An address with view=sight opens behind the sight.
  const LINE_STAGE = MATCH_COURSE ? MM.stageOf(d.courses[MATCH_COURSE], d.look, d.physics) : null;
  const WIDE = !MATCH && !PLAYBACK && Boolean(LINE_STAGE);
  let wide = WIDE && q.view !== 'sight';
  // range-day-thirty-one (Dan, 12 Dec: "this position, and then one with the rifle vertical as though I'm leaning in to shoulder it
  // but not yet cheek welding, and then cheek welded through sight"): the wide view has two stages, the head up over the gun on the
  // bench, then leaning in with the gun in the shoulder (still the eyes' wide field, no sight); a tap on Steady takes each step down.
  let leaning = false;
  const look = { up: 0, right: 0 };
  let lookBase = { up: 0, right: 0 };
  const lineWide = () => wide && !spotting;
  const fovMoa = () => (spotting ? spotFovMoa(spotMag) : lineWide() ? LINE_STAGE.viewDeg * 60 : magnifierIn() ? (magnifier.fovFtAt100.high * 12) / E.inchesPerMoa(100) : matchWide() ? STAGE.viewDeg * 60 : RD.fovMoa(sight, mag));
  const viewMag = () => (spotting ? spotMag : lineWide() ? 1 : magnifierIn() ? magnifier.magnification : mag);
  // Pixels per MOA. On the line the views are a few degrees wide, where the picture is even across. The match's 70 degrees is not:
  // there the figure is the perspective's at the middle of the view (the scene's camera and the plain picture's projection), so the
  // sight, the strikes and the dust sit on the world they are drawn over.
  const pxPerMoa = () => (MATCH || lineWide() ? (view.size / 2 / Math.tan((fovMoa() / 60) * (Math.PI / 360))) * (Math.PI / 10800) : view.size / fovMoa());
  // Where the reticle points right now: the hold, the wander, the breathing
  // and the recoil. The view is drawn from this and the shot is fired from
  // this, the same state, so the bullet goes where the sight showed.
  const center = () => (spotting ? { up: spotAim.up, right: spotAim.right } : lineWide() ? { up: look.up, right: look.right } : { up: hold.up + wander.up + wander.breath + recoil.up, right: hold.right + wander.right + recoil.right });
  const toScreen = (rightMoa, upMoa) => { const c = center(), k = pxPerMoa(), o = aimOnScreen(); return [o[0] + (rightMoa - c.right) * k, o[1] - (upMoa - c.up) * k]; };

  // --- the aim's wander: slow, small, worse after a shot, calmer when held steady ----------
  function stepWander(dt) {
    const since = now - lastShotAt;
    const amp = 0.35 * (steady ? 0.35 : 1) * (1 + 3 * Math.exp(-Math.max(0, since) / 2.5)) * (sight.aimWanderFactor || 1);
    const tau = 1.2;
    for (const [v, x] of [['vu', 'up'], ['vr', 'right']]) {
      wander[v] += (-wander[v] / tau) * dt + amp * Math.sqrt(dt) * E.gaussian() * 0.9;
      wander[x] += wander[v] * dt * 0.6 - (wander[x] / 3) * dt; // pulled back toward the hold; rested, about 0.23 MOA either way
    }
    const breathe = steady ? 0 : 0.25 * Math.sin((2 * Math.PI * now) / 4.2);
    wander.breath = breathe;
    const k = Math.exp(-dt / (0.22 * RD.recoilOf(d, rifleId, loadId)));
    recoil.up *= k; recoil.right *= k;
  }

  // --- drawing -------------------------------------------------------------------------
  const ridge = Array.from({ length: 64 }, () => terrainRand());
  const far = Array.from({ length: 40 }, () => terrainRand());
  // The real sizes of the berms, boards and brush (data/physics.json, scenery).
  const S = d.physics.scenery;
  // Brush: each bush stands at its own distance on the ground, a few feet
  // tall, so it shrinks with distance by the same scale as the plates.
  const farYards = plates[plates.length - 1].yards;
  const brush = Array.from({ length: 220 }, () => {
    const yards = S.brushNearestYd + Math.sqrt(terrainRand()) * (farYards + 300);
    return { yards, sideMoa: (terrainRand() - 0.5) * 2 * toMoa(Math.atan2(40 + yards * 0.25, yards)), ft: S.brushHeightFt.low + terrainRand() * (S.brushHeightFt.high - S.brushHeightFt.low), ph: terrainRand() * 6.3, lift: terrainRand() * 0.6 };
  }).sort((a, b) => b.yards - a.yards);
  const profile = (arr, azMoa, amp, wavelength) => { const i = (azMoa / wavelength) % arr.length; const a = Math.floor(((i % arr.length) + arr.length) % arr.length), b = (a + 1) % arr.length; const f = ((i % 1) + 1) % 1; return (arr[a] * (1 - f) + arr[b] * f) * amp; };
  const crossMph = () => RD.crosswindMph(weather.wind[Math.min(2, Math.floor((plate().yards / course.steelTo) * 3))]);
  // The sideways angle of the aimed plate, so the scene's own azimuths (from straight downrange) line up with the view.
  const azOf = (sideMoa) => sideMoa - toMoa(sideAngle(plate()));
  const drawnPaper = {}; // the plain drawing's last frame: each sheet's centre on the canvas
  let drawnStrikes = []; // range-day-fourteen, at playback: where the plain drawing put each landed shot's mark, hole or dust this frame (the tests read it)
  // The holes shown on a paper, as the drawing takes them.
  const load = d.loads[loadId];
  const holesOf = (t) => (MATCH ? runHoles(t) : RD.paperHoles(day, t)).map((s) => ({ upIn: s.upIn, rightIn: s.rightIn, holeIn: RD.holeIn(load), burstIn: RD.burstIn(load, P), seed: RD.hash(`${day.id}:${s.n}`) }));

  // --- the picture: Full, Light or Plain ---------------------------------------------------------
  // Full and Light are the 3D scene (public/scene.min.js) on the surveyed
  // ground, drawn in the canvas under this one at exactly this view's
  // angular scale; Plain is the drawing below. The setting lives on the
  // device; the first visit picks Full or Light by counting frames; a
  // browser that cannot draw 3D, or a scene that fails, shows Plain and
  // says so. Under every picture the same plate data goes to the engine.
  const sceneCanvas = $('scene');
  let scene = null, picture = RD.getPicture(), sceneLoading = false, measuring = null, sceneFailed = false;
  const sceneOn = () => Boolean(scene);
  const pictureNote = (text) => { $('picture-note').textContent = text; $('picture-note').hidden = !text; };
  const canScene = Boolean(d.terrain && d.terrain[courseId] && course.firing && course.pictureReady === true && d.look);
  function fitScene() { const dpr = Math.min(window.devicePixelRatio || 1, 2); sceneCanvas.style.width = `${view.size}px`; sceneCanvas.style.height = `${view.size}px`; if (scene) scene.resize(view.size, dpr); }
  const loadSceneScript = () => new Promise((resolve, reject) => { if (window.RangeDayScene) return resolve(); const el = document.createElement('script'); el.src = '/scene.min.js'; el.onload = resolve; el.onerror = () => reject(new Error('the picture\'s script did not load')); document.head.appendChild(el); });
  async function startScene(quality) {
    if (!canScene) { showPlain('This course has no full picture yet; showing the plain one.'); return; }
    sceneLoading = true;
    try {
      await loadSceneScript();
      if (!window.RangeDayScene.canDraw()) throw new Error('no 3D context');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // range-day-twenty-seven: the match's picture is built in the stage's frame (its targets where the stage puts them, its walls), and the eye walks in it
      const sceneCourse = MATCH ? { ...course, plates: steelTargets.map(fixedOnStage), papers: paperTargets.map(fixedOnStage), walls: STAGE.walls, wallHeightFt: STAGE.wallHeightFt, wallThickYd: STAGE.wallThickYd } : { ...course, plates: steelTargets, papers: paperTargets };
      const next = await window.RangeDayScene.create({ canvas: sceneCanvas, size: view.size, dpr, course: sceneCourse, nearM: MATCH ? 0.05 : undefined, eyeFt: course.eyeHeightFt, paintPaper: MATCH ? (g, wPx, hPx, t, holes) => paintStagePaper(g, wPx, hPx, t, holes) : (g, wPx, hPx, t, holes) => RD.drawPaper(g, wPx / 2, hPx / 2, wPx / t.widthIn, t.widthIn, t.heightIn, holes, P), terrain: d.terrain[courseId], surfaces: d.terrain.surfaces, look: d.look, physics: d.physics, weather, month: day.month, timeOfDay: day.timeOfDay, quality });
      if (scene) scene.dispose();
      scene = next;
      // the day's marks on the steel and holes in the paper, as they stand: the picture is new, the day is not
      if (!MATCH) for (const t of steelTargets) for (const m of RD.steelMarks(day, t)) scene.strike(t.steelIx, m.upIn, m.rightIn, true);
      for (const t of paperTargets) scene.setPaper(t.paperIx, holesOf(t));
      if (MATCH) for (const t of steelTargets) if (run.fallen.has(t.st.id)) scene.fall(t.steelIx, true);
      sceneCanvas.hidden = false; canvas.parentElement.classList.add('scene-on');
      pictureNote('');
    } catch (e) {
      sceneFailed = true;
      showPlain('This device could not draw the full picture; showing the plain one.');
      if (window.Sentry && window.Sentry.captureException) try { window.Sentry.captureException(e); } catch {}
    }
    sceneLoading = false;
  }
  function showPlain(note) {
    if (scene) { scene.dispose(); scene = null; }
    sceneCanvas.hidden = true; canvas.parentElement.classList.remove('scene-on');
    pictureNote(note || '');
  }
  // The first visit: draw Full for two seconds, count the frames, keep Full or fall back to Light; the choice is kept on the device.
  function choosePicture() {
    const F = d.look && d.look.firstVisit;
    if (picture === 'plain' || !canScene) { showPlain(''); $('picture').value = picture || 'plain'; return; }
    if (picture) { $('picture').value = picture; startScene(picture); return; }
    $('picture').value = 'full';
    startScene('full').then(() => { if (scene) measuring = { until: now + F.measureS, frames: 0, start: now }; });
  }
  function measured() {
    const F = d.look.firstVisit;
    const fps = measuring.frames / Math.max(0.5, now - measuring.start);
    measuring = null;
    picture = fps < F.minFps ? 'light' : 'full';
    if (!RD.setPicture(picture)) pictureNote('The picture setting is not saved on this device (the browser refused its storage).');
    $('picture').value = picture;
    if (picture === 'light') startScene('light');
  }
  $('picture').addEventListener('change', (e) => {
    picture = e.target.value; measuring = null;
    if (!RD.setPicture(picture)) pictureNote('The picture setting is not saved on this device (the browser refused its storage).');
    if (picture === 'plain') showPlain(''); else startScene(picture);
  });
  if (RD.pictureReadFailed()) pictureNote('The picture setting could not be read on this device (the browser refused its storage); the plain picture is shown.');
  // The 3D view: the sight's own aim, as absolute angles from the line of fire.
  function syncScene() {
    if (!scene) return;
    // range-day-thirty-eight: the gun carried at ready in both hands, a lit 3D model, while walking; with the gun up the sight picture
    if (MATCH && scene.carried) scene.carried({ gunId: rifleId, kind: rifle.kind === 'pistol' ? 'pistol' : 'rifle', drawing: rifle.drawing, sight, sightId, visible: !mounted, pace: movePace });
    if (MATCH) { const v = matchView(); scene.setEye({ xYd: player.x, yYd: player.y, headingDeg: v.heading }); scene.setView({ yawDeg: v.yawDeg, pitchDeg: v.pitchDeg, fovDeg: v.fovDeg, glass: mounted && (spotting || sight.kind === 'scope' || magnifierIn()), windMph: crossMph() }); return; }
    for (const t of movers) { const m = MV.at(t.mover, now); if (scene.moveSteel) scene.moveSteel(t.steelIx, t.lateralYd + m.offYd, m.riseFt); }
    // range-day-thirty-one (Dan, 12 Dec: "I want the rifle to be visible on the table in front of me"): the gun in hand lies on the bench while the head is up
    if (scene.benchGun) scene.benchGun({ kind: rifle.kind === 'pistol' ? 'pistol' : 'rifle', barrelIn: rifle.barrelIn, scope: sight.kind === 'scope' || sight.kind === 'prism', visible: lineWide(), shoulder: leaning, drawing: rifle.drawing, sight, sightUpIn: rifle.sightHeightIn[sightId] }); // range-day-thirty-five: a rifle drawn from its record
    const c = center(), a = plate();
    scene.setView({ yawDeg: (toMoa(sideAngle(a)) + c.right) / 60, pitchDeg: (toMoa(losAngle(a)) + c.up) / 60, fovDeg: fovMoa() / 60, glass: !lineWide() && (spotting || sight.kind === 'scope' || magnifierIn()), windMph: crossMph() });
  }

  function draw() {
    if (MATCH) { drawMatch(); return; }
    const { g, size } = view;
    // range-day-nineteen, Dan's phone: the view's drawing surface holds size x the screen's pixel ratio pixels, and the scale that
    // maps the drawing onto it was set once (RD.fitCanvas). A phone browser can reset a 2D canvas under memory pressure (the 3D
    // picture beside it uses much), which drops the scale: every frame after drew at half size into the top-left corner until a
    // resize. Each frame now sets the scale from the surface itself, so a reset mends on the next frame.
    const scale = canvas.width / size;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    drawnStrikes = [];
    const k = pxPerMoa();
    const c = center();
    g.save();
    if (sceneOn()) {
      // The scene below draws the ground, the sky, the plates and the brush at this same scale; this canvas draws only what moves on top of it.
      // A scene that fails in a frame (a lost 3D context, a thrown shader) falls to the plain picture, with the one line, and this frame draws plain.
      let drawn = false;
      try { syncScene(); scene.render(now); drawn = true; } catch (e) {
        sceneFailed = true; measuring = null;
        showPlain('This device could not draw the full picture; showing the plain one.');
        if (window.Sentry && window.Sentry.captureException) try { window.Sentry.captureException(e); } catch {}
      }
      if (drawn) {
        g.clearRect(0, 0, size, size);
        if (measuring) { measuring.frames++; if (now >= measuring.until) measured(); }
        drawDust(g, size, k);
        if (PLAYBACK) drawTrace(g, size);
        if (flash > 0) { g.fillStyle = `rgba(255, 230, 180, ${flash})`; g.fillRect(0, 0, size, size); }
        g.restore();
        if (!lineWide()) drawSight(g, size, k);
        return;
      }
    }
    // sky
    const sky = g.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, '#9fc2e6'); sky.addColorStop(1, '#e7e3d2');
    g.fillStyle = sky; g.fillRect(0, 0, size, size);
    // far hills: a pale ridge well above the last plates
    const farTop = groundUpMoa(farYards * 1.6);
    g.fillStyle = mix([158, 146, 118], HAZE, 0.55);
    g.beginPath(); g.moveTo(0, size);
    for (let x = 0; x <= size; x += 8) { const az = c.right + (x - size / 2) / k; const up = farTop + 40 + profile(far, az + 4000, 110, 90); g.lineTo(x, size / 2 - (up - c.up) * k); }
    g.lineTo(size, size); g.closePath(); g.fill();
    // the ground, in bands from far to near: each band's top edge is the
    // ground's angle at that distance, paler and hazier the farther it is
    const bands = [];
    for (let y = farYards * 1.6; y >= 40; y -= y > 400 ? 50 : 25) bands.push(y);
    for (const y of bands) {
      const up = groundUpMoa(y);
      const amp = (S.groundRoughnessFt * 12) / inchPerMoa(y); // the ground's unevenness, at that distance
      const base = y > 150 ? [176, 138, 90] : [150, 114, 70];
      g.fillStyle = mix(base, HAZE, hazeOf(y));
      g.beginPath(); g.moveTo(0, size);
      for (let x = 0; x <= size; x += 6) { const az = c.right + (x - size / 2) / k; g.lineTo(x, size / 2 - (up + profile(ridge, az * (y / 300) + y, amp, 40) - c.up) * k); }
      g.lineTo(size, size); g.closePath(); g.fill();
    }
    const wind = crossMph();
    // each plate's bare dirt berm, behind the plate, at its own distance
    steelTargets.forEach((p) => {
      if (p.mover) return; // range-day-thirty-one: a mover runs on its track, with no berm of its own
      const at = plateAt(p), ipm = inchPerMoa(p.yards), m = plateMoa(p);
      const bermW = (S.bermWidthFt * 12) / ipm, bermH = (S.bermHeightFt * 12) / ipm;
      const foot = at.up - m.h / 2 - m.h * S.postHeightShareOfPlate; // the post's foot, where the plate's ground is
      const [x, y] = toScreen(at.right, foot);
      g.fillStyle = mix([128, 96, 62], HAZE, hazeOf(p.yards));
      g.beginPath(); g.ellipse(x, y + bermH * k * 0.15, Math.max(2, (bermW / 2) * k), Math.max(1, bermH * k), 0, Math.PI, 0); g.fill();
    });
    // brush: dark dabs standing on the ground at their distance, swaying with the wind
    for (const b of brush) {
      const sway = Math.sin(now * (1.5 + b.ft * 0.3) + b.ph) * wind * 0.004 * (300 / b.yards);
      const hMoa = (b.ft * 12) / inchPerMoa(b.yards);
      const [x, y] = toScreen(azOf(b.sideMoa) + sway, groundUpMoa(b.yards) + hMoa * (0.5 + b.lift));
      if (x < -20 || x > size + 20 || y < -20 || y > size + 20) continue;
      const r = Math.max(0.6, hMoa * k * 0.5);
      g.fillStyle = mix([79, 90, 47], HAZE, hazeOf(b.yards)); g.beginPath(); g.ellipse(x, y, r * 1.1, r * 0.8, 0, 0, 7); g.fill();
    }
    // the plates on their posts, each at its real angular size, with a yardage board beside each
    steelTargets.forEach((p) => {
      const at = posOf(p), m = plateMoa(p), ipm = inchPerMoa(p.yards), haze = hazeOf(p.yards);
      const [x, y] = toScreen(at.right, at.up);
      if (p.mover) {
        // range-day-thirty-one: the mover's track, a dark line along its length at the plate's top, and the plate hung under it
        const c0 = plateAt(p), half = p.trackFt / 6, ends = [-half, half].map((o) => ({ right: c0.right + toMoa(Math.atan2(p.lateralYd + o, p.yards) - Math.atan2(p.lateralYd, p.yards)), up: c0.up + toMoa(Math.atan2(p.riseFt + p.mover.slope * o, p.yards * 3) - Math.atan2(p.riseFt, p.yards * 3)) + m.h / 2 }));
        const [ax, ay] = toScreen(ends[0].right, ends[0].up), [bx2, by2] = toScreen(ends[1].right, ends[1].up);
        g.strokeStyle = mix([60, 52, 44], HAZE, haze); g.lineWidth = Math.max(1, Math.min(3, (2 / ipm) * k)); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx2, by2); g.stroke();
        const w = Math.max(1, m.w * k), h = Math.max(1, m.h * k);
        g.fillStyle = mix(p === target ? [217, 214, 207] : [185, 181, 173], HAZE, haze); g.fillRect(x - w / 2, y - h / 2, w, h);
        g.strokeStyle = mix([58, 58, 58], HAZE, haze); g.lineWidth = Math.min(1.5, w * 0.05); g.strokeRect(x - w / 2, y - h / 2, w, h);
        for (const mk of RD.steelMarks(day, p)) { const [mx, my] = toScreen(at.right + mk.rightIn / ipm, at.up + mk.upIn / ipm); g.fillStyle = '#f3f1ea'; g.beginPath(); g.arc(mx, my, Math.max(1, 0.5 * k / 1.047), 0, 7); g.fill(); }
        return;
      }
      const w = Math.max(1, m.w * k), h = Math.max(1, m.h * k);
      g.fillStyle = mix([90, 74, 58], HAZE, haze); g.fillRect(x - Math.max(0.5, w * 0.06), y + h / 2, Math.max(1, w * 0.12), h * S.postHeightShareOfPlate);
      g.fillStyle = mix(p === target ? [217, 214, 207] : [185, 181, 173], HAZE, haze); g.fillRect(x - w / 2, y - h / 2, w, h);
      g.strokeStyle = mix([58, 58, 58], HAZE, haze); g.lineWidth = Math.min(1.5, w * 0.05); g.strokeRect(x - w / 2, y - h / 2, w, h);
      // the yardage board, at its real size, beside the plate
      const bw = (S.boardWidthIn / ipm) * k, bh = (S.boardHeightIn / ipm) * k;
      const [bx, by] = toScreen(at.right + m.w / 2 + S.boardRightOfPlateIn / ipm, at.up - m.h / 2 - m.h * S.postHeightShareOfPlate + (S.boardAboveGroundIn + S.boardHeightIn / 2) / ipm);
      g.fillStyle = mix([245, 242, 232], HAZE, haze); g.fillRect(bx, by - bh / 2, bw, bh);
      g.strokeStyle = mix([40, 40, 40], HAZE, haze); g.lineWidth = Math.min(1, bw * 0.03); g.strokeRect(bx, by - bh / 2, bw, bh);
      if (bh >= 7) { g.fillStyle = mix([20, 20, 20], HAZE, haze); g.font = `bold ${bh * 0.72}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(p.yards), bx + bw / 2, by + bh * 0.04); }
      for (const mk of RD.steelMarks(day, p)) { const [mx, my] = toScreen(at.right + mk.rightIn / ipm, at.up + mk.upIn / ipm); g.fillStyle = '#f3f1ea'; g.beginPath(); g.arc(mx, my, Math.max(1, 0.5 * k / 1.047), 0, 7); g.fill(); if (PLAYBACK) drawnStrikes.push({ n: mk.n, kind: 'mark', x: mx, y: my }); }
    });
    // the paper (range-day-ten): each sheet on its white board, the board on two dark posts down to its ground, the sheet drawn by
    // the one paper drawing (game.js, drawPaper) with the day's holes, at the view's scale
    paperTargets.forEach((p) => {
      const at = plateAt(p), ipm = inchPerMoa(p.yards), ppi = k / ipm, haze = hazeOf(p.yards);
      const T = d.look.things;
      const footUp = at.up - (P.sheetCentreAboveBoardFootIn / ipm); // the board's foot, MOA
      const groundUp = footUp - ((P.boardFootAboveGroundM + (p.onMoundM || 0)) / 0.0254) / ipm;
      const [bx, bFoot] = toScreen(at.right, footUp);
      const [, gy] = toScreen(at.right, groundUp);
      const bw = T.boardWidthIn * ppi, bh = T.boardHeightIn * ppi;
      if (bx < -bw || bx > size + bw) return;
      g.fillStyle = mix([74, 63, 54], HAZE, haze);
      for (const sx of [-0.35, 0.35]) g.fillRect(bx + sx * bw - Math.max(0.5, ppi), bFoot, Math.max(1, 2 * ppi), Math.max(1, gy - bFoot));
      g.fillStyle = mix([238, 234, 222], HAZE, haze); g.fillRect(bx - bw / 2, bFoot - bh, bw, bh);
      const [sx, sy] = toScreen(at.right, at.up);
      RD.drawPaper(g, sx, sy, ppi, p.widthIn, p.heightIn, holesOf(p), P);
      if (PLAYBACK) for (const h of RD.paperHoles(day, p)) drawnStrikes.push({ n: h.n, kind: 'hole', x: sx + h.rightIn * ppi, y: sy - h.upIn * ppi });
      drawnPaper[p.key] = { x: sx, y: sy, aimRight: c.right, aimUp: c.up, pxPerMoa: k, size }; // where this frame drew the sheet's centre, and the aim it drew from (the tests compare it with the angles)
    });
    drawDust(g, size, k);
    if (PLAYBACK) drawTrace(g, size);
    // heat shimmer leaning with the wind (seen through magnification)
    if (viewMag() >= 2.5) {
      g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) {
        const y0 = size * 0.45 + i * (size * 0.04);
        g.beginPath();
        for (let x = 0; x <= size; x += 10) { const yy = y0 + Math.sin(x / 18 + now * 6 + i) * 2.2 + (x - size / 2) * (-wind * 0.006); g.lineTo(x, yy); }
        g.stroke();
      }
    }
    // muzzle flash and blur right after a shot
    if (flash > 0) { g.fillStyle = `rgba(255, 230, 180, ${flash})`; g.fillRect(0, 0, size, size); }
    g.restore();
    if (!lineWide()) drawSight(g, size, k);
  }

  function drawDust(g, size, k) {
    // dust from misses: a puff of the data's size in feet (data/physics.json,
    // dust), drawn through the same scale as the plate at this distance, so
    // it is the same puff at every zoom and through every sight: it grows
    // from startFt to endFt across over lifeS seconds, rises riseFt, drifts
    // with the wind and thins away.
    const D = d.physics.dust;
    const wind = crossMph();
    for (const p of dust) {
      const age = now - p.bornAt;
      const off = p.t ? plateAt(p.t) : { up: 0, right: 0 }; // where the dust's target stands from the one aimed at now
      if (age > D.lifeS) continue;
      const f = age / D.lifeS;
      const ipm = inchPerMoa(p.yards);
      const widthMoa = ((D.startFt + (D.endFt - D.startFt) * f) * 12) / ipm;
      const riseMoa = (D.riseFt * 12 * f) / ipm;
      const drift = (D.driftFraction * wind * 1.4667 * age) / (p.yards * 3) * 3438; // ft/s × s over the distance, in MOA
      const alpha = Math.max(0, 0.85 * (1 - f) * (1 - f * 0.3));
      if (PLAYBACK && p.n != null) { const [bx, by] = toScreen(off.right + p.rightMoa, off.up + p.upMoa); drawnStrikes.push({ n: p.n, kind: 'dust', x: bx, y: by }); }
      for (let j = 0; j < 9; j++) {
        const jr = (((j * 37) % 11) / 11 - 0.5) * (0.5 + 0.5 * f), ju = (((j * 53) % 7) / 7) * 0.6 - 0.15;
        const [x, y] = toScreen(off.right + p.rightMoa + jr * widthMoa + drift, off.up + p.upMoa + riseMoa + ju * widthMoa * 0.7);
        const r = Math.max(1.5, widthMoa * k * (0.18 + 0.08 * ((j * 29) % 5) / 5));
        const puff = g.createRadialGradient(x, y, 0, x, y, r);
        puff.addColorStop(0, `rgba(222, 200, 160, ${alpha})`); puff.addColorStop(1, 'rgba(222, 200, 160, 0)');
        g.fillStyle = puff; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
  }

  // Every sight picture is a drawing of angles: a mark, a dot or a post is
  // so many MOA wide at the view's scale (k pixels per MOA), nothing more.
  // The bullet still flies through the engine from the sight's setting.
  function drawSight(g, size, k, cx = size / 2, cy = size / 2) {
    if (MATCH && matchWide()) return drawGunUp(g, size, k, cx, cy);
    if (!spotting && sight.kind === 'dot') return drawDot(g, size, k, cx, cy);
    if (spotting || sight.kind === 'scope') {
      // the tube: black outside the circle
      g.save(); g.beginPath(); g.rect(0, 0, size, size); g.arc(cx, cy, cx - 4, 0, Math.PI * 2, true); g.fillStyle = '#050505'; g.fill('evenodd'); g.restore();
      const tube = g.createRadialGradient(cx, cy, (cx - 4) * 0.93, cx, cy, cx - 4);
      tube.addColorStop(0, 'rgba(0,0,0,0)'); tube.addColorStop(1, 'rgba(0,0,0,0.6)');
      g.fillStyle = tube; g.beginPath(); g.arc(cx, cy, cx - 4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, cx - 4, 0, Math.PI * 2); g.stroke();
      if (spotting) return; // the spotting scope has no reticle
      if (sight.reticle && sight.reticle.kind === 'mil-dot') return drawMilDot(g, size, k, cx, cy);
      if (sight.reticle && (sight.reticle.marksMoaBelowZero || MARKED.includes(sight.reticle.kind))) return drawReticle(g, size, k, cx, cy);
      if (sight.reticle && sight.reticle.kind === 'crosshair') return drawCrosshair(g, size, k, cx, cy);
      return;
    }
    if (sight.kind === 'seeall') return drawSeeAll(g, size, k, cx, cy);
    if (sight.apertureMoa > 0) return drawRingAndPost(g, size, k, cx, cy);
    // range-day-thirty-two (Dan, 13 Dec 2026: the firing line's pistol irons "cartoonishly out of proportion"; he likes the match's
    // Jericho): a pistol's irons on the line are the match's gun-up drawing, one drawing for both views. The slide's back with its
    // dovetailed rear blade, the post standing in the notch only as tall as a real post shows, the hands below and the world round
    // the gun, in place of a rear slab to the foot of the view and a post the view's full height. The aim point is the view's
    // centre as before, and every width is still the data's minutes of angle at the line's scale (k), so no shot moves.
    if (sight.pistol) return drawPistolUp(g, size, k, cx, cy);
    return drawNotchAndPost(g, size, k, cx, cy);
  }

  // The front sight, sharper than the rear, its top at the center, one face in the sun and one in shade (range-day-twelve: one
  // drawing for every iron sight's front). A flat post is frontPostMoa wide; a ball (frontBead) is a round ball frontPostMoa across
  // on a stem stemWidthMoa wide, the ball's top at the center; a glowing stripe (frontStripeMoa wide, frontStripeTopMoa under the
  // post's top) is a plain bright bar down the post; guards (frontEars) stand either side at their own gap and width, their tops
  // topAboveMoa above the post's. All are the data's minutes of angle at the view's scale (k pixels per MOA).
  function drawFront(g, size, k, cx, cy) {
    const postW = sight.frontPostMoa * k;
    const lit = sunOnRight();
    g.save();
    if ('filter' in g) g.filter = `blur(${(size * 0.0016).toFixed(2)}px)`;
    const faces = (x, w, y0) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, lit ? '#0b0b0b' : '#30302d'); gr.addColorStop(0.5, '#141413'); gr.addColorStop(1, lit ? '#30302d' : '#0b0b0b'); g.fillStyle = gr; g.fillRect(x, y0, w, size); };
    if (sight.frontEars) {
      const e = sight.frontEars, gap = e.gapMoa * k, w = e.widthMoa * k, top = cy - e.topAboveMoa * k;
      faces(cx - gap / 2 - w, w, top); faces(cx + gap / 2, w, top);
    }
    if (sight.frontHood) {
      // a round hood (range-day-twelve-b: the Troy's HK-style front), centred on the post's tip, its inside diameter and wall the data's
      const h = sight.frontHood, wall = h.wallMoa * k, rIn = (h.innerMoa * k) / 2;
      g.strokeStyle = '#161615'; g.lineWidth = wall; g.beginPath(); g.arc(cx, cy, rIn + wall / 2, 0, Math.PI * 2); g.stroke();
    }
    if (sight.frontBead) {
      const stemW = sight.stemWidthMoa * k;
      faces(cx - stemW / 2, stemW, cy + postW * 0.45);
      const bg = g.createRadialGradient(cx - postW * 0.2 * (lit ? -1 : 1), cy + postW * 0.4, 0, cx, cy + postW / 2, postW / 2);
      bg.addColorStop(0, '#3a3a36'); bg.addColorStop(1, '#0d0d0d');
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy + postW / 2, postW / 2, 0, Math.PI * 2); g.fill();
    } else {
      faces(cx - postW / 2, postW, cy);
      g.fillStyle = 'rgba(150,150,145,0.5)'; g.fillRect(cx - postW / 2, cy, postW, Math.max(0.6, size * 0.0015));
      if (sight.frontStripeMoa) { const sw = sight.frontStripeMoa * k; g.fillStyle = 'rgb(200, 236, 190)'; g.fillRect(cx - sw / 2, cy + sight.frontStripeTopMoa * k, sw, size); }
      // a pistol's front dot (white paint, or the XD-S's red fiber), just under the post's top, level with the rear dots
      if (sight.whiteDotMoa) { g.fillStyle = sight.frontDotColor === 'red' ? 'rgb(235, 60, 45)' : 'rgb(236, 234, 226)'; g.beginPath(); g.arc(cx, cy + sight.notchDepthMoa * k * 0.5, Math.min(postW * 0.42, (sight.whiteDotMoa * k) / 2), 0, Math.PI * 2); g.fill(); }
    }
    g.restore();
  }

  // The SeeAll Open Sight (range-day-twelve): no post and no ring. Its glowing block fills the lower half of the view, seen through
  // the sight's lens; a black line runs along the block's top edge, and a black triangle stands across that line, its tip at the
  // center: the tip is the aim point. The triangle's width and height, the line's place under the tip and the block's width are the
  // data's minutes of angle at the view's scale. Above the line the world is seen unmagnified, as through no sight at all.
  function drawSeeAll(g, size, k, cx, cy) {
    const r = sight.reticle;
    const lineY = cy + r.lineBelowTipMoa * k, fieldW = r.fieldWidthMoa * k;
    const halfW = (r.triangleWidthMoa * k) / 2, baseY = cy + r.triangleHeightMoa * k;
    // the sight's dark body around the block, near the eye: soft
    g.save();
    if ('filter' in g) g.filter = `blur(${(size * 0.006).toFixed(1)}px)`;
    g.fillStyle = '#121212'; g.fillRect(cx - fieldW * 0.62, lineY - 2, fieldW * 1.24, size);
    g.restore();
    // the block's glow: brightest along its top edge, where the light gathers
    const glow = g.createLinearGradient(0, lineY, 0, size);
    glow.addColorStop(0, 'rgb(150, 245, 90)'); glow.addColorStop(0.25, 'rgb(70, 190, 50)'); glow.addColorStop(1, 'rgb(30, 110, 30)');
    g.fillStyle = glow; g.fillRect(cx - fieldW / 2, lineY, fieldW, size - lineY);
    // the line along the top edge, and the triangle standing across it, tip at the center
    g.fillStyle = '#0a0a0a';
    g.fillRect(cx - fieldW / 2, lineY - Math.max(0.6, 0.15 * k), fieldW, Math.max(1.2, 0.3 * k));
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + halfW, baseY); g.lineTo(cx - halfW, baseY); g.closePath(); g.fill();
  }

  // Open sights: the rear notch, soft because it is near the eye, its top
  // edge level with the center; the front post standing in the notch with
  // its top at the center, light either side of it. A bead-fronted sight
  // (the .22) has a round bead on a thinner stem. The notch's width and
  // depth, the post's width and the stem's width are the data's minutes of
  // angle at the view's scale. The
  // leaf's setting is not drawn: raising it raises the whole rear
  // sight, and the shooter re-aligns post and notch, so the picture is the
  // same and only the bore's angle changes (through the engine).
  // Which side of the front post the sun lights: the sun's side of the line of fire when the picture knows the sun; else the left.
  const sunOnRight = () => { if (!scene || !scene.sun || !course.firing) return false; const rel = ((scene.sun.azimuth - course.firing.bearingDeg) % 360 + 360) % 360; return rel < 180; };
  // range-day-thirty-two (Dan, 13 Dec 2026: fix the four notch sights, after the pistols): a rifle's rear notch sight is drawn as the
  // eye sees it from the cheek, from the sight's rearLeaf figures: the leaf with the notch cut in its top, standing on its base, the
  // base widening to the receiver or barrel at the foot of the view; the world shows beside the leaf. It is near the eye, so it is
  // soft. The front post is drawn first and the rear sight over it, so the leaf hides the post below the notch's floor, as on the
  // rifle, where before the post ran the view's full height over a rear slab filling the lower half edge to edge. The notch's top
  // and the post's top stay on the aim line and every width stays the data's minutes of angle at the view's scale.
  function drawNotchAndPost(g, size, k, cx, cy) {
    const notchW = sight.notchMoa * k, depth = sight.notchDepthMoa * k;
    const blur = size * 0.009; // the rear sight is a hand's length from the eye: well out of focus
    const L = sight.rearLeaf || { widthMoa: 1e5, heightMoa: 1e5, baseWidthMoa: 1e5, bottomWidthMoa: 1e5 };
    const lw = (L.widthMoa * k) / 2, foot = cy + L.heightMoa * k, bw = (L.baseWidthMoa * k) / 2, bot = (L.bottomWidthMoa * k) / 2;
    const far = size + blur * 3, nl = cx - notchW / 2, nr = cx + notchW / 2;
    // the front post (or ball and stem, or a post with a glowing stripe), sharp where the eye is focused: one drawing for every iron front
    drawFront(g, size, k, cx, cy);
    g.save();
    if ('filter' in g) g.filter = `blur(${blur.toFixed(1)}px)`;
    // the rear sight: the leaf's top with the notch, its sides sloping out a little to its foot, the base's rounded shoulders, and
    // out to the foot of the view
    const lf = lw * 1.08, rr = Math.min((bw - lf) * 0.6, (L.heightMoa * k) * 0.5);
    // the base's outline starts a little up the leaf's foot (under the leaf, drawn over it next), so each soft edge is drawn once
    // and the leaf's top edge keeps its place; drawn twice, a blurred edge would stand darker and higher than the steel it is
    const outline = () => {
      g.beginPath();
      g.moveTo(cx - lf, foot - 2 * blur); g.lineTo(cx + lf, foot - 2 * blur);
      g.lineTo(cx + lf, foot); g.lineTo(cx + bw - rr, foot); g.quadraticCurveTo(cx + bw, foot, cx + bw, foot + rr); g.lineTo(cx + bot, far);
      g.lineTo(cx - bot, far); g.lineTo(cx - bw, foot + rr); g.quadraticCurveTo(cx - bw, foot, cx - bw + rr, foot); g.lineTo(cx - lf, foot);
      g.closePath();
    };
    // range-day-thirty-two (Dan, 13 Dec 2026: "a little more rifle-like, not so identical to the pistols"): below the leaf a rifle
    // runs away from the eye, so its parts are drawn as long rounded bodies seen along their length, not a flat block. A sporter's
    // (rearLeaf.body "barrel in wood") barrel lies in its wooden forend, whose two top edges rise either side of the barrel low in
    // the view; an AK's (body "dust cover") ribbed cover runs down the middle. These are drawing shapes, not measured parts.
    if (L.body === 'barrel in wood') {
      const woodTop = foot + (far - foot) * 0.18;
      g.beginPath(); g.moveTo(cx - bot * 0.9, woodTop + (far - woodTop) * 0.12); g.quadraticCurveTo(cx - bot * 1.6, woodTop + (far - woodTop) * 0.25, cx - size, far);
      g.lineTo(cx + size, far); g.quadraticCurveTo(cx + bot * 1.6, woodTop + (far - woodTop) * 0.25, cx + bot * 0.9, woodTop + (far - woodTop) * 0.12);
      g.quadraticCurveTo(cx, woodTop - (far - woodTop) * 0.05, cx - bot * 0.9, woodTop + (far - woodTop) * 0.12); g.closePath();
      g.fillStyle = vGrad(g, woodTop, far, ['#7a5030', '#563520', '#2e1c0f']); g.fill();
      // the forend's rounded top edges catch the sky
      g.strokeStyle = 'rgba(214,170,120,0.35)'; g.lineWidth = Math.max(1, blur * 0.5); g.stroke();
    }
    // the base and the receiver (or barrel): dark steel, its top seen a little from above, so lighter where the sky reaches it
    outline(); g.fillStyle = vGrad(g, foot, far, ['#3a3c3e', '#252627', '#151514', '#0e0e0d']); g.fill();
    // rounded across: its crown down the middle catches the sky, its sides fall away into shade
    g.save(); outline(); g.clip();
    g.fillStyle = hGrad(g, cx - bot, cx + bot, ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.1)', 'rgba(150,156,162,0.16)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.45)']);
    g.fillRect(cx - bot, foot, 2 * bot, far - foot);
    const along = (f, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx + f * bw, foot); g.lineTo(cx + f * bot, far); g.stroke(); };
    if (L.body === 'dust cover') {
      // the cover's stamped ribs, running from the rear sight base toward the eye: a dark groove with a lit edge beside it
      for (const f of [-0.42, 0.42]) { along(f, Math.max(1, blur * 0.5), 'rgba(0,0,0,0.5)'); along(f + 0.05 * Math.sign(f), Math.max(1, blur * 0.3), 'rgba(150,156,162,0.22)'); }
      // where the rear sight base ends and the cover begins
      const seam = foot + (far - foot) * 0.22; g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(cx - bot, seam, 2 * bot, Math.max(1, blur * 0.4));
    } else {
      // the barrel's lit crown
      along(0, Math.max(1, blur * 0.6), 'rgba(160,166,172,0.18)');
    }
    g.restore();
    // the leaf over it: its rear face in shade, a little lighter toward its top edge
    g.beginPath();
    g.moveTo(cx - lw, cy); g.lineTo(nl, cy); g.lineTo(nl, cy + depth); g.lineTo(nr, cy + depth); g.lineTo(nr, cy); g.lineTo(cx + lw, cy);
    g.lineTo(cx + lf, foot); g.lineTo(cx - lf, foot); g.closePath();
    g.fillStyle = vGrad(g, cy, foot, ['#2a2c2e', '#1a1a19', '#121211']); g.fill();
    // the leaf's top edge and the base's shoulders catch the sky: thin paler lines along them; a shadow line where the leaf meets the base
    g.fillStyle = 'rgba(130,138,146,0.4)';
    g.fillRect(cx - lw, cy, nl - (cx - lw), blur * 0.6); g.fillRect(nr, cy, cx + lw - nr, blur * 0.6);
    g.fillStyle = 'rgba(130,138,146,0.3)';
    g.fillRect(cx - bw + rr, foot, bw - rr - lf, blur * 0.5); g.fillRect(cx + lf, foot, bw - rr - lf, blur * 0.5);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - lf, foot - blur * 0.3, 2 * lf, blur * 0.6);
    g.restore();
  }

  // range-day-twenty-eight: the gun up in the match's wide view, drawn as a player sees a gun held at the eyes in first-person footage
  // of a two-handed stance and in first-person games (Dan, 9 Dec 2026: "the sight looks like shit and pops up too high"): the gun's
  // body, the hands and the forearms below the sights, the sights themselves on the aim line (ax, ay), which sits below the view's
  // middle. The sight's parts keep the data's minutes of angle at the sight's scale (k); the aim point is the sight's centre as on
  // the line, so no shot moves. Near things (the hands, the rear sight) are a little soft; the front sight, where the eye focuses,
  // is sharp.
  const soft = (g, px, draw) => { g.save(); if ('filter' in g && px > 0) g.filter = `blur(${px.toFixed(1)}px)`; draw(); g.restore(); };
  const poly = (g, pts, fill) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = fill; g.fill(); };
  const vGrad = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  const hGrad = (g, x0, x1, stops) => { const gr = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  // range-day-twenty-nine: the hands drawn from a real hold, not as blocks (Dan, 10 Dec 2026: "the hands still look fucking
  // horrible"). Every shape is a gloved part laid where a real hand lies on the gun: the back of each hand, the fingers wrapped
  // round the grip or the handguard, the thumbs along the frame, the wrists and the sleeves. Shapes are written in the gun's own
  // unit (the pistol's slide width, or a tenth of the view for a rifle), x to the right and y down, so they keep their place on
  // the gun at every size. The gloves stay dark and plain; the light falls from the sky, so each part's top edge is lit and its
  // underside dark, and the knuckles catch it.
  const GLOVE = { lit: 'rgba(118,122,114,0.8)', top: '#434640', mid: '#30322e', low: '#1c1d1b', crease: 'rgba(8,8,7,0.7)' };
  const SLEEVE = ['#1c2126', '#2e363d', '#242a30'];
  // a closed smooth outline through the points (each corner rounded by the midpoints between them)
  function smooth(pts) {
    const p = new Path2D(), n = pts.length, mid = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    const m0 = mid(n - 1); p.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const m = mid(i); p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
    p.closePath(); return p;
  }
  // a finger or a thumb: a tapering tube, round at both ends, along a line of points, w0 wide at its root and w1 at its tip
  function digit(pts, w0, w1) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      const w = (w0 + ((w1 - w0) * i) / (n - 1)) / 2, nx = -dy / d, ny = dx / d;
      L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    const p = new Path2D(), e = pts[n - 1], f = pts[n - 2], ang = Math.atan2(e[1] - f[1], e[0] - f[0]);
    p.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < n; i++) p.lineTo(L[i][0], L[i][1]);
    p.arc(e[0], e[1], w1 / 2, ang + Math.PI / 2, ang - Math.PI / 2, true);
    for (let i = n - 1; i >= 0; i--) p.lineTo(R[i][0], R[i][1]);
    const s0 = pts[0], s1 = pts[1], a0 = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]);
    p.arc(s0[0], s0[1], w0 / 2, a0 - Math.PI / 2, a0 + Math.PI / 2, true);
    p.closePath(); return p;
  }
  // a gloved part: dark cloth lit along its top by the sky (the lit rim is the part's own outline showing above a copy of itself
  // set a little lower), darker underneath, and a thin dark line round it where it meets what is behind
  function glove(g, path, y0, y1, rim, line) {
    g.save(); g.clip(path);
    g.fillStyle = GLOVE.lit; g.fill(path);
    g.translate(0, rim); g.fillStyle = vGrad(g, y0, y1, [GLOVE.top, GLOVE.mid, GLOVE.low]); g.fill(path);
    g.restore();
    g.strokeStyle = GLOVE.crease; g.lineWidth = line; g.stroke(path);
  }
  // a knuckle: a small pale swelling where the cloth stretches over the joint
  function knuckle(g, x, y, r) {
    const h = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r);
    h.addColorStop(0, 'rgba(150,154,146,0.38)'); h.addColorStop(1, 'rgba(150,154,146,0)');
    g.fillStyle = h; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  function crease(g, pts, w) { g.strokeStyle = GLOVE.crease; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); const e = pts[pts.length - 1]; g.lineTo(e[0], e[1]); g.stroke(); }
  // a forearm in its sleeve, from a point off the bottom of the picture to the wrist, the glove's cuff over the sleeve's end
  function forearm(g, x0, y0, x1, y1, w0, w1, line) {
    const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);
    poly(g, [[x0 - (c * w0) / 2, y0 - (sn * w0) / 2], [x1 - (c * w1) / 2, y1 - (sn * w1) / 2], [x1 + (c * w1) / 2, y1 + (sn * w1) / 2], [x0 + (c * w0) / 2, y0 + (sn * w0) / 2]], hGrad(g, Math.min(x0, x1) - w0 / 2, Math.max(x0, x1) + w0 / 2, SLEEVE));
    // the sleeve's fold a little way back from the cuff
    const fx = x1 + (x0 - x1) * 0.28, fy = y1 + (y0 - y1) * 0.28, fw = w1 + (w0 - w1) * 0.28;
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = line * 1.5; g.beginPath(); g.moveTo(fx - (c * fw) * 0.45, fy - (sn * fw) * 0.45); g.quadraticCurveTo(fx + (Math.cos(a - Math.PI / 2) * fw) * 0.08, fy + (Math.sin(a - Math.PI / 2) * fw) * 0.08, fx + (c * fw) * 0.45, fy + (sn * fw) * 0.45); g.stroke();
  }
  // Both hands on a pistol in a thumbs-forward grip, seen from behind the gun, in the slide's width (origin: the middle of the slide's
  // bottom edge). The firing (right) hand's web sits high on the back of the grip, its back and knuckles down the right side; the
  // support (left) hand's heel fills the left side, its fingers wrapped round the front of the grip under the trigger guard, over the
  // firing hand's fingers, and seen in the gap below the frame; both thumbs lie forward along the frame's left side, the support
  // thumb under, pointing at the target; the wrists, then the forearms in their sleeves going out to the lower corners.
  // range-day-thirty (Dan, 11 Dec 2026, after three rejected rounds of drawn fingers: "An unobtrusive blob with generally suitable
  // contours would be preferable to the current pistol hands"): the two hands round the grip are one dark, plain shape with the
  // outline of a two-handed hold (the thumbs' rise up the frame's left side toward the slide, the hands widest at the knuckles,
  // narrowing to the wrists) and no fingers, knuckles or creases drawn; lit a little along its top from the sky, darker below,
  // as soft as the rest of the near gun. The forearms and the frame are as before.
  function pistolHands(g, px) {
    forearm(g, 3.1, 5.0, 0.6, 2.12, 2.2, 0.66, px);
    forearm(g, -3.2, 5.0, -0.64, 2.18, 2.2, 0.68, px);
    poly(g, [[-0.36, -0.02], [0.36, -0.02], [0.34, 0.7], [-0.34, 0.7]], vGrad(g, 0, 0.7, ['#1b1b1a', '#121211']));
    const outline = smooth([[-0.44, 0.04], [-0.3, 0.06], [-0.1, 0.32], [0.3, 0.36], [0.72, 0.3], [1.12, 0.52], [1.32, 0.92], [1.3, 1.36], [1.08, 1.78],
      [0.8, 2.08], [0.4, 2.16], [0, 2.02], [-0.42, 2.2], [-0.86, 2.08], [-1.16, 1.78], [-1.38, 1.38], [-1.4, 1.0], [-1.22, 0.7], [-0.86, 0.5], [-0.62, 0.3]]);
    g.fillStyle = vGrad(g, 0, 2.2, ['#3a3c38', '#2a2b28', '#1d1e1c', '#161715']); g.fill(outline);
  }
  function drawGunUp(g, size, k, ax, ay) {
    if (rifle.kind === 'pistol') return drawPistolUp(g, size, k, ax, ay);
    drawRifleBody(g, size, ax, ay);
    if (sight.kind === 'dot') return drawDotUp(g, size, k, ax, ay);
    if (sight.kind === 'seeall') return drawSeeAll(g, size, k, ax, ay);
    if (sight.apertureMoa > 0) return drawPeepUp(g, size, k, ax, ay);
    return drawNotchAndPost(g, size, k, ax, ay);
  }
  // A pistol at the eyes: the slide's back with the rear sight on it, the front post standing in the notch (its top on the aim line,
  // only as tall as the notch is deep, its foot hidden by the rear sight), the frame going down into two hands, the thumbs forward
  // along its sides, the forearms out to the lower corners. The slide is the data's rearWidthMoa wide, the notch and post the data's.
  // range-day-thirty (Dan, 10 Dec 2026: improve the pistol sights' look, "proportions, position, and so forth"): the parts take the
  // proportions of a striker pistol's slide seen square from behind at arm's length. The rear sight is a dovetailed blade on the
  // slide's top, about four fifths of the slide wide at its foot and a little narrower at its top (its sides slope in), about a
  // quarter of the slide's width tall, its rear face cut with fine lines against glare; the slide's back is a little taller than wide
  // to the frame, its top corners rounded off and its edges catching the sky; the striker's cap is a small plate low in the middle.
  // Where the aim line sits, and the scale of the whole, are unchanged.
  function drawPistolUp(g, size, k, ax, ay) {
    const s = size, slideW = sight.rearWidthMoa * k, notchW = sight.notchMoa * k, depth = sight.notchDepthMoa * k, postW = sight.frontPostMoa * k;
    const rearH = Math.max(depth * 1.45, slideW * 0.24), slideTop = ay + rearH, slideBot = slideTop + slideW * 0.62;
    const lit = sunOnRight(), edge = 'rgba(150,156,162,0.5)';
    // the frame, the hands round its grip and the forearms, nearest and softest; then the slide's back over the top of them
    soft(g, s * 0.003, () => {
      g.save(); g.translate(ax, slideBot); g.scale(slideW, slideW);
      pistolHands(g, 1 / slideW);
      g.restore();
    });
    soft(g, s * 0.0015, () => {
      // the slide's back face: dark steel, lighter toward its top where the sky reaches it; its top corners rounded off
      const hw = slideW * 0.5, r = slideW * 0.16;
      g.fillStyle = vGrad(g, slideTop, slideBot, ['#404244', '#242526', '#151515']);
      g.beginPath(); g.moveTo(ax - hw, slideBot); g.lineTo(ax - hw, slideTop + r); g.quadraticCurveTo(ax - hw, slideTop, ax - hw + r, slideTop);
      g.lineTo(ax + hw - r, slideTop); g.quadraticCurveTo(ax + hw, slideTop, ax + hw, slideTop + r); g.lineTo(ax + hw, slideBot); g.closePath(); g.fill();
      // the rounded corners and the slide's top edge lit from above, the sunny side a little more
      g.strokeStyle = edge; g.lineWidth = Math.max(1, slideW * 0.018);
      g.beginPath(); g.moveTo(ax - hw, slideTop + r * 1.6); g.quadraticCurveTo(ax - hw, slideTop, ax - hw + r, slideTop); g.lineTo(ax + hw - r, slideTop); g.quadraticCurveTo(ax + hw, slideTop, ax + hw, slideTop + r * 1.6); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(lit ? ax - hw : ax + hw - slideW * 0.05, slideTop + r, slideW * 0.05, slideBot - slideTop - r);
      // the striker's cap: a small plate low in the middle of the back, with its seam
      const cw = slideW * 0.2, ch = slideW * 0.26, cy0 = slideBot - ch - slideW * 0.08;
      g.fillStyle = '#1b1c1d'; g.fillRect(ax - cw / 2, cy0, cw, ch);
      g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = Math.max(1, slideW * 0.012); g.strokeRect(ax - cw / 2, cy0, cw, ch);
      g.fillStyle = 'rgba(150,156,162,0.25)'; g.fillRect(ax - cw / 2, cy0, cw, Math.max(1, slideW * 0.012));
    });
    // the front post, where the eye is focused: sharp, its top on the aim line, standing in the notch
    g.fillStyle = hGrad(g, ax - postW / 2, ax + postW / 2, lit ? ['#0b0b0b', '#141413', '#36362f'] : ['#36362f', '#141413', '#0b0b0b']);
    g.fillRect(ax - postW / 2, ay, postW, depth + rearH * 0.6);
    if (sight.whiteDotMoa) { g.fillStyle = sight.frontDotColor === 'red' ? 'rgb(235, 60, 45)' : 'rgb(236, 234, 226)'; g.beginPath(); g.arc(ax, ay + depth * 0.5, Math.max(1, Math.min(postW * 0.42, (sight.whiteDotMoa * k) / 2)), 0, Math.PI * 2); g.fill(); }
    // the rear sight on the slide, nearer and softer than the post: a dovetailed blade, its notch's top on the aim line, the notch
    // the data's width and depth, its rear face lined against glare
    soft(g, s * 0.002, () => {
      const footW = slideW * 0.8, topW = slideW * 0.68, nl = ax - notchW / 2, nr = ax + notchW / 2, foot = slideTop + 1;
      g.fillStyle = vGrad(g, ay, slideTop, ['#2e3032', '#1c1c1b']);
      g.beginPath();
      g.moveTo(ax - footW / 2, foot); g.lineTo(ax - topW / 2, ay); g.lineTo(nl, ay); g.lineTo(nl, ay + depth); g.lineTo(nr, ay + depth); g.lineTo(nr, ay); g.lineTo(ax + topW / 2, ay); g.lineTo(ax + footW / 2, foot);
      g.closePath(); g.fill();
      // the glare-cutting lines across its face, each side of the notch
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = Math.max(0.6, rearH * 0.04);
      for (let i = 1; i < 6; i++) {
        const y = ay + (rearH * i) / 6, f = (y - ay) / (foot - ay), half = topW / 2 + ((footW - topW) / 2) * f;
        const inner = y < ay + depth ? notchW / 2 : 0;
        g.beginPath(); g.moveTo(ax - half + 1, y); g.lineTo(ax - inner - 1, y); if (inner) { g.moveTo(ax + inner + 1, y); } g.lineTo(ax + half - 1, y); g.stroke();
      }
      // its top edges catching the sky
      g.fillStyle = edge; const t = Math.max(1, s * 0.002);
      g.fillRect(ax - topW / 2, ay, topW / 2 - notchW / 2, t); g.fillRect(nr, ay, topW / 2 - notchW / 2, t);
      if (sight.whiteDotMoa) { const rr = Math.max(1, (sight.whiteDotMoa * k) / 2); g.fillStyle = 'rgba(228,226,218,0.92)'; for (const side of [-1, 1]) { g.beginPath(); g.arc(ax + side * (notchW / 2 + rr * 1.8), ay + depth * 0.5, rr, 0, Math.PI * 2); g.fill(); } }
    });
  }
  // A rifle at the cheek, seen along its top from behind: the receiver and handguard as one dark shape narrowing from the bottom of
  // the picture toward the front sight under the aim line, the rail's top lit along its middle, the support hand on the handguard.
  // range-day-thirty-five: a rifle drawn from its record (data/rifles.json, drawing.behind) takes its own colors here, the body's and the
  // rail's (the X95's tan body under its black rail); a rifle without one stays the dark shape it was.
  const tone = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };
  function drawRifleBody(g, size, ax, ay) {
    const s = size, topY = ay + s * 0.055, nearW = s * 0.36, farW = s * 0.04, b = rifle.drawing && rifle.drawing.behind;
    soft(g, s * 0.003, () => {
      poly(g, [[ax - nearW / 2, s + 4], [ax - farW / 2, topY], [ax + farW / 2, topY], [ax + nearW / 2, s + 4]], vGrad(g, topY, s, b ? [tone(b.body, 0.95), tone(b.body, 0.7), tone(b.body, 0.45)] : ['#26272a', '#1a1b1c', '#0f0f0f']));
      // the rail's top: a paler strip down the middle with its slots, closer together toward the far end
      poly(g, [[ax - nearW * 0.1, s + 4], [ax - farW * 0.16, topY], [ax + farW * 0.16, topY], [ax + nearW * 0.1, s + 4]], vGrad(g, topY, s, b ? [tone(b.rail, 1.9), tone(b.rail, 1.4)] : ['#3d3f42', '#2b2d30']));
      g.fillStyle = 'rgba(0,0,0,0.55)';
      for (let i = 1; i < 16; i++) { const f = Math.pow(i / 16, 1.7), y = topY + (s - topY) * f, w = farW * 0.16 + (nearW * 0.1 - farW * 0.16) * f; g.fillRect(ax - w, y, w * 2, Math.max(1, (s - topY) * 0.012 * (0.4 + f))); }
      rifleHand(g, s, ax, topY, nearW, farW);
    });
  }
  // The support hand round the handguard, seen from behind along the rifle: the handguard lies in the palm, the hand's thumb side and
  // the thumb itself along its left side and over its top, pointing at the target; the fingers go under it and come up round its
  // right side, their tips over its right edge; the wrist and the forearm in its sleeve go down to the lower left. Written in a
  // tenth of the view along the handguard's left edge (y down the edge toward the eye, x across it toward the right), so the hand
  // touches the handguard wherever the drawing puts it.
  function rifleHand(g, s, ax, topY, nearW, farW) {
    const half = (y) => (farW + ((nearW - farW) * (y - topY)) / (s + 4 - topY)) / 2, yC = topY + (s - topY) * 0.6, v = s * 0.1, line = 1.1 / v;
    const xl = ax - half(yC), lean = Math.atan2((nearW - farW) / 2, s + 4 - topY);
    // the fingers come up round the handguard's right side, their tips curling over its right edge, each a little farther forward
    // (higher) than the next and the little finger shortest
    const fy = (i) => yC + s * (-0.04 + i * 0.03);
    const out = smooth([[ax + half(fy(0)) - v * 0.06, fy(0) - v * 0.2], [ax + half(fy(0)) + v * 0.3, fy(0) - v * 0.1], [ax + half(fy(3)) + v * 0.36, fy(3) + v * 0.1], [ax + half(fy(3)) + v * 0.16, fy(3) + v * 0.32], [ax + half(fy(3)) - v * 0.04, fy(3) + v * 0.2]]);
    glove(g, out, fy(0) - v * 0.2, fy(3) + v * 0.3, v * 0.04, 1.1);
    for (let i = 3; i >= 0; i--) {
      const y = fy(i), xr = ax + half(y), w = v * (0.31 - i * 0.02);
      const tip = digit([[xr + v * 0.2, y + v * 0.04], [xr + v * 0.04, y - v * 0.01], [xr - v * 0.12, y - v * 0.02]], w, w * 0.92);
      glove(g, tip, y - w, y + w, w * 0.14, 1.1);
      knuckle(g, xr + v * 0.16, y, w * 0.5);
    }
    g.save(); g.translate(xl, yC); g.rotate(lean); g.scale(v, v);
    forearm(g, -1.4, 4.2, -0.5, 0.95, 2.0, 0.86, 1 / v);
    // the side of the hand along the handguard's left edge: the index finger's root at the top, the heel of the palm at the bottom,
    // its right edge lying a little over the handguard where the hand wraps it
    const side = smooth([[0.14, -0.72], [-0.24, -0.86], [-0.7, -0.6], [-0.94, -0.14], [-0.94, 0.4], [-0.74, 0.86], [-0.34, 1.04], [0.1, 0.84], [0.2, 0.3], [0.2, -0.3]]);
    glove(g, side, -0.9, 1.1, 0.05, line);
    // the knuckles of the index and middle fingers, where they turn under the handguard
    for (const [x, y] of [[-0.18, -0.6], [-0.06, -0.2], [0.0, 0.2]]) knuckle(g, x, y, 0.2);
    crease(g, [[-0.6, -0.4], [-0.3, -0.42], [-0.1, -0.38]], line * 1.2);
    // the thumb along the handguard's top, pointing at the target
    const thumb = digit([[-0.5, -0.3], [-0.2, -0.82], [0.0, -1.18], [0.08, -1.34]], 0.44, 0.32);
    glove(g, thumb, -1.4, -0.3, 0.04, line);
    knuckle(g, -0.2, -0.82, 0.17);
    crease(g, [[-0.04, -1.26], [0.06, -1.22], [0.16, -1.24]], line);
    g.restore();
  }
  // A rifle's rear peep near the eye: a soft ring of the housing around the lit hole, the sight's base under it going down to the
  // receiver; through the hole, the front post (sharp) on the aim line with its guards, standing on its tower above the handguard.
  function drawPeepUp(g, size, k, ax, ay) {
    const s = size, r = (ringMoa() * k) / 2, big = ((apertures ? Math.max(...apertures.map((a) => a.apertureMoa)) : sight.apertureMoa) * k) / 2;
    const R = Math.max(r * 1.4, big * STAGE.peepHousingTimesRing), towerFoot = ay + s * 0.055;
    // the front sight and its tower, cut off where the handguard covers it
    g.save(); g.beginPath(); g.rect(0, 0, s, towerFoot); g.clip(); drawFront(g, s, k, ax, ay); g.restore();
    soft(g, s * 0.006, () => {
      // the rear sight's base under the ring, widening toward the eye
      poly(g, [[ax - R * 0.5, ay + R * 0.8], [ax + R * 0.5, ay + R * 0.8], [ax + R * 0.85, s + 4], [ax - R * 0.85, s + 4]], vGrad(g, ay, s, ['#202123', '#121212']));
      const h = g.createRadialGradient(ax, ay, r * 0.92, ax, ay, R);
      const at = (x) => Math.min(1, Math.max(0, (x - r * 0.92) / (R - r * 0.92)));
      h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(at(r), 'rgba(40,42,45,0.6)'); h.addColorStop(at(r * 1.15), 'rgba(22,23,25,0.96)');
      h.addColorStop(at(R * 0.8), 'rgba(30,31,33,0.96)'); h.addColorStop(at(R * 0.9), 'rgba(58,60,63,0.9)'); h.addColorStop(1, 'rgba(30,31,33,0)');
      g.fillStyle = h; g.beginPath(); g.arc(ax, ay, R, 0, Math.PI * 2); g.fill();
    });
  }
  // A small red dot on the rifle: its housing at the size it really looks (STAGE.dotWindowDeg across its window, at the world's own
  // scale), a thin tinted glass, the world all around it seen with both eyes open, and the dot (the data's MOA at the sight's scale,
  // never under 1.8 pixels across) at the aim point.
  function drawDotUp(g, size, k, ax, ay) {
    const s = size, f = s / 2 / Math.tan((STAGE.viewDeg * Math.PI) / 360);
    const rw = Math.tan((STAGE.dotWindowDeg * Math.PI) / 360) * f, R = rw * 1.45;
    soft(g, s * 0.003, () => {
      // the mount under the housing, down to the rail
      poly(g, [[ax - R * 0.55, ay + R * 0.6], [ax + R * 0.55, ay + R * 0.6], [ax + R * 0.7, ay + s * 0.075], [ax - R * 0.7, ay + s * 0.075]], vGrad(g, ay, ay + s * 0.075, ['#232427', '#151516']));
      g.save(); g.beginPath(); g.arc(ax, ay, R, 0, Math.PI * 2); g.arc(ax, ay, rw, 0, Math.PI * 2, true);
      g.fillStyle = vGrad(g, ay - R, ay + R, ['#3b3d40', '#1d1e20', '#121213']); g.fill('evenodd'); g.restore();
      g.strokeStyle = 'rgba(120,124,128,0.5)'; g.lineWidth = Math.max(1, s * 0.002); g.beginPath(); g.arc(ax, ay, R - 1, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    });
    const tint = g.createLinearGradient(0, ay - rw, 0, ay + rw);
    tint.addColorStop(0, 'rgba(140, 170, 255, 0.12)'); tint.addColorStop(1, 'rgba(120, 150, 255, 0.05)');
    g.fillStyle = tint; g.beginPath(); g.arc(ax, ay, rw, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = Math.max(1.5, s * 0.004); g.beginPath(); g.arc(ax, ay, rw, 0, Math.PI * 2); g.stroke();
    const dot = Math.max(1.8, (sight.dotMoa * k) / 2 * 2) / 2;
    g.fillStyle = 'rgba(255, 60, 40, 0.35)'; g.beginPath(); g.arc(ax, ay, dot + 1.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgb(255, 36, 28)'; g.beginPath(); g.arc(ax, ay, dot, 0, Math.PI * 2); g.fill();
  }

  // A red dot: an unmagnified view through a round window, the dot covering
  // the data's minutes of angle at every distance. No crosshair, no marks.
  // Outside the window the world is still there (the other eye sees it),
  // dimmed by the sight's body; with the magnifier flipped in, the view is
  // a tube: black outside, the window and the dot both magnified. The glass
  // carries a faint tint and the housing's edge a darker rim.
  function drawDot(g, size, k, cx, cy) {
    const r = cx - 4;
    g.save(); g.beginPath(); g.rect(0, 0, size, size); g.arc(cx, cy, r, 0, Math.PI * 2, true);
    g.fillStyle = magnifierIn() ? '#050505' : 'rgba(30, 26, 22, 0.82)'; g.fill('evenodd'); g.restore();
    // the housing's edge: a dark rim shading inward, with a thin paler line where the metal catches the light
    const rim = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r);
    rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(0.7, 'rgba(0,0,0,0.25)'); rim.addColorStop(1, 'rgba(0,0,0,0.85)');
    g.fillStyle = rim; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.9)'; g.lineWidth = magnifierIn() ? 3 : 6; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(110,112,115,0.35)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r - (magnifierIn() ? 1.5 : 3), 0, Math.PI * 2); g.stroke();
    // a faint tint on the glass, a touch bluer and a little brighter toward the top where it reflects the sky
    const tint = g.createLinearGradient(0, cy - r, 0, cy + r);
    tint.addColorStop(0, 'rgba(140, 170, 255, 0.09)'); tint.addColorStop(1, 'rgba(120, 150, 255, 0.04)');
    g.fillStyle = tint; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    const dot = sight.dotMoa * k; // the dot's width: the data's MOA at the view's scale, however small
    // range-day-twenty-eight: in the match's wide view a 2-minute dot is under a pixel even at the sight's floor scale; there it is
    // never drawn under 1.6 pixels across its middle (about the smallest a bright point reads on a phone in daylight), its centre the aim
    const least = MATCH ? 1.6 : 0.6;
    g.fillStyle = 'rgba(255, 60, 40, 0.35)'; g.beginPath(); g.arc(cx, cy, (MATCH ? Math.max(least, dot / 2) : dot / 2) + 1.2, 0, Math.PI * 2); g.fill(); // a thin bloom, as a bright dot has
    g.fillStyle = 'rgb(255, 36, 28)'; g.beginPath(); g.arc(cx, cy, Math.max(least, dot / 2), 0, Math.PI * 2); g.fill();
  }

  // The dots' spacing in MOA at the power in use: on a second-focal-plane reticle (range-day-twelve: the BugBuster, true at 10x by
  // the maker's manual) the marks keep their size in the eye while the target grows, so at power p they stand trueAtPower / p
  // times their true spacing apart in angle; a reticle without a stated plane is drawn at its true spacing at every power.
  const milDotMoa = () => { const r = sight.reticle; return r.focalPlane === 'second' && r.trueAtPower ? (r.dotSpacingMoa * r.trueAtPower) / mag : r.dotSpacingMoa; };
  // The mil-dot reticle: fine crosshair, a dot every milDotMoa(), heavy posts outside.
  function drawMilDot(g, size, k, cx, cy) {
    const dot = milDotMoa() * k;
    g.strokeStyle = '#111'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, cy); g.lineTo(size, cy); g.moveTo(cx, 0); g.lineTo(cx, size); g.stroke();
    g.fillStyle = '#111';
    for (let i = 1; i <= 5; i++) for (const [x, y] of [[cx + i * dot, cy], [cx - i * dot, cy], [cx, cy + i * dot], [cx, cy - i * dot]]) { g.beginPath(); g.arc(x, y, Math.max(1.2, 0.2 * k), 0, 7); g.fill(); }
    g.lineWidth = Math.max(3, 1.0 * k);
    const post = 5.5 * dot;
    g.beginPath(); g.moveTo(0, cy); g.lineTo(cx - post, cy); g.moveTo(cx + post, cy); g.lineTo(size, cy); g.moveTo(cx, 0); g.lineTo(cx, cy - post); g.moveTo(cx, cy + post); g.lineTo(cx, size); g.stroke();
  }

  // A reticle as a list of marks in minutes of angle from the aim point (right and down positive), built once per sight from
  // data/sights.json and drawn at the view's scale (k pixels per MOA), so a first-focal-plane reticle keeps every mark's true angle
  // at every power. One drawing for every reticle with marks (range-day-fourteen extended the prism sight's drawing to it):
  //   line  {x1, y1, x2, y2, w, minPx}  a straight mark w MOA thick, never thinner than minPx on the screen
  //   path  {pts, w, minPx}             a stroked line through points (the prism sight's open chevron)
  //   poly  {pts}                       a filled shape (the ACOG's solid chevron)
  //   dot   {x, y, d}                   a round dot d MOA across
  //   text  {x, y, s, h}                a printed number h MOA high, centred on x, y; left out when it would be under 7 px
  // Each mark carries its colour: red for the parts the maker's sheet shows lit, near-black for the rest. Nothing glows.
  // The lit colour is the reticle's own (data/sights.json, reticle.litColor: the TA31F's red, the TA31F-G's green), plain, no glow.
  const INK = '#111', LIT_COLORS = { red: 'rgb(214, 38, 30)', green: 'rgb(46, 178, 64)' };
  // the reticles drawn as a list of marks (the others are drawn by their own functions: mil-dot, crosshair)
  const MARKED = ['chevron', 'tree', 'bdc', 'ladder', 'drawn'];
  //
  // The ACSS drop reticle (the 3x prism sight): only what the manual's text supports: a chevron whose tip is the zero point
  // (50 yards), its base the 200-yard hold, then a hold mark at each distance the manual names, each at its derived angle below
  // the tip; the chevron's and the marks' widths are the data's figures too. Left out, because the text does not describe them:
  // the ranging ladder, wind holds, numbers beside the marks, the outer crosshair and the illumination. The marks are angles for
  // the manual's load; with the loads in the set the bullet lands where the engine says.
  function acssMarks(r) {
    const marks = r.marksMoaBelowZero;
    const base = marks.find((m) => m.yards === r.marksYards[0]) || marks[0];
    const w = 0.25, minPx = 1.2;
    const out = [{ t: 'path', pts: [[-r.chevronHalfWidthMoa, base.moaBelowZero], [0, 0], [r.chevronHalfWidthMoa, base.moaBelowZero]], w, minPx, c: INK }];
    for (const m of marks) if (m !== base) out.push({ t: 'line', x1: -r.markHalfWidthMoa, y1: m.moaBelowZero, x2: r.markHalfWidthMoa, y2: m.moaBelowZero, w, minPx, c: INK });
    return out;
  }
  // The ACOG's chevron reticle (range-day-fourteen, from Trijicon's dimension sheet for the 4x32 .223 chevron): a solid chevron
  // whose tip is the zero (100 m), chevronBaseWidthMoa wide at its lower ends chevronHeightMoa under the tip, chevronDepthMoa
  // from the tip to the inside of its point (so each arm is chevronLineMoa thick); a post stemWidthMoa wide from stemTopMoa
  // under the tip to the last drop line; each drop line widthMoa wide at belowTipMoa, with the sheet's "4" and "6" beside the
  // 400 and 600 m lines. Lit as the sheet shows it (reticle.lit): the chevron, the post down to the first line, that line and
  // its number in red.
  function chevronMarks(r) {
    const LIT = LIT_COLORS[r.litColor] || LIT_COLORS.red;
    const W = r.chevronBaseWidthMoa / 2, H = r.chevronHeightMoa, D = r.chevronDepthMoa;
    const inner = (H - D) * (W / H); // the inside edges run parallel to the outside ones, from the inside corner down to the base's line
    const out = [{ t: 'poly', pts: [[0, 0], [W, H], [inner, H], [0, D], [-inner, H], [-W, H]], c: LIT }];
    const lines = r.dropLines || [];
    if (!lines.length) return out;
    const th = r.dropLineThicknessMoa, first = lines[0], last = lines[lines.length - 1];
    const sw = r.stemWidthMoa, litEnd = first.belowTipMoa + th / 2;
    out.push({ t: 'line', x1: 0, y1: r.stemTopMoa, x2: 0, y2: litEnd, w: sw, minPx: 1, c: LIT, vertical: true });
    out.push({ t: 'line', x1: 0, y1: litEnd, x2: 0, y2: last.belowTipMoa + th / 2, w: sw, minPx: 1, c: INK, vertical: true });
    for (const L of lines) {
      const c = L === first ? LIT : INK;
      out.push({ t: 'line', x1: -L.widthMoa / 2, y1: L.belowTipMoa, x2: L.widthMoa / 2, y2: L.belowTipMoa, w: th, minPx: 1, c });
      if (L.label) out.push({ t: 'text', x: L.widthMoa / 2 + r.labelHeightMoa * 0.6, y: L.belowTipMoa, s: L.label, h: r.labelHeightMoa, c, align: 'left' });
    }
    return out;
  }
  // The PR2-MOA's tree (range-day-fourteen, from Leupold's sheet for the Mark 5HD's FFP PR2-MOA): every line lineMoa thick and
  // broken breakMoa wide at each whole minute, where its hash stands. The main line from the open center (openingMoa across) to
  // mainLineToMoa each side: a short hash (shortHashMoa, odd minutes below, even above) at each minute, a long one (longHashMoa
  // across) and its number at each numberedEveryMoa. Above the center the post to upperStem.toMoa, a bar midBarMoa wide halfway and
  // one stemBars.everyFourMoa wide at its end. Below, the post to stemToMoa, a bar at each numbered minute and a narrower one
  // halfway between; a holdover line at each holdoverEveryMoa to holdoverToMoa, reaching holdoverHalfWidthPerMoa of its depth
  // either side, hashed like the main line, numbered at both ends; halfway between two holdover lines a row of dots, one each
  // minute, small at the odd minutes and large at the even, as wide as the line below it. The dot at the center.
  function treeMarks(r) {
    const out = [], w = r.lineMoa, gap = r.breakMoa / 2, sp = r.hashSpacingMoa, every = r.numberedEveryMoa, h = r.labelHeightMoa;
    const seg = (a, b, at, vertical) => out.push(vertical ? { t: 'line', x1: at, y1: a, x2: at, y2: b, w, minPx: 1, c: INK, vertical: true } : { t: 'line', x1: a, y1: at, x2: b, y2: at, w, minPx: 1, c: INK });
    const isNumbered = (j) => Math.abs(Math.abs(j) / every - Math.round(Math.abs(j) / every)) < 1e-9;
    // a horizontal line at depth y from -half to +half (from the opening's edge outward when open), hashed and broken at each minute
    const hLine = (y, half, open, ends) => {
      const n = Math.round(half / sp), o = open ? Math.round(r.openingMoa / 2 / sp) : 0;
      for (let side = -1; side <= 1; side += 2) {
        for (let j = Math.max(o, open ? o : 0); j < n; j++) seg(side * (j * sp + gap), side * ((j + 1) * sp - gap), y);
        for (let j = Math.max(o, 1); j <= n; j++) {
          const x = side * j * sp;
          if (isNumbered(j * sp)) out.push({ t: 'line', x1: x, y1: y - r.longHashMoa / 2, x2: x, y2: y + r.longHashMoa / 2, w, minPx: 1, c: INK, vertical: true });
          else if (ends && j === n) out.push({ t: 'line', x1: x, y1: y - r.shortHashMoa, x2: x, y2: y + r.shortHashMoa, w, minPx: 1, c: INK, vertical: true });
          else if (j % 2) out.push({ t: 'line', x1: x, y1: y, x2: x, y2: y + r.shortHashMoa, w, minPx: 1, c: INK, vertical: true });
          else out.push({ t: 'line', x1: x, y1: y - r.shortHashMoa, x2: x, y2: y, w, minPx: 1, c: INK, vertical: true });
        }
      }
    };
    out.push({ t: 'dot', x: 0, y: 0, d: r.centerDotMoa, c: INK });
    // the main line and its numbers
    hLine(0, r.mainLineToMoa, true, false);
    for (let x = every; x <= r.mainLineToMoa + 1e-9; x += every) for (const s of [-1, 1]) out.push({ t: 'text', x: s * x, y: r.longHashMoa / 2 + h * 0.8, s: String(x), h, c: INK });
    // the post above: broken at each minute from the opening's edge, a narrower bar halfway, a bar across its end
    const o = r.openingMoa / 2, U = r.upperStem;
    for (let y = o; y < U.toMoa - 1e-9; y += sp) seg(-(y + gap), -(y + sp - gap), 0, true);
    out.push({ t: 'line', x1: -U.midBarMoa / 2, y1: -U.toMoa / 2, x2: U.midBarMoa / 2, y2: -U.toMoa / 2, w, minPx: 1, c: INK });
    out.push({ t: 'line', x1: -r.stemBars.everyFourMoa / 2, y1: -U.toMoa, x2: r.stemBars.everyFourMoa / 2, y2: -U.toMoa, w, minPx: 1, c: INK });
    // the post below, its bars, and its numbers past the last holdover line
    for (let y = o; y < r.stemToMoa - 1e-9; y += sp) seg(y + gap, y + sp - gap, 0, true);
    for (let y = every / 2; y <= r.stemToMoa + 1e-9; y += every / 2) {
      const numbered = isNumbered(y), bw = numbered ? r.stemBars.everyFourMoa : r.stemBars.midMoa;
      if (numbered && y <= r.holdoverToMoa + 1e-9) continue; // the holdover line is the mark there
      out.push({ t: 'line', x1: -bw / 2, y1: y, x2: bw / 2, y2: y, w, minPx: 1, c: INK });
      if (numbered) out.push({ t: 'text', x: r.stemBars.everyFourMoa / 2 + h * 1.4, y, s: String(y), h, c: INK, align: 'left' });
    }
    // the holdover lines, their numbers, and the rows of dots between them
    for (let y = r.holdoverEveryMoa; y <= r.holdoverToMoa + 1e-9; y += r.holdoverEveryMoa) {
      const half = y * r.holdoverHalfWidthPerMoa;
      hLine(y, half, false, true);
      for (const s of [-1, 1]) out.push({ t: 'text', x: s * (half + h * 2.5), y, s: String(y), h, c: INK });
      const dy = y - r.holdoverEveryMoa / 2;
      for (let j = 1; j * sp <= half + 1e-9; j++) for (const s of [-1, 1]) out.push({ t: 'dot', x: s * j * sp, y: dy, d: j % 2 ? r.dotRowSmallMoa : r.dotRowLargeMoa, c: INK });
    }
    return out;
  }
  // The EBR-9 BDC MOA (range-day-fourteen-c, from Vortex's subtension sheet for the Razor HD Gen III 1-10x24): a red dot
  // centerDotMoa across in a red circle broken where the lines meet it (circleInnerMoa to circleOuterMoa across); the fine line
  // (lineMoa) from the circle out to fineLineToMoa, a hash every hashSpacingMoa (shortHashMoa: odd minutes above, even below),
  // longHashMoa across and numbered at `numbers`; heavy posts (postMoa) from postFromMoa to the edge, a hash at postMarkMoa;
  // below the circle the drop post to the last drop mark, each mark at its belowMoa, long or short; the ladder from
  // ladderFromMoa to ladderToMoa, a mark each minute ladderMarkMoa across, ladderNumberedMoa at the numbered ones; the heavy
  // post from lowerPostFromMoa down. No line above the circle, as drawn.
  function bdcMarks(r) {
    const LIT = LIT_COLORS[r.litColor] || LIT_COLORS.red, out = [], w = r.lineMoa, h = r.labelHeightMoa, EDGE = 400;
    out.push({ t: 'dot', x: 0, y: 0, d: r.centerDotMoa, c: LIT });
    out.push({ t: 'ring', r1: r.circleInnerMoa / 2, r2: r.circleOuterMoa / 2, gapDeg: r.circleGapDeg, c: LIT });
    const R = r.circleOuterMoa / 2, sp = r.hashSpacingMoa;
    for (const s of [-1, 1]) {
      out.push({ t: 'line', x1: s * R, y1: 0, x2: s * r.fineLineToMoa, y2: 0, w, minPx: 1, c: INK });
      for (let j = Math.ceil(R / sp); j * sp <= r.fineLineToMoa + 1e-9; j++) {
        const x = s * j * sp, n = r.numbers.includes(j * sp);
        if (n) out.push({ t: 'line', x1: x, y1: -r.longHashMoa / 2, x2: x, y2: r.longHashMoa / 2, w, minPx: 1, c: INK, vertical: true });
        else if (j % 2) out.push({ t: 'line', x1: x, y1: -r.shortHashMoa, x2: x, y2: 0, w, minPx: 1, c: INK, vertical: true });
        else out.push({ t: 'line', x1: x, y1: 0, x2: x, y2: r.shortHashMoa, w, minPx: 1, c: INK, vertical: true });
        if (n) out.push({ t: 'text', x, y: -r.longHashMoa / 2 - h * 0.7, s: String(j * sp), h, c: INK });
      }
      out.push({ t: 'line', x1: s * r.postFromMoa, y1: 0, x2: s * EDGE, y2: 0, w: r.postMoa, minPx: 2, c: INK });
      out.push({ t: 'line', x1: s * r.postMarkMoa, y1: -r.postMarkLengthMoa / 2, x2: s * r.postMarkMoa, y2: r.postMarkLengthMoa / 2, w, minPx: 1, c: INK, vertical: true });
    }
    // the drop post and its marks
    const last = r.dropMarks[r.dropMarks.length - 1].belowMoa;
    out.push({ t: 'line', x1: 0, y1: r.circleInnerMoa / 2, x2: 0, y2: last, w, minPx: 1, c: INK, vertical: true });
    for (const m of r.dropMarks) { const half = (m.long ? r.dropLongMoa : r.dropShortMoa) / 2; out.push({ t: 'line', x1: -half, y1: m.belowMoa, x2: half, y2: m.belowMoa, w, minPx: 1, c: INK }); }
    // the ladder and its numbers
    out.push({ t: 'line', x1: 0, y1: r.ladderFromMoa, x2: 0, y2: r.ladderToMoa, w, minPx: 1, c: INK, vertical: true });
    for (let y = r.ladderFromMoa; y <= r.ladderToMoa + 1e-9; y += sp) {
      const n = r.ladderNumbers.includes(y), half = (n ? r.ladderNumberedMoa : r.ladderMarkMoa) / 2;
      out.push({ t: 'line', x1: -half, y1: y, x2: half, y2: y, w, minPx: 1, c: INK });
      if (n) out.push({ t: 'text', x: r.ladderNumberedMoa / 2 + h * 0.4, y, s: String(y), h, c: INK, align: 'left' });
    }
    out.push({ t: 'line', x1: 0, y1: r.lowerPostFromMoa, x2: 0, y2: EDGE, w: r.postMoa, minPx: 2, c: INK, vertical: true });
    return out;
  }
  // The ACSS 22LR G2 (range-day-eighteen, from Primary Arms' reticle manual for the CLx 1-6x24, measured from its drawing): a red
  // dot centerDotMoa across; the fine line (lineMoa thick) from fineLineFromMoa to postFromMoa each side, then the heavy posts
  // (postMoa) to the edge; no line above the center; the post below from stemTopMoa (the 75-yard hold) to stemToMoa; each stadia
  // line widthMoa wide at its belowMoa, a barbell's end ticks barbellTickMoa tall, a wind dot windDotMoa across windDotOutMoa
  // either side; the lower heavy post from its pointed tip (lowerPostTipMoa) widening to full thickness at lowerPostShoulderMoa,
  // down to the edge. No number or word is drawn: the maker's labels explain the drawing and are not on the glass.
  function ladderMarks(r) {
    const LIT = LIT_COLORS[r.litColor] || LIT_COLORS.red, out = [], w = r.lineMoa, EDGE = 400, P = r.postMoa / 2;
    out.push({ t: 'dot', x: 0, y: 0, d: r.centerDotMoa, c: LIT });
    for (const s of [-1, 1]) {
      out.push({ t: 'line', x1: s * r.fineLineFromMoa, y1: 0, x2: s * r.postFromMoa, y2: 0, w, minPx: 1, c: INK });
      out.push({ t: 'line', x1: s * r.postFromMoa, y1: 0, x2: s * EDGE, y2: 0, w: r.postMoa, minPx: 2, c: INK });
    }
    out.push({ t: 'line', x1: 0, y1: r.stemTopMoa, x2: 0, y2: r.stemToMoa, w: r.stemWidthMoa || w, minPx: 1, c: INK, vertical: true });
    for (const st of r.stadia) {
      const half = st.widthMoa / 2;
      out.push({ t: 'line', x1: -half, y1: st.belowMoa, x2: half, y2: st.belowMoa, w, minPx: 1, c: INK });
      if (st.barbell) for (const s of [-1, 1]) out.push({ t: 'line', x1: s * (half - w / 2), y1: st.belowMoa - r.barbellTickMoa / 2, x2: s * (half - w / 2), y2: st.belowMoa + r.barbellTickMoa / 2, w, minPx: 1, c: INK, vertical: true });
      for (const s of [-1, 1]) out.push({ t: 'dot', x: s * st.windDotOutMoa, y: st.belowMoa, d: r.windDotMoa, c: INK });
    }
    out.push({ t: 'poly', pts: [[0, r.lowerPostTipMoa], [P, r.lowerPostShoulderMoa], [P, EDGE], [-P, EDGE], [-P, r.lowerPostShoulderMoa]], c: INK });
    return out;
  }
  // A drawn reticle (range-day-twenty-two: the Vortex's EBR-7D MOA and the Nightforce's MOA-XT): the record lists its mark families
  // (reticle.parts), each in minutes of angle from the center, x right and y down, and this turns each family into the marks above.
  //   dot     the center dot, d across
  //   line    along axis 'h' (both sides when mirror) or 'v' (dir 'up' or 'down') from `from` to `to`, w thick; red to redTo, ink beyond
  //   hashes  a hash every `every` from `from` to `to` (none at multiples of skipEvery), `length` long across the line, its middle
  //           `offset` off it (below the line for 'h', right of the post for 'v')
  //   labels  the position's number every `every`, h high (hBig at multiples of bigEvery), `offset` off the line (negative: above, left)
  //   dots    a row at depth y: a dot every `every` out to `half` each side (none on the post), d across, boldD at multiples of
  //           boldEvery; the row's number at both ends, label.gap beyond the last dot
  //   post    side 'h': the heavy posts at 3 and 9 o'clock from `from` to the edge, w thick, pointed over their first `tip`
  // First focal plane: every mark is its angle at every power (sfpScale is 1 unless the record says second).
  function drawnMarks(r) {
    const RED = LIT_COLORS[r.litColor] || LIT_COLORS.red, out = [], EDGE = 400;
    const col = (c) => (c === 'red' ? RED : INK);
    const isMult = (x, m) => m > 0 && Math.abs(x / m - Math.round(x / m)) < 1e-6;
    const steps = (from, to, every) => { const a = []; for (let i = 0; from + i * every <= to + 1e-9; i++) a.push(Math.round((from + i * every) * 1e6) / 1e6); return a; };
    // the signs a family is drawn on: 'h' right and, mirrored, left; 'v' up (negative y) or down
    // a center dot with no colour of its own takes the colour of the line that starts nearest it (red in both records)
    const centerC = (r.parts.filter((p) => p.t === 'line').sort((a, b) => a.from - b.from)[0] || {}).c || 'ink';
    const signs = (p) => (p.axis === 'h' ? (p.mirror ? [1, -1] : [1]) : [p.dir === 'up' ? -1 : 1]);
    for (const p of r.parts) {
      if (p.t === 'dot') { out.push({ t: 'dot', x: 0, y: 0, d: p.d, c: col(p.c || centerC) }); continue; }
      if (p.t === 'line') {
        const runs = p.c === 'red' && p.redTo != null && p.redTo < p.to ? [[p.from, p.redTo, RED], [p.redTo, p.to, INK]] : [[p.from, p.to, col(p.c)]];
        for (const s of signs(p)) for (const [a, b, c] of runs) {
          out.push(p.axis === 'h' ? { t: 'line', x1: s * a, y1: 0, x2: s * b, y2: 0, w: p.w, minPx: 1, c } : { t: 'line', x1: 0, y1: s * a, x2: 0, y2: s * b, w: p.w, minPx: 1, c, vertical: true });
        }
        continue;
      }
      if (p.t === 'hashes') {
        const c = col(p.c), lo = p.offset - p.length / 2, hi = p.offset + p.length / 2;
        for (const at of steps(p.from, p.to, p.every)) {
          if (p.skipEvery && isMult(at, p.skipEvery)) continue;
          for (const s of signs(p)) out.push(p.axis === 'h' ? { t: 'line', x1: s * at, y1: lo, x2: s * at, y2: hi, w: p.w, minPx: 1, c, vertical: true } : { t: 'line', x1: lo, y1: s * at, x2: hi, y2: s * at, w: p.w, minPx: 1, c });
        }
        continue;
      }
      if (p.t === 'labels') {
        const c = col(p.c);
        for (const at of steps(p.from, p.to, p.every)) {
          const h = p.hBig && p.bigEvery && isMult(at, p.bigEvery) ? p.hBig : p.h;
          for (const s of signs(p)) out.push(p.axis === 'h' ? { t: 'text', x: s * at, y: p.offset, s: String(at), h, c } : { t: 'text', x: p.offset, y: s * at, s: String(at), h, c });
        }
        continue;
      }
      if (p.t === 'dots') {
        const c = col(p.c);
        for (let j = 1; j * p.every <= p.half + 1e-9; j++) {
          const x = Math.round(j * p.every * 1e6) / 1e6, d = p.boldEvery && isMult(x, p.boldEvery) ? p.boldD : p.d;
          for (const s of [-1, 1]) out.push({ t: 'dot', x: s * x, y: p.y, d, c });
        }
        if (p.label) for (const s of [-1, 1]) out.push({ t: 'text', x: s * (p.half + p.label.gap), y: p.y, s: String(p.y), h: p.label.h, c, align: s > 0 ? 'left' : 'right' });
        continue;
      }
      if (p.t === 'post') {
        const P = p.w / 2, c = col(p.c);
        for (const s of [-1, 1]) out.push({ t: 'poly', pts: [[s * p.from, 0], [s * (p.from + p.tip), -P], [s * EDGE, -P], [s * EDGE, P], [s * (p.from + p.tip), P]], c });
      }
    }
    return out;
  }
  let reticleCache = null;
  const reticleMarks = () => {
    if (reticleCache) return reticleCache;
    const r = sight.reticle;
    reticleCache = r.kind === 'tree' ? treeMarks(r) : r.kind === 'bdc' ? bdcMarks(r) : r.kind === 'chevron' ? chevronMarks(r) : r.kind === 'ladder' ? ladderMarks(r) : r.kind === 'drawn' ? drawnMarks(r) : acssMarks(r);
    return reticleCache;
  };
  // Draws the marks at the view's scale. A mark thinner than its minPx is drawn minPx wide, on whole pixels when it is that
  // thin, so a fine line stays one crisp pixel; a dot is never under 0.6 px across its radius; a number under 7 px is left out.
  // range-day-eighteen: a second-focal-plane reticle keeps its size in the eye, so at power p each mark stands trueAtPower / p times
  // its true angle (the rule milDotMoa follows for the BugBuster); a first-focal-plane reticle, or one with no stated plane, 1.
  const sfpScale = () => { const r = sight.reticle; return r && r.focalPlane === 'second' && r.trueAtPower ? r.trueAtPower / mag : 1; };
  function drawReticle(g, size, k0, cx, cy) {
    const k = k0 * sfpScale();
    const X = (x) => cx + x * k, Y = (y) => cy + y * k;
    for (const m of reticleMarks()) {
      g.fillStyle = m.c; g.strokeStyle = m.c;
      if (m.t === 'line') {
        const lw = Math.max(m.minPx, m.w * k);
        if (m.vertical) {
          const y1 = Math.min(Y(m.y1), Y(m.y2)), y2 = Math.max(Y(m.y1), Y(m.y2));
          if (y2 < 0 || y1 > size) continue;
          let x = X(m.x1) - lw / 2; if (lw < 2) x = Math.round(X(m.x1) - 0.5);
          g.fillRect(x, y1, lw < 2 ? Math.round(lw) : lw, Math.max(0.5, y2 - y1));
        } else if (m.y1 === m.y2) {
          const x1 = Math.min(X(m.x1), X(m.x2)), x2 = Math.max(X(m.x1), X(m.x2));
          if (Y(m.y1) < -lw || Y(m.y1) > size + lw) continue;
          let y = Y(m.y1) - lw / 2; if (lw < 2) y = Math.round(Y(m.y1) - 0.5);
          g.fillRect(x1, y, Math.max(0.5, x2 - x1), lw < 2 ? Math.round(lw) : lw);
        } else { g.lineWidth = lw; g.beginPath(); g.moveTo(X(m.x1), Y(m.y1)); g.lineTo(X(m.x2), Y(m.y2)); g.stroke(); }
      } else if (m.t === 'path') {
        g.lineWidth = Math.max(m.minPx, m.w * k); g.lineJoin = 'miter';
        g.beginPath(); m.pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke();
      } else if (m.t === 'poly') {
        g.beginPath(); m.pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill();
      } else if (m.t === 'ring') {
        // a circle between two radii, broken at the top, bottom, left and right by gapDeg each
        const ro = Math.max(m.r2 * k, m.r1 * k + 1), ri = m.r1 * k, gap = ((m.gapDeg / 2) * Math.PI) / 180;
        for (let q = 0; q < 4; q++) {
          const a0 = (q * Math.PI) / 2 + gap, a1 = ((q + 1) * Math.PI) / 2 - gap;
          g.beginPath(); g.arc(cx, cy, ro, a0, a1); g.arc(cx, cy, ri, a1, a0, true); g.closePath(); g.fill();
        }
      } else if (m.t === 'dot') {
        const x = X(m.x), y = Y(m.y); if (x < -4 || x > size + 4 || y < -4 || y > size + 4) continue;
        g.beginPath(); g.arc(x, y, Math.max(0.6, (m.d * k) / 2), 0, Math.PI * 2); g.fill();
      } else if (m.t === 'text') {
        const px = m.h * k; if (px < 7) continue;
        const x = X(m.x), y = Y(m.y); if (x < -40 || x > size + 40 || y < -20 || y > size + 20) continue;
        g.font = `${px.toFixed(1)}px sans-serif`; g.textAlign = m.align || 'center'; g.textBaseline = 'middle'; g.fillText(m.s, x, y);
      }
    }
  }

  // A fine crosshair through the center and nothing more (range-day-thirteen: the Vortex's reticle, whose marks the maker's
  // drawing could not be read for; data/sights.json, marksNotDrawn). The same fine line as the mil-dot's.
  // range-day-eighteen: a crosshair with a centerDotMoa (the .22's Primary Arms CLx duplex, its posts not drawn) has that dot at
  // its center in its lit colour, sized as every mark of its focal plane is (sfpScale).
  function drawCrosshair(g, size, k, cx, cy) {
    g.strokeStyle = '#111'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, cy); g.lineTo(size, cy); g.moveTo(cx, 0); g.lineTo(cx, size); g.stroke();
    const r = sight.reticle;
    if (!r.centerDotMoa) return;
    g.fillStyle = LIT_COLORS[r.litColor] || INK;
    g.beginPath(); g.arc(cx, cy, Math.max(0.6, (r.centerDotMoa * sfpScale() * k) / 2), 0, Math.PI * 2); g.fill();
  }

  // Iron sights with a ring: the rear aperture's circle, dark and soft around it; the front post rising to the center.
  function drawRingAndPost(g, size, k, cx, cy) {
    const r = (ringMoa() * k) / 2;
    // range-day-thirty-three (Dan, 14 Dec 2026, yes to the last two iron kinds): the KNS peep is drawn as the part it is, and the FAB
    // front stands only as tall as the folding part, under the rear sight, which hides it outside the hole
    if (sight.rearBody) return drawPeepLeaf(g, size, k, cx, cy, r);
    if (sight.frontEars) drawFlipFront(g, size, k, cx, cy);
    // the aperture's disc: the ring is right at the eye, so its edge is a soft dark fade, its inner edge faintly paler where the sky reaches the metal
    const ring = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.25);
    ring.addColorStop(0, 'rgba(0,0,0,0)'); ring.addColorStop(0.3, 'rgba(25,26,28,0.55)'); ring.addColorStop(1, 'rgba(8,8,8,0.97)');
    g.fillStyle = ring;
    if (MATCH) {
      // range-day-twenty-eight: in the match's wide view the peep's housing is a dark disc a little under twice the large peep across,
      // its outer edge soft; past it the world shows
      const big = ((apertures ? Math.max(...apertures.map((a) => a.apertureMoa)) : sight.apertureMoa) * k) / 2;
      const R = Math.max(r * 1.4, big * STAGE.peepHousingTimesRing);
      const h = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, R);
      const at = (x) => Math.min(1, Math.max(0, (x - r * 0.9) / (R - r * 0.9)));
      h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(at(r), 'rgba(25,26,28,0.55)'); h.addColorStop(at(r * 1.25), 'rgba(8,8,8,0.97)');
      h.addColorStop(at(R * 0.85), 'rgba(8,8,8,0.97)'); h.addColorStop(1, 'rgba(8,8,8,0)');
      g.fillStyle = h; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    } else g.fillRect(0, 0, size, size);
    const w = sight.frontPostMoa * k;
    if (sight.frontEars) return; // drawn first, under the rear (range-day-thirty-three)
    if (sight.frontHood) return drawFront(g, size, k, cx, cy); // the hood at its own size (range-day-twelve)
    drawFront(g, size, k, cx, cy);
    // a sight without measured guards: the post's protective wings, blurred by nearness to the eye
    g.save();
    if ('filter' in g) g.filter = `blur(${(size * 0.008).toFixed(1)}px)`;
    g.fillStyle = 'rgba(20,20,20,0.4)';
    g.fillRect(cx - w * 2.6, cy - w * 0.4, w * 0.5, size); g.fillRect(cx + w * 2.1, cy - w * 0.4, w * 0.5, size);
    g.restore();
  }

  // range-day-thirty-three (Dan, 14 Dec 2026: yes to redrawing the AK 7.62's peep, "a hard-edged black box" in the survey): the KNS
  // rear peep as the eye sees it from the cheek, from the sight's rearBody figures. The round housing with the peep's hole in it,
  // its top the data's topAboveMoa above the aim; the leaf it rises from, square-shouldered, the data's width, with the notched
  // windage wheel on its face to the right; the AK's rear sight base under the leaf, widening to the ribbed dust cover at the foot
  // of the view, in the style of the AK notch sights; the world beside it all. It is near the eye, so soft, all but the hole, whose
  // ring is drawn as before (the data's aperture, faintly paler where the sky reaches the metal). The ball front is drawn first, so
  // the rear sight hides its stem below the hole, where before the stem ran down the box to the foot of the view. The aim, the
  // ball's and the hole's sizes are unchanged.
  function drawPeepLeaf(g, size, k, cx, cy, r) {
    const B = sight.rearBody, blur = size * 0.009, far = size + blur * 3;
    const hr = B.topAboveMoa * k, lw = (B.widthMoa * k) / 2, sh = cy + B.shoulderBelowMoa * k, foot = cy + B.heightMoa * k;
    const bw = (B.baseWidthMoa * k) / 2, bot = (B.bottomWidthMoa * k) / 2, hole = r * 1.25 + 2 * blur, lf = lw * 1.03;
    drawFront(g, size, k, cx, cy);
    // the rear sight on its own sheet, so the hole can be cut clean through every part of it
    const c2 = document.createElement('canvas'); c2.width = c2.height = Math.ceil(size); const h = c2.getContext('2d');
    if ('filter' in h) h.filter = `blur(${blur.toFixed(1)}px)`;
    // the base and the dust cover: dark steel seen a little from above, rounded across, its stamped ribs running toward the eye
    const rr = Math.min((bw - lf) * 0.6, (foot - sh) * 0.5);
    const outline = () => {
      h.beginPath(); h.moveTo(cx - lf, foot - 2 * blur); h.lineTo(cx + lf, foot - 2 * blur); h.lineTo(cx + lf, foot); h.lineTo(cx + bw - rr, foot);
      h.quadraticCurveTo(cx + bw, foot, cx + bw, foot + rr); h.lineTo(cx + bot, far); h.lineTo(cx - bot, far); h.lineTo(cx - bw, foot + rr);
      h.quadraticCurveTo(cx - bw, foot, cx - bw + rr, foot); h.lineTo(cx - lf, foot); h.closePath();
    };
    outline(); h.fillStyle = vGrad(h, foot, far, ['#3a3c3e', '#252627', '#151514', '#0e0e0d']); h.fill();
    h.save(); outline(); h.clip();
    h.fillStyle = hGrad(h, cx - bot, cx + bot, ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0.1)', 'rgba(150,156,162,0.16)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.45)']);
    h.fillRect(cx - bot, foot, 2 * bot, far - foot);
    const along = (f, w, c) => { h.strokeStyle = c; h.lineWidth = w; h.beginPath(); h.moveTo(cx + f * bw, foot); h.lineTo(cx + f * bot, far); h.stroke(); };
    for (const f of [-0.42, 0.42]) { along(f, Math.max(1, blur * 0.5), 'rgba(0,0,0,0.5)'); along(f + 0.05 * Math.sign(f), Math.max(1, blur * 0.3), 'rgba(150,156,162,0.22)'); }
    h.fillStyle = 'rgba(0,0,0,0.4)'; h.fillRect(cx - bot, foot + (far - foot) * 0.22, 2 * bot, Math.max(1, blur * 0.4));
    h.restore();
    // the leaf: square shoulders a little rounded, its sides sloping out a little to its foot, its rear face in shade
    const cr = Math.min(lw * 0.12, (foot - sh) * 0.3);
    h.beginPath(); h.moveTo(cx - lw + cr, sh); h.lineTo(cx + lw - cr, sh); h.quadraticCurveTo(cx + lw, sh, cx + lw, sh + cr);
    h.lineTo(cx + lf, foot); h.lineTo(cx - lf, foot); h.lineTo(cx - lw, sh + cr); h.quadraticCurveTo(cx - lw, sh, cx - lw + cr, sh); h.closePath();
    h.fillStyle = vGrad(h, sh, foot, ['#2a2c2e', '#1a1a19', '#121211']); h.fill();
    // its shoulders catch the sky; a shadow line where it stands on the base
    h.fillStyle = 'rgba(130,138,146,0.4)'; h.fillRect(cx - lw + cr, sh, lw - cr - hr * 0.9, blur * 0.6); h.fillRect(cx + hr * 0.9, sh, lw - cr - hr * 0.9, blur * 0.6);
    h.fillStyle = 'rgba(0,0,0,0.35)'; h.fillRect(cx - lf, foot - blur * 0.3, 2 * lf, blur * 0.6);
    // the windage wheel on the leaf's face: a disc with its notches round the rim, its upper edge lit
    const W = B.wheel, wx = cx + W.rightMoa * k, wy = cy + W.downMoa * k, wr = W.radiusMoa * k;
    h.fillStyle = vGrad(h, wy - wr, wy + wr, ['#3a3c3f', '#222325', '#151515']); h.beginPath(); h.arc(wx, wy, wr, 0, Math.PI * 2); h.fill();
    h.strokeStyle = 'rgba(0,0,0,0.6)'; h.lineWidth = Math.max(1, wr * 0.09);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; h.beginPath(); h.moveTo(wx + Math.cos(a) * wr * 0.78, wy + Math.sin(a) * wr * 0.78); h.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr); h.stroke(); }
    h.strokeStyle = 'rgba(150,156,162,0.3)'; h.lineWidth = Math.max(1, blur * 0.4); h.beginPath(); h.arc(wx, wy, wr * 0.96, Math.PI * 1.1, Math.PI * 1.9); h.stroke();
    // the round housing rising out of the leaf's top, its top the data's height over the aim, its rim lit where the sky reaches it
    h.fillStyle = vGrad(h, cy - hr, cy + hr, ['#303235', '#1e1f20', '#141413']); h.beginPath(); h.arc(cx, cy, hr, 0, Math.PI * 2); h.fill();
    h.strokeStyle = 'rgba(140,148,156,0.35)'; h.lineWidth = Math.max(1, blur * 0.6); h.beginPath(); h.arc(cx, cy, hr - blur * 0.5, Math.PI * 1.05, Math.PI * 1.95); h.stroke();
    // the hole cut clean through it, then laid on the view
    h.filter = 'none'; h.globalCompositeOperation = 'destination-out'; h.beginPath(); h.arc(cx, cy, hole, 0, Math.PI * 2); h.fill();
    g.drawImage(c2, 0, 0);
    // the hole's own edge, as before: a soft dark fade from the data's aperture out to the housing's metal
    const ring = g.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.25);
    ring.addColorStop(0, 'rgba(0,0,0,0)'); ring.addColorStop(0.3, 'rgba(25,26,28,0.55)'); ring.addColorStop(1, 'rgba(8,8,8,0.97)');
    g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, hole, 0, Math.PI * 2); g.fill();
  }

  // range-day-thirty-three (Dan, 14 Dec 2026: yes to redrawing "the flip-up's front wings that run to the foot of the view"): the FAB
  // front as the folding part stands, from the sight's frontEars and frontBase figures. The post and its two guards (the data's
  // widths, gap and tops, drawn by drawFront) end at the guards' foot, the data's heightMoa under their tops; under them the base
  // clamps the Tavor's top rail, which runs toward the eye, wider and softer, its slots across it, to the foot of the view. Drawn
  // first: the rear sight, right at the eye, is drawn over it and hides all of it outside the hole, as through the real peep, where
  // before the guards and the post were drawn over the rear and ran to the foot of the view. The aim and every size that aims are
  // unchanged.
  function drawFlipFront(g, size, k, cx, cy) {
    const e = sight.frontEars, b = sight.frontBase, far = size + 8;
    const earFoot = cy + (e.heightMoa - e.topAboveMoa) * k, baseFoot = earFoot + b.heightMoa * k;
    const bw = (b.widthMoa * k) / 2, rw = (b.railWidthMoa * k) / 2, rb = (b.railBottomWidthMoa * k) / 2;
    g.save(); g.beginPath(); g.rect(0, 0, size, earFoot); g.clip(); drawFront(g, size, k, cx, cy); g.restore();
    // the rail, from under the base toward the eye: dark, rounded across, its top lit down the middle, its cross slots closer
    // together far away; near the eye it is soft
    soft(g, size * 0.006, () => {
      poly(g, [[cx - rw, baseFoot - 2], [cx + rw, baseFoot - 2], [cx + rb, far], [cx - rb, far]], vGrad(g, baseFoot, far, ['#2a2b2d', '#1b1c1d', '#101010']));
      g.fillStyle = hGrad(g, cx - rb, cx + rb, ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0.1)', 'rgba(150,156,162,0.14)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.5)']);
      g.beginPath(); g.moveTo(cx - rw, baseFoot); g.lineTo(cx + rw, baseFoot); g.lineTo(cx + rb, far); g.lineTo(cx - rb, far); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.5)';
      for (let i = 1; i < 10; i++) { const f = Math.pow(i / 10, 1.6), y = baseFoot + (far - baseFoot) * f, w = rw + (rb - rw) * f; g.fillRect(cx - w * 0.8, y, w * 1.6, Math.max(1, (far - baseFoot) * 0.02 * (0.4 + f))); }
    });
    // the base: a black polymer clamp a little wider than the guards, its upper edge lit, its foot in the rail's shadow
    soft(g, size * 0.0016, () => {
      const top = earFoot - 2, cr = Math.min(bw * 0.15, (baseFoot - earFoot) * 0.3);
      g.beginPath(); g.moveTo(cx - bw + cr, top); g.lineTo(cx + bw - cr, top); g.quadraticCurveTo(cx + bw, top, cx + bw, top + cr);
      g.lineTo(cx + bw, baseFoot); g.lineTo(cx - bw, baseFoot); g.lineTo(cx - bw, top + cr); g.quadraticCurveTo(cx - bw, top, cx - bw + cr, top); g.closePath();
      g.fillStyle = vGrad(g, top, baseFoot, ['#2c2d2e', '#1a1a1a', '#121212']); g.fill();
      g.fillStyle = 'rgba(140,146,152,0.3)'; g.fillRect(cx - bw + cr, top, 2 * (bw - cr), Math.max(1, size * 0.002));
      // the ribs on the guards run down into the base: a groove under each guard
      g.fillStyle = 'rgba(0,0,0,0.45)';
      for (const s of [-1, 1]) g.fillRect(cx + s * ((e.gapMoa / 2 + e.widthMoa / 2) * k) - 1, top, 2, (baseFoot - top) * 0.6);
    });
  }

  // --- the shot -----------------------------------------------------------------------------
  // fire(): the player's shot, from where the reticle points now. The tests'
  // door, fire(seed), takes the aim from the hold alone (no wander, no
  // breathing, no recoil) and a seeded draw, so two shots can be compared;
  // the bullet still flies through the engine exactly as the player's does
  // (the gusts are read at the clock's zero, so the wind is the same too).
  // The box. When it is empty the screen says so and stays: "Open another box" goes on with the same day; nothing moves by itself.
  const boxEmpty = () => Boolean(day.endedAt) || day.box.left <= 0;
  const rounds = () => { if (MATCH) { matchRounds(); return; } $('rounds').textContent = RD.roundsText(day); $('fire').classList.toggle('spent', boxEmpty()); $('another-box-row').hidden = !boxEmpty(); };
  // The engine's inputs for a shot at target p now (a seed makes the shot's draw repeatable, for the tests).
  const shotInputs = (p, load, seed) => ({
    rand: seed == null ? undefined : E.seeded(seed),
    load, drag: d.physics.dragTables, powder: d.physics.powderTemperature,
    rifle: { sightHeightIn: rifle.sightHeightIn[sightId], boreOffsetMoa: { up: rifle.boreOffsetMoa.up + leafMoa(), right: rifle.boreOffsetMoa.right } },
    sight: { clickMoa: sight.clickMoa, windageClickMoa: sight.windageClickMoa, elevationClicks: setting.elevationClicks, windageClicks: setting.windageClicks },
    targetYards: p.yards, targetRiseFt: riseOf(p), conditions: RD.conditionsOf(weather), wind: weather.wind, t0: seed == null ? now : 0,
  });
  function fire(seed) {
    if (MATCH) return matchFire(seed);
    if (spotting) return; // at the spotting scope the rifle is not fired: Fire is not there, and no other door fires it
    if (lineWide()) { $('result').innerHTML = leaning ? 'The rifle is in your shoulder; your cheek is not yet down on the stock. Tap <strong>Steady</strong> again to get down behind the sight, then fire.' : 'Your head is up over the rifle. Tap <strong>Steady</strong> to pick it up into your shoulder, and again to get down behind the sight; then fire.'; return; } // range-day-thirty-one
    if (pending.length > 2) return;
    if (boxEmpty()) { $('result').textContent = `The box of ${day.box.size} is empty. Open another box to go on, or pack up; the day's page has every shot.`; return; }
    if (!RD.takeRounds(day, 1)) { rounds(); return; }
    rounds();
    // the shot timer, if it runs: this shot's moment from the beep, taken at the trigger pull (range-day-twenty-four)
    if (timerT0 != null && RD.runningTimer(day)) { RD.timerShot(day, day.shots.length + pending.length + 1, timerNow() - timerT0); showTimer(); }
    const p = plate(), load = RD.loadFor(d, rifleId, loadId); // a build's speed for this load (public/builds.js); a rifle as fitted, the load itself
    // Everything the row and the book record is read now, at the trigger pull, never after.
    const call = windCall();
    const shown = RD.showConditions();
    const setAt = { ...setting };
    const zeroAt = RD.getZero(rifleId, sightId, loadId);
    const first = day.shots.length === 0 && pending.length === 0;
    // Where the reticle points, in MOA from the plate's center, at the trigger pull.
    const aim = seed == null ? center() : { up: hold.up, right: hold.right };
    const aimUp = aim.up, aimRight = aim.right;
    const r = E.shoot(shotInputs(p, load, seed));
    lastShotInput = { targetYards: p.yards, targetRiseFt: riseOf(p), sightHeightIn: rifle.sightHeightIn[sightId], muzzleFps: r.muzzleFps, tempF: weather.tempF, timeS: r.timeS };
    RD.shotSound(1, RD.soundProfile(d, rifleId, loadId));
    flash = 0.9;
    recoil.up += 14 * RD.recoilOf(d, rifleId, loadId) * (0.8 + Math.random() * 0.4); recoil.right += 4 * RD.recoilOf(d, rifleId, loadId) * (0.5 + Math.random());
    lastShotAt = now;
    const ipm = inchPerMoa(p.yards);
    const entry = { n: log.length + 1, yards: p.yards, target: p.kind, el: setAt.elevationClicks, wd: setAt.windageClicks, leaf: leaf ? leaf.settingsMeters[setAt.leafIx || 0] : undefined, zoom: mag, heldUp: Math.round(aimUp * 10) / 10, heldRight: Math.round(aimRight * 10) / 10, day: day.id, tempF: weather.tempF, call: call.from == null ? null : { from: call.from, mph: call.from === 'none' ? 0 : call.mph }, conditionsShown: shown, aim: aimMode };
    // The shot's number in the day is given now, at the trigger pull, so two bullets in the air keep the order they were fired in.
    const shot = { n: day.shots.length + pending.length + 1, place: 'line', yards: p.yards, target: p.kind, sight: sightId, elevationClicks: setAt.elevationClicks, windageClicks: setAt.windageClicks, elevationMoa: Math.round((setAt.elevationClicks * sight.clickMoa + leafMoa()) * 100) / 100, windageMoa: Math.round(setAt.windageClicks * sight.windageClickMoa * 100) / 100, leaf: entry.leaf ?? null, zero: zeroAt && zeroAt !== RD.store.FAILED ? { zeroYards: zeroAt.zeroYards, elevationClicks: zeroAt.elevationClicks, windageClicks: zeroAt.windageClicks, leafIx: leaf ? (zeroAt.leafIx || 0) : null, leaf: leaf ? leaf.settingsMeters[zeroAt.leafIx || 0] : null, elevationMoa: Math.round((zeroAt.elevationClicks * sight.clickMoa + (leaf ? leaf.moaAbove100[zeroAt.leafIx || 0].moaAbove100 : 0)) * 100) / 100 } : null, heldUpMoa: entry.heldUp, heldRightMoa: entry.heldRight, windCall: entry.call, conditionsShown: shown, first,
      // range-day-thirteen, for playing a day back: the bullet's time of flight in seconds exactly as the engine gave it, and the key of the
      // target it was fired at (a plate's index, "0", "1", …, or a near target's "near-0", …). Older shots have neither.
      flightS: r.timeS, targetKey: p.key,
      // range-day-thirty-seven: a pistol fired from the rifle line (not its bay) says so; nothing else does
      ...(ON_RIFLE_LINE ? { stand: 'rifle line' } : {}),
      // range-day-sixteen: how the shot was aimed, "drag" or "tilt" (a shot without it was aimed by drag)
      aim: aimMode };
    $('cold-line').hidden = true;
    if (!r.reached) {
      entry.where = `into the ground before the ${p.kind === 'paper' ? 'paper' : 'plate'}`; entry.hit = false;
      pending.push({ at: now + r.timeS, entry, shot, t: p, rightMoa: aimRight, upMoa: -(p.heightIn / ipm) * 2, yards: p.yards, hit: false, dist: p.yards });
    } else {
      // The bullet lands where the reticle pointed plus the engine's offset.
      const wUpIn = r.hit.upIn + aimUp * ipm, wRightIn = r.hit.rightIn + aimRight * ipm;
      // range-day-thirty-one: a mover is met where it stands when the bullet arrives (the trigger pull plus the engine's flight
      // time), so the strike is counted from the plate's centre at that moment; every other target stands where it stood.
      const met = p.mover ? MV.at(p.mover, now + r.timeS) : null;
      const upIn = met ? wUpIn - (met.riseFt - p.riseFt) * 12 : wUpIn, rightIn = met ? wRightIn - met.offYd * 36 : wRightIn;
      // On steel, a hit is on the plate; on paper, `hit` means on the sheet (the same rectangle test).
      const hit = Math.abs(upIn) <= p.heightIn / 2 && Math.abs(rightIn) <= p.widthIn / 2;
      const near = p.kind === 'paper' ? RD.nearestMark(upIn, rightIn, P) : null;
      entry.hit = hit;
      entry.where = p.kind === 'paper' ? (hit ? `on paper (${RD.offText(near.upIn, near.rightIn, near.mark)})` : `miss: off the paper, ${RD.whereText(upIn, rightIn)}`) : hit ? `hit (${RD.offText(upIn, rightIn)})` : `miss: ${RD.whereText(upIn, rightIn)}`;
      entry.upIn = upIn; entry.rightIn = rightIn; // full precision: the hit test and the tests use these; the words above are what the screen shows
      pending.push({ at: now + r.timeS, entry, shot, t: p, near, rightMoa: wRightIn / ipm, upMoa: wUpIn / ipm, yards: p.yards, hit, upIn, rightIn, dist: p.yards, mach: r.mach, met });
    }
    $('result').textContent = `Shot ${entry.n} away at ${p.yards} yards…${day.box.left === 0 ? ' That was the last round in the box.' : ''}`;
  }
  function land(s) {
    if (s.match) { landMatch(s); return; }
    const soundBack = (s.dist * 3) / E.speedOfSound(weather.tempF);
    const paper = s.t.kind === 'paper';
    // A hit on steel marks the plate and rings; a bullet through paper makes no ring, only the thud of the bank behind it.
    if (s.hit && !paper) { if (scene) scene.strike(s.t.steelIx, s.upIn, s.rightIn); RD.ringSound(soundBack, Math.max(0.15, 1 - s.dist / 1300)); }
    else if (s.hit) RD.thudSound(soundBack, 0.08);
    else { dust.push({ t: s.t, rightMoa: s.rightMoa, upMoa: s.upMoa, bornAt: now, yards: s.yards }); RD.thudSound(soundBack, Math.max(0.05, 0.5 - s.dist / 2500)); }
    log.push(s.entry);
    if (!RD.setLog(rifleId, sightId, loadId, log)) $('zero-note').textContent = 'Shot log not saved on this device (storage is off); it holds for this page only.';
    // The day's record of the shot, the book line for a hit, the cold-bore line for the day's first shot at a plate.
    const shot = { ...s.shot, hit: Boolean(s.hit), reached: s.upIn != null, upIn: s.upIn != null ? Math.round(s.upIn * 100) / 100 : null, rightIn: s.rightIn != null ? Math.round(s.rightIn * 100) / 100 : null, book: false, coldBore: false };
    const n = s.shot.n;
    const id = `${day.id}:${n}`;
    const base = { id, day: day.id, n, at: new Date().toISOString(), on: day.date, course: courseId, yards: shot.yards, target: shot.target, elevationClicks: shot.elevationClicks, windageClicks: shot.windageClicks, leaf: shot.leaf, windCall: shot.windCall, tempF: weather.tempF, upIn: shot.upIn, rightIn: shot.rightIn };
    let notes = [];
    // The book holds hits on steel: a shot on paper writes no line there.
    if (shot.hit && !paper && !shot.conditionsShown) {
      shot.book = RD.addBookLine(rifleId, sightId, loadId, { ...base, sight: undefined, elevationMoa: shot.elevationMoa, windageMoa: shot.windageMoa, zero: shot.zero, heldUpMoa: shot.heldUpMoa, heldRightMoa: shot.heldRightMoa });
      notes.push(shot.book ? 'Written in the book.' : 'Not written in the book: the browser refused its storage.');
    } else if (shot.hit && !paper) notes.push('Not in the book: the conditions were shown.');
    if (shot.first && !shot.conditionsShown) {
      shot.coldBore = RD.addColdBore(rifleId, loadId, { ...base, sight: sightId, load: loadId, hit: shot.hit });
      notes.push(shot.coldBore ? 'The day\'s first shot: in the cold-bore record.' : 'Not in the cold-bore record: the browser refused its storage.');
    } else if (shot.first) notes.push('The day\'s first shot, but the conditions were shown: not in the cold-bore record.');
    delete shot.first;
    const rec = RD.recordShot(day, shot);
    if (paper && scene) scene.setPaper(s.t.paperIx, holesOf(s.t));
    if (!rec.saved) notes.push('The day is not saved on this device (the browser refused its storage).');
    if (day.box.left <= 0 && !pending.length) notes.push(`The box of ${day.box.size} is empty: open another box to go on, or pack up.`);
    rounds(); bookLine();
    const sub = s.mach != null && s.mach < 1.2 ? ` The bullet arrived at Mach ${s.mach.toFixed(2)}${s.mach < 1 ? ', below the speed of sound' : ', nearly down to the speed of sound'}.` : '';
    $('result').innerHTML = (paper && s.hit ? `<strong>On paper</strong> at ${s.dist} yards, ${RD.esc(RD.offText(s.near.upIn, s.near.rightIn, s.near.mark))}.${sub}` : s.hit ? `<strong>Hit</strong> at ${s.dist} yards, ${RD.esc(RD.offText(s.upIn, s.rightIn))}. The ring comes back ${soundBack.toFixed(1)} s later.${sub}` : `<strong>Miss</strong> at ${s.dist} yards: ${RD.esc(s.entry.where.replace('miss: ', ''))}. Watch the dust.${sub}`) + (notes.length ? ` ${RD.esc(notes.join(' '))}` : '');
    renderLog();
  }
  // A shot in flight is already decided (the engine flew it at the trigger
  // pull; the flight is the wait for the result), so leaving the screen
  // lands every shot still in the air first: nothing fired is lost to Pack
  // up, a tap on another page, or the app being closed.
  function landAll() {
    pending.sort((a, b) => a.at - b.at);
    while (pending.length) land(pending.shift());
  }
  window.addEventListener('pagehide', landAll);
  // The book for the plate now chosen: the newest unstruck line for this
  // rifle, sight and load at that distance, or what the nearest distances
  // with lines are. It only shows his own hits; it never turns a knob.
  function bookLine() {
    const y = plate().yards;
    if (plate().kind === 'paper') { $('book-line').innerHTML = `<a href="/book${RD.params(c)}">Book</a>: paper is read on the sheet; the book holds hits on steel.`; return; }
    const href = `/book${RD.params(c)}&yards=${y}`;
    if (RD.bookReadFailed(rifleId, sightId, loadId)) { $('book-line').innerHTML = `<a href="${href}">Book</a>: not saved on this device (the browser refused its storage).`; return; }
    const lines = RD.bookAt(rifleId, sightId, loadId, y).slice(0, 1); // the newest line only; the rest stay in the book
    if (!lines.length) {
      const n = RD.bookNeighbours(rifleId, sightId, loadId, y);
      const near = [n.below != null ? `${n.below} yards below` : null, n.above != null ? `${n.above} yards above` : null].filter(Boolean);
      $('book-line').innerHTML = `<a href="${href}">Book</a>: nothing in the book at ${y} yards yet${near.length ? `; the nearest lines are at ${near.join(' and ')}` : ''}.`;
      return;
    }
    const one = (l) => `${RD.sign(l.elevationClicks)}/${RD.sign(l.windageClicks)} clicks${l.leaf != null ? `, leaf ${l.leaf / 100}` : ''}, held ${RD.heldText(l.heldUpMoa, l.heldRightMoa)}, wind ${RD.windCallText(l.windCall)}, ${l.tempF} F, ${RD.dateText(l.on)}`;
    $('book-line').innerHTML = `<a href="${href}">Book, ${y} yards</a>: ${lines.map((l) => RD.esc(one(l))).join(' · ')}`;
  }
  // Before the day's first shot at a plate: it goes in the cold-bore record.
  function coldLine() {
    const first = day.shots.length === 0 && pending.length === 0 && !day.endedAt;
    $('cold-line').hidden = !first;
    if (first) $('cold-line').textContent = RD.showConditions() ? 'The day\'s first shot is next. With "Show the conditions" on it will not go in the cold-bore record.' : 'The day\'s first shot is next: it goes in the cold-bore record.';
  }
  function renderLog() {
    const body = $('log').querySelector('tbody');
    body.innerHTML = log.slice().reverse().map((e) => `<tr class="${e.hit ? 'hit' : 'miss'}"><td>${e.n}</td><td>${e.yards}${e.target === 'paper' ? ' paper' : ''}</td><td>${RD.sign(e.el)}</td><td>${RD.sign(e.wd)}${e.leaf != null ? ` · leaf ${e.leaf / 100}` : ''}</td><td>${e.zoom}×</td><td>${RD.heldText(e.heldUp, e.heldRight)}</td><td>${e.call === undefined ? '' : RD.esc(RD.windCallText(e.call))}</td><td>${RD.esc(e.where)}${e.conditionsShown ? ' (conditions shown)' : ''}</td></tr>`).join('');
  }

  // --- the setting: Show the conditions -----------------------------------------------------------
  function conditions() {
    const on = RD.showConditions();
    $('show-conditions').checked = on;
    if (!on) { $('conditions').textContent = ''; return; }
    const p = plate(), load = RD.loadFor(d, rifleId, loadId);
    const base = { load, drag: d.physics.dragTables, powder: d.physics.powderTemperature, sightHeightIn: rifle.sightHeightIn[sightId], elevationMoa: setting.elevationClicks * sight.clickMoa + rifle.boreOffsetMoa.up + leafMoa(), windageMoa: setting.windageClicks * sight.windageClickMoa + rifle.boreOffsetMoa.right, targetYards: p.yards, targetRiseFt: riseOf(p), conditions: RD.conditionsOf(weather), t0: now };
    const still = E.fly({ ...base, wind: [] }), windy = E.fly({ ...base, wind: weather.wind });
    const lines = [
      `Air: ${weather.tempF} F, ${weather.pressureInHg} inHg at ${weather.altitudeFt} ft, humidity ${Math.round(weather.humidity * 100)}%${weather.santaAna ? ', a Santa Ana day' : ''}. Muzzle speed today ${still.muzzleFps.toFixed(0)} fps (the load's ${load.muzzleFps} at ${d.physics.powderTemperature.referenceTempF} F).`,
      ...weather.wind.map((w, i) => `Wind, ${['near', 'middle', 'far'][i]} stretch (${Math.round(w.fromYards)}–${Math.min(Math.round(w.toYards), course.steelTo)} yd): ${w.speedMph} mph ${RD.windWord(w.fromDegrees)}, gusting ${w.gustMph} mph every ${w.periodS} s.`),
      still.reached ? `Engine, ${p.yards} yd, this sight setting, no spread: ${RD.whereText(still.hit.upIn, still.hit.rightIn)} of the aim with no wind; with the wind ${RD.whereText(windy.hit.upIn, windy.hit.rightIn)} (drift ${(windy.hit.rightIn - still.hit.rightIn).toFixed(1)} in). Flight ${still.timeS.toFixed(2)} s, ${still.speedFps.toFixed(0)} fps at the plate (Mach ${still.mach.toFixed(2)}).` : `Engine: with this sight setting the bullet does not reach ${p.yards} yards.`,
      `${p.kind === 'paper' ? 'Paper' : 'Plate'} ${p.yards} yd sits ${riseOf(p).toFixed(0)} ft above the line (${((losAngle(p) * 180) / Math.PI).toFixed(1)}°); 1 MOA there is ${inchPerMoa(p.yards).toFixed(1)} in.`,
    ];
    $('conditions').textContent = lines.join('\n');
  }

  // --- controls -----------------------------------------------------------------------------------------
  // The leaf's angle above its 100 m setting, which the bore takes like any click: through the engine, as part of the elevation.
  const leafMoa = () => (leaf ? leaf.moaAbove100[setting.leafIx || 0].moaAbove100 : 0);
  function showSetting() {
    $('el-text').textContent = RD.clicksText(setting.elevationClicks, sight.clickMoa, 'up', 'down');
    $('wd-text').textContent = RD.clicksText(setting.windageClicks, sight.windageClickMoa, 'right', 'left');
    const extra = leaf ? `Leaf ${RD.leafText(leaf, setting.leafIx || 0)}` : magnifier ? (magnifierIn() ? `Magnifier in (${magnifier.magnification}×)` : 'Magnifier out (1×)') : apertures ? `${apertures[apertureIx()].name === 'small' ? 'Small' : 'Large'} rear aperture` : '';
    $('setting-line').textContent = RD.settingLine(setting, sight, extra);
    if (magnifier) $('magnifier').textContent = magnifierIn() ? `Magnifier is in (${magnifier.magnification}×): flip it out` : 'Magnifier is out (1×): flip it in';
    if (apertures) $('aperture').textContent = apertureIx() === 0 ? 'Large rear aperture: flip to the small one' : 'Small rear aperture: flip to the large one';
    if (leaf) $('leaf-text').textContent = RD.leafText(leaf, setting.leafIx || 0);
    conditions();
  }
  const storeSetting = () => { if (!RD.setSight(rifleId, sightId, setting)) $('zero-note').textContent = 'Sight setting not saved on this device: the browser refused to store it. It holds while this page is open.'; };
  if (leaf) {
    $('leafrow').hidden = false; $('leaf-words').hidden = false;
    const moveLeaf = (delta) => {
      const ix = (setting.leafIx || 0) + delta;
      if (ix < 0 || ix >= leaf.settingsMeters.length) { $('result').textContent = `The leaf is at the end of its slide (${leaf.settingsMeters[ix < 0 ? 0 : leaf.settingsMeters.length - 1]} m).`; return; }
      setting = { ...setting, leafIx: ix }; RD.clickSound(); showSetting(); zeroNote(); storeSetting();
    };
    $('leaf-up').addEventListener('click', () => moveLeaf(1));
    $('leaf-down').addEventListener('click', () => moveLeaf(-1));
  }
  if (apertures) {
    $('aperturerow').hidden = false;
    $('aperture').addEventListener('click', () => { setting = { ...setting, aperture: (apertureIx() + 1) % apertures.length }; RD.clickSound(); showSetting(); storeSetting(); });
  }
  if (magnifier) {
    $('magrow').hidden = false;
    $('magnifier').addEventListener('click', () => { setting = { ...setting, magnifier: !magnifierIn() }; RD.clickSound(); showSetting(); storeSetting(); });
  }
  // The knobs: a press is one click, holding repeats, the coarse pair moves a whole MOA; the limits stop them.
  const turnKnob = RD.wireKnobs(document, sight, () => setting, (which, next) => {
    setting = { ...setting, [which]: next };
    RD.clickSound(); showSetting(); zeroNote(); storeSetting();
  }, (text) => { $('result').textContent = text; });
  // Choosing the target (range-day-twenty-six): one path for every way a target is chosen. By hand (the picker, the controller's
  // bumpers, the tests' door) the view jumps onto the target's center, as it always has. By the aim (autoPick below) the view
  // stays exactly where it points and only the target it is counted against changes: the hold, and a tilt's or a drag's starting
  // point, are re-expressed from the new target's center, so nothing on the screen moves.
  let pickedBy = null; // null at the start, 'hand' or 'aim': said in the view's corner
  function chooseTarget(key, how) {
    const next = targets.find((t) => t.key === key);
    if (!next) { $('plate').value = target.key; return; }
    if (how === 'aim') {
      const at = plateAt(next); // the new target's center from the old one's, in MOA
      hold.up -= at.up; hold.right -= at.right;
      tiltBase.up -= at.up; tiltBase.right -= at.right;
      if (drag && drag.a === hold) { drag.up -= at.up; drag.right -= at.right; }
      look.up -= at.up; look.right -= at.right; lookBase.up -= at.up; lookBase.right -= at.right;
    } else { hold.up = 0; hold.right = 0; spotAim.up = 0; spotAim.right = 0; look.up = 0; look.right = 0; if (drag && drag.a === look) drag = null; }
    target = next; pickedBy = how;
    if ($('plate').value !== key) $('plate').value = key;
    if (how !== 'aim') recenterTilt();
    auto.key = null;
    conditions(); bookLine(); paperRow(); showPicked();
  }
  $('plate').addEventListener('change', (e) => chooseTarget(e.target.value, 'hand'));
  // The target chosen, in the view's top right corner, in both ways of holding the phone, and how it came to be chosen.
  function showPicked() {
    const el = $('target-tag'); if (!el) return;
    el.hidden = PLAYBACK;
    el.textContent = `${MATCH ? Math.round(target.dist) : target.yards} yards ${target.noShoot ? 'no-shoot' : target.kind === 'paper' ? 'paper' : 'steel'}${pickedBy === 'aim' ? ' · by aim' : pickedBy === 'hand' ? ' · picked' : ''}`;
  }
  // The automatic pick (range-day-twenty-six, Dan's direction: the line works out which target he is aiming at, with no setting in
  // the picker). Each frame the line of sight (the reticle's center: the hold with its wander, breathing and recoil) is placed:
  //   1. On a target's own silhouette (its rectangle, where a mover is now): that target, whichever is chosen. Where two silhouettes
  //      overlap (range-day-thirty-four: the canyon's 550-yard mover crosses in front of the 800-yard plate) the nearer one, the
  //      one in front, is the one seen. Before range-day-thirty-four the chosen target kept any aim inside its widened area, even one
  //      on another target's silhouette, so during that crossing a dead-on aim at the mover could not pick it (and the reverse).
  //   2. On no silhouette: among the targets whose area holds the aim (the rectangle grown by a quarter of its size on every side,
  //      at least half a minute of angle and at least AUTO_GROW_PX on the screen), the one whose silhouette is nearest by angle;
  //      the chosen target keeps the pick while it is within AUTO_KEEP_PX of the nearest, so it never flaps between two neighbors.
  // A candidate becomes the chosen target once the aim has stayed with it for AUTO_DWELL_S of the line's clock, so a sweep across
  // targets changes nothing; the dwell goes on counting while the aim stays inside the candidate's grown area and on no other
  // silhouette, so the aim's wander off a small plate's edge does not start it again. A hold off every target (holding over,
  // holding for wind) keeps the target chosen. A pick by hand stands until the aim settles on another target. At the spotting
  // scope and in a day played back, nothing is picked by aim.
  // range-day-thirty-four, after Dan's phone check ("Reliably picking up with a strong magnification, harder with, say, an
  // ACOG", aiming by touch): the margin is also at least AUTO_GROW_PX screen pixels at the view's present scale. Through a 4x
  // ACOG a 1,000-yard plate is about two pixels wide and half a minute of angle is under one, so a fingertip's aim just off the
  // plate counted for nothing; at 9x the same plate is drawn several times larger. Off every silhouette the nearest target by
  // angle wins, and the chosen one keeps the pick unless another is nearer by more than AUTO_KEEP_PX (no flapping at a midpoint).
  const AUTO_DWELL_S = 0.5, AUTO_GROW = 0.25, AUTO_GROW_MIN_MOA = 0.5, AUTO_GROW_PX = 8, AUTO_KEEP_PX = 3;
  const auto = { key: null, since: 0 };
  const pickable = (t) => !(MATCH && t.away); // the match: a target behind the player, behind a wall, or a steel already down is never picked
  const farOf = (t) => (MATCH && t.dist != null ? t.dist : t.yards);
  // How far the aim c stands off a target, in its own half-sizes (1 at the silhouette's edge), and in MOA outside the silhouette
  function aimOff(t, c) {
    const at = posOf(t), m = plateMoa(t); // range-day-thirty-one: a mover where it is now
    const ox = Math.abs(c.right - at.right), oy = Math.abs(c.up - at.up);
    const least = Math.max(AUTO_GROW_MIN_MOA, AUTO_GROW_PX / pxPerMoa());
    const gw = m.w / 2 + Math.max(least, (m.w / 2) * AUTO_GROW), gh = m.h / 2 + Math.max(least, (m.h / 2) * AUTO_GROW);
    return { on: ox <= m.w / 2 && oy <= m.h / 2, grown: ox <= gw && oy <= gh, edge: Math.hypot(Math.max(0, ox - m.w / 2), Math.max(0, oy - m.h / 2)) };
  }
  // The target whose silhouette holds the aim (the nearest, where silhouettes overlap), or null
  function onSilhouette(c) {
    let on = null;
    for (const t of targets) if (pickable(t) && aimOff(t, c).on && (!on || farOf(t) < farOf(on))) on = t;
    return on;
  }
  function aimedTarget(c) {
    const on = onSilhouette(c);
    if (on) return on;
    let best = null, bestD = Infinity;
    for (const t of targets) {
      if (!pickable(t)) continue;
      const o = aimOff(t, c);
      if (o.grown && o.edge < bestD) { bestD = o.edge; best = t; }
    }
    if (best && best !== target && pickable(target)) {
      const mine = aimOff(target, c);
      if (mine.grown && mine.edge <= bestD + AUTO_KEEP_PX / pxPerMoa()) return target;
    }
    return best;
  }
  function autoPick() {
    if (spotting || PLAYBACK || lineWide() || (MATCH && !mounted)) { auto.key = null; return; }
    const c = center();
    let t = aimedTarget(c);
    if (auto.key && (!t || t.key !== auto.key)) {
      const cand = targets.find((x) => x.key === auto.key);
      if (cand && cand !== target && pickable(cand) && aimOff(cand, c).grown && !onSilhouette(c)) t = cand; // wander off its edge: keep counting
    }
    if (!t || t === target) { auto.key = null; return; }
    if (auto.key !== t.key) { auto.key = t.key; auto.since = now; return; }
    if (now - auto.since >= AUTO_DWELL_S) chooseTarget(t.key, 'aim');
  }
  // Going to the spotting scope and back. Nothing on the page moves: the scope's zoom takes the glass control's cell, the button
  // keeps its size, and "Back to the rifle" stands in the bar where Steady and Fire stood (they are hidden and cannot be pressed).
  const spotZoomText = () => { $('spot-zoom-text').textContent = `${Math.round(spotMag)}×`; };
  $('spot-zoom').min = SP.zoom.low; $('spot-zoom').max = SP.zoom.high; $('spot-zoom').step = SP.zoomStep; $('spot-zoom').value = spotMag; spotZoomText();
  function setSpotting(on) {
    spotting = Boolean(on);
    if (spotting) { spotAim.up = 0; spotAim.right = 0; steadyOff(); }
    $('spotting').textContent = spotting ? 'Back to the rifle' : 'Spotting scope';
    $('spotting').setAttribute('aria-pressed', String(spotting));
    $('plate').closest('.pick').classList.toggle('spotting', spotting);
    $('spotrow').setAttribute('aria-hidden', String(!spotting)); $('spot-zoom').tabIndex = spotting ? 0 : -1;
    for (const id of ['steady', 'fire']) { $(id).classList.toggle('away', spotting); $(id).setAttribute('aria-hidden', String(spotting)); $(id).tabIndex = spotting ? -1 : 0; }
    $('back-to-rifle').hidden = !spotting;
    if (WIDE) showWide();
    nearShown();
    if (!spotting) recenterTilt(); // the tilt moved nothing at the scope: back at the rifle the phone's present direction is the hold as it was
  }
  $('spotting').addEventListener('click', () => setSpotting(!spotting));
  $('back-to-rifle').addEventListener('click', () => setSpotting(false));
  $('spot-zoom').addEventListener('input', (e) => { spotMag = Number(e.target.value); spotZoomText(); });
  // "Hang a fresh paper" (range-day-ten): shown only when a paper is chosen, a short scroll below. It clears the holes shown on that
  // sheet from now on (a marker in the open day; no shot is deleted); the message that confirms it offers to put the old paper back.
  function paperRow(message) {
    const t = plate();
    $('paper-row').hidden = t.kind !== 'paper';
    $('paper-note').innerHTML = message || '';
    if (t.kind === 'paper') $('fresh-paper').textContent = `Hang a fresh paper at ${t.yards} yards`;
  }
  $('fresh-paper').addEventListener('click', () => {
    const t = plate(), shown = RD.paperHoles(day, t).length;
    const r = RD.hangFreshPaper(day, t.yards);
    if (scene) scene.setPaper(t.paperIx, holesOf(t));
    paperRow(`${r.saved ? `A fresh paper hangs at ${t.yards} yards; the old one had ${shown} hole${shown === 1 ? '' : 's'}, and every shot stays in the day.` : 'The fresh paper is not saved on this device (the browser refused its storage); it holds while this page is open.'} <button id="old-paper" type="button" class="btn inline secondary">Put the old paper back</button>`);
    $('old-paper').addEventListener('click', () => {
      const saved = RD.putOldPaperBack(day, t.yards, r.before);
      if (scene) scene.setPaper(t.paperIx, holesOf(t));
      const n = RD.paperHoles(day, t).length;
      paperRow(saved ? `The old paper is back at ${t.yards} yards, with its ${n} hole${n === 1 ? '' : 's'}.` : 'The old paper is back while this page is open, but not saved on this device (the browser refused its storage).');
    });
  });
  $('pack-up').addEventListener('click', () => { landAll(); const packed = RD.packUp(); location.href = packed ? `/day?id=${encodeURIComponent(packed.id)}` : '/'; });
  $('another-box').addEventListener('click', () => {
    if (!RD.openAnotherBox(day)) { $('result').textContent = 'The box could not be saved on this device (the browser refused its storage).'; return; }
    rounds(); $('result').textContent = `Box ${RD.boxesOpened(day)} of ${d.loads[loadId].name} opened: ${day.box.left} rounds. The day goes on.`;
  });
  $('use-zero').addEventListener('click', () => { const z = RD.getZero(rifleId, sightId, loadId); if (!z || z === RD.store.FAILED) return; setting = { ...setting, elevationClicks: z.elevationClicks, windageClicks: z.windageClicks, ...(leaf && z.leafIx != null ? { leafIx: z.leafIx } : {}) }; RD.clickSound(); showSetting(); zeroNote(); if (!RD.setSight(rifleId, sightId, setting)) $('zero-note').textContent = 'Sight setting not saved on this device: the browser refused to store it. It holds while this page is open.'; });
  $('zoom').addEventListener('input', (e) => { mag = Number(e.target.value); zoomText(); });
  $('show-conditions').addEventListener('change', (e) => { RD.setShowConditions(e.target.checked); conditions(); coldLine(); });
  $('clear-log').addEventListener('click', () => { log = []; RD.setLog(rifleId, sightId, loadId, log); renderLog(); });
  // Steady is held with one finger while another presses Fire. On a phone
  // the second finger gets no "click" (the browser gives clicks to the first
  // finger only), so both buttons work from the press itself; the keyboard
  // still fires with Enter or the space bar. Neither press selects text or
  // opens a menu.
  // range-day-twenty-seven: in the match, Steady is the gun brought up to the eye (mount) and its letting go the gun back at ready
  // range-day-thirty-one: on the line, Steady pressed in the wide view gets down behind the sight; let go within STEADY_TAP_S of its
  // press behind the sight, with no shot fired meanwhile, it comes back up (a tap); a longer hold only steadies, as before.
  const STEADY_TAP_S = 0.3;
  let steadyAt = -Infinity, steadyDropped = false;
  const steadyOn = () => {
    steady = true; $('steady').classList.add('on');
    if (MATCH) { mount(); return; }
    if (!WIDE || spotting) return;
    steadyAt = now; steadyDropped = wide;
    if (wide) { if (leaning) dropIn(); else leanIn(); }
  };
  const steadyOff = (released) => {
    // A finger's lift sends pointerup and then lostpointercapture: the second is the same release, not a new short tap (Dan's
    // phone check, 13 Dec 2026: the second tap lifted the head straight back up).
    if (released && !steady) return;
    steady = false; $('steady').classList.remove('on');
    if (MATCH) { unmount(); return; }
    if (WIDE && released && !wide && !spotting && !steadyDropped && now - steadyAt < STEADY_TAP_S && lastShotAt < steadyAt) comeUp();
    steadyDropped = false;
  };
  let steadyPointer = null;
  // range-day-twenty-five: a controller's left trigger holds Steady too; whichever lets go last ends it.
  let padSteady = false;
  $('steady').addEventListener('pointerdown', (e) => { e.preventDefault(); if (spotting) return; steadyPointer = e.pointerId; steadyOn(); try { $('steady').setPointerCapture(e.pointerId); } catch {} });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('steady').addEventListener(ev, (e) => { if (steadyPointer == null || e.pointerId === steadyPointer) { steadyPointer = null; if (!padSteady) steadyOff(true); } });
  // The Fire button's press, which the controller's right trigger makes too.
  const firePress = () => { if (spotting) return; RD.audio(); fire(); };
  $('fire').addEventListener('pointerdown', (e) => { if (e.button !== 0 && e.pointerType === 'mouse') return; e.preventDefault(); firePress(); });
  $('fire').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); RD.audio(); fire(); } });
  for (const id of ['steady', 'fire']) $(id).addEventListener('contextmenu', (e) => e.preventDefault());
  // Dragging the view moves the hold (in drag mode; in tilt mode the phone's pointing moves it, range-day-sixteen).
  let drag = null;
  // At the spotting scope a drag moves the scope's view, not the rifle's hold, in both modes.
  // range-day-twenty-one: a drag belongs to the finger that started it. A second finger touching the view mid-drag starts no new
  // drag and moves nothing (before, it re-anchored the drag and both fingers pulled the view in turn: the scene flickered), and
  // only the first finger's lifting ends it.
  canvas.addEventListener('pointerdown', (e) => { if (drag) return; if (MATCH && !mounted) { if (aimMode === 'tilt') return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, heading: gaze.heading, pitch: gaze.pitch, gaze: true }; canvas.setPointerCapture(e.pointerId); return; } if (!spotting && aimMode === 'tilt') return; const a = spotting ? spotAim : lineWide() ? look : hold; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, up: a.up, right: a.right, a }; canvas.setPointerCapture(e.pointerId); });
  // range-day-thirty-eight: the setting "When you drag a finger on the view" flips both axes of every drag here (the match's walking
  // view, the sight or the wide view on the line, the spotting scope); 'with' is the drag as it always was. dragSign is +1 or -1.
  let dragSign = RD.getDragWay() === 'against' ? -1 : 1;
  canvas.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = (e.clientX - drag.x) * dragSign, dy = (e.clientY - drag.y) * dragSign; if (drag.gaze) { const k = view.size / STAGE.viewDeg; gaze.heading = drag.heading - dx / k; gaze.pitch = clampPitch(drag.pitch + dy / k); return; } if (MATCH && !drag.a) return; const k = pxPerMoa(); drag.a.right = drag.right - dx / k; drag.a.up = drag.up + dy / k; if (drag.a === look) clampLook(); });
  $('drag-way').value = dragSign < 0 ? 'against' : 'with';
  const dragWayNote = (ok) => { $('drag-way-note').hidden = ok; $('drag-way-note').textContent = ok ? '' : 'Which way a drag moves the view is not saved on this device (the browser refused its storage); it holds while this page is open.'; return ok; };
  if (RD.dragWayReadFailed()) dragWayNote(false);
  $('drag-way').addEventListener('change', (e) => { const v = RD.DRAG_WAYS.includes(e.target.value) ? e.target.value : 'with'; dragSign = v === 'against' ? -1 : 1; drag = null; dragWayNote(RD.setDragWay(v)); });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, (e) => { if (drag && e.pointerId === drag.id) drag = null; });
  window.addEventListener('keydown', (e) => { if (e.key === ' ' && document.activeElement === document.body) { e.preventDefault(); fire(); } });

  // --- a day played back (range-day-fourteen) -------------------------------------------------------------
  // The day's firing-line shots in their firing order, each through the tripod spotting scope: the view on its target, the shot's
  // sound, the wait while the bullet flies (its recorded flightS), then the strike where the record says it struck: on steel the
  // plate's mark, its swing and the ring coming back; on paper the hole; for a miss the dust. All of it is the firing line's own
  // drawing, given a copy of the day holding only the shots landed so far. Two paces: the day's own (the time between the records'
  // moments) and one that skips the waits between shots (it opens on that one); the flight is waited out in both. A shot recorded
  // before range-day-thirteen has neither flightS nor targetKey: its target is found by its kind and distance and its strike shown
  // without the wait. The bullet's trace is a drawing of the record (a plain arc from the muzzle side to the recorded strike over
  // the recorded flight time), not a new working-out of its path. Nothing is written to the device.
  const PB = { shots: [], ev: [], end: 0, clock: 0, playing: false, pace: 'quick', sound: true, cur: -1, landedKey: '', wasPlaying: false };
  const LEAD_S = 1.5, AFTER_S = 3; // the time on the target before a shot, and after its strike before the next (the pace without waits)
  const pbTarget = (s) => targets.find((t) => t.key === s.targetKey) || targets.find((t) => t.kind === RD.kindOf({ kind: s.target }) && t.yards === s.yards) || null;
  function pbTimeline(pace) {
    const ev = []; let t = 0;
    const ats = PB.shots.map((x) => Date.parse(x.at) / 1000);
    const real = pace === 'real' && ats.every((a) => Number.isFinite(a));
    if (real) {
      const fire0 = ats[0] - (PB.shots[0].flightS || 0);
      PB.shots.forEach((x, i) => {
        const flight = x.flightS || 0, prev = ev[i - 1];
        const strikeT = Math.max(prev ? prev.strikeT : 0, LEAD_S + ats[i] - fire0), fireT = strikeT - flight;
        const viewT = prev ? Math.min(fireT, Math.max(prev.strikeT + AFTER_S, fireT - LEAD_S)) : 0;
        ev.push({ s: x, t: pbTarget(x), viewT, fireT, strikeT });
      });
    } else {
      for (const x of PB.shots) { const flight = x.flightS || 0; ev.push({ s: x, t: pbTarget(x), viewT: t, fireT: t + LEAD_S, strikeT: t + LEAD_S + flight }); t += LEAD_S + flight + AFTER_S; }
    }
    return { ev, end: ev[ev.length - 1].strikeT + AFTER_S };
  }
  const pbSoundBack = (t) => (t.yards * 3) / E.speedOfSound(weather.tempF);
  // Where a shot struck, in MOA from its own target's centre, as the firing line puts its dust: a bullet that fell short lands
  // below the target at the held line (land(), above).
  const pbStrikeMoa = (e) => { const ipm = inchPerMoa(e.t.yards); return e.s.reached ? { right: e.s.rightIn / ipm, up: e.s.upIn / ipm } : { right: e.s.heldRightMoa || 0, up: -(e.t.heightIn / ipm) * 2 }; };
  // The view: the target of the shot the clock is at; the drawing's copy of the day: the shots landed by the clock.
  function pbSync(swingN) {
    let cur = 0; PB.ev.forEach((e, i) => { if (e.viewT <= PB.clock + 1e-9) cur = i; });
    const e = PB.ev[cur];
    if (cur !== PB.cur && e.t) { target = e.t; $('plate').value = e.t.key; spotAim.up = 0; spotAim.right = 0; }
    PB.cur = cur;
    const landed = PB.ev.filter((x) => x.strikeT <= PB.clock + 1e-9);
    const key = landed.map((x) => x.s.n).join(',');
    if (key !== PB.landedKey) {
      PB.landedKey = key;
      day.shots = landed.map((x) => x.s);
      if (scene) {
        for (const t of steelTargets) scene.setStrikes(t.steelIx, RD.steelMarks(day, t), swingN != null && landed.some((x) => x.s.n === swingN && x.t === t));
        for (const t of paperTargets) scene.setPaper(t.paperIx, holesOf(t));
      }
    }
    pbWords();
    $('play-line').value = String(Math.round((PB.clock / PB.end) * 1000));
  }
  function pbWords() {
    const e = PB.ev[PB.cur], s = e.s, n = PB.cur + 1, of = PB.ev.length;
    const where = e.t ? `${s.yards} yards, ${e.t.kind === 'paper' ? 'paper' : `${e.t.widthIn} × ${e.t.heightIn} in steel`}` : `${s.yards} yards`;
    const state = PB.clock < e.fireT ? 'about to be fired' : PB.clock < e.strikeT ? 'on its way' : RD.shotWords(s);
    const bench = PB.bench ? ` ${PB.bench} shot${PB.bench === 1 ? '' : 's'} at the bench that day, not played back.` : '';
    const text = `Shot ${n} of ${of}: ${where}, ${state}.${PB.clock >= PB.end - 1e-9 ? ' The end of the day.' : ''}${bench}`;
    if ($('play-words').textContent !== text) $('play-words').textContent = text;
  }
  // The clock moves on; a shot fired or landing in this step makes its sound and its strike as it happens.
  function playStep(dt) {
    if (!PB.playing) return;
    const from = PB.clock;
    PB.clock = Math.min(PB.end, PB.clock + dt);
    let swingN = null;
    for (const e of PB.ev) {
      if (e.fireT > from && e.fireT <= PB.clock && PB.sound) RD.shotSound(1, RD.soundProfile(d, rifleId, loadId));
      if (e.strikeT > from && e.strikeT <= PB.clock) {
        const t = e.t; if (!t) continue;
        const back = pbSoundBack(t), paper = t.kind === 'paper';
        if (e.s.hit && !paper) { swingN = e.s.n; if (PB.sound) RD.ringSound(back, Math.max(0.15, 1 - t.yards / 1300)); }
        else if (e.s.hit) { if (PB.sound) RD.thudSound(back, 0.08); }
        else { const m = pbStrikeMoa(e); dust.push({ t, n: e.s.n, rightMoa: m.right, upMoa: m.up, bornAt: now, yards: t.yards }); if (PB.sound) RD.thudSound(back, Math.max(0.05, 0.5 - t.yards / 2500)); }
      }
    }
    if (PB.clock >= PB.end) { PB.playing = false; pbButtons(); }
    pbSync(swingN);
  }
  // A jump (the line dragged, a shot before or after, another pace): no sound, no swing, the dust of the shots before put away.
  function pbSeek(t) { PB.clock = Math.max(0, Math.min(PB.end, t)); dust.length = 0; pbSync(null); pbButtons(); }
  function pbButtons() { $('play-pause').textContent = PB.playing ? 'Pause' : PB.clock >= PB.end ? 'Play again' : 'Play'; $('play-pace').textContent = PB.pace === 'real' ? "Pace: the day's own" : 'Pace: waits skipped'; $('play-sound').textContent = PB.sound ? 'Sound on' : 'Sound off'; $('play-sound').setAttribute('aria-pressed', String(PB.sound)); }
  // The bullet's trace: the brief wake of disturbed air the spotting scope shows, along a plain arc from the muzzle side (below
  // the view, left) to the recorded strike, over the recorded flight time. Shots without flightS have none.
  function drawTrace(g, size) {
    PB.traceAt = null;
    const e = PB.ev[PB.cur]; if (!e || !e.t || !e.s.flightS || PB.clock < e.fireT || PB.clock >= e.strikeT) return;
    const f = (PB.clock - e.fireT) / e.s.flightS, m = pbStrikeMoa(e), at = plateAt(e.t);
    const [x1, y1] = toScreen(at.right + m.right, at.up + m.up);
    const x0 = size * 0.1, y0 = size * 1.05, cxp = (x0 + x1) / 2, cyp = Math.min(y0, y1) - size * 0.3;
    const pt = (u) => [(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cxp + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * cyp + u * u * y1];
    g.save(); g.lineCap = 'round';
    for (let j = 0; j < 12; j++) {
      const u0 = Math.max(0, f - 0.14 + (j * 0.14) / 12), u1 = Math.max(0, f - 0.14 + ((j + 1) * 0.14) / 12);
      const [ax, ay] = pt(u0), [bx, by] = pt(u1);
      g.strokeStyle = `rgba(235, 235, 228, ${(0.05 + 0.3 * (j / 11)).toFixed(3)})`; g.lineWidth = Math.max(1.5, size * 0.006);
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    }
    g.restore();
    PB.traceAt = pt(f);
  }
  function startPlayback() {
    PB.shots = played.shots.filter((x) => x.place === 'line').sort((a, b) => a.n - b.n);
    PB.bench = played.shots.filter((x) => x.place === 'bench').length;
    Object.assign(PB, pbTimeline(PB.pace));
    setSpotting(true);
    $('playpanel').hidden = false; $('play-title').hidden = false;
    $('play-title').textContent = `${RD.dateText(played.date)}: ${RD.rifleWords(d, rifleId, loadId)}, ${course.name.replace(/ \(modeled on.*\)$/, '')}, through the spotting scope`;
    $('play-to-day').href = `/day?id=${encodeURIComponent(played.id)}`;
    $('play-power').min = SP.zoom.low; $('play-power').max = SP.zoom.high; $('play-power').step = SP.zoomStep; $('play-power').value = spotMag;
    const powerText = () => { $('play-power-text').textContent = `${spotMag}×`; };
    powerText();
    // the line's marks: where each shot lands along the day, filled for a hit
    const ticks = () => { $('play-ticks').innerHTML = PB.ev.map((e) => `<i class="${e.s.hit ? 'hit' : ''}" style="left:${((e.strikeT / PB.end) * 100).toFixed(2)}%"></i>`).join(''); };
    ticks();
    $('play-power').addEventListener('input', (ev) => { spotMag = Number(ev.target.value); $('spot-zoom').value = spotMag; powerText(); });
    $('play-pause').addEventListener('click', () => { RD.audio(); if (PB.playing) PB.playing = false; else { if (PB.clock >= PB.end) pbSeek(0); PB.playing = true; } pbButtons(); });
    $('play-before').addEventListener('click', () => { const e = PB.ev[PB.cur]; pbSeek(PB.clock > e.viewT + 0.5 || PB.cur === 0 ? e.viewT : PB.ev[PB.cur - 1].viewT); });
    $('play-next').addEventListener('click', () => { pbSeek(PB.cur + 1 < PB.ev.length ? PB.ev[PB.cur + 1].viewT : PB.end); });
    $('play-line').addEventListener('input', (ev) => pbSeek((Number(ev.target.value) / 1000) * PB.end));
    $('play-pace').addEventListener('click', () => { const ix = PB.cur; PB.pace = PB.pace === 'real' ? 'quick' : 'real'; Object.assign(PB, pbTimeline(PB.pace)); ticks(); pbSeek(PB.ev[ix].viewT); });
    $('play-sound').addEventListener('click', () => { PB.sound = !PB.sound; if (PB.sound) RD.audio(); pbButtons(); });
    // leaving the screen (another tab, the phone's home screen) pauses it; coming back while the page is open goes on from there
    document.addEventListener('visibilitychange', () => { if (document.hidden) { PB.wasPlaying = PB.playing; PB.playing = false; } else if (PB.wasPlaying) { PB.playing = true; last = performance.now() / 1000; } pbButtons(); });
    PB.playing = true;
    pbSync(null); pbButtons();
  }

  // --- tilt aiming (range-day-sixteen) ---------------------------------------------------------------------
  // Two ways of moving the hold: a drag on the view, or tilting the phone. Only the way the hold moves changes: the same hold feeds
  // the same center(), wander, breathing, recoil, Steady, Fire and engine. In tilt mode, with the rifle's sight up, the hold is the
  // hold at the last centering plus the tilt's degrees right and up (public/tilt.js), times 60 (minutes of angle in a degree), over
  // the gearing. At the spotting scope and in playback the tilt moves nothing.
  const TILT = window.RangeDayTilt;
  const INSTRUCT = { drag: 'Drag the view to hold off the target.', tilt: 'Tilt the phone to hold off the target.' };
  const WIDE_WORDS = 'Your head is up over the rifle:';
  const LEAN_WORDS = 'The rifle is in your shoulder, your cheek not yet on the stock:';
  const instructionHtml = (m) => (lineWide() ? (leaning ? `${LEAN_WORDS} look around by ${m === 'tilt' ? 'tilting the phone' : 'dragging the view'} or with the right stick. Tap <strong>Steady</strong> to get your cheek down behind the sight, or <strong>Put the rifle down</strong> to lay it back on the bench.` : `${WIDE_WORDS} look around by ${m === 'tilt' ? 'tilting the phone' : 'dragging the view'} or with the right stick. Tap <strong>Steady</strong> to pick the rifle up into your shoulder, and again to get down behind the sight; behind it, a short tap on Steady lifts your head.`) : `${INSTRUCT[m]} Press and hold <strong>Steady</strong>, then <strong>Fire</strong>.${WIDE && !wide ? ' A short tap on Steady lifts your cheek off the stock, the rifle still in your shoulder.' : ''}`);
  const savedAim = RD.getAim();
  let aimMode = 'drag', gearing = savedAim.gearing;
  const tiltReader = TILT.reader();
  let tiltBase = { up: 0, right: 0 }, tiltSince = 0, tiltWait = null, wake = null, steadyShownAt = -10;
  const tiltTrail = []; // {t, dir}: where the phone pointed, unsmoothed, over the last 3 seconds, for the steadiness line
  const screenAngle = () => { try { return (screen.orientation && Number(screen.orientation.angle)) || 0; } catch { return 0; } };
  const tiltActive = () => aimMode === 'tilt' && !spotting && !PLAYBACK;
  function recenterTilt() { tiltReader.center(); tiltTrail.length = 0; }
  function onTilt(r) {
    if (aimMode !== 'tilt' || PLAYBACK) return;
    if (r && [r.alpha, r.beta, r.gamma].every((x) => typeof x === 'number' && Number.isFinite(x))) tiltSince++; // a reading came, wherever the eye is
    if (spotting) return; // the scope is moved by a drag; the tilt is read again from a new center on the way back
    const o = tiltReader.feed(r, screenAngle(), steady ? TILT.TAU_STEADY_S : TILT.TAU_S); // Steady soaks up the hand's shake (public/tilt.js)
    if (!o) return;
    // range-day-twenty-seven: in the match with the gun at ready, the phone turns the eyes, at true angle, from where they were when the tilt was centred
    if (MATCH && !mounted) { if (o.centered) gazeBase = { heading: gaze.heading, pitch: gaze.pitch }; gaze.heading = gazeBase.heading + o.right; gaze.pitch = clampPitch(gazeBase.pitch + o.up); return; }
    // range-day-thirty-one: in the line's wide view the phone turns the eyes, at true angle, from where they were when the tilt was centred
    if (lineWide()) { if (o.centered) lookBase = { up: look.up, right: look.right }; look.right = lookBase.right + o.right * 60; look.up = lookBase.up + o.up * 60; clampLook(); return; }
    if (o.centered) { tiltBase = { up: hold.up, right: hold.right }; tiltTrail.length = 0; }
    tiltTrail.push({ t: now, dir: o.dir });
    while (tiltTrail.length && now - tiltTrail[0].t > 3) tiltTrail.shift();
    hold.right = tiltBase.right + (o.right * 60) / gearing;
    hold.up = tiltBase.up + (o.up * 60) / gearing;
  }
  window.addEventListener('deviceorientation', (e) => onTilt({ alpha: e.alpha, beta: e.beta, gamma: e.gamma, t: e.timeStamp / 1000 }));
  try { if (screen.orientation) screen.orientation.addEventListener('change', recenterTilt); } catch {}
  // The screen stays awake while tilting (a phone on a stand is not touched); a refusal is ignored.
  async function keepAwake() {
    if (aimMode !== 'tilt' || document.hidden || wake || !navigator.wakeLock) return;
    try { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); if (aimMode !== 'tilt') { wake.release(); wake = null; } } catch { wake = null; }
  }
  function letSleep() { if (wake) { try { wake.release(); } catch {} wake = null; } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
  const aimSaveNote = (ok) => { $('aim-note').hidden = ok; $('aim-note').textContent = ok ? '' : 'The way of aiming is not saved on this device (the browser refused its storage); it holds while this page is open.'; return ok; };
  const storeAim = () => aimSaveNote(RD.setAim({ mode: aimMode, gearing }));
  // The steadiness reading over the view: in tilt mode at the rifle, never at the spotting scope or in playback.
  function nearShown() {
    const el = $('steadiness-near');
    el.hidden = !(aimMode === 'tilt' && !spotting && !PLAYBACK);
    el.style.maxWidth = `${Math.max(120, $('view').clientWidth - 16)}px`; // inside the view itself, which is narrower than its frame on a phone
  }
  function showAim() {
    $('aim-mode').textContent = aimMode === 'tilt' ? 'Aim: tilt' : 'Aim: drag';
    $('aim-mode').setAttribute('aria-pressed', String(aimMode === 'tilt'));
    $('aim-center').hidden = aimMode !== 'tilt';
    $('steadiness').hidden = aimMode !== 'tilt';
    nearShown();
    $('gearing').value = String(gearing);
    steadinessLine();
  }
  // The instruction line under the view, while it still holds an instruction (a shot's result is never overwritten).
  function instruct(extra) {
    const t = $('result').textContent;
    if (extra || Object.values(INSTRUCT).some((x) => t.startsWith(x)) || t.startsWith(WIDE_WORDS) || t.startsWith(LEAN_WORDS) || t.startsWith('This device gives') || t.startsWith('Tilt was not')) $('result').innerHTML = extra ? RD.esc(extra) : instructionHtml(aimMode);
  }
  // Back to drag, with the one line saying why.
  function tiltFailed(why) {
    clearTimeout(tiltWait); tiltWait = null;
    aimMode = 'drag'; letSleep(); showAim(); storeAim();
    instruct(why);
  }
  function setAimMode(mode, fromTap) {
    clearTimeout(tiltWait); tiltWait = null;
    if (mode === 'drag') { aimMode = 'drag'; letSleep(); showAim(); storeAim(); instruct(); return; }
    const start = () => {
      aimMode = 'tilt'; tiltSince = 0; recenterTilt(); showAim(); storeAim(); instruct(); keepAwake();
      // No readings within one second (a computer, a phone without the sensor): back to drag, saying so.
      tiltWait = setTimeout(() => { tiltWait = null; if (aimMode === 'tilt' && tiltSince === 0) tiltFailed('This device gives no tilt readings, so the aim stays on drag.'); }, 1000);
    };
    const DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      // Asked from the tap; on a visit that opens in tilt mode it is asked too, and a browser that wants a tap first says no.
      const no = fromTap ? 'Tilt was not allowed in the browser, so the aim stays on drag.' : 'Tilt needs a tap on "Aim: drag" to be allowed in this browser, so the aim stays on drag.';
      Promise.resolve().then(() => DOE.requestPermission()).then((answer) => { if (answer === 'granted') start(); else tiltFailed(no); }, () => tiltFailed(no));
      return;
    }
    start();
  }
  // The shot timer (range-day-twenty-four): a pistol's only, never in a playback. A tap starts a string with a beep; each shot
  // fired until the next tap records its split (the open day's `timer`, game.js); the times show along the top of the view and
  // stay there after Stop, until the next start. A string left running when the page was left is stopped where it stood.
  const TIMER = (PISTOL || ON_RIFLE_LINE) && !PLAYBACK;
  let timerT0 = null;
  let timerNow = () => performance.now();
  function showTimer() {
    const t = (day.timer || [])[(day.timer || []).length - 1];
    const running = Boolean(RD.runningTimer(day)) && timerT0 != null;
    $('timer').textContent = running ? 'Stop timer' : 'Shot timer';
    $('timer').setAttribute('aria-pressed', String(running));
    $('timer-read').hidden = !t;
    // over the view, the last six splits only (a long string would cover the sight picture); the day's page lists them all
    const words = t ? RD.timerText(t.splitsMs.length > 6 ? { ...t, splitsMs: t.splitsMs.slice(-6), more: true } : t) : '';
    if (t) $('timer-read').textContent = `${running ? 'Timer running' : 'Timer'}: ${words}${running && !t.shots.length ? ' (fire when ready)' : ''}`;
  }
  function toggleTimer() {
    if (RD.runningTimer(day) && timerT0 != null) { RD.stopTimer(day); timerT0 = null; showTimer(); return; }
    const { saved } = RD.startTimer(day);
    RD.timerBeep();
    timerT0 = timerNow();
    showTimer();
    if (!saved) $('timer-read').textContent += ' · not saved on this device';
  }
  if (TIMER) {
    $('timerrow').hidden = false;
    if (RD.runningTimer(day)) RD.stopTimer(day, 'left');
    showTimer();
    $('timer').addEventListener('click', toggleTimer);
  }
  $('aim-mode').addEventListener('click', () => setAimMode(aimMode === 'tilt' ? 'drag' : 'tilt', true));
  // Center: the phone's present direction now points at the target's center (the hold of zero).
  $('aim-center').addEventListener('click', () => { hold.up = 0; hold.right = 0; recenterTilt(); });
  $('gearing').addEventListener('change', (e) => { const g = Number(e.target.value); if (!RD.GEARINGS.includes(g)) return; gearing = g; recenterTilt(); storeAim(); steadinessLine(); });
  // The steadiness line, about once a second: the extreme spread of the tilt's own share of the hold over the last 3 seconds, at
  // the gearing in use and at true angle. Flat on a table it shows the sensor's own noise; in the hand it shows the hand.
  function steadinessLine() {
    if (aimMode !== 'tilt') return;
    steadyShownAt = now;
    if (tiltTrail.length < 2) { $('steadiness').textContent = 'Tilt steadiness: no tilt readings yet.'; $('steadiness-near').textContent = 'Steadiness: no tilt readings yet'; return; }
    // The largest angle between two of the last 3 seconds' pointing directions (public/tilt.js, sway): the hand, before any smoothing.
    const deg = TILT.sway(tiltTrail.map((p) => p.dir));
    const geared = (deg * 60) / gearing, trueMoa = deg * 60;
    $('steadiness').textContent = `Tilt steadiness: the aim moved about ${geared.toFixed(1)} minutes of angle over the last 3 seconds (${trueMoa.toFixed(1)} at true angle).`;
    nearShown();
    $('steadiness-near').textContent = `Steadiness: ${geared.toFixed(1)} MOA in 3 s (${trueMoa.toFixed(1)} at true angle)`;
  }
  if (!PLAYBACK) {
    if (RD.aimReadFailed()) aimSaveNote(false);
    showAim();
    if (savedAim.mode === 'tilt') setAimMode('tilt', false);
  }

  // --- the game controller (range-day-twenty-five) -----------------------------------------------------------
  // A controller adds to the touch controls and replaces none: read once a frame (public/pad.js), each of its actions goes
  // through the same function the on-screen control calls. "Controller" stands in the view's corner while one is connected.
  // A day played back takes nothing from it.
  const PAD = window.RangeDayPad && !PLAYBACK ? window.RangeDayPad.reader() : null;
  let padOn = false;
  let padSticks = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } }; // range-day-twenty-seven: the sticks as the last poll read them
  function padMark(on) { if (on === padOn) return; padOn = on; $('pad-mark').hidden = !on; $('pad-mark').parentElement.classList.toggle('pad', on); }
  function padAct(name) {
    if (name === 'fire') firePress();
    else if (name === 'steadyOn') { if (spotting) return; padSteady = true; steadyOn(); }
    else if (name === 'reload') { if (MATCH) matchReload(); } // range-day-twenty-seven: B reloads in the match; elsewhere it does nothing
    else if (name === 'steadyOff') { padSteady = false; if (steadyPointer == null) steadyOff(true); }
    else if (name === 'next' || name === 'prev') window.RangeDayPad.stepSelect($('plate'), name === 'next' ? 1 : -1); // the target picker
    else if (name === 'elUp') turnKnob('elevationClicks', 1); // the face buttons turn the knobs as their buttons do, one click a press, repeating while held
    else if (name === 'elDown') turnKnob('elevationClicks', -1);
    else if (name === 'wdRight') { if (!MATCH) turnKnob('windageClicks', 1); } // range-day-thirty: B is the match's reload, so there it turns nothing
    else if (name === 'wdLeft') turnKnob('windageClicks', -1);
    else if (name === 'zoomIn' || name === 'zoomOut') {
      // range-day-thirty: a press flips only a magnifier (in with the top button, out with the bottom); a zoom with a range of
      // powers, the spotting scope's or the sight's, follows the held zoom each frame (padZoom)
      const d = name === 'zoomIn' ? 1 : -1;
      if (!spotting && $('zoomrow').hidden && magnifier && magnifierIn() !== (d > 0)) $('magnifier').click();
    } else if (name === 'timer') { if (TIMER && !spotting) toggleTimer(); } // the shot timer's own button, a pistol's only
  }
  function padStep(dt) {
    if (!PAD) return;
    const r = PAD.poll(window.RangeDayPad.list(), performance.now());
    padMark(r.connected);
    padSticks = r.sticks || padSticks;
    for (const a of r.actions) padAct(a);
    padZoom(r.zoom || 0, dt);
    if (!MATCH) padAim(dt);
  }
  // range-day-thirty: a held zoom control changes the glass's power steadily while held (Dan, 10 Dec 2026: "smoothly ... but not
  // too fast"), look.controller.zoomTimesPerS a second: the spotting scope's at the scope, else the sight's zoom; the slider
  // shows the power as near as its own steps allow, and the words give it to a tenth.
  const ZOOM_RATE = d.look.controller.zoomTimesPerS;
  function padZoom(held, dt) {
    if (!held) return;
    if (spotting) {
      const z = $('spot-zoom'), next = window.RangeDayPad.zoomed(spotMag, held, dt, ZOOM_RATE, Number(z.min), Number(z.max));
      if (next !== spotMag) { spotMag = next; z.value = String(next); spotZoomText(); }
    } else if (!$('zoomrow').hidden && !PLAYBACK) {
      const z = $('zoom'), next = window.RangeDayPad.zoomed(mag, held, dt, ZOOM_RATE, Number(z.min), Number(z.max));
      if (next !== mag) { mag = next; z.value = String(next); zoomText(); }
    }
  }
  // range-day-thirty: on the firing line (Dan, 10 Dec 2026: the right-side hat "should let him aim in the firing line, not just in
  // the match") the controller's right stick moves the hold, or at the spotting scope the scope's view, as a drag would, beside the
  // drag and the tilt. The feel is the match's raised gun: the stick's push squared, and at full push the same share of the view a
  // second as the match's (its gunUpTurnDegPerS over its viewDeg, about 0.86 of the view across a second), so through a 9x scope it
  // moves as far across the picture in a second as the match's gun does across its wide view. In tilt the tilt's centre moves with it.
  const LINE_AIM_VIEWS_PER_S = (() => { const S = MATCH_COURSE ? MM.stageOf(d.courses[MATCH_COURSE], d.look, d.physics) : null; return S ? S.gunUpTurnDegPerS / S.viewDeg : 0; })();
  // range-day-thirty-four (Dan: "slightly finer control" with the right stick): the stick's speed starts at a share of full
  // (look.controller.aimStartShare) when it leaves rest and rises smoothly to full over aimRampS seconds held (the square of the
  // time held), so a short flick gives a small, precise nudge; and the higher the glass's power above the low end of its range,
  // the slower, by (low / power) to aimPowerFalloff. Tilt, drag and the wide view's look-around are untouched.
  const AIM_START = d.look.controller.aimStartShare, AIM_RAMP_S = d.look.controller.aimRampS, AIM_FALLOFF = d.look.controller.aimPowerFalloff;
  let padAimHeldS = 0;
  // the ramp's share of full speed summed over the first h seconds held: exact, so the distance moved does not depend on the frame rate
  const aimRampSum = (h) => { const r = Math.min(h, AIM_RAMP_S); return AIM_START * h + (1 - AIM_START) * ((r * r * r) / (3 * AIM_RAMP_S * AIM_RAMP_S) + Math.max(0, h - AIM_RAMP_S)); };
  function aimPowerShare() {
    if (spotting) { const lo = Number($('spot-zoom').min) || spotMag; return Math.min(1, (lo / spotMag) ** AIM_FALLOFF); }
    if ($('zoomrow').hidden) return 1; // a sight of one power (irons, a dot, a fixed scope, a magnifier) keeps its view's share
    const lo = Number($('zoom').min) || mag;
    return Math.min(1, (lo / mag) ** AIM_FALLOFF);
  }
  function padAim(dt) {
    const R = padSticks.right;
    if (!R.x && !R.y) { padAimHeldS = 0; return; }
    if (PLAYBACK || !(dt > 0)) return;
    const ramp = (aimRampSum(padAimHeldS + dt) - aimRampSum(padAimHeldS)) / dt; // this frame's average share of full speed
    padAimHeldS += dt;
    const rate = LINE_AIM_VIEWS_PER_S * fovMoa() * dt * ramp * aimPowerShare(), dr = R.x * Math.abs(R.x) * rate, du = R.y * Math.abs(R.y) * rate;
    if (spotting) { spotAim.right += dr; spotAim.up += du; return; }
    // range-day-thirty-one: in the wide view the stick turns the eyes as the match's walking view does (LINE_STAGE.turnDegPerS at full push, half that up and down)
    if (lineWide()) { const t = LINE_STAGE.turnDegPerS * 60 * dt; look.right += R.x * t; look.up += R.y * t * 0.5; lookBase.right += R.x * t; lookBase.up += R.y * t * 0.5; clampLook(); return; }
    hold.right += dr; hold.up += du; tiltBase.right += dr; tiltBase.up += du;
  }

  // --- the firing line's wide view (range-day-thirty-one) -------------------------------------------------------
  // The eyes kept within a half turn either side of straight downrange and 45 degrees up or down: the ground the picture is built on.
  function clampLook() {
    const r0 = toMoa(sideAngle(plate())), u0 = toMoa(losAngle(plate()));
    look.right = Math.max(-90 * 60 - r0, Math.min(90 * 60 - r0, look.right));
    look.up = Math.max(-45 * 60 - u0, Math.min(45 * 60 - u0, look.up));
  }
  // Down behind the sight: the target nearest the eyes' line becomes the target (where a mover is now, for a mover), and the sight
  // points exactly where the eyes looked; nothing in the world moves.
  function dropIn() {
    const a = plate(), eyes = { right: toMoa(sideAngle(a)) + look.right, up: toMoa(losAngle(a)) + look.up };
    // range-day-thirty-four: a target whose silhouette the eyes' line is on is that target (the nearer, where two overlap), as the
    // automatic pick counts it; else the target nearest the eyes' line by its center
    const eyesHold = { right: eyes.right - toMoa(sideAngle(a)), up: eyes.up - toMoa(losAngle(a)) };
    let best = onSilhouette(eyesHold), bd = Infinity;
    if (!best) for (const t of targets) { const at = posOf(t), dd = Math.hypot(toMoa(sideAngle(a)) + at.right - eyes.right, toMoa(losAngle(a)) + at.up - eyes.up); if (dd < bd) { bd = dd; best = t; } }
    if (best && best !== target) { target = best; pickedBy = 'aim'; if ($('plate').value !== best.key) $('plate').value = best.key; conditions(); bookLine(); paperRow(); }
    hold.right = eyes.right - toMoa(sideAngle(target)); hold.up = eyes.up - toMoa(losAngle(target));
    wide = false; leaning = false; auto.key = null;
    if (drag) drag = null;
    recenterTilt(); showPicked(); showWide();
  }
  // Back up off the stock: the eyes where the sight pointed, the rifle still in the shoulder (Dan's phone check, 13 Dec 2026:
  // "Third tap takes me back to the table rather than shouldered. Fix that."); a tap from there gets down again.
  function comeUp() {
    const c = center();
    look.up = c.up; look.right = c.right; clampLook();
    wide = true; leaning = true;
    if (drag) drag = null;
    recenterTilt(); showWide();
  }
  // Leaning in: the rifle up into the shoulder, the eyes where they were; still the wide field and no sight.
  function leanIn() { leaning = true; showWide(); }
  // Back on the bench from the shoulder (Dan, 13 Dec 2026: "I'd also like the option to put the gun back on the table from
  // Shoulder"): Put the rifle down, which stands where Fire stands while the rifle is in the shoulder.
  function putDown() { leaning = false; showWide(); }
  $('put-down').addEventListener('click', () => { if (wide && leaning) putDown(); });
  function showWide() {
    document.body.classList.toggle('wide', wide);
    document.body.classList.toggle('leaning', wide && leaning);
    const shouldered = WIDE && wide && leaning && !spotting;
    $('put-down').hidden = !shouldered;
    if (!spotting) { $('fire').classList.toggle('away', shouldered); $('fire').setAttribute('aria-hidden', String(shouldered)); $('fire').tabIndex = shouldered ? -1 : 0; }
    $('steady').textContent = wide ? 'Steady (tap)' : 'Steady (hold)';
    $('steady').setAttribute('aria-label', wide ? (leaning ? 'Steady: get your cheek down behind the sight' : 'Steady: pick the rifle up into your shoulder') : 'Steady: hold to steady, tap to lift your head');
    instruct();
  }

  // --- the match (range-day-twenty-seven) ------------------------------------------------------------------
  // The walking view: the player stands on the stage (x yards right of its origin, y yards downrange) and faces a heading (degrees
  // from downrange, right positive); the eyes look along it, tipped by a pitch. The gun is carried at ready, low in the picture. Steady
  // brings it up (mount): the facing at that moment becomes the frame the sight works in, the stage's targets are placed in it as any
  // course's targets are on the line (their distance ahead, their place sideways, their height), and from then on the sight picture,
  // the hold, the wander, the shot through the engine and the automatic pick are the line's own. Letting Steady go puts the gun back at
  // ready, the eyes where the sight pointed. Nothing moves the player by itself; the clock stops by itself when the stage is done.
  const player = MATCH ? { x: STAGE.start.x, y: STAGE.start.y } : { x: 0, y: 0 };
  const gaze = { heading: 0, pitch: MATCH ? STAGE.lookPitchDeg : 0 };
  let gazeBase = { heading: 0, pitch: 0 }; // where the eyes were when the tilt was last centred (tilt aiming, gun at ready)
  let mounted = false;
  const mountFrame = { heading: 0 };
  const run = { state: 'idle', id: null, t0: null, beepAt: null, hits: [], fallen: new Set(), holes: {}, shots: 0, endedEarly: false, score: null, saved: true };
  let matchNow = () => performance.now() / 1000; // the run's clock in seconds (the tests may set it)
  const savedGun = MATCH && day.matchGun && day.matchGun.gun === rifleId && Number.isInteger(day.matchGun.inGun) ? day.matchGun.inGun : 0;
  const gun = { cap: MATCH ? rifle.magazineRounds : 0, inGun: Math.min(savedGun, MATCH ? rifle.magazineRounds : 0), reloadUntil: null };
  const stickIn = { x: 0, y: 0, id: null }; // the on-screen walking stick, -1 to 1 each way, forward and right positive
  const keysIn = { fwd: 0, back: 0, left: 0, right: 0, turnL: 0, turnR: 0, run: 0 };
  let movePace = 0; // range-day-thirty-seven: the pace the last frame walked at, yards a second (0 standing)
  const clampPitch = (p) => Math.max(-60, Math.min(60, p));
  const normDeg = (h) => { let x = ((h + 180) % 360 + 360) % 360 - 180; if (x === -180) x = 180; return x; };
  const degOf = (rad) => (rad * 180) / Math.PI;
  const stageTarget = (id) => targets.find((t) => t.st && t.st.id === id);
  const fixedOnStage = (t) => ({ ...t, yards: t.st.y, lateralYd: t.st.x, riseFt: t.st.centreFt - STAGE.eyeHeightFt, widthIn: t.st.widthIn, heightIn: t.st.heightIn });
  const runHoles = (t) => (run.holes[t.st.id] || []);
  const saveGun = () => { if (!RD.setMatchGun(day, { gun: rifleId, inGun: gun.inGun })) run.saved = false; };
  const say = (html) => { $('result').innerHTML = html; };
  // Each target placed in the frame of a facing from where the player stands: its distance ahead and sideways, its height above the
  // eye; its width as the eye sees the face (turned from the line of sight by its bearing: the targets face straight uprange); and
  // whether it can be shot at all (ahead, within 75 degrees of the facing, in sight past every wall, and for steel, still standing).
  function placeTargets(heading) {
    const p = { x: player.x, y: player.y, heading };
    for (const t of targets) {
      const s = t.st, r = MM.relative(p, s.x, s.y);
      const bearing = MM.headingTo(player, s.x, s.y);
      t.yards = Math.max(0.5, r.ahead); t.lateralYd = r.right; t.riseFt = s.centreFt - STAGE.eyeHeightFt;
      t.slant = Math.max(0.15, Math.cos((bearing * Math.PI) / 180));
      t.widthIn = s.widthIn * t.slant;
      t.dist = r.dist;
      t.away = r.ahead < 0.5 || Math.abs(degOf(Math.atan2(r.right, r.ahead))) > 75 || (s.kind === 'steel' && run.fallen.has(s.id)) || !MM.sees(STAGE, player, s);
    }
  }
  // Steady pressed: the gun comes up on the target nearest the eyes' line, pointing exactly where the eyes looked.
  function mount() {
    if (mounted) return;
    mounted = true; document.body.classList.add('mounted');
    mountFrame.heading = gaze.heading;
    placeTargets(mountFrame.heading);
    let best = null, bd = Infinity;
    const aimPitch = gaze.pitch - aimDropDeg(); // the gun's line: below the eyes' middle by the drop (range-day-twenty-eight)
    for (const t of targets) { if (t.away) continue; const dd = Math.hypot(degOf(sideAngle(t)), degOf(losAngle(t)) - aimPitch); if (dd < bd) { bd = dd; best = t; } }
    if (best) { target = best; pickedBy = 'aim'; if ($('plate').value !== best.key) $('plate').value = best.key; }
    auto.key = null;
    hold.right = -toMoa(sideAngle(target)); hold.up = aimPitch * 60 - toMoa(losAngle(target));
    raisedAt = now;
    recoil.up = 0; recoil.right = 0;
    if (drag) drag = null;
    recenterTilt(); showPicked(); matchWords();
  }
  // Steady let go: the gun back at ready, the eyes where the sight pointed.
  function unmount() {
    if (!mounted) return;
    const c = center(), a = plate();
    gaze.heading = normDeg(mountFrame.heading + (toMoa(sideAngle(a)) + c.right) / 60);
    gaze.pitch = clampPitch((toMoa(losAngle(a)) + c.up) / 60 + aimDropDeg());
    mounted = false; document.body.classList.remove('mounted');
    if (drag) drag = null;
    recenterTilt(); matchWords();
  }
  // The rounds: in the gun and in the box, under the view where the line shows the box.
  function matchRounds() {
    if (!MATCH) return;
    $('rounds').textContent = `${gun.inGun} of ${gun.cap} in the gun${gun.reloadUntil != null ? ', reloading' : ''} · ${day.box.left} left in the box of ${day.box.size}`;
    $('fire').classList.toggle('spent', gun.inGun <= 0);
    $('another-box-row').hidden = !(boxEmpty() && gun.inGun < gun.cap);
    $('match-reload').disabled = gun.reloadUntil != null || gun.inGun >= gun.cap || boxEmpty();
  }
  // The words in the match's panel: what the run waits for, or where it stands.
  function matchWords() {
    if (!MATCH) return;
    const steel = STAGE.targets.filter((t) => t.kind === 'steel'), paper = STAGE.targets.filter((t) => t.kind === 'paper');
    const down = steel.filter((t) => run.fallen.has(t.id)).length, holed = paper.filter((t) => run.hits.some((h) => h.id === t.id)).length;
    const ns = run.hits.filter((h) => h.kind === 'noshoot').length;
    const w = run.state === 'idle' ? `Press Start: a beep starts the clock. Knock down the ${steel.length} steel and put a hit on each of the ${paper.length} papers; a hit on a no-shoot adds ${STAGE.rules.noShootS} seconds.`
      : run.state === 'standby' ? 'Stand by for the beep.'
      : run.state === 'running' ? `Steel down ${down} of ${steel.length} · papers hit ${holed} of ${paper.length}${ns ? ` · no-shoot hits ${ns}` : ''}. ${mounted ? 'Fire, or let Steady go to walk.' : 'Walk with the stick; hold Steady to bring the gun up.'}`
      : 'The run is over.';
    $('match-words').textContent = w;
    $('match-run').textContent = run.state === 'standby' || run.state === 'running' ? 'End the run' : 'Start the run';
    $('match-run').closest('.matchbtns').hidden = run.state === 'ended';
    $('match-words').hidden = run.state === 'ended'; // the end's own lines say it
    document.body.classList.toggle('match-live', run.state === 'running'); // Fire is grey until the beep and after the end
  }
  let clockShown = '';
  function matchClock() {
    const el = $('match-clock-near');
    const t = run.state === 'running' ? matchNow() - run.t0 : run.state === 'ended' && run.score ? run.score.timeS : null;
    const text = run.state === 'standby' ? 'Stand by' : t == null ? '' : `${t.toFixed(run.state === 'running' ? 1 : 2)} s`;
    if (text === clockShown) return;
    clockShown = text; el.textContent = text; el.hidden = !text;
  }
  // Start: the player back at the start facing downrange, the steel stood up, fresh papers, the gun topped up from the box; then a
  // wait of a random 1.5 to 3 seconds and the shot timer's beep starts the clock.
  function startRun() {
    if (run.state === 'standby' || run.state === 'running') return;
    landAll();
    if (mounted) steadyOff();
    player.x = STAGE.start.x; player.y = STAGE.start.y; gaze.heading = 0; gaze.pitch = STAGE.lookPitchDeg;
    run.hits = []; run.fallen.clear(); run.holes = {}; run.shots = 0; run.endedEarly = false; run.score = null; run.saved = true;
    run.id = `${day.id}:run-${Date.now().toString(36)}`;
    if (scene) { for (const t of steelTargets) { scene.fall(t.steelIx, false); scene.setStrikes(t.steelIx, [], false); } for (const t of paperTargets) scene.setPaper(t.paperIx, []); }
    if (gun.reloadUntil == null && gun.inGun < gun.cap) { gun.inGun += RD.takeRounds(day, gun.cap - gun.inGun); saveGun(); }
    const [lo, hi] = STAGE.rules.startDelayS;
    run.state = 'standby'; run.beepAt = now + lo + Math.random() * (hi - lo);
    $('match-end').hidden = true;
    recenterTilt(); matchRounds(); matchWords(); matchClock(); fitView(); fitScene();
    say(gun.inGun ? `Stand by. ${gun.inGun} in the gun.` : `The box of ${day.box.size} is empty and so is the gun: open another box to shoot the run.`);
  }
  // The run's end: by itself when the last steel falls and the last paper has a hit (at that shot's trigger pull), or by "End the
  // run", when every target still wanting a hit costs its penalty. The time, each penalty and the total go in the open day.
  function endRun(early, at) {
    if (run.state === 'standby') { run.state = 'idle'; matchWords(); matchClock(); say('The run was called off before the beep; nothing is recorded.'); return; }
    if (run.state !== 'running') return;
    if (early) { landAll(); if (run.state !== 'running') return; }
    const timeS = Math.max(0, (at != null ? at : matchNow()) - run.t0);
    run.state = 'ended'; run.endedEarly = Boolean(early);
    run.score = MM.score(STAGE, timeS, run.hits, run.endedEarly);
    const sc = run.score;
    const rec = RD.recordMatchRun(day, { id: run.id, at: new Date().toISOString(), stage: STAGE.name, rifle: rifleId, sight: sightId, load: loadId, timeS: sc.timeS, penalties: sc.penalties, penaltyS: sc.penaltyS, totalS: sc.totalS, noShoots: sc.noShoots, missed: sc.missed, endedEarly: run.endedEarly, shots: run.shots, hits: run.hits.map((h) => ({ id: h.id, kind: h.kind, ring: h.ring ?? null })) });
    if (!rec.saved) run.saved = false;
    const lines = [`Time: ${sc.timeS.toFixed(2)} seconds.`, ...sc.penalties.map((p) => `Penalty: ${p.words}, adds ${p.s} seconds.`), sc.penalties.length ? `Total: ${sc.totalS.toFixed(2)} seconds.` : `No penalties. Total: ${sc.totalS.toFixed(2)} seconds.`];
    $('match-score').innerHTML = lines.map((l) => RD.esc(l)).join('<br>') + (run.saved ? '' : '<br>Not saved on this device (the browser refused its storage).');
    $('match-end').hidden = false;
    matchWords(); matchClock(); matchRounds(); fitView(); fitScene();
    say(run.endedEarly ? 'Run ended.' : 'Stage done: the clock stopped on the last hit.');
  }
  // Reload: about 2 seconds with its sound, then the gun is full again from the box. While it runs the gun does not fire.
  function matchReload() {
    if (!MATCH || gun.reloadUntil != null || gun.inGun >= gun.cap || run.state === 'standby') return;
    if (boxEmpty()) { say(`The box of ${day.box.size} is empty: open another box to reload.`); matchRounds(); return; }
    RD.audio(); RD.reloadSound(STAGE.rules.reloadS);
    gun.reloadUntil = now + STAGE.rules.reloadS;
    matchRounds();
  }
  function finishReload() {
    gun.reloadUntil = null;
    gun.inGun += RD.takeRounds(day, gun.cap - gun.inGun);
    saveGun(); matchRounds();
    say(`Reloaded: ${gun.inGun} in the gun.`);
  }
  // The shot on the stage, through the engine as on the line. The sight's aim (the hold with the wander, breathing and recoil) is a
  // direction in the mounted frame; each target ahead of the muzzle is met at its own distance with the engine's own drop and drift
  // for that distance (one seeded draw for the shot, so the spread is the same bullet's), tested against its face as the eye sees it.
  // A wall stops the bullet where it stands; paper and no-shoots are passed through (each struck records); steel stops it.
  function matchFire(seed) {
    if (!mounted) { say('Bring the gun up first: hold <strong>Steady</strong> (or the left trigger), then fire.'); return; }
    if (run.state !== 'running') { say(run.state === 'standby' ? 'Wait for the beep.' : 'Start the run first: the clock starts on the beep.'); return; }
    if (gun.reloadUntil != null) return;
    if (gun.inGun <= 0) { RD.clickSound(); say('Click: the gun is empty. Reload with <strong>B</strong> or the Reload button.'); return; }
    if (pending.length > 3) return;
    gun.inGun--; saveGun(); matchRounds();
    const firedAt = matchNow();
    const p = plate(), loadNow = RD.loadFor(d, rifleId, loadId);
    const aim = seed == null ? center() : { up: hold.up, right: hold.right };
    const yawS = toMoa(sideAngle(p)) / 60 + aim.right / 60, pitS = toMoa(losAngle(p)) / 60 + aim.up / 60;
    const elevS = degOf(Math.atan(Math.tan((pitS * Math.PI) / 180) * Math.cos((yawS * Math.PI) / 180)));
    const shotSeed = seed == null ? Math.floor(Math.random() * 2147483647) : seed;
    const rifleIn = { sightHeightIn: rifle.sightHeightIn[sightId], boreOffsetMoa: { up: rifle.boreOffsetMoa.up + leafMoa(), right: rifle.boreOffsetMoa.right } };
    const sightIn = { clickMoa: sight.clickMoa, windageClickMoa: sight.windageClickMoa, elevationClicks: setting.elevationClicks, windageClicks: setting.windageClicks };
    const flyTo = (D, riseFt) => E.shoot({ rand: E.seeded(shotSeed), load: loadNow, drag: d.physics.dragTables, powder: d.physics.powderTemperature, rifle: rifleIn, sight: sightIn, targetYards: D, targetRiseFt: riseFt, conditions: RD.conditionsOf(weather), wind: weather.wind, t0: seed == null ? now : 0 });
    // the wall in the bullet's way, if any, along its line over the ground
    const b = ((mountFrame.heading + yawS) * Math.PI) / 180, L = 80;
    const w = MM.wallOnLine(STAGE, player.x, player.y, player.x + Math.sin(b) * L, player.y + Math.cos(b) * L);
    const wallD = w ? w.along * L : Infinity;
    const struck = [];
    let stopD = wallD, aimedAt = null, lastFlight = 0;
    const ahead = targets.filter((t) => t.yards > 0.5 && !(t.kind === 'steel' && run.fallen.has(t.st.id))).sort((a, c2) => a.dist - c2.dist);
    for (const t of ahead) {
      if (t.dist >= stopD) break;
      const rise = t.riseFt, r = flyTo(t.dist, rise);
      if (!r.reached) continue;
      const ipm = E.inchesPerMoa(t.dist);
      const relRight = (yawS - degOf(Math.atan2(t.lateralYd, t.yards))) * 60, relUp = (elevS - degOf(Math.atan2(rise, t.dist * 3))) * 60;
      const upIn = r.hit.upIn + relUp * ipm, rightIn = r.hit.rightIn + relRight * ipm;
      if (t === p) aimedAt = { upIn, rightIn, timeS: r.timeS, mach: r.mach };
      const faceRightIn = rightIn / t.slant; // across the face itself, which is turned from the line of sight
      if (Math.abs(upIn) > t.st.heightIn / 2 || Math.abs(faceRightIn) > t.st.widthIn / 2) continue;
      const ring = t.st.kind === 'paper' ? MM.ringOf(STAGE, upIn, faceRightIn) : null;
      struck.push({ id: t.st.id, kind: t.st.kind, ring, upIn: Math.round(upIn * 100) / 100, rightIn: Math.round(faceRightIn * 100) / 100, dist: Math.round(t.dist * 100) / 100 });
      lastFlight = r.timeS;
      if (t.st.kind === 'steel') { stopD = t.dist; break; }
    }
    if (!aimedAt) { const r = flyTo(p.dist, p.riseFt); aimedAt = { upIn: r.reached ? r.hit.upIn + aim.up * E.inchesPerMoa(p.dist) : null, rightIn: r.reached ? r.hit.rightIn + aim.right * E.inchesPerMoa(p.dist) : null, timeS: r.timeS, mach: r.mach }; }
    const wallHit = !struck.some((s) => s.kind === 'steel') && wallD < Infinity;
    lastShotInput = { targetYards: p.dist, targetRiseFt: p.riseFt, sightHeightIn: rifle.sightHeightIn[sightId], tempF: weather.tempF, timeS: aimedAt.timeS, seed: shotSeed };
    RD.shotSound(1, RD.soundProfile(d, rifleId, loadId));
    flash = 0.9;
    recoil.up += 14 * RD.recoilOf(d, rifleId, loadId) * (0.8 + Math.random() * 0.4); recoil.right += 4 * RD.recoilOf(d, rifleId, loadId) * (0.5 + Math.random());
    lastShotAt = now;
    run.shots++;
    const shot = { n: day.shots.length + pending.length + 1, place: 'match', run: run.id, yards: Math.round(p.dist * 10) / 10, target: p.kind, aimedAt: p.st.id, sight: sightId, elevationClicks: setting.elevationClicks, windageClicks: setting.windageClicks,
      heldUpMoa: Math.round((aim.up + toMoa(losAngle(p))) * 10) / 10, heldRightMoa: Math.round((aim.right + toMoa(sideAngle(p))) * 10) / 10,
      reached: aimedAt.upIn != null, upIn: aimedAt.upIn != null ? Math.round(aimedAt.upIn * 100) / 100 : null, rightIn: aimedAt.rightIn != null ? Math.round(aimedAt.rightIn * 100) / 100 : null,
      hit: struck.length > 0, struck, wall: wallHit ? w.wall.id : null, flightS: lastFlight || aimedAt.timeS, aim: aimMode };
    const ipm = E.inchesPerMoa(p.dist);
    pending.push({ match: true, at: now + (lastFlight || aimedAt.timeS || 0.02), shot, firedAt, runId: run.id, t: p, dust: !struck.length && !wallHit && aimedAt.upIn != null ? { rightMoa: aimedAt.rightIn / ipm, upMoa: aimedAt.upIn / ipm } : null });
  }
  function landMatch(s) {
    const inRun = s.runId === run.id && run.state === 'running';
    for (const k of s.shot.struck) {
      const t = stageTarget(k.id), back = (k.dist * 3) / E.speedOfSound(weather.tempF);
      if (k.kind === 'steel') { if (inRun) run.fallen.add(k.id); if (scene) { scene.strike(t.steelIx, k.upIn, k.rightIn); if (inRun) scene.fall(t.steelIx, true); } RD.ringSound(back, 0.8); }
      else { if (inRun) { (run.holes[k.id] = run.holes[k.id] || []).push({ upIn: k.upIn, rightIn: k.rightIn, n: s.shot.n }); if (scene) scene.setPaper(t.paperIx, holesOf(t)); } RD.thudSound(back, 0.08); }
      if (inRun) run.hits.push({ id: k.id, kind: k.kind, ring: k.ring });
    }
    if (s.dust) dust.push({ t: s.t, rightMoa: s.dust.rightMoa, upMoa: s.dust.upMoa, bornAt: now, yards: s.t.yards });
    if (!s.shot.struck.length) RD.thudSound(0.05, 0.3);
    const rec = RD.recordShot(day, { ...s.shot });
    if (!rec.saved) run.saved = false;
    const words = s.shot.struck.map((k) => (k.kind === 'steel' ? `steel ${k.id.replace(/\D/g, '')} down` : k.kind === 'noshoot' ? 'a no-shoot hit' : `paper ${k.id.replace(/\D/g, '')}, ${MM.ringWords(k.ring)}`));
    say(words.length ? `<strong>Hit</strong>: ${RD.esc(words.join('; '))}.` : s.shot.wall ? '<strong>Miss</strong>: into a wall.' : '<strong>Miss</strong>.');
    matchWords();
    if (inRun && !MM.remaining(STAGE, run.hits).length) endRun(false, s.firedAt);
  }
  // Each frame: the beep, the reload's end, walking and turning (the on-screen stick, the controller's sticks, the keys), the clock.
  function stepMatch(dt) {
    if (run.state === 'standby' && now >= run.beepAt) { RD.timerBeep(); run.state = 'running'; run.t0 = matchNow(); matchWords(); say('Beep: the clock is running.'); }
    if (gun.reloadUntil != null && now >= gun.reloadUntil) finishReload();
    const L = padSticks.left, R = padSticks.right;
    if (!mounted) {
      // range-day-thirty-seven: how far the sticks are pushed sets the pace (MM.pace: slow walk, today's walk at a little past
      // halfway, a run at the edge); the keys walk at today's pace, and with Shift held they run
      const kp = keysIn.run ? 1 : STAGE.walkAtPush;
      let f = stickIn.y + L.y + (keysIn.fwd - keysIn.back) * kp, s = stickIn.x + L.x + (keysIn.right - keysIn.left) * kp;
      const m = Math.min(1, Math.hypot(f, s));
      movePace = m > 0 && run.state !== 'standby' ? MM.pace(STAGE, m) : 0;
      if (movePace > 0) { const u = Math.hypot(f, s), v = movePace * dt; const np = MM.step(STAGE, { x: player.x, y: player.y, heading: gaze.heading }, (f / u) * v, (s / u) * v); player.x = np.x; player.y = np.y; }
      const turn = (R.x + keysIn.turnR - keysIn.turnL) * STAGE.turnDegPerS * dt, tip = R.y * STAGE.turnDegPerS * 0.5 * dt;
      if (turn || tip) { gaze.heading = normDeg(gaze.heading + turn); gaze.pitch = clampPitch(gaze.pitch + tip); gazeBase.heading += turn; gazeBase.pitch += tip; }
    } else if (R.x || R.y) {
      // the controller's right stick swings the raised gun, STAGE.gunUpTurnDegPerS at full push (the square of the stick, so a small push is a small move)
      const rate = STAGE.gunUpTurnDegPerS * 60 * dt, dr = R.x * Math.abs(R.x) * rate, du = R.y * Math.abs(R.y) * rate;
      hold.right += dr; hold.up += du; tiltBase.right += dr; tiltBase.up += du;
    }
    matchClock();
  }
  // --- the match's picture ------------------------------------------------------------------------------------
  // With the full picture the scene draws the stage; this canvas adds the gun at ready, or the sight with the gun up. The plain picture
  // is drawn here by one projection that matches the scene's camera (the eye, its facing, and the same up-and-sideways tangents).
  const paperCache = {};
  function paintStagePaper(g, wPx, hPx, t, holes) {
    const ppi = wPx / t.widthIn, cx = wPx / 2, cy = hPx / 2;
    g.fillStyle = '#f2efe6'; g.fillRect(0, 0, wPx, hPx);
    if (t.noShoot) {
      // a no-shoot: the sheet marked all over, a red border and the words across it
      g.strokeStyle = '#c4281c'; g.lineWidth = 1.6 * ppi; g.strokeRect(0.8 * ppi, 0.8 * ppi, wPx - 1.6 * ppi, hPx - 1.6 * ppi);
      g.fillStyle = '#c4281c'; g.font = `bold ${Math.round(3.4 * ppi)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('NO', cx, cy - 2.4 * ppi); g.fillText('SHOOT', cx, cy + 2.4 * ppi);
    } else {
      const R = STAGE.rings, names = MM.RING_NAMES.slice().reverse(); // 5 out to x in
      for (const n of names) {
        const r = (R[n] / 2) * ppi, inBlack = R[n] <= R['9'];
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
        if (n === '9') { g.fillStyle = '#141414'; g.fill(); }
        g.strokeStyle = inBlack ? '#e9e6dc' : '#141414'; g.lineWidth = Math.max(0.5, 0.06 * ppi); g.stroke();
        if (n !== 'x' && n !== '10' && ppi > 2) { g.fillStyle = inBlack ? '#e9e6dc' : '#141414'; g.font = `${Math.round(0.9 * ppi)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, cx, cy - r + 0.75 * ppi); }
      }
    }
    for (const h of holes) {
      const hx = cx + h.rightIn * ppi, hy = cy - h.upIn * ppi;
      g.fillStyle = 'rgba(232, 245, 42, 0.0)';
      g.fillStyle = '#d8d3c4'; g.beginPath(); g.arc(hx, hy, Math.max(1, (h.holeIn / 2) * ppi * 1.6), 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0d0c0b'; g.beginPath(); g.arc(hx, hy, Math.max(0.7, (h.holeIn / 2) * ppi), 0, Math.PI * 2); g.fill();
    }
  }
  // The eyes' view this frame, for the scene and the plain picture alike: a facing (degrees from downrange), the tangents sideways and
  // up from it, and the field of view across the picture. Walking, the eyes' own; with the gun up, the sight's, in the frame of the
  // facing at the moment it came up. lastMatchView keeps the view the last frame was drawn with, for the tests.
  function matchView() {
    if (!mounted) return { heading: gaze.heading, yawDeg: 0, pitchDeg: gaze.pitch, fovDeg: STAGE.viewDeg };
    const c = center(), a = plate();
    return { heading: mountFrame.heading, yawDeg: (toMoa(sideAngle(a)) + c.right) / 60, pitchDeg: (toMoa(losAngle(a)) + c.up) / 60 + aimDropDeg(), fovDeg: fovMoa() / 60, aimPitchDeg: (toMoa(losAngle(a)) + c.up) / 60 };
  }
  let lastMatchView = null;
  // range-day-twenty-eight: with the gun up in the wide view the sights sit STAGE.sightLineBelowCentre of the view's height below its
  // middle (Dan, 9 Dec 2026: the sight "pops up too high"). The eyes' view stays where it was; the gun aims this many degrees below
  // the view's middle, so nothing in the world moves when the gun comes up. The magnifier's narrow view keeps its aim in the middle.
  const aimDropDeg = () => (MATCH && matchWide() ? (Math.atan(2 * STAGE.sightLineBelowCentre * Math.tan((STAGE.viewDeg * Math.PI) / 360)) * 180) / Math.PI : 0);
  // Where the aim point is on the screen: the middle, except with the gun up in the match's wide view, where it is the aim's direction
  // seen through the eyes' view (below the middle by the drop, exactly, whatever the view's turn).
  function aimOnScreen() {
    const size = view.size;
    if (!MATCH || !mounted || !aimDropDeg()) return [size / 2, size / 2];
    const v = matchView(), P = projector(v.heading, v.yawDeg, v.pitchDeg, v.fovDeg, size);
    return P.dir(v.yawDeg, v.aimPitchDeg);
  }
  // The raise: the gun travels up into the sight line over STAGE.raiseS seconds after Steady; 0 at Steady, 1 when up.
  let raisedAt = -Infinity;
  const raiseDone = () => (STAGE && STAGE.raiseS > 0 ? Math.min(1, Math.max(0, (now - raisedAt) / STAGE.raiseS)) : 1);
  // The eye's projection: a facing (degrees), then the tangents sideways and up (as the scene's camera takes them), and a field of view.
  function projector(heading, yawDeg, pitchDeg, fovDeg, size) {
    const h = (heading * Math.PI) / 180, sh = Math.sin(h), ch = Math.cos(h);
    let F = [Math.tan((yawDeg * Math.PI) / 180), Math.tan((pitchDeg * Math.PI) / 180), 1];
    const fl = Math.hypot(...F); F = F.map((v) => v / fl);
    const rl = Math.hypot(F[2], F[0]), Rv = [F[2] / rl, 0, -F[0] / rl];
    const U = [F[1] * Rv[2] - F[2] * Rv[1], F[2] * Rv[0] - F[0] * Rv[2], F[0] * Rv[1] - F[1] * Rv[0]];
    const f = size / 2 / Math.tan((fovDeg * Math.PI) / 360), eyeFt = STAGE.eyeHeightFt;
    const cam = (X, Y, Zft) => { const dx = X - player.x, dy = Y - player.y, up = (Zft - eyeFt) / 3; const a = dx * sh + dy * ch, r = dx * ch - dy * sh; return [r * Rv[0] + up * Rv[1] + a * Rv[2], r * U[0] + up * U[1] + a * U[2], r * F[0] + up * F[1] + a * F[2]]; };
    const scr = (c) => [size / 2 + (c[0] / c[2]) * f, size / 2 - (c[1] / c[2]) * f];
    // a direction in the facing's frame (the tangents sideways and up, as the scene's camera takes them) on the screen
    const dir = (yDeg, pDeg) => { const d = [Math.tan((yDeg * Math.PI) / 180), Math.tan((pDeg * Math.PI) / 180), 1]; return scr([d[0] * Rv[0] + d[1] * Rv[1] + d[2] * Rv[2], d[0] * U[0] + d[1] * U[1] + d[2] * U[2], d[0] * F[0] + d[1] * F[1] + d[2] * F[2]]); };
    return { cam, scr, dir, near: 0.05 };
  }
  // A polygon in the world, clipped at the eye's near plane and filled.
  function worldPoly(g, P, pts, fill, stroke) {
    const cs = pts.map((p) => P.cam(p[0], p[1], p[2])), out = [];
    for (let i = 0; i < cs.length; i++) {
      const a = cs[i], b = cs[(i + 1) % cs.length], ia = a[2] >= P.near, ib = b[2] >= P.near;
      if (ia) out.push(a);
      if (ia !== ib) { const k = (P.near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, P.near]); }
    }
    if (out.length < 2) return;
    g.beginPath(); out.forEach((c, i) => { const [x, y] = P.scr(c); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
  }
  function drawPlainStage(g, size) {
    const v = matchView(), P = projector(v.heading, v.yawDeg, v.pitchDeg, v.fovDeg, size);
    const sky = g.createLinearGradient(0, 0, 0, size); sky.addColorStop(0, '#9fc2e6'); sky.addColorStop(1, '#e7e3d2');
    g.fillStyle = sky; g.fillRect(0, 0, size, size);
    // the ground to the horizon (a point far along the facing at eye height)
    const hd = ((mounted ? mountFrame.heading : gaze.heading) * Math.PI) / 180;
    const hc = P.cam(player.x + Math.sin(hd) * 1e5, player.y + Math.cos(hd) * 1e5, STAGE.eyeHeightFt);
    const hy = hc[2] > 0 ? Math.max(-size, Math.min(2 * size, P.scr(hc)[1])) : (gaze.pitch > 0 ? 2 * size : -size);
    g.fillStyle = '#a88760'; g.fillRect(0, hy, size, size * 3);
    const W = STAGE.walk;
    worldPoly(g, P, [[W.xMin, W.yMin, 0], [W.xMax, W.yMin, 0], [W.xMax, W.yMax, 0], [W.xMin, W.yMax, 0]], '#b39368', '#6d5233');
    // walls and targets, far to near
    const things = [];
    for (const w of STAGE.walls) things.push({ d: Math.hypot((w.x1 + w.x2) / 2 - player.x, (w.y1 + w.y2) / 2 - player.y), draw: () => worldPoly(g, P, [[w.x1, w.y1, 0], [w.x2, w.y2, 0], [w.x2, w.y2, STAGE.wallHeightFt], [w.x1, w.y1, STAGE.wallHeightFt]], '#b9925e', '#4f3a22') });
    for (const t of targets) {
      const s = t.st, hw = s.widthIn / 72, hIn = s.heightIn / 12, top = s.centreFt + hIn / 2, bot = s.centreFt - hIn / 2;
      things.push({ d: Math.hypot(s.x - player.x, s.y - player.y), draw: () => {
        if (s.kind === 'steel') {
          worldPoly(g, P, [[s.x - 0.03, s.y, s.groundFt], [s.x + 0.03, s.y, s.groundFt], [s.x + 0.03, s.y, bot], [s.x - 0.03, s.y, bot]], '#4a3d30');
          if (run.fallen.has(s.id)) worldPoly(g, P, [[s.x - hw, s.y, s.groundFt], [s.x + hw, s.y, s.groundFt], [s.x + hw, s.y + hIn / 3, s.groundFt], [s.x - hw, s.y + hIn / 3, s.groundFt]], '#8d8a84', '#3a3a3a');
          else worldPoly(g, P, [[s.x - hw, s.y, bot], [s.x + hw, s.y, bot], [s.x + hw, s.y, top], [s.x - hw, s.y, top]], '#cfcbc2', '#3a3a3a');
          return;
        }
        worldPoly(g, P, [[s.x - hw - 0.05, s.y + 0.01, s.groundFt], [s.x - hw, s.y + 0.01, s.groundFt], [s.x - hw, s.y + 0.01, top], [s.x - hw - 0.05, s.y + 0.01, top]], '#3b3128');
        worldPoly(g, P, [[s.x + hw, s.y + 0.01, s.groundFt], [s.x + hw + 0.05, s.y + 0.01, s.groundFt], [s.x + hw + 0.05, s.y + 0.01, top], [s.x + hw, s.y + 0.01, top]], '#3b3128');
        const cs = [[s.x - hw, s.y, top], [s.x + hw, s.y, top], [s.x - hw, s.y, bot]].map((p) => P.cam(...p));
        if (cs.some((c) => c[2] < P.near)) return;
        const [a, b, c] = cs.map((x) => P.scr(x));
        const holes = holesOf(t), key = `${s.id}:${holes.length}`;
        let pc = paperCache[s.id];
        if (!pc || pc.key !== key) { const cv = pc ? pc.cv : document.createElement('canvas'); cv.width = Math.round(s.widthIn * 6); cv.height = Math.round(s.heightIn * 6); paintStagePaper(cv.getContext('2d'), cv.width, cv.height, { ...fixedOnStage(t), noShoot: t.noShoot }, holes); pc = paperCache[s.id] = { cv, key }; }
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
        const sc = canvas.width / size;
        g.setTransform(((b[0] - a[0]) / pc.cv.width) * sc, ((b[1] - a[1]) / pc.cv.width) * sc, ((c[0] - a[0]) / pc.cv.height) * sc, ((c[1] - a[1]) / pc.cv.height) * sc, a[0] * sc, a[1] * sc);
        g.drawImage(pc.cv, 0, 0); g.restore();
      } });
    }
    things.sort((a, b) => b.d - a.d).forEach((x) => x.draw());
  }
  // range-day-twenty-eight: the scale the sight itself is drawn at in the match: the world's own (k), but never smaller than a view
  // STAGE.sightPictureDeg across would show it, so a front post, a dot and the SeeAll's triangle stay big enough to aim with on a
  // phone while the world keeps the walking field. The sight's centre is the aim point at any scale; the magnifier's narrow view is
  // larger than the floor and keeps its own.
  const sightK = (k, size) => Math.max(k, (size / 2 / Math.tan((STAGE.sightPictureDeg * Math.PI) / 360)) * (Math.PI / 10800));
  // The gun carried at ready is out of the picture: walking shows the stage alone, and Steady brings the gun up into view from
  // below (range-day-twenty-nine: the old dark wedge with a brown oval was a placeholder; Dan, 10 Dec: "Looks good up. Looks like
  // shit down."). Nothing is drawn for it until a carried gun Dan has seen and accepted replaces this.
  function drawCarried() {}
  function drawMatch() {
    const { g, size } = view;
    const scale = canvas.width / size;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    const k = pxPerMoa();
    const aim = aimOnScreen(), up = mounted ? raiseDone() : 0;
    lastMatchView = { ...matchView(), size, x: player.x, y: player.y, mounted, aim, raise: up };
    let drawn = false;
    if (sceneOn()) {
      try { syncScene(); scene.render(now); drawn = true; } catch (e) {
        sceneFailed = true; measuring = null;
        showPlain('This device could not draw the full picture; showing the plain one.');
        if (window.Sentry && window.Sentry.captureException) try { window.Sentry.captureException(e); } catch {}
      }
      if (drawn) { g.clearRect(0, 0, size, size); if (measuring) { measuring.frames++; if (now >= measuring.until) measured(); } }
    }
    if (!drawn) drawPlainStage(g, size);
    if (mounted) {
      g.save(); drawDust(g, size, k);
      if (flash > 0) { g.fillStyle = `rgba(255, 230, 180, ${flash})`; g.fillRect(0, 0, size, size); }
      g.restore();
      // the gun comes up from below over the raise (eased: fast first, settling into the line); the aim is already where it ends
      const lift = (1 - up) * (1 - up) * size * 0.6;
      g.save(); g.translate(0, lift); drawSight(g, size, sightK(k, size), aim[0], aim[1]); g.restore();
    } else drawCarried(g, size);
  }
  if (MATCH) {
    // the walking stick over the view's lower left: the knob follows the finger; inside the faint ring is a walk (today's pace at the
    // ring), out to the stick's edge a run (range-day-thirty-seven)
    const st = $('stick'), knob = $('stick-knob');
    st.hidden = false;
    const moveStick = (e) => { const r = st.getBoundingClientRect(), R = r.width / 2; let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R); const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; } stickIn.x = dx / R; stickIn.y = -dy / R; knob.style.transform = `translate(${dx}px, ${dy}px)`; };
    const letGo = () => { stickIn.x = 0; stickIn.y = 0; stickIn.id = null; knob.style.transform = ''; };
    st.addEventListener('pointerdown', (e) => { e.preventDefault(); if (stickIn.id != null) return; stickIn.id = e.pointerId; try { st.setPointerCapture(e.pointerId); } catch {} moveStick(e); });
    st.addEventListener('pointermove', (e) => { if (e.pointerId === stickIn.id) moveStick(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(ev, (e) => { if (e.pointerId === stickIn.id) letGo(); });
    st.addEventListener('contextmenu', (e) => e.preventDefault());
    // the keys on a computer: W and S (or up and down) walk, A and D step sideways, left and right turn, Shift held runs
    const KEYS = { w: 'fwd', arrowup: 'fwd', s: 'back', arrowdown: 'back', a: 'left', d: 'right', arrowleft: 'turnL', arrowright: 'turnR', shift: 'run' };
    const keyOf = (e) => (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) ? null : KEYS[e.key.toLowerCase()]);
    window.addEventListener('keydown', (e) => { const k = keyOf(e); if (k) { keysIn[k] = 1; e.preventDefault(); } });
    window.addEventListener('keyup', (e) => { const k = keyOf(e); if (k) keysIn[k] = 0; });
    window.addEventListener('blur', () => { for (const k of Object.keys(keysIn)) keysIn[k] = 0; });
    $('matchpanel').hidden = false;
    $('match-run').addEventListener('click', () => { RD.audio(); if (run.state === 'standby' || run.state === 'running') endRun(true); else startRun(); });
    $('match-reload').addEventListener('click', () => matchReload());
    $('match-again').addEventListener('click', () => { RD.audio(); startRun(); });
    $('result').innerHTML = 'Walk with the stick, or the controller\'s left thumbstick; look around by dragging the view or with the right thumbstick. Hold <strong>Steady</strong> to bring the gun up, then <strong>Fire</strong>.';
    $('intro').textContent = `${STAGE.name[0].toUpperCase()}${STAGE.name.slice(1)} on the ${course.name.replace(/ \(.*\)$/, '')}: ${STAGE.words}. ${RD.rifleWords(d, rifleId, loadId)} with ${sight.name.replace(/ \(.*\)$/, '')}, ${d.loads[loadId].name.replace(/ \(.*\)$/, '')}; ${gun.cap} rounds to a magazine.`;
    placeTargets(0);
    matchWords();
  }

  // --- the loop ------------------------------------------------------------------------------------------
  function frame() {
    const t = performance.now() / 1000;
    const dt = Math.min(0.05, t - last); last = t; now += dt;
    stepWander(dt);
    if (PLAYBACK) playStep(dt);
    if (aimMode === 'tilt' && now - steadyShownAt >= 1) steadinessLine();
    padStep(dt);
    if (MATCH) stepMatch(dt);
    autoPick();
    flash = Math.max(0, flash - dt * 4);
    for (let i = pending.length - 1; i >= 0; i--) if (now >= pending[i].at) land(pending.splice(i, 1)[0]);
    for (let i = dust.length - 1; i >= 0; i--) if (now - dust[i].bornAt > d.physics.dust.lifeS) dust.splice(i, 1);
    draw();
    requestAnimationFrame(frame);
  }
  // Where the last shot went and the book's line each hold two lines of text in a slot of fixed height; a longer text is
  // marked and opens on a tap over what is below it, so nothing under the thumb moves. New text closes it again.
  for (const id of ['result', 'book-line']) {
    const el = $(id);
    const measure = () => { const open = el.classList.contains('open'); el.classList.remove('open'); el.classList.toggle('long', el.scrollHeight > el.clientHeight + 1); if (open && el.classList.contains('long')) el.classList.add('open'); };
    new MutationObserver(() => { el.classList.remove('open'); measure(); }).observe(el, { childList: true, characterData: true, subtree: true });
    window.addEventListener('resize', measure);
    el.addEventListener('click', (e) => { if (e.target.closest('a')) return; if (el.classList.contains('open')) el.classList.remove('open'); else if (el.classList.contains('long')) el.classList.add('open'); });
    measure();
  }
  if (!PLAYBACK) applyZero();
  renderLog(); conditions(); rounds(); bookLine(); coldLine(); paperRow(); showPicked();
  if (WIDE) showWide();
  if (PLAYBACK && !picture) picture = 'plain'; // playback measures nothing and writes no setting: a device with none chosen yet sees Plain
  fitView(); fitScene(); choosePicture();
  if (PLAYBACK) startPlayback();
  requestAnimationFrame(frame);
  // For the screenshot run and tests: a way to read the state without guessing.
  window.RangeDayLine = {
    // range-day-twenty-seven: the match's state and its own doors, for the tests (the stage frame: x yards right, y yards downrange)
    match: MATCH ? {
      stage: STAGE, get player() { return { x: player.x, y: player.y }; }, get gaze() { return { heading: gaze.heading, pitch: gaze.pitch }; }, get mounted() { return mounted; },
      setPlayer(x, y, heading, pitch) { if (!MM.free(STAGE, x, y)) return false; player.x = x; player.y = y; if (heading != null) gaze.heading = heading; if (pitch != null) gaze.pitch = pitch; return true; },
      face(id) { const t = STAGE.targets.find((x) => x.id === id); gaze.heading = MM.headingTo(player, t.x, t.y); gaze.pitch = degOf(Math.atan2(t.centreFt - STAGE.eyeHeightFt, Math.hypot(t.x - player.x, t.y - player.y) * 3)); },
      walk(aheadYd, rightYd) { const np = MM.step(STAGE, { x: player.x, y: player.y, heading: gaze.heading }, aheadYd, rightYd); player.x = np.x; player.y = np.y; return np; },
      setStick(x, y) { stickIn.x = x; stickIn.y = y; }, get pace() { return movePace; },
      mount() { steadyOn(); }, unmount() { steadyOff(); },
      aimAt(id, up = 0, right = 0, force = false) { const t = stageTarget(id); if (!t || (t.away && !force)) return false; target = t; hold.up = up; hold.right = right; return true; },
      get targets() { return targets.map((t) => ({ id: t.st.id, kind: t.st.kind, away: Boolean(t.away), dist: t.dist, yards: t.yards, lateralYd: t.lateralYd, riseFt: t.riseFt, slant: t.slant })); },
      get frameHeading() { return mountFrame.heading; }, get weather() { return weather; },
      get target() { return target.st.id; },
      start() { startRun(); }, beepNow() { run.beepAt = now; }, end() { endRun(true); },
      get run() { return { state: run.state, id: run.id, hits: run.hits.slice(), fallen: [...run.fallen], score: run.score, shots: run.shots, t0: run.t0 }; },
      get gun() { return { cap: gun.cap, inGun: gun.inGun, reloading: gun.reloadUntil != null }; }, reload() { matchReload(); },
      setClock(f) { matchNow = f; }, get box() { return day.box.left; },
      sees(id) { const t = STAGE.targets.find((x) => x.id === id); return MM.sees(STAGE, player, t); },
      // range-day-twenty-eight: the view the last frame was drawn with, and where a stage point (yards, yards, feet above the
      // walking area's ground) stood on the screen in it, in CSS pixels from the view's top left; null behind the eye
      get view() { return lastMatchView ? { ...lastMatchView } : null; },
      screenOf(x, y, zFt) { const v = lastMatchView; if (!v) return null; const P = projector(v.heading, v.yawDeg, v.pitchDeg, v.fovDeg, v.size); const cm = P.cam(x, y, zFt); return cm[2] > P.near ? P.scr(cm) : null; },
      flipMagnifier() { if (magnifier) $('magnifier').click(); return magnifierIn(); },
    } : null,
    // the shot timer's test door: its button's tap, and a clock the test can set (milliseconds), for a scripted string
    toggleTimer: () => toggleTimer(), setTimerClock: (f) => { timerNow = f; }, get timer() { return day.timer || []; },
    // range-day-fourteen: the playback's state and its own controls, for the tests (the clock in seconds along the day)
    playback: PLAYBACK ? { get clock() { return PB.clock; }, get end() { return PB.end; }, get playing() { return PB.playing; }, get pace() { return PB.pace; }, get current() { return PB.cur; },
      get events() { return PB.ev.map((e) => ({ n: e.s.n, key: e.t ? e.t.key : null, viewT: e.viewT, fireT: e.fireT, strikeT: e.strikeT, flightS: e.s.flightS ?? null })); },
      get drawn() { return drawnStrikes.slice(); }, get traceAt() { return PB.traceAt || null; }, seek(t) { pbSeek(t); }, pause() { PB.playing = false; pbButtons(); }, play() { PB.playing = true; pbButtons(); },
      strikeOnScreen(n) { const e = PB.ev.find((x) => x.s.n === n); if (!e || !e.t) return null; const m = pbStrikeMoa(e), at = plateAt(e.t); return toScreen(at.right + m.right, at.up + m.up); } } : null,
    // range-day-sixteen: the way of aiming, a made-up orientation fed as the browser's event would be, Center, and the hold
    get aimMode() { return aimMode; }, setAimMode(m) { setAimMode(m, true); }, get gearing() { return gearing; }, setGearing(g) { $('gearing').value = String(g); $('gearing').dispatchEvent(new Event('change')); },
    feedOrientation(alpha, beta, gamma, t) { onTilt({ alpha, beta, gamma, t }); }, center() { $('aim-center').click(); }, get hold() { return { up: hold.up, right: hold.right }; }, get tilt() { return tiltReader.now; }, setSteady(on) { if (on) steadyOn(); else steadyOff(); }, get steady() { return steady; },
    get wakeLock() { return Boolean(wake); },
    // range-day-thirty-one: the line's wide view: whether the eyes are up, where they look (minutes of angle from the target's centre)
    get wide() { return wide; }, get look() { return { up: look.up, right: look.right }; }, setLook(up, right) { look.up = up; look.right = right; clampLook(); },
    getDown() { if (wide) dropIn(); }, putDown() { if (wide && leaning) putDown(); }, comeUp() { if (!wide && WIDE) comeUp(); }, get leaning() { return leaning; }, leanIn() { if (wide) leanIn(); },
    // range-day-twenty-five: whether the firing line counts a game controller as connected (its marker shown)
    get pad() { return padOn; },
    // range-day-thirty-two: the line's sight picture alone, drawn on a clear square of `size` pixels at the line's own scale for
    // that size (the same pixels per MOA a view of that size draws), for the test that its aim geometry is the data's
    sightOn(c) { const g2 = c.getContext('2d'), k = (c.width / view.size) * pxPerMoa(); g2.clearRect(0, 0, c.width, c.height); drawSight(g2, c.width, k); return k; },
    fire, landAll, get log() { return log; }, get pending() { return pending.length; }, get setting() { return setting; }, setHold(up, right) { hold.up = up; hold.right = right; }, setZoom(m) { mag = m; $('zoom').value = m; zoomText(); }, get plate() { return plate(); }, get day() { return day; }, get weather() { return weather; }, get windCall() { return windCall(); },
    // Each plate's angle from the firing line (sideways and upward, in MOA) and the height the drawing uses; the last shot's inputs to the engine.
    get plateAngles() { return plates.map((p) => ({ yards: p.yards, riseFt: riseOf(p), lateralYd: p.lateralYd, upMoa: toMoa(losAngle(p)), rightMoa: toMoa(sideAngle(p)) })); },
    get lastShotInput() { return lastShotInput; },
    get fovMoa() { return fovMoa(); },
    // how far the last shot's recoil still holds the view off, in MOA (the screenshot states wait for it to settle)
    drawnPaper(key) { return drawnPaper[key] || null; },
    get recoilMoa() { return Math.hypot(recoil.up, recoil.right); },
    // the spotting scope: whether the view is at it, going there and back, its zoom, and its field of view in MOA at a power
    get spotting() { return spotting; }, setSpotting(on) { setSpotting(on); }, setSpotZoom(m) { spotMag = m; $('spot-zoom').value = m; spotZoomText(); }, get spotZoom() { return spotMag; },
    spotFovMoa(m) { return spotFovMoa(m); }, setSpotAim(up, right) { spotAim.up = up; spotAim.right = right; }, get spotAim() { return { up: spotAim.up, right: spotAim.right }; },
    // The picture in force, the scene (or null), and for a plate: where the plain drawing puts its centre and where the scene does, from the same aim at the same instant.
    get picture() { return scene ? scene.quality : 'plain'; }, get scene() { return scene; }, get sceneLoading() { return sceneLoading; }, get sceneFailed() { return sceneFailed; },
    // range-day-ten: every target (near first, then the plates), the one chosen, and where any target's centre is drawn under both pictures.
    get targets() { return targets.map((t) => ({ key: t.key, kind: t.kind, yards: t.yards, widthIn: t.widthIn, heightIn: t.heightIn, riseFt: t.riseFt, lateralYd: t.lateralYd, steelIx: t.steelIx ?? null, paperIx: t.paperIx ?? null, mover: Boolean(t.mover) })); },
    // range-day-thirty-one: the moving steel, for the tests: the line's clock; a mover's place (MOA from the chosen target's centre)
    // now plus aheadS seconds; the engine's own result for a seeded shot at the chosen target as things stand (the shot fire(seed)
    // would fire, not fired); and where the 3D picture last put each mover
    get now() { return now; },
    moverAim(key, aheadS = 0) { const t = targets.find((x) => x.key === key); if (!t || !t.mover) return null; const at = t === target ? { up: 0, right: 0 } : plateAt(t); return { up: at.up + moverUpMoa(t, now + aheadS), right: at.right + moverOffMoa(t, now + aheadS), offYd: MV.at(t.mover, now + aheadS).offYd }; },
    dryShot(seed) { const p = plate(); const r = E.shoot(shotInputs(p, RD.loadFor(d, rifleId, loadId), seed)); return { timeS: r.timeS, reached: r.reached, upIn: r.hit ? r.hit.upIn : null, rightIn: r.hit ? r.hit.rightIn : null, ipm: inchPerMoa(p.yards) }; },
    get target() { return { key: target.key, kind: target.kind, yards: target.yards }; },
    setTarget(key) { $('plate').value = key; $('plate').dispatchEvent(new Event('change')); },
    // range-day-twenty-six: how the chosen target came to be chosen ('hand', 'aim' or null at the start), the aim's dwell, and the target the aim is on now
    get pickedBy() { return pickedBy; }, autoDwellS: AUTO_DWELL_S, get aimedTarget() { const t = aimedTarget(center()); return t ? t.key : null; },
    // range-day-thirty-four: the target the pick gives for an aim at exactly (up, right) MOA from the chosen target's center, no wander; and the line's clock moved on
    pickAt(up, right) { const t = aimedTarget({ up, right }); return t ? t.key : null; }, advanceClock(s) { now += s; },
    targetAt(key) { const t = targets.find((x) => x.key === key); if (!t) return null; const at = t === target ? { up: 0, right: 0 } : plateAt(t), m = plateMoa(t); return { up: at.up, right: at.right, wMoa: m.w, hMoa: m.h }; },
    holes(key) { const t = targets.find((x) => x.key === key); return t && t.kind === 'paper' ? holesOf(t) : []; },
    steelMarks(key) { const t = targets.find((x) => x.key === key); return t && t.kind === 'steel' ? RD.steelMarks(day, t) : []; },
    targetOnScreen(key) { const t = targets.find((x) => x.key === key), at = plateAt(t); const plain = toScreen(at.right, at.up); if (!scene) return { plain, scene: null }; syncScene(); const w = t.kind === 'paper' ? scene.paperWorld(t.paperIx) : scene.plateWorld(t.steelIx); return { plain, scene: scene.project(w.x, w.y, w.z) }; },
    plateOnScreen(ix) { const p = plates[ix], at = plateAt(p); const plain = toScreen(at.right, at.up); if (!scene) return { plain, scene: null }; syncScene(); const w = scene.plateWorld(ix); return { plain, scene: scene.project(w.x, w.y, w.z) }; },
    setPicture(v) { picture = v; measuring = null; if (v === 'plain') showPlain(''); else return startScene(v); },
    // range-day-fourteen: the reticle alone, drawn by the same drawing at the view's present scale onto a blank canvas the size of
    // the view, so the tests can read its marks without the ground behind them.
    reticleAlone() { const size = view.size, c = document.createElement('canvas'); c.width = size; c.height = size; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); if (sight.reticle && (sight.reticle.marksMoaBelowZero || MARKED.includes(sight.reticle.kind))) drawReticle(g, size, pxPerMoa(), size / 2, size / 2); return c; },
    // The drawn geometry, in pixels at the view's scale: what the tests compare with the data's angles.
    get geometry() {
      const k = pxPerMoa();
      return { pxPerMoa: k, viewPx: view.size, dotPx: sight.kind === 'dot' ? sight.dotMoa * k : null, notchDepthPx: sight.notchDepthMoa ? sight.notchDepthMoa * k : null,
        marksPx: sight.reticle && sight.reticle.marksMoaBelowZero ? sight.reticle.marksMoaBelowZero.map((m) => ({ yards: m.yards, px: m.moaBelowZero * k })) : null,
        leafMoa: leaf ? leafMoa() : null, magnifierIn: magnifierIn(),
        // range-day-twelve: each iron front's widths, the ring, the guards and the stripe; the SeeAll's triangle; the mil-dots' drawn spacing
        frontPx: sight.frontPostMoa ? sight.frontPostMoa * k : null, stemPx: sight.stemWidthMoa ? sight.stemWidthMoa * k : null, ringPx: sight.apertureMoa ? ringMoa() * k : null, aperture: apertures ? apertures[apertureIx()].name : null,
        earGapPx: sight.frontEars ? sight.frontEars.gapMoa * k : null, rearBodyPx: sight.rearBody ? sight.rearBody.widthMoa * k : null, hoodPx: sight.frontHood ? sight.frontHood.innerMoa * k : null, hoodWallPx: sight.frontHood ? sight.frontHood.wallMoa * k : null, earPx: sight.frontEars ? sight.frontEars.widthMoa * k : null, stripePx: sight.frontStripeMoa ? sight.frontStripeMoa * k : null,
        triangle: sight.kind === 'seeall' ? { widthPx: sight.reticle.triangleWidthMoa * k, heightPx: sight.reticle.triangleHeightMoa * k, linePx: sight.reticle.lineBelowTipMoa * k, fieldPx: sight.reticle.fieldWidthMoa * k } : null,
        milDotPx: sight.reticle && sight.reticle.kind === 'mil-dot' ? milDotMoa() * k : null, zoom: mag, aim: center(),
        // range-day-thirteen: the ACOG's chevron, its base's width and its height in pixels; whether the reticle is a plain crosshair
        chevronPx: sight.reticle && sight.reticle.kind === 'chevron' ? { widthPx: sight.reticle.chevronBaseWidthMoa * k, heightPx: sight.reticle.chevronHeightMoa * k } : null,
        crosshair: Boolean(sight.reticle && sight.reticle.kind === 'crosshair'),
        // range-day-eighteen: a crosshair's center dot as drawn at the power in use (a second-focal-plane dot grows as the power falls)
        centerDotPx: sight.reticle && sight.reticle.centerDotMoa ? sight.reticle.centerDotMoa * sfpScale() * k : null,
        // the number of words or figures written on the glass by the marks drawing (the .22's ladder has none)
        reticleTexts: sight.reticle && (sight.reticle.marksMoaBelowZero || MARKED.includes(sight.reticle.kind)) ? reticleMarks().filter((m) => m.t === 'text').length : 0, sfpScale: sfpScale(),
        // range-day-fourteen: the reticle's kind (the tests read its marks from the canvas against the data themselves)
        reticleKind: sight.reticle ? sight.reticle.kind : null };
    } };
}());
