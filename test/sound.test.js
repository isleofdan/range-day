'use strict';
// The shot's sound as numbers (range-day-twenty-one, lib/sound.js): every load of every playable rifle gets finite, in-range
// figures; the muzzle energies, worked out from the data, order the loads as the cartridges are (the .22 LR lowest, the
// .338 Lapua and .375 H&H highest; the table is printed for the report); a wider bore, a shorter barrel and the action change
// the sound the way lib/sound.js says; a rifle or load it does not know answers null, so the screens fall back to the old bang.
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const S = require('../lib/sound');
const B = require('../public/builds.js');
const { raw, flat } = require('../lib/data').load();
const guns = require('../lib/guns');

// The data as the screens get it from /api/data: the rifles through lib/guns.js, which adds each barrel's speeds (loadFps).
const d = { ...flat, rifles: guns.fromFiles(raw) };
const playable = Object.keys(d.rifles).filter((k) => !k.startsWith('_') && d.rifles[k].playable);
const shots = playable.flatMap((r) => d.rifles[r].loads.map((l) => ({ r, l, p: S.profile(d, r, l) })));

test('range-day-twenty-one step 2: every load of every playable rifle has a sound profile of finite, in-range numbers', () => {
  assert.ok(shots.length >= 40, `${shots.length} rifle-and-load pairs`);
  for (const { r, l, p } of shots) {
    const at = `${r} / ${l}`;
    assert.ok(p, `${at}: a profile`);
    for (const [k, v] of Object.entries({ ...p.thump, ...Object.fromEntries(Object.entries(p.crack).map(([a, b]) => [`crack.${a}`, b])) })) assert.ok(Number.isFinite(v) && v > 0, `${at}: ${k} ${v}`);
    assert.ok(p.thump.gain >= 0.1 && p.thump.gain <= 0.9, `${at}: thump gain ${p.thump.gain}`);
    assert.ok(p.thump.startHz >= 50 && p.thump.startHz <= 140 && p.thump.endHz < p.thump.startHz, `${at}: thump ${p.thump.startHz} to ${p.thump.endHz} Hz`);
    assert.ok(p.thump.decayS >= 0.1 && p.thump.decayS <= 0.6, `${at}: thump decay ${p.thump.decayS}`);
    assert.ok(p.crack.gain >= 0.1 && p.crack.gain <= 1.1, `${at}: crack gain ${p.crack.gain}`);
    assert.ok(p.crack.startHz >= (p.pistol ? 2000 : 3000) && p.crack.startHz <= 9000 && p.crack.endHz < p.crack.startHz, `${at}: crack ${p.crack.startHz} to ${p.crack.endHz} Hz`);
    assert.ok(p.crack.decayS >= 0.1 && p.crack.decayS <= 0.5, `${at}: crack decay ${p.crack.decayS}`);
    assert.ok(p.thump.gain + p.crack.gain <= 1.9, `${at}: no louder than the old bang's 0.9 + 0.8 by more than a little`);
    assert.equal(p.action, d.rifles[r].action, `${at}: the rifle's own action`);
    assert.ok(p.actionNoise.events.length >= 1, `${at}: its action makes a noise`);
    for (const ev of p.actionNoise.events) for (const k of ['atS', 'durS', 'hz', 'q', 'gain']) assert.ok(Number.isFinite(ev[k]) && ev[k] > 0, `${at}: action ${k}`);
    // The speed is the load's true speed from its barrel (public/builds.js, loadFor), the engine's own input.
    assert.equal(p.fps, B.loadFor(d, r, l).muzzleFps, `${at}: the speed the engine flies`);
  }
});

test('range-day-twenty-one step 2: the muzzle energies order the loads sensibly: the .22 LR lowest, the .338 Lapua and .375 H&H highest (the table)', () => {
  const rows = new Map();
  for (const { r, l, p } of shots) rows.set(`${l} @ ${r}`, { caliber: d.loads[l].caliber, grains: p.grains, fps: p.fps, barrelIn: p.barrelIn, e: p.energyFtLb });
  const sorted = [...rows.entries()].sort((a, b) => a[1].e - b[1].e);
  console.log('# muzzle energy, lowest first: load @ rifle | caliber | grains | ft/s from its barrel | barrel in | ft-lb');
  for (const [k, v] of sorted) console.log(`#   ${k} | ${v.caliber} | ${v.grains} | ${v.fps} | ${v.barrelIn} | ${v.e}`);
  const cal = sorted.map(([, v]) => v.caliber);
  const rim = cal.filter((c) => c === '.22 LR').length;
  assert.ok(rim >= 2 && cal.slice(0, rim).every((c) => c === '.22 LR'), `the .22 LR loads at the bottom: ${cal.slice(0, rim + 1).join(', ')}`);
  // The magnums at the top: the .338 Lapua and .375 H&H loads, with the .300 Norma Magnum's among them (from the Barrett's 26-inch
  // barrel its 230 gr load carries more than a .375's 300 gr), and a .338 Lapua load the highest of all.
  const MAGNUMS = ['.338 Lapua Magnum', '.375 H&H Magnum', '.300 Norma Magnum'];
  const firstMagnum = cal.findIndex((c) => MAGNUMS.includes(c));
  assert.ok(cal.slice(firstMagnum).every((c) => MAGNUMS.includes(c)), `the magnums at the top: ${cal.slice(firstMagnum).join(', ')}`);
  const lowestBig = Math.min(...sorted.filter(([, v]) => v.caliber === '.338 Lapua Magnum' || v.caliber === '.375 H&H Magnum').map(([, v]) => v.e));
  assert.ok(sorted.filter(([, v]) => !MAGNUMS.includes(v.caliber)).every(([, v]) => v.e < lowestBig), 'every .338 Lapua and .375 H&H load above every load short of a magnum');
  assert.equal(cal[cal.length - 1], '.338 Lapua Magnum', 'a .338 Lapua load the highest');
  // And in between, as the cartridges are: every 5.56 under every .308, every .308 under every .300 Norma.
  const max = (c) => Math.max(...sorted.filter(([, v]) => v.caliber === c).map(([, v]) => v.e));
  const min = (c) => Math.min(...sorted.filter(([, v]) => v.caliber === c).map(([, v]) => v.e));
  assert.ok(max('5.56x45') < min('7.62x51'), '5.56 under .308');
  assert.ok(max('7.62x51') < min('.300 Norma Magnum'), '.308 under .300 Norma');
  // The energy is the formula, from the data's own figures.
  const one = S.profile(d, shots[0].r, shots[0].l);
  assert.equal(one.energyFtLb, Math.round((one.grains * one.fps ** 2) / 450400));
});

test('range-day-twenty-one step 2: the .22, the 5.56 and the .338 Lapua differ the way the figures say; the bore and the barrel move the crack', () => {
  const rim = shots.find((s) => d.loads[s.l].caliber === '.22 LR' && !d.rifles[s.r].expansion).p; // range-day-thirty-five: the set's .22 is a semi-automatic
  const ar = shots.find((s) => d.loads[s.l].caliber === '5.56x45' && d.rifles[s.r].barrelIn === 16).p;
  const lapua = shots.find((s) => d.loads[s.l].caliber === '.338 Lapua Magnum').p;
  console.log(`# .22 LR: ${JSON.stringify(rim)}`);
  console.log(`# 5.56: ${JSON.stringify(ar)}`);
  console.log(`# .338 Lapua: ${JSON.stringify(lapua)}`);
  assert.ok(rim.thump.gain < ar.thump.gain && ar.thump.gain < lapua.thump.gain, 'the boom grows with energy');
  assert.ok(rim.thump.startHz > ar.thump.startHz && ar.thump.startHz > lapua.thump.startHz, 'and deepens');
  assert.ok(rim.thump.decayS < ar.thump.decayS && ar.thump.decayS < lapua.thump.decayS, 'and lasts longer');
  assert.ok(lapua.crack.startHz < ar.crack.startHz, 'the wider bore, the deeper crack');
  assert.ok(rim.crack.gain < ar.crack.gain, 'a .22 pops');
  assert.equal(rim.actionNoise.kind, 'semi-automatic'); assert.equal(ar.actionNoise.kind, 'semi-automatic'); assert.equal(lapua.actionNoise.kind, 'bolt');
  assert.ok(ar.actionNoise.events[0].atS < 0.15, 'a semi-automatic\'s carrier clacks at once');
  assert.ok(rim.actionNoise.events[0].atS < 0.15, 'the .22\'s bolt runs back and home on its own at once');
  assert.ok(lapua.actionNoise.events[0].atS > 0.3, 'a bolt is worked by hand after the shot');
  const r8 = S.profile(d, 'blaser-r8', d.rifles['blaser-r8'].loads[0]);
  assert.equal(r8.actionNoise.kind, 'straight-pull'); assert.equal(r8.actionNoise.events.length, 2, 'one pull back, one push home');
  // The same load from a shorter barrel: a louder crack (a build of the 5.56 carbine cut down, public/builds.js).
  const w = JSON.parse(JSON.stringify(d));
  const base = playable.find((k) => w.rifles[k].caliber === '5.56x45' && w.rifles[k].barrelIn === 16);
  B.withBuilds(w, [{ id: 'b-short', rifle: base, barrelIn: 10.5, name: 'short' }, { id: 'b-long', rifle: base, barrelIn: 20, name: 'long' }]);
  const lo = w.rifles[base].loads[0];
  const short = S.profile(w, 'b-short', lo), long = S.profile(w, 'b-long', lo);
  assert.ok(short.crack.gain > long.crack.gain, `shorter barrel, louder crack: ${short.crack.gain} > ${long.crack.gain}`);
  assert.equal(short.action, 'semi-automatic', 'a build keeps its rifle\'s action');
});

test('range-day-twenty-one verify 4: a rifle or load the profile does not know answers null, so the old bang plays; the bore read from a caliber\'s name', () => {
  assert.equal(S.profile(d, 'no-such-rifle', 'imi-m193'), null);
  assert.equal(S.profile(d, playable[0], 'no-such-load'), null);
  assert.equal(S.profile(null, playable[0], 'imi-m193'), null);
  const noAction = JSON.parse(JSON.stringify(d)); delete noAction.rifles[playable[0]].action;
  assert.equal(S.profile(noAction, playable[0], noAction.rifles[playable[0]].loads[0]).actionNoise.kind, 'none', 'an older record without an action: the bang, no mechanism');
  const near = (a, b) => Math.abs(a - b) < 0.002;
  assert.ok(near(S.boreOf({ caliber: '.338 Lapua Magnum' }), 0.338));
  assert.ok(near(S.boreOf({ caliber: '6.5 Creedmoor' }), 0.256));
  assert.ok(near(S.boreOf({ caliber: '5.56x45' }), 0.219));
  assert.ok(near(S.boreOf({ caliber: '6mm ARC' }), 0.236));
  assert.ok(near(S.boreOf({ caliber: '.22 LR' }), 0.22));
  assert.equal(S.boreOf({ caliber: '.308', bulletDiaIn: 0.308 }), 0.308);
  assert.equal(S.boreOf({ caliber: 'unknown' }), null);
});

test('range-day-twenty-four step 5: the pistols report differently from every rifle: a bark from the short barrel, a shorter crack, the slide\'s clack; the 9 mm (just over the speed of sound) keeps a thin crack and the .45 ACP (under it) a lower, fainter one; the 9 mm and the .45 differ from each other', () => {
  const pistols = shots.filter(({ r }) => d.rifles[r].kind === 'pistol');
  const rifles = shots.filter(({ r }) => d.rifles[r].kind !== 'pistol');
  assert.equal(new Set(pistols.map((x) => x.r)).size, 5, 'the five pistols');
  for (const { r, l, p } of pistols) {
    const at = `${r} / ${l}`;
    assert.ok(p.pistol && p.bark, `${at}: a bark`);
    assert.ok(p.bark.gain >= 0.2 && p.bark.gain <= 1.1 && p.bark.hz > 800 && p.bark.hz < 1600 && p.bark.decayS < 0.2, `${at}: bark ${JSON.stringify(p.bark)}`);
    assert.equal(p.actionNoise.kind, 'slide', `${at}: the slide's clack`);
    // range-day-thirty-one: by the speed it leaves this gun's barrel (the XDs' loadFps), else the load's own
    const fps = (d.rifles[r].loadFps && d.rifles[r].loadFps[l]) ?? d.loads[l].muzzleFps;
    assert.equal(p.supersonic, fps > S.SOUND_FPS, `${at}: over or under the speed of sound by its speed from this barrel (${fps} fps)`);
    const shortest = Math.min(...rifles.map((x) => x.p.crack.decayS));
    assert.ok(p.crack.decayS < shortest, `${at}: its crack (${p.crack.decayS} s) is shorter than any rifle's (${shortest} s)`);
    for (const x of rifles) assert.ok(!x.p.bark && x.p.actionNoise.kind !== 'slide', `${x.r}: a rifle has no bark and no slide`);
  }
  const nine = pistols.find((x) => x.l === 'federal-ae9dp-115').p, fortyFive = pistols.find((x) => x.l === 'federal-ae45a-230').p;
  assert.equal(nine.supersonic, true); assert.equal(fortyFive.supersonic, false);
  assert.ok(fortyFive.crack.startHz < nine.crack.startHz && fortyFive.crack.gain < nine.crack.gain, 'the .45\'s crack is lower and fainter than the 9 mm\'s');
  assert.ok(fortyFive.bark.hz < nine.bark.hz, 'the wider bore barks lower');
  assert.ok(fortyFive.thump.startHz < nine.thump.startHz, 'the heavier charge booms lower');
  console.log(`  ${pistols.map(({ r, l, p }) => `${r} / ${l}: ${p.energyFtLb} ft-lb, ${p.supersonic ? 'over' : 'under'} the speed of sound, bark ${p.bark.hz} Hz x ${p.bark.gain}, crack ${p.crack.startHz} Hz x ${p.crack.gain} for ${p.crack.decayS} s`).join('\n  ')}`);
});
