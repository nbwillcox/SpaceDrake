"""blender -b --python craft.py -- id [tex]     exact hard-surface props built and baked in Blender -> raw/<id>.glb  (metres, Blender z up, front = -y)"""
import bpy, bmesh, sys, os, math, random, time, json, numpy as np
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; ID = a[0]; TEX = int(a[1]) if len(a) > 1 else 1024
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = os.path.join(R, 'craft'); os.makedirs(W, exist_ok=True); t0 = time.time(); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6; sc.cycles.use_denoising = False
MATS = {}; OBJ = []; pi = math.pi; PARTS = ['main']; EX = {}   # moving parts are baked 10 m apart and put back together by process.py


def srgb(h): c = [(h >> s & 255) / 255 for s in (16, 8, 0)]; return [x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]


def mat(name, dark, light, edge, rough=.7, metal=0., scale=3., cells=0., bump=.25, wear=.6, ao=.55, bev=.018, streak=0., crack=None):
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
    at = N('ShaderNodeAttribute', attribute_name='gc'); co = at.outputs['Vector']      # own coordinates per piece, long side = z, so wood grain follows every beam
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
    if crack:                                                   # (scale, width, dark colour, bright colour): glowing veins between plates
        cv = N('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); cv.inputs['Scale'].default_value = crack[0]; L(co, cv.inputs['Vector']); wm = N('ShaderNodeMath', operation='MULTIPLY'); L(rng(cv.outputs[0], crack[1], crack[1] * .35), wm.inputs[0]); L(rng(n1.outputs[0], .42, .56), wm.inputs[1]); col = mix(wm.outputs[0], col, mix(rng(cv.outputs[0], crack[1] * .6, 0), srgb(crack[2]), srgb(crack[3])))
    ro = N('ShaderNodeCombineColor'); ro.inputs[0].default_value = 1; L(rng(n2.outputs[0], .3, .7, max(.05, rough - .09), min(1, rough + .09)), ro.inputs[1]); ro.inputs[2].default_value = metal
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .012; L(h, bp.inputs['Height']); L(bv.outputs[0], bp.inputs['Normal'])
    df = N('ShaderNodeBsdfDiffuse'); L(bp.outputs[0], df.inputs['Normal']); em = N('ShaderNodeEmission'); im = N('ShaderNodeTexImage'); out = N('ShaderNodeOutputMaterial'); nt.nodes.active = im
    MATS[name] = (m, dict(nt=nt, col=col, orm=ro.outputs[0], diff=df.outputs[0], em=em, im=im, out=out)); return m


def obj(bm, m, bevel=0., seg=1, loc=(0, 0, 0), rot=(0, 0, 0)):
    me = bpy.data.meshes.new('o'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); me.materials.append(m); o.location = loc; o.rotation_euler = rot; o['pi'] = len(PARTS) - 1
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
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; o.select_set(True); q = np.array([v.co[:] for v in me.vertices]); e = np.ptp(q, axis=0); k = int(np.argmax(e)); q = q[:, [(k + 1) % 3, (k + 2) % 3, k]] + [random.uniform(-9, 9) for _ in range(3)]
        at = me.attributes.new('gc', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', q.astype(np.float32).ravel()); o.location.x += 10 * o['pi']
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
    me.materials.append(m); me.polygons.foreach_set('material_index', [0] * len(me.polygons)); bpy.ops.export_scene.gltf(filepath=os.path.join(R, 'raw', ID + '.glb'), export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_apply=False); json.dump(dict(parts=PARTS, extras=EX), open(os.path.join(W, ID + '.json'), 'w')); print('CRAFT', ID, 'tris', len(me.polygons), [round(x, 3) for x in o.dimensions], round(time.time() - t0), 's')


# ---------------------------------------------------------------- shared materials
stone = lambda: mat('stone', 0x3d526f, 0x6782a2, 0xb4c8dc, rough=.82, scale=2.2, cells=9, bump=.5, wear=.75, bev=.03)
dstone = lambda: mat('dstone', 0x46454c, 0x6b6a72, 0xa9a8b2, rough=.85, scale=4, cells=13, bump=.45, wear=.6, bev=.02)
iron = lambda: mat('iron', 0x4a4a54, 0x6e6e78, 0xc4c4cc, rough=.42, metal=.9, scale=5, bump=.12, wear=.8, bev=.01)
steel = lambda: mat('steel', 0x8a8e98, 0xb6bac4, 0xf0f2f8, rough=.24, metal=1., scale=6, bump=.04, wear=.3, ao=.5)
gold = lambda: mat('gold', 0xd9982a, 0xf2c14e, 0xffe9a8, rough=.27, metal=1., scale=4, bump=.05, wear=.7, ao=.4, bev=.012)

bsteel = lambda: mat('bsteel', 0x5a6e90, 0x8298bc, 0xd4e2f6, rough=.42, metal=.8, scale=3, bump=.14, wear=.85, bev=.016)
dsteel = lambda: mat('dsteel', 0x40495f, 0x606d88, 0xb4c2da, rough=.48, metal=.8, scale=4, bump=.16, wear=.75, bev=.014)
wood = lambda: mat('wood', 0x6b3f20, 0xa46c3c, 0xe6b87e, rough=.8, scale=7, bump=.55, wear=.75, ao=.6, bev=.022, streak=.1)
rope = lambda: mat('rope', 0xa8824a, 0xdcbc7e, 0xf6e6b8, rough=.95, scale=26, bump=.5, wear=.3, ao=.6)
cyan = lambda: mat('cyan', 0x22c8e6, 0x62eeff, 0xd8ffff, rough=.3, scale=5, bump=0, wear=.1, ao=.12)


def part(name): PARTS.append(name)
def poly(pts, th, m, bevel=0., loc=(0, 0, 0), rot=(pi / 2, 0, 0), seg=1):
    """flat shape in x,y pushed out by th; the default turn makes it face the front"""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, -th / 2)) for x, y in pts]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); [setattr(v.co, 'z', th / 2) for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]; return obj(bm, m, bevel, seg, loc=loc, rot=rot)
def chev(k, loc, rot=(pi / 2, 0, 0), th=.03):
    for dy in (.17, -.17): poly([(-.5 * k, (.3 + dy) * k), (0, (-.02 + dy) * k), (.5 * k, (.3 + dy) * k), (.5 * k, (.08 + dy) * k), (0, (-.24 + dy) * k), (-.5 * k, (.08 + dy) * k)], th, cyan(), .006, loc, rot)
def beam(p0, p1, w, d, m, bevel=.02, jit=0.):
    a, b = Vector(p0), Vector(p1); q = (b - a).to_track_quat('Z', 'Y'); return box(w, d, (b - a).length, m, bevel, loc=(a + b) / 2, rot=q.to_euler(), jit=jit)
def cyl(p0, p1, r, m, n=16, bevel=.01, r1=None):
    a, b = Vector(p0), Vector(p1); L = (b - a).length; return lathe([(0, 0), (r, 0), (r if r1 is None else r1, L), (0, L)], m, n, bevel, loc=a, rot=(b - a).to_track_quat('Z', 'Y').to_euler())
def rivet(p, d, r=.03, m=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=7, radius1=r, radius2=r * .55, depth=r * .8); return obj(bm, m or bsteel(), 0, loc=Vector(p) + Vector(d).normalized() * r * .3, rot=Vector(d).to_track_quat('Z', 'Y').to_euler())
def wrap(c, R, r, n, axis='z', sq=None, m=None):
    """n turns of rope round a post; sq = (half x, half y) for square posts"""
    for i in range(n):
        o = (i - (n - 1) / 2) * r * 1.9; P = []
        for j in range(16):
            t = 2 * pi * j / 16; x, y = R * math.cos(t), R * math.sin(t)
            if sq: k = 1 / (abs(math.cos(t)) ** 5 + abs(math.sin(t)) ** 5) ** .2; x, y = sq[0] * math.cos(t) * k, sq[1] * math.sin(t) * k
            P.append(Vector(c) + Vector({'z': (x, y, o), 'x': (o, x, y), 'y': (x, o, y)}[axis]))
        tube(P, r, m or rope(), 6, closed=True)
def ring(r0, r1, z0, z1, m, n=32, b=.01, **k): return lathe([(r0, z0), (r1, z0), (r1, z1), (r0, z1)], m, n, b, **k)
UPR = (pi / 2, 0, 0)


def part_gear():
    G = gold(); n = 12; prof = []
    for i in range(n):
        for f, r in ((-.3, .295), (-.17, .372), (.17, .372), (.3, .295)): a_ = 2 * pi * (i + f) / n; prof.append((r * math.cos(a_), r * math.sin(a_)))
    bm = bmesh.new(); th = .055; V = [[bm.verts.new((x * (1 if k < 2 else .17 / math.hypot(x, y)), y * (1 if k < 2 else .17 / math.hypot(x, y)), (-th, th, th, -th)[k])) for x, y in prof] for k in range(4)]; N = len(prof)
    for A, B in ((0, 1), (1, 2), (2, 3), (3, 0)):
        for i in range(N): j = (i + 1) % N; bm.faces.new([V[A][i], V[A][j], V[B][j], V[B][i]])
    obj(bm, G, .012, loc=(0, 0, .375), rot=UPR)
    for s in (1, -1):
        r_ = UPR if s > 0 else (-pi / 2, 0, 0); ring(.165, .205, .05, .078, G, 28, .008, loc=(0, 0, .375), rot=r_); ring(.262, .284, .05, .068, G, 32, .006, loc=(0, 0, .375), rot=r_)
        for i in range(6): a_ = 2 * pi * (i + .5) / 6; rivet((.234 * math.cos(a_), -s * .056, .375 + .234 * math.sin(a_)), (0, -s, 0), .02, steel())


def cage():
    S, D = bsteel(), dsteel(); lathe([(0, 0), (.68, 0), (.7, .03), (.7, .13), (.67, .16), (0, .16)], D, 32); ring(.6, .665, .15, .2, S, 32); ring(.55, .665, 1.7, 1.77, S, 32); ring(.54, .7, 1.76, 1.88, D, 32, .012)
    for i in range(14):
        a_ = 2 * pi * i / 14; c, s = math.cos(a_), math.sin(a_); cyl((.605 * c, .605 * s, .15), (.605 * c, .605 * s, 1.75), .028, S, 8, 0); rivet((.7 * c, .7 * s, .08), (c, s, 0), .026, S); rivet((.7 * c, .7 * s, 1.82), (c, s, 0), .026, S)
    ring(.575, .64, .92, .97, S, 32); lathe([(.66, 1.86), (.6, 2.0), (.46, 2.14), (.26, 2.235), (.1, 2.27), (0, 2.27), (0, 2.2), (.24, 2.17), (.43, 2.08), (.56, 1.95), (.6, 1.86)][:5] + [(0, 2.28)], D, 28)
    for i in range(7): a_ = 2 * pi * i / 7; tube([(r * math.cos(a_), r * math.sin(a_), z + .006) for r, z in ((.665, 1.87), (.605, 2.0), (.465, 2.14), (.265, 2.235), (.09, 2.275))], .02, S, 6); [rivet((r * math.cos(a_ + .22), r * math.sin(a_ + .22), z), (math.cos(a_), math.sin(a_), 1.2), .02, S) for r, z in ((.64, 1.92), (.54, 2.07))]
    cyl((0, 0, 2.24), (0, 0, 2.33), .085, S, 14); tube([(.085 * math.cos(2 * pi * i / 18), 0, 2.405 + .085 * math.sin(2 * pi * i / 18)) for i in range(18)], .022, S, 8, closed=True)


def lever():
    PARTS[0] = 'base'; S, D = bsteel(), dsteel(); EX['pivot'] = .56; box(1.0, .8, .1, D, .025, loc=(0, 0, .05)); box(.82, .64, .07, S, .02, loc=(0, 0, .13)); box(.6, .5, .36, S, .035, loc=(0, 0, .33))
    for x in (-.43, .43): [rivet((x, y, .1), (0, 0, 1), .038, S) for y in (-.33, .33)]
    for x in (-.29, .29): box(.07, .54, .4, D, .014, loc=(x, 0, .33))
    for y in (-.255, .255): chev(.26, (0, y, .335), UPR if y < 0 else (pi / 2, 0, pi)); [rivet((x, y * 1.06, z), (0, y, 0), .02, S) for x in (-.29, .29) for z in (.2, .46)]
    for y in (-.155, .155): lathe([(0, -.035), (.21, -.035), (.21, .035), (0, .035)], D, 24, .012, loc=(0, y, .56), rot=UPR); ring(.12, .16, .03, .055, S, 20, .006, loc=(0, y, .56), rot=UPR if y < 0 else (-pi / 2, 0, 0))
    cyl((0, -.24, .56), (0, .24, .56), .065, steel(), 14)
    part('arm'); cyl((0, -.105, .56), (0, .105, .56), .15, S, 20, .014); beam((0, 0, .6), (0, 0, 1.58), .13, .11, S, .018); [box(.17, .15, .06, D, .012, loc=(0, 0, z)) for z in (.78, 1.18)]; cyl((0, 0, 1.52), (0, 0, 1.62), .12, D, 16, .012, .09)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=12, radius=.155); obj(bm, cyan(), loc=(0, 0, 1.745))


def vane():
    PARTS[0] = 'base'; S, D = bsteel(), dsteel(); EX['pivot'] = 2.2; lathe([(0, 0), (.66, 0), (.66, .1), (.6, .15), (.42, .17), (.36, .22), (.3, .5), (.2, .58), (0, .58)], D, 28, .008); [rivet((.52 * math.cos(2 * pi * i / 8), .52 * math.sin(2 * pi * i / 8), .155), (0, 0, 1), .04, S) for i in range(8)]
    ring(.3, .39, .24, .32, S, 24); lathe([(.12, .5), (.1, .9), (.075, 1.3), (.075, 2.12), (0, 2.12), (0, .5)][:4] + [(0, 2.12), (0, .5)], S, 14)
    for z in (.72, 1.5): ring(.07, .125, z, z + .08, D, 18)
    for i in range(4): a_ = i * pi / 2; chev(.2, (.335 * math.sin(a_), -.335 * math.cos(a_), .42), (pi / 2 - .22, 0, a_), .03)
    ring(.05, .13, 2.08, 2.17, D, 18)
    part('arm'); cyl((0, 0, 2.17), (0, 0, 2.78), .1, D, 16, .012); ring(.09, .14, 2.24, 2.3, S, 18); poly([(-1.15, .075), (.85, .075), (.85, .3), (1.5, 0), (.85, -.3), (.85, -.075), (-1.15, -.075)], .1, S, .018, (0, 0, 2.5))
    poly([(-1.5, .36), (-.95, .36), (-.68, .07), (-.68, -.07), (-.95, -.36), (-1.5, -.36), (-1.28, 0)], .085, D, .016, (0, 0, 2.5))
    for s in (1, -1): poly([(.94, .15), (1.28, 0), (.94, -.15)], .02, cyan(), .004, (0, -s * .055, 2.5)); [poly([(x, .24), (x + .2, 0), (x, -.24), (x - .1, -.24), (x + .1, 0), (x - .1, .24)], .02, cyan(), .004, (0, -s * .048, 2.5)) for x in (-1.2,)]; [rivet((x, -s * .05, 2.5), (0, -s, 0), .026, D) for x in (-.5, -.25, .3, .6)]
    lathe([(0, 2.76), (.07, 2.78), (.05, 2.86), (.04, 2.94), (0, 2.94)], S, 14); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=.13); obj(bm, gold(), loc=(0, 0, 3.07))


def mirror():
    PARTS[0] = 'base'; S, D = bsteel(), dsteel(); EX['pivot'] = .9; lathe([(0, 0), (.62, 0), (.62, .1), (.56, .15), (.38, .17), (.3, .24), (.2, .5), (.13, .6), (.12, .86), (0, .86)], D, 28, .008); [rivet((.48 * math.cos(2 * pi * i / 8), .48 * math.sin(2 * pi * i / 8), .16), (0, 0, 1), .038, S) for i in range(8)]; ring(.11, .17, .72, .8, S, 18)
    part('arm'); cyl((0, 0, .85), (0, 0, 1.0), .16, S, 18); box(.5, .16, .14, D, .02, loc=(0, 0, 1.03)); c, h = 1.9, .8
    for z in (-1, 1): box(1.6, .2, .17, S, .025, loc=(0, 0, c + z * (h - .085)))
    for x in (-1, 1): box(.17, .19, 1.3, S, .025, loc=(x * (h - .085), 0, c))
    for x in (-1, 1): [(box(.3, .235, .3, D, .02, loc=(x * (h - .12), 0, c + z * (h - .12))), [rivet((x * (h - .12) + i * .08, y, c + z * (h - .12) + i * z * x * -.08), (0, y, 0), .028, S) for i in (-1, 1) for y in (-.118, .118)]) for z in (-1, 1)]
    box(1.32, .06, 1.32, D, .01, loc=(0, .05, c)); M = mat('silver', 0xcfe2f4, 0xffffff, 0xffffff, rough=.1, metal=1., scale=1.2, bump=0, wear=0, ao=.25); box(1.28, .05, 1.28, M, .035, loc=(0, -.03, c)); chev(.3, (0, .085, c), (pi / 2, 0, pi), .03)


def bellframe():
    S, D = bsteel(), dsteel()
    for x in (-1.06, 1.06):
        s = 1 if x > 0 else -1; box(.56, .72, .12, D, .025, loc=(x, 0, .06)); box(.44, .54, .1, S, .02, loc=(x, 0, .16)); [rivet((x + i * .21, j * .28, .12), (0, 0, 1), .034, S) for i in (-1, 1) for j in (-1, 1)]
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: k = .5 - v.co.z; v.co = Vector((v.co.x * (.24 + .09 * k), v.co.y * (.28 + .12 * k), v.co.z * 2.2))
        obj(bm, D, .025, loc=(x, 0, 1.3)); [box(.32, .37, .09, S, .016, loc=(x, 0, z)) for z in (.62, 1.5)]; box(.46, .46, .5, S, .035, loc=(x, 0, 2.52)); [rivet((x + i * .13, y, 2.52 + j * .15), (0, y, 0), .03, D) for i in (-1, 1) for j in (-1, 1) for y in (-.23, .23)]
        beam((x - s * .1, 0, 1.86), (x - s * .5, 0, 2.4), .13, .16, S, .018); lathe([(0, 2.76), (.12, 2.76), (.1, 2.8), (0, 2.8)], gold(), 16)
    box(2.0, .3, .3, D, .03, loc=(0, 0, 2.54)); box(2.0, .36, .06, S, .014, loc=(0, 0, 2.7)); box(.42, .38, .42, S, .03, loc=(0, 0, 2.54)); chev(.24, (0, -.2, 2.54)); chev(.24, (0, .2, 2.54), (pi / 2, 0, pi)); cyl((0, 0, 2.28), (0, 0, 2.4), .09, D, 14)


def catapultbase():
    PARTS[0] = 'base'; B, S, D, Z = wood(), bsteel(), dsteel(), 2.3; EX['pivot'] = Z
    for y in (-.8, .8):
        s = 1 if y > 0 else -1; beam((-2.3, y, .66), (2.3, y, .66), .3, .3, B, .03, .012); beam((.6, y, .7), (.6, y, 2.62), .34, .26, B, .03, .01); beam((-.95, y, .74), (.5, y, 2.12), .22, .2, B, .025, .008); beam((2.1, y, .74), (.7, y, 2.12), .22, .2, B, .025, .008); box(.46, .33, .44, D, .02, loc=(.6, y, Z)); ring(.1, .19, 0, .06, S, 20, .01, loc=(.6, y + s * .16, Z), rot=(-s * pi / 2, 0, 0)); [rivet((.6 + i * .17, y + s * .165, Z + j * .16), (0, s, 0), .03, S) for i in (-1, 1) for j in (-1, 1)]
        for x in (-.95, 2.1, .6): wrap((x if x == .6 else x + (.1 if x < 0 else -.1), y, .78 if x == .6 else .72), .2, .032, 3, 'x', (.19, .22))
        for x in (-1.65, 1.65):
            yy = y + s * .42; q = lambda a0, a1, m, r, n=24, b=.014: lathe([(0, a0), (r, a0), (r, a1), (0, a1)], m, n, b, loc=(x, yy, .56), rot=(-s * pi / 2, 0, 0)); q(-.08, .08, B, .5); ring(.47, .56, -.1, .1, D, 28, .014, loc=(x, yy, .56), rot=UPR); q(-.13, .14, S, .15, 16); q(.13, .19, gold(), .07, 12)
            for i in range(6): a_ = pi * i / 3 + .3; c, z = math.cos(a_), math.sin(a_); beam((x + .13 * c, yy + s * .085, .56 + .13 * z), (x + .47 * c, yy + s * .085, .56 + .47 * z), .09, .04, D, .008); rivet((x + .36 * c, yy + s * .108, .56 + .36 * z), (0, s, 0), .022, S)
    for x in (-2.1, -.1, 2.05): beam((x, -.98, .66), (x, .98, .66), .26, .26, B, .03, .01)
    for i in range(6): beam((-1.85 + i * .29, -.7, .84), (-1.85 + i * .29, .7, .84), .26, .07, B, .014, .012)
    for x in (-1.65, 1.65): cyl((x, -1.25, .56), (x, 1.25, .56), .075, D, 12)
    beam((-.62, -.9, 1.06), (-.62, .9, 1.06), .2, .2, B, .025, .01); cyl((.6, -1.0, Z), (.6, 1.0, Z), .095, S, 16)
    part('arm'); beam((-3.35, 0, 0), (1.05, 0, 0), .3, .34, B, .04, .01); cyl((0, -.42, 0), (0, .42, 0), .15, D, 18); [box(.16, .4, .37, D, .014, loc=(x, 0, 0)) for x in (-3.0, -2.1, -1.1, -.3, .3)]; [rivet((x, y, 0), (0, y, 0), .03, S) for x in (-3.0, -2.1, -1.1) for y in (-.2, .2)]; [wrap((x, 0, 0), .2, .035, 4, 'x', (.18, .195)) for x in (-1.6, -2.55)]
    lathe([(0, -.2), (.4, -.2), (.6, .12), (.64, .24), (.57, .24), (.5, .12), (.33, -.08), (0, -.1)], D, 24, .01, loc=(-3.65, 0, .1)); ring(.58, .68, .28, .36, S, 24, .012, loc=(-3.65, 0, 0))
    box(.95, 1.0, .85, D, .05, loc=(.95, 0, -.12)); [box(.12, 1.06, .91, S, .016, loc=(.95 + x, 0, -.12)) for x in (-.27, .27)]; [rivet((.95 + x, y, -.12 + z), (0, y, 0), .034, D) for x in (-.27, .27) for z in (-.3, 0, .3) for y in (-.53, .53)]



def waterwheel():
    B, D, S, C = wood(), dsteel(), bsteel(), 5.0; F = (-pi / 2, 0, 0); at_ = lambda r, a_, y=0: (r * math.cos(a_), y, C + r * math.sin(a_))
    for y in (-.82, .82):
        n = 12
        for i in range(n): a0 = 2 * pi * i / n; wedge(3.85, 4.5, -.13, .13, a0 + .006, a0 + 2 * pi / n - .006, B, n=3, bevel=.03, jit=.008).matrix_world = Matrix.Translation((0, y, C)) @ Matrix.Rotation(pi / 2, 4, 'X')
        s = 1 if y > 0 else -1; ring(4.42, 4.53, -.16, .16, D, 48, .012, loc=(0, y, C), rot=UPR)
        for i in range(n): a_ = 2 * pi * i / n; beam(at_(3.9, a_ - .06, y + s * .14), at_(3.9, a_ + .06, y + s * .14), .5, .05, D, .01) if 0 else box(.5, .05, .34, D, .012, loc=at_(4.17, a_, y + s * .14), rot=(0, -a_, 0)); [rivet(at_(4.17, a_ + q, y + s * .165), (0, s, 0), .05, S) for q in (-.028, .028)]
        for i in range(8): a_ = 2 * pi * (i + .5) / 8; beam(at_(.55, a_, y * .82), at_(3.98, a_, y * .97), .34, .24, B, .03, .012)
    ring(3.92, 4.02, -.72, .72, B, 36, 0, loc=(0, 0, C), rot=UPR)
    for i in range(20): a_ = 2 * pi * i / 20; box(.98, 1.92, .1, B, .018, loc=at_(4.5, a_), rot=(0, -a_ - .22, 0), jit=.01)
    lathe([(0, -1.05), (.72, -1.05), (.8, -.9), (.8, .9), (.72, 1.05), (0, 1.05)], B, 20, .03, loc=(0, 0, C), rot=UPR)
    for y in (-.95, 0, .95): ring(.76, .86, y - .1, y + .1, D, 24, .014, loc=(0, 0, C), rot=UPR)
    for s in (1, -1): cyl((0, s * 1.0, C), (0, s * 1.22, C), .34, S, 18, .02); cyl((0, s * 1.2, C), (0, s * 1.3, C), .16, gold(), 14, .014)


def flightring():
    G, C = gold(), 4.94; EX['r'] = 4.3; E = mat('enamel', 0x0b767e, 0x17a49c, 0x7fe0d0, rough=.22, metal=.2, scale=2.5, bump=.04, wear=.5, ao=.4, bev=.03); RU = mat('ruby', 0xc01838, 0xf0405c, 0xffb0b8, rough=.12, scale=2, bump=0, wear=.2, ao=.2)
    lathe([(3.62, -.22), (3.86, -.34), (4.14, -.22), (4.14, .22), (3.86, .34), (3.62, .22)], E, 44, loc=(0, 0, C), rot=UPR); lathe([(3.48, -.3), (3.57, -.38), (3.68, -.3), (3.68, .3), (3.57, .38), (3.48, .3)], G, 44, loc=(0, 0, C), rot=UPR); lathe([(4.08, -.24), (4.2, -.3), (4.3, -.18), (4.3, .18), (4.2, .3), (4.08, .24)], G, 44, loc=(0, 0, C), rot=UPR)
    for i in range(12):
        a_ = 2 * pi * i / 12 + pi / 2; big = i % 3 == 0; k = 1.6 if big else .95; c, z = math.cos(a_), math.sin(a_)
        for s in (1, -1):
            o = dict(loc=(3.88 * c, s * .3, C + 3.88 * z), rot=(-s * pi / 2, 0, 0)); lathe([(.13 * k, 0), (.215 * k, 0), (.19 * k, .11 * k), (.14 * k, .11 * k)], G, 12, **o); lathe([(0, .19 * k), (.09 * k, .165 * k), (.15 * k, .08 * k), (0, .08 * k)], RU if big else cyan(), 10, **o)
        for q in ((-.17, 0, .17) if big else (0,)):                # leaf crests on the outer rim
            h = (.64 if q == 0 else .4) if big else .3; w = .17 if big else .13; t = a_ + q; poly([(-w, 0), (-w * .8, h * .4), (0, h), (w * .8, h * .4), (w, 0)], .12, G, .03, (4.26 * math.cos(t), 0, C + 4.26 * math.sin(t)), (pi / 2, pi / 2 - t, 0))



def awningpad():
    B = wood(); RED = mat('red', 0xc8283a, 0xe8505a, 0xffa8a0, rough=.85, scale=5, bump=.12, wear=.35, ao=.45, bev=.02); CR = mat('cream', 0xf0dfba, 0xfff4da, 0xffffff, rough=.88, scale=5, bump=.12, wear=.2, ao=.45, bev=.02); n, H = 8, 1.13; w = 2 * H / n; zf = lambda x, y: 1.03 - .085 * (1 - (x / H) ** 2) * (1 - (y / H) ** 2)
    for i in range(n):                                          # stretched cloth: one strip per stripe, sagging to the middle
        bm = bmesh.new(); K = 10; V = {}
        for a_ in range(3):
            for b_ in range(K + 1):
                x, y = -H + w * (i + a_ / 2), -H + 2 * H * b_ / K; z = zf(x, y) + (.012 if a_ == 1 else 0)
                for q in (0, 1): V[a_, b_, q] = bm.verts.new((x, y, z - .03 * q))
        for a_ in range(2):
            for b_ in range(K):
                bm.faces.new([V[a_, b_, 0], V[a_ + 1, b_, 0], V[a_ + 1, b_ + 1, 0], V[a_, b_ + 1, 0]]); bm.faces.new([V[a_, b_ + 1, 1], V[a_ + 1, b_ + 1, 1], V[a_ + 1, b_, 1], V[a_, b_, 1]])
        obj(bm, CR if i % 2 else RED)
        flap = [(-w / 2, 0)] + [(-w / 2 * math.cos(pi * k / 7), -.13 - .1 * math.sin(pi * k / 7)) for k in range(8)] + [(w / 2, 0)]; c = -H + w * (i + .5)
        for s_ in (1, -1): poly(flap, .025, CR if i % 2 else RED, 0, (c, s_ * (H + .012), 1.035), (pi / 2 + s_ * .12, 0, 0)); poly(flap, .025, RED if i % 2 else CR, 0, (s_ * (H + .012), c, 1.035), (pi / 2, s_ * -.12 if 0 else 0, pi / 2))
    for x in (-1.04, 1.04):
        for y in (-1.04, 1.04): cyl((x, y, 0), (x, y, 1.04), .062, B, 12, .01); cyl((x, y, 0), (x, y, .07), .1, dsteel(), 14, .012); lathe([(0, 1.03), (.075, 1.04), (.085, 1.085), (.05, 1.14), (0, 1.15)], gold(), 14, loc=(x, y, 0)); wrap((x, y, .72), .07, .016, 3)
    for s_ in (1, -1): beam((-1.04, s_ * 1.06, .97), (1.04, s_ * 1.06, .97), .07, .07, B, .012); beam((s_ * 1.06, -1.04, .97), (s_ * 1.06, 1.04, .97), .07, .07, B, .012); [beam((x, s_ * 1.04, .5), (x - (.42 if x > 0 else -.42), s_ * 1.04, .94), .05, .05, B, .01) for x in (-1.04, 1.04)]


def spikes():
    S, D = bsteel(), dsteel(); HOT = mat('hot', 0xff7a1a, 0xffb648, 0xfff0b8, rough=.4, scale=8, bump=0, wear=.2, ao=.05); box(1.56, 1.56, .07, D, .02, loc=(0, 0, .035))
    for s_ in (1, -1): box(1.6, .14, .12, S, .02, loc=(0, s_ * .73, .06)); box(.14, 1.32, .12, S, .02, loc=(s_ * .73, 0, .06)); [rivet((s_ * .73, q * .73, .12), (0, 0, 1), .035, D) for q in (1, -1)]; [rivet((q, s_ * .73, .12), (0, 0, 1), .022, D) for q in (-.4, 0, .4)]
    for i in range(4):
        for j in range(4):
            x, y = -.48 + i * .32, -.48 + j * .32; h = .5 + .06 * ((i + j) % 2); lathe([(0, .06), (.12, .06), (.105, .11), (.078, .115), (.03, h * .66), (0, h * .66)], S, 10, loc=(x, y, 0)); lathe([(0, h * .64), (.0315, h * .64), (.0315, h * .66), (0, h)], HOT, 10, loc=(x, y, 0))



sawn = lambda: mat('sawn', 0xcf9c5e, 0xefc88c, 0xfff0cc, rough=.85, scale=7, bump=.35, wear=.3, ao=.45)
def log(p0, p1, r, n=12, ends=True, jit=.0):
    """round timber with pale sawn ends"""
    a, b = Vector(p0), Vector(p1); d = (b - a).normalized(); cyl(a, b, r, wood(), n, .02, r * random.uniform(.93, 1.0) if jit else None)
    if ends: [lathe([(0, 0), (r * .8, 0), (r * .8, .014), (0, .014)], sawn(), n, loc=q, rot=(d * s_).to_track_quat('Z', 'Y').to_euler()) for q, s_ in ((b, 1), (a, -1))]


def logdam():
    r = .225
    for k in range(6): z = r + k * .41; o = random.uniform(-.05, .05); log((-1.68 + o, .13 * (-1) ** k, z), (1.68 + o + random.uniform(-.06, .06), .13 * (-1) ** k, z), r * (1 - .02 * (k % 3)), 12, True, 1)
    for x in (-1.12, 1.12):
        for y in (-.47, .47): cyl((x, y, 0), (x + random.uniform(-.03, .03), y, 2.5), .125, wood(), 10, .012); lathe([(0, 2.49), (.125, 2.49), (.03, 2.82), (0, 2.84)], sawn(), 10, loc=(x, y, 0))
        for z in (.42, 1.25, 2.08): wrap((x, 0, z), .3, .035, 2, 'z', (.17, .63))
    for y in (-.5, .5): s_ = 1 if y > 0 else -1; tube([(-1.12 + 2.24 * t * 1. , y + s_ * .1, (2.02 - 1.55 * t) if s_ < 0 else (.47 + 1.55 * t)) for t in (0, .25, .5, .75, 1)], .035, rope(), 6)


def metaldoor():
    S, D, w, h = bsteel(), dsteel(), 1.5, 3.3; box(2.5, .24, 2.9, S, .02, loc=(0, 0, 1.65))
    for x in (-1, 1): box(.36, .5, h, D, .035, loc=(x * (w - .18), 0, h / 2)); [box(.44, .56, .3, S, .03, loc=(x * (w - .18), 0, z)) for z in (.17, 1.65, 3.13)]
    for z in (.2, 3.1): box(2.5, .42, .34, D, .03, loc=(0, 0, z))
    for z in (.82, 2.5): box(2.36, .36, .22, D, .02, loc=(0, 0, z)); [rivet((x, y, z), (0, y, 0), .045, S) for x in (-1.0, -.5, 0, .5, 1.0) for y in (-.18, .18)]
    for y in (-1, 1):
        [rivet((x * (w - .18), y * .28, z), (0, y, 0), .05, D) for x in (-1, 1) for z in (.17, 1.65, 3.13)]; [rivet((x, y * .21, z), (0, y, 0), .04, S) for x in (-.9, -.45, 0, .45, .9) for z in (.2, 3.1)]
        lathe([(0, 0), (.62, 0), (.62, .05), (.56, .07), (0, .07)], D, 32, .008, loc=(0, y * .115, 1.66), rot=(-y * pi / 2, 0, 0)); ring(.56, .66, .04, .1, S, 32, .01, loc=(0, y * .115, 1.66), rot=(-y * pi / 2, 0, 0)); chev(.72, (0, y * .2, 1.68), UPR if y < 0 else (pi / 2, 0, pi), .05)


def fence():
    for x in (-.72, .72): log((x, 0, 0), (x, 0, 1.12), .13, 12, True); [wrap((x, 0, z), .145, .022, 3) for z in (.38, .82)]
    for z in (.38, .82): log((-.84, 0, z), (.84, 0, z), .068, 9, True)


def crackedwall():
    M = [mat('wb1', 0x77594a, 0x9c7a64, 0xd8c0a8, rough=.88, scale=3, cells=5, bump=.5, wear=.7, bev=.03), mat('wb2', 0x68625e, 0x8c847e, 0xc8c2ba, rough=.88, scale=3, cells=5, bump=.5, wear=.7, bev=.03), mat('wb3', 0x82503e, 0xa46c54, 0xdcac90, rough=.88, scale=3, cells=5, bump=.5, wear=.7, bev=.03)]; HOT = mat('hot', 0xff5a10, 0xffb040, 0xfff0a0, rough=.6, scale=1.6, bump=.2, wear=0, ao=.12); rows, H = 9, .4
    mid = [.34 * math.sin(k * 1.9) + .16 * math.sin(k * 3.7 + 1) for k in range(rows + 1)]; gap = [.2, .16, .27, .15, .24, .13, .22, .28, .4, .5]
    for k in range(rows):
        z = H * (k + .5); c, g = mid[k], gap[k]; xs = [-2.0] + [-2.0 + (.36 if k % 2 else .72) + .72 * j for j in range(6)] + [2.0]; xs = sorted(x for x in xs if -2.0 <= x <= 2.0)
        for a_, b_ in zip(xs, xs[1:]):
            for l, r_ in (((a_, min(b_, c - g)),) if a_ < c - g else ()) + (((max(a_, c + g), b_),) if b_ > c + g else ()):
                if r_ - l < .12 or (k == rows - 1 and random.random() < .45): continue
                box(r_ - l - .015, random.uniform(1.0, 1.12), H - .015, random.choice(M), .035, loc=((l + r_) / 2, random.uniform(-.02, .02), z + (random.uniform(-.02, .02) if k == rows - 1 else 0)), rot=(0, random.uniform(-.012, .012), random.uniform(-.015, .015)), jit=.018)
        box(g * 2 + .5, .62, H + .02, HOT, 0, loc=(c, 0, z)) if k < rows - 1 else None
    for i in range(12): x = random.uniform(-2.0, 2.0); y = random.choice((-1, 1)) * random.uniform(.68, .95); q = random.uniform(.14, .3); box(q * 1.3, q, q, random.choice(M), .03, loc=(x, y, q * .42), rot=(random.uniform(-.4, .4), random.uniform(-.4, .4), random.uniform(0, 3)), jit=.03)


def part_toy():
    PK, WH, TQ, YE = mat('pink', 0xe8488e, 0xf873ac, 0xffc8de, rough=.3, scale=3, bump=.02, wear=0, ao=.2), mat('white', 0xf0ecec, 0xffffff, 0xffffff, rough=.3, bump=0, wear=0, ao=.2), mat('turq', 0x18a8a8, 0x3fd0c8, 0xb8fff4, rough=.3, bump=0, wear=0, ao=.2), mat('yel', 0xf6b81e, 0xffd84a, 0xfff4b0, rough=.3, bump=0, wear=.2, ao=.2); R0, C = .325, .325; lat = [-90, -62, -52, -34, -24, -10, 10, 24, 34, 52, 62, 90]; ms = [PK, PK, WH, PK, WH, TQ, WH, PK, WH, PK, PK]
    for (a0, a1), m in zip(zip(lat, lat[1:]), ms): K = max(1, round((a1 - a0) / 11)); lathe([(R0 * math.cos(math.radians(a0 + (a1 - a0) * k / K)) if abs(a0 + (a1 - a0) * k / K) < 90 else 0, C + R0 * math.sin(math.radians(a0 + (a1 - a0) * k / K))) for k in range(K + 1)] + [(0, C)], m, 28)
    for s_ in (1, -1):
        o = dict(loc=(0, s_ * .262, C), rot=(-s_ * pi / 2, 0, 0)); lathe([(0, .068), (.1, .062), (.165, .044), (.18, .02), (.18, 0), (0, 0)], PK, 24, **o); st = [((.125 if i % 2 == 0 else .058) * math.sin(pi * i / 5), (.125 if i % 2 == 0 else .058) * math.cos(pi * i / 5)) for i in range(10)]; poly(st, .04, YE, .008, (0, s_ * .325, C), UPR if s_ < 0 else (pi / 2, 0, pi))


def pillow(c, sx, sy, sz, m, rot):
    bm = bmesh.new(); nu, nv = 16, 8; V = []; pw = lambda v, e: math.copysign(abs(v) ** e, v)
    for j in range(1, nv):
        p = -pi / 2 + pi * j / nv; V.append([bm.verts.new((sx * pw(math.cos(p), .6) * pw(math.cos(2 * pi * i / nu), .42), sy * pw(math.cos(p), .6) * pw(math.sin(2 * pi * i / nu), .42), sz * math.sin(p))) for i in range(nu)])
    a_, b_ = bm.verts.new((0, 0, -sz)), bm.verts.new((0, 0, sz))
    for A, B in zip(V, V[1:]): [bm.faces.new([A[i], A[(i + 1) % nu], B[(i + 1) % nu], B[i]]) for i in range(nu)]
    for i in range(nu): bm.faces.new([a_, V[0][(i + 1) % nu], V[0][i]]); bm.faces.new([b_, V[-1][i], V[-1][(i + 1) % nu]])
    obj(bm, m, 0, loc=c, rot=rot)


def nest():
    T1, T2 = mat('twig1', 0x5a3a24, 0x8a5e3a, 0xc89a68, rough=.88, scale=4, bump=.5, wear=.5, bev=.03, streak=.12), mat('twig2', 0x74502e, 0xa87c4a, 0xe0bc84, rough=.88, scale=4, bump=.5, wear=.5, bev=.03, streak=.12); ST = mat('straw', 0xd09a34, 0xf4cc62, 0xfff0a8, rough=.95, scale=6, bump=.7, wear=.3, streak=.2)
    lathe([(0, .5), (2.6, .55), (3.1, .8), (3.45, 1.35), (3.7, 1.7), (4.0, 1.7), (4.2, 1.2), (4.0, .5), (3.4, .05), (0, 0)], T1, 40); lathe([(0, .74), (1.4, .72), (2.5, .74), (2.95, .92), (3.15, 1.2), (3.2, 1.0), (0, .4)], ST, 32)
    for i in range(150):                                        # woven sticks, lying around the bowl at every height
        t = random.random(); th = -1.1 + 3.3 * t; rr = 3.86 + .52 * math.cos(th - .4); z = .92 + .82 * math.sin(th); a0 = random.uniform(0, 2 * pi); sp = random.uniform(.22, .42); tw = random.uniform(-.22, .22); q = [((rr + (.12 if abs(k) == 2 else 0)) * math.cos(a0 + sp * k / 2), (rr + (.12 if abs(k) == 2 else 0)) * math.sin(a0 + sp * k / 2), max(.07, z + tw * k / 2 + random.uniform(-.03, .03))) for k in (-2, -1, 0, 1, 2)]; r0 = random.uniform(.05, .095); tube(q, lambda f, r0=r0: r0 * (1 - .35 * abs(f - .5) * 2), random.choice((T1, T2)), 5)
    for i in range(70): a0 = random.uniform(0, 2 * pi); r = random.uniform(.4, 3.0); d = random.uniform(0, 2 * pi); L = random.uniform(.3, .6); x, y = r * math.cos(a0), r * math.sin(a0); z = .74 + max(0, r - 2.3) * .35; tube([(x, y, z), (x + L * .5 * math.cos(d), y + L * .5 * math.sin(d), z + .1), (x + L * math.cos(d), y + L * math.sin(d), z + .06)], .024, ST, 3)
    for i, (c0, c1) in enumerate(((0xb83a3a, 0xdc5c54), (0x2f8a6a, 0x52b08c), (0x7a4aa8, 0x9c70c8), (0xd88a24, 0xf4b04c), (0x2f7ab0, 0x58a4d4), (0xc8588a, 0xe886ac))):
        a0 = 2 * pi * i / 6 + .35; pillow((2.72 * math.cos(a0), 2.72 * math.sin(a0), 1.32), .72, .6, .24, mat('cush%d' % i, c0, c1, 0xfff0e0, rough=.8, scale=3, bump=.12, wear=.15, ao=.5), (0, -1.0, a0))




def anvilweight():
    S, D = bsteel(), dsteel()
    def frus(w0, d0, w1, d1, z0, z1, m, b=.03):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: t = v.co.z + .5; v.co = Vector((v.co.x * (w0 + (w1 - w0) * t), v.co.y * (d0 + (d1 - d0) * t), z0 + (z1 - z0) * t))
        return obj(bm, m, b, 2)
    frus(1.04, .68, 1.0, .64, 0, .16, D); frus(.92, .56, .52, .36, .15, .34, S); frus(.5, .34, .5, .34, .32, .5, S, .02); frus(.52, .36, .96, .5, .48, .66, S); box(1.0, .52, .24, D, .035, loc=(0, 0, .76)); box(.94, .47, .05, steel(), .018, loc=(0, 0, .885))
    lathe([(0, 0), (.215, 0), (.2, .16), (.15, .36), (.075, .53), (0, .6)], D, 16, .01, loc=(.48, 0, .755), rot=(0, pi / 2, 0)); box(.26, .4, .13, S, .03, loc=(-.6, 0, .81)); [box(.07, .07, .012, D, .004, loc=(x, 0, .912)) for x in (-.36,)]
    [rivet((x, y * .335, .08), (0, y, 0), .04, S) for x in (-.4, 0, .4) for y in (-1, 1)]; [ring(.02, .045, 0, .012, S, 10, 0, loc=(x, y, .16)) for x in (-.43, .43) for y in (-.25, .25)]
    box(.2, .22, .1, D, .02, loc=(0, 0, .95)); [box(.05, .2, .16, S, .014, loc=(x, 0, 1.03)) for x in (-.09, .09)]; cyl((-.13, 0, 1.06), (.13, 0, 1.06), .032, steel(), 10); tube([(0, .175 * math.cos(2 * pi * k / 20), 1.235 + .175 * math.sin(2 * pi * k / 20)) for k in range(20)], .036, S, 8, closed=True)
    chev(.24, (0, -.262, .76), UPR, .02)



def broodpot():
    I = mat('potiron', 0x343a50, 0x525c7a, 0xaab6d4, rough=.45, metal=.7, scale=2.6, cells=0, bump=.22, wear=.85, bev=.03); S, D = bsteel(), dsteel(); MG = mat('magenta', 0xd01ed8, 0xff62f4, 0xffd0ff, rough=.3, scale=4, bump=0, wear=0, ao=.12)
    lathe([(0, .16), (.3, .17), (.5, .27), (.62, .44), (.655, .62), (.62, .8), (.55, .92), (.52, .92), (.55, .8), (0, .74)], I, 36)
    ring(.53, .665, .9, .985, S, 36, .02); lathe([(0, .96), (.66, .96), (.68, .99), (.665, 1.03), (.56, 1.1), (.38, 1.18), (.16, 1.225), (0, 1.23)], I, 36); ring(.6, .69, .975, 1.03, D, 36, .012); [rivet((.645 * math.cos(2 * pi * k / 16), .645 * math.sin(2 * pi * k / 16), 1.032), (.3 * math.cos(2 * pi * k / 16), .3 * math.sin(2 * pi * k / 16), 1), .026, S) for k in range(16)]
    cyl((0, 0, 1.2), (0, 0, 1.3), .07, D, 14); lathe([(0, 1.28), (.1, 1.28), (.14, 1.32), (.15, 1.37), (.12, 1.42), (.05, 1.445), (0, 1.45)], S, 18)
    for k in range(5):                                          # star-shaped cut in the lid, light shining through
        a_ = 2 * pi * k / 5 - pi / 2; c, s_ = math.cos(a_), math.sin(a_); poly([(-.11, -.02), (0, .24), (.11, -.02), (0, -.07)], .03, MG, .006, (.33 * c, .33 * s_, 1.188), (-.42, 0, a_ - pi / 2))
    for k in range(4):
        a_ = 2 * pi * k / 4 + pi / 4; c, s_ = math.cos(a_), math.sin(a_); lathe([(0, 0), (.075, 0), (.085, .04), (.1, .2), (.13, .3), (0, .34)], D, 12, .008, loc=(.4 * c, .4 * s_, 0))
        t = Vector((c, s_, .02)).normalized(); r_ = t.to_track_quat('Z', 'Y').to_euler(); q = Vector((c * .625, s_ * .625, .6)); lathe([(0, .055), (.08, .045), (.115, 0), (0, -.03)], MG, 18, loc=q, rot=r_); lathe([(.105, -.05), (.165, -.05), (.155, .045), (.115, .055)], S, 20, .008, loc=q, rot=r_); [rivet(q + r_.to_matrix() @ Vector((.137 * math.cos(pi * j / 3), .137 * math.sin(pi * j / 3), .048)), t, .016, D) for j in range(6)]
    for x in (-1, 1): box(.09, .2, .2, D, .025, loc=(x * .665, 0, .74)); tube([(x * .725, .13 * math.cos(2 * pi * j / 16), .7 + .13 * math.sin(2 * pi * j / 16)) for j in range(16)], .028, S, 8, closed=True)
    chev(.32, (0, -.655, .58), (pi / 2 + .02, 0, 0), .035); chev(.32, (0, .655, .58), (pi / 2 - .02, 0, pi), .035)



def gemmat(name, dark, light, edge):
    """facets: each one a slightly different shade, brighter towards the edges"""
    return mat(name, dark, light, edge, rough=.14, metal=0., scale=1.1, cells=2.6, bump=.05, wear=.95, ao=.3, bev=.02)
def crystal(p, d, L, r, m, seed):
    """six-sided pointed crystal growing from p along d"""
    rn = random.Random(seed); bm = bmesh.new(); t0 = rn.uniform(0, 1); an = [2 * pi * k / 6 + rn.uniform(-.16, .16) for k in range(6)]; R_ = [r * rn.uniform(.86, 1.1) for _ in range(6)]; rings = []
    for z, k in ((0, .78), (L * .16, .95), (L * rn.uniform(.68, .76), 1.0)): rings.append([bm.verts.new((R_[j] * k * math.cos(an[j] + t0), R_[j] * k * math.sin(an[j] + t0), z + (rn.uniform(-.05, .05) * L if z > L * .5 else 0))) for j in range(6)])
    tip = bm.verts.new((rn.uniform(-.2, .2) * r, rn.uniform(-.2, .2) * r, L))
    for A, B in zip(rings, rings[1:]): [bm.faces.new([A[j], A[(j + 1) % 6], B[(j + 1) % 6], B[j]]) for j in range(6)]
    [bm.faces.new([rings[-1][j], rings[-1][(j + 1) % 6], tip]) for j in range(6)]; bm.faces.new(rings[0][::-1]); return obj(bm, m, r * .07, 1, loc=p, rot=Vector(d).to_track_quat('Z', 'Y').to_euler())
def rock(p, r, m, sq=.62, seed=0):
    rn = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in bm.verts: v.co *= rn.uniform(.8, 1.16); v.co.z *= sq
    return obj(bm, m, r * .1, 1, loc=p, rot=(0, 0, rn.uniform(0, 6)))
def leaf(p, a_, L, w, m, up=.75):
    c, s_ = math.cos(a_), math.sin(a_); n = Vector((-s_, c, 0)); bm = bmesh.new(); P = [Vector((0, 0, 0)), Vector((c * L * .35, s_ * L * .35, L * up * .5)), Vector((c * L * .75, s_ * L * .75, L * up * .62)), Vector((c * L, s_ * L, L * up * .42))]; W_ = [w * .35, w, w * .75, 0]; V = []
    for q, ww in zip(P, W_): V.append([bm.verts.new(q + n * ww * k + Vector((0, 0, -abs(k) * ww * -.35))) for k in ((-1, 0, 1) if ww else (0,))])
    for A, B in zip(V, V[1:]):
        for j in range(2): bm.faces.new([A[j], A[j + 1], B[j + 1], B[j]] if len(B) > 1 else [A[j], A[j + 1], B[0]])
    g = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.012); return obj(bm, m, 0, loc=p)
def cluster(mains, small, rockm, leafm, n_leaf, base):
    for k, (x, y, dx, dy, L, r, m) in enumerate(mains): crystal((x, y, .05), (dx, dy, 1), L, r, m, k + 1)
    rn = random.Random(5)
    for k in range(small[0]): a_ = 2 * pi * k / small[0] + rn.uniform(-.2, .2); q = rn.uniform(.62, .95) * base; L = rn.uniform(.2, .42) * small[1]; crystal((q * math.cos(a_), q * math.sin(a_), .03), (.55 * math.cos(a_), .55 * math.sin(a_), 1), L, L * .2, small[2][k % len(small[2])], 40 + k)
    for k in range(11): a_ = 2 * pi * k / 11 + rn.uniform(-.12, .12); q = base * rn.uniform(.92, 1.12); rock((q * math.cos(a_), q * math.sin(a_), .05), base * rn.uniform(.24, .36), rockm, .62, k)
    rock((0, 0, .02), base * .95, rockm, .22, 77)
    for k in range(n_leaf): a_ = 2 * pi * k / n_leaf + rn.uniform(-.2, .2); q = base * rn.uniform(.86, 1.1); leaf((q * math.cos(a_), q * math.sin(a_), .06), a_ + rn.uniform(-.4, .4), base * rn.uniform(.42, .66), base * .11, leafm)


def crystals():
    A, B = gemmat('aqua', 0x1f9fc0, 0x6fe6ec, 0xe6ffff), gemmat('violet', 0x7038c8, 0xb07af0, 0xf0dcff); R0 = mat('crock', 0x444c62, 0x6a7490, 0xb8c4dc, rough=.85, scale=3, cells=4, bump=.4, wear=.7, bev=.03); LF = mat('leaf', 0x1f7a50, 0x4cb878, 0xb8f0c0, rough=.7, scale=6, bump=.1, wear=.4, ao=.5)
    cluster([(0, 0, .02, .03, 1.42, .2, A), (-.22, .02, -.34, .08, .98, .145, A), (.24, .05, .36, .1, .84, .13, B), (.03, .22, .06, .4, .9, .13, A), (.07, -.23, .1, -.42, .7, .115, B), (-.13, -.2, -.26, -.4, .58, .1, A)], (9, 1.0, (A, B, A)), R0, LF, 9, .42)


def embercrystals():
    A, B = gemmat('ember', 0xd8480c, 0xff9c2c, 0xffecb0), gemmat('flame', 0xb82410, 0xf46a20, 0xffd890); R0 = mat('erock', 0x2e2628, 0x53464a, 0xa08c90, rough=.88, scale=3, cells=4, bump=.45, wear=.7, bev=.03); LF = mat('eleaf', 0x5a3018, 0x9a5c2a, 0xe0a868, rough=.8, scale=6, bump=.15, wear=.4, ao=.5)
    cluster([(0, 0, -.03, .02, 1.3, .19, A), (.22, .03, .4, .05, .95, .14, A), (-.23, -.02, -.42, .02, .78, .125, B), (-.04, .22, -.1, .42, .86, .125, B), (.08, -.22, .16, -.4, .66, .11, A), (-.13, -.19, -.3, -.42, .52, .095, B)], (9, .95, (A, B)), R0, LF, 7, .42)



old1 = lambda: mat('old1', 0x7d7a74, 0xaaa69c, 0xe2ddd0, rough=.88, scale=2.2, cells=3.2, bump=.55, wear=.8, ao=.6, bev=.035)
old2 = lambda: mat('old2', 0x6b6c72, 0x94969c, 0xd4d6da, rough=.88, scale=2.2, cells=3.2, bump=.55, wear=.8, ao=.6, bev=.035)
old3 = lambda: mat('old3', 0x86796a, 0xb2a48e, 0xe8dcc4, rough=.88, scale=2.2, cells=3.2, bump=.55, wear=.8, ao=.6, bev=.035)
ivy = lambda: mat('ivy', 0x2c6b2c, 0x5da844, 0xc0e890, rough=.7, scale=5, bump=.12, wear=.45, ao=.5)
vine = lambda: mat('vine', 0x4c3a22, 0x7a6038, 0xb89c68, rough=.85, scale=8, bump=.4, wear=.4, streak=.2)
def ivyleaf(p, n, k, m):
    """a small five-point leaf lying against a surface with normal n, hanging down"""
    n = Vector(n).normalized(); up = Vector((0, 0, 1)); x = up.cross(n); x = x.normalized() if x.length > .01 else Vector((1, 0, 0)); y = n.cross(x); a_ = random.uniform(-.7, .7); X = x * math.cos(a_) + y * math.sin(a_); Y = y * math.cos(a_) - x * math.sin(a_); bm = bmesh.new()
    P = [(0, .12), (.3, .34), (.46, .06), (.3, -.16), (0, -.62), (-.3, -.16), (-.46, .06), (-.3, .34)]; V = [bm.verts.new(Vector(p) + (X * u + Y * v) * k + n * (.02 + .05 * k * (1 if j % 2 else 2))) for j, (u, v) in enumerate(P)]; c = bm.verts.new(Vector(p) + n * (.03 + .16 * k)); b = bm.verts.new(Vector(p) - n * .01)
    for j in range(8): bm.faces.new([V[j], V[(j + 1) % 8], c]); bm.faces.new([V[(j + 1) % 8], V[j], b])
    return obj(bm, m)


def pillar():
    A, B = old3(), old1(); box(1.16, 1.16, .24, B, .035, loc=(0, 0, .12), jit=.012); box(1.0, 1.0, .16, A, .03, loc=(0, 0, .315), jit=.01); lathe([(0, .38), (.46, .38), (.5, .43), (.46, .49), (.41, .52), (0, .52)], B, 24)
    n = 20; Z = [(.5, 1.0), (.62, .965), (1.5, .95), (2.3, .9), (2.62, .86), (2.68, .88)]; bm = bmesh.new(); V = []
    for z, k in Z: V.append([bm.verts.new((r * k * math.cos(t), r * k * math.sin(t), z)) for j in range(n * 2) for r, t in (((.4 if j % 2 == 0 else (.322 if .55 < z < 2.65 else .4)), 2 * pi * j / (n * 2)),)])
    for P, Q in zip(V, V[1:]): [bm.faces.new([P[j], P[(j + 1) % (n * 2)], Q[(j + 1) % (n * 2)], Q[j]]) for j in range(n * 2)]
    bm.faces.new(V[0][::-1]); bm.faces.new(V[-1]); obj(bm, A)
    ring(.33, .385, 2.64, 2.71, B, 24, .01); lathe([(0, 2.7), (.36, 2.7), (.42, 2.76), (.5, 2.86), (.52, 2.92), (0, 2.92)], A, 24); box(1.14, 1.14, .22, B, .035, loc=(0, 0, 3.02), jit=.014); box(1.02, 1.02, .16, A, .03, loc=(0, 0, 3.2), jit=.012)
    L = ivy(); tube([(.41 * math.cos(1.2 + t * 3.6), .41 * math.sin(1.2 + t * 3.6), .5 + 1.9 * t) for t in [k / 14 for k in range(15)]], lambda f: .024 * (1.1 - .6 * f), vine(), 5)
    for k in range(17): t = k / 16; a_ = 1.2 + t * 3.6 + random.uniform(-.22, .22); ivyleaf((.4 * math.cos(a_), .4 * math.sin(a_), .54 + 1.9 * t + random.uniform(-.06, .06)), (math.cos(a_), math.sin(a_), .1), random.uniform(.17, .27), L)
    for k in range(9): a_ = 2 * pi * k / 9; leaf((.56 * math.cos(a_), .56 * math.sin(a_), .02), a_ + random.uniform(-.4, .4), random.uniform(.24, .36), .06, L, .9)


def archgate():
    M = [old1(), old2(), old3()]; D = 2.1; sp, r0, r1 = 5.3, 3.55, 4.95
    for sx in (-1, 1):
        cx = sx * 4.55; box(2.45, 2.6, .55, M[1], .07, loc=(cx, 0, .27), jit=.03); box(2.25, 2.4, .32, M[0], .06, loc=(cx, 0, .7), jit=.025); z = .86
        for k in range(6):
            h = .66 if k % 2 else .74; w1 = (1.15, .72)[k % 2]; W2 = 1.9
            box(w1 - .03, D, h - .03, random.choice(M), .06, loc=(cx - W2 / 2 + w1 / 2, random.uniform(-.03, .03), z + h / 2), jit=.025); box(W2 - w1 - .03, D * .99, h - .03, random.choice(M), .06, loc=(cx + w1 / 2, random.uniform(-.03, .03), z + h / 2), jit=.025); z += h
        box(2.35, 2.5, .34, M[0], .06, loc=(cx, 0, z + .16), jit=.02); sp = z + .33
    n = 13
    for k in range(n):
        if k == n // 2: continue
        a0, a1 = pi * k / n + .008, pi * (k + 1) / n - .008; g = random.uniform(0, .14); wedge(r0 + random.uniform(-.03, .03), r1 + g, -D / 2 * random.uniform(.95, 1.02), D / 2 * random.uniform(.95, 1.02), a0, a1, random.choice(M), n=3, bevel=.06, jit=0).matrix_world = Matrix.Translation((0, 0, sp)) @ Matrix.Rotation(pi / 2, 4, 'X')
    a_ = pi / n / 2; poly([(-(r0 - .25) * math.tan(a_), r0 - .28), ((r0 - .25) * math.tan(a_), r0 - .28), ((r1 + .7) * math.tan(a_) * 1.12, r1 + .62), (-(r1 + .7) * math.tan(a_) * 1.12, r1 + .62)], D + .5, M[0], .08, (0, 0, sp))
    for s_ in (-1, 1): o = dict(loc=(0, s_ * (D / 2 + .25), sp + (r0 + r1) / 2 + .15), rot=(-s_ * pi / 2, 0, 0)); ring(.3, .46, -.02, .12, gold(), 24, .02, **o); lathe([(0, .2), (.12, .18), (.24, .1), (.31, 0), (0, 0)], cyan(), 20, **o)
    L, V = ivy(), vine()
    def climb(P, n_, k0, k1, nrm):
        P = [((abs(x) - .3) * (1 if x > 0 else -1), y * .915, z) for x, y, z in P]
        tube(P, lambda f: .075 * (1.15 - .75 * f), V, 6)
        for j in range(n_): t = (j + .5) / n_ * (len(P) - 1); a, f = int(t), t - int(t); q = Vector(P[a]).lerp(Vector(P[min(a + 1, len(P) - 1)]), f); N = nrm(q); side = Vector((0, 0, 1)).cross(N) * random.uniform(-.34, .34); ivyleaf(q + side + Vector((0, 0, random.uniform(-.2, .2))), N + side * .4, random.uniform(k0, k1), L)
    fr = lambda q: Vector((0, -1, 0)); bk = lambda q: Vector((0, 1, 0))
    climb([(-5.7, -1.5, .1), (-5.3, -1.38, .9), (-5.6, -1.2, 1.9), (-5.0, -1.2, 2.9), (-5.3, -1.2, 3.9), (-4.7, -1.2, 4.8), (-4.75, -1.42, 5.5), (-4.5, -1.2, 6.3), (-3.9, -1.2, 7.3), (-3.1, -1.2, 8.2)], 34, .34, .6, fr)
    climb([(5.4, -1.5, .1), (5.0, -1.38, .9), (5.4, -1.2, 1.8), (4.9, -1.2, 2.8), (5.2, -1.2, 3.7)], 17, .32, .55, fr); climb([(4.3, 1.5, .1), (4.7, 1.38, .9), (4.3, 1.2, 2.0), (4.9, 1.2, 3.2), (4.5, 1.2, 4.6), (4.6, 1.42, 5.5), (4.3, 1.2, 6.5), (3.6, 1.2, 7.6)], 26, .34, .58, bk)
    for sx in (-1, 1):
        for k in range(9): a_ = 2 * pi * k / 9 + .2; leaf((sx * 4.55 + 1.35 * math.cos(a_), 1.4 * math.sin(a_), .02), a_ + random.uniform(-.3, .3), random.uniform(.8, 1.2), .17, L, .85)



def chunk(p, sx, sy, sz, m, seed, sub=2, tilt=.12):
    """angular boulder: a ball cut flat by random planes"""
    rn = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for _ in range(11):
        n = Vector((rn.gauss(0, 1), rn.gauss(0, 1), rn.gauss(0, .75))).normalized(); d = rn.uniform(.62, .84)
        for v in bm.verts:
            q = v.co.dot(n) - d
            if q > 0: v.co -= n * q
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz)) + Vector([rn.uniform(-.012, .012) for _ in range(3)])
    return obj(bm, m, 0, loc=p, rot=(rn.uniform(-tilt, tilt), rn.uniform(-tilt, tilt), rn.uniform(0, 6.28)))
def outcrop(m, small, tuft, n_leaf, grow=None):
    chunk((0, .05, .62), .5, .46, .95, m, 3, 2, .06); chunk((.48, -.12, .36), .42, .4, .58, m, 8); chunk((-.5, .02, .4), .4, .42, .66, m, 12); chunk((.14, .5, .3), .42, .36, .5, m, 21); chunk((-.16, -.46, .24), .4, .34, .42, m, 5)
    rn = random.Random(9)
    for k in range(9): a_ = 2 * pi * k / 9 + rn.uniform(-.2, .2); q = rn.uniform(.68, .86); r_ = rn.uniform(.13, .24); chunk((q * math.cos(a_), q * math.sin(a_), r_ * .4), r_ * 1.2, r_, r_ * .85, small, 60 + k, 1, .4)
    for k in range(n_leaf):
        a_ = 2 * pi * k / n_leaf + rn.uniform(-.25, .25); q = rn.uniform(.66, .84)
        for j in range(3): leaf((q * math.cos(a_), q * math.sin(a_), .02), a_ + (j - 1) * .7, rn.uniform(.2, .32), .045, tuft, 1.1)
def lavarock():
    outcrop(mat('basalt', 0x2a262c, 0x4a434c, 0x9c929e, rough=.85, scale=1.6, cells=2.6, bump=.6, wear=.8, ao=.6, bev=.04, crack=(1.7, .075, 0xff5410, 0xffc04a)), mat('basalt2', 0x302b32, 0x544c56, 0xa89eaa, rough=.88, scale=3, cells=4, bump=.5, wear=.8, ao=.6, bev=.03), mat('eleaf', 0x7a3a16, 0xc0702a, 0xf0c078, rough=.8, scale=6, bump=.15, wear=.4, ao=.5), 6)
def paleRock():
    outcrop(mat('lime', 0x9fb0c0, 0xd6dfe6, 0xffffff, rough=.86, scale=1.6, cells=2.4, bump=.6, wear=.85, ao=.6, bev=.04), mat('lime2', 0x93a6b8, 0xc8d4de, 0xffffff, rough=.86, scale=3, cells=4, bump=.5, wear=.8, ao=.6, bev=.03), mat('gleaf', 0x3f9a4a, 0x86d468, 0xd8f8a8, rough=.7, scale=6, bump=.1, wear=.4, ao=.5), 9)



def frus(w0, d0, w1, d1, z0, z1, m, b=.03, loc=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: t = v.co.z + .5; v.co = Vector((v.co.x * (w0 + (w1 - w0) * t), v.co.y * (d0 + (d1 - d0) * t), z0 + (z1 - z0) * t))
    return obj(bm, m, b, 2, loc=loc)
def anvilhall():
    """the Great Anvil: a giant anvil with a hammer standing on it, next to a brick furnace stack (sizes follow the game's collision boxes)"""
    S = mat('gsteel', 0x4e5c78, 0x7486a6, 0xccd8ee, rough=.42, metal=.8, scale=.7, cells=.9, bump=.2, wear=.9, bev=.09); D = mat('giron', 0x2e333f, 0x505a6e, 0xaab6cc, rough=.5, metal=.75, scale=.6, cells=.8, bump=.3, wear=.9, bev=.1); ST = [mat('fs1', 0x4a434a, 0x6e666c, 0xb4aab0, rough=.88, scale=.8, cells=1.3, bump=.6, wear=.8, bev=.07), mat('fs2', 0x403c46, 0x5e5a66, 0xa4a0ae, rough=.88, scale=.8, cells=1.3, bump=.6, wear=.8, bev=.07)]
    BR = [mat('br1', 0x7a3424, 0xa65438, 0xe2a07c, rough=.86, scale=1.2, cells=2, bump=.5, wear=.7, bev=.05), mat('br2', 0x642c22, 0x8c4430, 0xd08c6c, rough=.86, scale=1.2, cells=2, bump=.5, wear=.7, bev=.05), mat('br3', 0x8c4630, 0xb8684a, 0xecb48c, rough=.86, scale=1.2, cells=2, bump=.5, wear=.7, bev=.05)]; HOT = mat('hot', 0xff5a10, 0xffb040, 0xfff0a0, rough=.6, scale=.8, bump=.1, wear=0, ao=.12); G = gold(); W = wood()
    for ly, (w, d, z0, h, nx, ny) in enumerate(((9.1, 6.5, 0, .85, 5, 3), (7.7, 5.1, .85, .7, 4, 3))):      # stepped plinth of big blocks
        for a in range(nx):
            for b in range(ny):
                if 0 < a < nx - 1 and 0 < b < ny - 1 and ly == 0: continue
                box(w / nx - .05, d / ny - .05, h, random.choice(ST), .07, loc=(-w / 2 + w / nx * (a + .5), -d / 2 + d / ny * (b + .5), z0 + h / 2), jit=.03)
    for x in (-1, 1):
        for y in (-1, 1): box(1.25, 1.25, 1.25, ST[1], .12, loc=(x * 4.0, y * 2.75, .62), jit=.05)
    k, z = 4.75, 1.55; X = -.45
    frus(1.04 * k, .72 * k, 1.0 * k, .68 * k, z, z + .16 * k, D, .1, (X, 0, 0)); frus(.92 * k, .58 * k, .54 * k, .38 * k, z + .15 * k, z + .34 * k, S, .1, (X, 0, 0)); frus(.52 * k, .36 * k, .52 * k, .36 * k, z + .32 * k, z + .5 * k, S, .06, (X, 0, 0)); frus(.54 * k, .38 * k, .98 * k, .54 * k, z + .48 * k, z + .66 * k, S, .1, (X, 0, 0)); box(1.0 * k, .56 * k, .24 * k, D, .1, loc=(X, 0, z + .76 * k)); box(.95 * k, .51 * k, .05 * k, S, .05, loc=(X, 0, z + .89 * k)); top = z + .915 * k
    lathe([(0, 0), (.225 * k, 0), (.21 * k, .14 * k), (.16 * k, .32 * k), (.08 * k, .46 * k), (0, .52 * k)], D, 22, .03, loc=(X + .48 * k, 0, z + .75 * k), rot=(0, pi / 2, 0)); box(.24 * k, .42 * k, .13 * k, S, .08, loc=(X - .58 * k, 0, z + .81 * k))
    [rivet((X + x * k, y * .355 * k, z + .08 * k), (0, y, 0), .17, G) for x in (-.4, -.13, .13, .4) for y in (-1, 1)]
    for y in (-1, 1): chev(1.35, (X, y * .284 * k, z + .765 * k), UPR if y < 0 else (pi / 2, 0, pi), .1)
    box(1.7, .5, .42, HOT, .06, loc=(X - 1.2, -.5, top + .2), rot=(0, 0, .22))                                    # a bar still glowing from the fire
    hx, hy, hz = X + 1.05, .1, top + .78; t = Matrix.Rotation(.2, 3, 'Y') @ Matrix.Rotation(-.1, 3, 'X'); e = t.to_euler(); U = lambda q: Vector((hx, hy, hz)) + t @ Vector(q)
    box(1.5, 2.1, 1.5, D, .14, loc=U((0, 0, 0)), rot=e); [box(1.72, .5, 1.72, S, .12, loc=U((0, y * .92, 0)), rot=e) for y in (-1, 1)]; [box(1.8, .14, 1.8, G, .04, loc=U((0, y * .58, 0)), rot=e) for y in (-1, 1)]; cyl(U((0, 0, .7)), U((0, 0, 4.6)), .2, W, 14, .02); lathe([(0, -.1), (.26, -.06), (.3, .12), (.2, .3), (0, .34)], G, 16, .01, loc=U((0, 0, 4.6)), rot=e); [lathe([(.2, -.05), (.27, -.05), (.27, .05), (.2, .05)], rope(), 14, loc=U((0, 0, 3.2 + .11 * j)), rot=e) for j in range(7)]
    cx, cy, H = -6.2, 1.8, 12.0; n = 17                                                                      # the furnace stack
    box(2.6, 2.4, .5, ST[0], .08, loc=(cx, cy, .25), jit=.03)
    for q in range(n):
        f = q / (n - 1); w, d = 2.4 - .75 * f, 2.2 - .7 * f; h = (H - .5) / n; zz = .5 + h * (q + .5); o = q % 2; mouth = q < 4
        for side in range(4):
            L_, T_ = (w, d) if side % 2 == 0 else (d, w); nb = 3 if o else 2
            for b in range(nb):
                l0 = -L_ / 2 + L_ / nb * (b + .5)
                if mouth and side == 0 and abs(l0) < .62: continue
                px, py = (l0, -T_ / 2 + .16) if side == 0 else (T_ / 2 - .16, l0) if side == 1 else (l0, T_ / 2 - .16) if side == 2 else (-T_ / 2 + .16, l0); box((L_ / nb if side % 2 == 0 else .36) - .03, (.36 if side % 2 == 0 else L_ / nb) - .03, h - .03, random.choice(BR), .035, loc=(cx + px, cy + py, zz), jit=.02)
        if q in (7, 11, 14): [box((.42, .1)[1] if a else .42, .1, h * .8, HOT, 0, loc=(cx, cy - d / 2 + .02, zz)) for a in (0,)]
    box(1.35, .3, 2.7, HOT, 0, loc=(cx, cy - .82, 1.8)); [wedge(.62, .98, -.24, .24, pi * j / 5 + .02, pi * (j + 1) / 5 - .02, ST[1], n=2, bevel=.03).__setattr__('matrix_world', Matrix.Translation((cx, cy - 1.12, 2.5)) @ Matrix.Rotation(pi / 2, 4, 'X')) for j in range(5)]; [box(.36, .5, 2.0, ST[0], .05, loc=(cx + x * .8, cy - 1.12, 1.5), jit=.02) for x in (-1, 1)]; box(2.0, .8, .3, ST[1], .06, loc=(cx, cy - 1.25, .55), jit=.02)
    box(2.0, 1.85, .4, ST[0], .08, loc=(cx, cy, H - .1), jit=.03); ring(.5, .82, H, H + .5, D, 18, .04, loc=(cx, cy, 0)); lathe([(0, H + .3), (.55, H + .3), (.55, H + .2), (0, H + .2)], HOT, 16, loc=(cx, cy, 0)); [ring(1.0 - .1 * j, 1.0 - .1 * j + .02, 0, .01, D, 4) for j in ()]
    EX['chimney'] = [cx, H + .5, -cy]



def mushroompad():
    """bounce surface at 1.2 m, cap 2.1 m wide"""
    C = mat('cap', 0x5a2cb4, 0x8a56e4, 0xd0b0ff, rough=.38, scale=1.6, bump=.1, wear=.5, ao=.45, bev=.05); L = mat('gill', 0xa88ad0, 0xd8c2f4, 0xffffff, rough=.7, scale=5, bump=.15, wear=.4, ao=.7); ST = mat('stem', 0xd8c8c0, 0xf6ece2, 0xffffff, rough=.7, scale=2.5, bump=.18, wear=.35, ao=.6, streak=.25); SP = mat('spot', 0x1fc8d8, 0x68f2f0, 0xe0ffff, rough=.3, scale=4, bump=0, wear=.1, ao=.12); M = mat('moss', 0x3d7a34, 0x74b850, 0xc8f090, rough=.85, scale=7, bump=.5, wear=.4, ao=.5)
    prof = [(0, 1.2), (.2, 1.195), (.42, 1.165), (.63, 1.105), (.8, 1.01), (.93, .89), (1.015, .75), (1.045, .64), (1.03, .565), (.97, .53), (.88, .545)]; lathe(prof + [(.45, .6), (0, .6)], C, 40)
    for k in range(30): a_ = 2 * pi * k / 30; c, s_ = math.cos(a_), math.sin(a_); poly([(.3, .52), (.92, .535), (.86, .6), (.3, .66)], .022, L, 0, (0, 0, 0), (pi / 2, 0, a_))
    lathe([(0, 0), (.36, 0), (.385, .06), (.355, .2), (.31, .36), (.29, .5), (.31, .62), (0, .62)], ST, 24)
    bm = bmesh.new(); n = 48; V = []                             # ruffled skirt ring
    for r0, z0, w in ((.3, .5, 0), (.37, .455, .02), (.45, .375, .05), (.44, .355, .05), (.35, .43, .02), (.29, .47, 0)): V.append([bm.verts.new(((r0 + w * math.sin(9 * 2 * pi * j / n)) * math.cos(2 * pi * j / n), (r0 + w * math.sin(9 * 2 * pi * j / n)) * math.sin(2 * pi * j / n), z0 + w * .7 * math.cos(9 * 2 * pi * j / n))) for j in range(n)])
    for A, B in zip(V, V[1:] + V[:1]): [bm.faces.new([A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]]) for j in range(n)]
    obj(bm, ST)
    def on(a_, t):                                               # point and normal on the cap, t along the profile
        k = min(int(t), len(prof) - 2); f = t - k; (r0, z0), (r1, z1) = prof[k], prof[k + 1]; r, z = r0 + (r1 - r0) * f, z0 + (z1 - z0) * f; nr, nz = -(z1 - z0), (r1 - r0); return Vector((r * math.cos(a_), r * math.sin(a_), z)), Vector((nr * math.cos(a_), nr * math.sin(a_), nz)).normalized()
    for a_, t, r in [(.3, 1.2, .15)] + [(2 * pi * k / 6 + .5, 3.0 + .3 * (k % 2), .135 + .03 * ((k * 7) % 3) / 2) for k in range(6)] + [(2 * pi * k / 9 + .15, 4.9 + .35 * (k % 2), .085 + .03 * ((k * 5) % 3) / 2) for k in range(9)]:
        q, nn = on(a_, t); lathe([(0, .05), (r * .55, .043), (r * .88, .022), (r, -.02), (0, -.03)], SP, 14, loc=q, rot=nn.to_track_quat('Z', 'Y').to_euler())
    for k in range(8): a_ = 2 * pi * k / 8 + .2; rock((.4 * math.cos(a_), .4 * math.sin(a_), .015), random.uniform(.1, .15), M, .5, k); leaf((.42 * math.cos(a_ + .3), .42 * math.sin(a_ + .3), .02), a_ + .3, random.uniform(.2, .3), .055, M, .9)


# ---- held things: the grip is at the origin, the shaft points up, the front is -y
def w_hammer():
    S, D = bsteel(), mat('blackiron', 0x26262c, 0x45454e, 0x9a9aa6, rough=.5, metal=.75, scale=2.2, cells=3, bump=.3, wear=.85, bev=.04); B = wood(); HOT = mat('hot', 0xff5a10, 0xffb040, 0xfff0a0, rough=.6, scale=2, bump=.1, wear=0, ao=.1); C = 2.75
    cyl((0, 0, -1.0), (0, 0, 2.3), .13, B, 12, .015); wrap((0, 0, 0), .145, .035, 7); wrap((0, 0, 1.5), .145, .035, 3); lathe([(0, -1.16), (.13, -1.13), (.19, -1.02), (.16, -.9), (0, -.9)], D, 14)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * 1.15, v.co.y * 1.5, v.co.z * 1.15))) for v in bm.verts]; obj(bm, D, .1, 2, loc=(0, 0, C))
    for y in (-1, 1): box(1.38, .4, 1.38, D, .1, loc=(0, y * .82, C)); box(1.2, .07, 1.2, S, .04, loc=(0, y * 1.04, C)); box(1.46, .1, 1.46, gold(), .03, loc=(0, y * .56, C)); [rivet((sx * .5, y * 1.07, C + sz * .5), (0, y, 0), .06, D) for sx in (-1, 1) for sz in (-1, 1)]
    for x in (-1, 1): poly([(-.3, -.32), (0, -.44), (.3, -.32), (.36, 0), (.3, .32), (0, .44), (-.3, .32), (-.36, 0)], .06, HOT, .01, (x * .585, 0, C), (pi / 2, 0, pi / 2))
    box(.5, .5, .24, S, .03, loc=(0, 0, 2.12)); lathe([(0, 3.28), (.16, 3.3), (.12, 3.46), (0, 3.62)], gold(), 12)


def w_sword():
    M = mat('blade', 0x8c93a2, 0xc6ccd8, 0xffffff, rough=.24, metal=.85, scale=1.6, bump=.08, wear=.9, ao=.35, bev=.05); D = mat('blackiron', 0x26262c, 0x45454e, 0x9a9aa6, rough=.5, metal=.75, scale=2.2, bump=.2, wear=.85, bev=.03); CU = mat('copper', 0xa85a32, 0xd88850, 0xffd0a0, rough=.35, metal=.9, scale=3, bump=.1, wear=.8, bev=.02); RD = mat('redglow', 0xd8101c, 0xff4a40, 0xffc0b0, rough=.3, scale=4, bump=0, wear=0, ao=.1)
    bm = bmesh.new(); Z = [(.42, .36), (.75, .33), (1.6, .3), (2.6, .28), (3.4, .26), (3.75, .2)]; V = []       # diamond section, long axis front to back so the edge leads
    for z, w in Z: V.append([bm.verts.new(q) for q in ((0, -w, z), (.075, -w * .42, z), (.075, w * .42, z), (0, w, z), (-.075, w * .42, z), (-.075, -w * .42, z))])
    tip = bm.verts.new((0, 0, 4.2))
    for A, B in zip(V, V[1:]): [bm.faces.new([A[i], A[(i + 1) % 6], B[(i + 1) % 6], B[i]]) for i in range(6)]
    [bm.faces.new([V[-1][i], V[-1][(i + 1) % 6], tip]) for i in range(6)]; bm.faces.new(V[0][::-1]); obj(bm, M)
    for x in (-1, 1): [poly([(-.05, -.16), (0, -.24), (.05, -.16), (.05, .16), (0, .24), (-.05, .16)], .02, RD, 0, (x * .078, 0, z), (pi / 2, 0, pi / 2)) for z in (.95, 1.55, 2.15, 2.75)]
    box(.26, 1.05, .2, D, .05, loc=(0, 0, .36)); [beam((0, y * .45, .36), (0, y * .74, .62), .2, .17, D, .04) for y in (-1, 1)]; [lathe([(0, 0), (.09, .02), (.05, .13), (0, .24)], CU, 10, loc=(0, y * .74, .6), rot=(-y * .5, 0, 0)) for y in (-1, 1)]; ring(.09, .2, .22, .28, CU, 16)
    cyl((0, 0, -.42), (0, 0, .28), .085, mat('grip', 0x4a1c1e, 0x743032, 0xb87068, rough=.8, scale=9, bump=.4, wear=.4), 12, .01); wrap((0, 0, -.08), .092, .02, 9, m=mat('grip', 0, 0, 0)); lathe([(0, -.66), (.12, -.6), (.15, -.5), (.1, -.4), (0, -.4)], CU, 14); [lathe([(0, 0), (.06, 0), (.045, .035), (0, .05)], RD, 10, loc=(x * .13, 0, .37), rot=(0, x * pi / 2, 0)) for x in (-1, 1)]


def w_staff():
    B, G = wood(), gold(); P = mat('paper', 0xf08a28, 0xffb84e, 0xfff0b0, rough=.7, scale=5, bump=.08, wear=.25, ao=.2, bev=.02)
    tube([(0, 0, -.62), (.008, .004, -.2), (-.006, 0, .25), (0, 0, .72), (0, -.05, .86), (0, -.15, .92), (0, -.24, .885)], .024, B, 7); wrap((0, 0, .02), .029, .009, 5); lathe([(0, -.66), (.034, -.65), (.034, -.58), (0, -.58)], G, 10)
    L = (0, -.24, 0); cyl((0, -.24, .8), (0, -.24, .89), .006, dsteel(), 6, 0); lathe([(0, .82), (.05, .815), (.06, .78), (0, .78)], G, 14, loc=L); lathe([(0, .79), (.055, .785), (.125, .74), (.158, .67), (.16, .61), (.13, .54), (.06, .49), (0, .485)], P, 18, loc=L); lathe([(0, .5), (.06, .5), (.05, .46), (0, .455)], G, 14, loc=L); lathe([(0, .46), (.012, .455), (.022, .33), (0, .32)], mat('tassel', 0xb02028, 0xd84040, 0xff9a8a, rough=.9, bump=.3, streak=.2), 8, loc=L)
    for k in range(3): z = (.56, .635, .71)[k]; r = (.147, .165, .148)[k]; tube([(r * math.cos(2 * pi * j / 18), -.24 + r * math.sin(2 * pi * j / 18), z) for j in range(18)], .0055, mat('rib', 0xa85418, 0xc87028, 0xffc080, rough=.8, bump=0), 4, closed=True)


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
