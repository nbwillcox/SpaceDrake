"""Bookcase surface for the Sunken Library: s_books_c / s_books_n, a 3 m tile with two 1.5 m shelves of giant books.
   python books.py            (no ComfyUI needed; drawn directly so that colour and depth match exactly)"""
import os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from textures import normal_from, AS
from process import manifest, webp
N = 2048; R = np.random.RandomState(7)
def noise(sx, sy, seed):                                         # periodic smooth noise, 0..1
    r = np.random.RandomState(seed).randn(N, N); fy = np.fft.fftfreq(N)[:, None] * N; fx = np.fft.fftfreq(N)[None] * N
    q = np.real(np.fft.ifft2(np.fft.fft2(r) * np.exp(-(fx / sx) ** 2 - (fy / sy) ** 2))); q -= q.min(); return q / q.max()
PAL = [(122, 30, 34), (30, 74, 58), (32, 52, 104), (92, 44, 96), (170, 112, 40), (24, 96, 108), (104, 62, 36), (196, 172, 128), (140, 52, 28), (58, 66, 84), (64, 96, 44), (150, 40, 72)]
GOLD = np.array((226, 178, 84.)); col = np.zeros((N, N, 3)); hgt = np.zeros((N, N)); col[:] = (30, 20, 16)
leather, streak, wear = noise(90, 90, 1), noise(160, 8, 2), noise(26, 26, 3); S = N // 2; BD = int(.05 / 1.5 * S)
def put(x0, y0, w, h, c, flat=False, ribs=4, plate=True, emblem=0):   # y0 = bottom, measured up from the image bottom
    xs = (np.arange(x0, x0 + w)) % N; ys = N - 1 - np.arange(y0, y0 + h); X, Y = np.meshgrid(xs, ys); a = (np.arange(w) + .5) / w * 2 - 1; b = (np.arange(h) + .5) / h
    u, v = (np.meshgrid(a, b) if not flat else (np.meshgrid(np.arange(w) / w, (np.arange(h) + .5) / h * 2 - 1)[::-1]))
    prof = np.clip(1 - np.abs(u) ** 2.6, 0, 1) ** .5; C = np.array(c, float)[None, None] * (.5 + .62 * prof)[..., None]; H = .25 + .5 * prof
    C *= (.72 + .5 * leather[Y, X] + .16 * (streak[Y, X] - .5))[..., None]; rub = np.clip((wear[Y, X] - .6) * 3, 0, 1) * np.clip(1.3 - prof, .15, 1); C = C + (np.array((214, 186, 150)) - C) * (rub * .4)[..., None]
    gold = np.zeros_like(u); L = v if not flat else np.meshgrid(np.arange(w) / w, np.arange(h))[0]
    for k in range(ribs):
        p = .08 + .84 * k / max(1, ribs - 1)
        if (plate and .5 < p < .8) or (emblem and .2 < p < .47): continue
        d = np.abs(L - p) * (h if not flat else w); H += .16 * np.clip(1 - d / 13, 0, 1) ** .5 * prof; C *= (1 + .3 * np.clip(1 - d / 11, 0, 1))[..., None]; gold = np.maximum(gold, ((d > 15) & (d < 20)) * 1.)
    if plate:
        q = (L > .56) & (L < .74) & (np.abs(u) < .8); C[q] *= .5; e = q & ((np.abs(u) > .7) | (np.abs(L - .56) < .008) | (np.abs(L - .74) < .008)); gold[e] = 1
        for t in (.61, .65, .69): gold[(np.abs(L - t) < .006) & (np.abs(u) < .45 - .12 * (t == .69))] = .9
    if emblem:
        r = np.hypot(u * w / 2, (L - .33) * (h if not flat else w)) if emblem == 1 else np.abs(u * w / 2) + np.abs((L - .33) * (h if not flat else w)); s = w * .3 if not flat else h * .3; gold[(r < s) & (r > s * .72)] = 1; gold[r < s * .36] = 1
    gold *= np.clip(1.25 - rub * 1.3, .2, 1); C = C + (GOLD * (.55 + .6 * prof)[..., None] - C) * (gold * .85)[..., None]; H += gold * .03
    edge = np.clip(b * h / 26, 0, 1) if not flat else np.ones(h); C *= (.55 + .45 * edge)[:, None, None]
    tip = np.clip(1 - np.abs(b * h - h) / 10, 0, 1) if not flat else np.zeros(h); C *= (1 + .5 * tip)[:, None, None]; col[Y, X] = C; hgt[Y, X] = H
for s in range(2):
    y0 = s * S + BD; room = S - 2 * BD; x = 0; prev = -1; stack = False
    while x < N - 60:
        left = N - x
        if left > 420 and not stack and R.rand() < .2:                         # a stack lying flat
            stack = True; w = R.randint(280, 350); y = y0
            for k in range(R.randint(5, 8)): h = R.randint(84, 124); q = w - R.randint(0, 60); put(x + (w - q) // 2 + R.randint(-10, 11), y, q, h, PAL[R.randint(len(PAL))], True, 3, False, 0); y += h + 2
            x += w + 14; continue
        w = min(R.randint(76, 176), left - 3) if left > 190 else left - 3; c = R.randint(len(PAL)); c = (c + 1) % len(PAL) if c == prev else c; prev = c
        put(x + 1, y0, w, int(room * R.uniform(.68, .95)), PAL[c], False, R.randint(3, 6), w > 96 and R.rand() < .8, R.randint(0, 3)); x += w + 3 + (R.randint(8, 34) if R.rand() < .1 else 0)
# soft contact shade in the gaps
k = np.exp(-(np.fft.fftfreq(N)[:, None] * N / 60) ** 2 - (np.fft.fftfreq(N)[None] * N / 60) ** 2); blur = np.real(np.fft.ifft2(np.fft.fft2(hgt) * k)); col *= np.clip(1 + 1.1 * (hgt - blur), .55, 1.15)[..., None]
im = Image.fromarray(np.clip(col * 1.12, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS); hi = Image.fromarray(np.clip(hgt * 255, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)
im.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'log', 'books.png')); F = Image.FLIP_TOP_BOTTOM; im, hi = im.transpose(F), hi.transpose(F)   # textures are stored y up
h = np.asarray(hi, float) / 255; gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); n = np.stack([-gx * 5, gy * 5, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); nm = Image.fromarray(((n * .5 + .5) * 255).round().astype(np.uint8))
if __name__ == '__main__':
    for sfx, q, z in (('c', im, 82), ('n', nm.resize((512, 512), Image.LANCZOS), 84)): open(os.path.join(AS, 'tex', f's_books_{sfx}.webp'), 'wb').write(webp(q, z))
    manifest(tex={'s_books_c': {'f': 'tex/s_books_c.webp'}, 's_books_n': {'f': 'tex/s_books_n.webp', 'srgb': 0}}); print([os.path.getsize(os.path.join(AS, 'tex', f's_books_{s}.webp')) // 1024 for s in 'cn'])
