"""Original Blender models and scenes for Penales Copa; no external assets."""
import bpy,math,random,sys,pathlib
from mathutils import Vector
from math import sin,cos,pi
out=pathlib.Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/penalty-cup')
out.mkdir(parents=True,exist_ok=True)
rng=random.Random(42)
def material(name,col,metal=0,rough=.42,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if emit:p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
 return m
def finish(o,m):
 o.data.materials.append(m)
 return o
def cube(name,pos,dims,m,bevel=.06):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:mod=o.modifiers.new('rounded geometry','BEVEL');mod.width=bevel;mod.segments=3;o.modifiers.new('weighted normals','WEIGHTED_NORMAL')
 return finish(o,m)
def blob(name,pos,dims,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=pos);o=bpy.context.object;o.name=name;o.scale=dims
 for p in o.data.polygons:p.use_smooth=True
 return finish(o,m)
def pipe(name,a,b,r,m):
 a,b=Vector(a),Vector(b);direction=b-a
 bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=r,depth=direction.length,location=(a+b)/2)
 o=bpy.context.object;o.name=name;o.rotation_euler=direction.to_track_quat('Z','Y').to_euler()
 return finish(o,m)
def aim(obj,pos):obj.rotation_euler=(Vector(pos)-obj.location).to_track_quat('-Z','Y').to_euler()
def setup(w,h,transparent=False):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent
 s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard'
 world=bpy.data.worlds.new('Soft stadium environment');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.34,.54,1);world.node_tree.nodes['Background'].inputs[1].default_value=.6;s.world=world
 return s
def camera(s,pos,target,scale):
 bpy.ops.object.camera_add(location=pos);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=scale;s.camera=o
def light(pos,target,power,color,size):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;aim(o,target)
def render(s,name):
 s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
def scenery(i):
 s=setup(768,480)
 palettes=[((.05,.48,.26),(.91,.14,.09),(.98,.76,.20),(.17,.52,.87)),((.025,.40,.32),(.025,.52,.95),(.99,.51,.15),(.24,.66,.87)),((.06,.27,.20),(.47,.08,.82),(.15,.9,.95),(.025,.045,.17))]
 grass,primary,accent,sky=palettes[i]
 green=material('Grass',grass);stripe=material('Lawn stripes',tuple(x*.72 for x in grass));a=material('Seat colour',primary);b=material('Banner colour',accent);dark=material('Grandstand',(.065,.095,.16));white=material('Chalk',(.96,.97,.91));skyM=material('Sky cyclorama',sky,0,.8,.6);lit=material('Floodlight',(1,.96,.78),0,.4,3)
 cube('grass',(0,0,-.20),(30,30,.4),green,.02)
 for y in range(-10,11,2):cube('mown grass band',(0,y,.012),(30,1,.025),stripe,.01)
 cube('background wall',(0,10,4),(32,.2,12),skyM)
 for r in range(5):
  cube('grandstand concrete',(0,4.4+r*.65,.35+r*.40),(26,.75,.68),dark)
  for x in range(-14,15):
   cube('individual stadium seat',(x*.83,4.08+r*.65,.55+r*.40),(.60,.55,.35),a if (x+r)%4 else b,.10)
   if rng.random()<.6:blob('supporter head',(x*.83,4.04+r*.65,.91+r*.40),(.13,.13,.15),b if x%3 else white)
 for x in [-10,10]:
  pipe('floodlight mast',(x,3,0),(x,3,6.5),.12,dark)
  cube('floodlight housing',(x,3,6.4),(2.3,.58,1.15),dark,.14)
  for k in range(4):
   for j in range(2):cube('lamp',(x-.78+k*.51,2.68,6.1+j*.56),(.38,.09,.34),lit,.05)
 for x in range(-9,10,3):
  cube('pitch advertising panel',(x,3.43,.33),(2.7,.14,.58),a if x%2 else b)
  for j in range(3):cube('graphic',(x-.75+j*.75,3.32,.34),(.38,.03,.11),white,.02)
 for x in [-6.4,6.4]:cube('penalty area marking',(x,-2,.04),(.085,10,.026),white,.005)
 cube('goal line',(0,2.6,.04),(13,.08,.026),white,.005)
 camera(s,(0,-15,7.0),(0,2.2,2.3),19)
 light((-8,-7,9),(0,2,0),2000,(1,.85,.68),8)
 light((8,-1,8),(0,3,1),1350,(.64,.85,1),7)
 if i==2:light((0,4,7),(0,0,1),2400,(.64,.43,1),8)
 render(s,'stadium-'+str(i))
 bpy.ops.wm.save_as_mainfile(filepath=str(out/('stadium-'+str(i)+'.blend')))
def keeper(pose):
 s=setup(384,384,True)
 skin=material('Warm skin',(.60,.28,.14));shirt=material('Lime kit',(.13,.85,.36));dark=material('Navy shorts',(.02,.06,.13));white=material('Ivory gloves',(.98,.95,.86));sole=material('Orange cleats',(.98,.22,.035));hair=material('Hair',(.115,.056,.03));eyes=material('Eyes',(.025,.015,.018))
 shift=pose*.23;z=1.13+abs(pose)*.12
 blob('Torso',(shift,0,z),(.37,.23,.45),shirt);blob('Shorts',(shift,0,.83),(.33,.23,.24),dark);blob('Head',(shift,-.035,z+.57),(.31,.245,.33),skin);blob('Hair',(shift,0,z+.79),(.32,.24,.14),hair)
 for d in [-1,1]:
  blob('Eye',(shift+d*.11,-.256,z+.61),(.034,.020,.054),eyes)
  blob('Ear',(shift+d*.30,-.022,z+.55),(.065,.065,.10),skin)
  hp=(shift+d*.37,-.045,z+.11);el=(shift+d*.61,-.08,z+.02+d*pose*.22);hand=(shift+d*.81,-.15,z+.24+d*pose*.3)
  pipe('Sleeve',hp,el,.105,shirt);pipe('Forearm',el,hand,.082,skin);blob('Goalkeeping glove',hand,(.14,.13,.145),white)
  hip=(shift+d*.16,0,.79);knee=(d*.35,.0,.44);foot=(d*.44,-.12,.16);pipe('Leg',hip,knee,.13,dark);pipe('Sock',knee,foot,.093,white);blob('Boot',(foot[0],-.21,.095),(.15,.24,.09),sole)
  cube('Kit detail',(shift+d*.17,-.22,z+.13),(.075,.03,.27),white,.02)
 blob('Smile',(shift,-.258,z+.46),(.10,.02,.026),eyes)
 camera(s,(0,-8,2.0),(0,0,1.05),2.85);light((-3,-4,5),(0,0,1),700,(1,.87,.72),4);light((3,-3,4),(0,0,1),550,(.57,.79,1),3);light((0,2,3),(0,0,1),600,(.9,1,.7),3)
 render(s,'keeper-'+str(pose+1))
 bpy.ops.wm.save_as_mainfile(filepath=str(out/('keeper-'+str(pose+1)+'.blend')))
def striker(pose):
 s=setup(384,384,True)
 skin=material('Medium skin',(.42,.19,.12));shirt=material('Orange training kit',(.98,.19,.06));dark=material('Indigo shorts',(.035,.06,.18));white=material('White shirt number',(.98,.96,.85));cleat=material('Electric blue cleats',(.045,.47,.98));hair=material('Dark curly hair',(.055,.025,.02))
 # Back-three-quarter view: the striker is facing the goal, not the camera.
 hip=(0,0,.78);z=1.13
 blob('Back of jersey',(0,0,z),(.36,.20,.43),shirt);blob('Shorts',hip,(.30,.21,.24),dark)
 blob('Head',(0,.012,1.72),(.29,.25,.30),skin);blob('Curly hair',(0,-.035,1.81),(.29,.255,.20),hair)
 for i in range(7):blob('Curly hair texture',(.20*cos(2*pi*i/7),-.12,1.87+.05*sin(i)),(.10,.10,.10),hair)
 for d in [-1,1]:
  arm=(d*.32,0,1.38);elbow=(d*.51,.03,1.15+(.46 if pose==2 else .10*pose*d));hand=(d*.59,.06,1.00+(.76 if pose==2 else .13*pose*d))
  pipe('Short sleeve',arm,elbow,.108,shirt);pipe('Forearm',elbow,hand,.082,skin);blob('Hand',hand,(.10,.082,.12),skin)
  knee=(d*.19,0,.39);foot=(d*.23,-.03,.10)
  if pose==1 and d==1:knee=(.35,.23,.60);foot=(.50,.42,.30)
  pipe('Shorts leg',(d*.135,0,.75),knee,.121,dark);pipe('Football sock',knee,foot,.086,white);blob('Cleat',(foot[0],foot[1]+.065,foot[2]),(.14,.23,.09),cleat)
 for d in [-1,1]:cube('Jersey shoulder stripe',(d*.18,-.18,1.41),(.12,.03,.11),white,.015)
 # Stylized 9 on the back using separate solid segments, not a brand logo.
 cube('9 upper',(-.02,-.205,1.28),(.18,.025,.037),white,.01)
 cube('9 left',(-.10,-.205,1.20),(.039,.025,.13),white,.01)
 cube('9 right',(.07,-.205,1.13),(.04,.025,.27),white,.01)
 cube('9 middle',(-.02,-.205,1.15),(.18,.025,.035),white,.01)
 camera(s,(-.75,-8,2.8),(0,0,1),2.75);light((-3,-3,4),(0,0,1),700,(1,.84,.67),4);light((3,-3,3),(0,0,1),560,(.65,.83,1),3);light((0,3,5),(0,0,1),550,(.95,1,.68),3)
 render(s,'striker-'+str(pose))
 bpy.ops.wm.save_as_mainfile(filepath=str(out/('striker-'+str(pose)+'.blend')))
if '--striker-only' not in sys.argv:
 for i in range(3):scenery(i)
 for p in [-1,0,1]:keeper(p)
for p in range(3):striker(p)
