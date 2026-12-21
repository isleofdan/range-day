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


# range-day-thirty-eight, round 2 (Dan on round 1: "Gun looks decent, but not good enough. Look here and get more detail"): the
# Jericho traced from the maker's own side picture of the 941 F9 ORP (iwi.us, the product page's right-side photograph, read
# 20 Dec 2026), scaled to the page's 8.2 in overall length, with scripts/reference-diff.py's grid: every outline point below is
# read off that picture (inches along from the beavertail's tip, up from the bore), not from the class's proportions.
JERICHO_PAGE = 'https://iwi.us/firearms/jericho-941/jericho-941-f9-orp-full-size-steel-frame-optics-ready/'


def jericho():
    T = lambda pts: [(round(q[0] + 0.05, 3), q[1]) + tuple(q[2:]) for q in pts]  # read from the picture with the tip at -0.05
    sw, fw, gw = 0.98, 1.02, 1.38
    S, F, G = '#1d1e20', '#202124', '#141415'
    top, sb = 0.52, -0.04     # the slide's top and its lower edge where it runs inside the frame's rails
    parts = []
    # the slide: from its back face at 1.02 to the muzzle at 8.2, the top rounded, the front face rounded over at its top
    # the slide: square-sided and full height over the rear serrations; ahead of them its upper sides are flat faces sloping inward
    # to a narrow flat top (Dan's picture of the 941F, 20 Dec 2026: "Notice the slight inward sloping of the slide ahead of the
    # serrations"; IWI's top-down photograph JerichoORP_DSC04670 shows the same flats on the F9 ORP). The slopes start at h0, about
    # half the slide's visible height, and leave a top flat about 0.56 in wide; read from the pictures, an estimate.
    h0, wt = 0.24, 0.56
    parts.append(slab('slide', T([(1.02, sb), (8.18, sb), (8.2, h0), (1.02, h0)]), sw, S, 'metal', bevel=0.06))
    parts.append(slab('slide rear', T([(1.02, sb), (2.74, sb), (2.74, top + 0.02), (1.1, top + 0.02, 0.1), (1.02, 0.42, 0.06)]), sw, S, 'metal', bevel=0.12))
    parts.append(slab('slide top', T([(2.6, h0), (8.2, h0), (8.18, top - 0.04, 0.05), (8.1, top, 0.04), (2.6, top + 0.02)]), wt, S, 'metal', bevel=0.05))
    parts.append(O([('k', 'prism'), ('name', 'slide flats'), ('a', 2.74 + 0.05), ('b', 8.2 + 0.05), ('prof', [[-sw / 2, h0], [sw / 2, h0], [wt / 2, top], [-wt / 2, top]]), ('c', S), ('f', 'metal')]))
    # rear serrations, nine, leaning forward at their tops; front serrations, ten, the same
    for i in range(9):
        a = 1.36 + i * 0.165
        parts += seam('serration', T([(a + 0.09, top - 0.2), (a, sb + 0.06)]), sw, '#0b0b0c', thick=0.06)
    for i in range(10):
        a = 5.15 + i * 0.215
        parts += seam('serration', T([(a + 0.06, h0 - 0.02), (a, sb + 0.12)]), sw, '#0b0b0c', thick=0.06)
    # the ejection port on the right, the barrel's hood in it (stamped 9x19)
    parts.append(slab('ejection port', T([(2.76, 0.0), (4.47, 0.0), (4.47, h0 - 0.01, 0.04), (2.76, h0 - 0.01, 0.04)]), 0.05, '#0a0a0b', 'metal', x=-(sw / 2 + 0.015), bevel=0.0))
    parts.append(slab('barrel hood', T([(2.95, 0.05), (4.4, 0.05), (4.4, h0 - 0.04), (2.95, h0 - 0.04)]), 0.06, '#2a2b2d', 'metal', x=-(sw / 2 + 0.035), bevel=0.0))
    parts.append(slab('extractor', T([(2.95, 0.12), (3.55, 0.12), (3.55, 0.2), (2.95, 0.2)]), 0.03, '#6d6e6c', 'metal', x=-(sw / 2 + 0.06), bevel=0.0))
    parts.append(tube('muzzle', 7.9 + 0.05, 8.22 + 0.05, 0.27, '#2a2b2d', bore=0.18, seg=28))
    # the sights, both dovetailed and black, three white dots
    parts.append(slab('rear sight', T([(1.29, top - 0.05), (1.69, top - 0.05), (1.64, 0.92), (1.33, 0.92, 0.02)]), 0.85, '#121213', 'metal', bevel=0.03))
    parts.append(slab('rear notch', T([(1.25, 0.8), (1.75, 0.8), (1.75, 0.93), (1.25, 0.93)]), 0.13, '#050505', 'metal', bevel=0.0))
    parts.append(slab('front sight', T([(7.73, top - 0.05), (8.11, top - 0.05), (8.1, 0.8, 0.04), (7.8, 0.83, 0.02)]), 0.14, '#121213', 'metal', bevel=0.02))
    for x in (-0.24, 0.24):
        parts.append(pin('rear dot', 1.31 + 0.05, 0.84, 0.035, 0.02, '#e8e8e0', 'polymer', x=x))
    parts.append(pin('front dot', 7.76 + 0.05, 0.74, 0.035, 0.02, '#e8e8e0', 'polymer'))
    # the frame: the rails' top under the slide, the dust cover's angled front, its underside with the rail, the guard's top, the
    # grip's top and the beavertail's long tang curling back over the web of the hand
    parts.append(slab('frame', T([(0.93, -0.16), (0.95, sb), (8.16, sb), (8.16, -0.17), (8.09, -0.48), (8.0, -0.66), (7.73, -1.0, 0.04),
                                 (5.45, -1.02, 0.1), (5.25, -1.12, 0.12), (3.25, -1.12, 0.15), (3.0, -1.5, 0.2), (1.0, -1.45),
                                 (0.88, -1.2, 0.1), (0.72, -1.02, 0.08), (0.41, -0.92, 0.06), (0.0, -0.93, 0.03), (-0.05, -0.86, 0.03),
                                 (0.18, -0.79, 0.06), (0.5, -0.66, 0.08), (0.77, -0.43, 0.08)]), fw, F, 'metal', bevel=0.07))
    parts.append(RD.rail('rail', 5.75 + 0.05, 7.6 + 0.05, -1.0, -1.13, fw * 0.82, F))
    # the trigger guard: a round-fronted loop with a small hook at its lower front, its inside 3.2 to 5.0 along, -1.12 to -2.18 up
    outer = T([(3.0, -1.12), (5.47, -1.07), (5.25, -1.34, 0.12), (5.14, -1.61, 0.05), (5.14, -2.24, 0.05), (5.1, -2.38, 0.04),
               (3.2, -2.36, 0.25), (2.95, -2.05, 0.15)])
    inner = T([(3.22, -1.13), (5.0, -1.13), (5.02, -1.52, 0.12), (5.02, -2.18, 0.08), (3.32, -2.2, 0.2), (3.2, -1.97, 0.12)])
    parts.append(slab('trigger guard', outer, 0.45, F, 'metal', bevel=0.07, holes=[inner]))
    parts.append(slab('trigger', T([(3.82, -1.08), (4.0, -1.08), (4.12, -1.45, 0.1), (4.33, -1.86, 0.12), (4.42, -2.02, 0.03), (4.36, -2.05),
                                   (4.18, -1.86, 0.1), (3.96, -1.5, 0.1), (3.86, -1.25)]), 0.25, '#141415', 'metal', bevel=0.03))
    # the grip: the back strap curving down and back from under the tang, the front strap raked to the flat bottom
    grip = T([(0.95, -1.34), (0.86, -1.58, 0.15), (0.68, -2.07, 0.3), (0.45, -2.66, 0.4), (0.23, -3.2, 0.4), (0.07, -3.79, 0.3),
              (0.02, -4.6, 0.15), (0.11, -4.74, 0.08), (2.23, -4.69, 0.06), (2.21, -4.33, 0.2), (2.39, -3.7, 0.4), (2.62, -3.07, 0.3),
              (2.71, -2.66, 0.2), (2.84, -2.3, 0.15), (2.98, -2.07, 0.1), (3.05, -1.45), (1.0, -1.35)])
    parts.append(slab('grip', grip, gw - 0.16, F, 'metal', bevel=0.3))
    # the grip panels: black polymer, a diamond-and-rib texture, the maker's round badge low on each, a slotted screw high
    pan = T([(1.0, -1.6), (2.62, -1.6, 0.05), (2.68, -1.7), (2.08, -4.3, 0.1), (1.95, -4.45, 0.08), (0.35, -4.45, 0.15),
             (0.32, -3.8, 0.3), (0.55, -2.9, 0.4), (0.8, -2.1, 0.3)])
    parts += side('grip panel', pan, gw - 0.16, G, 'polymer', proud=0.08, tex='grip', bevel=0.04)
    for x in (-1, 1):
        parts.append(pin('grip badge', 0.98 + 0.05, -3.9, 0.21, 0.02, '#262628', 'polymer', x=x * (gw / 2 + 0.005)))
        parts.append(pin('grip screw', 1.0 + 0.05, -2.45, 0.09, 0.02, '#0c0c0d', 'metal', x=x * (gw / 2 + 0.005)))
    # the front and back straps' fine checkering, a band of grip texture along each
    fs = [(2.83, -2.32), (2.7, -2.66), (2.61, -3.07), (2.38, -3.7), (2.24, -4.2)]
    parts.append(slab('front strap', T(fs + [(q[0] - 0.16, q[1]) for q in reversed(fs)]), gw - 0.28, F, 'metal', bevel=0.05, tex='grip'))
    # the magazine's base plate, a little proud of the grip's foot
    parts.append(slab('magazine base', T([(0.4, -4.74), (2.17, -4.72), (2.2, -4.96, 0.05), (2.14, -5.04, 0.04), (0.42, -5.04, 0.04), (0.4, -4.95)]), gw - 0.1, '#111112', 'metal', bevel=0.04))
    # the hammer: a spurred hammer back between the slide and the tang
    parts.append(slab('hammer', T([(0.95, -0.2), (0.97, 0.22), (0.9, 0.27), (0.54, 0.26, 0.04), (0.55, 0.18), (0.62, 0.1), (0.8, -0.16)]), 0.33, '#18181a', 'metal', bevel=0.04))
    # the decocking lever on the frame's right, behind the slide's serrations; the slide stop on the left; the pins
    parts.append(slab('decock lever', T([(1.6, -0.25), (2.38, 0.08, 0.05), (2.42, 0.0), (1.95, -0.62, 0.08), (1.62, -0.68, 0.06), (1.5, -0.5, 0.06)]), 0.08, '#1a1a1c', 'metal', x=-(fw / 2 + 0.05), bevel=0.03))
    parts.append(slab('slide stop', T([(2.4, -0.3), (3.9, -0.25, 0.08), (3.95, -0.45), (3.0, -0.6, 0.1), (2.45, -0.55, 0.08)]), 0.08, '#1a1a1c', 'metal', x=(fw / 2 + 0.05), bevel=0.03))
    for a, u in ((3.88, -1.11), (3.95, -0.6), (0.6, -1.0), (3.5, -0.5)):
        parts.append(pin('pin', a + 0.05, u, 0.06, fw + 0.04, '#0e0e0f', 'metal'))
    # the magazine release on the left behind the guard
    parts.append(slab('magazine release', T([(2.92, -2.0), (3.12, -2.0, 0.08), (3.12, -2.32, 0.08), (2.88, -2.32, 0.08)]), 0.08, '#141415', 'metal', x=(gw / 2 + 0.02), bevel=0.03))
    basis = ('traced from the maker\'s right-side photograph of the Jericho 941 F9 ORP (' + JERICHO_PAGE + ', read 2026-12-20) at its '
             'published overall length of 8.2 in, with scripts/reference-diff.py --trace; the widths (slide 0.98, frame 1.02, grip 1.38 '
             'in) are the class\'s by eye, not read from the picture, which is side-on. Colors: all black (docs/GUNS-LOOK.md), the frame '
             'a shade lighter as the picture shows its steel against the slide')
    flat_ = []
    for q in parts:
        flat_ += q if isinstance(q, list) else [q]
    return O([('lengthIn', O([('value', 8.2), ('source', O([('url', JERICHO_PAGE), ('read', '2026-12-20')]))])), ('parts', [fig(q, basis) for q in flat_])])


# range-day-thirty-eight, the other pistols: each traced from its maker's right-side product picture (scripts/pistol-traces.json:
# the outlines, split into slide, sights, frame, trigger guard, trigger and grip, read off the picture by program). The details
# below (serrations, ejection port) are read off the same picture on an inch grid; the widths across are the class's by eye, the
# picture being side-on. Colors come from docs/GUNS-LOOK.md, never from the picture: Springfield's pictures are of the model, not
# of these pistols (the XD-S's is the black Mod.2, a stand-in for the two-tone XD-S).
TRACES = json.loads((ROOT / 'scripts' / 'pistol-traces.json').read_text())['pistols']
TRACED = {
    'springfield-xd-2': dict(sw=1.0, fw=1.0, gw=1.25, S='#1c1d1f', F='#161718', G='#161718',
                             rear=(0.97, 2.02, 6, 0.31, -0.52), front=(5.99, 6.46, 3, 0.31, -0.52), port=(3.28, 4.47, 0.44, -0.13), rearW=0.8,
                             look='a black polymer service pistol with a long slide (the 5 in Tactical), slanted serrations at both ends of the slide, a squared trigger guard and the grip-safety tang at the back strap'),
    'springfield-xd-1': dict(sw=1.0, fw=1.0, gw=1.25, S='#1c1d1f', F='#161718', G='#161718',
                             rear=(0.78, 1.89, 5, 0.21, -0.6), front=None, port=(3.14, 4.29, 0.39, -0.24), rearW=0.8,
                             look='the XD frame family cut short (the 3 in subcompact): a stubby slide, a short grip with a flush magazine, a squared trigger guard and the grip-safety tang'),
    'springfield-xds': dict(sw=0.9, fw=0.9, gw=1.0, S='#b6b7b3', F='#151617', G='#151617', barrelC='#8e8f8b', serrC='#5d5e5b',
                            rear=(0.85, 1.94, 7, 0.39, -0.53), front=None, port=(3.10, 4.22, 0.45, -0.19), rearW=0.7,
                            look='the slim one, a single-stack grip and a 3.3 in slide in bare stainless silver over a black frame, the only two-tone gun in the set'),
    # the 1911: a dealer's picture of the Discretion .45 (the model the record names as likely), its overall length from The Truth
    # About Guns' specification; the windows cut through the slide's top and the port are read off the picture on a pixel grid
    'dan-wesson-1911': dict(sw=0.92, fw=0.92, gw=1.3, S='#1b1c1e', F='#1b1c1e', G='#141516', barrelC='#a9aba9', trigC='#c6c7c5',
                            frameMat='metal', muzzle=(8.79, 9.48, 0.345, '#18191a'), slideEnd=8.58, frontEdge=[(8.585, 8.69, -0.58, 0.35), (8.585, 8.68, -0.83, -0.70)], stub=(8.6, 8.8, 0.25), who="a dealer's right-side picture of the Discretion .45",
                            rear=(2.15, 3.36, 16, 0.2, -0.48), front=None, port=(3.83, 4.99, 0.36, -0.1), rearW=0.8,
                            windows=[(5.92, 6.41), (6.61, 7.10), (7.30, 7.77)], windowLo=-0.05, windowHi=0.08, windowShadow=(0.16, 0.2), windowC='#dcdedc', wallC='#34373a',
                            look='a 1911, black throughout except a silver trigger; a threaded barrel ending in a knurled protector past the slide; tall square sights; windows cut through the slide top; checkered black grips; a rail under the dust cover'),
}


def clip_along(pts, a_max):
    # keep the part of a closed outline at or behind a_max inches along (one pass of Sutherland-Hodgman against a half-plane)
    out = []
    n = len(pts)
    for i in range(n):
        p, q = pts[i], pts[(i + 1) % n]
        pin_, qin = p[0] <= a_max, q[0] <= a_max
        if pin_: out.append(p)
        if pin_ != qin:
            t = (a_max - p[0]) / (q[0] - p[0])
            out.append((round(a_max, 3), round(p[1] + t * (q[1] - p[1]), 3)))
    return out


def traced(pid):
    T, P = TRACES[pid], TRACED[pid]
    tp = lambda pts: [tuple(q) for q in pts]
    parts = []
    sw, fw, gw, S, F, G = P['sw'], P['fw'], P['gw'], P['S'], P['F'], P['G']
    sl = T['parts']['slide']
    top = max(q[1] for q in sl['pts'])
    spts = tp(sl['pts'])
    if P.get('slideEnd'):
        # the traced outline runs on over the barrel and its cap; the slide itself stops at its front face (the 1911)
        spts = clip_along(spts, P['slideEnd'])
    parts.append(slab('slide', spts, sw, S, 'metal', bevel=0.06))
    if P.get('frontEdge'):
        # ahead of the slide's face, in the barrel's own bright metal: the round bushing (a band from just under the slide's top
        # corner, which is open background, down to the dust cover), a gap, then the spring plug's end below it (Dan, rounds 9
        # and 10, circling them; rows and columns read off the picture's pixels)
        for i, (e0, e1, eLo, eHi) in enumerate(P['frontEdge']):
            parts.append(slab('barrel bushing' if i == 0 else 'spring plug', [(e0, eLo), (e1, eLo, 0.05), (e1, eHi, 0.05), (e0, eHi)], sw - 0.04, P['barrelC'], 'metal', bevel=0.02))
    if P.get('stub'):
        b0, b1, br = P['stub']
        parts.append(tube('barrel', b0, b1, br, P.get('barrelC', '#2a2b2d'), bore=0.0, seg=28))
    L = T['lengthIn']
    for q in T['parts']['sights']:
        mid = sum(a for a, _ in q['pts']) / len(q['pts'])
        rear = mid < L / 2
        parts.append(slab('rear sight' if rear else 'front sight', tp(q['pts']), P['rearW'] if rear else 0.14, '#121213', 'metal', bevel=0.02))
        hi = max(u for _, u in q['pts'])
        if rear:
            back = min(a for a, _ in q['pts'])
            for x in (-0.22, 0.22):
                parts.append(pin('rear dot', back - 0.005, hi - 0.1, 0.035, 0.02, '#e8e8e0', 'polymer', x=x))
        else:
            back = min(a for a, _ in q['pts'])
            parts.append(pin('front dot', back - 0.005, hi - 0.09, 0.035, 0.02, '#e8e8e0', 'polymer'))
    # slanted serrations, leaning forward at their tops as in the picture
    for ser in (P['rear'], P['front']):
        if not ser: continue
        a0, a1, n, hi, lo = ser
        for i in range(n):
            a = a0 + (a1 - a0) * (i + 0.5) / n
            parts += seam('serration', [(a + 0.1, hi), (a - 0.05, lo)], sw, P.get('serrC', '#0b0b0c'), thick=0.06)
    # the ejection port on the right side, the barrel's hood in it
    p0, p1, u1, u0 = P['port']
    parts.append(slab('ejection port', [(p0, u0), (p1, u0), (p1, u1), (p0, u1)], 0.05, '#0a0a0b', 'metal', x=-(sw / 2 + 0.015), bevel=0.0))
    parts.append(slab('barrel hood', [(p0 + 0.1, u0 + 0.05), (p1 - 0.05, u0 + 0.05), (p1 - 0.05, u1 - 0.05), (p0 + 0.1, u1 - 0.05)], 0.06, P.get('barrelC', '#2a2b2d'), 'metal', x=-(sw / 2 + 0.035), bevel=0.0))
    m0, m1, mr, mc = P.get('muzzle', (L - 0.35, L + 0.02, 0.27, P.get('barrelC', '#2a2b2d')))
    parts.append(tube('muzzle', m0, m1, mr, mc, bore=0.18, seg=28, tex='grip' if P.get('stub') else None))
    # windows cut through the slide's top (the 1911): from the side, the silver barrel shows only in a narrow band at the window's
    # foot; above it is the slide's own black wall on the far side of the cut, under a dark shadow line (Dan, round 7, marking the
    # line between the two on the picture; rows read off the picture's pixels)
    for w0, w1 in P.get('windows', []):
        lo, hi = P['windowLo'], P['windowHi']
        parts.append(slab('slide window', [(w0, lo), (w1, lo), (w1, hi), (w0, hi)], sw + 0.01, P['windowC'], 'metal', bevel=0.0))
        s0, s1 = P['windowShadow']
        # the far wall shows a shade lighter than the slide's side, lit from above through the cut
        parts.append(slab('slide window wall', [(w0 + 0.03, s1), (w1 - 0.03, s1), (w1 - 0.03, top - 0.03), (w0 + 0.03, top - 0.03)], sw + 0.01, P['wallC'], 'metal', bevel=0.0))
        parts.append(slab('slide window shadow', [(w0, s0), (w1, s0), (w1, s1), (w0, s1)], sw + 0.01, '#070708', 'metal', bevel=0.0))
    fr = T['parts']['frame']
    # the traced frame outline takes in the spring plug's end ahead of the dust cover; the frame itself stops where the slide does
    fpts = clip_along(tp(fr['pts']), P['slideEnd']) if P.get('slideEnd') else tp(fr['pts'])
    parts.append(slab('frame', fpts, fw, F, P.get('frameMat', 'polymer'), bevel=0.06, holes=[tp(h) for h in fr['holes']] or None))
    # behind the trigger guard the frame is as wide as the grip (the XDs' frame flares out over the grip); it overlaps the grip's
    # top a little so the two read as one surface
    parts.append(slab('frame rear', tp(T['parts']['frameRear']['pts']), gw, G, P.get('frameMat', 'polymer'), bevel=0.06))
    gd = T['parts']['guard']
    parts.append(slab('trigger guard', tp(gd['pts']), 0.42, F, P.get('frameMat', 'polymer'), bevel=0.05, holes=[tp(h) for h in gd['holes']] or None))
    if T['parts'].get('trigger'):
        parts.append(slab('trigger', tp(T['parts']['trigger']['pts']), 0.24, P.get('trigC', '#141415'), 'metal', bevel=0.03))
    gp = T['parts']['grip']
    parts.append(slab('grip', tp(gp['pts']), gw, G, 'polymer', bevel=min(0.3, gw * 0.25), tex='grip'))
    basis = (f"traced from reference photographs, by program: {P.get('who', "the maker's right-side picture of the model")} ({T['page']}, picture {T['picture']}, read {T['read']}) at "
             f"its published overall length of {L} in ({T.get('lengthSource', T['page'])}; outlines in scripts/pistol-traces.json); details read off the same picture; the widths across "
             f"(slide {sw}, frame {fw}, grip {gw} in) the class's by eye, the picture being side-on. Colors from docs/GUNS-LOOK.md: {P['look']}")
    flat_ = []
    for q in parts:
        flat_ += q if isinstance(q, list) else [q]
    return O([('lengthIn', O([('value', L), ('source', O([('url', T.get('lengthSource', T['page'])), ('read', T['read'])]))])), ('parts', [fig(q, basis) for q in flat_])])


def main(ids):
    p = ROOT / 'data' / 'rifles.json'
    d = json.loads(p.read_text(), object_pairs_hook=O)
    for i in ids:
        d[i]['drawing'] = jericho() if i == 'iwi-jericho-941' else traced(i) if i in TRACED else pistol(PISTOLS[i])
    p.write_text(json.dumps(d, indent=1, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:] or list(PISTOLS))
