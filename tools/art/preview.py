# blender -b --python preview.py -- out.png file.glb [file2.glb ...]   : 4 angles per model, one row each
import bpy, sys, math, mathutils
a=sys.argv[sys.argv.index('--')+1:]; out=a[0]; files=a[1:]
import os
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
try: sc.render.engine='BLENDER_EEVEE'
except Exception: sc.render.engine='BLENDER_EEVEE_NEXT'
sc.render.resolution_x=sc.render.resolution_y=int(os.environ.get('RES','512'))
try: sc.eevee.taa_render_samples=16
except Exception: pass
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.75,1); w.node_tree.nodes['Background'].inputs[1].default_value=.9
s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3.5; s.rotation_euler=(.8,.2,.6); sc.collection.objects.link(s)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); c.data.type='ORTHO'; sc.collection.objects.link(c); sc.camera=c
sc.view_settings.view_transform='AgX'
tmp=[]
for f in files:
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new=[o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    pts=[o.matrix_world@mathutils.Vector(b) for o in new if o.type=='MESH' for b in o.bound_box]
    lo=mathutils.Vector([min(p[i] for p in pts) for i in range(3)]); hi=mathutils.Vector([max(p[i] for p in pts) for i in range(3)]); m=(lo+hi)/2; r=(hi-lo).length
    print(os.path.basename(f),'size',tuple(round(x,3) for x in (hi-lo)),'lo',tuple(round(x,3) for x in lo),'tris',sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in new if o.type=='MESH'))
    c.data.ortho_scale=max(hi-lo)*1.25
    for k,(az,el) in enumerate(((0,8),(40,20),(90,8),(200,25))):
        a_,e_=math.radians(az),math.radians(el); d=mathutils.Vector((math.sin(a_)*math.cos(e_),-math.cos(a_)*math.cos(e_),math.sin(e_)))
        c.location=m+d*r*2; c.rotation_euler=d.to_track_quat('Z','Y').to_euler(); c.data.clip_end=r*6
        p=out[:-4]+'_%d_%d.png'%(len(tmp),k); sc.render.filepath=p; bpy.ops.render.render(write_still=True); 
    tmp.append(f)
    for o in new: bpy.data.objects.remove(o,do_unlink=True)
