import glob, os
from pipe import tunnels
from process import RAW
from catalog import BY
for f in sorted(glob.glob(RAW + '/*.glb'), key=os.path.getmtime):
    if os.path.getsize(f) < 999: continue
    i = os.path.basename(f)[:-4]; n, t = tunnels(f); b = BY[i]['faces'] if i in BY else 0
    print(f"{i:13s} tris {n:6d} budget {b:6d} tunnels {t:5d} {'BLENDER' if t > 500 or (b and n > b * 2.2) else 'ok'}")
