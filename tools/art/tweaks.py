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
