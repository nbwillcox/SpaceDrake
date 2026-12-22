"""Cinder's wing, built from the painted concept: outline-triangulated membrane, rounded bones, three joints.
Local axes: x = out along the span, z = forward (leading edge), y = up. Shoulder at the origin."""
import os, numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import Delaunay
from process import ROOT, OUT, write, webp, skin, normals, manifest
SPAN = 1.18
im = Image.open(os.path.join(ROOT, 'concept', 'cinderwing.png')).convert('RGB'); a = np.asarray(im).astype(np.float32) / 255; bg = np.median(a[:60, :60].reshape(-1, 3), 0); H, W = a.shape[:2]
m = np.abs(a - bg).max(2) > 0.07; m = ndi.binary_closing(m, iterations=4); m = ndi.binary_fill_holes(m); m = ndi.binary_opening(m, iterations=3); lb, n = ndi.label(m); m = lb == (1 + np.argmax(ndi.sum(m, lb, range(1, n + 1))))
hsv = cv2.cvtColor((a * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32); hue, sat = hsv[..., 0] / 180, hsv[..., 1] / 255
bone = m & (((hue > 0.36) & (hue < 0.62)) | (sat < 0.34)); bone = ndi.binary_opening(bone, iterations=2); bone = ndi.binary_closing(bone, iterations=5); lb, n = ndi.label(bone); s = ndi.sum(bone, lb, range(1, n + 1)); bone = np.isin(lb, 1 + np.where(s > 900)[0])
ys, xs = np.where(m); x0, x1 = xs.min(), xs.max(); k = SPAN / (x1 - x0); yr = float(np.median(ys[xs < x0 + 12]))         # shoulder height in the picture
d = ndi.distance_transform_edt(bone); r = np.minimum(ndi.maximum_filter(d, 41), 26); th = np.sqrt(np.clip(1 - (1 - np.clip(d / np.maximum(r, 1), 0, 1)) ** 2, 0, 1)) * r * bone
th = ndi.gaussian_filter(th, 2.0) * k * 0.95; edge = ndi.distance_transform_edt(m)
# membrane sags between the bones
db = ndi.distance_transform_edt(~bone); sag = ndi.gaussian_filter(np.clip(db / 90, 0, 1) ** 0.8, 8) * 0.045
cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=len)[:, 0, :].astype(float); L = np.cumsum(np.r_[0, np.linalg.norm(np.diff(c, axis=0), axis=1)]); t = np.arange(0, L[-1], 17.0); B = np.stack([np.interp(t, L, c[:, 0]), np.interp(t, L, c[:, 1])], 1)
gx, gy = np.meshgrid(np.arange(x0, x1, 26.0), np.arange(ys.min(), ys.max(), 22.5)); gx[1::2] += 13; g = np.stack([gx.ravel(), gy.ravel()], 1); g = g[(g[:, 0] < W - 1) & (g[:, 1] < H - 1)]; g = g[edge[g[:, 1].astype(int), g[:, 0].astype(int)] > 11]
bx = np.stack(np.where(ndi.binary_dilation(cv2.ximgproc.thinning(bone.astype(np.uint8) * 255) > 0 if hasattr(cv2, 'ximgproc') else (d > r * 0.93) & bone)), 1)[:, ::-1].astype(float); pick = []; 
for p in bx[np.random.default_rng(1).permutation(len(bx))]:
    if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > 200 for q in pick) and edge[int(p[1]), int(p[0])] > 7: pick.append(p)
P2 = np.vstack([B, np.array(pick), g[[min((g[i][0] - q[0]) ** 2 + (g[i][1] - q[1]) ** 2 for q in pick) > 130 for i in range(len(g))]]]); T = Delaunay(P2).simplices; ce = P2[T].mean(1); T = T[m[ce[:, 1].astype(int).clip(0, H - 1), ce[:, 0].astype(int).clip(0, W - 1)]]
smp = lambda f: ndi.map_coordinates(f, [P2[:, 1], P2[:, 0]], order=1, mode='nearest'); X = (P2[:, 0] - x0) * k; Z = (yr - P2[:, 1]) * k; h = np.maximum(smp(th), 0.004); h[:len(B)] *= 0.25; cam = 0.10 * np.sin(np.clip(X / SPAN, 0, 1) * np.pi * 0.9) - 0.10 * (X / SPAN) ** 2 - smp(sag)
n = len(P2); V = np.vstack([np.stack([X, cam + h, Z], 1), np.stack([X, cam - h, Z], 1)]); uv = np.tile(np.stack([(P2[:, 0] + .5) / W, (P2[:, 1] + .5) / H], 1), (2, 1))
fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])[:, 1]; T[fn < 0] = T[fn < 0][:, ::-1]; e = np.arange(len(B)); w = np.roll(e, -1); rim = np.vstack([np.stack([e, w, w + n], 1), np.stack([e, w + n, e + n], 1)]); I = np.vstack([T, T[:, ::-1] + n, rim]); q = np.cross(V[rim[:, 1]] - V[rim[:, 0]], V[rim[:, 2]] - V[rim[:, 0]]); out = V[rim].mean(1) - V.mean(0); f = (q * out).sum(1) < 0; I[-len(rim):][f] = I[-len(rim):][f][:, ::-1]
N = normals(V, I)
px = lambda u, v: ((u * W - x0) * k, 0.02, (yr - v * H) * k); wrist = px(0.26, 0.235); mid = px(0.57, 0.40); tips = [px(0.89, 0.58), px(0.73, 0.71), px(0.30, 0.86)]
J = {'w1': (None, 0, 0, 0), 'w2': ('w1',) + wrist, 'w3': ('w2',) + mid}
jx = V[:, 0]; W3 = np.clip((jx - mid[0] + 0.10) / 0.24, 0, 1); a2 = np.clip((jx - wrist[0] * 0.55) / (wrist[0] * 0.75), 0, 1); wt = np.stack([1 - a2, a2 * (1 - W3), a2 * W3], 1); jj = np.zeros((len(V), 4), np.uint8); jj[:, 1] = 1; jj[:, 2] = 2; ww = np.zeros((len(V), 4), int); ww[:, :3] = np.round(wt * 255); ww[:, 0] += 255 - ww.sum(1); jj[ww == 0] = 0
# texture: bleed the paint outward, normal map from the relief, slight glow in the membrane is done by the shader's back-light
ix = ndi.distance_transform_edt(~ndi.binary_erosion(m, iterations=3), return_distances=False, return_indices=True); col = Image.fromarray((np.clip(a[ix[0], ix[1]] * 1.06, 0, 1) * 255).astype(np.uint8)); l = a.mean(2); hf = th / k * 0.9 + (ndi.gaussian_filter(l, 1) - ndi.gaussian_filter(l, 9)) * 14; gx = np.gradient(hf, axis=1); gy = np.gradient(hf, axis=0); nn = np.dstack([-gx * 0.35, gy * 0.35, np.ones_like(hf)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True); nr = ((nn * .5 + .5) * 255).astype(np.uint8); nr[..., 2] = 0
orm = np.zeros((H, W, 3), np.uint8); orm[..., 0] = np.clip(255 - ndi.gaussian_filter((~m).astype(float), 6) * 60 - np.exp(-db / 9) * (~bone) * 70, 0, 255); orm[..., 1] = np.where(bone, 125, 160)
tx = dict(col=webp(col, 86), orm=webp(Image.fromarray(orm).resize((512, 512)), 80), nrm=webp(Image.fromarray(nr), 86))
f = 'models/cinderwing.glb'; sz = write(os.path.join(OUT, f), [dict(name='main', P=V, N=N, uv=uv, I=I, J=jj, W=ww.astype(np.uint8))], tx, {'joints': [[n_, q_[0]] + [round(float(v), 4) for v in q_[1:]] for n_, q_ in J.items()]}); manifest({'cinderwing': dict(f=f, kb=sz // 1024, tris=len(I), size=[round(float(v), 3) for v in np.ptp(V, axis=0)])}); print('wing', len(I), 'tris', sz // 1024, 'KB', np.ptp(V, axis=0).round(2), 'root z', V[V[:, 0] < 0.03][:, 2].min().round(2), V[V[:, 0] < 0.03][:, 2].max().round(2))
