"""Seamless ground and building textures, painted skies and menu art. python textures.py gen|post [ids...]"""
import os, sys, time, shutil
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from comfy import *
TD = os.path.join(ROOT, 'tex'); os.makedirs(TD, exist_ok=True)
AS = os.path.join(os.path.dirname(ROOT), 'assets'); os.makedirs(os.path.join(AS, 'tex'), exist_ok=True); os.makedirs(os.path.join(AS, 'ui'), exist_ok=True)

S = ("Seamless tileable texture seen exactly from {v}, flat even lighting, no shadows cast from outside, no perspective, no objects, no text, uniform detail across the whole image, "
     "stylized hand-painted AAA fantasy game material like a high quality platformer, rich colour variation, crisp medium-size details. ")
TOP, WALL = 'directly above', 'straight ahead'
T = {   # id: (view, prompt, normal strength)
    'g_grass': (TOP, "Lush short green meadow grass, dense small blades and clover leaves, fresh spring green with yellow-green tips", 1.0),
    'g_meadow': (TOP, "Sunny yellow-green meadow grass with tiny white daisies, small clover patches and moss", 1.0),
    'g_dirt': (TOP, "Packed warm brown dirt path with small embedded round pebbles and a few grass blades", 1.3),
    'g_cliff': (WALL, "Layered grey-beige cliff rock face, chunky angular horizontal strata, cracks and a little green moss in the crevices", 2.2),
    'g_pebbles': (TOP, "Fine golden beach sand with scattered small smooth pebbles and tiny shells", 1.0),
    'g_ash': (TOP, "Dark warm brown volcanic ground, coarse ash and gravel with a few dry orange grass tufts", 1.3),
    'g_redearth': (TOP, "Cracked reddish terracotta dry earth with small stones", 1.4),
    'g_cobbleforge': (TOP, "Old dark cobblestone paving with sooty warm grey stones and faint orange ember glow in some gaps", 1.8),
    'g_basalt': (WALL, "Dark purple-brown volcanic basalt cliff, chunky angular columns and facets, a few thin glowing orange lava cracks", 2.3),
    'g_cinder': (TOP, "Black and dark grey volcanic cinder gravel with glowing orange embers between the stones", 1.4),
    'g_lava': (TOP, "Molten lava surface, dark cooled crust plates separated by bright glowing orange and yellow molten cracks", 1.4),
    'g_skygrass': (TOP, "Soft mint green alpine grass with tiny white and pale blue flowers, light and airy", 1.0),
    'g_marble': (TOP, "Pale ivory marble paving slabs with thin golden inlay lines and soft grey veins, slightly worn", 1.0),
    'g_limestone': (WALL, "Bright white and pale blue limestone cliff face, smooth chunky layers with soft lavender crevices", 2.0),
    'g_cavemoss': (TOP, "Teal and turquoise cave moss carpet with tiny glowing cyan spores and small fungi, dark blue ground showing through", 1.2),
    'g_cavefloor': (TOP, "Smooth dark indigo cave floor stone with purple tint, small crystal fragments, faint blue sheen", 1.5),
    'g_amethyst': (WALL, "Dark indigo and violet cave rock wall, chunky facets with small embedded lilac crystals", 2.3),
    'g_nightgrass': (TOP, "Muted blue-green grass at dusk with small fallen leaves, soft and dense", 1.0),
    'g_cobblenight': (TOP, "Rounded blue-grey cobblestone street paving, neat rows, worn smooth, moss in the gaps", 2.0),
    'g_slatecliff': (WALL, "Blue-grey slate rock cliff, thin stacked layers, cool lavender highlights", 2.0),
    'g_blightgrass': (TOP, "Withered dark purple-brown dead grass and thorny roots over ashy soil", 1.2),
    'g_darkcobble': (TOP, "Dark charcoal fortress paving stones, irregular large flagstones with deep gaps, faint crimson tint", 2.0),
    'g_blackcliff': (WALL, "Black and dark plum jagged rock cliff, sharp facets, dull red mineral veins", 2.4),
    's_blocks': (WALL, "Castle wall of large rectangular light warm-grey stone blocks in regular running bond courses, chiselled edges, thin mortar lines", 2.4),
    's_brick': (WALL, "Warm red-orange brick wall in regular running bond, slightly uneven handmade bricks, pale mortar", 2.2),
    's_planks': (WALL, "Horizontal warm brown wooden planks, rich wood grain, knots, thin dark gaps between the boards", 1.6),
    's_rooftiles': (WALL, "Overlapping rounded terracotta red clay roof tiles in regular rows", 2.4),
    's_plates': (WALL, "Riveted steel armour plates, blue-grey brushed metal panels with seams, rivets along the edges and light scratches", 1.6),
    's_darkblocks': (WALL, "Dark purple-grey fortress wall of large rectangular stone blocks in regular courses, chipped edges", 2.4),
    's_straw': (WALL, "Densely packed golden straw, long horizontal dry stalks", 1.6),
    's_slates': (WALL, "Overlapping blue-grey slate shingles in regular rows, scalloped lower edges", 2.2),
    's_mossblocks': (WALL, "Old stone block wall in regular courses, partly overgrown with soft green moss and tiny ivy", 2.2),
    's_sandstone': (WALL, "Golden sandstone wall of large smooth rectangular blocks in regular courses with subtle carved lines", 1.8),
    's_crystalface': (WALL, "Translucent pale cyan crystal surface, large sharp facets with inner light and white highlights", 1.4),
    's_cloth': (WALL, "Woven thick canvas cloth with broad vertical crimson and cream stripes", 0.8),
}
SKY = ("Panoramic matte painting background for a AAA fantasy video game, extremely wide 360 degree horizon view, ultra detailed, painterly, epic depth, {p} The horizon line is at the very bottom of the image. No characters, no text, no sun disc visible. ")
SKIES = {
    'sky_mossgate': "bright spring morning sky, big soft white cumulus clouds in clear blue, far away layered green mountains, tiny windmills and a distant castle at the bottom edge",
    'sky_forge': "dramatic fiery sunset sky, glowing orange and crimson layered clouds of smoke, distant black volcanoes erupting and tall foundry chimneys at the bottom edge",
    'sky_sky': "brilliant high-altitude blue sky, towering luminous cloud castles, distant floating islands with waterfalls and white marble temples at the bottom edge",
    'sky_crystal': "gigantic underground cavern dome in deep indigo and violet, enormous glowing cyan crystals and bioluminescent stalactites, faint light mist, distant glowing mushrooms at the bottom edge",
    'sky_night': "deep blue starry night sky with purple nebula clouds and soft moonlit clouds, distant fantasy town rooftops with hundreds of warm lit windows and floating paper lanterns at the bottom edge",
    'sky_keep': "ominous storm sky in dark purple and blood red, swirling clouds with lightning inside, distant jagged black mountains and a dark fortress silhouette with red windows at the bottom edge",
}
HERO = "the small heroic teal dragon with cream curved horns, orange feathery mane, orange wing membranes and golden tail tip from the reference image"
UI = {
    'title': (1536, 864, f"Epic cinematic key art for a family fantasy adventure video game: {HERO}, standing proudly on a mossy cliff in the lower right third with wings spread, a tiny glowing firefly beside it, looking over a vast magical valley with windmills, floating islands, a distant volcano and a dark fortress under a golden sunrise sky. Volumetric light, rich colours, Pixar quality render. Large calm sky area on the left side. No text.", True),
    'realm_mossgate': (1536, 864, "Cinematic wide establishing shot of a lush green fantasy valley with a charming red-roofed windmill, stone bridges over a turquoise brook, giant oak trees, wild flowers, warm morning sunlight, god rays, Pixar quality environment render, no characters, no text", False),
    'realm_brightforge': (1536, 864, "Cinematic wide establishing shot of a volcanic dwarven forge valley at sunset, rivers of glowing lava, a gigantic iron anvil monument, brick chimneys with sparks, stone bridges, warm orange light, Pixar quality environment render, no characters, no text", False),
    'realm_mistral': (1536, 864, "Cinematic wide establishing shot of floating grassy islands above a sea of clouds, white marble wind temple with blue tile dome, rope bridges, pink blossom trees, bright clear sky, Pixar quality environment render, no characters, no text", False),
    'realm_glimmerdeep': (1536, 864, "Cinematic wide establishing shot of a gigantic underground crystal cavern with a glowing turquoise lake, giant luminous mushrooms, cyan and violet crystals, soft mist, Pixar quality environment render, no characters, no text", False),
    'realm_duskmarket': (1536, 864, "Cinematic wide establishing shot of a cosy fantasy night market town, paper lanterns, slate rooftops, tall clock tower with glowing face, cobbled street with colourful stalls, blue moonlight and warm light, Pixar quality environment render, no characters, no text", False),
    'realm_keep': (1536, 864, "Cinematic wide establishing shot of a dark jagged fortress on a black cliff under a crimson storm sky, glowing red windows, thorny vines, a long stone bridge over lava, dramatic lightning, Pixar quality environment render, no characters, no text", False),
}
UI['logo'] = (1536, 768, 'Fantasy video game logo that reads exactly "SPACEDRAKE" in one line of big chunky golden bevelled 3D letters with a dark purple outline, a small teal dragon wing with orange membrane rising behind the letter S and a curled teal dragon tail with a golden tip under the last E, sparkling highlights, professional AAA game logo, centered, plain solid light grey background, no other text', 'q')
ICONS = {
    'gem': "single faceted ruby red gemstone", 'elder': "golden dragon head emblem with long white beard and ivory horns", 'sunstone': "glowing golden sun crystal egg in a gold frame", 'dragon': "cute sky blue baby dragon head, smiling", 'heart': "glossy red heart with a small golden dragon wing on each side", 'foe': "grumpy orange imp monster head with small horns", 'firefly': "cute glowing golden firefly with round lantern belly", 'ring': "golden hoop ring with small wings",
}


def ztile(prompt, prefix, size=1024, seed=1, steps=9):
    """Z-Image with the latent rolled by half a tile between steps, so the edges are painted as the middle: truly seamless"""
    g = G(); m = g.n('UNETLoader', unet_name='z_image_turbo_bf16.safetensors', weight_dtype='default'); c = g.n('CLIPLoader', clip_name='qwen_3_4b.safetensors', type='lumina2', device='default'); v = g.n('VAELoader', vae_name='ae.safetensors')
    p = g.n('CLIPTextEncode', text=prompt, clip=c[0]); z = g.n('ConditioningZeroOut', conditioning=p[0]); s = g.n('ModelSamplingAuraFlow', model=m[0], shift=3.0); L = g.n('EmptySD3LatentImage', width=size, height=size, batch_size=1); H = size // 2
    def roll(l, dx, dy):
        # wrap-around shift built from crops and pastes
        out = l
        for ax, d in ((0, dx), (1, dy)):
            if not d: continue
            a = g.n('LatentCrop', samples=out[0], width=size - d if ax == 0 else size, height=size if ax == 0 else size - d, x=d if ax == 0 else 0, y=0 if ax == 0 else d)
            b = g.n('LatentCrop', samples=out[0], width=d if ax == 0 else size, height=size if ax == 0 else d, x=0, y=0)
            o = g.n('LatentComposite', samples_to=out[0], samples_from=a[0], x=0, y=0, feather=0); out = g.n('LatentComposite', samples_to=o[0], samples_from=b[0], x=size - d if ax == 0 else 0, y=0 if ax == 0 else size - d, feather=0)
        return out
    l = L
    for i in range(steps):
        l = g.n('KSamplerAdvanced', model=s[0], add_noise='enable' if i == 0 else 'disable', noise_seed=seed, steps=steps, cfg=1.0, sampler_name='euler', scheduler='simple', positive=p[0], negative=z[0], latent_image=l[0], start_at_step=i, end_at_step=i + 1, return_with_leftover_noise='enable' if i < steps - 1 else 'disable')
        if i < steps - 1: l = roll(l, H, 0 if i % 2 else H) if i % 3 != 2 else roll(l, 0, H)
    # decode with a wrapped border, cropped off afterwards
    B = 128; big = g.n('EmptySD3LatentImage', width=size + 2 * B, height=size + 2 * B, batch_size=1); o = big
    for yy in (B - size, B, B + size):
        for xx in (B - size, B, B + size):
            x0, y0 = max(0, -xx), max(0, -yy); w, h = min(size - x0, size + 2 * B - max(0, xx)), min(size - y0, size + 2 * B - max(0, yy))
            o = g.n('LatentComposite', samples_to=o[0], samples_from=g.n('LatentCrop', samples=l[0], width=w, height=h, x=x0, y=y0)[0], x=max(0, xx), y=max(0, yy), feather=0)
    g.n('SaveImage', images=g.n('VAEDecode', samples=o[0], vae=v[0])[0], filename_prefix=prefix); f = run(g)[0]
    im = Image.open(f).convert('RGB').crop((B, B, B + size, B + size)); os.remove(f); return im


def gen(ids):
    for i in ids:
        dst = os.path.join(TD, i + '.png')
        if os.path.exists(dst): continue
        t = time.time()
        try:
            if i in T: v, p, _ = T[i]; ztile(p + '. ' + S.format(v=v), 'tmp/t_' + i, 1024, 31).save(dst)
            elif i in SKIES: shutil.move(zimage(SKY.format(p=SKIES[i] + '.'), 'tmp/k_' + i, 2048, 768, 77)[0], dst)
            elif i in UI:
                w, h, p, ref = UI[i]; shutil.move((q21(p, 'tmp/u_' + i, [] if ref == 'q' else ['c_cinder.png'], seed=9, w=w, h=h) if ref else zimage(p, 'tmp/u_' + i, w, h, 55))[0], dst)
            elif i.startswith('ico_'): shutil.move(zimage("Game UI icon, " + ICONS[i[4:]] + ", glossy 3D render, bold simple silhouette, centered, front view, plain solid light grey background, soft studio light, no text", 'tmp/i_' + i, 768, 768, 5)[0], dst)
        except Exception as e: print('FAIL', i, str(e)[:500], flush=True); continue
        print('tex', i, round(time.time() - t, 1), flush=True)
    print('DONE tex', flush=True)


GRADE = {'g_dirt': (0.5, (0.98, 0.94, 0.86)), 's_plates': (0.5, (1.3, 1.25, 1.2)), 's_slates': (0.75, 1.1), 's_blocks': (1.0, (1.18, 1.14, 1.12)), 's_brick': (0.82, 0.95), 'g_grass': (0.8, (0.74, 0.79, 0.7)), 'g_meadow': (0.74, (0.6, 0.74, 0.58)), 'g_cliff': (1.1, (1.28, 1.2, 1.12)), 'sky_mossgate': (1.55, (1.02, 1.12, 1.3)), 's_planks': (0.95, (1.3, 1.25, 1.2)), 's_rooftiles': (0.9, 1.05)}


GRADE.update({'g_ash': (0.5, (1.35, 1.35, 1.35)), 'g_redearth': (0.42, (0.86, 0.84, 0.82)), 'g_cobbleforge': (0.8, 1.4), 'g_basalt': (0.5, (1.95, 1.8, 1.85)), 'g_cinder': (0.8, 1.75), 'g_skygrass': (0.8, (0.66, 0.7, 0.44)), 'g_marble': (0.65, (0.93, 0.92, 0.94)), 'g_limestone': (0.35, (0.9, 0.88, 0.85)),
    'g_cavemoss': (0.68, (0.95, 0.92, 0.95)), 'g_cavefloor': (0.42, (1.75, 1.75, 1.4)), 'g_amethyst': (0.68, (1.75, 1.5, 1.45)), 'g_nightgrass': (0.68, (1.3, 1.35, 1.35)), 'g_cobblenight': (0.72, 1.05), 'g_slatecliff': (0.65, 1.2), 'g_blightgrass': (0.4, (1.55, 1.5, 1.55)), 'g_darkcobble': (0.7, 1.85), 'g_blackcliff': (0.8, 2.1),
    's_cloth': (0.85, 1.0), 's_darkblocks': (0.5, (1.5, 1.55, 1.45)), 's_crystalface': (1.0, (0.7, 0.84, 0.94))})
ORGANIC = ['g_amethyst', 'g_basalt', 'g_blackcliff', 'g_cavefloor', 'g_cliff', 'g_slatecliff', 'g_limestone', 'g_nightgrass', 'g_cavemoss', 's_crystalface', 's_straw', 'g_ash', 'g_cinder']      # no regular joints, so a patch can go anywhere


def cut(E):
    """cheapest path along axis 0 -> column per row, closed around the wrap"""
    n = len(E); C = np.vstack([E, E, E]).copy(); w = C.shape[1]
    for r in range(1, 3 * n): p = C[r - 1]; C[r] += np.minimum(np.minimum(np.concatenate([[1e9], p[:-1]]), p), np.concatenate([p[1:], [1e9]]))
    k = int(C[-1].argmin()); out = np.zeros(3 * n, int); out[-1] = k
    for r in range(3 * n - 2, -1, -1): lo = max(0, k - 1); k = lo + int(C[r, lo:min(w, k + 2)].argmin()); out[r] = k
    return out[n:2 * n]


def heal(a, half=88, ov=56):
    """hide straight seams (middle and border, both ways) under strips from elsewhere in the picture, joined along the least visible path"""
    for ax in (0, 1):
        b = np.moveaxis(a, ax, 1).copy(); n = b.shape[1]                     # seams now run down the columns 0 and n/2
        for c in (n // 2, 0):
            b = np.roll(b, n // 2 - c, 1); x0, x1 = n // 2 - half, n // 2 + half; dst = b[:, x0:x1]; best = None
            for off in range(half + 20, n // 2 - half - 20, 24):
                for sg in (1, -1):
                    for ry in range(0, n, n // 8):
                        src = np.roll(np.roll(b, sg * off, 1), ry, 0)[:, x0:x1]; e = ((src[::4, :ov:4] - dst[::4, :ov:4]) ** 2).mean() + ((src[::4, -ov::4] - dst[::4, -ov::4]) ** 2).mean()
                        if best is None or e < best[0]: best = (e, src)
            src = best[1]; L = cut(ndi.gaussian_filter(((src[:, :ov] - dst[:, :ov]) ** 2).sum(2), 1)); Rr = cut(ndi.gaussian_filter(((src[:, -ov:] - dst[:, -ov:]) ** 2).sum(2), 1)) + 2 * half - ov
            X = np.arange(2 * half)[None]; m = ((X >= L[:, None]) & (X <= Rr[:, None])).astype(np.float32); m = ndi.gaussian_filter(m, (1.6, 1.6), mode=('wrap', 'nearest'))[..., None]; b[:, x0:x1] = dst * (1 - m) + src * m; b = np.roll(b, c - n // 2, 1)
        a = np.moveaxis(b, 1, ax)
    return a


def normal_from(im, k):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255; l = a @ np.array([0.35, 0.5, 0.15], np.float32); H = np.zeros_like(l)
    for s, w in ((1.2, 0.5), (3, 0.9), (8, 1.4)): H += w * (ndi.gaussian_filter(l, s * 0.5, mode='wrap') - ndi.gaussian_filter(l, s * 6, mode='wrap'))
    H = np.tanh(H * 2.2) * 0.5; dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * k * 3.2; dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * k * 3.2
    n = np.dstack([-dx, dy, np.ones_like(H)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))


def post(ids):
    from process import manifest, webp
    up = {}
    for i in ids:
        src = os.path.join(TD, i + '.png')
        if not os.path.exists(src): continue
        im = Image.open(src).convert('RGB')
        if i in T:
            a = np.asarray(im).astype(np.float32) / 255; a = heal(a) if i in ORGANIC else a; low = np.dstack([ndi.gaussian_filter(a[..., c], 150, mode='wrap') for c in range(3)]); a = np.clip(a - (low - low.mean((0, 1))) * 0.75, 0, 1)   # even out blotches that would show the repeat
            n = 28                                          # spread any leftover step at the borders over a few pixels
            for ax in (0, 1):
                b = np.moveaxis(a, ax, 0); d = ndi.gaussian_filter1d(b[0] - b[-1], 3, axis=0, mode='wrap') / 2; r = np.linspace(1, 0, n)[:, None, None]; b[:n] -= d[None] * r; b[-n:] += d[None] * r[::-1]
            gsat, gmul = GRADE.get(i, (1, 1)); l = a.mean(2, keepdims=True); a = np.clip((l + (a - l) * gsat) * np.array(gmul), 0, 1)
            im = Image.fromarray((a * 255).astype(np.uint8)); open(os.path.join(AS, 'tex', i + '_c.webp'), 'wb').write(webp(im, 80)); open(os.path.join(AS, 'tex', i + '_n.webp'), 'wb').write(webp(normal_from(im, T[i][2]).resize((512, 512), Image.LANCZOS), 82))
            up[i + '_c'] = {'f': f'tex/{i}_c.webp'}; up[i + '_n'] = {'f': f'tex/{i}_n.webp', 'srgb': 0}
        elif i in SKIES:
            a = np.asarray(im).astype(np.float32); h, w = a.shape[:2]; b = int(w * 0.12); gs, gm = GRADE.get(i, (1.15, 1.0)); l = a.mean(2, keepdims=True); a = (l + (a - l) * gs) * np.array(gm); ov = a[:, :b] * np.linspace(0, 1, b)[None, :, None] + a[:, -b:] * np.linspace(1, 0, b)[None, :, None]; a = np.concatenate([ov, a[:, b:-b]], 1); im = Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((2048, 768), Image.LANCZOS)
            open(os.path.join(AS, 'tex', i + '.webp'), 'wb').write(webp(im.transpose(Image.FLIP_TOP_BOTTOM), 84)); up[i] = {'f': f'tex/{i}.webp', 'clampY': 1}
        elif i == 'logo':
            m = mask(put_in(src, 'logo.png'), 'tmp/mi'); al = Image.open(m[0]).convert('L').resize(im.size); os.remove(m[0]); q = im.convert('RGBA'); q.putalpha(al); q = q.crop(al.point(lambda v: 255 if v > 40 else 0).getbbox()); q.thumbnail((1100, 700), Image.LANCZOS); open(os.path.join(AS, 'ui', 'logo.webp'), 'wb').write(webp(q, 88))
        elif i in UI: open(os.path.join(AS, 'ui', i + '.webp'), 'wb').write(webp(im, 82))
        elif i.startswith('ico_'):
            m = mask(put_in(src, i + '.png'), 'tmp/mi'); al = Image.open(m[0]).convert('L').resize(im.size); os.remove(m[0]); q = im.convert('RGBA'); q.putalpha(al); q = q.crop(al.point(lambda v: 255 if v > 40 else 0).getbbox()); s = max(q.size); c = Image.new('RGBA', (s, s)); c.paste(q, ((s - q.width) // 2, (s - q.height) // 2)); open(os.path.join(AS, 'ui', i + '.webp'), 'wb').write(webp(c.resize((128, 128), Image.LANCZOS), 88))
    manifest(tex=up); print('posted', len(up))


ALL = list(T) + list(SKIES) + list(UI) + ['ico_' + k for k in ICONS]
if __name__ == '__main__': (gen if sys.argv[1] == 'gen' else post)(sys.argv[2:] or ALL)
