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
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard'
 world=bpy.data.worlds.new('Railway twilight');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.10,.15,.26,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5;s.world=world
 bpy.ops.object.camera_add(location=position);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=scale;s.camera=o
 light((-4,-5,7),(0,0,1),1900,(1,.81,.58),5);light((6,2,5),(0,0,1),1500,(.48,.69,1),5)
 return s
def render(s,name):
 s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
def colors():
 return dict(navy=mat('Navy enamel',(.035,.095,.18),.25),teal=mat('Teal upholstery',(.04,.55,.51)),cream=mat('Warm ivory',(.92,.83,.64)),orange=mat('Copper orange',(.92,.36,.075),.12),wood=mat('Walnut',(.33,.16,.07)),glass=mat('Evening glass',(.045,.17,.32),.25,.18),gold=mat('Brass',(.90,.54,.10),.7,.24),glow=mat('Amber lamps',(1,.74,.23),0,.4,1.5),dark=mat('Floor shadow',(.028,.047,.075)),red=mat('Burgundy',(.66,.10,.22)),white=mat('Paper white',(.98,.96,.84)))
def baggage(x,y,z,c,side=1):
 box('Suitcase rounded shell',(x,y,z),(1.1,.43,.78),c['orange'] if side else c['teal'],.12)
 for a in [-.36,.36]:box('Brass corner',(x+a,y-.22,z),(.10,.035,.68),c['gold'],.02)
 box('Luggage handle',(x,y,z+.43),(.44,.12,.10),c['navy'],.04);box('Tag',(x+.26,y-.25,z+.08),(.24,.04,.29),c['white'],.02)
def clock(x,y,z,c,r=.56):
 cyl('Station clock frame',(x,y,z),r,.15,c['gold'],(math.pi/2,0,0));cyl('Clock face',(x,y-.09,z),r*.88,.025,c['cream'],(math.pi/2,0,0))
 for k in range(12):
  a=k*math.tau/12;box('Hour mark',(x+math.sin(a)*r*.68,y-.112,z+math.cos(a)*r*.68),(.035,.015,.055),c['navy'],.004)
 for length,angle in [(r*.56,-.7),(r*.35,1.4)]:
  a=box('Clock hand',(x+math.sin(angle)*length*.5,y-.13,z+math.cos(angle)*length*.5),(.035,.025,length),c['navy'],.01);a.rotation_euler[1]=angle
def scene(i):
 s=setup(768,440,False,(3,-13,7),(0,2,1.7),14.5);c=colors();floor=mat('Tiled stone',(.23,.25,.29));wall=mat('Warm wall',(.34,.25,.21))
 box('Foundation',(0,1,-.25),(26,18,.5),floor,.02);box('Distant backdrop',(0,8,4),(30,.5,9),c['navy'])
 if i==0:
  box('Platform',(0,0,.07),(22,4,.20),c['cream']);box('Safety strip',(0,1.8,.19),(22,.12,.035),c['orange'],0)
  for y in [2.75,4.15]:box('Rail',(0,y,.08),(23,.075,.09),c['gold'],.01)
  for j in range(18):box('Rail sleeper',(-13+j*1.5,3.45,-.02),(.24,2.0,.15),c['wood'],.02)
  box('Train cabin',(1.8,5.45,1.65),(15,2.45,2.8),c['teal'],.2);box('Cream train stripe',(1.8,4.18,1.22),(15,.065,.23),c['cream'])
  for j in range(8):
   x=-5.2+j*1.9;box('Window trim',(x,4.18,2.06),(1.38,.10,1.05),c['gold'],.08);box('Train window',(x,4.09,2.06),(1.22,.04,.88),c['glass'],.08)
  for x in [-5,0,5]:
   box('Steel pillar',(x,1.3,2.35),(.16,.16,4.7),c['navy']);box('Platform lamp',(x,1.3,4.6),(.65,.65,.15),c['glow'])
  box('Canopy',(0,1.6,4.85),(18,3.7,.24),c['navy']);clock(-3.0,1.1,3.7,c);baggage(-4,-.9,.55,c)
  for x in [-1,2,5]:box('Bench',(x,-.8,.55),(1.8,.56,.14),c['wood']);box('Bench back',(x,-.52,1.04),(1.8,.10,.60),c['teal'])
 elif i==1:
  box('Train cabin wall',(0,4.5,2.6),(18,.22,6),wall)
  for j in range(5):
   x=-6+j*3;box('Window frame',(x,4.3,3.0),(2.45,.21,1.65),c['cream'],.10);box('Night window',(x,4.17,3.0),(2.15,.06,1.38),c['glass'],.08);box('Window divider',(x,4.1,3.0),(.055,.04,1.34),c['gold'])
  for x in [-5,-2,1,4,7]:
   box('Seat base',(x,1.3,.48),(1.38,1.0,.43),c['teal'],.15);box('Seat back',(x,1.75,1.17),(1.38,.35,1.4),c['red'],.15);box('Head cushion',(x,1.45,1.63),(.9,.18,.34),c['cream'],.08)
   box('Cabin lamp',(x,3.0,4.3),(.8,.25,.18),c['glow'],.03)
  box('Cabin aisle',(0,-1.2,.07),(18,1.4,.15),c['navy']);baggage(-3,-.3,.52,c,0);baggage(3,-.3,.52,c,1)
 else:
  box('Office wall',(0,5,2.9),(18,.25,6),wall);box('Counter',(0,-.7,.66),(11,1.45,1.3),c['wood'],.10);box('Counter top',(0,-.7,1.35),(11.3,1.55,.15),c['cream'])
  for x in [-5,-2.5,0,2.5,5]:
   box('Shelf frame',(x,4.1,1.9),(2.3,.8,3.55),c['navy']);box('Locker door',(x,3.64,1.9),(2.0,.08,3.2),c['teal'],.06)
   for z in [.85,1.9,2.9]:box('Locker label',(x,3.57,z),(.45,.025,.17),c['cream'])
  for x,z in [(-3,.47),(-1,.47),(2,.47),(4,.47)]:baggage(x,2.7,z,c,int(x)%2)
  clock(4,3.5,3.8,c,.65);box('Desk lamp base',(-3,-1.1,1.48),(.45,.44,.12),c['gold']);cyl('Lamp stem',(-3,-1.1,1.82),.055,.67,c['gold']);sphere('Lamp globe',(-3,-1.1,2.2),(.27,.28,.22),c['glow'])
 render(s,'scene-'+str(i))
def prop(kind):
 s=setup(256,256,True,(2,-5,2.8),(0,0,.96),2.45) if kind=='inspector' else setup(256,256,True,(3,-6,5),(0,0,.75),3.2);c=colors()
 if kind=='clock':clock(0,0,.8,c,.75)
 elif kind=='bag':baggage(0,0,.79,c)
 elif kind=='ticket':
  box('Ticket',(0,0,.65),(1.7,.12,1.04),c['cream'],.09);box('Ticket stripe',(0,-.067,.90),(1.43,.025,.24),c['teal'],.02)
  for i in range(13):box('Barcode',(-.64+i*.046,-.08,.42),(.019 if i%2 else .032,.016,.26),c['navy'],0)
  for x in [.22,.51]:box('Ticket field',(x,-.08,.58),(.2,.018,.10),c['red'])
 elif kind=='note':
  box('Note paper',(0,0,.72),(1.35,.08,1.37),c['white'],.035)
  for j in range(5):box('Handwriting line',(-.05,-.05,1.07-j*.14),(.9-.08*(j%3),.015,.025),c['navy'],0)
  box('Sticky label',(.40,-.065,.36),(.35,.025,.27),c['orange'])
 elif kind=='inspector':
  skin=mat('Warm skin',(.76,.45,.27));hair=mat('Almond hair',(.19,.10,.055));iris=mat('Dark eyes',(.02,.04,.09));shirt=c['cream']
  sphere('Body',(0,0,.68),(.47,.29,.51),c['navy']);sphere('Head',(0,-.015,1.46),(.35,.30,.40),skin)
  sphere('Hair cap',(0,.028,1.67),(.34,.26,.20),hair);sphere('Conductor cap crown',(0,.025,1.78),(.37,.31,.17),c['teal']);cyl('Cap brim',(0,-.025,1.72),.39,.075,c['navy']);sphere('Cap visor',(0,-.23,1.71),(.33,.20,.042),c['navy']);box('Cap band',(0,-.28,1.76),(.46,.10,.095),c['gold'],.04);sphere('Cap badge',(0,-.335,1.78),(.065,.022,.065),c['cream'])
  for x in [-.125,.125]:
   sphere('Eye white',(x,-.272,1.51),(.071,.036,.078),c['white']);sphere('Pupil',(x+.009,-.305,1.51),(.039,.025,.048),iris);sphere('Eye highlight',(x-.002,-.327,1.534),(.012,.009,.012),c['white']);sphere('Cheek',(x*1.2,-.27,1.38),(.06,.025,.03),c['orange']);box('Eyebrow',(x,-.28,1.605),(.10,.025,.025),hair,.01)
  sphere('Nose',(0,-.335,1.44),(.056,.064,.051),skin);curve=bpy.data.curves.new('Friendly smile','CURVE');curve.dimensions='3D';curve.bevel_depth=.013;curve.bevel_resolution=3;sp=curve.splines.new('BEZIER');sp.bezier_points.add(2)
  for bp,co in zip(sp.bezier_points,[(-.09,-.291,1.34),(0,-.31,1.302),(.09,-.291,1.34)]):bp.co=co;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
  smile=bpy.data.objects.new('Friendly smile',curve);bpy.context.collection.objects.link(smile);curve.materials.append(hair)
  box('Uniform badge',(.18,-.28,.9),(.18,.055,.20),c['gold'],.02);box('Shirt', (0,-.275,.88),(.17,.035,.28),shirt,.02)
  for x in [-.38,.38]:sphere('Sleeve',(x,0,.72),(.13,.15,.32),c['navy']);sphere('Hand',(x,-.04,.46),(.11,.12,.12),skin)
  for x in [-.18,.18]:box('Boot',(x,-.06,.19),(.26,.38,.18),c['dark'],.07)
 render(s,kind)
wanted=set(sys.argv[sys.argv.index('--')+2:])
for i in range(3):
 if not wanted or 'scene-'+str(i) in wanted:scene(i)
for kind in ['clock','bag','ticket','note','inspector']:
 if not wanted or kind in wanted:prop(kind)
