import bpy,math,os,random
from math import pi,sin,cos
from mathutils import Vector
out=os.environ.get('GEMS_OUTPUT',os.path.abspath('tools/garden-render'));os.makedirs(out,exist_ok=True);bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=340;s.render.resolution_y=340;s.render.image_settings.file_format='PNG';s.render.film_transparent=True;s.view_settings.view_transform='AgX'
def mat(n,c,rough=.23,metal=.08,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emit
 return m
def add(o,m):o.data.materials.append(m);return o
def uv(n,l,d,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=l);o=bpy.context.object;o.name=n;o.scale=d;add(o,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def box(n,l,d,m,b=.07):
 bpy.ops.mesh.primitive_cube_add(size=1,location=l);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);add(o,m);be=o.modifiers.new('Rounded edge','BEVEL');be.width=b;be.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def rod(n,a,b,r,m):
 a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=18,radius=r,depth=d.length,location=(a+b)/2);o=bpy.context.object;o.name=n;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();add(o,m);return o
def cone(n,l,r,d,m):
 bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=r,radius2=0,depth=d,location=l);o=bpy.context.object;o.name=n;add(o,m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def ico(n,l,r,m):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r,location=l);o=bpy.context.object;o.name=n;return add(o,m)
def light(l,e,size,point=(0,0,0)):
 bpy.ops.object.light_add(type='AREA',location=l);o=bpy.context.object;o.data.energy=e;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-6,4));cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO'
def camera(at,loc,scale):
 cam.location=loc;cam.rotation_euler=(Vector(at)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
light((-3,-5,6),850,4);light((4,-2,5),600,4);light((0,4,6),620,3);light((0,-4,-3),220,3)
colors={'ruby':(.95,.035,.16),'diamond':(.05,.42,.98),'star':(.98,.70,.04),'emerald':(.04,.77,.26),'amethyst':(.53,.10,.92),'moon':(.06,.83,.83)}
gemm={k:[mat(k+' facet '+str(i),tuple(min(1,x*f) for x in v),.17,.22) for i,f in enumerate([.65,.83,1,1.18,1.32])] for k,v in colors.items()}
cream=mat('Cream',(.98,.86,.58),.38);white=mat('Pearl white',(.96,.94,.85),.3);dark=mat('Ink',(.08,.065,.11),.4);gold=mat('Gold',(.95,.58,.06),.25,.48);wood=mat('Chest wood',(.42,.19,.055),.47);brown=mat('Owl caramel',(.62,.30,.10),.42);mint=mat('Magic teal',(.08,.72,.55),.35);green=mat('Leaf green',(.15,.49,.09),.55);pink=mat('Blossom rose',(.98,.30,.52),.4)
# Cut gemstone with an explicit profile, crown facets, girdle and pavilion.
def facet(n,profile,mats):
 N=len(profile);verts=[]
 for scale,z in [(.66,.48),(1,.08),(.88,-.18),(.25,-.47)]:
  verts.extend([(x*scale,y*scale,z) for x,y in profile])
 verts.append((0,0,.49));verts.append((0,0,-.52));faces=[];mi=[]
 if n=='moon':faces.append(tuple(range(N)));mi.append(4);faces.append(tuple(reversed(range(3*N,4*N))));mi.append(0)
 for i in range(N):
  j=(i+1)%N
  if n!='moon':faces.append((4*N,i,j));mi.append(4)
  for r in range(3):
   a=r*N+i;b=r*N+j;c=(r+1)*N+j;d=(r+1)*N+i
   faces.extend([(a,b,c),(a,c,d)]);mi.extend([(i+r)%5,(i+r+2)%5])
  if n!='moon':faces.append((3*N+j,3*N+i,4*N+1));mi.append(0)
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(n,mesh);s.collection.objects.link(o)
 for m in mats:o.data.materials.append(m)
 for poly,k in zip(mesh.polygons,mi):poly.material_index=k
 return o
def profile(k):
 if k=='ruby':
  pts=[]
  for i in range(40):
   t=2*pi*i/40;x=16*sin(t)**3/17;y=(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/17
   pts.append((x,y+.06))
  return list(reversed(pts))
 if k=='diamond':return [(0,1.12),(-.82,.02),(0,-1.12),(.82,.02)]
 if k=='star':return [(sin(i*pi/5)*(1.06 if i%2==0 else .52),cos(i*pi/5)*(1.06 if i%2==0 else .52)) for i in reversed(range(10))]
 if k=='emerald':return [(.70,.96),(-.70,.96),(-.96,.70),(-.96,-.70),(-.70,-.96),(.70,-.96),(.96,-.70),(.96,.70)]
 if k=='amethyst':return [(sin(i*pi/3)*1.05,cos(i*pi/3)*1.05) for i in reversed(range(6))]
 # crescent-shaped profile, closed outer arc and concave inner arc
 d=.48;r=.86;ix=(1-r*r+d*d)/(2*d);a=math.acos(ix);b=math.acos((ix-d)/r)
 outer=[(cos(a+i*(2*pi-2*a)/24),sin(a+i*(2*pi-2*a)/24)) for i in range(25)]
 inner=[(d+r*cos((2*pi-b)-i*(2*pi-2*b)/24),r*sin((2*pi-b)-i*(2*pi-2*b)/24)) for i in range(1,24)]
 return outer+inner
collections=[]
def register(name,objs):
 col=bpy.data.collections.new('GEM · '+name);s.collection.children.link(col)
 for o in objs:
  for p in list(o.users_collection):p.objects.unlink(o)
  col.objects.link(o)
 collections.append(col);return col
def current(before):return [o for o in bpy.data.objects if o not in before and o.type=='MESH']
def render(name,res=(340,340)):
 s.render.resolution_x,s.render.resolution_y=res;s.render.filepath=os.path.join(out,name+'.png')
 if not (os.environ.get('GEMS_REUSE') and os.path.isfile(s.render.filepath) and not (name=='moon' and os.environ.get('GEMS_REBUILD_MOON')) and not (name.startswith('world-') and os.environ.get('GEMS_REBUILD_WORLD'))):bpy.ops.render.render(write_still=True)
for k in colors:
 before=set(bpy.data.objects);facet(k,profile(k),gemm[k]);col=register(k,current(before));camera((0,0,0),(0,-2.2,7.4),2.55);render(k);col.hide_render=True
before=set(bpy.data.objects)
box('Treasure chest body',(0,0,.52),(1.85,1.16,.83),wood,.13);box('Curved lid',(0,0,1.02),(1.89,1.18,.34),gold,.15)
for x in [-.65,.65]:box('Lid bands',(x,0,1.04),(.17,1.20,.36),cream,.03);box('Front golden bars',(x,-.59,.55),(.15,.06,.86),gold,.035)
box('Lock',(0,-.67,.69),(.35,.13,.31),gold,.05);uv('Lock hole',(0,-.75,.70),(.075,.037,.08),dark)
col=register('chest',current(before));camera((0,0,.65),(2,-7,4),2.9);render('chest');col.hide_render=True
# Original owl keeper with leaf-shaped wings and an emerald crown.
before=set(bpy.data.objects);uv('Owl body',(0,0,.69),(.57,.41,.67),brown);uv('Belly',(0,-.33,.60),(.40,.14,.43),cream);uv('Owl head',(0,0,1.48),(.67,.49,.53),brown)
for x in [-.46,.46]:
 uv('Owl ear',(x,0,1.82),(.19,.15,.24),brown);uv('Eye disk',(x*.55,-.38,1.52),(.29,.12,.29),cream);uv('Eye white',(x*.55,-.48,1.52),(.18,.06,.19),white);uv('Pupil',(x*.55+.035,-.54,1.52),(.085,.03,.095),dark);uv('Eye glint',(x*.55+.01,-.56,1.56),(.032,.015,.032),white);uv('Cheek',(x*.9,-.43,1.30),(.09,.045,.06),pink);uv('Wing',(x*1.18,-.02,.91),(.19,.28,.39),mint);uv('Claw',(x*.61,-.02,.16),(.23,.22,.14),gold)
ico('Beak',(0,-.52,1.33),.13,gold);uv('Crown band',(0,0,1.90),(.43,.31,.13),gold)
for i in range(3):ico('Crown emerald',(-.27+i*.27,-.12,2.02),.13,mint)
objs=current(before);col=register('keeper',objs);camera((0,0,1.08),(0,-7,2.6),2.9);render('keeper',(380,380))
for o in objs:
 if o.name.split('.')[0]=='Wing':
  old=o.location.copy();o.keyframe_insert('location',frame=1);o.location.z+=.37;o.location.x*=1.16;o.keyframe_insert('location',frame=12);o.location=old;o.keyframe_insert('location',frame=24)
s.frame_set(12);render('keeper-cheer',(380,380));s.frame_set(1);col.hide_render=True
# Environment illustrations, designed for hero/board trim, not gameplay collision.
themes={
 'garden':(mat('Garden soil',(.28,.55,.23),.6),mat('Garden backdrop',(.31,.73,.62),.5),pink),
 'forest':(mat('Forest moss',(.09,.32,.18),.6),mat('Forest night',(.12,.26,.34),.5),mint),
 'cave':(mat('Cave slate',(.24,.17,.38),.6),mat('Cave backdrop',(.25,.11,.42),.5),gemm['amethyst'][4])}
for name,(ground,back,accent) in themes.items():
 before=set(bpy.data.objects);rng=random.Random(90+len(name));box('Diorama ground',(0,0,-.16),(9,8,.25),ground,.12);box('Backdrop',(0,3.3,2.4),(10,.2,6),back,.06)
 for x in [-3.5,-2.2,2.2,3.5]:
  y=rng.uniform(.5,2.5)
  if name=='cave':
   for j in range(3):
    cr=ico('Tall crystal',(x+(j-1)*.37,y,.41+j*.15),.34+j*.07,accent if j%2 else gemm['moon'][3]);cr.scale=(.85,.8,1.65);cr.rotation_euler.y=(j-1)*.24
   uv('Cave rock',(x,y,.13),(.70,.49,.24),ground)
  elif name=='forest':
   rod('Tall forest trunk',(x,y,0),(x,y,2.25),.11,wood)
   for j in range(3):cone('Forest pine branches',(x,y,1.0+j*.53),.70-j*.15,1.04,green if j%2 else mint)
   for j in range(3):uv('Firefly',(x+.38*cos(j*2),y-.48,1.12+j*.32),(.055,.055,.055),gold)
  else:
   rod('Flower stalk',(x,y,0),(x,y,1.45),.07,green)
   for j in range(7):
    a=j*2*pi/7;uv('Giant blossom petal',(x+.37*cos(a),y-.08,1.48+.37*sin(a)),(.25,.14,.24),accent)
   uv('Flower golden center',(x,y-.20,1.48),(.32,.15,.30),gold)
   uv('Garden leaf',(x-.28,y,.65),(.34,.15,.15),green)
 for x in [-3.5,-2.5,2.5,3.5]:
  for j in range(3):
   y=-1.8+j*.7
   uv('Rounded stone',(x,y,.09+rng.random()*.07),(.22,.19,.13),cream if name=='garden' else back)
   if name=='forest':
    rod('Lantern mushroom stem',(x+.2,y,0),(x+.2,y,.30),.055,cream);uv('Glowing mushroom cap',(x+.2,y,.31),(.21,.16,.11),mint)
   elif name=='garden':
    rod('Small stem',(x+.18,y,0),(x+.18,y,.34),.035,green);uv('Small bud',(x+.18,y,.36),(.15,.11,.14),pink)
   else:ico('Small cavern jewel',(x+.16,y,.22),.16,gemm['diamond'][3])
 if name=='cave':
  for i in range(5):cone('Hanging cavern formation',(-3.6+i*1.8,2.85,2.7),.27,.8,back).rotation_euler.x=pi
 col=register(name,current(before));camera((0,0,1.0),(0,-8,5.1),7.5);render('world-'+name,(600,480));col.hide_render=True
for i,col in enumerate(collections):col.hide_render=i!=len(collections)-1;col.hide_viewport=i!=len(collections)-1
s.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'garden-gems.blend'))
