"""Batch pipeline. python pipe.py concept|sheet|mesh [ids...]   Resumable: finished files are skipped."""
import os, sys, time, glob, shutil, json
from comfy import *
from catalog import C, BY, IDS, STYLE, CHAR, PLANT
D = {k: os.path.join(ROOT, k) for k in ('concept', 'sheet', 'views', 'raw')}
for p in D.values(): os.makedirs(p, exist_ok=True)

SEED = {}   # id -> retry seed, from seeds.json
sf = os.path.join(ROOT, 'seeds.json')
if os.path.exists(sf): SEED = json.load(open(sf))

def move(f, dst):
    if os.path.exists(dst): os.remove(dst)
    shutil.move(f, dst)

def concept(c):
    dst = os.path.join(D['concept'], c['id'] + '.png')
    if os.path.exists(dst): return False
    p = c['prompt'] + '. ' + (CHAR if c['kind'] in ('char', 'enemy', 'boss') else PLANT if c['kind'] == 'plant' else '') + STYLE
    move(zimage(p, 'tmp/c_' + c['id'], 1024, 1024, 100 + SEED.get(c['id'], 0) * 17)[0], dst); return True

def sheet(c):
    dst = os.path.join(D['sheet'], c['id'] + '.png'); src = os.path.join(D['concept'], c['id'] + '.png')
    if os.path.exists(dst) or not os.path.exists(src): return False
    n = put_in(src, 'c_' + c['id'] + '.png')
    if c['id'] == 'cinder':   # approved turnaround, minus the wings (they are a separate model)
        s0 = put_in(os.path.join(OUT, 't4', 'sheet_00001_.png'), 'cinder_sheet.png')
        move(q21('Remove the wings completely from the dragon in all four views. Where the wings were, show the smooth teal scaled shoulders and back. Keep everything else exactly identical: pose, position, size, colours, horns, mane, tail, four views in one row, plain light grey background.', 'tmp/s_cinder', [s0], seed=11 + SEED.get('cinder', 0), w=2048, h=640)[0], dst); return True
    wings = ' The wings are stretched straight out to the sides like an airplane, so in the two side profile views the wings are seen edge-on and look thin.' if 'wings' in c['prompt'] and 'open to the sides' in c['prompt'] else ''
    what = {'char': 'character', 'enemy': 'character', 'boss': 'character'}.get(c['kind'], 'object')
    side = 'left side profile, turned to face left' if what == 'character' else 'left side view, rotated 90 degrees'
    rside = 'right side profile, turned to face right' if what == 'character' else 'right side view, rotated 90 degrees the other way'
    p = (f"Turnaround model sheet of the exact same 3D {what} from the reference image: four complete views side by side in one row, equal size, aligned on the same ground line, clearly separated by empty space. "
         f"First: front view. Second: {side}. Third: back view from directly behind. Fourth: {rside}. Identical design, colours and proportions in every view, orthographic camera at mid height.{wings} "
         "Plain solid light grey background, soft even studio lighting, no shadows, no text, no labels.")
    w, h = (2304, 640) if c['size'][0] in ('w', 'm', 'd') else (2048, 704)
    move(q21(p, 'tmp/s_' + c['id'], [n], seed=7 + SEED.get(c['id'], 0) * 13, w=w, h=h)[0], dst); return True

def views(c):
    from split import split
    src = os.path.join(D['sheet'], c['id'] + '.png'); mk = os.path.join(D['views'], c['id'] + '_mask.png')
    if not os.path.exists(src): return None
    if not os.path.exists(mk): move(mask(put_in(src, 's_' + c['id'] + '.png'), 'tmp/m_' + c['id'])[0], mk)
    v, info = split(src, IN, 'v_' + c['id'], mk)
    return v

def mesh(c):
    from mesh3d import views_to_glb
    dst = os.path.join(D['raw'], c['id'] + '.glb')
    if os.path.exists(dst): return False
    v = views(c)
    if not v: return False
    k = c['kind']; res = c.get('res') or (1536 if c['id'] in ('cinder', 'cinderwing') else 1024 if k in ('char', 'enemy', 'boss', 'land') else 512)
    f = views_to_glb(v, 'tmp/r_' + c['id'], faces=int(c['faces'] * ((1.0 if c['kind'] == 'plant' and c['faces'] > 3900 else 1.6) if res == 512 else 1.15)), tex=c['tex'], res=res, seed=42 + SEED.get(c['id'], 0), remesh=768 if res > 1024 else 640 if res > 512 else 512, steps={1536: (12, 16, 10, 10), 1024: (12, 12, 8, 8)}.get(res, (12, 14, 0, 10)))
    move(f[0], dst); return True

if __name__ == '__main__':
    st = sys.argv[1]; ids = sys.argv[2:] or IDS; fn = dict(concept=concept, sheet=sheet, mesh=mesh)[st]
    for i in ids:
        if i not in BY: print('?', i); continue
        t = time.time()
        try: r = fn(BY[i])
        except Exception as e: print('FAIL', st, i, str(e)[:400], flush=True); continue
        if r: print(st, i, round(time.time() - t, 1), flush=True)
    print('DONE', st, flush=True)
