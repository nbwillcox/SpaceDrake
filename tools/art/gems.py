"""Five gem cuts as exact convex facets, after the painted concepts. Writes assets/models/gem*.glb (no textures needed: 4 px stubs)."""
import numpy as np, os
from PIL import Image
from scipy.spatial import ConvexHull
from process import write, webp, manifest, OUT
def ring(n, r, y, off=0.0, sx=1.0, sz=1.0): a = np.arange(n) / n * 2 * np.pi + off; return np.stack([np.cos(a) * r * sx, np.full(n, y), np.sin(a) * r * sz], 1)
P = np.pi
CUTS = {
 # teardrop ruby: rounded pear seen from the front, faceted front and back
 'gem1': [np.array([[0, .52, 0]])] + [np.stack([w * np.sin(t) * np.where(np.cos(t) > 0, (1 - np.cos(t)) ** .55 * 1.0 + .12, 1), np.cos(t) * np.where(np.cos(t) > 0, .52, .40) * k, np.full(len(t), z)], 1) for w, k, z, t in ((.36, 1, .0, np.linspace(0, 2 * P, 13)[:-1]), (.25, .72, .15, np.linspace(0, 2 * P, 13)[:-1] + P / 12), (.25, .72, -.15, np.linspace(0, 2 * P, 13)[:-1] + P / 12), (.13, .4, .21, np.linspace(0, 2 * P, 7)[:-1]), (.13, .4, -.21, np.linspace(0, 2 * P, 7)[:-1]))],
 # emerald prism: six sides, bevelled shoulders, pointed ends
 'gem2': [ring(6, .30, .2), ring(6, .30, -.2), ring(6, .22, .33, P / 6), ring(6, .22, -.33, P / 6), np.array([[0, .56, 0], [0, -.56, 0]]), ring(6, .305, 0, P / 6, .97, .97)],
 # brilliant sapphire
 'gem5': [ring(8, .22, .28, P / 8), ring(8, .36, .19), ring(16, .42, .09), ring(16, .42, .05), ring(8, .24, -.2, P / 8), np.array([[0, -.48, 0]])],
 # step-cut topaz: long octagon
 'gem10': [np.concatenate([[[x * (1 - c) , y, z], [x, y * (1 - d), z]] for x, y, z, c, d in [(sx * a, sy * b, sz * q, .36, .26) for a, b, q in ((.36, .5, .05), (.31, .43, .15), (.22, .32, .21)) for sx in (1, -1) for sy in (1, -1) for sz in (1, -1)]])],
 # royal amethyst: five-pointed crown cut
 'gem25': [np.array([[np.sin(t) * r, np.cos(t) * r, z] for i in range(10) for t in [i * P / 5] for r, z in ([(.52, .0)] if i % 2 == 0 else [(.445, .07), (.445, -.07)])]), np.array([[np.sin(t) * .3, np.cos(t) * .3, s * .19] for i in range(10) for t in [i * P / 5 + P / 10] for s in (1, -1)]), np.array([[np.sin(t) * .15, np.cos(t) * .15, s * .25] for i in range(5) for t in [i * 2 * P / 5 + P / 5] for s in (1, -1)])],
}
H = {'gem1': .72, 'gem2': .8, 'gem5': .66, 'gem10': .78, 'gem25': .86}
if __name__ == '__main__':
    st = {k: webp(Image.new('RGB', (4, 4), c), 80) for k, c in (('col', (255, 255, 255)), ('orm', (255, 20, 0)), ('nrm', (128, 128, 0)))}; up = {}
    for id, parts in CUTS.items():
        p = np.concatenate(parts); p = p * (H[id] / np.ptp(p[:, 1])); h = ConvexHull(p, qhull_options='QJ'); I = h.simplices.copy(); c = p.mean(0); V, N, T = [], [], []
        for t, e in zip(I, h.equations):
            n = e[:3]; a, b, d = p[t]
            if np.cross(b - a, d - a) @ n < 0: t = t[::-1]
            k = len(V); V += list(p[t]); N += [n] * 3; T.append([k, k + 1, k + 2])
        V, N, T = np.array(V), np.array(N), np.array(T); V = V - [0, (V[:, 1].min() + V[:, 1].max()) / 2, 0]
        f = f'models/{id}.glb'; s = write(os.path.join(OUT, f), [dict(name='main', P=V, N=N, uv=np.zeros((len(V), 2)), I=T)], st, {}); up[id] = dict(f=f, kb=s // 1024, tris=len(T), size=[round(float(x), 3) for x in np.ptp(V, axis=0)]); print(id, len(T), 'facets', up[id]['size'])
    manifest(up)
