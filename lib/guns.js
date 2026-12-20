'use strict';
// The seam between the game and its gun records. A gun record is one
// record per gun, kept outside this repository by a later build; the game
// reads only its `game` section, which is, field for field, one entry of
// data/rifles.json. Today the records come from that file (fromFiles); when
// the environment variable GUN_RECORDS_FILE names a JSON file of records,
// the server reads them from there instead (fromRecords). One path either
// way: fromFiles wraps each entry as a record and passes it through
// fromRecords, so the same check runs on both.
//
// A record (range-day-fifteen): { id, name, fields: { gameId?, kind, caliber,
// whose, game?, notes? } }. kind is 'rifle' or 'pistol'; caliber a string, or
// null when Dan has not said; whose "Dan's". The game keys a rifle by
// fields.gameId (the id in data/rifles.json that saved zeroes, logs and days
// are keyed by), never by the record's own id, which the Spine derives from
// the record's type and name. A record with no game section is a gun the game
// does not model: skipped and counted, never refused. A record with a game
// section and no gameId is refused by name. Every other section (story,
// library, mine, measured) is ignored and never written anywhere.
//
// A bad record is refused by name, with the fault and the valid values,
// because a later build will feed records through here and needs to know
// what to fix: "gun 'x': defaultSight 'foo' is not one of its sights: a, b".

const path = require('node:path');
const fs = require('node:fs');
const data = require('./data');

// The fields a game section must carry. Each figure follows the data
// file's rule: {value, source: {url, read}} or {value, estimate: "<basis>"}.
const REQUIRED = ['caliber', 'playable', 'barrelIn', 'sightHeightIn', 'boreOffsetMoa', 'recoilFactor', 'sights', 'defaultSight', 'loads', 'firstCourse'];
const OPTIONAL = ['sightLeaf', 'scopeMount', 'expansion', 'barrels', 'action', 'kind', 'caliberBasis', 'magazineRounds', 'speedFromBarrel', 'drawing'];
// range-day-twenty-four: a pistol's game section says kind "pistol" (a section without kind is a rifle's, as every one written before
// pistols were modeled), and must agree with its record's kind. A record whose caliber is null (Dan has not said) may still carry a
// game section: its caliberBasis says, in words, why the game's caliber stands (an estimate and its basis), and the record's null is
// left as it is. A record that names a caliber must name the game section's.
// range-day-twenty-one: how the rifle's action works, which picks the mechanical noise after each shot (public/sound.js): a bolt
// lifted, drawn and closed by hand; a semi-automatic's carrier running back and home on its own; a straight-pull bolt pulled
// straight back and pushed home. Optional here, so a gun record written before it existed still loads (the shot then makes the
// generic bang's action noise, none); test/data.test.js requires it of every playable rifle in data/rifles.json.
const ACTIONS = ['bolt', 'semi-automatic', 'straight-pull'];
// The kinds of scope rail a rifle can have (range-day-thirteen): every mount of the scope collection clamps a Picatinny rail; a
// rimfire's grooved receiver takes none of them.
const RAILS = ['picatinny', 'rimfire-dovetail'];
// A collection scope's height over the bore on a rifle must fall in this band, in inches: a figure outside it is a typing slip.
const COLLECTION_HEIGHT_IN = [1.5, 5];

// range-day-thirty-five: a rifle drawn from its record (src/scene/gun.mjs draws it): parts, each a slab (a side outline of [along, up]
// corners, each with an optional rounding, a thickness w, holes), a tube (from a to b, radius r, hollow to bore) or a pin (across, at
// [along, up], radius r, w long); a color as #rrggbb; optic, where
// an optic sits ({along, up}); behind, the colors seen along its top from behind ({body, rail}). Returns what is wrong, or null.
const FINISHES = ['polymer', 'metal', 'wood'];
function drawingFault(dr) {
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const color = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  const corners = (pts) => Array.isArray(pts) && pts.length >= 3 && pts.every((q) => Array.isArray(q) && (q.length === 2 || q.length === 3) && q.every(num));
  if (!dr || typeof dr !== 'object' || !Array.isArray(dr.parts) || !dr.parts.length) return 'needs parts, a non-empty list';
  if (!num(dr.lengthIn) || dr.lengthIn <= 0) return 'needs lengthIn, the rifle\'s overall length in inches';
  for (const [i, p] of dr.parts.entries()) {
    const at = `part ${i + 1}${p && p.name ? ` (${p.name})` : ''}`;
    if (!p || !['slab', 'tube', 'pin', 'prism'].includes(p.k)) return `${at}: k must be slab, tube, pin or prism`;
    if (p.tex != null && !['smooth', 'grip', 'stipple', 'blast', 'grain'].includes(p.tex)) return `${at}: tex must be smooth, grip, stipple, blast or grain`;
    if (!color(p.c)) return `${at}: c must be a color like #1e1f21`;
    if (p.f != null && !FINISHES.includes(p.f)) return `${at}: f must be one of ${FINISHES.join(', ')}`;
    if (p.only != null && !['iron', 'optic'].includes(p.only)) return `${at}: only must be iron or optic`;
    if (p.k === 'slab' && (!corners(p.pts) || !num(p.w) || p.w <= 0 || (p.holes != null && !(Array.isArray(p.holes) && p.holes.every(corners))))) return `${at}: a slab needs pts (at least three [along, up] corners), w over 0 and holes as lists of corners`;
    if (p.k === 'tube' && !(num(p.a) && num(p.b) && p.b > p.a && num(p.r) && p.r > 0 && (p.r1 == null || num(p.r1)))) return `${at}: a tube needs a, b over a, and r over 0`;
    if (p.k === 'tube' && p.bore != null && !(num(p.bore) && p.bore > 0 && p.bore < Math.min(p.r, p.r1 ?? p.r))) return `${at}: a tube's bore must be over 0 and inside its radius`;
    // range-day-thirty-eight: a prism is a cross-section ([across, up] corners) run along the bore from a to b, such as a pistol slide's sloped upper flats
    if (p.k === 'prism' && !(num(p.a) && num(p.b) && p.b > p.a && corners(p.prof))) return `${at}: a prism needs a, b over a, and prof (at least three [across, up] corners)`;
    if (p.k === 'pin' && !(Array.isArray(p.at) && p.at.length === 2 && p.at.every(num) && num(p.r) && p.r > 0 && num(p.w) && p.w > 0)) return `${at}: a pin needs at ([along, up]), r and w over 0`;
  }
  if (dr.optic != null && !(num(dr.optic.along) && num(dr.optic.up))) return 'optic needs along and up, in inches';
  if (dr.behind != null && !(color(dr.behind.body) && color(dr.behind.rail))) return 'behind needs body and rail colors';
  return null;
}

class RecordError extends Error {}

const list = (xs) => xs.join(', ');

// Checks one record against the game's data (raw: the loaded data files
// with their sources, so the figures can be checked). Returns the flat
// rifle entry the screens use, or throws a RecordError naming the gun.
// The kinds of gun a record can be.
const KINDS = ['rifle', 'pistol'];
const ID = /^[a-z][a-z0-9-]*$/;

// The name a refusal gives a gun: its game id when it has one, else its name, else the record's own id.
function whoIs(record) {
  const f = record && record.fields;
  if (f && typeof f.gameId === 'string' && f.gameId) return f.gameId;
  if (record && typeof record.name === 'string' && record.name.trim()) return record.name;
  return String(record && record.id);
}

function checkRecord(record, raw) {
  const who = `gun '${whoIs(record)}'`;
  const fail = (msg) => { throw new RecordError(`${who}: ${msg}`); };
  if (!record || typeof record !== 'object') fail('is not a record object');
  if (typeof record.name !== 'string' || !record.name.trim()) fail('has no name');
  const f = record.fields;
  if (!f || typeof f !== 'object') fail('has no fields');
  const game = f.game;
  if (!game || typeof game !== 'object') fail('has no fields.game section');
  if (f.gameId == null) fail(`has a game section but no fields.gameId; it needs the rifle's id in data/rifles.json, one of: ${list(Object.keys(raw.rifles).filter((k) => !k.startsWith('_')))}`);
  if (typeof f.gameId !== 'string' || !ID.test(f.gameId)) fail(`gameId ${JSON.stringify(f.gameId)} must be lowercase letters, digits and hyphens`);
  if (!KINDS.includes(f.kind)) fail(`kind ${JSON.stringify(f.kind)} is not one of: ${list(KINDS)}`);
  if (f.caliber !== null && typeof f.caliber !== 'string') fail('caliber must be a string such as "5.56x45", or null when not known');
  if (typeof f.whose !== 'string' || !f.whose.trim()) fail('whose must say whose gun it is, such as "Dan\'s"');
  for (const k of REQUIRED) if (!(k in game)) fail(`game section lacks '${k}'; it needs: ${list(REQUIRED)}`);
  for (const k of Object.keys(game)) if (!REQUIRED.includes(k) && !OPTIONAL.includes(k)) fail(`game section has an unknown field '${k}'; the fields are: ${list([...REQUIRED, ...OPTIONAL])}`);
  // Every number a sourced figure or an estimate.
  const problems = data.check(game, 'game');
  if (problems.length) fail(problems[0]);
  const sightIds = Object.keys(raw.sights).filter((k) => !k.startsWith('_'));
  const loadIds = Object.keys(raw.loads).filter((k) => !k.startsWith('_'));
  const courseIds = Object.keys(raw.courses).filter((k) => !k.startsWith('_'));
  if (typeof game.caliber !== 'string') fail('caliber must be a string such as "5.56x45"');
  if (game.kind != null && game.kind !== f.kind) fail(`the game section's kind ${JSON.stringify(game.kind)} is not its record's ${JSON.stringify(f.kind)}`);
  if (game.kind == null && f.kind !== 'rifle') fail(`a ${f.kind}'s game section must say kind ${JSON.stringify(f.kind)}`);
  if (game.caliberBasis != null && (typeof game.caliberBasis !== 'string' || game.caliberBasis.trim().length < 20)) fail('caliberBasis must say in words why the caliber stands');
  if (f.caliber === null) {
    if (game.caliberBasis == null) fail(`the record names no caliber, so the game section needs caliberBasis: why ${JSON.stringify(game.caliber)} stands`);
  } else if (f.caliber !== game.caliber) fail(`the record's caliber ${JSON.stringify(f.caliber)} is not its game section's ${JSON.stringify(game.caliber)}`);
  if (typeof game.playable !== 'boolean') fail('playable must be true or false');
  // range-day-nineteen: a rifle sold with no sights of its own (the expansion's Tikka, for one) has an empty list and aims
  // through the scope collection; it needs a rail that takes the collection, checked below with its defaultSight.
  if (!Array.isArray(game.sights)) fail('sights must be a list of sight ids');
  if (!game.sights.length && !(game.scopeMount && game.scopeMount.rail === 'picatinny')) fail('sights is empty: a rifle with no sights of its own needs a scopeMount whose rail takes the scope collection (picatinny)');
  for (const s of game.sights) if (!raw.sights[s]) fail(`sight '${s}' is not in the game's data: ${list(sightIds)}`);
  if (!Array.isArray(game.loads) || !game.loads.length) fail('loads must be a list of load ids');
  for (const l of game.loads) if (!raw.loads[l]) fail(`load '${l}' is not in the game's data: ${list(loadIds)}`);
  // range-day-twenty: a rifle whose barrels change its caliber (the Barrett MRAD MK22, the Blaser R8) lists them in `barrels`;
  // each load belongs to one barrel and is that barrel's caliber. Every other rifle has one barrel, and every load is its caliber.
  const barrelOfLoad = game.barrels != null ? checkBarrels(game, raw, fail) : null;
  for (const l of game.loads) {
    const cal = data.flatten(raw.loads[l]).caliber;
    const want = barrelOfLoad ? barrelOfLoad[l].caliber : game.caliber;
    if (cal !== want) fail(`load '${l}' is ${cal}, not the ${barrelOfLoad ? `barrel '${barrelOfLoad[l].id}'` : 'gun'}'s ${want}`);
  }
  if (!game.sightHeightIn || typeof game.sightHeightIn !== 'object') fail('sightHeightIn must be an object of sight id to figure');
  for (const s of game.sights) if (!(s in game.sightHeightIn)) fail(`no sightHeightIn for sight '${s}'; it carries: ${list(game.sights)}`);
  for (const s of Object.keys(game.sightHeightIn)) if (!game.sights.includes(s)) fail(`sightHeightIn names '${s}', which is not one of its sights: ${list(game.sights)}`);
  if (!game.boreOffsetMoa || !('up' in game.boreOffsetMoa) || !('right' in game.boreOffsetMoa)) fail('boreOffsetMoa needs {up, right}');
  if (!raw.courses[game.firstCourse]) fail(`firstCourse '${game.firstCourse}' is not a course: ${list(courseIds)}`);
  if (game.sightLeaf != null) {
    if (typeof game.sightLeaf !== 'object') fail('sightLeaf must be an object of sight id to the name of a leaf table on that sight');
    for (const [s, key] of Object.entries(game.sightLeaf)) {
      if (!game.sights.includes(s)) fail(`sightLeaf names '${s}', which is not one of its sights: ${list(game.sights)}`);
      const tables = Object.keys(raw.sights[s]).filter((k) => /^leaf/.test(k));
      if (!tables.includes(key)) fail(`sightLeaf for '${s}' names '${key}', which is not a leaf table on that sight: ${tables.length ? list(tables) : 'it has none'}`);
    }
  }
  // The scope collection (range-day-thirteen): the scopes marked `collection` in data/sights.json move among the rifles. A rifle
  // offers each one whose mount takes its rail, after its own sights; the scope's height over the bore on it is the rail's height
  // plus the mount's (each a sourced figure or an estimate, checked above and in data/sights.json), checked against a band here.
  const collection = [];
  const heights = {};
  if (game.scopeMount != null) {
    const m = game.scopeMount;
    if (typeof m !== 'object' || !RAILS.includes(m.rail)) fail(`scopeMount.rail must be one of: ${list(RAILS)}`);
    if (typeof m.words !== 'string' || !m.words.trim()) fail('scopeMount needs words: how a scope is mounted on it');
    for (const [id, sRaw] of Object.entries(raw.sights)) {
      if (id.startsWith('_') || !sRaw.collection || game.sights.includes(id)) continue;
      const s = data.flatten(sRaw);
      if (!s.mount || !Array.isArray(s.mount.fits) || !s.mount.fits.includes(m.rail)) continue;
      if (!m.railHeightOverBoreIn) fail(`scopeMount has no railHeightOverBoreIn, so the collection scope '${id}' it takes has no height over the bore`);
      const h = Math.round((data.flatten(m.railHeightOverBoreIn) + s.mount.centerOverRailIn) * 1000) / 1000;
      if (!(h >= COLLECTION_HEIGHT_IN[0] && h <= COLLECTION_HEIGHT_IN[1])) fail(`the collection scope '${id}' would sit ${h} in over the bore (rail ${data.flatten(m.railHeightOverBoreIn)} + mount ${s.mount.centerOverRailIn}), outside ${COLLECTION_HEIGHT_IN.join(' to ')} in`);
      collection.push(id); heights[id] = h;
    }
  }
  // defaultSight is one of its own sights, or (range-day-nineteen) a collection scope it carries.
  if (!game.sights.includes(game.defaultSight) && !collection.includes(game.defaultSight)) fail(`defaultSight '${game.defaultSight}' is not one of its sights: ${list([...game.sights, ...collection])}`);
  if (game.expansion != null && game.expansion !== true) fail('expansion must be true, or left out');
  // range-day-twenty-seven: how many rounds the gun's magazine holds, for the match's reloads; only the guns the match offers carry it
  const mag = game.magazineRounds == null ? null : data.flatten(game.magazineRounds);
  if (mag != null && !(Number.isInteger(mag) && mag >= 1 && mag <= 100)) fail('magazineRounds must be a whole number of rounds from 1 to 100, or left out');
  if (game.drawing != null) { const why = drawingFault(data.flatten(game.drawing)); if (why) fail(`drawing: ${why}`); }
  if (game.action != null && !ACTIONS.includes(data.flatten(game.action))) fail(`action ${JSON.stringify(data.flatten(game.action))} is not one of: ${list(ACTIONS)}`);
  const flat = data.flatten(game);
  flat.name = record.name;
  if (f.kind !== 'rifle') flat.kind = f.kind; // a pistol says so; a rifle's entry is as it was before pistols
  // range-day-twenty: each load's speed from the barrel it is fired from (the rule the single-barrel rifles' loads follow in
  // data/loads.json, applied per barrel), which public/builds.js's loadFor hands the engine.
  if (barrelOfLoad) flat.loadFps = Object.fromEntries(game.loads.map((l) => [l, barrelSpeed(raw, l, data.flatten(barrelOfLoad[l].barrelIn))]));
  // range-day-thirty-one: a gun whose barrel differs from the loads' test barrel (the XD subcompact's 3 in and the full size's 5 in
  // against the makers' 4 in) says speedFromBarrel, and each load flies at the maker's speed moved by the caliber's speed per inch
  // (data/workbench.json, fpsPerInch) to its own barrel: the same rule, from one barrel.
  if (game.speedFromBarrel != null && game.speedFromBarrel !== true) fail('speedFromBarrel must be true, or left out');
  if (game.speedFromBarrel) {
    if (barrelOfLoad) fail('speedFromBarrel is for a gun with one barrel; a gun with barrels has each load\'s speed from its barrel already');
    for (const l of game.loads) {
      const L = raw.loads[l] && data.flatten(raw.loads[l]);
      if (!L || typeof L.makerBarrelIn !== 'number') fail(`load '${l}' needs makerBarrelIn: its speed from this barrel is worked out from the maker's`);
      const per = raw.workbench && raw.workbench.fpsPerInch && raw.workbench.fpsPerInch[L.caliber];
      if (!per || typeof data.flatten(per) !== 'number') fail(`no speed per inch of barrel for ${L.caliber} (data/workbench.json, fpsPerInch)`);
    }
    flat.loadFps = Object.fromEntries(game.loads.map((l) => [l, barrelSpeed(raw, l, data.flatten(game.barrelIn))]));
  }
  // What the screens read: the rifle's own sights, then the collection's scopes it carries (`collection` names which), each with
  // its height over the bore in sightHeightIn, so every screen treats a collection scope as a sight of the rifle.
  flat.collection = collection;
  flat.sights = [...flat.sights, ...collection];
  flat.sightHeightIn = { ...flat.sightHeightIn, ...heights };
  return flat;
}

// range-day-twenty: the barrels of a rifle that changes caliber with its barrel. barrels is a list, two or more, each
// { id, caliber, short, barrelIn, recoilFactor, loads, words? }: the caliber the barrel is chambered in, a short name for a narrow
// screen, its length (a sourced figure or an estimate, as the rifle's own barrelIn), how hard it kicks in this rifle, and the
// loads it fires. The rifle's own caliber is the barrels' calibers joined with " / ", its barrelIn the first barrel's (the
// rifle as it is first picked) and its loads every barrel's loads in the barrels' order, so every screen and record that reads
// a rifle's caliber, barrel or loads reads them as before. A load belongs to one barrel only: the load picked decides the
// barrel, and every record kept per rifle, sight and load (the zero, the log, the book) is therefore kept per barrel without a
// new key. Answers each load's barrel.
function checkBarrels(game, raw, fail) {
  const bs = game.barrels;
  if (!Array.isArray(bs) || bs.length < 2) fail('barrels must list two or more barrels; a rifle with one barrel has none');
  const byLoad = {};
  const ids = new Set();
  bs.forEach((b, i) => {
    const at = `barrel ${i + 1}`;
    if (!b || typeof b !== 'object') fail(`${at} is not an object`);
    if (typeof b.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(b.id)) fail(`${at}: id ${JSON.stringify(b.id)} must be lowercase letters, digits and hyphens`);
    if (ids.has(b.id)) fail(`barrel '${b.id}' appears twice`);
    ids.add(b.id);
    for (const k of ['caliber', 'short']) if (typeof b[k] !== 'string' || !b[k].trim()) fail(`barrel '${b.id}' needs ${k}, a string`);
    for (const k of ['barrelIn', 'recoilFactor']) if (typeof data.flatten(b[k]) !== 'number') fail(`barrel '${b.id}' needs ${k}, a figure`);
    if (!Array.isArray(b.loads) || !b.loads.length) fail(`barrel '${b.id}' needs loads, a list of load ids`);
    for (const l of b.loads) {
      if (byLoad[l]) fail(`load '${l}' is listed by barrel '${byLoad[l].id}' and barrel '${b.id}'; a load belongs to one barrel`);
      byLoad[l] = b;
    }
  });
  const loads = bs.flatMap((b) => b.loads);
  if (JSON.stringify(loads) !== JSON.stringify(game.loads)) fail(`loads must be the barrels' loads in the barrels' order: ${list(loads)}`);
  const caliber = bs.map((b) => b.caliber).join(' / ');
  if (game.caliber !== caliber) fail(`caliber must be the barrels' calibers joined: ${JSON.stringify(caliber)}`);
  if (data.flatten(game.barrelIn) !== data.flatten(bs[0].barrelIn)) fail(`barrelIn must be the first barrel's, ${data.flatten(bs[0].barrelIn)} in`);
  for (const l of loads) {
    const L = raw.loads[l] && data.flatten(raw.loads[l]);
    if (!L) continue; // refused by name below
    if (typeof L.makerFps !== 'number' || typeof L.makerBarrelIn !== 'number') fail(`load '${l}' needs makerFps and makerBarrelIn: a barrel's speed is worked out from the maker's`);
    const per = raw.workbench && raw.workbench.fpsPerInch && raw.workbench.fpsPerInch[L.caliber];
    if (!per || typeof data.flatten(per) !== 'number') fail(`no speed per inch of barrel for ${L.caliber} (data/workbench.json, fpsPerInch)`);
  }
  return byLoad;
}

// A load's speed from a barrel barrelIn long: the maker's speed from its test barrel moved by the caliber's speed per inch
// (data/workbench.json, fpsPerInch), rounded to the whole foot per second, the rule data/loads.json states for the loads of
// the single-barrel rifles.
function barrelSpeed(raw, loadId, barrelIn) {
  const L = data.flatten(raw.loads[loadId]);
  const per = data.flatten(raw.workbench.fpsPerInch[L.caliber]);
  return Math.round((L.makerFps ?? L.muzzleFps) - (L.makerBarrelIn - barrelIn) * per); // a pistol load's muzzleFps is the maker's own (data/loads.json)
}

// A list of records in, the rifle set out: an object keyed by each record's
// fields.gameId, in the records' order, each entry flat (figures as their
// values) as the screens read it from /api/data. raw is the game's own data
// (lib/data.load().raw). A record with no game section is a gun the game does
// not model: skipped and counted, never refused. count, when given, is filled
// with { records, inGame, notModeled }.
function fromRecords(records, raw, count) {
  if (!Array.isArray(records)) throw new RecordError(`gun records: expected a list of records, got ${records === null ? 'null' : typeof records}`);
  if (!records.length) throw new RecordError('gun records: the list is empty; the game needs at least one gun');
  const set = {};
  let notModeled = 0;
  for (const r of records) {
    if (r && typeof r === 'object' && (!r.fields || typeof r.fields !== 'object' || r.fields.game == null)) { notModeled += 1; continue; }
    const flat = checkRecord(r, raw);
    const id = r.fields.gameId;
    if (set[id]) throw new RecordError(`gun '${id}': appears twice in the records`);
    set[id] = flat;
  }
  if (!Object.keys(set).length) throw new RecordError(`gun records: none of the ${records.length} records has a game section; the game needs at least one gun it models`);
  if (!Object.values(set).some((g) => g.playable)) throw new RecordError('gun records: no gun is playable; at least one needs playable: true');
  if (count) Object.assign(count, { records: records.length, inGame: Object.keys(set).length, notModeled });
  return set;
}

// data/rifles.json, entry by entry, wrapped as records and checked the same way.
function fromFiles(raw) {
  const r = raw || data.load().raw;
  const records = Object.entries(r.rifles).filter(([id]) => !id.startsWith('_')).map(([id, entry]) => toRecord(id, entry));
  return fromRecords(records, r);
}

// One rifles.json entry as a gun record (the shape the Spine keeps): its game
// id, a rifle, the entry's caliber, whose it is, and the entry itself (less its
// name, which is the record's) as the game section. range-day-nineteen: an
// entry marked `expansion` is one of the game's expansion rifles, owned by no one,
// and its record says so in `whose`.
const EXPANSION_WHOSE = 'no one\'s: one of the game\'s expansion rifles';
function toRecord(id, entry) {
  const { name, ...game } = entry;
  return { id, name, fields: { gameId: id, kind: entry.kind || 'rifle', caliber: entry.caliberBasis ? null : entry.caliber, whose: entry.expansion ? EXPANSION_WHOSE : "Dan's", game } };
}

// The rifle set the server serves: from the file GUN_RECORDS_FILE names,
// else from data/rifles.json. Throws with the first refusal's message.
function load(raw, env = process.env) {
  const file = env.GUN_RECORDS_FILE;
  if (!file) return { rifles: fromFiles(raw), from: 'data/rifles.json' };
  const full = path.resolve(file);
  let parsed;
  try { parsed = JSON.parse(fs.readFileSync(full, 'utf8')); } catch (e) { throw new RecordError(`GUN_RECORDS_FILE ${full}: ${e.message}`); }
  const records = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.records) ? parsed.records : parsed;
  return { rifles: fromRecords(records, raw), from: full };
}

module.exports = { drawingFault, ACTIONS, barrelSpeed, fromRecords, fromFiles, toRecord, checkRecord, load, RecordError, REQUIRED, OPTIONAL, RAILS, COLLECTION_HEIGHT_IN, KINDS, EXPANSION_WHOSE };
