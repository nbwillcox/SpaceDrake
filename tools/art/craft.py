"""blender -b --python craft.py -- id [tex]     exact hard-surface props built and baked in Blender -> raw/<id>.glb  (metres, Blender z up, front = -y)"""
import bpy, bmesh, sys, os, math, random, time, numpy as np
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; ID = a[0]; TEX = int(a[1]) if len(a) > 1 else 1024
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = os.path.join(R, 'craft'); os.makedirs(W, exist_ok=True); t0 = time.time(); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6; sc.cycles.use_denoising = False
MATS = {}; OBJ = []; pi = math.pi


def srgb(h): c = [(h >> s & 255) / 255 for s in (16, 8, 0)]; return [x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def mat(name, dark, light, edge, rough=.7, metal=0., scale=3., cells=0., bump=.25, wear=.6, ao=.55, bev=.018, streak=0.):
    """painted look: two tones by noise, optional chipped cells, light worn edges, dark creases. Sockets are kept for baking."""
    if name in MATS: return MATS[name][0]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t, **k: (lambda n: ([setattr(n, x, y) for x, y in k.items()], n)[1])(nt.nodes.new(t)); L = nt.links.new
    def mix(f, A, B, mode='MIX'):
        n = N('ShaderNodeMix', data_type='RGBA', blend_type=mode); f_, a_, b_ = n.inputs[0], n.inputs[6], n.inputs[7]
        for s, v in ((f_, f), (a_, A), (b_, B)):
            if hasattr(v, 'links'): L(v, s)
            else: s.default_value = v
        return n.outputs[2]
    def rng(v, a0, a1, b0=0., b1=1.):
        n = N('ShaderNodeMapRange'); n.clamp = True; L(v, n.inputs[0])
        for i, x in enumerate((a0, a1, b0, b1)): n.inputs[i + 1].default_value = x
        return n.outputs[0]
    co = N('ShaderNodeTexCoord').outputs['Object']
    if streak: mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, streak); L(co, mp.inputs[0]); co = mp.outputs[0]
    n1 = N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 5; L(co, n1.inputs['Vector'])
    n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = scale * 9; n2.inputs['Detail'].default_value = 4; L(co, n2.inputs['Vector'])
    col = mix(rng(n1.outputs[0], .36, .64), srgb(dark), srgb(light)); h = rng(n2.outputs[0], .3, .7)
    if cells:
        v = N('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value = cells; L(co, v.inputs['Vector']); vc = N('ShaderNodeTexVoronoi'); vc.inputs['Scale'].default_value = cells; L(co, vc.inputs['Vector'])
        sep = N('ShaderNodeSeparateColor'); L(vc.outputs['Color'], sep.inputs[0]); col = mix(rng(sep.outputs[0], 0, 1, 0, .38), col, srgb(edge)); col = mix(rng(v.outputs[0], 0, .035, .35, 0), col, srgb(edge)); ad = N('ShaderNodeMath', operation='ADD'); L(rng(v.outputs[0], 0, .1), ad.inputs[0]); ml = N('ShaderNodeMath', operation='MULTIPLY'); L(h, ml.inputs[0]); ml.inputs[1].default_value = .4; L(ml.outputs[0], ad.inputs[1]); h = ad.outputs[0]
    # worn edges: where the rounded normal leaves the flat one
    bv = N('ShaderNodeBevel', samples=6); bv.inputs[0].default_value = bev; ge = N('ShaderNodeNewGeometry'); dt = N('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L(bv.outputs[0], dt.inputs[0]); L(ge.outputs['True Normal'], dt.inputs[1])
    e = N('ShaderNodeMath', operation='MULTIPLY'); L(rng(dt.outputs['Value'], .995, .8), e.inputs[0]); L(rng(n2.outputs[0], .35, .6, .35, 1), e.inputs[1]); ew = N('ShaderNodeMath', operation='MULTIPLY'); L(e.outputs[0], ew.inputs[0]); ew.inputs[1].default_value = wear; col = mix(ew.outputs[0], col, srgb(edge))
    ac = N('ShaderNodeAmbientOcclusion', samples=8); ac.inputs['Distance'].default_value = .16; k = rng(ac.outputs['AO'], .1, .85, 1 - ao, 1); cc = N('ShaderNodeCombineColor'); [L(k, cc.inputs[i]) for i in range(3)]; col = mix(1., col, cc.outputs[0], 'MULTIPLY')
    ro = N('ShaderNodeCombineColor'); ro.inputs[0].default_value = 1; L(rng(n2.outputs[0], .3, .7, max(.05, rough - .09), min(1, rough + .09)), ro.inputs[1]); ro.inputs[2].default_value = metal
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .012; L(h, bp.inputs['Height']); L(bv.outputs[0], bp.inputs['Normal'])
    df = N('ShaderNodeBsdfDiffuse'); L(bp.outputs[0], df.inputs['Normal']); em = N('ShaderNodeEmission'); im = N('ShaderNodeTexImage'); out = N('ShaderNodeOutputMaterial'); nt.nodes.active = im
    MATS[name] = (m, dict(nt=nt, col=col, orm=ro.outputs[0], diff=df.outputs[0], em=em, im=im, out=out)); return m


def obj(bm, m, bevel=0., seg=1, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new('o'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); me.materials.append(m); o.location = loc; o.rotation_euler = rot
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6
    OBJ.append(o); return o


def lathe(pts, m, n=32, bevel=0., **k):
    """pts: (radius, z) profile, closed on itself when the first radius is not 0"""
    bm = bmesh.new(); rings = []
    for r, z in pts: rings.append([bm.verts.new((0, 0, z))] if r < 1e-6 else [bm.verts.new((r * math.cos(2 * pi * i / n), r * math.sin(2 * pi * i / n), z)) for i in range(n)])
    closed = pts[0][0] > 1e-6
    for A, B in zip(rings, rings[1:] + (rings[:1] if closed else [])):
        for i in range(n):
            j = (i + 1) % n; f = [A[i % len(A)], A[j % len(A)], B[j % len(B)], B[i % len(B)]]; f = list(dict.fromkeys(f))
            if len(f) > 2: bm.faces.new(f)
    return obj(bm, m, bevel, **k)


def box(sx, sy, sz, m, bevel=.01, loc=(0, 0, 0), rot=(0, 0, 0), jit=0.):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz)) + Vector([random.uniform(-jit, jit) for _ in range(3)])
    return obj(bm, m, bevel, loc=loc, rot=rot)


def tube(P, r, m, sides=8, closed=False, flat=None):
    """tube along points; flat = outward direction function for half-buried relief"""
    bm = bmesh.new(); P = [Vector(p) for p in P]; n = len(P); rings = []; up = None
    for i, p in enumerate(P):
        t = (P[(i + 1) % n] - P[i - 1] if closed else P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        if flat: up = flat(p)
        elif up is None: up = t.orthogonal()
        up = (up - t * up.dot(t)).normalized(); s = t.cross(up); rr = r(i / (n - 1)) if callable(r) else r; rings.append([bm.verts.new(p + (up * math.cos(2 * pi * j / sides) + s * math.sin(2 * pi * j / sides)) * rr) for j in range(sides)])
    for A, B in zip(rings, rings[1:] + (rings[:1] if closed else [])):
        for j in range(sides): bm.faces.new([A[j], A[(j + 1) % sides], B[(j + 1) % sides], B[j]])
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return obj(bm, m)


def wedge(r0, r1, z0, z1, a0, a1, m, n=3, bevel=.03, seg=1, jit=0., top=0.):
    """one stone of a ring"""
    bm = bmesh.new(); V = {}
    for i in range(n + 1):
        an = a0 + (a1 - a0) * i / n; dz = random.uniform(-jit, jit) if i in (0, n) else 0
        for r, z, k in ((r0, z0, 'a'), (r1, z0, 'b'), (r1, z1 - top + dz, 'c'), (r0, z1 + dz, 'd')): V[i, k] = bm.verts.new((r * math.cos(an), r * math.sin(an), z))
    for i in range(n):
        for p, q in ('ab', 'bc', 'cd', 'da'): bm.faces.new([V[i, p], V[i, q], V[i + 1, q], V[i + 1, p]])
    bm.faces.new([V[0, k] for k in 'dcba']); bm.faces.new([V[n, k] for k in 'abcd']); return obj(bm, m, bevel, seg)


def finish(ao_dist=.35):
    dg = bpy.context.evaluated_depsgraph_get(); bpy.ops.object.select_all(action='DESELECT')
    for o in OBJ:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; o.select_set(True)
    bpy.context.view_layer.objects.active = OBJ[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = o.data
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.003, area_weight=.3); bpy.ops.uv.pack_islands(margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    # same area-weighted normals as process.py so the baked bumps fit
    vn = np.zeros((len(me.vertices), 3)); co = np.array([v.co[:] for v in me.vertices]); T = np.array([p.vertices[:] for p in me.polygons]); fn = np.cross(co[T[:, 1]] - co[T[:, 0]], co[T[:, 2]] - co[T[:, 0]]); [np.add.at(vn, T[:, k], fn) for k in range(3)]; vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set_from_vertices(vn.tolist()); used = {s.material.name for s in o.material_slots}
    bk = sc.render.bake; bk.margin = 8; ims = {}; o.select_set(True)
    def bake(k, typ, sp, noncol, size=TEX):
        im = bpy.data.images.new(k, size, size); im.colorspace_settings.name = 'Non-Color' if noncol else 'sRGB'; sc.cycles.samples = sp
        for n, (m, s) in MATS.items():
            s['im'].image = im; s['nt'].nodes.active = s['im']
            if typ == 'EMIT': s['nt'].links.new(s[k], s['em'].inputs[0]); s['nt'].links.new(s['em'].outputs[0], s['out'].inputs[0])
            else: s['nt'].links.new(s['diff'], s['out'].inputs[0])
        bpy.ops.object.bake(type=typ); im.filepath_raw = os.path.join(W, f'{ID}_{k}.png'); im.file_format = 'PNG'; im.save(); ims[k] = im
    bake('col', 'EMIT', 12, False); bake('orm', 'EMIT', 2, True, TEX // 2); bake('nrm', 'NORMAL', 16, True)
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = ao_dist; bake('ao', 'AO', 32, True, TEX // 2)
    px = np.array(ims['orm'].pixels[:]).reshape(-1, 4); ap = np.array(ims['ao'].pixels[:]).reshape(-1, 4); px[:, 0] = ap[:, 0]; ims['orm'].pixels = px.ravel().tolist(); ims['orm'].save()
    # one plain material for the export
    me.materials.clear(); m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); T_ = {}
    for k in ('col', 'orm', 'nrm'): T_[k] = nt.nodes.new('ShaderNodeTexImage'); T_[k].image = ims[k]
    nt.links.new(T_['col'].outputs[0], b.inputs['Base Color']); s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(T_['orm'].outputs[0], s.inputs[0]); nt.links.new(s.outputs[1], b.inputs['Roughness']); nt.links.new(s.outputs[2], b.inputs['Metallic']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(T_['nrm'].outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); gn = nt.nodes.new('ShaderNodeGroup'); gn.node_tree = g; nt.links.new(s.outputs[0], gn.inputs['Occlusion'])
    me.materials.append(m); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); bpy.ops.export_scene.gltf(filepath=os.path.join(R, 'raw', ID + '.glb'), export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_apply=False); print('CRAFT', ID, 'tris', len(me.polygons), [round(x, 3) for x in o.dimensions], round(time.time() - t0), 's')


# ---------------------------------------------------------------- shared materials
stone = lambda: mat('stone', 0x3d526f, 0x6782a2, 0xb4c8dc, rough=.82, scale=2.2, cells=9, bump=.5, wear=.75, bev=.03)
dstone = lambda: mat('dstone', 0x46454c, 0x6b6a72, 0xa9a8b2, rough=.85, scale=4, cells=13, bump=.45, wear=.6, bev=.02)
iron = lambda: mat('iron', 0x4a4a54, 0x6e6e78, 0xc4c4cc, rough=.42, metal=.9, scale=5, bump=.12, wear=.8, bev=.01)
steel = lambda: mat('steel', 0x8a8e98, 0xb6bac4, 0xf0f2f8, rough=.24, metal=1., scale=6, bump=.04, wear=.3, ao=.5)
gold = lambda: mat('gold', 0xd9982a, 0xf2c14e, 0xffe9a8, rough=.27, metal=1., scale=4, bump=.05, wear=.7, ao=.4, bev=.012)


def spring():
    S = dstone(); n = 4
    for i in range(n): wedge(.27, .42, 0, .2, 2 * pi * i / n + .035 + .5, 2 * pi * (i + 1) / n - .035 + .5, S, n=7, bevel=.022, jit=.006)
    lathe([(0, .165), (.285, .165), (.285, .02), (0, .02)], S, 24); lathe([(0, .205), (.17, .205), (.2, .185), (.2, .1), (0, .1)], iron(), 24)
    N = 124; turns = 6.5; z0, z1, wr = .238, .762, .027; hz = lambda f: z0 + (z1 - z0) * (min(1, max(0, (f - .07) / .86)))            # flat first and last turn
    tube([(.135 * math.cos(2 * pi * turns * i / N), .135 * math.sin(2 * pi * turns * i / N), hz(i / N)) for i in range(N + 1)], wr, steel(), 8)
    P = mat('cushion', 0xe8588f, 0xf47fae, 0xffc4da, rough=.5, scale=2, bump=.05, wear=.35, ao=.4, bev=.03); lathe([(0, .8), (.33, .8), (.385, .815), (.405, .85), (.405, 1.04), (.39, 1.08), (.34, 1.105), (.2, 1.122), (0, 1.126)], P, 32)
    lathe([(.395, .868), (.43, .872), (.446, .89), (.446, .985), (.43, 1.003), (.395, 1.007)], gold(), 32)
    A = mat('arrow', 0xf4f2ee, 0xffffff, 0xffffff, rough=.4, bump=0, wear=0, ao=.3); bm = bmesh.new(); pts = [(0, .25), (.2, .03), (.085, .03), (.085, -.2), (-.085, -.2), (-.085, .03), (-.2, .03)]; f = bm.faces.new([bm.verts.new((x, y, 1.105)) for x, y in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); [setattr(v.co, 'z', 1.15) for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]; obj(bm, A, .008)


def vent():
    S, I, n = stone(), iron(), 10; h = .36; ro = 1.15
    for i in range(n):
        a0, a1 = 2 * pi * i / n + .022, 2 * pi * (i + 1) / n - .022; q = ro - random.uniform(0, .02); wedge(.72, q, 0, h, a0, a1, S, n=3, bevel=.035, jit=.012, top=.03); mid = (a0 + a1) / 2; pts = []
        V = mat('rune', 0x2fc4d6, 0x6ff0f4, 0xc8ffff, rough=.35, scale=6, bump=.02, wear=.2, ao=.25)   # one S-shaped double scroll: each half is the other turned half a circle
        for k in range(27): f = k / 26; th = pi + 2 * pi * 1.55 * (1 - f); r = .016 + .124 * f ** 1.25; pts.append((.14 + r * math.cos(th), r * math.sin(th) * .86))
        L = pts + [(-x, -y) for x, y in pts[::-1][1:]]; rr = q * math.cos((a1 - a0) / 6) + .002
        tube([(rr * math.cos(mid + x / ro), rr * math.sin(mid + x / ro), .165 + z) for x, z in L], .0155, V, 4, flat=lambda p: Vector((p.x, p.y, 0)).normalized())
    lathe([(.66, .26), (.8, .26), (.8, .395), (.785, .41), (.675, .41), (.66, .395)], I, 40)
    for i in range(12):
        an = 2 * pi * i / 12; c, s = math.cos(an), math.sin(an); box(.56, .05, .045, I, .012, loc=(c * .4, s * .4, .355), rot=(0, 0, an)); an += pi / 12; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=7, v_segments=4, radius=.021); obj(bm, I, loc=(.73 * math.cos(an), .73 * math.sin(an), .41))
    lathe([(0, .425), (.1, .425), (.145, .4), (.15, .32), (0, .32)], I, 20)
    D = mat('dark', 0x0b0f16, 0x141b26, 0x1c2634, rough=1, bump=0, wear=0, ao=.8); lathe([(0, .06), (.7, .06), (.7, .3), (.745, .3), (.745, .02), (0, .02)], D, 28)


globals()[ID](); finish()
