"""Batch pipeline. python pipe.py concept|sheet|mesh [ids...]   Resumable: finished files are skipped."""
import os, sys, time, glob, shutil, json
from comfy import *
from catalog import C, BY, IDS, STYLE, CHAR, PLANT
D = {k: os.path.join(ROOT, k) for k in ('concept', 'sheet', 'views', 'raw')}
for p in D.values(): os.makedirs(p, exist_ok=True)

SEED = {}   # id -> retry seed, from seeds.json
sf = os.path.join(ROOT, 'seeds.json')
if os.path.exists(sf): SEED = json.load(open(sf))

# thin or intricate things get the double-detail pass
FINE = 'portal lantern grate gatepillar portcullis thicket cage bellframe stall catapultbase waterwheel raft nest flightring gallows fence spikes archgate ruin plankwall logdam wooddoor metaldoor crackedwall broodpot sunstone lever vane mirror marketlantern crystallamp skylantern heavylantern skyisland lamppost sails spring'.split()
EDIT = {
    'smith': 'Remove the big hammer from his hand completely, including its handle. That arm now hangs down at his side with an empty closed armoured fist, mirroring the other arm.',
    'gloam': 'Remove the long sword from his hand completely. That arm hangs down at his side with an empty closed armoured fist, mirroring the other arm.',
    'masker': 'Remove the wooden staff and the paper lantern completely. That arm now hangs down at his side with an empty closed hand, mirroring the other arm.',
    'skylantern': 'Remove the thin red string above the top gold cap, so that nothing is above the small ring on the cap. Keep the round paper lantern, both gold caps and the red tassel at the bottom exactly the same.',
    'wick': 'Remove all four wings completely. Keep the round purple head, eyes, antennae, arms, feet and the glowing yellow belly exactly the same.',
    'windmill': 'Remove the four sail blades and their wooden axle completely from the windmill, leaving only the tower house. Show the clean red roof and white wall where they were.',
    'sails': 'Show only the four-bladed sail wheel with its round hub, exact flat front view, blades in an X shape. Remove the wooden tower and base below it completely.',
}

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
    if os.path.exists(os.path.join(D['raw'], c['id'] + '.glb')): return False      # already modelled (for example in Blender)
    n = put_in(src, 'c_' + c['id'] + '.png')
    if c['id'] in EDIT:                                    # tidy the concept first (take away parts that are separate models)
        e = os.path.join(D['concept'], c['id'] + '_edit.png')
        if not os.path.exists(e): move(q21(EDIT[c['id']] + ' Keep everything else identical. Plain solid light grey background, soft even studio lighting, no text.', 'tmp/e_' + c['id'], [n], seed=3 + SEED.get(c['id'], 0))[0], e)
        n = put_in(e, 'c_' + c['id'] + '.png')
    if c['id'] == 'cinder':   # approved turnaround, minus the wings (they are a separate model)
        s0 = put_in(os.path.join(OUT, 't4', 'sheet_00001_.png'), 'cinder_sheet.png')
        move(q21('Remove the wings completely from the dragon in all four views. Where the wings were, show the smooth teal scaled shoulders and back. Keep everything else exactly identical: pose, position, size, colours, horns, mane, tail, four views in one row, plain light grey background.', 'tmp/s_cinder', [s0], seed=11 + SEED.get('cinder', 0), w=2048, h=640)[0], dst); return True
    wings = ' The wings are stretched straight out to the sides like an airplane, so in the two side profile views the wings are seen edge-on and look thin.' if 'wings' in c['prompt'] and 'open to the sides' in c['prompt'] and c['id'] != 'wick' else ' Short arms folded in front of the belly, no wings, nothing sticking out to the sides.' if c['id'] == 'wick' else ''
    what = {'char': 'character', 'enemy': 'character', 'boss': 'character'}.get(c['kind'], 'object')
    side = 'left side profile, turned to face left' if what == 'character' else 'left side view, rotated 90 degrees'
    rside = 'right side profile, turned to face right' if what == 'character' else 'right side view, rotated 90 degrees the other way'
    p = (f"Turnaround model sheet of the exact same 3D {what} from the reference image: four complete views side by side in one row, equal size, aligned on the same ground line, clearly separated by empty space. "
         f"First: front view. Second: {side}. Third: back view from directly behind. Fourth: {rside}. Identical design, colours and proportions in every view, orthographic camera at mid height.{wings} "
         "Plain solid light grey background, soft even studio lighting, no shadows, no text, no labels.")
    w, h = (2560, 640) if c['size'][0] in ('w', 'm', 'd') else (2048, 704)
    from split import count_views
    best = None
    for k in range(2):                                      # prefer four views; three (front, back, side) also work
        f = q21(p, 'tmp/s_' + c['id'], [n], seed=7 + SEED.get(c['id'], 0) * 13 + k * 101, w=w, h=h)[0]; nv = count_views(f)
        if nv == 4: best = f; break
        print('  ', c['id'], 'try', k, 'gave', nv, 'views', flush=True); best = best or f
    move(best, dst); return True

def views(c):
    from split import split
    src = os.path.join(D['sheet'], c['id'] + '.png'); mk = os.path.join(D['views'], c['id'] + '_mask.png')
    if not os.path.exists(src): return None
    if not os.path.exists(mk): move(mask(put_in(src, 's_' + c['id'] + '.png'), 'tmp/m_' + c['id'])[0], mk)
    v, info = split(src, IN, 'v_' + c['id'], mk)
    if c['id'] in ('rival', 'diver', 'roc'): v = {k: f for k, f in v.items() if k in ('front', 'back')}      # their side views show the spread wings wrongly
    return v

def tunnels(f):
    import numpy as np
    from process import load
    m = load(f); n = len(m['I']); v = len(np.unique(np.round(m['P'] * 2e4).astype(np.int64), axis=0)); return n, int((n / 2 - v + 2) / 2)

def mesh(c):
    from mesh3d import views_to_glb
    dst = os.path.join(D['raw'], c['id'] + '.glb')
    if os.path.exists(dst) or c['id'].startswith('gem'): return False      # gems are cut exactly in gems.py
    v = views(c)
    if not v: return False
    k = c['kind']; res = c.get('res') or (1536 if c['id'] in ('cinder', 'cinderwing') else 1024 if k in ('char', 'enemy', 'boss', 'land') or c['id'] in FINE else 512)
    faces = int(c['faces'] * ((1.0 if c['kind'] == 'plant' and c['faces'] > 3900 else 1.6) if res == 512 else 1.15))
    best = None
    for fill in (3.0, 1.0):                                 # lower = closes more gaps; a clean skin has few tunnels and hits its budget
        f = views_to_glb(v, 'tmp/r_' + c['id'], faces=faces, tex=c['tex'], res=res, seed=42 + SEED.get(c['id'], 0), remesh=640 if res > 1024 or k in ('char', 'enemy', 'boss') else 512, steps={1536: (12, 16, 10, 10), 1024: (12, 14, 10, 10)}.get(res, (12, 16, 0, 12)), fill=fill)[0]
        n, t = tunnels(f)
        if best is None or t < best[1]: best = (f, t)
        if n < faces * 1.35 and t < 500: break
        print('  ', c['id'], 'fill', fill, 'gave', n, 'tris', t, 'tunnels, retrying', flush=True)
    else:                                                   # still a sponge: Blender seals it into one skin, cuts it to budget and bakes the look across
        move(best[0], dst); seal(c); return True
    move(best[0], dst); return True

BLENDER = r'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
def seal(c, voxels=200):
    import subprocess
    r = subprocess.run([BLENDER, '-b', '--python', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lowpoly.py'), '--', c['id'], str(int(c['faces'] * 1.3)), str(c['tex']), str(voxels)], capture_output=True, text=True)
    print('  ', next((l for l in r.stdout.splitlines() if l.startswith('LOW')), 'BLENDER FAIL ' + (r.stderr or r.stdout)[-300:]), flush=True)

if __name__ == '__main__':
    st = sys.argv[1]; ids = sys.argv[2:] or IDS; xf = os.path.join(ROOT, 'extra.txt'); ids = ids + ([] if st == "mesh" and "cinder" in ids else open(xf).read().split() if os.path.exists(xf) else [])   # redo list joins the next wave
    fn = None; fn = dict(concept=concept, sheet=sheet, mesh=mesh)[st]
    for i in ids:
        if i not in BY: print('?', i); continue
        t = time.time()
        try: r = fn(BY[i])
        except Exception as e: print('FAIL', st, i, str(e)[:400], flush=True); continue
        if r: print(st, i, round(time.time() - t, 1), flush=True)
    print('DONE', st, flush=True)
