"""Original Blender assets for the fictional night delivery arcade."""
import bpy,math,random,sys,pathlib
from mathutils import Vector
out=pathlib.Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/night-delivery')
out.mkdir(parents=True,exist_ok=True)
rng=random.Random(410)
def material(name,col,metal=0,rough=.42,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if emit:p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
 return m
def finish(o,m):o.data.materials.append(m);return o
def cube(name,pos,dims,m,bevel=.06):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:mod=o.modifiers.new('Rounded body','BEVEL');mod.width=bevel;mod.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return finish(o,m)
def cylinder(name,pos,r,depth,m,rotation=(0,0,0)):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=pos,rotation=rotation);return finish(bpy.context.object,m)
def aim(o,pos):o.rotation_euler=(Vector(pos)-o.location).to_track_quat('-Z','Y').to_euler()
def light(pos,target,power,col,size):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.size=size;aim(o,target)
def setup(w,h,transparent,position,target,scale):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard'
 world=bpy.data.worlds.new('Night workshop sky');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.18,.26,.49,1);world.node_tree.nodes['Background'].inputs[1].default_value=.7;s.world=world
 bpy.ops.object.camera_add(location=position);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=scale;s.camera=o
 light((-5,-5,8),(0,0,1),1650,(1,.82,.69),6);light((5,2,7),(0,0,1),1350,(.51,.77,1),5)
 return s
def render(s,name):
 s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
def vehicle(kind):
 s=setup(256,320,True,(3,-6,10),(0,0,.5),4.5)
 colors={'van':(.08,.85,.62),'pickup':(.95,.22,.37),'truck':(1,.61,.06),'taxi':(1,.87,.12),'bus':(.53,.25,.95)}
 body=material('Paint',colors[kind],.3,.23);dark=material('Tires',(.018,.025,.045),0,.78);glass=material('Windows',(.045,.21,.36),.36,.16);chrome=material('Wheel rims',(.64,.75,.85),.7,.25);red=material('Tail light',(1,.035,.09),0,.3,.5);white=material('Head light',(.99,.99,.80),0,.3,.6);cream=material('Delivery decals',(.98,.94,.77))
 wide=1.28 if kind in ['truck','bus'] else 1.08;length=2.85 if kind=='bus' else 2.4
 cube('Chassis',(0,0,.38),(wide,length,.45),body,.16)
 if kind=='van':
  cube('Cargo cabin',(0,-.27,.83),(wide-.10,1.5,.84),body,.15);cube('Front windshield',(0,.85,.83),(wide-.26,.28,.49),glass,.07);cube('Rear doors',(0,-1.02,.77),(.85,.11,.56),cream,.05);cube('Door seam',(0,-1.09,.77),(.035,.035,.54),glass,.01);cube('Roof accent',(0,-.30,1.27),(.31,1.1,.025),cream,.015)
 elif kind=='pickup':
  cube('Cab',(0,.5,.82),(.91,.92,.76),body,.13);cube('Window',(0,.94,.83),(.73,.12,.42),glass,.06);cube('Cargo bed',(0,-.65,.61),(.83,.82,.13),dark,.07);cube('Package visible',(0,-.68,.83),(.58,.52,.36),cream,.03)
 elif kind=='truck':
  cube('Cab',(0,.78,.79),(wide-.12,.72,.76),body,.13);cube('Cargo box',(0,-.39,1.0),(wide,1.5,1.02),cream,.11);cube('Windshield',(0,1.11,.88),(.86,.13,.35),glass,.04);cube('Rear decal',(0,-1.15,.88),(.7,.10,.60),body,.04)
 elif kind=='taxi':
  cube('Passenger roof',(0,-.02,.77),(.83,1.12,.55),glass,.14);cube('Roof',(0,-.02,1.04),(.80,.90,.12),body,.06);cube('Taxi sign',(0,0,1.2),(.45,.22,.20),cream,.04)
 else:
  cube('Bus body',(0,0,.91),(wide,length,1.1),body,.14)
  for x in [-.60,.60]:
   for y in [-.84,-.28,.28,.84]:cube('Bus window',(x,y,1.03),(.06,.39,.37),glass,.02)
  cube('Bus windshield',(0,1.4,.98),(1.02,.06,.46),glass,.04);cube('Rear window',(0,-1.42,1.03),(.96,.06,.35),glass,.045);cube('Roof light stripe',(0,0,1.49),(.12,2.35,.045),cream,.015)
 for x in [-wide/2,wide/2]:
  for y in [-.80,.80]:
   cylinder('Tire',(x,y,.29),.25,.20,dark,(0,math.pi/2,0));cylinder('Hub',(x*1.13,y,.29),.14,.07,chrome,(0,math.pi/2,0))
  cube('Headlight',(x*.69,length/2,.46),(.24,.1,.14),white,.035);cube('Tail light',(x*.72,-length/2,.46),(.24,.1,.14),red,.025)
 render(s,kind)
def object_asset(kind):
 s=setup(256,256,True,(3,-6,9),(0,0,.45),3.35)
 orange=material('Orange safety',(.99,.27,.04));yellow=material('Yellow stripe',(1,.83,.10));white=material('Reflective white',(.98,.96,.8),0,.35,.15);wood=material('Wood',(.58,.30,.08));blue=material('Water',(.04,.58,.88),.36,.17);dark=material('Shadow',(.06,.12,.21))
 if kind=='barrier':
  cube('Barrier',(0,0,.64),(2.2,.32,.35),white,.06)
  for x in [-.85,-.28,.28,.85]:cube('Orange stripe',(x,-.18,.64),(.29,.04,.34),orange,.025)
  for x in [-.75,.75]:cube('Stand',(x,0,.24),(.2,.40,.48),dark,.04);cube('Foot',(x,0,.06),(.50,.8,.12),dark,.04)
 elif kind=='cone':
  for x,y in [(-.62,.22),(.6,.22),(0,-.45)]:
   cube('Cone foot',(x,y,.05),(.56,.56,.1),dark,.05)
   bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.24,radius2=.045,depth=.60,location=(x,y,.40));finish(bpy.context.object,orange)
   bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.16,radius2=.125,depth=.11,location=(x,y,.39));finish(bpy.context.object,white)
 elif kind=='puddle':
  for x,y,rx,ry in [(0,0,.95,.54),(.64,.13,.39,.31),(-.46,-.30,.51,.27)]:
   bpy.ops.mesh.primitive_uv_sphere_add(location=(x,y,.05));o=bpy.context.object;o.scale=(rx,ry,.06);finish(o,blue)
  cube('Glint',(-.2,.13,.12),(.72,.05,.04),white,.01)
 elif kind in ['crates','package']:
  for x,y,z,w in ([(-.48,.05,.31,.78),(.43,.1,.32,.72),(0,.12,.92,.57)] if kind=='crates' else [(0,0,.50,1.1)]):
   cube('Parcel',(x,y,z),(w,w,w),material('Fresh mint parcel',(.12,.70,.47)) if kind=='package' else wood,.035)
   cube('Tape cross',(x,y,z+w/2+.006),(w,.18,.02),yellow,.005);cube('Tape cross',(x,y,z+w/2+.012),(.18,w,.02),yellow,.005)
   if kind=='package':cube('Shipping label',(x,y-w/2-.005,z),(.45,.025,.30),white,.005)
 render(s,kind)
def scene(i):
 s=setup(768,420,False,(0,-12,6.5),(0,3,1.5),17)
 sky=material('Violet sky',[(.14,.10,.28),(.08,.24,.34),(.23,.15,.31)][i],0,.75,.2);floor=material('Ground',[(.09,.10,.20),(.08,.21,.26),(.13,.17,.27)][i]);building=material('Buildings',(.18,.25,.4));window=material('Windows',(.95,.61,.14),0,.35,1.2);pink=material('Neon',(.92,.20,.52),0,.4,1.5);water=material('Water',(.09,.37,.51),.35,.2);sand=material('Sand',(.67,.43,.27));cream=material('Lighthouse',(.92,.83,.66))
 cube('Base',(0,0,-.25),(40,24,.5),floor,.03);cube('Distant sky',(0,11,6),(40,.5,15),sky,.1)
 moon=material('Moon',(.98,.87,.65),0,.5,.9)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=(-5.6,9.8,6.3));o=bpy.context.object;o.scale=(.85,.08,.85);finish(o,moon)
 for j in range(22):
  x=-12+j*1.15;z=4.9+rng.random()*3.8
  if abs(x+5.6)>1.2: cube('Tiny star',(x,10.5,z),(.045,.045,.045),moon,.012)
 for x in [-10,-6,6,10]:
  cylinder('Streetlamp post',(x,1.1,1.7),.045,3.4,building);cube('Lamp arm',(x+.22,1.1,3.38),(.46,.10,.10),building,.02);cube('Lamp cap',(x+.45,1.1,3.31),(.36,.27,.12),window,.045)

 if i==0:
  for k in range(12):
   x=-13+k*2.4;h=2+rng.random()*5;cube('Block',(x,5,h/2),(2.1,2.2,h),building,.08)
   for z in range(1,int(h*2)):
    for dx in [-.55,.15,.65]:cube('Lit window',(x+dx,3.87,z*.47),(.27,.035,.19),window if (k+z)%3 else pink,.015)
   cube('Neon rooftop',(x,4.2,h+.08),(1.6,.16,.12),pink if k%2 else window,.04)
  for x in [-9,-4,4,9]:cube('Trimmed garden bed',(x,.5,.15),(1.5,.6,.3),building,.1)
 elif i==1:
  cube('Sea',(0,3,.02),(33,12,.12),water,.03)
  for k in range(10):
   x=-12+k*2.7;col=material('Container '+str(k),[(.9,.18,.13),(.17,.61,.72),(.90,.53,.11)][k%3]);cube('Container',(x,2,.55),(2.35,1.25,1.1),col,.06)
   for z in range(1,4):cube('Corrugation',(x-1+z*.5,1.36,.55),(.06,.03,.91),cream,.01)
  for x in [-8,7]:
   cube('Crane tower',(x,7,3),(.4,.4,6),window,.04);cube('Crane arm',(x,7,5.8),(5.1,.35,.35),window,.04);cylinder('Crane cable',(x+2,7,4.8),.035,1.9,building)
  for j in range(12):cube('Quay light',(-13+j*2.3,-.6,.17),(.34,.1,.15),pink if j%2 else window,.03)
 else:
  cube('Ocean',(0,4,.02),(36,14,.1),water,.02);cube('Sandbank',(-8,0,.11),(8,11,.22),sand,.1)
  for x in [-8,8]:
   cylinder('Lighthouse tower',(x,5,2.0),.54,4,cream);cylinder('Stripe',(x,5,2.8),.57,.7,pink);cylinder('Lantern',(x,5,4.2),.75,.42,window);cylinder('Roof',(x,5,4.55),.81,.2,building)
  leaf=material('Palm leaves',(.10,.58,.39));trunk=material('Palm bark',(.50,.26,.13))
  for x,y in [(-9,1),(-5,2),(6,1),(9,3)]:
   cylinder('Palm trunk',(x,y,1.5),.16,3,trunk)
   for k in range(7):
    a=k*math.tau/7;bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=10,location=(x+.55*math.cos(a),y+.55*math.sin(a),3.08));o=bpy.context.object;o.name='Palm frond';o.scale=(.92,.15,.12);o.rotation_euler[2]=a;finish(o,leaf)
  for j in range(20):
   x=-13+j*1.4;cube('Foam crest',(x,3.0+rng.random()*4,.13),(.75,.045,.035),cream,.012)

 render(s,'scene-'+str(i))
wanted=set(sys.argv[sys.argv.index('--')+2:]) if '--' in sys.argv else set()
for k in ['van','pickup','truck','taxi','bus']:
 if not wanted or k in wanted:vehicle(k)
for k in ['barrier','cone','puddle','crates','package']:
 if not wanted or k in wanted:object_asset(k)
for i in range(3):
 if not wanted or 'scene-'+str(i) in wanted:scene(i)
