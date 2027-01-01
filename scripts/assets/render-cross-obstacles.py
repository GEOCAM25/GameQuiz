import bpy, math, os, random
from mathutils import Vector
from math import pi, sin, cos
out=os.environ.get('CROSS_OUTPUT',os.path.abspath('tools/cross-obstacles-render'));os.makedirs(out,exist_ok=True);bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=560;s.render.resolution_y=320;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.film_transparent=True;s.view_settings.view_transform='AgX'
def mat(n,c,rough=.32,metal=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def add(o,m):o.data.materials.append(m);return o
def box(n,l,d,m,bevel=.08):
 bpy.ops.mesh.primitive_cube_add(size=1,location=l);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);add(o,m);b=o.modifiers.new('Soft industrial edges','BEVEL');b.width=bevel;b.segments=3;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
def uv(n,l,d,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=l);o=bpy.context.object;o.name=n;o.scale=d;add(o,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def cy(n,l,r,depth,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=depth,location=l,rotation=rot);o=bpy.context.object;o.name=n;add(o,m);b=o.modifiers.new('Rolled edge','BEVEL');b.width=.025;b.segments=2;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def torus(n,l,maj,minor,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=10,location=l,major_radius=maj,minor_radius=minor,rotation=rot);o=bpy.context.object;o.name=n;add(o,m);return o
def light(l,e,size):
 bpy.ops.object.light_add(type='AREA',location=l);o=bpy.context.object;o.data.energy=e;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.45))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-2.7,8.4));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.45))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=5.2;s.camera=cam
light((-4,-4,8),850,5);light((4,3,6),650,4);light((1,4,5),500,3)
black=mat('Rubber',(.025,.032,.05),.8);glass=mat('Blue glass',(.06,.21,.36),.14,.15);white=mat('Porcelain white',(.92,.95,.98));cream=mat('Woven rope',(.83,.61,.32),.72);red=mat('Signal red',(.96,.05,.12));yellow=mat('Headlights',(.99,.82,.20));metal=mat('Aluminium',(.55,.64,.69),.24,.6);blue=mat('Marine blue',(.035,.31,.67))
cols={k:mat(k+' body',c,.23) for k,c in {'car':(.92,.035,.10),'taxi':(.99,.68,.015),'bus':(.34,.09,.82),'truck':(.94,.12,.08),'motorbike':(.86,.06,.48),'van':(.015,.66,.72),'tractor':(.99,.25,.025)}.items()}
def clear():
 for o in list(bpy.data.objects):
  if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
def wheels(x,y,r=.27,width=.15):
 for yy in [-y,y]:
  cy('Tyre',(x,yy,r),r,width,black,(pi/2,0,0));cy('Hub',(x,yy+(.02 if yy>0 else -.02),r),r*.55,width+.025,metal,(pi/2,0,0))
def lights(L,W,z=.46):
 for y in [-W*.37,W*.37]:
  box('Headlight',(L/2-.04,y,z),(.14,.22,.13),yellow,.035);box('Tail light',(-L/2+.03,y,z),(.1,.17,.14),red,.03)
def car(kind):
 m=cols[kind];L=3.20 if kind in ('car','taxi') else 3.85 if kind in ('bus','truck') else 3.45;W=1.35 if kind in ('car','taxi') else 1.47
 box('Chassis',(0,0,.30),(L,W,.45),m,.16)
 for x in [-L*.30,L*.30]:wheels(x,W*.47,.25,.17)
 if kind in ('car','taxi'):
  box('Rounded roof',(-.15,0,.70),(L*.55,W*.80,.45),m,.2);box('Front glass',(L*.15,0,.75),(L*.16,W*.72,.30),glass,.09);box('Rear glass',(-L*.33,0,.75),(L*.12,W*.72,.28),glass,.08)
  for y in [-W*.42,W*.42]:box('Side windows',(-.22,y,.74),(L*.39,.055,.23),glass,.045)
  if kind=='taxi':box('Taxi sign',(-.05,0,.99),(.42,.41,.15),yellow,.05);box('Taxi black side stripe',(0,-W*.506,.40),(L*.62,.02,.08),black,.005)
 elif kind=='truck':
  box('Cargo trailer',(-.58,0,.68),(L*.62,W,.96),white,.07);box('Cab',(L*.30,0,.69),(L*.33,W*.95,.87),m,.12);box('Windscreen',(L*.43,0,.80),(.10,W*.73,.38),glass,.04)
  for x in [-1.5,-1.0,-.5,0]:box('Trailer rib',(x,-W*.507,.71),(.04,.025,.78),metal,.005)
 else:
  box('Boxy passenger body',(0,0,.74),(L*.91,W*.96,.90),m,.12);box('Windscreen',(L*.43,0,.84),(.14,W*.81,.46),glass,.04)
  for yy in [-W*.49,W*.49]:
   for i in range(5 if kind=='bus' else 3):box('Passenger window',(-L*.31+i*(.53 if kind=='bus' else .72),yy,.85),(.43,.08,.38),glass,.045)
  if kind=='bus':
   box('Destination display',(L*.47,0,1.03),(.06,W*.55,.16),yellow,.02)
   for x in [-.9,0,.9]:box('Roof vent',(x,0,1.23),(.37,.57,.12),metal,.035)
   for x in [-1.5,-.8,-.1,.6]:box('Top window marker',(x,-.58,1.23),(.43,.19,.06),glass,.025)
  if kind=='van':
   box('Roof rack frame',(-.35,0,1.26),(1.45,.85,.12),black,.025)
   for x in [-.82,-.35,.12]:box('Roof rack slat',(x,0,1.33),(.09,.86,.07),metal,.01)
 lights(L,W)
def bike():
 m=cols['motorbike'];L=2.55
 for x in [-.92,.92]:cy('Wheel',(x,0,.34),.34,.25,black,(pi/2,0,0));cy('Alloy hub',(x,-.15,.34),.15,.035,metal,(pi/2,0,0))
 box('Bike frame',(0,0,.56),(1.8,.42,.21),metal,.08);uv('Fuel tank',(.33,0,.77),(.48,.31,.26),m);box('Saddle',(-.33,0,.76),(.55,.37,.17),black,.08);box('Handlebars',(.73,0,.91),(.15,.79,.10),metal,.04);uv('Headlight',(1.03,0,.84),(.13,.18,.18),yellow);uv('Helmet',(.02,0,1.04),(.24,.23,.23),white)
def tractor():
 m=cols['tractor'];box('Tractor frame',(0,0,.43),(2.85,.9,.37),m,.12);wheels(-.70,.69,.55,.32);wheels(.99,.58,.31,.23);box('Bonnet',(.64,0,.72),(1.27,.70,.62),m,.12);box('Driver cab',(-.57,0,.85),(.75,.85,.85),glass,.10);box('Cab roof',(-.57,0,1.31),(.94,1.03,.17),yellow,.07);cy('Exhaust',(.55,.26,1.13),.065,.73,black);lights(2.85,.83,.65)
wood=mat('Bark',(.27,.105,.035),.83);lightWood=mat('Wood grain',(.63,.29,.085),.69);cut=mat('Cut wood',(.90,.61,.24),.65);green=mat('Leaf green',(.06,.47,.13),.54);darkGreen=mat('Shell green',(.025,.23,.12),.64);lime=mat('Lily green',(.37,.72,.075),.54);pink=mat('Flower pink',(.93,.14,.39));ponton=mat('Coral inflatable',(.95,.12,.35),.24)
def log():
 cy('Single rounded log',(0,0,.43),.55,3.85,wood,(0,pi/2,0))
 for x in [-1.93,1.93]:
  cy('Cut end',(x,0,.43),.52,.05,cut,(0,pi/2,0))
  for r in [.18,.34,.45]:torus('Annual ring',(x+(.034 if x>0 else -.034),0,.43),r,.022,wood,(0,pi/2,0))
 for y in [-.33,0,.27]:box('Bark ridge',(0,y,.90), (3.55,.06,.09),lightWood,.025)
 for x,y,a in [(-1.05,-.39,-.45),(.52,.40,.6)]:
  o=cy('Broken branch stub',(x,y,.70),.18,.52,wood,(.6,0,a));uv('Cut branch',(x,y,.98),(.16,.15,.055),cut)
 for x in [-1.6,-.60,.65,1.4]:
  uv('Bark knot',(x,-.23,.95),(.14,.09,.045),wood);uv('Knot grain',(x,-.23,.98),(.07,.044,.018),cut)
 for x in [-1.30,.25,1.2]:uv('Moss patch',(x,.20,.97),(.28,.16,.045),green)
def raft():
 for i in range(5):cy('Bound wooden beam',(0,-.56+i*.28,.32),.145,3.95,lightWood,(0,pi/2,0))
 for x in [-1.25,1.25]:
  box('Cross rope strap',(x,0,.46),(.16,1.52,.12),cream,.04)
  for y in [-.65,.65]:uv('Knot',(x,y,.48),(.15,.13,.12),cream)
def ferry():
 # Bow is pointed and distinctly blue/white, unlike logs.
 verts=[(-1.90,-.64,.15),(-1.90,.64,.15),(1.10,-.72,.15),(1.10,.72,.15),(2.15,0,.15),(-1.9,-.64,.55),(-1.9,.64,.55),(1.1,-.72,.55),(1.1,.72,.55),(2.15,0,.55)]
 faces=[(0,1,3,4,2),(5,7,9,8,6),(0,5,6,1),(1,6,8,3),(3,8,9,4),(4,9,7,2),(2,7,5,0)]
 me=bpy.data.meshes.new('Ferry hull');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('Ferry hull',me);s.collection.objects.link(o);add(o,blue);be=o.modifiers.new('Soft bow','BEVEL');be.width=.06;be.segments=3
 box('Deck',(-.28,0,.60),(3.10,1.22,.15),white,.12);box('Cabin',(-.45,0,.92),(1.70,.90,.63),white,.13);box('Bridge window',(.40,0,1.03),(.10,.68,.37),glass,.03)
 for y in [-.59,.59]:torus('Life ring',(-1.1,y,.81),.17,.055,red,(pi/2,0,0))
def turtles():
 for x in [-1.25,0,1.25]:
  uv('Shell',(x,0,.44),(.59,.51,.39),darkGreen);uv('Shell cap',(x,0,.61),(.51,.43,.22),green);uv('Head',(x+.55,.0,.36),(.24,.22,.18),lime)
  for yy in [-.42,.42]:
   for xx in [-.28,.30]:uv('Flipper',(x+xx,yy,.24),(.24,.17,.09),lime)
  uv('Eye',(x+.70,-.10,.43),(.04,.04,.04),black)
  for j in range(6):
   a=j*pi/3;box('Shell ridge',(x+.25*cos(a),.25*sin(a),.80),(.15,.045,.035),cream,.015)
def lilies():
 for i,x in enumerate([-1.25,0,1.25]):
  # radial disc with a visible missing wedge
  verts=[(x,0,.30)]+[(x+.62*cos(.65+j*5.55/48),.62*sin(.65+j*5.55/48),.30) for j in range(49)]
  faces=[(0,j,j+1) for j in range(1,49)];me=bpy.data.meshes.new('Lily leaf');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('Lily leaf',me);s.collection.objects.link(o);add(o,lime);o.modifiers.new('Leaf thickness','SOLIDIFY').thickness=.10
  for a in [-1.8,-.5,1.1,2.5]:box('Leaf vein',(x+.27*cos(a),.27*sin(a),.36),(.46,.035,.02),green,.005).rotation_euler.z=a
  if i==1:
   for j in range(8):a=j*pi/4;uv('Water lily petal',(x+.17*cos(a),.17*sin(a),.49),(.16,.11,.10),pink)
   uv('Flower center',(x,0,.55),(.12,.12,.10),yellow)
def floatpad():
 box('Pink floating pontoon',(0,0,.38),(3.80,1.36,.62),ponton,.24);box('Deck mat',(0,0,.72),(3.45,1.06,.13),white,.17)
 for x in [-1.36,1.36]:box('Inflatable safety strap',(x,0,.81),(.19,1.20,.10),cream,.03)
 for x in [-.85,-.28,.29,.86]:box('Non-slip pink bar',(x,0,.80),(.06,.81,.04),pink,.01)
builders={**{k:(lambda k=k:car(k)) for k in ['car','taxi','bus','truck','van']},'motorbike':bike,'tractor':tractor,'log':log,'raft':raft,'ferry':ferry,'turtle':turtles,'lily':lilies,'pontoon':floatpad}
only=set(filter(None,os.getenv('CROSS_ONLY','').split(',')))
for name,fn in builders.items():
 if only and name not in only:continue
 clear();fn();s.render.filepath=os.path.join(out,name+'.png');bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'cross-obstacles-detail.blend' if only else 'cross-obstacles.blend'))
