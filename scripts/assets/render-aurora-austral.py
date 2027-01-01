"""Original low-poly southern night landscapes. Run Blender -b -t 4 -P this.py -- output."""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
def mat(name,c,em=0,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*c,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.72;p.inputs['Metallic'].default_value=metal
 p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=em;return m
def mesh(name,verts,faces,m):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o
def sphere(name,pos,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=pos);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m);return o
def cone(name,pos,r,depth,m):
 bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=r,radius2=0,depth=depth,location=pos);o=bpy.context.object;o.name=name;o.data.materials.append(m);return o
def box(name,pos,scale,m):
 bpy.ops.mesh.primitive_cube_add(size=2,location=pos);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m);return o
def aim(o,pos):o.rotation_euler=(Vector(pos)-o.location).to_track_quat('-Z','Y').to_euler()
def light(pos,power,col):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.size=8;aim(o,(0,2,0))
def mountain(x,depth,w,h,rock,snow,rng):
 # Broad irregular ridges with distinct snow cap
 y=depth;verts=[(x-w,y,0),(x-w*.65,y-.70,h*.36),(x-w*.23,y-.50,h*.76),(x,y,h),(x+w*.33,y-.40,h*.55),(x+w,y,0),(x,y+1.1,0),(x,y-.95,0)]
 mesh('Faceted mountain',verts,[(0,1,7),(1,2,7),(2,3,7),(3,4,7),(4,5,7),(5,6,7),(6,0,7),(0,1,2,3,6),(3,4,5,6)],rock)
 mesh('Snow cap',[(x-w*.27,y-.53,h*.73),(x,y-.02,h+.018),(x+w*.23,y-.32,h*.69),(x,y-.58,h*.73),(x-w*.04,y-.76,h*.40)],[(0,1,3),(1,2,3),(0,3,4),(3,2,4)],snow)
for scene in range(3):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);rng=random.Random(1200+scene)
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=768;s.render.resolution_y=460;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='Standard';s.render.film_transparent=False
 world=bpy.data.worlds.new('Austral night');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.012,.018,.05,1);world.node_tree.nodes['Background'].inputs[1].default_value=.4;s.world=world
 bpy.ops.object.camera_add(location=(0,-22,8));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=18.8;aim(cam,(0,4,4.35));s.camera=cam
 light((-6,-5,9),1700,(.46,.66,1));light((7,4,8),1100,(.6,.29,1))
 sky=mat('Night backdrop',[(.018,.033,.13),(.05,.018,.13),(.008,.06,.13)][scene],.9);box('Sky',(0,16,10),(20,.3,18),sky)
 moon=mat('Moon',(.91,.92,.72),1.7);star=mat('Starlight',(.73,.88,1),1.2)
 sphere('Moon',(-5.8,14,7.45),(.75,.15,.75),moon)
 for i in range(90):
  x=rng.uniform(-11,11);z=rng.uniform(4.8,12)
  if abs(x+5.8)<.8 and abs(z-7.45)<.8:continue
  r=rng.uniform(.016,.045);sphere('Star',(x,14,z),(r,.025,r),star)
 rock=mat('Slate',[(.105,.17,.29),(.11,.16,.21),(.14,.22,.33)][scene]);snow=mat('Snow',(.68,.82,.94),.08);water=mat('Water',[(.055,.20,.27),(.06,.11,.19),(.025,.26,.34)][scene],.06,.25)
 box('Water',(0,2,-.25),(20,16,.25),water)
 for i in range(9):mountain(-13+i*3.2,7+rng.random()*2,3.6,rng.uniform(2.1,4.8) if scene!=2 else rng.uniform(1.5,3.7),rock,snow,rng)
 bank=mat('Shore',(.055,.14,.19) if scene!=1 else (.06,.19,.12));box('Foreground bank',(0,-4,-.03),(20,1.9,.26),bank)
 if scene==1:
  bark=mat('Bark',(.24,.11,.07));pine=mat('Pine',(.045,.25,.18));pine2=mat('Pine light',(.09,.41,.3))
  for i in range(23):
   x=rng.uniform(-11,11);y=rng.uniform(-5,-1);h=rng.uniform(.8,2.6)
   box('Trunk',(x,y,.26),(.08,.08,.35),bark)
   for j in range(3):cone('Pine crown',(x,y,.51+j*h*.25),h*(.32-j*.055),h*.55,pine if j<2 else pine2)
 if scene==2:
  ice=mat('Ice',(.35,.73,.84),.06);black=mat('Penguin feathers',(.045,.065,.11));white=mat('Penguin chest',(.91,.93,.95));orange=mat('Feet and beak',(1,.49,.08))
  for i in range(9):box('Ice floe',(rng.uniform(-9,9),rng.uniform(-.8,3),.02),(rng.uniform(.35,1.2),.45,.12),ice)
  for x,y in [(-5,-2.45),(-4.1,-2.75),(4.8,-2.75),(5.8,-2.25)]:
   box('Penguin ice',(x,y,.035),(.52,.52,.11),ice);sphere('Penguin body',(x,y,.72),(.27,.23,.48),black);sphere('Chest',(x,y-.19,.66),(.19,.11,.35),white);sphere('Head',(x,y,1.10),(.22,.20,.23),black)
   sphere('Beak',(x,y-.21,1.03),(.10,.13,.055),orange)
   for dx in [-.11,.11]:sphere('Foot',(x+dx,y-.1,.25),(.10,.15,.055),orange)
 if scene==0:
  ice=mat('Iceberg',(.21,.61,.75),.05)
  for i in range(6):cone('Floating ice shard',(rng.uniform(-8,8),rng.uniform(0,3),.35),rng.uniform(.3,.7),rng.uniform(.35,1.0),ice)
 ripple=mat('Water glimmer',(.29,.64,.76),.3)
 for i in range(34):box('Water glimmer',(rng.uniform(-9,9),rng.uniform(-1.9,6),.007),(rng.uniform(.15,.55),.018,.007),ripple)
 s.render.filepath=str(out/('scene-%d.png'%scene));bpy.ops.render.render(write_still=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/('scene-%d.blend'%scene)))
