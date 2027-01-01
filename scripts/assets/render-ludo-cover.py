"""Original Ludo board composition rendered in Blender with generated original pawns."""
import bpy,math,sys
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0])
palette=[(.94,.045,.16),(.015,.62,.40),(1,.52,.035),(.035,.33,.98)]
def mat(name,col,rough=.45,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
paint=[mat('Enamel '+str(i),c,.28,.06) for i,c in enumerate(palette)]
wood=mat('Walnut cabinet',(.12,.052,.027),.56);edge=mat('Warm wood',(.31,.14,.068),.48);brass=mat('Brass frame',(.72,.43,.12),.30,.45);cream=mat('Ivory squares',(.89,.82,.65),.67);ink=mat('Deep navy dice',(.045,.035,.075),.45);tablemat=mat('Studio velvet',(.035,.038,.118),.74);white=mat('White pips',(.95,.92,.85),.42)
def box(name,at,size,material,bev=0,root=None):
 bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name=name;o.parent=root;o.location=at;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
 if bev:mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bev;mod.segments=3
 return o
def disc(name,at,r,depth,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=at);o=bpy.context.object;o.name=name;o.data.materials.append(m);return o
def turn(x,y,n):
 for _ in range(n):x,y=14-y,x
 return x-7,y-7
def pos(k,d,i=0):
 quarter=[(1,6),(2,6),(3,6),(4,6),(5,6),(6,5),(6,4),(6,3),(6,2),(6,1),(6,0),(7,0),(8,0)]
 if d<0:return turn(1.42+i%2*2.16,1.42+i//2*2.16,k)
 if d>=51:return turn(d-50,7,k)
 q=(k*13+d)%52;return turn(*quarter[q%13],q//13)
models=[o for o in bpy.context.scene.objects if o.name.startswith('Ludo pawn')];models.sort(key=lambda o:o.name)
for o in models:o.hide_render=True;o.location=(0,0,-8)
box('Velvet tabletop',(0,0,-.67),(32,32,.15),tablemat,.1)
box('Walnut box',(0,0,-.34),(15.80,15.80,.64),wood,.30)
box('Raised wood lip',(0,0,-.045),(15.67,15.67,.19),edge,.22)
box('Brass inlay',(0,0,.04),(15.38,15.38,.10),brass,.18)
box('Ivory board',(0,0,.11),(15.11,15.11,.13),cream,.15)
for k in range(4):
 x,y=turn(2.5,2.5,k);box('Seat color',(x,y,.23),(5.9,5.9,.17),paint[k],.12);box('Home inset',(x,y,.34),(4.65,4.65,.13),cream,.25)
 for j in range(4):
  x,y=pos(k,-1,j);disc('Pawn socket',(x,y,.423),.53,.07,paint[k]);disc('Ivory ring',(x,y,.463),.39,.022,cream)
 for d in range(51,57):
  x,y=pos(k,d);box('Home stretch',(x,y,.22),(.93,.93,.12),paint[k],.06)
 for d in range(13):
  x,y=pos(0,k*13+d) if k*13+d<=50 else turn(8,0,3)
  # use exact path index for last cell instead
  quarter=[(1,6),(2,6),(3,6),(4,6),(5,6),(6,5),(6,4),(6,3),(6,2),(6,1),(6,0),(7,0),(8,0)]
  x,y=turn(*quarter[d],k)
  box('Track tile',(x,y,.20),(.935,.935,.10),paint[k] if d==0 else cream,.035)
  if d in (0,8):disc('Safe star medallion',(x,y,.267),.18,.028,white if d==0 else brass)
box('Crowned center',(0,0,.21),(2.9,2.9,.10),brass,.10)
disc('Round center trophy',(0,0,.34),.66,.19,brass)
for i in range(5):
 a=i*math.pi*2/5;bpy.ops.mesh.primitive_cone_add(vertices=5,radius1=.2,radius2=.075,depth=.52,location=(.39*math.cos(a),.39*math.sin(a),.7));bpy.context.object.data.materials.append(brass)
# large, recognizable pawn models on actual legal board coordinates.
layout=[[-1,5,12,-1],[-1,21,33,-1],[8,18,-1,-1],[3,41,-1,-1]]
for k,places in enumerate(layout):
 for i,d in enumerate(places):
  o=models[k].copy();o.data=models[k].data.copy();o.hide_render=False;bpy.context.collection.objects.link(o);o.name='Pawn in play';x,y=pos(k,d,i);o.location=(x,y,.49 if d<0 else .27);o.scale=(1.26,1.26,1.26);o.rotation_euler.z=k*.32
# Two dice on board edge, white pip placement on visible top faces.
def dice(at,roll,angle):
 o=bpy.data.objects.new('Die pivot',None);bpy.context.collection.objects.link(o);o.location=at;o.rotation_euler.z=angle
 box('Die body',(0,0,0),(1.48,1.48,1.48),white,.19,o)
 dotcoords={1:[(0,0)],2:[(-.36,-.36),(.36,.36)],3:[(-.36,-.36),(0,0),(.36,.36)],4:[(-.36,-.36),(-.36,.36),(.36,-.36),(.36,.36)],5:[(-.36,-.36),(-.36,.36),(.36,-.36),(.36,.36),(0,0)],6:[(-.36,-.4),(-.36,0),(-.36,.4),(.36,-.4),(.36,0),(.36,.4)]}
 for x,y in dotcoords[roll]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8);pip=bpy.context.object;pip.parent=o;pip.location=(x,y,.744);pip.scale=(.12,.12,.022);pip.data.materials.append(ink)
 for x,z in dotcoords[2]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8);pip=bpy.context.object;pip.parent=o;pip.location=(x,-.744,z);pip.scale=(.12,.022,.12);pip.data.materials.append(ink)
dice((3.2,-7.38,1.02),5,.27);dice((5.0,-7.36,1.02),2,-.42)
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,energy,c,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=c;d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;point(o,(0,0,.3))
area('Warm tabletop',(-7,-6,12),2600,(1,.78,.59),8);area('Blue rim',(7,8,11),2900,(.56,.76,1),8);area('Soft front',(1,-10,9),1350,(1,.92,.74),6)
d=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',d);bpy.context.collection.objects.link(cam);cam.location=(12,-14,18);point(cam,(0,0,.2));d.type='ORTHO';d.ortho_scale=22.3
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.render.resolution_x=600;sc.render.resolution_y=420;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out.resolve());sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.095,.12,.20,1);sc.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.6;sc.view_settings.look='AgX - Medium High Contrast'
bpy.ops.render.render(write_still=True)
if len(args)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
