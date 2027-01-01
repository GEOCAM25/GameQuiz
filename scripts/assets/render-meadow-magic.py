"""Original Blender scenes and animals for Jardín de margaritas; no external assets."""
import bpy,math,random,sys,pathlib
from mathutils import Vector
from math import sin,cos,pi
out=pathlib.Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/meadow-magic')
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
def garden(i):
 s=setup(768,480)
 palettes=[((.19,.68,.34),(.18,.68,.91),(.97,.76,.12)),((.12,.56,.38),(.31,.73,.68),(.92,.25,.53)),((.18,.40,.27),(.52,.27,.59),(1,.55,.17))]
 grass,sky,flower=palettes[i]
 green=material('Grass',grass);leaf=material('Leaf',(.055,.49,.16));lime=material('Lime leaf',(.40,.73,.17));pink=material('Rose petals',(.97,.23,.47));yellow=material('Sun petals',(1,.71,.13));blue=material('Periwinkle',(.34,.49,.96));cream=material('Daisy petals',(.98,.95,.82));skyM=material('Cyclorama',sky,0,.75,.35);brown=material('Wood',(.58,.26,.085));water=material('Pond',(.053,.50,.78),.25,.2);stone=material('Path stones',(.67,.63,.55))
 cube('Meadow ground',(0,0,-.26),(22,22,.5),green,.03);cube('Backdrop',(0,8,4),(30,.25,10),skyM,.1)
 for j in range(10):
  x=-12+j*2.7;blob('Distant hill',(x,7.2,.55),(3.2,1.0,1.4),leaf if j%2 else lime)
 for j in range(8):
  cube('Garden path stepping stone',(0,-5+j*1.15,.01),(1.6,.72,.20),stone,.15)
 if i==1:
  for x in [-6,-3,0,3,6]:
   pipe('Glasshouse side frame',(x,3,0),(x,3,4.6),.055,brown);pipe('Glasshouse roof frame',(x,3,4.6),(x,5.5,5.3),.055,brown)
  for z in [1.4,3.3,4.6]:pipe('Glasshouse rail',(-7,3,z),(7,3,z),.06,brown)
 elif i==2:
  blob('Garden pond',(4,3,.03),(2.4,1.3,.025),water)
  for k in range(6):blob('Lily pad',(3+1.5*rng.random(),2+1.3*rng.random(),.08),(.28,.21,.026),lime)
 else:
  for x in [-4.5,4.5]:
   pipe('Fence post',(x,4,0),(x,4,2.2),.13,brown)
  for z in [.7,1.5]:pipe('Garden rail',(-5,4,z),(5,4,z),.13,brown)
 for n in range(30):
  side=-1 if n%2 else 1;x=side*(2.0+rng.random()*5);y=-3.5+rng.random()*8;h=.42+rng.random()*.46
  pipe('Stem',(x,y,.04),(x,y,h),.035,leaf)
  blob('Leaf',(x+.16,y,h*.53),(.23,.08,.045),lime)
  col=[cream,pink,yellow,blue][n%4]
  for k in range(6):
   a=k*pi/3;blob('Flower petal',(x+.14*cos(a),y+.14*sin(a),h),(.10,.1,.045),col)
  blob('Flower center',(x,y,h+.045),(.087,.087,.045),yellow)
 camera(s,(0,-14,8.2),(0,2,1.3),16)
 light((-5,-6,9),(0,0,1),1800,(1,.86,.69),8);light((5,-2,7),(0,0,1),1100,(.67,.86,1),6)
 render(s,'garden-'+str(i));bpy.ops.wm.save_as_mainfile(filepath=str(out/('garden-'+str(i)+'.blend')))
def animal(kind,pose=0):
 s=setup(384,384,True)
 dark=material('Dark velvet stripes',(.07,.045,.08));gold=material('Golden bee',(.99,.69,.055));white=material('Eye glint',(.99,.95,.85));blue=material('Wing pale blue',(.65,.91,.99),.12,.25);pink=material('Butterfly coral',(.96,.23,.46));purple=material('Butterfly violet',(.37,.16,.84));teal=material('Hummingbird teal',(.07,.67,.62),.13,.36);beak=material('Beak',(.40,.23,.13));orange=material('Warm breast',(.97,.42,.17));black=material('Friendly eyes',(.045,.028,.07))
 if kind=='bee':
  blob('Round abdomen',(0,0,.99),(.39,.34,.53),gold)
  for z in [.77,1.04]:
   bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=12,location=(0,0,z),major_radius=.33,minor_radius=.043);o=bpy.context.object;o.name='Bee stripe';finish(o,dark)
  blob('Head',(0,-.08,1.48),(.33,.30,.30),gold)
  for d in [-1,1]:
   wing=blob('Wing',(d*.47,.10,1.25+.10*pose),(.38,.08,.34),blue);wing.rotation_euler[1]=d*(.28+.22*pose)
   pipe('Antenna',(d*.11,-.07,1.70),(d*.21,-.02,1.98),.025,dark);blob('Antenna tip',(d*.21,-.02,1.98),(.05,.05,.05),dark)
   blob('Eye',(d*.12,-.34,1.51),(.052,.026,.073),black);blob('Eye sparkle',(d*.12-.015,-.36,1.54),(.016,.012,.022),white)
   pipe('Little leg',(d*.17,-.10,.74),(d*.25,-.12,.52),.039,dark)
  blob('Smile',(0,-.355,1.38),(.10,.017,.025),black)
 elif kind=='butterfly':
  blob('Body',(0,0,1.15),(.13,.12,.51),dark);blob('Head',(0,-.04,1.64),(.18,.17,.19),gold)
  for d in [-1,1]:
   a=blob('Upper wing',(d*.49,.02,1.42),(.48,.10,.44),purple);a.rotation_euler[1]=-d*.35
   b=blob('Lower wing',(d*.38,.02,.91),(.34,.08,.34),pink);b.rotation_euler[1]=d*.3
   for offX,offZ,size in [(.53,1.52,.12),(.68,1.38,.08),(.38,.93,.09)]:blob('Wing marking',(d*offX,-.10,offZ),(size,.018,size),gold)
   pipe('Antenna',(d*.05,-.03,1.80),(d*.15,-.02,2.02),.018,dark)
   blob('Eye',(d*.07,-.19,1.68),(.034,.015,.04),black)
 elif kind=='bird':
  blob('Bird body',(0,0,1.05),(.31,.28,.44),teal);blob('Breast',(0,-.23,.98),(.23,.12,.31),orange);blob('Head',(0,-.01,1.46),(.27,.23,.24),teal)
  for d in [-1,1]:
   wing=blob('Spread wing',(d*.38,.10,1.22),(.38,.075,.20),blue);wing.rotation_euler[1]=-d*.35
   blob('Eye',(d*.10,-.21,1.51),(.041,.022,.05),black)
  pipe('Long slender bill',(0,-.23,1.43),(0,-.60,1.39),.025,beak)
  for d in [-1,1]:blob('Tail feather',(d*.10,.07,.64),(.085,.10,.24),teal)
 camera(s,((3.5,-7,2.7) if kind=='bird' else (0,-8,2.2)),(0,0,1.25),2.7)
 light((-3,-4,5),(0,0,1),650,(1,.87,.72),4);light((3,-3,4),(0,0,1),470,(.62,.82,1),3)
 name=('bee-'+str(pose+1)) if kind=='bee' else kind
 render(s,name);bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
def flower(kind):
 s=setup(320,320,True)
 colors=[(.99,.69,.075),(.34,.49,.98),(.97,.22,.46),(.14,.79,.56)]
 petals=material('Flower petal',colors[kind],0,.38);gold=material('Flower center',(.99,.83,.29),0,.42);accent=material('Petal highlights',tuple(min(1,x+.18) for x in colors[kind]),0,.48);dark=material('Center texture',(.48,.25,.08))
 for i in range(8):
  a=2*pi*i/8;r=.54
  o=blob('Rounded petal',(r*cos(a),r*sin(a),.07),(.46,.24,.12),petals);o.rotation_euler[2]=a
  o=blob('Petal rib',(r*cos(a),r*sin(a),.15),(.23,.035,.014),accent);o.rotation_euler[2]=a
 blob('Golden center',(0,0,.16),(.42,.42,.19),gold)
 for i in range(26):
  a=2.4*i;rr=.06*math.sqrt(i);blob('Center seeds',(rr*cos(a),rr*sin(a),.28),(.026,.026,.014),dark)
 camera(s,(0,0,7),(0,0,0),2.05);light((-3,-3,5),(0,0,0),550,(1,.90,.77),4);light((3,3,4),(0,0,0),370,(.79,.9,1),3)
 render(s,'flower-'+str(kind));bpy.ops.wm.save_as_mainfile(filepath=str(out/('flower-'+str(kind)+'.blend')))
if '--flowers-only' in sys.argv:
 for i in range(4):flower(i)
 animal('bird')
else:
 for i in range(3):garden(i)
 for p in [-1,0,1]:animal('bee',p)
 animal('butterfly');animal('bird')
 for i in range(4):flower(i)
