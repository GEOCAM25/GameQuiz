import bpy, math, os, random
from math import pi,sin,cos
from mathutils import Vector
out=os.environ.get('HOOP_OUTPUT',os.path.abspath('tools/hoop-render'));os.makedirs(out,exist_ok=True);bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=480;s.render.resolution_y=420;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.film_transparent=True;s.view_settings.view_transform='AgX'
def mat(n,c,rough=.4,metal=0,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emit
 return m
def add(o,m):o.data.materials.append(m);return o
def box(n,l,d,m,b=.08):
 bpy.ops.mesh.primitive_cube_add(size=1,location=l);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);add(o,m);be=o.modifiers.new('Soft edge','BEVEL');be.width=b;be.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def uv(n,l,d,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=l);o=bpy.context.object;o.name=n;o.scale=d;add(o,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def rod(n,a,b,r,m):
 a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=d.length,location=(a+b)/2);o=bpy.context.object;o.name=n;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();add(o,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def tor(n,l,R,r,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=10,location=l,major_radius=R,minor_radius=r,rotation=rot);o=bpy.context.object;o.name=n;add(o,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def light(l,e,size,point=(0,0,1)):
 bpy.ops.object.light_add(type='AREA',location=l);o=bpy.context.object;o.data.energy=e;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-8,3));cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO'
def camera(at,loc,scale):
 cam.location=loc;cam.rotation_euler=(Vector(at)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
light((-5,-6,8),1000,5);light((5,-2,7),700,4);light((0,5,7),900,4)
orange=mat('Pebble orange',(.95,.29,.035),.48);dark=mat('Rubber charcoal',(.035,.025,.06),.62);white=mat('Warm white',(.95,.93,.83));gold=mat('Warm yellow',(.95,.64,.06),.28);blue=mat('Electric blue',(.08,.39,.92),.28);purple=mat('Court purple',(.27,.10,.56));teal=mat('Court teal',(.06,.61,.58));red=mat('Rim coral',(.96,.11,.06),.22,.25);silver=mat('Brushed steel',(.42,.59,.71),.3,.6);navy=mat('Dark blue',(.045,.085,.21));fur=mat('Raccoon fur',(.44,.50,.56));face=mat('Raccoon cream',(.88,.83,.68));black=mat('Eye mask',(.09,.12,.18));pink=mat('Cheek coral',(.95,.27,.29));neon=mat('Glow teal',(.10,.9,.85),.3,emit=1.5)
collections=[]
def register(name,objs):
 col=bpy.data.collections.new('ORBITAL · '+name);s.collection.children.link(col)
 for o in objs:
  for p in list(o.users_collection):p.objects.unlink(o)
  col.objects.link(o)
 collections.append(col);return col
def hide(col):col.hide_render=True
def render(name,res=(480,420)):
 s.render.resolution_x,s.render.resolution_y=res;s.render.filepath=os.path.join(out,name+'.png')
 if not (os.environ.get('HOOP_REUSE_BASE') and os.path.isfile(s.render.filepath) and not (name.startswith('court-') and os.environ.get('HOOP_REBUILD_COURTS')) and not (name.startswith('ball-') and os.environ.get('HOOP_REBUILD_BALL'))):bpy.ops.render.render(write_still=True)
def current(before):return [o for o in bpy.data.objects if o not in before and o.type=='MESH']
# Detailed pebbled ball with four independent rotational poses.
before=set(bpy.data.objects);ball=uv('Basketball leather',(0,0,0),(.88,.88,.88),orange)
# Thin circumferential rubber seams at different angles.
tor('Ball seam equator',(0,0,0),.872,.022,dark);tor('Ball meridian',(0,0,0),.872,.023,dark,(pi/2,0,.42));tor('Ball curved seam',(0,0,0),.872,.018,dark,(.84,.63,0))
# Tiny raised grain relief with sparse stylized pebbles.
rng=random.Random(8)
for i in range(42):
 a=rng.random()*2*pi;z=rng.uniform(-.8,.8);r=(.87*.87-z*z)**.5;uv('Pebble',(r*cos(a),r*sin(a),z),(.025,.025,.025),orange)
objs=current(before);ballcol=register('Basketball',objs);parent=bpy.data.objects.new('Ball rotation rig',None);ballcol.objects.link(parent)
for o in objs:o.parent=parent
camera((0,0,0),(0,-6,1.0),2.05)
for j in range(4):
 parent.rotation_euler=(.1+j*.27,.28+j*.42,j*.53);parent.keyframe_insert('rotation_euler',frame=1+j*6)
parent.rotation_euler=(.1,.28,0);parent.keyframe_insert('rotation_euler',frame=25)
# Actual keyed frame changes, not just transform changes at frame 1.
light((0,-4,-3),260,4,(0,0,0));ball_fill=bpy.context.object
for j in range(4):
 s.frame_set(1+j*6);render('ball-'+str(j),(280,280))
s.frame_set(1);bpy.data.objects.remove(ball_fill,do_unlink=True);hide(ballcol)
# Backboard and goal model: front visible padded edges, square and metal mount.
before=set(bpy.data.objects);box('Padded backboard border',(0,0,1.35),(2.22,.24,1.40),navy,.12);box('Board enamel',(0,-.15,1.35),(2.05,.10,1.22),white,.065)
for x in [-.43,.43]:box('Target sides',(x,-.22,1.37),(.055,.03,.50),red,.015)
for z in [1.10,1.62]:box('Target horizontal',(0,-.22,z),(.90,.03,.055),red,.015)
box('Rim mount',(0,-.20,.77),(.46,.19,.18),red,.04);box('Padding',(0,.02,.57),(2.12,.26,.15),blue,.04);box('Post',(0,.17,-.40),(.35,.31,1.75),silver,.04);box('Post padding',(0,-.02,-.55),(.53,.36,1.2),blue,.09)
col=register('Backboard',current(before));camera((0,0,.55),(0,-8,1.02),3.10);render('backboard',(320,420));hide(col)
# Mascot, jersey number and cute large expressive face.
before=set(bpy.data.objects);uv('Body',(0,0,.74),(.46,.34,.55),fur);uv('Jersey',(0,-.04,.76),(.47,.36,.42),blue);uv('Head',(0,0,1.45),(.59,.47,.49),fur)
for x in [-.47,.47]:uv('Ear',(x,0,1.78),(.20,.14,.20),fur);uv('Ear inner',(x,-.12,1.78),(.12,.05,.12),face);uv('Eye mask',(x*.52,-.39,1.49),(.26,.09,.19),black);uv('Eye white',(x*.49,-.46,1.52),(.15,.06,.15),white);uv('Pupil',(x*.49+.03,-.52,1.52),(.067,.025,.078),navy);uv('Glint',(x*.49+.012,-.54,1.55),(.024,.011,.024),white);uv('Cheek',(x*.82,-.41,1.27),(.09,.04,.06),pink)
uv('Muzzle',(0,-.43,1.29),(.24,.10,.13),face);uv('Nose',(0,-.54,1.36),(.09,.035,.07),black)
for x in [-.28,.28]:uv('Shoe',(x,-.03,.20),(.26,.34,.14),red);uv('Sole',(x,-.05,.13),(.27,.33,.06),white);uv('Knee',(x,0,.39),(.16,.17,.22),fur)
for x in [-.49,.49]:uv('Hand',(x,-.15,.79),(.15,.17,.20),fur)
# jersey numerals made of rods.
rod('Jersey number 1',(-.12,-.38,.63),(-.12,-.38,.94),.026,white);rod('Jersey number 0a',(.05,-.38,.65),(.05,-.38,.92),.025,white);rod('Jersey number 0b',(.20,-.38,.65),(.20,-.38,.92),.025,white);rod('Jersey number 0c',(.06,-.38,.92),(.19,-.38,.92),.025,white);rod('Jersey number 0d',(.06,-.38,.65),(.19,-.38,.65),.025,white)
for j in range(6):uv('Raccoon tail',(0.1+j*.11,.36+j*.05,.55+j*.02),(.16,.21,.13),fur if j%2==0 else black)
objs=current(before);col=register('Maki mascot',objs);camera((0,0,.95),(0,-7,2.2),2.65);render('mascot',(360,360))
for o in objs:
 if o.name.split('.')[0]=='Hand':
  old=o.location.copy();o.keyframe_insert('location',frame=1);o.location.z+=.57;o.location.x*=1.18;o.keyframe_insert('location',frame=12);o.location=old;o.keyframe_insert('location',frame=24)
s.frame_set(12);render('mascot-cheer',(360,360));s.frame_set(1);hide(col)
# Three original court sets with different architecture and colors; no text or goal,
# so the interactive rim can sit anywhere without a collision/render discrepancy.
palettes={
 'sunset':(mat('Sunset court',(.37,.18,.40)),mat('Sunset buildings',(.20,.11,.32)),mat('Sunset windows',(.98,.54,.12),emit=.8),mat('Sunset sky',(.70,.27,.29),emit=.35)),
 'neon':(mat('Night court',(.055,.15,.30)),mat('Night buildings',(.031,.06,.18)),neon,mat('Night sky',(.055,.075,.23),emit=.28)),
 'arena':(mat('Arena hardwood',(.71,.39,.15)),mat('Arena stands',(.18,.28,.40)),gold,mat('Arena wall',(.09,.19,.31),emit=.26))}
for name,(floor,build,window,sky) in palettes.items():
 before=set(bpy.data.objects);rng=random.Random(123+len(name));box('Court floor',(0,0,-.12),(17,19,.23),floor,.02);box('Far backdrop',(0,5.8,4.7),(17,.2,10),sky,.025)
 # painted perspective court lines on ground
 for x in [-4.4,4.4]:box('Court boundary',(x,0,.015),(.055,9,.025),white,.01)
 for y in [-4.35,4.35]:box('Court baseline',(0,y,.016),(9,.055,.025),white,.01)
 box('Half court',(0,-.1,.016),(9,.06,.025),white,.01);tor('Center circle',(0,-.1,.026),1.42,.036,white)
 for x in [-1.32,1.32]:box('Painted key side',(x,2.78,.022),(.055,3.0,.025),white,.008)
 box('Free throw line',(0,1.31,.022),(2.65,.055,.025),white,.008)
 for k in range(18):
  a=pi+k*pi/18;b=pi+(k+1)*pi/18
  rod('Three point arc',(3.32*cos(a),3.15+3.32*sin(a),.025),(3.32*cos(b),3.15+3.32*sin(b),.025),.025,white)
 if name=='arena':
  plank=mat('Hardwood plank seam',(.28,.15,.065),.6)
  for i in range(29):box('Hardwood thin plank seam',(-5.6+i*.4,0,.009),(.009,10,.008),plank,.002)
 else:
  for z in [.28,1.05]:rod('Court fence rail',(-6.7,3.86,z),(6.7,3.86,z),.035,silver)
  for i in range(23):rod('Fence vertical post',(-6.6+i*.6,3.85,.08),(-6.6+i*.6,3.85,1.08),.025,silver)
  for x in [-6.6,-3.3,0,3.3,6.6]:rod('Fence main post',(x,3.86,.02),(x,3.86,1.3),.05,navy)
 for i in range(7):
  x=-5.8+i*1.87;h=rng.uniform(1.4,3.7) if name!='arena' else 2.1
  box('Court skyline' if name!='arena' else 'Arena stands',(x,4.7,h/2),(1.60,1.2,h),build,.12)
  for k in range(3):
   for j in range(2):
    z=.46+k*.63
    if z<h-.2:box('Lit window or seat',(x-.35+j*.7,4.07,z),(.37,.055,.28),window,.035)
 # benches and side-posts at outer boundaries
 for x in [-5.1,5.1]:
  box('Bench',(x,1.6,.36),(.95,2.2,.20),navy,.06);box('Bench back',(x,.65,.66),(.95,.18,.62),blue,.05)
  rod('Court light pole',(x,3.1,.1),(x,3.1,3.65),.075,silver);box('Court lamp',(x,3.1,3.62),(.85,.40,.22),window,.06)
 if name=='sunset':uv('Sun',(3.4,5.56,4.7),(.9,.09,.9),window)
 if name=='neon':
  for j in range(7):box('Neon skyline stripe',(-5.8+j*1.87,4.04,.3),(.10,.04,.52),neon,.015)
  for x in [-5,5]:box('Neon strip',(x,-.4,.18),(.08,8,.09),neon,.01)
 if name=='arena':
  for i in range(15):
   x=-6.1+i*.87
   for j in range(2):
    yy=3.98+j*.23;zz=1.02+j*.65;
    uv('Crowd spectator head',(x+.06*(j%2),yy,zz+.25),(.13,.125,.14),face if (i+j)%3 else fur)
    box('Crowd jersey',(x,yy,zz),(.27,.23,.25),[blue,red,teal,gold][(i+j)%4],.07)
  for i in range(9):box('Arena upper stadium light',(-5+i*1.25,4.4,3.55),(.8,.25,.15),white,.04)
 col=register('Court '+name,current(before));camera((0,0,1.1),(0,-12,5.8),11.5);render('court-'+name,(640,540));hide(col)
# Reusable project file with separate scenes represented by collections.
for i,col in enumerate(collections):
 col.hide_render=(i!=len(collections)-1)
 # Render sets as individual editing collections; keep all except one hidden in viewport by default.
 col.hide_viewport=(i!=len(collections)-1)
s.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'orbital-models.blend'))
