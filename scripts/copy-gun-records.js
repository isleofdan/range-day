'use strict';
// range-day-records-copy-two: copy the listed guns' game sections from data/rifles.json into their gun
// records on the Spine. It runs inside the game's own Fly machine (the workflow
// .github/workflows/copy-gun-records.yml starts it with flyctl ssh console), because only callers on
// Dan's private Fly network reach the Spine's private routes. The drawings are read from the file
// deployed beside this script, never retyped.
//
// For each record: read it (GET /internal/records?type=gun), build the target game section (the
// file's entry less its "name"), write it (PUT /internal/records/<id>/game, which replaces
// fields.game whole), deep-compare the answer's fields.game to the target, and confirm the record's
// name, type and every field outside game are as they were before the write. Prints
// "<gameId>: 0 differences" or the first difference, and exits nonzero on any difference or refusal.
//
//   node scripts/copy-gun-records.js

const fs = require('fs');
const path = require('path');

const BASE = process.env.SPINE_INTERNAL_BASE || 'http://spine-dan.internal:8080';
const READ_URL = `${BASE}/internal/records?type=gun`;
const MAX_BYTES = 256 * 1024;

// gameId -> Spine record id (card range-day, event 4011).
const RECORDS = [
  ['bcm-ar15', 'ce1a836513f8'],
  ['iwi-tavor-sar', '788a4a5098c6'],
  ['iwi-x95', '7ab769cee86d'],
  ['ak-762', '4e6701ae0893'],
  ['molot-vepr-54r', '59a0a721364f'],
  // range-day-thirty-six: the 5.45 redrawn and the .22 (records read back in range-day-thirty-five)
  ['ak-545', '31a05e3d15d9'],
  ['remington-22', 'd704abeedbbf'],
  // range-day-thirty-eight: the five pistols, each with its new drawing (records read back with list_records, 2026-12-20)
  ['iwi-jericho-941', 'ae0abc6ec718'],
  ['springfield-xds', '6b4d6299a251'],
  ['springfield-xd-1', '02033ac03ad6'],
  ['springfield-xd-2', 'ee1cf3cb136c'],
  ['dan-wesson-1911', '6669089a36a7'],
];

// The first difference between two JSON values, as a path and both values; null when equal.
// Numbers compare by value (12 and 12.0 are the same number); object key order does not matter;
// lists keep their order.
function firstDifference(a, b, at = 'game') {
  if (a === b) return null;
  const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  const show = (v) => { const s = JSON.stringify(v); return s === undefined ? 'missing' : s.length > 120 ? `${s.slice(0, 120)}…` : s; };
  if (kind(a) !== kind(b)) return `${at}: ${show(a)} vs ${show(b)}`;
  if (kind(a) === 'number') return Number(a) === Number(b) ? null : `${at}: ${a} vs ${b}`;
  if (kind(a) === 'array') {
    if (a.length !== b.length) return `${at}: a list of ${a.length} vs a list of ${b.length}`;
    for (let i = 0; i < a.length; i++) { const d = firstDifference(a[i], b[i], `${at}[${i}]`); if (d) return d; }
    return null;
  }
  if (kind(a) === 'object') {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    for (const k of keys) {
      if (!(k in a)) return `${at}.${k}: missing vs ${show(b[k])}`;
      if (!(k in b)) return `${at}.${k}: ${show(a[k])} vs missing`;
      const d = firstDifference(a[k], b[k], `${at}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return `${at}: ${show(a)} vs ${show(b)}`;
}

// A record's id, name, type and every field outside game: what the write must leave alone. (The
// write's answer and the read route may carry other top-level keys, such as the route's own
// updated_at stamp; those are not compared.)
function outsideGame(rec) {
  const { id, name, type, fields = {} } = rec || {};
  const { game, ...rest } = fields;
  return { id, name, type, fields: rest };
}

async function readAll() {
  const res = await fetch(READ_URL, { signal: AbortSignal.timeout(30000) });
  const text = await res.text();
  if (res.status !== 200) throw new Error(`read ${READ_URL} answered ${res.status}: ${text}`);
  const body = JSON.parse(text);
  if (!body || !Array.isArray(body.items)) throw new Error(`read ${READ_URL} answered without an items list`);
  return body.items;
}

function stop(msg) {
  console.log(msg);
  process.exit(1);
}

async function main() {
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'rifles.json'), 'utf8'));
  const before = await readAll();
  console.log(`read ${before.length} gun records from the Spine`);

  for (const [gameId, recordId] of RECORDS) {
    const entry = file[gameId];
    if (!entry) stop(`${gameId}: not in data/rifles.json; nothing written`);
    const { name: fileName, ...target } = entry;
    const old = before.find((r) => r && r.id === recordId);
    if (!old) stop(`${gameId}: record ${recordId} not in the read; nothing written`);
    if (old.type !== 'gun') stop(`${gameId}: record ${recordId} is of type ${old.type}, not gun; nothing written`);
    if (!old.fields || old.fields.gameId !== gameId) stop(`${gameId}: record ${recordId} carries gameId ${old.fields && old.fields.gameId}; nothing written`);

    const body = JSON.stringify(target);
    if (Buffer.byteLength(body) > MAX_BYTES) stop(`${gameId}: the game section is ${Buffer.byteLength(body)} bytes, over the route's ${MAX_BYTES}; nothing written`);

    const url = `${BASE}/internal/records/${recordId}/game`;
    const res = await fetch(url, { method: 'PUT', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(60000) });
    const text = await res.text();
    if (res.status !== 200) stop(`${gameId}: PUT ${url} answered ${res.status}: ${text}`);
    let stored;
    try { stored = JSON.parse(text); } catch (e) { stop(`${gameId}: PUT answered 200 with a body that is not JSON: ${text.slice(0, 300)}`); }
    if (stored && stored.record && !stored.fields) stored = stored.record;

    const gameDiff = firstDifference(target, stored && stored.fields && stored.fields.game);
    if (gameDiff) stop(`${gameId}: first difference ${gameDiff}`);
    const restDiff = firstDifference(outsideGame(old), outsideGame(stored), 'record');
    if (restDiff) stop(`${gameId}: the record outside game changed: ${restDiff}`);
    console.log(`${gameId}: 0 differences`);
    if (stored.name !== fileName) console.log(`${gameId}: note, the record's name "${stored.name}" is not the file's name "${fileName}" (left as it is)`);
  }

  // Read the whole set back once more: the five records' name, type and fields outside game match
  // the first read, and their game sections match the file.
  const after = await readAll();
  for (const [gameId, recordId] of RECORDS) {
    const a = after.find((r) => r && r.id === recordId);
    const b = before.find((r) => r && r.id === recordId);
    const { name, ...target } = file[gameId];
    const d = firstDifference(target, a && a.fields && a.fields.game) || firstDifference(outsideGame(b), outsideGame(a), 'record');
    if (d) stop(`${gameId}: read back, first difference ${d}`);
  }
  console.log('read back: all five match data/rifles.json, with name, type and other fields unchanged');
}

if (require.main === module) {
  main().catch((e) => stop(`stopped: ${e.message}`));
}

module.exports = { firstDifference, outsideGame };
