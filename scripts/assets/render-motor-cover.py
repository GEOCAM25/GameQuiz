"""Original Costa Nitro promotional render from our Blender-generated shells."""
import bpy,math,sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1])
def mat(name,col,rough=.45,metal=0,em=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if em:p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=em
 return m
rubber=mat('Rubber',(.018,.025,.047),.79);silver=mat('Anodized rims',(.48,.62,.73),.25,.65);glass=mat('Midnight windscreen',(.035,.14,.27),.22,.25)
white=mat('Bright lamps',(.85,.96,1),.28,0,2);red=mat('Coral paint',(.95,.045,.12),.32,.12);blue=mat('Blue paint',(.02,.62,.85),.31,.12);yellow=mat('Lemon trim',(1,.65,.045),.38);cyan=mat('Neon road',(.015,.82,1),.28,0,2)
road=mat('Midnight asphalt',(.065,.083,.15),.88);purple=mat('Barrier violet',(.15,.065,.30),.65);dark=mat('City purple',(.035,.045,.14),.74);pink=mat('Magenta neon',(.95,.04,.38),.5,0,1.8)
def box(name,loc,dim,m,bevel=0,parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name=name;o.parent=parent;o.location=loc;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:mod=o.modifiers.new('Rounded','BEVEL');mod.width=bevel;mod.segments=3
 return o
def ball(name,loc,scale,m,parent=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12);o=bpy.context.object;o.name=name;o.parent=parent;o.location=loc;o.scale=scale;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=True
 return o
def cyl(name,loc,r,d,m,parent):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=d);o=bpy.context.object;o.parent=parent;o.name=name;o.location=loc;o.rotation_euler.y=math.pi/2;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=True
 return o
objs={o.name.split(' ·')[0]:o for o in bpy.context.scene.objects if o.type=='MESH'}
for k,o in list(objs.items()):
 if k not in ['sport','formula']:bpy.data.objects.remove(o,do_unlink=True)
def car(id,center,angle,m,formula=False):
 root=bpy.data.objects.new(id+' assembled',None);bpy.context.collection.objects.link(root);root.location=center;root.rotation_euler.z=angle
 o=objs[id];o.parent=root;o.location=(0,0,0);o.data.materials.clear();o.data.materials.append(m)
 for side in (-1,1):
  for y in (-1.25,1.25):
   cyl('Tire',(side*.99,y,.44),.445,.39,rubber,root);cyl('Rim',(side*1.19,y,.44),.27,.055,silver,root);cyl('Hub',(side*1.227,y,.44),.105,.06,m,root)
  ball('Headlight',(side*.64,1.65,.77),(.28,.24,.14),white,root)
  ball('Rear light',(side*.65,-1.69,.73),(.22,.13,.12),pink,root)
 box('Underbody',(0,0,.42),(1.5,3.55,.23),rubber,.08,root)
 ball('Cockpit',(0,-.20,1.02),(.76 if not formula else .39,.95,.44),glass,root)
 if not formula:
  for side in (-1,1):
   ball('Playful eye',(side*.32,.56,1.12),(.24,.13,.2),white,root);ball('Pupil',(side*.32+.025,.67,1.14),(.10,.065,.105),glass,root)
  box('White racing stripe',(0,1.21,.98),(.18,.92,.035),yellow,.017,root)
  box('Front grille',(0,1.93,.62),(.81,.11,.19),rubber,.035,root)
  for x in (-.24,0,.24):box('Chrome grille',(x,1.995,.62),(.055,.025,.12),silver,.006,root)
 else:
  ball('Pilot helmet',(0,-.20,1.19),(.33,.33,.34),yellow,root)
  box('Nose stripe',(0,1.10,.83),(.13,1.16,.025),yellow,.012,root)
  box('Cockpit dorsal fin',(0,-.89,.89),(.16,.72,.30),m,.05,root)
 box('Rear spoiler',(0,-1.67,1.18),(1.85,.46,.12),rubber,.05,root)
 for x in (-.59,.59):box('Spoiler legs',(x,-1.67,.99),(.13,.18,.4),m,.035,root)
 if formula:box('Front wing',(0,1.94,.52),(2.15,.33,.10),rubber,.035,root)
 return root
car('sport',(-.58,-1,0),-.14,red);car('formula',(2.37,-3.6,0),.10,blue,True)
box('Track',(0,0,-.13),(10,35,.25),road)
for x in (-4.2,4.2): 
 box('Side rail',(x,0,.35),(.42,35,.67),purple,.09)
 box('Glowing edge',(x,0,.72),(.30,35,.08),cyan,.025)
for y in range(-16,16,3):
 box('Dash',(0,y,.018),(.12,1.6,.025),white)
 for side in (-1,1):box('Curb',(side*3.92,y,.035),(.38,1.4,.07),yellow if y%2 else white,.025)
for side in (-1,1):
 for i in range(7):
  y=-10+i*3.8;h=2.8+2.8*(.5+.5*math.sin(i*4+side))
  box('Neon towers',(side*(6.0+(i%2)),y,h/2),(2.1,2.5,h),dark,.08)
  for j in range(1,int(h/.8)): box('Window band',(side*4.96 if i%2==0 else side*5.96,y,j*.8),(.055,1.9,.14),cyan if i%2 else pink)
for x in (-4.8,4.8):box('Portal pillar',(x,-6,2.6),(.40,.65,5.2),purple,.08);box('Portal light',(x,-5.64,2.5),(.17,.07,4.7),cyan)
box('Portal crossbar',(0,-6,5.2),(10,.65,.4),purple,.08);box('Portal LED',(0,-5.64,5.2),(9.9,.07,.20),pink)
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,power,col,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=col;d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;point(o,(0,0,.6))
area('Warm key',(-4,5,7),1750,(1,.67,.56),5);area('Ice rim',(4,-5,5),1600,(.25,.7,1),4);area('Face softbox',(1,6,3),750,(.9,.96,1),4)
d=bpy.data.cameras.new('Cover camera');o=bpy.data.objects.new('Cover camera',d);bpy.context.collection.objects.link(o);o.location=(3.65,7.1,2.80);point(o,(.50,-.8,.8));d.lens=42
scene=bpy.context.scene;scene.camera=o;scene.render.engine='CYCLES';scene.cycles.samples=192;scene.cycles.use_denoising=False;scene.render.resolution_x=600;scene.render.resolution_y=400;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out.resolve());scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.063,.057,.18,1);scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.48;scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.render.render(write_still=True)
if len(sys.argv[sys.argv.index('--')+1:])>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[-1]).resolve()))
