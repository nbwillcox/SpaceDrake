"""Per-object finishing: cuts into moving parts, glow regions, colour and size corrections. All lengths in metres after scaling."""
def lidded(h, zf, lx, back):
    # the padlock swings up with the lid, so the front strip around it belongs to the lid
    f, b = (0, 0, 1), (0, 0, -1)
    return [('base', [((0, -1, 0), -h), (b, -zf)]), ('base', [((0, -1, 0), -h), (f, zf), ((1, 0, 0), lx)]), ('base', [((0, -1, 0), -h), (f, zf), ((-1, 0, 0), lx)]),
            ('lid', [((0, 1, 0), h)]), ('lid', [((0, -1, 0), -h), (f, zf), ((1, 0, 0), -lx), ((-1, 0, 0), -lx)])], {'hinge': [h, back]}
TWEAK = {}
c, x = lidded(.45, .425, .15, -.45); TWEAK['chest'] = dict(cut=c, extras=x)
c, x = lidded(.63, .36, .21, -.45); TWEAK['ironchest'] = dict(cut=c, extras=x)
TWEAK['lantern'] = dict(glowbox=(2.02, 2.42, .3, .42))
TWEAK['portal'] = dict(extras={'hole': [3.45, 1.45]})
UP, DN = (0, 1, 0), (0, -1, 0)
TWEAK['spring'] = dict(noproj=1, cut=[('base', [(DN, -.2072)]), ('coil', [(UP, .2072), (DN, -.795)]), ('top', [(UP, .795)])], extras={'coilY': .207, 'topY': .8})   # built in Blender (craft.py)
TWEAK['vent'] = dict(noproj=1)
TWEAK['windmill'] = dict(extras={'axle': [0, 9.4, 3.62], 'shaft': 1.75})
TWEAK['golem'] = dict(mirror=1, extras={'coreBone': 'chest'})
for _i, _m in (('yd_frill', 1), ('yd_curl', 1), ('yd_tuft', -1), ('yd_club', -1)): TWEAK[_i] = dict(mirror=_m)      # the clean half: the other one grew a second tail
def sheep(a, p):
    """dark face and legs become warm tan (the eyes are left alone), wool a little creamy"""
    import numpy as np
    from scipy import ndimage as ndi
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; eye = np.zeros(x.shape, np.float32)
    for cx in (-.085, .205): eye = np.maximum(eye, (((x - cx) / .15) ** 2 + ((y - .728) / .045) ** 2 < 1) * (z > .25))
    eye = ndi.gaussian_filter(eye, 1.2)[..., None]; v = a.max(2, keepdims=True); skin = ((y < .2) | ((z > .2) & (y > .36) & (y < .86)))[..., None]; d = np.clip((np.where(skin, .62, .42) - v) / 0.1, 0, 1) * (1 - eye); tan = np.array([0.86, 0.62, 0.45]) * (0.6 + 1.0 * np.minimum(v, .4)); w = np.clip((v - 0.55) / 0.2, 0, 1); return a * (1 - d) * (1 - w + w * np.array([1.0, 0.97, 0.9])) + tan * d
TWEAK['wooly'] = dict(paint=sheep)
TWEAK['gallows'] = dict(extras={'hook': [1.76, 5.1]})
TWEAK['millhouse'] = dict(extras={'chimney': [2.14, 10.9, 0], 'wheel': [3.85, 2.9, 0]})
TWEAK['mine'] = dict(views=('front', 'left', 'right'))      # its back view repeats the entrance
TWEAK['smith'] = dict(extras={'coreBone': 'body'})
TWEAK['mound'] = dict(sink=.1)
for _i, _b in (('roc', 'body'), ('glowmaw', 'body'), ('queen', 'body'), ('gloam', 'chest')): TWEAK[_i] = dict(extras={'coreBone': _b})
TWEAK['lamppost'] = dict(glowbox=(1.5, 2.2, .42, .5))      # the glass globe
TWEAK['marketlantern'] = dict(views=('front', 'back'), extras={'lamp': [.21, 1.35, 0]})
