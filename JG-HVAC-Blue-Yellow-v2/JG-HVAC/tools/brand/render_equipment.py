"""Original silent 3D product illustration. Run Blender 4.x in background.
blender -b -t 8 -P tools/brand/render_equipment.py -- /tmp/jg-render
"""
import bpy, math, sys, os
from mathutils import Vector
from math import sin, cos, pi
out=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/jg-render'
os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def material(name,h,metal=0,rough=.42):
    h=h.lstrip('#'); rgb=tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
    # sRGB -> scene-linear
    rgb=tuple(c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4 for c in rgb)
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
white=material('Powder coated steel','#F2F4F7',.14,.29)
shadowwhite=material('Vent trim','#B6C4D2',.24,.36)
navy=material('Dark grille','#172A49',.18,.36)
vent=material('Black fan cavity','#0B1526',.12,.48)
blade=material('Fan propeller','#5C789B',.3,.31)
blue=material('Studio cobalt','#1A4799',.05,.48)
baseblue=material('Plinth','#122C67',.15,.35)
yellow=material('Warm yellow','#FFCF42',.12,.37)
def cube(name,loc,dim,mat,bevel=.045):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    if bevel:
      b=o.modifiers.new('Soft manufacturing edges','BEVEL');b.width=bevel;b.segments=3
      n=o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def cyl(name,loc,r,depth,mat,axis='Y',vertices=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc,rotation=(pi/2 if axis=='Y' else 0,0,0));o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    b=o.modifiers.new('Beveled edge','BEVEL');b.width=.015;b.segments=2
    for p in o.data.polygons:p.use_smooth=True
    return o
def ring(name,loc,r,t,mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=8,location=loc,rotation=(pi/2,0,0),major_radius=r,minor_radius=t);o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    return o
# Studio with a matte back wall and floor.
cube('Floor',(0,0,-.15),(200,200,.25),blue,.015)
cube('Studio back wall',(0,1.58,7),(200,.22,15),blue,.025)
cube('Low equipment platform',(-.58,-.06,.12),(3.85,2.1,.24),baseblue,.12)
cube('Yellow platform inset',(-.58,-.96,.13),(3.45,.05,.055),yellow,.02)
# Outdoor unit, deliberate asymmetry: large fan and small access bay.
cx=-.67; fz=1.29; fy=-.61
for x in [-1.70,.35]:
    cube('Rubber mounting foot',(x,-.03,.30),(.32,.92,.18),navy,.035)
cube('Outdoor unit',(cx,-.04,1.28),(2.57,1.12,1.8),white,.075)
cube('Top lid',(cx,-.04,2.205),(2.62,1.16,.115),white,.035)
cube('Front panel',(cx,-.61,1.28),(2.48,.08,1.69),white,.028)
cube('Access panel',(.31,-.66,1.28),(.51,.035,1.58),shadowwhite,.025)
# Circular fan cover and fan assembly.
fx=-1.04
cyl('Outer fan bezel',(fx,-.67,fz),.775,.06,shadowwhite)
cyl('Dark fan cavity',(fx,-.71,fz),.715,.045,vent)
# Local moving propeller, constructed in its own XZ plane.
bpy.ops.object.empty_add(type='PLAIN_AXES',location=(fx,-.75,fz));rotor=bpy.context.object;rotor.name='Condenser fan rotation'
for i in range(5):
    a=i*2*pi/5
    shape=[(.16,-.10),(.38,-.21),(.66,-.12),(.68,.02),(.57,.19),(.37,.22),(.18,.11)]
    v=[]
    for y in [-.018,.018]:
      for x,z in shape:v.append((x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a)))
    n=len(shape);faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]
    faces += [(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
    mesh=bpy.data.meshes.new('Blade');mesh.from_pydata(v,[],faces);mesh.update()
    obj=bpy.data.objects.new('Fan blade',mesh);bpy.context.collection.objects.link(obj);obj.parent=rotor;obj.data.materials.append(blade)
    be=obj.modifiers.new('Rounded aero edges','BEVEL');be.width=.023;be.segments=3
hub=cyl('Fan hub',(fx,-.782,fz),.135,.09,blade)
for r in [.207,.285,.36,.435,.51,.585,.66,.709]:
    ring('Protective concentric grille',(fx,-.835,fz),r,.014,navy)
for a in range(8):
    angle=a*pi/4
    # Spokes across the grille with space around the hub.
    o=cube('Grille support',(fx+.45*cos(angle),-.849,fz+.45*sin(angle)),(.54,.025,.025),navy,.006)
    o.rotation_euler[1]=-angle
for x in [-1.81,.49]:
    for z in [.57,1.99]:
      cyl('Fastener',(x,-.67,z),.022,.028,navy,vertices=16)
# Side intake fins and a yellow technical accent without brand claims.
cube('Side heat exchanger',(0.627,-.03,1.28),(.035,.86,1.44),navy,.024)
for j in range(17):
    z=.61+j*.083
    cube('Side grille louver',(.65,-.03,z),(.036,.85,.036),shadowwhite,.009)
cube('Access panel feature',(.31,-.683,1.85),(.22,.03,.08),yellow,.012)
# Indoor wall unit. Rounded case, recess, blade and seams.
cube('Indoor split mount',(1.18,1.25,2.86),(2.38,.12,.72),baseblue,.05)
cube('Indoor wall unit',(1.18,1.06,2.88),(2.45,.57,.72),white,.125)
cube('Indoor front panel',(1.18,.754,2.91),(2.32,.045,.53),white,.085)
cube('Indoor discharge slot',(1.18,.745,2.59),(2.07,.065,.125),navy,.04)
cube('Indoor louver',(1.18,.70,2.575),(1.96,.055,.035),shadowwhite,.012)
cube('Indoor status light',(2.10,.718,2.83),(.055,.016,.018),yellow,.008)
# Warm and cool lines, shaped as directional airflow in the product render.
def curve(name,points,mat,thick=.016):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=18;cu.bevel_depth=thick;cu.bevel_resolution=3
    spl=cu.splines.new('BEZIER');spl.bezier_points.add(len(points)-1)
    for p,xyz in zip(spl.bezier_points,points):p.co=xyz;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat)
    return ob
# Three slender yellow lines below the air outlet, readable as stylized air motion.
for k in range(3):
    x=.62+k*.40
    ob=curve('Airflow illustration',[(x,.67,2.48),(x+.08,.52,2.32),(x+.22,.32,2.12),(x+.39,.02,1.99)],yellow,.011)
# Softbox setup.
def light(name,loc,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,1.5))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key softbox',(-4,-5,6),1050,5.0,(.98,.96,1))
light('Warm fill',(5,-2,4),550,4.0,(1,.84,.61))
light('Top rim',(1,2,7),820,4.0,(.6,.76,1))
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=6.72
bpy.context.scene.camera=cam
def pose(frame,angle):
    cam.location=(6.5*sin(angle),-8*cos(angle),4.35)
    cam.rotation_euler=(Vector((.0,.25,1.68))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.keyframe_insert('location',frame=frame);cam.keyframe_insert('rotation_euler',frame=frame)
for f,a in [(1,.21),(19,.38),(37,.21)]:pose(f,a)
rotor.rotation_euler[1]=0;rotor.keyframe_insert('rotation_euler',frame=1)
rotor.rotation_euler[1]=2*pi*3;rotor.keyframe_insert('rotation_euler',frame=37)
for fc in rotor.animation_data.action.fcurves:
    for k in fc.keyframe_points:k.interpolation='LINEAR'
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=10;scene.cycles.use_denoising=False;scene.cycles.max_bounces=4
scene.world.color=(.2,.2,.2)
scene.render.resolution_x=720;scene.render.resolution_y=540;scene.render.resolution_percentage=100
scene.render.fps=12;scene.frame_start=1;scene.frame_end=36;scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.render.filepath=os.path.join(out,'frame-')
# Save editable source separately if desired. Poster from original geometry at first frame.
scene.frame_set(1)
scene.render.filepath=os.path.join(out,'poster.png')
scene.cycles.samples=20
bpy.ops.render.render(write_still=True)
scene.cycles.samples=16
scene.render.resolution_x=640;scene.render.resolution_y=480
scene.render.filepath=os.path.join(out,'frame-')
bpy.ops.render.render(animation=True)
