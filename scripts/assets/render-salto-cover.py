"""Original Salto Turbo cover scene in Blender; no third-party models."""
import bpy,math,sys,random
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,metal=0,rough=.32):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*c,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough;return m
cyan=mat('Lagoon',(.025,.53,.71));blue=mat('Deep cyan',(.035,.19,.42));pink=mat('Coral',(.95,.05,.24));yellow=mat('Gold',(1,.65,.035));purple=mat('Purple',(.42,.12,.83));white=mat('Porcelain',(.94,.98,1));navy=mat('Eyes',(.025,.04,.08));green=mat('Mint',(.13,.72,.42));water=mat('Water',(.035,.22,.38),.22,.22)
def cube(name,loc,size,m,bevel=.13,rot=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler.z=rot;o.data.materials.append(m)
 if bevel:mod=o.modifiers.new('Soft manufactured edges','BEVEL');mod.width=bevel;mod.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def ball(name,loc,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=True
 return o
cube('Water base',(0,8,-.6),(35,52,.5),water)
for y,length in [(0,8),(9,8),(20,10)]:
 cube('Floating obstacle course',(0,y,0),(8.7,length,.68),blue,.22)
 cube('Running surface',(0,y,.38),(8.1,length-.2,.21),cyan,.12)
 for x in (-3.85,3.85):cube('Safety rail',(x,y,.6),(.27,length-.22,.24),yellow,.09)
 for i in range(int(length)):
  cube('Lane detail',(0,y-length/2+.5+i,.51),(.12,.42,.024),white,.01)
# obstacles
for x in (-3.1,3.1):
 cube('Hurdle post',(x,3.25,1.06),(.42,.5,1.45),pink,.16)
cube('Hurdle crossbar',(0,3.25,1.68),(6.8,.44,.42),pink,.17)
for x,y in [(-2,8.1),(1.5,11.5),(-1.8,18)]:
 ball('Soft bumper',(x,y,1.16),(.82,.82,.82),purple)
 cube('Base',(x,y,.65),(1.85,1.85,.35),yellow,.14)
for x in (-3.1,3.1):
 cube('Finish post',(x,22,1.9),(.75,.8,3),purple,.2)
cube('Finish arch',(0,22,3.5),(6.9,.8,.75),purple,.2)
for i in range(12):cube('Finish checker',(-3.3+i*.6,21.9,.53),(.6,.7,.03),white if i%2 else navy,.01)
def mascot(x,y,z,skin,shirt,lean):
 ball('Chibi head',(x,y,z+1.1),(.57,.5,.56),skin)
 ball('Body',(x,y,z+.37),(.46,.35,.58),shirt)
 for sign in (-1,1):
  ball('Eye',(x+sign*.19,y-.43,z+1.17),(.115,.075,.15),white)
  ball('Pupil',(x+sign*.19,y-.49,z+1.17),(.051,.025,.08),navy)
  ball('Hand',(x+sign*.54,y+sign*.18,z+.48),(.19,.19,.2),skin)
  ball('Shoe',(x+sign*.24,y+sign*.30,z-.28),(.23,.42,.2),white)
 ball('Smile',(x,y-.46,z+.96),(.15,.025,.055),navy)
mascot(-.75,1.6,1.62,yellow,pink,1)
mascot(1.65,-.6,.95,green,purple,-1)
mascot(-2.5,6.7,1.0,white,blue,1)
# scenery pillars and tropical islands
random.seed(42)
for i in range(18):
 x=random.choice([-1,1])*random.uniform(5.2,12);y=random.uniform(-4,27);h=random.uniform(.15,1.1)
 ball('Floating island',(x,y,-.07),(1.2,1.5,.36),green)
 cube('Toy tower',(x,y,h/2),( .9,.9,h),random.choice([yellow,pink,purple,blue]),.17)
# camera + lighting
bpy.ops.object.camera_add(location=(10.5,-13.6,12.7));cam=bpy.context.object;cam.rotation_euler=(Vector((0,6,0.9))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=16;bpy.context.scene.camera=cam
for name,loc,power,size,color in [('Key',(1,-6,10),1700,7,(1,.83,.7)),('Fill',(-7,1,6),1400,8,(.45,.8,1)),('Rim',(4,13,9),2200,6,(1,.45,.65))]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.data.color=color;l.rotation_euler=(Vector((0,5,0))-l.location).to_track_quat('-Z','Y').to_euler()
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_denoising=False;s.world.color=(.24,.34,.45);s.render.resolution_x=768;s.render.resolution_y=480;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=str(out/'salto-cover.png');bpy.ops.wm.save_as_mainfile(filepath=str(out/'salto-cover.blend'));bpy.ops.render.render(write_still=True)
