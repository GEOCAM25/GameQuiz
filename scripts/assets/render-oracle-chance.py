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
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.05
 world=bpy.data.worlds.new('Cosmic indigo');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.13,.10,.28,1);world.node_tree.nodes['Background'].inputs[1].default_value=.32;s.world=world
 bpy.ops.object.camera_add(location=position);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=scale;s.camera=o
 light((-4,-5,7),(0,0,1),1550,(1,.86,.68),5);light((6,2,5),(0,0,1),1300,(.56,.75,1),5)
 return s
def render(s,name):
 s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))


def colors():
 return dict(navy=mat('Midnight navy',(.035,.065,.20),.15),violet=mat('Violet enamel',(.40,.17,.82),.18),aqua=mat('Cyan',(.05,.72,.83),.12),gold=mat('Sunny yellow',(.98,.57,.035),.25),rose=mat('Rose',(.94,.20,.40),.12),white=mat('Ivory white',(.98,.96,.85)),moon=mat('Lavender',(.52,.50,.92),.12),wood=mat('Warm timber',(.35,.18,.10)),leaf=mat('Mint',(.10,.65,.40)),dark=mat('Ink',(.018,.028,.08)),glow=mat('Luminous star',(.98,.74,.24),0,.35,2),glass=mat('Window teal',(.09,.42,.71),.2,.22))
def star(name,pos,r,inner,depth,m,rot=0):
 verts=[];faces=[]
 for z in [-depth/2,depth/2]:
  for k in range(10):
   a=math.pi/2+k*math.tau/10+rot;rr=r if k%2==0 else inner;verts.append((rr*math.cos(a),rr*math.sin(a),z))
 faces.append(tuple(range(9,-1,-1)));faces.append(tuple(range(10,20)))
 for k in range(10):faces.append((k,(k+1)%10,(k+1)%10+10,k+10))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.location=pos;finish(o,m);b=o.modifiers.new('Soft star edges','BEVEL');b.width=.035;b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o
def token(kind,pos,r,c):
 x,y,z=pos
 if kind=='sun':
  cyl('Sun face',(x,y,z),r*.68,r*.32,c['gold'])
  for k in range(10):
   a=k*math.tau/10;o=box('Sun ray',(x+math.cos(a)*r*.81,y+math.sin(a)*r*.81,z),(r*.43,r*.15,r*.25),c['gold'],.025);o.rotation_euler[2]=a
 elif kind=='moon':
  # Crescent mesh with two joined arcs; no boolean modifier required.
  verts=[]
  points=[(r*math.cos(math.radians(a)),r*math.sin(math.radians(a))) for a in range(55,306,10)]
  points += [(r*.66*math.cos(math.radians(a))+r*.40,r*.76*math.sin(math.radians(a))) for a in range(290,69,-10)]
  count=len(points)
  for zz in [-r*.13,r*.13]:verts.extend((a,b,zz) for a,b in points)
  faces=[tuple(range(count-1,-1,-1)),tuple(range(count,count*2))]
  for k in range(count):faces.append((k,(k+1)%count,(k+1)%count+count,k+count))
  mesh=bpy.data.meshes.new('Crescent mesh');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('Crescent',mesh);bpy.context.collection.objects.link(o);o.location=pos;finish(o,c['moon']);b=o.modifiers.new('Rounded moon','BEVEL');b.width=.028;b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 elif kind=='star':star('Five point star',pos,r,r*.49,r*.28,c['rose'])
 else:
  sphere('Planet sphere',pos,(r*.67,r*.67,r*.67),c['aqua'])
  bpy.ops.mesh.primitive_torus_add(major_radius=r*.83,minor_radius=r*.078,major_segments=40,minor_segments=12,location=pos,rotation=(.23,.17,0));o=bpy.context.object;o.name='Planet ring';finish(o,c['white'])
def science_machine(x,y,z,c,scale=1):
 s=scale;box('Machine pedestal',(x,y,z+.45*s),(1.5*s,1.12*s,.8*s),c['navy'],.14*s)
 box('Machine base trim',(x,y,z+.82*s),(1.58*s,1.18*s,.17*s),c['aqua'],.05*s)
 box('Capsule clear tank back',(x,y+.45*s,z+1.53*s),(1.37*s,.10*s,1.35*s),c['glass'],.04*s)
 for dx in [-.70,.70]:
  box('Tank structural frame',(x+dx*s,y,z+1.53*s),(.10*s,1.1*s,1.4*s),c['violet'],.04*s)
 box('Machine roof',(x,y,z+2.25*s),(1.57*s,1.14*s,.2*s),c['violet'],.10*s)
 for i,(dx,dz,col) in enumerate([(-.40,1.08,'gold'),(.05,1.08,'rose'),(.41,1.1,'moon'),(-.20,1.50,'aqua'),(.28,1.54,'gold'),(-.38,1.86,'moon'),(.12,1.9,'rose')]):
  sphere('Color capsule',(x+dx*s,y-.10*s,z+dz*s),(.20*s,.20*s,.20*s),c[col])
 box('Display',(x,y-.57*s,z+.52*s),(.68*s,.07*s,.26*s),c['white'],.055*s)
 for i in range(4):box('Data indicator',(x-.22*s+i*.15*s,y-.62*s,z+.52*s),(.08*s,.02*s,.10*s),[c['gold'],c['rose'],c['moon'],c['aqua']][i],.02*s)
 cyl('Experiment button',(x+.53*s,y-.61*s,z+.29*s),.15*s,.12*s,c['gold'],(math.pi/2,0,0))
def telescope(x,y,z,c,s=1):
 for a in [0,math.tau/3,2*math.tau/3]:
  a1=(x+.54*s*math.cos(a),y+.54*s*math.sin(a),z+.1*s);a2=(x,y,z+1.29*s);mid=tuple((u+v)/2 for u,v in zip(a1,a2));o=cyl('Tripod',mid,.045*s,(Vector(a2)-Vector(a1)).length,c['wood']);o.rotation_euler=(Vector(a2)-Vector(a1)).to_track_quat('Z','Y').to_euler()
 cyl('Scope pivot',(x,y,z+1.3*s),.14*s,.32*s,c['gold'])
 o=cyl('Telescope tube',(x,y,z+1.65*s),.23*s,1.32*s,c['violet'],(0,math.pi/3,0))
 for side,col in [(-1,'navy'),(1,'aqua')]:
  cyl('Scope cap',(x+side*.58*s*math.sin(math.pi/3),y,z+1.65*s+side*.58*s*math.cos(math.pi/3)),.27*s,.16*s,c[col],(0,math.pi/3,0))
def owl(x,y,z,c,s=1):
 feather=mat('Owl golden feathers',(.75,.37,.09));belly=mat('Cream feathers',(.94,.76,.47));eye=c['dark']
 sphere('Owl body',(x,y,z+.75*s),(.52*s,.39*s,.55*s),feather);sphere('Owl chest',(x,y-.30*s,z+.74*s),(.36*s,.14*s,.40*s),belly);sphere('Owl head',(x,y-.04*s,z+1.43*s),(.52*s,.43*s,.47*s),feather)
 for dx in [-.28,.28]:
  sphere('Face disk',(x+dx*.85*s,y-.38*s,z+1.47*s),(.24*s,.09*s,.28*s),belly);sphere('Eye white',(x+dx*.73*s,y-.46*s,z+1.49*s),(.15*s,.06*s,.17*s),c['white']);sphere('Dark pupil',(x+dx*.73*s,y-.52*s,z+1.48*s),(.09*s,.04*s,.11*s),eye);sphere('Eye gleam',(x+(dx*.73+.025)*s,y-.556*s,z+1.53*s),(.025*s,.012*s,.025*s),c['white'])
  sphere('Wing',(x+dx*1.65*s,y+.00*s,z+.76*s),(.20*s,.27*s,.42*s),c['violet']);sphere('Foot',(x+dx*.83*s,y-.09*s,z+.22*s),(.17*s,.22*s,.12*s),c['gold'])
 for dx in [-.30,.30]:
  o=sphere('Feather tuft',(x+dx*s,y+.02*s,z+1.77*s),(.14*s,.15*s,.25*s),feather);o.rotation_euler[1]=dx*.7
 sphere('Small beak',(x,y-.51*s,z+1.32*s),(.11*s,.11*s,.09*s),c['gold'])
 box('Lab collar',(x,y-.31*s,z+.99*s),(.40*s,.10*s,.11*s),c['aqua'],.04*s)
 box('Science badge',(x,y-.43*s,z+.87*s),(.20*s,.05*s,.20*s),c['white'],.04*s);star('Badge star',(x,y-.46*s,z+.87*s),.075*s,.035*s,.02*s,c['gold'],0).rotation_euler[0]=math.pi/2
def scene(i):
 scene=setup(768,450,False,(6,-11,8),(0,.6,1),13.7);c=colors()
 box('Star lab miniature',(0,0,-.27),(11.2,7.7,.52),c['navy'],.24)
 ground=mat('Laboratory floor',[(.20,.16,.40),(.18,.35,.34),(.26,.29,.51)][i]);box('Color floor',(0,0,.04),(11,7.5,.18),ground,.18)
 for j in range(8):
  for k in range(5):
   if (j+k)%2==0:box('Floor tile',(-4.7+j*1.32,-2.7+k*1.27,.15),(1.17,1.12,.035),c['violet'] if i==0 else c['aqua'] if i==1 else c['moon'],.02)
 box('Distant lab wall',(0,3.58,2.12),(10.9,.20,4.0),c['navy'],.1)
 for j in range(5):
  st=star('Wall constellation',(-4.1+j*2.0,3.40,2.65+(j%2)*.54),.32,.13,.09,c['glow']);st.rotation_euler[0]=math.pi/2
 science_machine(2.5,.55,.16,c,1.18)
 telescope(-2.6,1,.15,c,1.2)
 if i==0:
  cyl('Observatory central plinth',(0,-.50,.42),1.25,.48,c['violet']);sphere('Model planet',(0,-.50,1.24),(.77,.77,.77),c['aqua'])
  bpy.ops.mesh.primitive_torus_add(major_radius=.98,minor_radius=.07,location=(0,-.5,1.24),rotation=(.3,.2,0));finish(bpy.context.object,c['gold'])
 elif i==1:
  for x,y in [(-3,-1.9),(0,1.0),(3,-2.0)]:
   cyl('Garden planter',(x,y,.36),.66,.4,c['rose'])
   for dx in [-.25,.25]:
    cyl('Plant stem',(x+dx,y,.9),.04,.75,c['leaf']);sphere('Leaf',(x+dx*1.6,y,.95),(.27,.13,.13),c['leaf']);sphere('Flower',(x+dx,y,1.32),(.18,.18,.17),c['gold'])
 else:
  for x,z,col in [(-1.6,1.4,'rose'),(.1,2.0,'aqua'),(1.4,1.45,'moon')]:
   o=box('Kite diamond',(x,-.95,z),(.73,.10,.73),c[col],.08);o.rotation_euler[1]=math.pi/4;cyl('Kite display stem',(x,-.95,z*.48),.025,z*.86,c['white'])
 owl(-.4,-2.3,.12,c,.85)
 render(scene,'scene-'+str(i))
def prop(kind):
 c=None
 if kind=='owl':
  s=setup(300,300,True,(2,-5,2.7),(0,0,1.0),2.4);c=colors();owl(0,0,0,c)
 elif kind=='machine':
  s=setup(300,300,True,(3,-7,3.5),(0,0,1.14),3.1);c=colors();science_machine(0,0,0,c)
 elif kind=='die':
  s=setup(244,244,True,(3,-5,4),(0,0,.75),2.8);c=colors();box('Toy die',(0,0,.75),(1.35,1.35,1.35),c['white'],.16)
  for x,y in [(-.38,-.38),(.38,.38),(0,0)]:cyl('Top pip',(x,y,1.431),.105,.018,c['violet'])
  for x,z in [(-.36,.40),(.36,1.10)]:cyl('Front pip',(x,-.681,z),.11,.018,c['navy'],(math.pi/2,0,0))
  for y,z in [(-.35,.39),(.35,.39),(-.35,1.11),(.35,1.11)]:cyl('Side pip',(.681,y,z),.11,.018,c['rose'],(0,math.pi/2,0))
 else:
  s=setup(164,164,True,(1.8,-2.8,7),(0,0,.5),2.5);c=colors();token(kind,(0,0,.5),.91,c)
 render(s,kind)
wanted=set(sys.argv[sys.argv.index('--')+2:])
for i in range(3):
 if not wanted or 'scene-'+str(i) in wanted:scene(i)
for kind in ['owl','machine','die','sun','moon','star','planet']:
 if not wanted or kind in wanted:prop(kind)
