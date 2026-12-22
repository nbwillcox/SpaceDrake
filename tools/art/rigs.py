"""Joint tables. name: (parent, x, y, z) in bounding-box fractions: x,z -1..1 about the centre, y 0..1 up. Tuned by eye from turntables."""
from math import inf
def quad(neck, head, jaw=None, hips=(0.3, 0.36), front=(0.42, 0.36), back=(-0.32, 0.36), tail=((-0.5, 0.36), (-0.62, 0.3), (-0.74, 0.26), (-0.86, 0.27), (-0.95, 0.33)), body=(0.42, 0.05), chest=(0.5, 0.3), lx=0.42, shin=0.2, crown=None):
    J = {'body': (None, 0, body[0], body[1]), 'chest': ('body', 0, chest[0], chest[1]), 'neck': ('chest', 0) + neck, 'head': ('neck', 0) + head}
    if jaw: J['jaw'] = ('head', 0) + jaw
    for s, n in ((1, 'L'), (-1, 'R')):
        J['legF' + n] = ('chest', lx * s, front[1], front[0]); J['shinF' + n] = ('legF' + n, lx * s, shin, front[0]); J['legB' + n] = ('body', lx * 1.05 * s, back[1], back[0]); J['shinB' + n] = ('legB' + n, lx * 1.05 * s, shin * 0.95, back[0] - 0.05)
    for i, (z, y) in enumerate(tail): J['tail%d' % (i + 1)] = ('body' if i == 0 else 'tail%d' % i, 0, y, z)
    return J
def biped(leg=0.2, hx=0.4, head=0.62, ax=0.55, ay=0.5, az=0.0, tail=None, fore=None, chest=None):
    J = {'body': (None, 0, leg, 0)}; up = 'body'
    if chest: J['chest'] = ('body', 0, chest, 0); up = 'chest'
    if head: J['head'] = (up, 0, head, 0)
    for s, n in ((1, 'L'), (-1, 'R')):
        J['leg' + n] = (None, hx * s, leg, 0)
        if ax: J['arm' + n] = (up, ax * s, ay, az)
        if fore: J['fore' + n] = ('arm' + n, fore[0] * s, fore[1], fore[2])
    if tail: J['tail'] = ('body', 0) + tail
    return J
RIG = {}

RIG['cinder'] = dict(
    joints={'body': (None, 0, .375, .28), 'chest': ('body', 0, .37, .42), 'neck': ('chest', 0, .49, .53), 'head': ('neck', 0, .67, .58), 'jaw': ('head', 0, .655, .74),
            'legFL': ('chest', .5, .325, .57), 'shinFL': ('legFL', .5, .16, .58), 'legFR': ('chest', -.5, .325, .57), 'shinFR': ('legFR', -.5, .16, .58),
            'legBL': ('body', .72, .31, .13), 'shinBL': ('legBL', .74, .15, .04), 'legBR': ('body', -.72, .31, .13), 'shinBR': ('legBR', -.74, .15, .04),
            'tail1': ('body', 0, .31, -.07), 'tail2': ('tail1', 0, .195, -.26), 'tail3': ('tail2', 0, .115, -.455), 'tail4': ('tail3', 0, .085, -.64), 'tail5': ('tail4', 0, .11, -.81)},
    tips={'head': [(0, .74, .82), (0, .86, .45), (.4, .95, .3), (-.4, .95, .3)], 'jaw': [(0, .625, .93)], 'neck': [(0, .67, .58)], 'shinFL': [(.5, .03, .62)], 'shinFR': [(-.5, .03, .62)], 'shinBL': [(.74, .03, .12)], 'shinBR': [(-.74, .03, .12)], 'tail5': [(0, .2, -.95)], 'body': [(0, .37, .42), (0, .34, .1)], 'chest': [(0, .5, .53), (0, .3, .5)]},
    radius={'body': .11, 'chest': .12, 'neck': .07, 'head': .1, 'jaw': .015, 'legFL': .055, 'legFR': .055, 'shinFL': .045, 'shinFR': .045, 'legBL': .085, 'legBR': .085, 'shinBL': .045, 'shinBR': .045, 'tail1': .07, 'tail2': .05, 'tail3': .035, 'tail4': .025, 'tail5': .04},
    limits={'jaw': lambda x, y, z: ((y < .652) & (z > .66)).astype(float) * 3 + 1e-9, 'legFL': lambda x, y, z: (x > 0) + 1e-6, 'legFR': lambda x, y, z: (x < 0) + 1e-6, 'shinFL': lambda x, y, z: (x > 0) + 1e-6, 'shinFR': lambda x, y, z: (x < 0) + 1e-6, 'legBL': lambda x, y, z: (x > .12) + 1e-6, 'legBR': lambda x, y, z: (x < -.12) + 1e-6, 'shinBL': lambda x, y, z: (x > .12) + 1e-6, 'shinBR': lambda x, y, z: (x < -.12) + 1e-6,
            'tail1': lambda x, y, z: (z < .1) + 1e-6, 'tail2': lambda x, y, z: (z < -.05) + 1e-6, 'head': lambda x, y, z: (y > .55) + 1e-6, 'neck': lambda x, y, z: (y > .38) + 1e-6},
    smooth=14, points={'shoulder': (.42, .5, .36)})

RIG['elder'] = dict(
    joints={'body': (None, 0, .22, 0), 'head': ('body', 0, .62, .2), 'wl': ('body', .3, .6, -.1), 'wr': ('body', -.3, .6, -.1), 'tail1': ('body', 0, .12, -.45)},
    tips={'body': [(0, .55, .1), (.3, .12, .3), (-.3, .12, .3), (.3, .4, .3), (-.3, .4, .3)], 'head': [(0, .8, .35), (0, .92, .1)], 'wl': [(.95, .5, -.1), (.6, .75, -.1)], 'wr': [(-.95, .5, -.1), (-.6, .75, -.1)], 'tail1': [(0, .12, -.95)]},
    radius={'body': .15, 'head': .13, 'tail1': .04},
    limits={'wl': lambda x, y, z: (x > .34) * (y > .28) + 1e-6, 'wr': lambda x, y, z: (x < -.34) * (y > .28) + 1e-6, 'head': lambda x, y, z: (y > .5) + 1e-6, 'tail1': lambda x, y, z: (z < -.35) + 1e-6}, smooth=8)


def man(leg=.17, hx=.36, head=.56, sh=(.6, .52), hand=(.85, .24, .1), rb=.2, rh=.2, ra=.06, rl=.07, headz=0, tail=None, armz=None, fore=None, smooth=10, top=.92, cut=.30, chest=None):
    """stocky two-legged character: body, head, arms (optional forearms), legs"""
    J = biped(leg=leg, hx=hx, head=head, ax=sh[0], ay=sh[1], az=sh[2] if len(sh) > 2 else 0, tail=tail, fore=fore, chest=chest)
    tips = {'body': [(0, head * .9, 0), (hx * .7, leg * 1.2, 0), (-hx * .7, leg * 1.2, 0)], 'head': [(0, top, headz)]}; rad = {'body': rb, 'head': rh}; lim = {}
    if chest: tips['chest'] = [(0, head * .95, 0), (sh[0] * .5, sh[1], 0), (-sh[0] * .5, sh[1], 0)]; rad['chest'] = rb
    for s, n in ((1, 'L'), (-1, 'R')):
        tips['leg' + n] = [(hx * s, .03, .15)]; rad['leg' + n] = rl; rad['arm' + n] = ra
        if fore: tips['arm' + n] = [(fore[0] * s, fore[1], fore[2])]; tips['fore' + n] = [(hand[0] * s, hand[1], hand[2])]; rad['fore' + n] = ra * 1.15
        else: tips['arm' + n] = [(hand[0] * s, hand[1], hand[2])]
        a = lambda x, y, z, s=s: (x * s > cut) * ((z < armz) if armz is not None else 1.0) + 1e-6
        lim['arm' + n] = a; lim['fore' + n] = a; lim['leg' + n] = lambda x, y, z, s=s: (x * s > .02) * (y < leg * 1.7) + 1e-6
    off = lambda x, y: (abs(x) > cut + .02) * (y < sh[1] - .1)      # hands and forearms never follow the body or the legs
    lim['body'] = lambda x, y, z: 1.0 - off(x, y) * (1 - 1e-6)
    if chest: lim['chest'] = lim['body']
    for s, n in ((1, 'L'), (-1, 'R')): lim['leg' + n] = lambda x, y, z, s=s: (x * s > .02) * (y < leg * 1.7) * ((abs(x) < cut + .05) | (y < leg * .5)) + 1e-6
    lim['head'] = lambda x, y, z: (y > head - .08) + 1e-6
    if tail: tips['tail'] = [(0, tail[0] + .1, -.95)]; rad['tail'] = .03; lim['tail'] = lambda x, y, z: (z < tail[1] + .1) + 1e-6
    return dict(joints=J, tips=tips, radius=rad, limits=lim, smooth=smooth, points={'handL': tuple(hand), 'handR': (-hand[0], hand[1], hand[2])})


def flyer(wing=(.22, .55, -.1), tip=(.95, .55, -.1), mid=None, head=(.62, .1), cut=.28, rb=.2, rh=.16, tail=None):
    J = {'body': (None, 0, .45, 0), 'head': ('body', 0) + head}; tips = {'body': [(0, .3, 0), (0, .5, -.2)], 'head': [(0, min(.95, head[0] + .25), head[1])]}; rad = {'body': rb, 'head': rh}; lim = {'head': lambda x, y, z: ((y > head[0] - .1) * (abs(x) < cut * 1.3)) + 1e-6}
    for s, n in ((1, 'l'), (-1, 'r')):
        J['w' + n] = ('body', wing[0] * s, wing[1], wing[2]); lim['w' + n] = lambda x, y, z, s=s: (x * s > cut) + 1e-6
        if mid: J['w' + n + '2'] = ('w' + n, mid[0] * s, mid[1], mid[2]); tips['w' + n] = [(mid[0] * s, mid[1], mid[2])]; tips['w' + n + '2'] = [(tip[0] * s, tip[1], tip[2])]; lim['w' + n + '2'] = lambda x, y, z, s=s: (x * s > cut) + 1e-6
        else: tips['w' + n] = [(tip[0] * s, tip[1], tip[2])]
    if tail: J['tail'] = ('body', 0) + tail; tips['tail'] = [(0, tail[0], -.95)]; lim['tail'] = lambda x, y, z: (z < tail[1]) + 1e-6
    return dict(joints=J, tips=tips, radius=rad, limits=lim, smooth=8)


RIG['stroller'] = man(leg=.16, hx=.36, head=.55, sh=(.58, .54), hand=(.86, .24, .1), rb=.24, rh=.24, cut=.5)
RIG['shield'] = man(leg=.22, hx=.4, head=.66, sh=(.62, .56), hand=(.82, .24, .1), rb=.2, rh=.14, armz=.42, cut=.46)
RIG['giver'] = man(leg=.11, hx=.42, head=.5, sh=(.66, .42), hand=(.86, .22, .15), rb=.22, rh=.24, cut=.58)
RIG['moth'] = flyer(wing=(.22, .52, -.15), tip=(.95, .55, -.3), head=(.55, 0), cut=.3)
RIG['hopper'] = dict(joints={'body': (None, 0, .18, -.1), 'head': ('body', 0, .56, .05), 'legL': ('body', .58, .3, -.25), 'legR': ('body', -.58, .3, -.25)},
    tips={'body': [(0, .5, 0), (.3, .1, .5), (-.3, .1, .5)], 'head': [(0, .85, .2), (.4, .9, .3), (-.4, .9, .3)], 'legL': [(.85, .08, .1), (.8, .22, -.2)], 'legR': [(-.85, .08, .1), (-.8, .22, -.2)]}, radius={'body': .24, 'head': .2, 'legL': .09, 'legR': .09},
    limits={'head': lambda x, y, z: (y > .48) + 1e-6, 'legL': lambda x, y, z: (x > .52) * (y < .46) + 1e-6, 'legR': lambda x, y, z: (x < -.52) * (y < .46) + 1e-6}, smooth=10)


def shift(R, z0, keep=()):
    """move a rig forward or back when the body is not in the middle of its box (big tail or sack behind)"""
    for n, q in list(R['joints'].items()):
        if n not in keep: R['joints'][n] = q[:3] + (q[3] + z0,)
    R['tips'] = {n: ([(a, b, c + z0) for a, b, c in v] if n not in keep else v) for n, v in R['tips'].items()}; R['points'] = {n: (a, b, c + z0) for n, (a, b, c) in R.get('points', {}).items()}; return R
def nohead(R):
    for k in ('joints', 'tips', 'radius', 'limits'): R[k].pop('head', None)
    R['tips']['body'].append((0, .85, 0)); return R

RIG['spiked'] = nohead(man(leg=.15, hx=.36, head=.8, sh=(.6, .5), hand=(.84, .2, .15), rb=.24, cut=.585, rl=.08))
RIG['brute'] = man(leg=.2, hx=.31, head=.72, sh=(.56, .72), hand=(.86, .2, .15), rb=.26, rh=.13, ra=.09, rl=.09, cut=.49, top=.95, headz=.25)
RIG['thief'] = shift(man(leg=.17, hx=.3, head=.53, sh=(.52, .5), hand=(.86, .27, .05), rb=.17, rh=.2, cut=.5, tail=(.25, -.1)), .36, keep=('tail',))
RIG['thief']['limits']['tail'] = lambda x, y, z: (z < -.02) * (y < .37) + 1e-6
RIG['thief']['limits']['head'] = lambda x, y, z: (y > .47) * (z > -.12) + 1e-6
RIG['thief']['tips']['body'] += [(0, .5, -.5), (0, .35, -.5), (0, .6, -.45)]
RIG['spitter'] = dict(joints={'body': (None, 0, .02, .05), 'stalk1': ('body', 0, .1, .08), 'stalk2': ('stalk1', 0, .3, .08), 'head': ('stalk2', 0, .5, .08)},
    tips={'body': [(.7, .12, 0), (-.7, .12, 0), (0, .12, .7), (0, .12, -.7)], 'head': [(0, .9, .1), (.5, .75, .1), (-.5, .75, .1)]}, radius={'body': .1, 'stalk1': .06, 'stalk2': .06, 'head': .2},
    limits={'head': lambda x, y, z: (y > .455) + 1e-6, 'stalk1': lambda x, y, z: ((x * x + (z - .08) ** 2) < .07) * (y > .06) + 1e-6, 'stalk2': lambda x, y, z: ((x * x + (z - .08) ** 2) < .07) * (y > .2) + 1e-6, 'body': lambda x, y, z: (y < .3) + 1e-6}, smooth=8)
RIG['golem'] = man(leg=.3, hx=.31, head=.7, sh=(.52, .76), hand=(.8, .2, .3), fore=(.68, .5, .05), chest=.48, rb=.2, rh=.14, ra=.1, rl=.11, cut=.425, top=.95, headz=.2, smooth=4)
RIG['golem']['points']['core'] = (0, .557, .92)
RIG['golem']['limits']['foreL'] = lambda x, y, z: (x > .42) * (y < .6) + 1e-6
RIG['golem']['limits']['foreR'] = lambda x, y, z: (x < -.42) * (y < .6) + 1e-6


def baby():
    J = {'body': (None, 0, .1, .22), 'head': ('body', 0, .47, .2), 'tail1': ('body', 0, .15, -.12), 'tail2': ('tail1', 0, .12, -.4), 'tail3': ('tail2', 0, .14, -.66)}; T = {'body': [(0, .42, .25), (.25, .2, .3), (-.25, .2, .3)], 'head': [(0, .75, .2), (.35, .9, .2), (-.35, .9, .2)], 'tail3': [(0, .23, -.93)]}
    R = {'body': .16, 'head': .2, 'tail1': .06, 'tail2': .05, 'tail3': .05}; L = {'head': lambda x, y, z: (y > .455) * ((abs(x) < .5) | (y > .52) | (z > .12)) + 1e-6}
    for i in (1, 2, 3): L['tail%d' % i] = lambda x, y, z: (z < -.04) * (y < .36) * (abs(x) < .45) + 1e-6
    for s, n in ((1, 'L'), (-1, 'R')):
        J['w' + n.lower()] = ('body', .26 * s, .43, -.04); T['w' + n.lower()] = [(.95 * s, .4, -.35), (.7 * s, .52, -.25)]; R['w' + n.lower()] = .05; L['w' + n.lower()] = lambda x, y, z, s=s: (x * s > .2) * (z < .09) * (y > .29) + 1e-6
        J['legF' + n] = ('body', .37 * s, .42, .2); T['legF' + n] = [(.54 * s, .2, .3)]; R['legF' + n] = .055; L['legF' + n] = lambda x, y, z, s=s: (x * s > .35) * (z > -.02) * (y > .15) * (y < .47) + 1e-6
        J['legB' + n] = ('body', .3 * s, .15, .25); T['legB' + n] = [(.32 * s, .03, .4)]; R['legB' + n] = .08; L['legB' + n] = lambda x, y, z, s=s: (x * s > .02) * (y < .2) * (z > -.05) + 1e-6
    L['body'] = lambda x, y, z: 1.0 - (abs(x) > .46) * (y < .4) * (y > .16) * (1 - 1e-6)
    return dict(joints=J, tips=T, radius=R, limits=L, smooth=8)
for _i in ('frill', 'crest', 'curl', 'tuft', 'club', 'antlers'): RIG['yd_' + _i] = baby()

for _n in ('legL', 'legR'): RIG['giver']['joints'][_n] = ('body',) + RIG['giver']['joints'][_n][1:]      # hops as one piece
RIG['wooly'] = dict(joints={'body': (None, 0, .22, 0), 'legFL': (None, .36, .24, .2), 'legFR': (None, -.36, .24, .2), 'legBL': (None, .36, .24, -.48), 'legBR': (None, -.36, .24, -.48)},
    tips={'body': [(0, .5, .3), (0, .5, -.5), (0, .8, .4)], 'legFL': [(.36, .03, .22)], 'legFR': [(-.36, .03, .22)], 'legBL': [(.36, .03, -.46)], 'legBR': [(-.36, .03, -.46)]}, radius={'body': .3, 'legFL': .06, 'legFR': .06, 'legBL': .06, 'legBR': .06},
    limits={'body': lambda x, y, z: (y > .185) + 1e-6, **{'leg' + a + b: (lambda x, y, z, s=(1 if b == 'L' else -1), f=(a == 'F'): (y < .215) * (x * s > 0) * ((z > -.14) if f else (z <= -.14)) + 1e-6) for a in 'FB' for b in 'LR'}}, smooth=3)
RIG['rival'] = flyer(wing=(.2, .5, 0), mid=(.55, .52, 0), tip=(.96, .56, 0), head=(.6, .25), cut=.22, rb=.17, rh=.14, tail=(.2, -.42))
for _s, _n in ((1, 'l'), (-1, 'r')):
    for _k in ('w' + _n, 'w' + _n + '2'): RIG['rival']['limits'][_k] = lambda x, y, z, s=_s: (x * s > .21) * (z < .5) * (y > .3) + 1e-6


def sleeves(R, f, top, legtop=None):
    """arms that hang beside a wide coat or skirt: f(y) = how far out the arm begins at that height"""
    import numpy as np
    for s, n in ((1, 'L'), (-1, 'R')):
        for k in ('arm', 'fore'):
            if k + n in R['joints']: R['limits'][k + n] = lambda x, y, z, s=s: (x * s > f(y)) * (y < top) + 1e-6
        if legtop: R['limits']['leg' + n] = lambda x, y, z, s=s: (x * s > .01) * (y < legtop) + 1e-6
    b = lambda x, y, z: 1.0 - (abs(x) > f(y) + .02) * (y < top - .14) * (y > (legtop or 0)) * (1 - 1e-6); R['limits']['body'] = b
    if 'chest' in R['joints']: R['limits']['chest'] = b
    return R
import numpy as _np
RIG['masker'] = sleeves(man(leg=.2, hx=.32, head=.58, sh=(.46, .5), hand=(.85, .27, .1), rb=.2, rh=.2, ra=.06, rl=.08, top=.92), lambda y: .5 + _np.clip((.48 - y) * .7, 0, .15), .6, .185)
RIG['knight'] = sleeves(man(leg=.25, hx=.3, head=.73, sh=(.54, .69), hand=(.85, .3, .15), rb=.22, rh=.13, ra=.08, rl=.08, top=.95), lambda y: .47 + _np.clip((.5 - y) * 1.4, 0, .16), .8, .235)
RIG['roller'] = sleeves(man(leg=.2, hx=.34, head=.9, sh=(.7, .55), hand=(.86, .16, .1), rb=.36, ra=.06, rl=.07), lambda y: _np.where(y > .42, .675, .61), .64, .185)
nohead(RIG['roller'])
RIG['totem'] = dict(joints={'body': (None, 0, .12, 0), 'head2': ('body', 0, .42, 0), 'head3': ('head2', 0, .665, 0), 'armL': ('body', .32, .4, 0), 'armR': ('body', -.32, .4, 0)},
    tips={'body': [(0, .3, 0), (.3, .05, 0), (-.3, .05, 0)], 'head2': [(0, .6, 0)], 'head3': [(0, .95, 0)], 'armL': [(.95, .53, .1)], 'armR': [(-.95, .53, .1)]}, radius={'body': .15, 'head2': .15, 'head3': .16, 'armL': .05, 'armR': .05},
    limits={'body': lambda x, y, z: (y < .425) * (abs(x) < .4) + 1e-6, 'head2': lambda x, y, z: (y > .405) * (y < .675) * (abs(x) < .43) + 1e-6, 'head3': lambda x, y, z: (y > .655) + 1e-6, 'armL': lambda x, y, z: (x > .33) * (y > .3) * (y < .62) + 1e-6, 'armR': lambda x, y, z: (x < -.33) * (y > .3) * (y < .62) + 1e-6}, smooth=2)

RIG['diver'] = flyer(wing=(.2, .48, 0), mid=(.58, .49, 0), tip=(.97, .51, 0), head=(.6, .1), cut=.22, rb=.18, rh=.15, tail=(.16, -.3))
for _s, _n in ((1, 'l'), (-1, 'r')):
    for _k in ('w' + _n, 'w' + _n + '2'): RIG['diver']['limits'][_k] = lambda x, y, z, s=_s: (x * s > .22) * (y > .3) * (y < .72) + 1e-6
RIG['burrower'] = sleeves(man(leg=.12, hx=.33, head=.56, sh=(.56, .5), hand=(.88, .2, .15), rb=.27, rh=.26, ra=.08, rl=.07, top=.9), lambda y: _np.where(y > .44, .555, .6), .6, .12)
RIG['smith'] = sleeves(man(leg=.3, hx=.3, head=.745, sh=(.5, .74), hand=(.82, .27, .12), fore=(.68, .5, 0), chest=.46, rb=.18, rh=.1, ra=.09, rl=.1, top=.93, headz=.1, smooth=5), lambda y: .40 + _np.clip((.62 - y) * 1.2, 0, .1), .93, .3)
for _s, _n in ((1, 'L'), (-1, 'R')):
    RIG['smith']['limits']['arm' + _n] = lambda x, y, z, s=_s: (x * s > .40 + _np.clip((.62 - y) * 1.2, 0, .1)) * (y < .93) * ~((z < -.3) & (y > .74) & (abs(x) < .56)) + 1e-6
    RIG['smith']['limits']['fore' + _n] = lambda x, y, z, s=_s: (x * s > .5) * (y < .56) + 1e-6
RIG['smith']['limits']['head'] = lambda x, y, z: (y > .7) * (abs(x) < .36) * (z > -.3) + 1e-6
RIG['smith']['tips']['chest'] += [(.38, .92, -.6), (.3, .75, -.5)]
RIG['smith']['points']['core'] = (0, .455, .72)

# ---- bosses
RIG['roc'] = dict(joints={'body': (None, 0, .35, 0), 'head': ('body', 0, .59, .12), 'tail1': ('body', 0, .3, -.5)}, tips={'body': [(0, .5, 0), (.35, .3, .2), (-.35, .3, .2), (.2, .06, .3), (-.2, .06, .3)], 'head': [(0, .85, .3)], 'tail1': [(0, .14, -.92)]}, radius={'body': .2, 'head': .14, 'tail1': .06},
    limits={'head': lambda x, y, z: (y > .56) * (abs(x) < .28) + 1e-6, 'tail1': lambda x, y, z: (z < -.42) * (y < .42) + 1e-6}, smooth=6, points={'core': (0, .455, .62)})
for _s, _n in ((1, 'l'), (-1, 'r')):
    RIG['roc']['joints']['w' + _n] = ('body', .22 * _s, .54, -.05); RIG['roc']['joints']['w' + _n + '2'] = ('w' + _n, .57 * _s, .545, -.05); RIG['roc']['tips']['w' + _n] = [(.57 * _s, .545, -.05)]; RIG['roc']['tips']['w' + _n + '2'] = [(.96 * _s, .55, -.1)]
    for _k in ('w' + _n, 'w' + _n + '2'): RIG['roc']['radius'][_k] = .05; RIG['roc']['limits'][_k] = lambda x, y, z, s=_s: (x * s > .215) * (y > .475) * (y < .68) + 1e-6
RIG['roc']['limits']['body'] = lambda x, y, z: 1.0 - (abs(x) > .32) * (y > .49) * (1 - 1e-6)

RIG['glowmaw'] = dict(joints={'body': (None, 0, .16, .1), 'jaw': ('body', 0, .44, .15), 'lure': ('body', -.34, .735, .5), 'finL': ('body', .58, .44, .12), 'finR': ('body', -.58, .44, .12), 'legL': (None, .36, .15, .3), 'legR': (None, -.36, .15, .3), 'tail1': ('body', 0, .24, -.35), 'tail2': ('tail1', 0, .15, -.68)},
    tips={'body': [(0, .6, .1), (.4, .5, .1), (-.4, .5, .1), (0, .5, -.3)], 'jaw': [(0, .27, .85), (.3, .3, .7), (-.3, .3, .7)], 'lure': [(-.45, .93, .7)], 'finL': [(.88, .12, .3)], 'finR': [(-.88, .12, .3)], 'legL': [(.36, .03, .45)], 'legR': [(-.36, .03, .45)], 'tail2': [(0, .12, -.95)]},
    radius={'body': .32, 'jaw': .1, 'lure': .05, 'finL': .08, 'finR': .08, 'legL': .09, 'legR': .09, 'tail1': .12, 'tail2': .06},
    limits={'jaw': lambda x, y, z: (y < .435) * (y > .13) * (z > .32) * (abs(x) < .5) + 1e-6, 'lure': lambda x, y, z: (y > .745) * (x < -.24) * (z > .3) + 1e-6, 'finL': lambda x, y, z: (x > .605) * (y < .56) + 1e-6, 'finR': lambda x, y, z: (x < -.605) * (y < .56) + 1e-6,
            'legL': lambda x, y, z: (x > .12) * (y < .15) * (x < .62) * (z > -.2) + 1e-6, 'legR': lambda x, y, z: (x < -.12) * (y < .15) * (x > -.62) * (z > -.2) + 1e-6, 'tail1': lambda x, y, z: (z < -.3) * (y < .42) + 1e-6, 'tail2': lambda x, y, z: (z < -.55) * (y < .34) + 1e-6, 'body': lambda x, y, z: 1.0 - ((abs(x) > .64) * (y < .42) + (y < .1)) * (1 - 1e-6)}, smooth=7, points={'core': (0, .42, .42)})

_f = lambda y: .285 + _np.clip((.5 - y) * 1.2, 0, .3)
RIG['queen'] = dict(joints={'body': (None, 0, .42, 0), 'head': ('body', 0, .66, .05), 'skirt': ('body', 0, .41, 0), 'armL': ('body', .27, .555, .05), 'armR': ('body', -.27, .555, .05)},
    tips={'body': [(0, .6, 0)], 'head': [(0, .95, .1)], 'skirt': [(0, .03, 0), (.5, .03, .2), (-.5, .03, .2), (0, .03, -.6)], 'armL': [(.95, .6, .2), (.7, .32, .1)], 'armR': [(-.95, .6, .2), (-.7, .32, .1)]}, radius={'body': .1, 'head': .1, 'skirt': .14, 'armL': .06, 'armR': .06},
    limits={'head': lambda x, y, z: (y > .655) * ((abs(x) < .24) | (y > .74)) + 1e-6, 'skirt': lambda x, y, z: (y < .42) * (abs(x) < _np.maximum(_f(y), .75 * (y < .27))) + 1e-6, 'armL': lambda x, y, z: (x > _f(y)) * (y > .27) * (y < .67) + 1e-6, 'armR': lambda x, y, z: (x < -_f(y)) * (y > .27) * (y < .67) + 1e-6,
            'body': lambda x, y, z: (y > .38) * (1.0 - (abs(x) > _f(y) + .04) * (y < .62) * (1 - 1e-6)) + 1e-6}, smooth=8, points={'core': (0, .5, .5)})

_g = lambda y: .385 + _np.clip((.62 - y) * 1.3, 0, .24)
RIG['gloam'] = sleeves(man(leg=.31, hx=.32, head=.72, sh=(.5, .75), hand=(.8, .385, .2), fore=(.68, .57, .02), chest=.5, rb=.16, rh=.1, ra=.09, rl=.1, top=.93, headz=.15, smooth=5), _g, .93, .31)
RIG['gloam']['joints']['cape'] = ('chest', 0, .83, -.4); RIG['gloam']['tips']['cape'] = [(0, .12, -.85), (.35, .15, -.75), (-.35, .15, -.75), (.66, .3, -.3), (-.66, .3, -.3), (.72, .12, -.3), (-.72, .12, -.3), (.55, .52, -.32), (-.55, .52, -.32), (.48, .68, -.4), (-.48, .68, -.4)]; RIG['gloam']['radius']['cape'] = .07
def _cape(x, y, z):                                            # read off horizontal slices of the model
    zt = _np.interp(y, [0, .16, .2, .45, .5, .6, .7, .78, .9], [-.34, -.31, -.235, -.235, -.25, -.31, -.38, -.27, -.27]); xm = _np.interp(y, [0, .5, .62, .72, .8, .9], [1, 1, .56, .5, .43, .4])
    return ((z < zt) & (abs(x) < xm) & (y < .9)) | ((abs(x) > .66) & (z < -.24) & (y < .15))
RIG['gloam']['limits']['cape'] = lambda x, y, z: _cape(x, y, z) + 1e-6
for _s, _n in ((1, 'L'), (-1, 'R')):
    RIG['gloam']['limits']['arm' + _n] = lambda x, y, z, s=_s: (x * s > _g(y)) * (y < .93) * ~((z < -.15) & (y > .84) & (abs(x) < .68)) * ~_cape(x, y, z) + 1e-6
    RIG['gloam']['limits']['fore' + _n] = lambda x, y, z, s=_s: (x * s > _np.interp(y, [.47, .53], [.63, .5])) * (y < .62) * (y > .3) * ~_cape(x, y, z) + 1e-6
    RIG['gloam']['limits']['leg' + _n] = lambda x, y, z, s=_s: (x * s > .01) * (y < .32) * ~_cape(x, y, z) + 1e-6
RIG['gloam']['limits']['head'] = lambda x, y, z: (y > .715) * (abs(x) < .33) * (z > -.35) + 1e-6
RIG['gloam']['tips']['chest'] += [(-.56, .93, -.35), (0, .8, -.3)]
for _k in ('body', 'chest'): RIG['gloam']['limits'][_k] = lambda x, y, z: (1.0 - (abs(x) > _g(y) + .02) * (y < .79) * (y > .31) * (1 - 1e-6)) * (1 - _cape(x, y, z) * (1 - 1e-6))
RIG['gloam']['points']['core'] = (.04, .67, .84)
