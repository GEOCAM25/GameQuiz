"""Original Minigolf 3D poster: miniature island fairway, hero ball and flag."""
import bpy,math,sys,random
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);random.seed(73)
def mat(n,c,rough=.4,metal=0):
 m=bpy.data.materials.new(n);m.use_nodes=True;m.diffuse_color=(*c,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
grass=mat('Jade green',(.035,.34,.095),.8);light=mat('Mown grass',(.075,.50,.14),.78);dark=mat('Fringe',(.07,.28,.13),.76);ocean=mat('Turquoise ocean',(.008,.26,.39),.24,.12);sand=mat('Golden sand',(.86,.59,.27),.76);wood=mat('Wood trim',(.46,.20,.075),.42);white=mat('Porcelain white',(.98,.99,1),.26);red=mat('Coral red',(.79,.028,.08),.3);hole=mat('Deep cup',(.012,.024,.03),.55);leaf=mat('Palm leaf',(.05,.43,.19),.48);leaf2=mat('Lime palm',(.18,.65,.19),.48);metal=mat('Putter metal',(.63,.76,.79),.25,.6);blue=mat('Blue grip',(.018,.08,.30),.31);pink=mat('Pink flower',(.91,.07,.25),.42);gold=mat('Sunshine',(.97,.6,.05),.36)
def cube(n,loc,dim,m,b=.035):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if b:q=o.modifiers.new('Rounded edges','BEVEL');q.width=b;q.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def disc(n,loc,r,depth,m,verts=48,r2=None):
 bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r,radius2=r if r2 is None else r2,depth=depth,location=loc);o=bpy.context.object;o.name=n;o.data.materials.append(m);return o
def orb(n,loc,scale,m,segments=36):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=max(8,segments//2),radius=1,location=loc);o=bpy.context.object;o.name=n;o.scale=scale;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def palm(x,y,h=2.1):
 disc('Palm trunk',(x,y,h*.5),.09,h,wood,18,.065)
 for i in range(8):
  a=i*math.pi/4;ob=orb('Curved palm frond',(x+.46*math.cos(a),y+.46*math.sin(a),h+.09),(.69,.18,.07),leaf if i%2 else leaf2,20);ob.rotation_euler=(0,.26*math.sin(a),a)
  ob=orb('Palm tip',(x+.88*math.cos(a),y+.88*math.sin(a),h-.07),(.30,.105,.045),leaf2,16);ob.rotation_euler=(0,.48*math.sin(a),a)
 for i in range(3):orb('Coconut',(x+.13*math.cos(i*2.1),y+.13*math.sin(i*2.1),h-.07),(.105,.1,.11),wood,14)
cube('Island rock',(0,0,-.46),(6.8,10.4,.72),sand,.26);cube('Green fringe',(0,0,-.06),(6.4,10,.22),dark,.31)
for i in range(14):cube('Velvet stripe',(0,-4.7+i*.72,.065),(5.8,.73,.09),grass if i%2 else light,.01)
for side in [-1,1]:cube('Side rail',(side*2.98,0,.20),(.20,9.7,.28),wood,.05)
for side in [-1,1]:cube('End rail',(0,side*4.82,.20),(6.1,.20,.28),wood,.05)
cube('Sand bunker',(-1.6,1.1,.125),(1.65,1.85,.035),sand,.14)
cube('Cushion barrier',(1.38,1.6,.3),(.95,.24,.48),red,.08)
# Hero ball is clearly visible in thumbnail; a narrow dimpled surface modulation and stripe.
ball=orb('Hero golf ball',(-.56,-2.77,.49),(.36,.36,.36),white,64)
n=white.node_tree.nodes.new('ShaderNodeTexVoronoi');n.inputs['Scale'].default_value=38;nm=white.node_tree.nodes.new('ShaderNodeBump');nm.inputs['Strength'].default_value=.29;nm.inputs['Distance'].default_value=.012;white.node_tree.links.new(n.outputs['Distance'],nm.inputs['Height']);white.node_tree.links.new(nm.outputs['Normal'],white.node_tree.nodes.get('Principled BSDF').inputs['Normal'])
disc('Cup outer',(.5,3.12,.115),.24,.03,white);disc('Cup inside',(.5,3.12,.136),.19,.018,hole)
disc('Flagpole',(.5,3.12,.95),.025,1.7,white,20)
for j in range(4):disc('Pole accent',(.5,3.12,.35+j*.4),.028,.19,red,20)
flag=cube('Red flag',(.83,3.12,1.68),(.65,.04,.37),red,.025)
# Putter behind the ball, with grip directed toward the corner.
head=cube('Putter head',(-.7,-3.35,.19),(.89,.25,.23),metal,.075)
cube('Putter insert',(-.7,-3.21,.21),(.62,.04,.12),blue,.02)
shaft=disc('Putter shaft',(-1.02,-3.35,.91),.036,1.5,metal,28);shaft.rotation_euler.y=-.28
grip=disc('Putter grip',(-1.25,-3.35,1.66),.065,.46,blue,24);grip.rotation_euler.y=-.28
# Berms, islands, flowers and beacon.
for x,y,h in [(-3.35,2.8,2.3),(3.38,2.5,2.6),(-3.52,-.8,1.8),(3.45,-1.0,1.9)]:
 orb('Sandy islet',(x,y,-.29),(.68,.85,.33),sand,24);orb('Lush cap',(x,y,-.07),(.60,.76,.23),grass,24);palm(x,y,h)
for i in range(18):
 x=random.choice([-1,1])*(3.12+random.random()*.25);y=random.uniform(-4.3,4.3);orb('Bloom',(x,y,.16),(.10,.10,.05),pink if i%2 else gold,12)
disc('Beacon stone',(2.5,4.45,.12),.40,.25,sand,24)
disc('Beacon tower',(2.5,4.45,.84),.28,1.45,white,32,.24)
disc('Beacon band',(2.5,4.45,1.13),.26,.19,red,32,.25)
disc('Beacon lamp',(2.5,4.45,1.68),.25,.3,gold,32)
disc('Beacon roof',(2.5,4.45,1.92),.40,.26,red,32,.02)
cube('Ocean plane',(0,0,-.87),(200,200,.12),ocean,0)
for i in range(24):
 x=random.choice([-1,1])*random.uniform(4,10);y=random.uniform(-5,7);cube('Sea glint',(x,y,-.793),(random.uniform(.25,.8),.035,.012),white,.006)
for n,loc,power,color,size in [('Warm key',(-5,-5,9),1250,(1,.81,.61),6),('Sun rim',(5,4,8),1650,(.46,.83,1),5),('Fill',(0,-6,5),650,(.9,1,.85),5)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(4.1,-8.4,5.2));cam=bpy.context.object;cam.rotation_euler=(Vector((0,-.45,.35))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=8.9
s=bpy.context.scene;s.camera=cam;s.world.color=(.18,.25,.33);s.view_settings.look='AgX - Medium High Contrast';s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False;s.render.resolution_x=840;s.render.resolution_y=560;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=str(out/'golf-cover.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'golf-cover.blend'));bpy.ops.render.render(write_still=True)
