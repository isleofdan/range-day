'use strict';
// Home: pick the rifle, then the sight (only the sights that rifle carries),
// the load, the course, and when (the time of day and the month), each on
// its own. The last choice on this device is already picked when the page
// opens; the rifle list says which rifles have a zero saved on this device;
// the zero line says where this rifle, sight and load stand; the two doors
// carry the whole choice in their addresses. Going through a door starts a
// day (a box of the load for the steel; the weather drawn once). While a day with shots
// is open, home shows that day first, with the doors back into it: the
// rifle, load and course are fixed, the sight can be changed.
(async function () {
  const d = await RD.data();
  const q = RD.qs();
  const RIFLE_IDS = RD.rifleIds(d);
  const COURSE_IDS = Object.keys(d.courses).filter((k) => !k.startsWith('_'));
  let c = RD.chooseFrom(d, q);
  const $ = (id) => document.getElementById(id);

  function sightsOf(rifleId) { return d.rifles[rifleId].sights.filter((s) => d.sights[s].kind !== 'magnifier'); }
  function sightLabel(rifleId, sightId) {
    const r = d.rifles[rifleId];
    const mag = r.sights.find((s) => d.sights[s].kind === 'magnifier');
    return d.sights[sightId].name + (mag && d.sights[sightId].kind === 'dot' ? `, with the ${d.sights[mag].name.replace(/ \(.*\)$/, '')} behind it` : '');
  }
  // The chooser's options (range-day-thirteen): the rifle's own sights, then the scope collection's scopes it can carry, under
  // "From the scope collection" (data/sights.json, collection; lib/guns.js names a rifle's in its `collection`).
  function sightOptions(rifleId, picked) {
    const r = d.rifles[rifleId], coll = r.collection || [];
    const opt = (s) => `<option value="${s}"${s === picked ? ' selected' : ''}>${RD.esc(sightLabel(rifleId, s))}</option>`;
    const own = sightsOf(rifleId).filter((s) => !coll.includes(s)), theirs = sightsOf(rifleId).filter((s) => coll.includes(s));
    return own.map(opt).join('') + (theirs.length ? `<optgroup label="From the scope collection">${theirs.map(opt).join('')}</optgroup>` : '');
  }
  const when = () => `&month=${$('month').value}&time=${$('time').value}`;

  // --- a day is open -------------------------------------------------------------------------
  // range-day-thirty-seven (Dan, 18 Dec 2026: the pistols "at the rifle shooting ranges so I can try to reach out to 50 or even
  // 100 yards"): a pistol has two doors to the line, its course's pistol bay and the rifle line (the same page, stand=rifle).
  // Any other gun has the one Firing line door, as before.
  function pistolDoors(pre, r, courseId, lineHref) {
    const both = r.kind === 'pistol' && Boolean(d.courses[courseId].pistolBay);
    $(`${pre}-line`).textContent = both ? 'Pistol bay' : 'Firing line';
    $(`${pre}-rifle-line`).hidden = !both;
    if (both) $(`${pre}-rifle-line`).href = `${lineHref}&stand=rifle`;
  }
  function renderOpenDay(day) {
    $('open-day').hidden = false; $('no-day').hidden = true;
    const r = d.rifles[day.rifle];
    const sights = sightsOf(day.rifle);
    const lastFor = RD.getLastFor(day.rifle) || {};
    let sightId = sights.includes(c.sightId) && c.rifleId === day.rifle ? c.sightId : (sights.includes(lastFor.sight) ? lastFor.sight : r.defaultSight);
    const hits = day.shots.filter((s) => s.place === 'line' && s.hit).length, atSteel = day.shots.filter((s) => s.place === 'line').length;
    $('day-card').innerHTML = `<strong>${RD.esc(d.courses[day.course].name.replace(/ \(modeled on.*\)$/, ''))}</strong>, ${RD.esc(RD.rifleWords(d, day.rifle, day.load))}, ${RD.esc(d.loads[day.load].name)}.<br>${RD.esc(RD.dayWords(day.weather, d.weather))} ${RD.esc(RD.roundsText(day))}. ${day.shots.length} shot${day.shots.length === 1 ? '' : 's'} so far${atSteel ? ` (${atSteel} at steel, ${hits} hit)` : ''}.`;
    $('day-sight').innerHTML = sightOptions(day.rifle, sightId);
    const doors = () => {
      const cc = { rifleId: day.rifle, loadId: day.load, courseId: day.course, sightId };
      $('day-zero').href = `/zero${RD.params(cc)}`; $('day-line').href = `/line${RD.params(cc)}`;
      pistolDoors('day', r, cc.courseId, `/line${RD.params(cc)}`);
      // range-day-twenty-seven: the match, for a gun it is shot with, on the day's course when that course has the stage
      $('day-match').hidden = !(r.magazineRounds && d.courses[day.course].matchStage); $('day-match').href = `/match${RD.params(cc)}`;
      $('day-book').href = `/book${RD.params(cc)}`; $('day-page').href = `/day?id=${encodeURIComponent(day.id)}`;
      RD.remember(cc);
    };
    doors();
    $('day-sight').addEventListener('change', (e) => { sightId = e.target.value; doors(); });
    $('pack-up').addEventListener('click', () => {
      const packed = RD.packUp();
      if (packed) location.href = `/day?id=${encodeURIComponent(packed.id)}`; else render();
    });
  }

  // --- no day open: the picks ------------------------------------------------------------------
  // range-day-nineteen: the expansion's rifles (data/rifles.json, expansion) stand apart under the heading "More rifles". A 412 px
  // screen holds the first seven, the picks and the two doors with about 40 px to spare, so the two lists take turns in the same
  // place: the card after the first seven opens "More rifles", whose last card goes back. The list a picked rifle is in shows.
  // range-day-twenty-four: the five pistols (data/rifles.json, kind "pistol") are a third list, "Pistols". The card after a list
  // holds two half-width doors to the other two lists, so the first seven still fit a 412 px screen in four rows.
  const FIRST_IDS = RIFLE_IDS.filter((id) => !d.rifles[id].expansion && d.rifles[id].kind !== 'pistol'), MORE_IDS = RIFLE_IDS.filter((id) => d.rifles[id].expansion), PISTOL_IDS = RIFLE_IDS.filter((id) => d.rifles[id].kind === 'pistol');
  const LISTS = { first: FIRST_IDS, more: MORE_IDS, pistols: PISTOL_IDS };
  const listOf = (id) => (MORE_IDS.includes(id) ? 'more' : PISTOL_IDS.includes(id) ? 'pistols' : 'first');
  let showList = listOf(baseOf(c.rifleId));
  function renderRifles() {
    const card = (id) => {
      const r = d.rifles[id];
      const n = RD.zeroCount(id, r);
      const failed = RD.store.get('last') === RD.store.FAILED;
      const mark = failed ? 'storage refused' : n ? `zeroed (${n} saved)` : 'no zero saved';
      return `<button type="button" class="rifle${id === baseOf(c.rifleId) ? ' picked' : ''}" data-rifle="${id}"><span class="rname">${RD.esc(r.name)}</span><span class="rmark ${n ? 'yes' : 'no'}">${mark}</span></button>`;
    };
    // The door to another list says when the picked gun is in it, so the picks below are never a gun out of sight.
    const pickedThere = (ids) => (ids.includes(baseOf(c.rifleId)) ? ' · picked' : '');
    const NAMES = { first: ['‹ The first seven', `${FIRST_IDS.length} rifles`], more: ['More rifles ›', `${MORE_IDS.length} more`], pistols: ['Pistols ›', `${PISTOL_IDS.length} pistols`] };
    // two doors share one card's place (range-day-twenty-four): shorter names, so each stays one line and the row no taller than a card's
    const HALF = { first: '‹ First seven', more: 'More rifles ›', pistols: 'Pistols ›' };
    const turn = (to, half) => `<button type="button" class="rifle turn" data-list="${to}"><span class="rname">${half ? HALF[to] : NAMES[to][0]}</span><span class="rmark">${NAMES[to][1]}${pickedThere(LISTS[to])}</span></button>`;
    const others = Object.keys(LISTS).filter((k) => k !== showList && LISTS[k].length);
    const turns = others.length === 1 ? turn(others[0]) : others.length ? `<div class="turns">${others.map((k) => turn(k, true)).join('')}</div>` : '';
    const heads = { first: '', more: '<h2 class="rifles-head">More rifles</h2>', pistols: '<h2 class="rifles-head">Pistols</h2>' };
    $('rifles').innerHTML = `${heads[showList]}${LISTS[showList].map(card).join('')}${turns}`;
    for (const b of $('rifles').querySelectorAll('button[data-rifle]')) b.addEventListener('click', () => { c = RD.chooseFrom(d, { rifle: b.dataset.rifle, remembered: true }); renderPicks(); renderRifles(); });
    for (const b of $('rifles').querySelectorAll('button[data-list]')) b.addEventListener('click', () => { showList = b.dataset.list; renderRifles(); renderSightLabel(); });
    renderBuilds();
  }
  // range-day-seventeen: the picked rifle's builds (public/builds.js), offered under it: the rifle as fitted first, then each
  // build by its own name. A build is a rifle of its own on every screen after this choice.
  function baseOf(id) { return (d.rifles[id] && d.rifles[id].buildOf) || id; }
  function renderBuilds() {
    const baseId = baseOf(c.rifleId), builds = window.RangeDayBuilds.buildsOf(d, baseId);
    if (!builds.length) { $('builds-of').innerHTML = ''; return; } // nothing shown: the workbench is linked beside the book, below the doors
    const opt = (id, label) => `<button type="button" class="chip${id === c.rifleId ? ' picked' : ''}" data-rifle="${id}">${RD.esc(label)}</button>`;
    $('builds-of').innerHTML = `<span class="small muted">Version:</span> ${opt(baseId, 'As fitted')}${builds.map((b) => opt(b, `“${d.rifles[b].build.name}”`)).join('')}`;
    for (const b of $('builds-of').querySelectorAll('button')) b.addEventListener('click', () => { c = RD.chooseFrom(d, { rifle: b.dataset.rifle, remembered: true }); renderPicks(); renderRifles(); });
  }
  // range-day-twenty: for a rifle whose barrels change its caliber (data/rifles.json, barrels) the Load list is grouped by barrel
  // and called "Barrel and load": each load under its barrel's caliber and length, its words opening with the barrel's short name,
  // so the closed list shows the caliber. The load picked decides the barrel; no new record is kept: the zero, the log and the
  // book are kept per load as always, and so per barrel. (A Barrel list of its own took a row a 412 px screen does not have.)
  function loadOptions(r) {
    const opt = (l, pre) => `<option value="${l}"${l === c.loadId ? ' selected' : ''}>${RD.esc(`${pre}${d.loads[l].name}`)}</option>`;
    $('load-label').textContent = r.barrels ? 'Barrel and load' : 'Load';
    if (!r.barrels) return r.loads.map((l) => opt(l, '')).join('');
    return r.barrels.map((b) => `<optgroup label="${RD.esc(`${b.caliber} barrel, ${b.barrelIn} in`)}">${b.loads.map((l) => opt(l, `${b.short} · `)).join('')}</optgroup>`).join('');
  }
  // The Sight control names the picked rifle when the list it is in is folded away (range-day-twenty: the name was only in small
  // words on the folded list's card, away from the controls that describe it).
  function renderSightLabel() {
    const folded = listOf(baseOf(c.rifleId)) !== showList;
    $('sight-label').textContent = folded ? `Sight, on the ${d.rifles[baseOf(c.rifleId)].name.replace(/,.*$/, '')}` : 'Sight';
  }
  function renderPicks() {
    const r = d.rifles[c.rifleId];
    $('sight').innerHTML = sightOptions(c.rifleId, c.sightId);
    renderSightLabel();
    $('load').innerHTML = loadOptions(r);
    $('course').innerHTML = COURSE_IDS.map((k) => `<option value="${k}"${k === c.courseId ? ' selected' : ''}>${RD.esc(d.courses[k].name.replace(/ \(modeled on.*\)$/, ''))}</option>`).join('');
    showZero();
  }
  function showZero() {
    const r = d.rifles[c.rifleId], s = d.sights[c.sightId];
    const z = RD.getZero(c.rifleId, c.sightId, c.loadId);
    const leafTable = RD.leafOf(d, c.rifleId, c.sightId);
    if (z === RD.store.FAILED) {
      $('zero').innerHTML = `<strong>Zero not saved on this device:</strong> the browser refused to read its storage, so no zero can be kept here for the ${RD.esc(r.name)}.`;
    } else if (z) {
      const leaf = z.leafIx != null && leafTable ? ` · leaf ${RD.esc(RD.leafText(leafTable, z.leafIx))}` : '';
      $('zero').innerHTML = `<strong>Zeroed</strong> at ${z.zeroYards} yards with the ${RD.esc(s.name.replace(/ \(.*\)$/, ''))}: elevation ${RD.esc(RD.clicksText(z.elevationClicks, s.clickMoa, 'up', 'down'))}, windage ${RD.esc(RD.clicksText(z.windageClicks, s.windageClickMoa, 'right', 'left'))}${leaf}.`;
    } else {
      $('zero').innerHTML = `<strong>Not zeroed yet</strong> with the ${RD.esc(s.name.replace(/ \(.*\)$/, ''))} and this load. Start at the zero bench.`;
    }
    const p = RD.params(c) + when();
    $('go-zero').href = `/zero${p}`;
    $('go-line').href = `/line${p}`;
    pistolDoors('go', d.rifles[c.rifleId], c.courseId, `/line${p}`);
    // range-day-twenty-seven: the match door, for the pistols and the 5.56 rifles (those with a magazine figure); always on the course with the stage
    const stageCourse = COURSE_IDS.find((k) => d.courses[k].matchStage);
    const fits = Boolean(d.rifles[c.rifleId].magazineRounds && stageCourse);
    $('go-match').hidden = !fits; $('match-blurb').hidden = !fits;
    if (fits) { $('go-match').href = `/match${RD.params({ ...c, courseId: stageCourse })}${when()}`; $('match-blurb').textContent = `The match: ${d.courses[stageCourse].matchStage.words}, on the ${d.courses[stageCourse].name.replace(/ \(.*\)$/, '')}, shot against the clock.`; }
    if ($('go-book')) $('go-book').href = `/book${RD.params(c)}`;
    const cb = d.courses[c.courseId];
    // a pistol fires from the course's pistol bay (range-day-twenty-four): the blurb says so in the bay's own words
    $('course-blurb').textContent = `${cb.name}: ${cb.blurb || ''}${d.rifles[c.rifleId].kind === 'pistol' && cb.pistolBay ? ` A pistol fires from ${cb.pistolBay.name}: ${cb.pistolBay.words}; or from the rifle line, at its targets from ${Math.min(...cb.near.map((t) => t.yards))} yards out.` : ''}`;
    $('box-blurb').textContent = `A day at the range opens a box of ${d.loads[c.loadId].boxCount} rounds of this load for the steel; another box can be opened when it is empty, and the zero bench has its own supply. Pack up ends the day.`;
    RD.remember(c);
  }
  function renderNoDay() {
    $('open-day').hidden = true; $('no-day').hidden = false;
    $('month').innerHTML = RD.MONTHS.map((m, i) => `<option value="${i + 1}"${i + 1 === RD.thisMonth() ? ' selected' : ''}>${m}</option>`).join('');
    $('time').value = RD.getWhen().timeOfDay;
    renderRifles(); renderPicks();
    const days = RD.finishedDays();
    const packed = RD.packedDayId();
    $('past').innerHTML = (days.length ? `<a href="/day">${days.length} past day${days.length === 1 ? '' : 's'}</a>` : 'No days yet: a day starts when you go through a door.') + (packed ? ` · <a href="/day?id=${encodeURIComponent(packed)}">Packed up early: back to the range</a>` : '') + ` · <a id="go-book" href="/book${RD.params(c)}">The book</a> · <a id="go-workbench" href="/workbench">The workbench</a>`;
  }
  $('sight').addEventListener('change', (e) => { c = { ...c, sightId: e.target.value }; showZero(); });
  $('load').addEventListener('change', (e) => { c = { ...c, loadId: e.target.value }; showZero(); });
  $('course').addEventListener('change', (e) => { c = { ...c, courseId: e.target.value }; showZero(); });
  $('time').addEventListener('change', (e) => { RD.setWhen({ timeOfDay: e.target.value }); showZero(); });
  $('month').addEventListener('change', showZero);

  function render() {
    const day = RD.openDay();
    if (day && RD.hasShots(day)) renderOpenDay(day); else renderNoDay();
  }
  render();

  // The whole set, for reference (range-day-nineteen: the expansion's rifles under their own heading, after the first seven).
  const setItem = ([k, r]) =>
    `<li><strong>${RD.esc(r.name)}</strong><br><span class="muted">${r.barrels ? `Barrels: ${r.barrels.map((b) => RD.esc(`${b.caliber}, ${b.barrelIn} in`)).join('; ')}. ` : ''}${r.loads.map((l) => `${RD.esc(d.loads[l].name)} (box of ${d.loads[l].boxCount})`).join('; ')}. ${r.sights.some((s) => !(r.collection || []).includes(s)) ? `Sights: ${r.sights.filter((s) => !(r.collection || []).includes(s)).map((s) => RD.esc(d.sights[s].name)).join('; ')}.` : 'No sights of its own.'}${(r.collection || []).length ? ` From the scope collection: ${r.collection.map((s) => RD.esc(d.sights[s].name)).join('; ')}.` : ''}</span></li>`;
  const setOf = (list) => Object.entries(d.rifles).filter(([k, r]) => !k.startsWith('_') && !r.buildOf && listOf(k) === list).map(setItem).join('');
  $('set').innerHTML = setOf('first');
  $('set-more').innerHTML = setOf('more');
  $('set-more-head').hidden = !$('set-more').innerHTML;
  $('set-pistols').innerHTML = setOf('pistols'); // range-day-twenty-four
  $('set-pistols-head').hidden = !$('set-pistols').innerHTML;
}());
