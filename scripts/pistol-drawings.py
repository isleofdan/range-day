#!/usr/bin/env python3
# range-day-thirty-eight: writes each of the five pistols' drawing section into data/rifles.json, the same parts as a rifle's
# (src/scene/gun.mjs builds them), so the match can carry the pistol in hand as a lit 3D model. A pistol's frame is the rifles':
# inches along from the slide's back end (along), up from the bore line (up), across (x, toward the pistol's left). Colors and shapes
# come from docs/GUNS-LOOK.md (the reference photographs); the barrel length from the record (barrelIn); the rest of each pistol's
# proportions are its class's by eye: a drawing figure, not a measurement.
#   python3 scripts/pistol-drawings.py [<pistol-id> ...]
import json, sys, math, importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('rifle_drawings', ROOT / 'scripts' / 'rifle-drawings.py')
RD = importlib.util.module_from_spec(spec); spec.loader.exec_module(RD)
O, fig, slab, pin, tube, side, seam = RD.O, RD.fig, RD.slab, RD.pin, RD.tube, RD.side, RD.seam
LOOK = RD.LOOK


def serrations(a0, a1, n, top, bot, body_w, c, lean=0.0):
    """Slide serrations: n thin dark grooves on both sides between along a0 and a1, from top to bot, leaning forward by lean."""
    out = []
    for i in range(n):
        a = a0 + (a1 - a0) * (i + 0.5) / n
        out += seam('serration', [(a + lean, top), (a, bot)], body_w, '#0c0c0d', thick=0.055)
    return out


def pistol(P):
    """One pistol from its figures P (a dict): slide, frame, grip, guard, sights, muzzle, and its own parts."""
    L, top, bot, sw = P['slide'], P['top'], -0.3, P['slideW']
    gl, gw, rake = P['grip'], P['gripW'], 0.32  # grip length under the frame, its width, its rake back per inch down
    S, F, G = P['slideC'], P['frameC'], P['gripC']
    fb = -0.78  # the frame's underside ahead of the grip (the dust cover's bottom)
    g_top = -0.55
    back = lambda u: 0.05 + (u - g_top) * rake   # the back strap's along at height u (u negative)
    front = lambda u: 2.05 + (u - g_top) * rake  # the front strap's along at height u
    gb = g_top - gl                              # the grip's bottom
    sq = P.get('squareGuard')
    parts = []
    # the slide: flat-sided, its top rounded by its bevel (the Jericho's round slide by a deep one), a little lower at the muzzle end
    parts.append(slab('slide', [(0.0, bot), (L, bot), (L, top - 0.05, 0.12), (L - 0.2, top, 0.1), (0.15, top, 0.12), (0.0, top - 0.15, 0.1)],
                      sw, S, P.get('slideF', 'metal'), bevel=P.get('slideBevel', 0.1)))
    parts += serrations(0.25, 1.35, P.get('rearSerrations', 8), top - 0.08, bot + 0.12, sw, S, lean=0.12 if P.get('slant') else 0.0)
    if P.get('frontSerrations'):
        parts += serrations(L - 1.9, L - 0.9, P['frontSerrations'], top - 0.08, bot + 0.12, sw, S, lean=0.12 if P.get('slant') else 0.0)
    # the ejection port on the slide's right side (x negative), the barrel's hood showing in it
    parts.append(slab('ejection port', [(2.3, 0.02), (3.75, 0.02), (3.75, top - 0.08), (2.3, top - 0.08)], 0.05, '#0b0b0c', 'metal', x=-(sw / 2 + 0.015), bevel=0.0))
    parts.append(slab('barrel hood', [(2.4, 0.1), (3.65, 0.1), (3.65, top - 0.14), (2.4, top - 0.14)], 0.06, P.get('barrelC', '#2b2c2e'), 'metal', x=-(sw / 2 + 0.035), bevel=0.0))
    # the muzzle: the barrel's end in the slide's front, a little proud, hollow so the bore shows
    parts.append(tube('muzzle', L - 0.4, L + 0.03, 0.29, P.get('barrelC', '#2b2c2e'), bore=0.18, seg=28))
    if P.get('thread'):
        parts.append(tube('thread protector', L + 0.03, L + P['thread'], 0.3, '#1b1b1d', bore=0.17, seg=28, tex='grip'))
    # the sights: a square-notched rear dovetailed near the slide's back, a post near the front, both the slide's black
    sl = P['sightLine']
    rh = sl - top
    parts.append(slab('rear sight', [(0.3, top - 0.08), (0.95, top - 0.08), (0.9, sl), (0.4, sl)], P.get('rearW', 0.85), '#121213', 'metal', bevel=0.03,
                      holes=None))
    parts.append(slab('rear notch', [(0.25, sl - min(0.12, rh * 0.5)), (1.0, sl - min(0.12, rh * 0.5)), (1.0, sl + 0.01), (0.25, sl + 0.01)], 0.13, '#050505', 'metal', bevel=0.0))
    parts.append(slab('front sight', [(L - 0.65, top - 0.08), (L - 0.25, top - 0.08), (L - 0.32, sl), (L - 0.55, sl)], 0.13, '#121213', 'metal', bevel=0.02))
    if P.get('dots'):
        for x in (-0.24, 0.24):
            parts.append(pin('rear dot', 0.98, sl - 0.1, 0.04, 0.02, '#e8e8e0', 'polymer', x=x))
        parts.append(pin('front dot', L - 0.26, sl - 0.1, 0.04, 0.02, '#e8e8e0', 'polymer'))
    # the frame: above the grip and the dust cover ahead of the guard, under the slide's rails
    parts.append(slab('frame', [(-0.05, bot + 0.02), (L - 0.35, bot + 0.02), (L - 0.35, fb + 0.1, 0.1), (L - 0.55, fb), (front(fb) + 1.6, fb), (back(g_top) + 0.1, g_top),
                                (-0.25, g_top + 0.05, 0.1)], P.get('frameW', sw - 0.04), F, P.get('frameF', 'polymer'), bevel=0.08))
    if P.get('rail'):
        a0 = front(fb) + 2.0
        RD_rail = RD.rail('rail', a0, L - 0.5, fb + 0.02, fb - 0.2, P.get('frameW', sw - 0.04) * 0.85, F)
        parts.append(RD_rail)
    # the grip, raked back, its front and back straps; the panels or the texture of each pistol
    grip_pts = [(back(g_top) - 0.05, g_top + 0.05), (front(g_top - 1.2), g_top - 1.2), (front(gb + 0.25), gb + 0.25, 0.2), (front(gb), gb),
                (back(gb) - 0.1, gb, 0.15), (back(gb + 0.3) - 0.15, gb + 0.3, 0.3), (back(g_top - 0.9) - 0.15, g_top - 0.9, 0.5)]
    parts.append(slab('grip', grip_pts, gw, F if P.get('panels') else G, P.get('frameF', 'polymer'), bevel=min(0.3, gw * 0.3), tex='grip' if not P.get('panels') else None))
    if P.get('panels'):
        pan = [(back(g_top - 0.35) + 0.15, g_top - 0.35), (front(g_top - 1.35) - 0.2, g_top - 1.35), (front(gb + 0.4) - 0.2, gb + 0.4, 0.1),
               (back(gb + 0.4) + 0.12, gb + 0.4, 0.1)]
        parts += side('grip panel', pan, gw, G, 'polymer', proud=0.06, tex='grip', bevel=0.03)
    # the magazine's base plate under the grip
    parts.append(slab('magazine base', [(back(gb) + 0.05, gb + 0.02), (front(gb) + 0.08, gb + 0.02), (front(gb) + 0.08, gb - 0.18, 0.05), (back(gb) - 0.02, gb - 0.18, 0.05)],
                      gw - 0.1, '#111112', 'polymer', bevel=0.04))
    # the trigger guard: a loop from the frame to the grip's front, rounded, or squared with a hook at its front (the XDs)
    ga, gf, gd = front(g_top - 1.2) + 0.05, front(g_top - 1.2) + 1.75, fb - 0.95
    if sq:
        outer = [(ga, fb), (gf, fb), (gf + 0.12, gd + 0.15, 0.1), (gf - 0.05, gd, 0.08), (ga - 0.1, gd, 0.2), (ga - 0.2, gd + 0.3)]
        inner = [(ga + 0.12, fb - 0.05), (gf - 0.15, fb - 0.05), (gf - 0.15, gd + 0.15, 0.08), (ga + 0.05, gd + 0.15, 0.15)]
    else:
        outer = [(ga, fb), (gf, fb), (gf + 0.05, gd + 0.3, 0.3), (gf - 0.3, gd, 0.3), (ga, gd + 0.05, 0.3), (ga - 0.2, gd + 0.4)]
        inner = [(ga + 0.12, fb - 0.05), (gf - 0.15, fb - 0.05), (gf - 0.12, gd + 0.3, 0.25), (gf - 0.4, gd + 0.14, 0.2), (ga + 0.12, gd + 0.2, 0.25)]
    parts.append(slab('trigger guard', outer, 0.42, F, P.get('frameF', 'polymer'), bevel=0.06, holes=[inner]))
    t = ga + 0.55
    parts.append(slab('trigger', [(t, fb), (t + 0.28, fb), (t + 0.22, fb - 0.35, 0.1), (t + 0.05, fb - 0.68), (t - 0.05, fb - 0.62), (t + 0.08, fb - 0.3)], 0.24,
                      P.get('triggerC', '#141415'), 'metal', bevel=0.03))
    # each pistol's own parts
    for extra in P.get('extras', []):
        parts.append(extra(back, front, g_top, top, bot, sw, F, S))
    flat = []
    for p in parts:
        flat += p if isinstance(p, list) else [p]
    basis = P['basis']
    return O([
        ('lengthIn', fig(round(L + P.get('thread', 0), 3), basis)),
        ('parts', [fig(p, basis) for p in flat]),
    ])


def hammer(back, front, g_top, top, bot, sw, F, S, spur=True):
    return slab('hammer', [(-0.05, bot + 0.05), (0.15, bot + 0.05), (0.1, top - 0.1), (-0.25, top + 0.02, 0.08), (-0.45, top - 0.05), (-0.3, top - 0.15), (-0.1, bot + 0.2)],
                0.32, '#1a1a1c', 'metal', bevel=0.04)


def tang(back, front, g_top, top, bot, sw, F, S):
    return slab('grip tang', [(-0.7, bot - 0.02), (0.05, bot - 0.02), (0.1, g_top - 0.2), (-0.15, g_top - 0.35, 0.15), (-0.55, g_top - 0.1, 0.2)], 1.0, F, 'polymer', bevel=0.12)


def grip_safety(back, front, g_top, top, bot, sw, F, S):
    return slab('grip safety', [(back(g_top - 0.3) - 0.18, g_top - 0.3), (back(g_top - 2.0) - 0.16, g_top - 2.0), (back(g_top - 2.1) - 0.05, g_top - 2.1),
                                (back(g_top - 0.4) - 0.02, g_top - 0.4)], 0.7, '#121213', 'polymer', bevel=0.05)


def ports(back, front, g_top, top, bot, sw, F, S):
    return [slab('slide port', [(a, top - 0.06), (a + 0.42, top - 0.06), (a + 0.42, top + 0.005), (a, top + 0.005)], 0.42, '#070707', 'metal', bevel=0.0)
            for a in (4.6, 5.25, 5.9)]


def lever(back, front, g_top, top, bot, sw, F, S):
    return slab('safety lever', [(0.2, bot - 0.05), (0.95, bot - 0.05), (0.9, bot - 0.28, 0.08), (0.25, bot - 0.3, 0.08)], 0.06, '#18181a', 'metal', x=sw / 2 + 0.06, bevel=0.01)


def badge(back, front, g_top, top, bot, sw, F, S):
    return pin('grip badge', back(g_top - 1.3) + 0.75, g_top - 1.3, 0.22, 1.36, '#4a4a48', 'metal')


def flat(xs):
    out = []
    for x in xs:
        out += x if isinstance(x, list) else [x]
    return out


B = f'{LOOK} (the pistols\' section); the barrel length is the record\'s barrelIn; the slide, grip and guard in the class\'s proportions by eye, no photograph of this pistol having been given. A drawing figure, not a measurement'
PISTOLS = {
    'iwi-jericho-941': dict(slide=7.55, top=0.5, sightLine=0.75, slideW=0.98, slideBevel=0.2, grip=4.15, gripW=1.32, slideC='#1d1e20', frameC='#1d1e20', frameF='metal',
                            gripC='#141415', rail=True, rearSerrations=9, dots=True,
                            extras=[hammer, lever, badge],
                            basis=f'{B}: a full-size all-steel pistol (Jericho 941 F, 4.4 in barrel), the rounded slide inside the frame\'s rails, short rear serrations, ribbed wraparound black grips with the maker\'s round badge, a rail under the dust cover, a spurred hammer and a lever at the frame\'s left rear, all black'),
    'springfield-xd-2': dict(slide=7.65, top=0.5, sightLine=0.75, slideW=1.0, grip=4.2, gripW=1.25, slideC='#1c1d1f', frameC='#161718', gripC='#161718', rail=True,
                             rearSerrations=9, frontSerrations=6, slant=True, squareGuard=True, dots=True, extras=[tang, grip_safety],
                             basis=f'{B}: a black polymer service pistol with a long slide (the 5 in Tactical), slanted serrations at both ends of the slide, a squared trigger guard and the grip-safety tang at the back strap'),
    'springfield-xd-1': dict(slide=5.65, top=0.5, sightLine=0.75, slideW=1.0, grip=3.3, gripW=1.25, slideC='#1c1d1f', frameC='#161718', gripC='#161718', rail=False,
                             rearSerrations=8, slant=True, squareGuard=True, dots=True, extras=[tang, grip_safety],
                             basis=f'{B}: the XD frame family cut short (the 3 in subcompact): a stubby slide barely longer than the grip is deep, a short grip with a flush magazine, a squared trigger guard and the grip-safety tang'),
    'springfield-xds': dict(slide=5.95, top=0.45, sightLine=0.7, slideW=0.9, grip=3.05, gripW=1.0, slideC='#b6b7b3', frameC='#151617', gripC='#151617', rail=False,
                            rearSerrations=8, slant=True, squareGuard=True, dots=True, barrelC='#9fa09c', extras=[tang, grip_safety],
                            basis=f'{B}: the slim one, a single-stack grip and a 3.3 in slide in bare stainless silver over a black frame, the only two-tone gun in the set'),
    'dan-wesson-1911': dict(slide=8.4, top=0.45, sightLine=0.7, slideW=0.92, slideBevel=0.06, grip=4.05, gripW=1.28, slideC='#19191b', frameC='#19191b', frameF='metal',
                            gripC='#141414', panels=True, rail=True, rearSerrations=10, thread=0.95, triggerC='#a9aaa6', rearW=0.8,
                            extras=[hammer, grip_safety, lever, ports],
                            basis=f'{B}: a 1911 (Dan Wesson Discretion, .45), black throughout but a silver trigger, a threaded barrel ending in a knurled protector well past the slide, tall square sights, rectangular ports through the slide\'s top ahead of the rear sight, checkered black grip panels, a rail under the dust cover'),
}


def main(ids):
    p = ROOT / 'data' / 'rifles.json'
    d = json.loads(p.read_text(), object_pairs_hook=O)
    for i in ids:
        d[i]['drawing'] = pistol(PISTOLS[i])
    p.write_text(json.dumps(d, indent=1, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:] or list(PISTOLS))
