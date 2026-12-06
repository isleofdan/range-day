'use strict';
/* The shot's sound, as numbers (range-day-twenty-one). Every rifle used to fire the same code-made bang; this works out, from
   the figures already in the data files, the numbers that make each rifle sound like itself: a .22 LR's pop, a 5.56's crack, a
   .338 Lapua's boom, and the action's own noise after the shot. Nothing here touches a browser: public/game.js's shotSound
   (the "sounds, made in code" section) plays what this answers, and test/sound.test.js runs it in node. The server serves this
   file to the screens at /sound.js; in a browser it is window.RangeDaySound, in node require('../lib/sound').

   profile(d, rifleId, loadId) takes the game's data as the screens hold it (flat: figures as their values, with the device's
   builds added as rifles, public/builds.js) and answers
     { energyFtLb, grains, fps, boreIn, barrelIn, action,
       thump: { gain, startHz, endHz, decayS },     the low boom under the shot, a falling sine
       crack: { gain, startHz, endHz, decayS },     the sharp crack, noise through a falling low-pass filter
       actionNoise: { kind, events: [{ atS, durS, hz, q, gain }] } }   the mechanism after the shot, short filtered noise bursts
   or null for a rifle or a load it does not know, so the caller falls back to the old generic bang and nothing goes silent.

   Where each number comes from. The inputs are the data's own figures; the mappings from them to sound are this file's, each
   an estimate with its basis, written out here as the data files write theirs:

   1. Muzzle energy, ft-lb = grains x fps^2 / 450,400 (the standard small-arms formula: 7,000 grains to the pound, g = 32.174
      ft/s^2, 1/2 m v^2, so 2 x 32.174 x 7,000 = 450,436, written 450,400 by convention). grains is the load's bullet weight
      (data/loads.json, grains); fps its true speed from the barrel it is fired from: public/builds.js's loadFor gives a build's
      speed and a multi-caliber rifle's per-barrel speed (lib/guns.js, loadFps), else the load's own muzzleFps. The game's
      spread, worked out from the data (test/sound.test.js prints the table): about 100 ft-lb for the .22 LR to about 4,800 for
      the .338 Lapua, a factor near 50.
   2. Energy drives the boom's weight, pitch and length. It is placed on a 0-to-1 scale by its logarithm between E_LOW (80 ft-lb,
      a little under the softest load in the data) and E_HIGH (5,500 ft-lb, a little over the hottest), because loudness is heard
      by its logarithm. Basis for the spread: published unsuppressed figures put a .22 LR rifle at about 140 to 144 dB and a
      5.56 or .308 at about 155 to 171 dB, some 15 to 25 dB apart (SilencerCo, "Decibels of a gunshot",
      https://silencerco.com/blog/decibels-of-gunshot-what-it-does-to-your-hearing; Silencer Shop, "What does a gunshot sound
      like", https://www.silencershop.com/blog/post/what-does-a-gunshot-sound-like; read 2026-11-28 from the search engine's
      indexed text). The game compresses that into a gain from THUMP_GAIN[0] to THUMP_GAIN[1] (about 17 dB) so a .22 stays
      audible on a phone's speaker and a .338 does not clip it; the old generic bang's thump (0.8) sits near the top. A heavier
      charge's boom is also lower and longer: the pitch falls from THUMP_HZ[0] to THUMP_HZ[1] and the decay grows from
      THUMP_DECAY_S[0] to THUMP_DECAY_S[1] across the scale (the old bang: 90 Hz falling to 40 over 0.35 s, mid-scale here).
   3. The bore deepens the crack: a wider bore's crack is lower. Its low-pass filter opens at CRACK_HZ x (0.224 / bore)^0.8,
      0.224 in being the 5.56's bullet, so the 5.56 keeps the old bang's bright top (here 7,500 Hz) and a .338 or .375 opens near
      5,400 to 5,000 Hz. The bore is the load's bulletDiaIn where the data gives it, else the caliber's name read as a number
      (".338 Lapua Magnum" 0.338 in, "6.5 Creedmoor" 6.5 mm, "5.56x45" 5.56 mm): an estimate of the bullet's width, near enough
      for a filter.
   4. A shorter barrel gives a sharper, louder crack: the charge leaves a short barrel at higher pressure. Basis: a .30-06
      measured 158.5 dB from a 24-inch barrel and 163.2 dB from 18.5 inches, about 4.7 dB for 5.5 inches (as reported in the
      gunshot-loudness pages above). The crack's gain is scaled by (20 / barrelIn)^0.5, a gentler slope than that measurement
      (which would be about the square), so the 16- to 26-inch barrels in the data stay inside the speaker's headroom; 20 in is
      the old bang's crack. The crack's own gain also grows with energy, from CRACK_GAIN[0] to CRACK_GAIN[1], and its length
      from CRACK_DECAY_S[0] (a .22's short pop) to CRACK_DECAY_S[1] (the old bang's 0.45 s at the top).
   5. The action picks the mechanical noise after the shot (data/rifles.json, action, sourced per rifle). Each is a few short
      bursts of noise through a band-pass filter, timed as a shooter or the mechanism works it (estimates: no maker publishes a
      cycle's timing as sound):
      - semi-automatic: the carrier runs back and slams home on its own within a tenth of a second (an AR-pattern rifle cycles
        at about 700 to 950 rounds a minute in automatic fire, some 65 to 85 ms a cycle, so the clack lands about 0.07 s after
        the shot), a bright metallic clack;
      - bolt: the shooter lifts the handle, draws the bolt back, pushes it home and turns it down, about a second in all;
      - straight-pull: one pull straight back and one push home, no lift, quicker than a turn bolt (about 0.4 s apart).
      Its loudness is the mechanism's, not the cartridge's, so it does not scale with energy.
   6. A pistol (range-day-twenty-four: data/rifles.json, kind "pistol") reports differently from a rifle, for two reasons the data
      already holds. Its barrel is 3 to 6 inches, so the powder gas leaves at high pressure in a short, loud blast: the report is
      a bark, a burst of noise through a band-pass filter centred lower than a rifle's crack (BARK_HZ, about 1,200 Hz: an estimate
      of where a handgun's muzzle blast is heard loudest, below a rifle's sonic crack), short (BARK_DECAY_S) and louder from a
      shorter barrel by the same (20 / barrelIn)^0.5 as the crack. And its bullet flies near or under the speed of sound (about
      1,125 ft/s in air at 68 F, the standard figure): a bullet under it makes no sonic crack at all, so the crack's top is cut
      to SUBSONIC_CRACK of its height and shortened (the .45 ACP's 890 ft/s); one just over it (the 9 mm's 1,150 to 1,210 ft/s)
      keeps a short, thin crack. The slide's clack after the shot is the semi-automatic's, earlier and lighter than a rifle's
      carrier (PISTOL_SLIDE: a slide runs a shorter, lighter stroke; an estimate, as the timings above). So the 9 mm and the
      .45 differ from each other (bore, speed, energy) and both from every rifle (the bark, the shorter crack). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../public/builds.js'));
  else root.RangeDaySound = factory(root.RangeDayBuilds);
}(typeof self !== 'undefined' ? self : this, function (builds) {
  const E_LOW = 80, E_HIGH = 5500;
  const THUMP_GAIN = [0.12, 0.85], THUMP_HZ = [130, 55], THUMP_END = 0.45, THUMP_DECAY_S = [0.12, 0.5];
  const CRACK_HZ = 7500, CRACK_END_HZ = 300, CRACK_GAIN = [0.15, 0.95], CRACK_DECAY_S = [0.1, 0.45], BARREL_REF_IN = 20;
  const ACTION_NOISE = {
    'semi-automatic': [{ atS: 0.07, durS: 0.035, hz: 3200, q: 3, gain: 0.35 }],
    bolt: [
      { atS: 0.55, durS: 0.04, hz: 2400, q: 4, gain: 0.25 }, // the handle lifted
      { atS: 0.68, durS: 0.12, hz: 1600, q: 1.5, gain: 0.18 }, // the bolt drawn back
      { atS: 0.92, durS: 0.1, hz: 1800, q: 1.5, gain: 0.18 }, // pushed home
      { atS: 1.05, durS: 0.04, hz: 2800, q: 4, gain: 0.28 }, // turned down
    ],
    'straight-pull': [
      { atS: 0.5, durS: 0.08, hz: 2000, q: 2, gain: 0.25 }, // pulled straight back
      { atS: 0.9, durS: 0.06, hz: 2600, q: 3, gain: 0.3 }, // pushed home
    ],
  };
  const BARK_HZ = 1200, BARK_Q = 1.2, BARK_GAIN = 0.4, BARK_DECAY_S = [0.08, 0.14], SOUND_FPS = 1125, SUBSONIC_CRACK = 0.55, PISTOL_CRACK_DECAY = 0.5;
  const PISTOL_SLIDE = [{ atS: 0.045, durS: 0.03, hz: 3600, q: 3, gain: 0.28 }];
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const lerp = (a, x) => a[0] + (a[1] - a[0]) * x;
  const round = (x, n) => Math.round(x * 10 ** n) / 10 ** n;

  // The bullet's width in inches from the load, or null.
  function boreOf(load) {
    if (typeof load.bulletDiaIn === 'number' && load.bulletDiaIn > 0) return load.bulletDiaIn;
    const c = String(load.caliber || '').trim();
    let m = c.match(/^\.(\d+)/); if (m) return Number(`0.${m[1]}`);
    m = c.match(/^(\d+(?:\.\d+)?)\s*(?:mm|x|\s)/i); if (m) return Number(m[1]) / 25.4;
    return null;
  }
  const energyFtLb = (grains, fps) => (grains * fps * fps) / 450400;
  // How heavy the shot is on the 0-to-1 scale (point 2 above).
  const scale = (e) => clamp(Math.log(e / E_LOW) / Math.log(E_HIGH / E_LOW), 0, 1);

  function profile(d, rifleId, loadId) {
    const r = d && d.rifles && d.rifles[rifleId], l0 = d && d.loads && d.loads[loadId];
    if (!r || !l0 || !Array.isArray(r.loads) || !r.loads.includes(loadId)) return null;
    const l = builds ? builds.loadFor(d, rifleId, loadId) : l0;
    const barrel = builds ? builds.barrelOf(d, rifleId, loadId) : null;
    const barrelIn = barrel ? barrel.barrelIn : r.barrelIn, grains = l.grains, fps = l.muzzleFps, boreIn = boreOf(l);
    if (![barrelIn, grains, fps, boreIn].every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0)) return null;
    const e = energyFtLb(grains, fps), x = scale(e);
    const startHz = lerp(THUMP_HZ, x);
    const thump = { gain: round(lerp(THUMP_GAIN, x), 3), startHz: round(startHz, 1), endHz: round(startHz * THUMP_END, 1), decayS: round(lerp(THUMP_DECAY_S, x), 3) };
    const crack = {
      gain: round(clamp(lerp(CRACK_GAIN, x) * Math.sqrt(BARREL_REF_IN / barrelIn), 0.1, 1.1), 3),
      startHz: round(clamp(CRACK_HZ * (0.224 / boreIn) ** 0.8, 3000, 9000), 0),
      endHz: CRACK_END_HZ,
      decayS: round(lerp(CRACK_DECAY_S, x), 3),
    };
    const kind = ACTION_NOISE[r.action] ? r.action : 'none';
    const out = {
      energyFtLb: Math.round(e), grains, fps, boreIn: round(boreIn, 3), barrelIn, action: kind,
      thump, crack, actionNoise: { kind, events: (ACTION_NOISE[kind] || []).map((ev) => ({ ...ev })) },
    };
    if (r.kind === 'pistol') {
      // point 6: the bark, the crack cut by the bullet's speed against sound's, the slide's clack
      const supersonic = fps > SOUND_FPS;
      out.pistol = true; out.supersonic = supersonic;
      out.bark = { gain: round(clamp(BARK_GAIN * Math.sqrt(BARREL_REF_IN / barrelIn) * (0.8 + 0.4 * x), 0.2, 1.1), 3), hz: round(BARK_HZ * (0.355 / boreIn) ** 0.5, 0), q: BARK_Q, decayS: round(lerp(BARK_DECAY_S, x), 3) };
      out.crack = { ...crack, startHz: round(clamp(crack.startHz * (supersonic ? 1 : SUBSONIC_CRACK), 2000, 9000), 0), gain: round(crack.gain * (supersonic ? 0.6 : 0.3), 3), decayS: round(crack.decayS * PISTOL_CRACK_DECAY, 3) };
      if (kind === 'semi-automatic') out.actionNoise = { kind: 'slide', events: PISTOL_SLIDE.map((ev) => ({ ...ev })) };
    }
    return out;
  }
  return { profile, energyFtLb, boreOf, scale, E_LOW, E_HIGH, ACTION_NOISE, SOUND_FPS };
}));
