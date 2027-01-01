import bpy, math, os
from mathutils import Vector
from math import pi,sin,cos
out=os.environ.get('REEF_OUTPUT',os.path.abspath('tools/reef-render'));os.makedirs(out,exist_ok=True);bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=360;s.render.resolution_y=300;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.film_transparent=True;s.view_settings.view_transform='AgX'
def mat(n,c,rough=.4,metal=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def add(o,m):o.data.materials.append(m);return o
def uv(n,l,r,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=l);o=bpy.context.object;o.name=n;o.scale=r;add(o,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def box(n,l,d,m,b=.065):
 bpy.ops.mesh.primitive_cube_add(size=1,location=l);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);add(o,m);be=o.modifiers.new('Rounded edges','BEVEL');be.width=b;be.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def cy(n,l,r,d,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=d,location=l,rotation=rot);o=bpy.context.object;o.name=n;add(o,m);be=o.modifiers.new('Soft rim','BEVEL');be.width=.035;be.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def tor(n,l,r,minor,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=12,location=l,major_radius=r,minor_radius=minor,rotation=rot);o=bpy.context.object;o.name=n;add(o,m);return o
def fin(n,verts,m):
 me=bpy.data.meshes.new(n);me.from_pydata(verts,[],[(0,i,i+1) for i in range(1,len(verts)-1)]);me.update();o=bpy.data.objects.new(n,me);s.collection.objects.link(o);add(o,m);o.modifiers.new('Fin thickness','SOLIDIFY').thickness=.08;b=o.modifiers.new('Rounded fin','BEVEL');b.width=.045;b.segments=3;return o
def light(l,e,size):
 bpy.ops.object.light_add(type='AREA',location=l);o=bpy.context.object;o.data.energy=e;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.75))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3,-8,4.0));cam=bpy.context.object;cam.data.type='ORTHO';s.camera=cam
def camera(at=(0,0,.8),scale=3.5,loc=(3,-8,4)):
 cam.location=loc;cam.rotation_euler=(Vector(at)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
light((-4,-4,7),650,4);light((4,-2,4),500,4);light((2,4,5),700,3)
white=mat('Pearl white',(.97,.94,.85),.23);dark=mat('Dark pupils',(.04,.035,.08),.28);gold=mat('Treasure gold',(.97,.66,.04),.28,.55);wood=mat('Weathered chest',(.34,.14,.055),.57);orange=mat('Coral orange',(.98,.25,.055));blue=mat('Lagoon blue',(.035,.45,.88),.25);green=mat('Turtle green',(.16,.63,.24));shell=mat('Shell olive',(.24,.39,.09));pink=mat('Coral pink',(.94,.09,.38));purple=mat('Violet',(.49,.15,.78));mint=mat('Mint',(.13,.80,.64));silver=mat('Aluminum',(.74,.79,.83),.25,.65);glass=mat('Sea glass',(.14,.61,.41),.21,.12);plastic=mat('Bottle teal',(.12,.75,.86),.33);brown=mat('Boot brown',(.27,.10,.04),.7)
def clear():
 for o in list(bpy.data.objects):
  if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
def eye(x,y,z,r=.11):
 uv('Eye white',(x,y,z),(r,r*.62,r),white);uv('Pupil',(x+.025,y-.063,z+.015),(r*.48,r*.26,r*.50),dark);uv('Eye glint',(x+.005,y-.09,z+.04),(r*.18,r*.10,r*.18),white)
def fish(col,stripes=False):
 uv('Fish body',(0,0,.76),(1.05,.40,.54),col)
 fin('Tail',[(-.74,-.02,.76),(-1.48,-.07,1.26),(-1.26,0,.76),(-1.48,.05,.28)],col)
 fin('Dorsal',[(-.48,0,1.11),(.15,0,1.47),(.53,0,1.09)],col)
 fin('Pectoral',[(-.17,-.33,.77),(-.70,-.61,.46),(.22,-.41,.48)],col)
 eye(.67,-.31,.91,.15)
 if stripes:
  for x in [-.37,.20]:uv('Cream stripe',(x,-.34,.77),(.14,.085,.43),white);uv('Dark stripe edge',(x+.12,-.33,.77),(.045,.085,.39),dark)
 uv('Mouth',(.92,-.20,.64),(.10,.10,.055),dark)
def clown():fish(orange,True)
def bluefish():fish(blue,False);uv('Yellow tail tip',(-1.38,0,.77),(.13,.08,.25),gold)
def turtle():
 uv('Shell',(0,0,.83),(.83,.67,.49),shell);uv('Shell top',(0,0,1.04),(.69,.55,.32),green);uv('Head',(.92,0,.75),(.38,.31,.29),mint);eye(1.03,-.24,.85,.105)
 for y in [-.54,.54]:
  for x in [-.34,.45]:uv('Flipper',(x,y,.57),(.37,.23,.12),mint)
 for i in range(6):a=i*pi/3;uv('Shell tile',(.40*cos(a),.36*sin(a),1.27),(.15,.13,.05),gold)
def seahorse():
 for i in range(10):
  a=-1.3+i*.25;x=.05+.36*cos(a);z=.30+i*.11;uv('Body segment',(x,0,z),(.17,.16,.17),gold)
 uv('Head',(.25,0,1.31),(.36,.24,.29),orange);uv('Snout',(.65,0,1.22),(.31,.14,.13),orange);eye(.30,-.19,1.40,.10)
 for i in range(8):
  a=i*pi/4;uv('Curled tail',(-.13+.26*cos(a),0,.37+.26*sin(a)),(.11,.11,.11),gold)
 fin('Back fin',[(-.13,0,.79),(-.48,0,1.06),(-.32,0,.58)],pink)
def octopus():
 uv('Head',(0,0,1.03),(.65,.52,.63),purple);eye(.23,-.45,1.15,.16);eye(-.23,-.45,1.15,.16)
 for i in range(8):
  a=i*pi/4
  for j in range(5):u=j/4;r=.35+.65*u;uv('Tentacle',(r*cos(a),r*sin(a),.53-.29*u+.07*sin(j)),(.17-.018*j,.17-.018*j,.17),purple)
def ray():
 fin('Ray wings',[(.9,0,.73),(.1,-1.15,.72),(-.84,-.65,.7),(-.60,0,.7),(-.84,.65,.7),(.1,1.15,.72)],blue);uv('Ray center',(0,0,.81),(.76,.28,.22),blue);eye(.46,-.20,.89,.09)
 for i in range(6):uv('Ray tail',(-.73-i*.14,.05*sin(i),.74),(.12,.045,.05),blue)
def star():
 ring=[]
 for j in range(10):a=pi/2+j*pi/5;r=1 if j%2==0 else .43;ring.append((r*cos(a),r*sin(a),.38))
 fin('Starfish',[(0,0,.38)]+ring+[ring[0]],pink);uv('Star center',(0,0,.49),(.35,.35,.16),orange)
 for a in range(5):x=.62*cos(pi/2+a*2*pi/5);y=.62*sin(pi/2+a*2*pi/5);uv('Star texture',(x,y,.44),(.09,.09,.055),gold)
def chest():
 box('Chest base',(0,0,.45),(1.75,1.08,.78),wood,.12);box('Gold lid',(0,0,.94),(1.78,1.08,.31),gold,.1)
 for x in [-.60,.60]:box('Gold band',(x,0,.98),(.17,1.12,.34),gold,.04);box('Gold front strip',(x,-.53,.49),(.16,.09,.82),gold,.035)
 box('Lock plate',(0,-.60,.66),(.34,.12,.34),gold,.04);uv('Lock',(0,-.68,.66),(.08,.025,.08),dark)
def coin():
 cy('Gold coin',(0,0,.80),.72,.18,gold,(pi/2,0,0));tor('Embossed edge',(0,-.12,.80),.60,.05,gold,(pi/2,0,0));uv('Sun coin relief',(0,-.13,.80),(.27,.05,.27),gold)
 for j in range(8):a=j*pi/4;uv('Sun ray',(.41*cos(a),-.14,.80+.41*sin(a)),(.045,.035,.045),white)
def gem():
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.76,location=(0,0,.8));o=bpy.context.object;o.name='Faceted gem';o.scale=(.9,.66,1);add(o,purple)
 uv('Gem sparkle',(.35,-.45,1.05),(.11,.05,.11),white)
def pearl():
 uv('Shell base',(0,0,.38),(.95,.66,.27),pink);uv('Shell lid',(0,.18,.88),(.96,.25,.46),pink);uv('Pearl',(0,-.13,.67),(.40,.40,.40),white)
 for x in [-.55,-.28,.0,.28,.55]:uv('Shell rib',(x,-.57,.40),(.045,.08,.21),gold)
def plast():
 cy('Plastic bottle',(0,0,.78),.34,1.18,plastic);uv('Shoulder',(0,0,1.34),(.34,.34,.20),plastic);cy('Neck',(0,0,1.53),.14,.25,plastic);cy('Cap',(0,0,1.70),.17,.16,blue);cy('Label',(0,0,.81),.35,.36,white)
 for z in [.32,.48,1.06]:tor('Plastic ridge',(0,0,z),.32,.025,plastic)
def can():
 cy('Aluminium can',(0,0,.79),.39,1.30,silver);cy('Color band',(0,0,.79),.40,.60,red:=mat('Can red',(.92,.06,.09)));tor('Can top',(0,0,1.45),.34,.04,silver);tor('Opening tab',(0,-.04,1.48),.12,.035,dark)
def glassbottle():
 cy('Glass bottle',(0,0,.73),.34,1.10,glass);uv('Bottle shoulder',(0,0,1.20),(.34,.34,.24),glass);cy('Narrow neck',(0,0,1.47),.125,.42,glass);tor('Glass rim',(0,0,1.68),.135,.037,glass);cy('Paper label',(0,0,.82),.35,.46,white)
def boot():
 box('Boot sole',(.21,0,.21),(1.42,.66,.23),dark,.1);box('Boot foot',(.18,0,.49),(1.29,.59,.48),brown,.15);box('Boot shaft',(-.27,0,.94),(.48,.61,.89),brown,.11);box('Boot opening',(-.27,0,1.40),(.50,.62,.12),dark,.07);forbidden=False
def net():
 tor('Lost rope coil',(0,0,.45),.64,.16,brown);tor('Lost rope inner',(0,0,.45),.36,.14,brown)
 for j in range(5):box('Net line',(-.52+j*.25,0,.68),(.045,1.05,.045),cream:=mat('Net cream',(.65,.53,.29)),.015);box('Net cross',(0,-.5+j*.25,.69),(1.05,.045,.045),cream,.015)
def captain():
 uv('Otter body',(0,0,.62),(.47,.4,.56),brown);uv('Belly',(0,-.33,.63),(.31,.10,.38),white);uv('Head',(0,0,1.35),(.60,.49,.5),brown)
 for x in [-.47,.47]:uv('Ear',(x,0,1.64),(.19,.14,.18),brown);uv('Hand',(x,-.10,.68),(.17,.19,.19),brown)
 for x in [-.23,.23]:eye(x,-.43,1.42,.13);uv('Boot',(x,-.02,.13),(.23,.29,.14),dark)
 uv('Muzzle',(0,-.45,1.20),(.26,.08,.14),white);uv('Nose',(0,-.51,1.28),(.09,.035,.065),dark)
 box('Captain hat band',(0,0,1.72),(1.18,.78,.25),blue,.10);uv('Captain hat crown',(0,0,1.94),(.49,.39,.29),blue);uv('Gold badge',(0,-.42,1.78),(.10,.05,.09),gold);uv('Neck scarf',(0,0,.94),(.47,.36,.10),pink)
builders={'clown':clown,'bluefish':bluefish,'turtle':turtle,'seahorse':seahorse,'octopus':octopus,'ray':ray,'starfish':star,'chest':chest,'coin':coin,'gem':gem,'pearl':pearl,'plastic':plast,'can':can,'glass':glassbottle,'boot':boot,'net':net,'captain':captain}
# Preserve each reusable model in its own Blender collection. Animated models
# include a 24-frame cyclic pose, plus a transparent second pose for the web.
s.frame_start=1;s.frame_end=24
animated={'clown','bluefish','turtle','seahorse','octopus','ray','starfish','captain'}
collections=[]
def key_vec(obj,prop,delta):
 orig=tuple(getattr(obj,prop));alternate=tuple(a+b for a,b in zip(orig,delta))
 for frame,value in ((1,orig),(12,alternate),(24,orig)):
  setattr(obj,prop,value);obj.keyframe_insert(data_path=prop,frame=frame)
def shape(obj,fn):
 if obj.type!='MESH':return
 base=obj.shape_key_add(name='Rest');pose=obj.shape_key_add(name='Swim pose')
 for i,v in enumerate(base.data):pose.data[i].co=fn(v.co.copy())
 for frame,val in [(1,0),(12,1),(24,0)]:pose.value=val;pose.keyframe_insert(data_path='value',frame=frame)
def animate(name,objs):
 for i,o in enumerate(objs):
  part=o.name.split('.')[0]
  if name in ('clown','bluefish'):
   if part=='Tail':
    shape(o,lambda v:Vector((v.x,v.y+(.74+v.x)*.38,v.z+(.74+v.x)*.10)))
   elif part=='Pectoral':shape(o,lambda v:Vector((v.x,v.y-(v.x+.17)*.24,v.z+(.77-v.z)*.42)))
   elif part=='Yellow tail tip':key_vec(o,'location',(0,-.24,-.06))
  elif name=='turtle' and part=='Flipper':key_vec(o,'rotation_euler',(.48 if o.location.y<0 else -.48,0,.10 if o.location.x<0 else -.10))
  elif name=='seahorse':
   if part=='Back fin':shape(o,lambda v:Vector((v.x,v.y+(-.13-v.x)*.65,v.z)))
   elif part=='Curled tail':key_vec(o,'location',(0,.10*sin(i),.035*cos(i)))
  elif name=='octopus' and part=='Tentacle':
   r=math.hypot(o.location.x,o.location.y);key_vec(o,'location',(0,0,max(0,r-.34)*(.32+.18*sin(i*.7))))
  elif name=='ray':
   if part=='Ray wings':shape(o,lambda v:Vector((v.x,v.y,v.z+abs(v.y)*.33)))
   elif part=='Ray tail':key_vec(o,'location',(0,.035*sin(i),.025*cos(i)))
  elif name=='starfish' and part=='Starfish':shape(o,lambda v:Vector((v.x,v.y,v.z+max(0,(v.x*v.x+v.y*v.y)**.5-.3)*.27*sin(math.atan2(v.y,v.x)*2))))
  elif name=='captain':
   if part=='Hand':key_vec(o,'location',(.13 if o.location.x>0 else -.13,-.05,.47))
   elif part=='Boot':key_vec(o,'rotation_euler',(0,.12 if o.location.x>0 else -.12,0))
for name,fn in builders.items():
 s.frame_set(1)
 before=set(bpy.data.objects);fn();objs=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
 col=bpy.data.collections.new('REEF · '+name);s.collection.children.link(col)
 for o in objs:
  for old in list(o.users_collection):old.objects.unlink(o)
  col.objects.link(o)
 if name=='captain':camera((0,0,1.0),3.05,(2,-7,3))
 elif name in ['plastic','can','glass','boot']:camera((0,0,.8),2.7,(2,-7,3.4))
 elif name in ['starfish','ray','net']:camera((0,0,.7),3.15,(1,-5,6))
 else:camera((0,0,.83),3.55,(1,-8,3.1))
 if not os.environ.get('REEF_REUSE_BASE') or not os.path.isfile(os.path.join(out,name+'.png')):
  s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True)
 if name in animated:
  animate(name,objs);s.frame_set(12)
  s.render.filepath=os.path.join(out,name+'-swim.png');bpy.ops.render.render(write_still=True)
 s.frame_set(1);col.hide_render=True;collections.append(col)
# Arrange the editable collections as a specimen sheet in the project file.
# Parent each prop to an empty, keeping all transform and shape-key animations.
for i,col in enumerate(collections):
 parent=bpy.data.objects.new(col.name+' · rig',None);col.objects.link(parent)
 for o in list(col.objects):
  if o!=parent:o.parent=parent
 parent.location=((i%5-2)*3.2,(i//5-1.5)*3.1,0)
 col.hide_render=False
camera((0,0,.4),20,(9,-20,18));s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'reef-props.blend'))
