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
