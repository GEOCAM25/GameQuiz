"""Render an original GameQuiz football cover from the generated Blender asset."""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
for obj in list(bpy.context.scene.objects):
    if obj.type=='MESH':obj.location.z+=.48
def mat(name,color,rough=.75,emission=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough
    if emission:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emission
    return m
green=[mat('Strip emerald',(.022,.27,.09)),mat('Strip bright',(.045,.38,.12))]
white=mat('Pitch paint',(.91,.96,.83),.65)
navy=mat('Stadium graphite',(.035,.07,.15))
cyan=mat('Electric cyan',(.06,.72,.9),.28,1.5)
amber=mat('Arena gold',(.96,.55,.08),.4,1.2)
red=mat('Coral seats',(.85,.12,.09))
blue=mat('Blue seats',(.07,.30,.85))
def box(name,loc,dim,material,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new('Rounded edge','BEVEL');mod.width=bevel;mod.segments=2
    return o
for j in range(12):box('Mown turf '+str(j),(0,-5.5+j,.0),(10,1.004,.025),green[j%2])
for x in (-4.5,4.5):box('Touch line',(x,0,.019),(.055,11.5,.012),white)
box('Center line',(0,0,.021),(9,.055,.012),white)
for i in range(48):
    a=2*math.pi*i/48
    p=box('Center circle',(math.cos(a)*1.7,math.sin(a)*1.7,.023),(.23,.045,.01),white);p.rotation_euler.z=a+math.pi/2
for side in (-1,1):
    x=side*4.95
    for j in range(3):
        rowX=x+side*j*.42
        box('Terrace',(rowX,2.3,.34+j*.34),(.42,8,.52+j*.55),navy,.035)
        for k in range(14):
            box('Seat',(rowX,-1.1+k*.57,.64+j*.40),(.31,.36,.25),blue if (k+j)%3 else red,.035)
    box('LED rail',(x,2.3,1.42),(.08,8,.10),cyan)
for x in (-1.7,1.7):
    box('Goal upright',(x,4.65,.87),(.10,.1,1.75),white,.016)
    box('Rear goal upright',(x,5.4,.87),(.07,.07,1.75),white,.01)
    box('Goal roof',(x,5.0,1.72),(.07,.75,.07),white)
box('Crossbar',(0,4.65,1.72),(3.5,.1,.1),white,.016)
box('Rear crossbar',(0,5.4,1.72),(3.5,.07,.07),white)
for i in range(15):box('Net strand',(-1.7+i*3.4/14,5.4,.86),(.018,.018,1.72),white)
for i in range(8):box('Net row',(0,5.4,i*.24),(3.4,.018,.018),white)
box('Back wall',(0,6.3,.9),(11,.22,1.8),navy,.05)
box('Back LED',(0,6.16,1.48),(10,.05,.12),amber)
for x in (-3.9,3.9):
    box('Floodlight tower',(x,6.05,2.2),(.13,.13,2.8),navy,.02)
    box('Floodlight bank',(x,6.02,3.5),(1.15,.3,.35),navy,.05)
    for j in range(4):box('Floodlight',(x-.39+j*.26,5.84,3.5),(.2,.05,.20),cyan,.01)
box('Upper stadium beam',(0,6.25,2.5),(10,.26,.16),navy,.03)
box('Upper stadium neon',(0,6.1,2.45),(10,.05,.06),cyan)

def point_at(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,power,color,size,target):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.color=color;data.shape='DISK';data.size=size
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.location=loc;point_at(obj,target)
area('Warm stadium key',(-3,-4,5),1050,(1,.82,.62),4,(0,0,.5));area('Cool rim',(3.3,2.5,4.5),1450,(.40,.74,1),3,(0,0,.5));area('Front softbox',(0,-5,2.2),400,(.9,1,1),3,(0,0,.45))
camdata=bpy.data.cameras.new('Hero camera');cam=bpy.data.objects.new('Hero camera',camdata);bpy.context.collection.objects.link(cam);cam.location=(2.35,-3.9,1.72);point_at(cam,(0,.55,.65));camdata.lens=39;bpy.context.scene.camera=cam
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=96;scene.cycles.use_denoising=False
scene.render.resolution_x=560;scene.render.resolution_y=372;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out.resolve())
scene.world.use_nodes=True;bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.035,.085,.19,1);bg.inputs['Strength'].default_value=.42;scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.render.render(write_still=True)
print('ORIGINAL COVER',out)
