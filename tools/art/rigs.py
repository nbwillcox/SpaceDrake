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
