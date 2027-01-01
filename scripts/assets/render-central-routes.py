"""Original Blender models for El último tren, a fictional family mystery game."""
import bpy,math,sys,random
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
rng=random.Random(1927)
def mat(name,col,metal=0,rough=.6,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit;return m
def finish(o,m):o.data.materials.append(m);return o
def box(name,pos,dims,m,bevel=.045):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:b=o.modifiers.new('Rounded edges','BEVEL');b.width=bevel;b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return finish(o,m)
def sphere(name,pos,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=pos);o=bpy.context.object;o.name=name;o.scale=scale;
 for poly in o.data.polygons:poly.use_smooth=True
 return finish(o,m)
def cyl(name,pos,r,depth,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=pos,rotation=rot);o=bpy.context.object;o.name=name;return finish(o,m)
def aim(o,pos):o.rotation_euler=(Vector(pos)-o.location).to_track_quat('-Z','Y').to_euler()
def light(pos,target,power,col,size):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.size=size;aim(o,target)
def setup(w,h,transparent,position,target,scale):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.15
 world=bpy.data.worlds.new('Festival sky');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.54,.80,.94,1);world.node_tree.nodes['Background'].inputs[1].default_value=.32;s.world=world
 bpy.ops.object.camera_add(location=position);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=scale;s.camera=o
 light((-4,-5,7),(0,0,1),1250,(1,.92,.72),5);light((6,2,5),(0,0,1),900,(.67,.83,1),5)
 return s
def render(s,name):
 s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))

def colors():
 return dict(blue=mat('Lagoon blue',(.06,.46,.88)),coral=mat('Coral',(.96,.25,.24)),green=mat('Mint green',(.12,.64,.40)),cream=mat('Cream',(.99,.93,.72)),yellow=mat('Lemon',(.99,.76,.16)),wood=mat('Warm wood',(.46,.24,.11)),dark=mat('Indigo',(.08,.12,.24)),glass=mat('Blue glass',(.22,.75,.91),.15,.25),white=mat('Cloud white',(.98,.98,.96)),purple=mat('Violet',(.48,.30,.78)),leaf=mat('Leaf',(.18,.62,.27)),water=mat('Turquoise water',(.04,.63,.79),.1,.22))
def tree(x,y,c,s=1):
 cyl('Tree trunk',(x,y,.58*s),.12*s,1.15*s,c['wood'])
 for dx,dy,z,r in [(-.3,0,1.16,.5),(.3,.04,1.35,.48),(0,0,1.65,.57)]:sphere('Foliage',(x+dx*s,y+dy*s,z*s),(r*s,r*s,r*s),c['leaf'])
def stall(x,y,c,col):
 box('Festival counter',(x,y,.65),(1.75,.85,.9),c['wood'],.08)
 for dx in [-.77,.77]:
  cyl('Canopy post',(x+dx,y+.3,1.38),.055,1.55,c['cream'])
 for n in range(6):
  a=box('Striped awning',(x-.75+n*.3,y,2.1),(.3,1.30,.14),c[col] if n%2 else c['white'],.025);a.rotation_euler[0]=.12
 for q in range(3):box('Display box',(x-.52+q*.51,y-.14,1.18),(.36,.35,.30),c['yellow'],.04)
def cart(x,y,z,c,col='blue',size=1):
 box('Carriage chassis',(x,y,z+.36*size),(1.65*size,.91*size,.35*size),c[col],.09)
 box('Cabin',(x+.35*size,y,z+.77*size),(.68*size,.82*size,.76*size),c[col],.12)
 box('Windscreen',(x+.69*size,y,z+.82*size),(.06*size,.69*size,.40*size),c['glass'],.04)
 box('Load box',(x-.46*size,y,z+.70*size),(.66*size,.77*size,.48*size),c['cream'],.04)
 if col=='blue':
  for dy in [-.24,.24]:box('Blue package strap',(x-.46*size,y+dy*size,z+.95*size),(.67*size,.08*size,.04*size),c['blue'],.008)
 elif col=='coral':
  box('Coral cargo top',(x-.46*size,y,z+.96*size),(.68*size,.79*size,.10*size),c['coral'],.035)
 else:
  for dy in [-.20,.20]:sphere('Green cargo drum',(x-.46*size,y+dy*size,z+1.00*size),(.22*size,.18*size,.18*size),c['green'])
 for dx in [-.55,.55]:
  for dy in [-.48,.48]:
   cyl('Tyre',(x+dx*size,y+dy*size,z+.23*size),.23*size,.14*size,c['dark'],(math.pi/2,0,0));cyl('Hub',(x+dx*size,y+dy*1.05*size,z+.23*size),.105*size,.16*size,c['white'],(math.pi/2,0,0))
 for dy in [-.25,.25]:sphere('Headlamp',(x+.86*size,y+dy*size,z+.42*size),(.06,.10,.10),c['yellow'])
def scene(i):
 s=setup(768,440,False,(6,-11,9),(0,.5,.8),14.2);c=colors();ground=mat('Fresh turf',(.30,.75,.41))
 box('Diorama pedestal',(0,0,-.28),(11.7,8,.55),c['dark'],.26)
 box('Ground',(0,0,.04),(11.5,7.8,.18),c['cream'] if i==2 else ground,.18)
 box('Main path',(0,-.9,.16),(11.1,1.2,.10),c['cream'] if i!=2 else c['blue'],.06)
 if i==0:
  for p,col in [((-3,1),'coral'),((0,2),'purple'),((3,1),'blue')]:stall(*p,c,col)
  for x,y in [(-4,-2),(4,-2),(-4,3),(4,3)]:tree(x,y,c)
  cyl('Fountain pool',(0,-2.05,.26),.86,.2,c['blue']);cyl('Fountain inner',(0,-2.05,.40),.64,.05,c['water']);cyl('Fountain column',(0,-2.05,.66),.12,.65,c['white']);sphere('Fountain spray',(0,-2.05,1.05),(.22,.22,.19),c['glass'])
 elif i==1:
  box('Sea diorama',(0,0,.12),(11.5,7.8,.12),c['water'],.16);box('Sand island',(0,.65,.29),(9.7,5.7,.35),c['yellow'],.36)
  for j in range(8):box('Pier plank',(-4.3+j*.33,-2.75,.39),(.28,1.7,.12),c['wood'],.02)
  for x,y in [(-3,2.3),(3.8,2),(2,-.8)]:tree(x,y,c,.85)
  stall(-1.6,1.3,c,'blue');stall(1.4,1.4,c,'coral')
  for x,y,col in [(-3,-.7,'coral'),(3,2.9,'purple'),(0,2.9,'blue')]:
   kite=box('Kite diamond',(x,y,2.4),(.62,.07,.62),c[col],.035);kite.rotation_euler[1]=math.pi/4
   cyl('Kite string',(x,y,1.25),.018,2.1,c['cream'])
 else:
  box('Station wall',(0,3.25,1.95),(10.6,.27,3.6),c['purple'],.12)
  for j in range(4):
   x=-3.75+j*2.5;box('Window trim',(x,3.07,2.12),(1.7,.12,1.5),c['white']);box('Window',(x,2.99,2.12),(1.5,.08,1.3),c['glass'])
  box('Roof',(0,3.0,3.88),(11.0,2.55,.28),c['blue'],.12)
  for x in [-4.5,0,4.5]:cyl('Support pillar',(x,1.9,2.0),.13,3.50,c['cream'])
  for x in [-3,3]:stall(x,.6,c,'coral')
  for x in [-4,-2,0,2,4]:box('Tile',(x,-2.3,.20),(1.55,1.15,.04),c['white'],.02)
 cart(-1.4,-1.05,.16,c,'blue',.84);cart(2.8,-1.10,.16,c,'coral',.84)
 render(s,'scene-'+str(i))
def guide():
 s=setup(280,280,True,(2,-5,2.5),(0,0,1.12),2.62);c=colors();skin=mat('Warm skin',(.76,.49,.30));hair=mat('Braided brown',(.16,.10,.07))
 sphere('Overalls',(0,0,.83),(.47,.30,.49),c['blue']);sphere('Head',(0,-.02,1.59),(.35,.32,.39),skin)
 sphere('Hair top',(0,.035,1.80),(.37,.30,.24),hair)
 for x in [-.32,.32]:sphere('Hair sides',(x,.02,1.49),(.13,.25,.35),hair);sphere('Earmuff',(x,-.03,1.57),(.10,.16,.17),c['coral'])
 sphere('Cap',(0,.02,1.875),(.38,.34,.13),c['yellow']);sphere('Visor',(0,-.29,1.84),(.34,.22,.045),c['yellow'])
 for x in [-.128,.128]:
  sphere('Eye',(x,-.30,1.61),(.075,.043,.083),c['white']);sphere('Pupil',(x+.008,-.336,1.61),(.039,.023,.049),c['dark']);sphere('Highlight',(x-.002,-.358,1.64),(.012,.01,.013),c['white']);sphere('Cheek',(x*1.23,-.305,1.47),(.060,.018,.033),c['coral'])
 sphere('Nose',(0,-.36,1.53),(.055,.058,.051),skin)
 curve=bpy.data.curves.new('Smile','CURVE');curve.dimensions='3D';curve.bevel_depth=.012;curve.bevel_resolution=3;sp=curve.splines.new('BEZIER');sp.bezier_points.add(2)
 for bp,co in zip(sp.bezier_points,[(-.085,-.314,1.426),(0,-.336,1.395),(.085,-.314,1.426)]):bp.co=co;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
 smile=bpy.data.objects.new('Friendly smile',curve);bpy.context.collection.objects.link(smile);curve.materials.append(hair)
 for x in [-.38,.38]:
  sphere('Sleeve',(x,0,.85),(.15,.16,.29),c['yellow']);sphere('Hand',(x,-.06,.59),(.115,.115,.13),skin)
 for x in [-.20,.20]:box('Shoe',(x,-.09,.24),(.27,.40,.19),c['dark'],.07)
 box('Map on bib',(0,-.29,.91),(.35,.05,.33),c['cream'],.06);box('Map line',(0,-.326,.91),(.22,.017,.07),c['green'],.02)
 render(s,'guide')
def vehicle(col):
 s=setup(256,256,True,(3,-5,3),(0,0,.55),2.45);c=colors();cart(0,0,0,c,col,1);render(s,'cart-'+col)
wanted=set(sys.argv[sys.argv.index('--')+2:])
for i in range(3):
 if not wanted or 'scene-'+str(i) in wanted:scene(i)
if not wanted or 'guide' in wanted:guide()
for col in ['blue','coral','green']:
 if not wanted or 'cart-'+col in wanted:vehicle(col)
