"""Original Blender models and scenes for Pizzería Festival; no external assets."""
import bpy,math,random,sys,pathlib
from mathutils import Vector
from math import sin,cos,pi
out=pathlib.Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/pizza-festival')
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
def kitchen(i):
 s=setup(768,480)
 palettes=[((.18,.67,.48),(.90,.31,.19),(.97,.83,.50)),((.10,.50,.76),(.98,.51,.18),(.91,.85,.72)),((.46,.13,.71),(.96,.31,.46),(.98,.79,.27))]
 base,accent,lightcol=palettes[i]
 wall=material('Kitchen walls',base);trim=material('Painted wood',accent);cream=material('Cream ceramic',lightcol);gray=material('Brushed steel',(.23,.28,.32),.6,.3);black=material('Oven interior',(.035,.025,.037));wood=material('Counter wood',(.55,.27,.10),.05,.42);warm=material('Oven orange light',(1,.30,.045),0,.4,3);green=material('Basil',(.04,.54,.12));red=material('Tomatoes',(.89,.063,.025));cheese=material('Cheese',(.98,.73,.15));white=material('Flour bags',(.98,.94,.83))
 cube('Back wall',(0,5,3.4),(18,.36,8),wall,.1)
 cube('Counter',(0,-1,.76),(16,5.5,1.25),wood,.18)
 cube('Worktop',(0,-1,1.45),(16.2,5.7,.22),cream,.12)
 for j in range(15):
  for k in range(5):
   if (j+k)%2==0:cube('Ceramic tile',(j-7,4.76,1.1+k*.73),(.94,.032,.68),cream,.04)
 # colourful service station and warm oven
 cube('Oven cabinet',(-4,3.5,1.65),(3.8,1.3,2.5),gray,.2)
 cube('Oven trim',(-4,2.80,1.86),(3.37,.16,1.6),trim,.18)
 cube('Oven mouth',(-4,2.66,1.82),(2.95,.08,1.08),black,.1)
 cube('Oven light',(-4,2.60,1.49),(2.9,.065,.12),warm,.02)
 for x in [-5.1,-4.4,-3.7,-3.0]:blob('Oven control',(x,2.60,2.63),(.10,.10,.10),cream)
 cube('Shelf',(3,4.35,2.8),(6.0,1.05,.16),trim,.06)
 for j in range(5):
  x=.8+j*1.11
  cube('Ingredient canister',(x,4.2,3.16),(.64,.67,.58),white,.10);cube('Canister lid',(x,4.2,3.48),(.73,.73,.10),trim,.05)
 for j in range(4):
  x=1.1+j*1.35;cube('Fresh ingredient tray',(x,.85,1.62),(1.1,1.3,.18),gray,.06)
  for n in range(10):
   blob('Ingredient',(x+(rng.random()-.5)*.8,.85+(rng.random()-.5)*.9,1.80),(.10,.11,.09),[red,green,cheese,white][j])
 for x in (-6.3,0,6.3):
  pipe('Pendant wire',(x,1.5,6.2),(x,1.5,4.8),.035,gray)
  blob('Pendant lamp',(x,1.5,4.65),(.46,.46,.20),trim)
  blob('Warm light',(x,1.5,4.55),(.33,.33,.08),warm)
 camera(s,(0,-13,7.0),(0,1.5,2.1),15.5);light((-5,-5,8),(0,0,1),1500,(1,.83,.65),7);light((6,-4,7),(0,0,1),1100,(.72,.89,1),6)
 render(s,'kitchen-'+str(i));bpy.ops.wm.save_as_mainfile(filepath=str(out/('kitchen-'+str(i)+'.blend')))
def chef(pose):
 s=setup(384,384,True)
 fur=material('Ginger kitten',(.96,.37,.09));cream=material('Cream muzzle',(.97,.86,.66));white=material('Chef whites',(.98,.96,.89));red=material('Tomato scarf',(.90,.10,.07));black=material('Eyes',(.035,.02,.03));pink=material('Inner ears',(.96,.38,.46));blue=material('Blue apron',(.12,.48,.75));wood=material('Pizza paddle',(.53,.23,.08))
 blob('Round body',(0,0,.91),(.40,.26,.45),white);blob('Apron',(0,-.18,.86),(.36,.12,.38),blue);blob('Head',(0,-.015,1.56),(.46,.34,.41),fur)
 for d in [-1,1]:
  # flattened cones point upward, triangular silhouette
  bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.29,radius2=0,depth=.48,location=(d*.33,.0,1.90));o=bpy.context.object;o.rotation_euler[2]=pi/2;finish(o,fur)
  blob('Inner ear',(d*.33,-.13,1.91),(.11,.07,.14),pink)
  blob('Eye',(d*.17,-.31,1.61),(.055,.028,.085),black);blob('Eye glint',(d*.17-.018,-.333,1.64),(.016,.012,.022),white)
  blob('Muzzle',(d*.105,-.31,1.43),(.16,.09,.10),cream)
  arm=(d*.34,0,1.1);el=(d*.49,-.06,.88+.19*pose*d);paw=(d*.62,-.13,.87+.22*pose*d)
  pipe('Chef sleeve',arm,el,.12,white);pipe('Furry arm',el,paw,.09,fur);blob('Paw',paw,(.14,.13,.14),cream)
  pipe('Trouser leg',(d*.18,-.01,.57),(d*.19,-.025,.26),.106,blue)
  blob('Shoe',(d*.19,-.08,.23),(.16,.25,.12),black)
  for j in range(2):pipe('Whisker',(d*.27,-.34,1.46+j*.035),(d*.57,-.37,1.43+j*.075),.012,black)
 blob('Nose',(0,-.42,1.47),(.075,.05,.06),pink)
 blob('Chef scarf',(0,-.23,1.16),(.22,.075,.08),red)
 cube('Hat band',(0,-.01,1.99),(.51,.41,.18),white,.08)
 for d in [-1,0,1]:blob('Toque cloud',(d*.19,.0,2.19),(.22,.20,.23),white)
 camera(s,(0,-8,2.1),(0,0,1.25),3.1);light((-3,-4,5),(0,0,1),620,(1,.88,.70),4);light((3,-3,4),(0,0,1),420,(.65,.85,1),3)
 render(s,'chef-'+str(pose+1));bpy.ops.wm.save_as_mainfile(filepath=str(out/('chef-'+str(pose+1)+'.blend')))
def pie(baked):
 s=setup(480,480,True)
 dough=material('Golden crust',(.74,.27,.055) if baked else (.86,.45,.13),0,.5);cheese=material('Melted mozzarella',(.98,.70,.24) if baked else (.99,.81,.42),0,.44);sauce=material('Tomato sauce',(.86,.17,.05),0,.56);spot=material('Oven toasted cheese',(.79,.35,.10),0,.45);flour=material('Light flour',(.99,.83,.43),0,.58)
 def disc(name,z,r,depth,m):
  bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=depth,location=(0,0,z));o=bpy.context.object;o.name=name;finish(o,m);b=o.modifiers.new('soft crust edge','BEVEL');b.width=.075;b.segments=4
  for p in o.data.polygons:p.use_smooth=True
  return o
 disc('Dough base',.12,1.60,.24,dough);disc('Sauce layer',.25,1.43,.08,sauce);disc('Cheese base',.32,1.34,.09,cheese)
 bpy.ops.mesh.primitive_torus_add(major_segments=96,minor_segments=20,location=(0,0,.23),major_radius=1.45,minor_radius=.15);o=bpy.context.object;o.name='Puffed ring crust';finish(o,dough)
 for i in range(80):
  angle=2*pi*rng.random();r=1.24*math.sqrt(rng.random());size=.028+.035*rng.random()
  blob('Cheese bubble',(r*cos(angle),r*sin(angle),.37),(size,size,.009+.014*rng.random()),spot if baked and i%3==0 else flour)
 for i in range(50):
  angle=2*pi*i/50;r=1.47;blob('Crust dimple',(r*cos(angle),r*sin(angle),.36),(.025,.035,.015),spot if baked and i%2==0 else flour)
 camera(s,(0,0,8),(0,0,0),3.55);light((-3,-3,6),(0,0,0),650,(1,.87,.70),4);light((4,3,5),(0,0,0),400,(.85,.93,1),3)
 render(s,'pie-'+str(baked));bpy.ops.wm.save_as_mainfile(filepath=str(out/('pie-'+str(baked)+'.blend')))
if '--chef-only' in sys.argv:
 for p in [-1,0,1]:chef(p)
elif '--pie-only' in sys.argv:
 for i in [0,1]:pie(i)
else:
 for i in range(3):kitchen(i)
 for p in [-1,0,1]:chef(p)
 for i in [0,1]:pie(i)
