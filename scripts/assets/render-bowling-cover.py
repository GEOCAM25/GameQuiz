"""Original bowling arcade cover in Blender, using the authored pin/ball geometry."""
import bpy,math,sys,random
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
pin_data=bpy.data.objects['Pin high'].data.copy();ball_data=bpy.data.objects['Ball high'].data.copy()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,metal=0,rough=.3):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;return m
wood=[mat('Maple '+str(i),c,0,.27) for i,c in enumerate([(.68,.38,.15),(.87,.55,.27),(.77,.46,.2),(.94,.66,.34)])]
dark=mat('Indigo alley',(.028,.044,.12),.2,.38);teal=mat('Sea glass',(.025,.56,.64),.35,.23);violet=mat('Lavender ball',(.27,.12,.75),.24,.17);white=mat('Enamel',(.96,.94,.87),.05,.25);red=mat('Cherry stripe',(.88,.035,.11),.1,.27);gold=mat('Brass',(.95,.67,.17),.6,.28);navy=mat('Hole',(.024,.025,.065),.1,.38)
def cube(name,loc,dim,m,bevel=.035):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:mod=o.modifiers.new('Soft edge','BEVEL');mod.width=bevel;mod.segments=3;o.modifiers.new('Normal','WEIGHTED_NORMAL')
 return o
def sphere(name,loc,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m)
 for f in o.data.polygons:f.use_smooth=True
 return o
cube('Floor',(0,4,-.34),(12,22,.5),dark)
for i in range(18):cube('Maple board',(-2.7+(i+.5)*5.4/18,4,-.02),(5.4/18-.012,20,.20),wood[i%4],.015)
for side in [-1,1]:
 cube('Gutter',(side*3.15,4,-.03),(.75,20,.20),dark,.08)
 cube('Rail',(side*3.62,4,.18),(.23,20,.28),teal,.08)
 if side>0:continue # open cutaway toward the hero camera
 cube('Side wall',(side*5.3,6,2.8),(.28,18,5.7),dark,.10)
 for y in (-1,3,7,11):
  cube('Light inset',(side*5.10,y,2.2),(.1,1.9,3.5),violet,.1)
  cube('Light cap',(side*5.00,y,4),(.15,2.1,.12),gold,.05)
for x in [-1.65,-1.1,-.55,0,.55,1.1,1.65]:
 cube('Aim marker',(x,0.1+abs(x)*.18,.10),(.11,.27,.02),dark,.005)
cube('Pin wall',(0,10.8,2.3),(10.7,.4,4.9),dark,.10)
cube('Pin display',(0,10.53,3.0),(5.0,.14,2.45),teal,.1)
for i in range(10):
 row=0
 while (row+1)*(row+2)//2<=i:row+=1
 col=i-row*(row+1)//2;sphere('Stand indicator',((col-row/2)*.85,10.35,2.0+row*.52),(.11,.06,.11),gold if i%3==0 else white)
# two neat pins and six toppling in their own rigid parent groups.
poses=[(-.0,4.45,0,0),(-.66,5.1,.55,-.36),(.65,5.1,-.6,.52),(-1.26,5.75,.03,0),(0,5.8,1.0,.12),(1.28,5.75,-.84,-.42),(-1.9,6.45,.50,.17),(-.65,6.45,0,0),(.65,6.45,-.8,.5),(1.9,6.45,.45,-.1)]
for j,(x,y,rx,ry) in enumerate(poses):
 parent=bpy.data.objects.new('Pin assembly '+str(j),None);bpy.context.collection.objects.link(parent);parent.location=(x,y,.12 if abs(rx)<.1 else .45);parent.rotation_euler=(rx,ry,.22*j)
 p=bpy.data.objects.new('Enamel pin '+str(j),pin_data.copy());bpy.context.collection.objects.link(p);p.parent=parent;p.scale=(.085,.085,.085);p.data.materials.append(white)
 for z,r in [(24.1,3.02),(27.1,3.18)]:
  bpy.ops.mesh.primitive_torus_add(major_radius=r*.085,minor_radius=.052,major_segments=32,minor_segments=8);ring=bpy.context.object;ring.name='Red neck band';ring.parent=parent;ring.location=(0,0,z*.085);ring.data.materials.append(red)
ball=bpy.data.objects.new('Hero bowling ball',ball_data.copy());bpy.context.collection.objects.link(ball);ball.location=(.28,1.33,1.02);ball.scale=(1,1,1);ball.rotation_euler=(.55,.3,.1);ball.data.materials.append(violet)
for x,z in [(-3,5),(3,5),(0,9)]:
 a=Vector((x,-z,math.sqrt(10.5**2-x*x-z*z))).normalized();o=sphere('Finger hole',(0,0,0),(.11,.11,.07),navy);o.parent=ball;o.location=a*.953;o.rotation_euler=a.to_track_quat('Z','Y').to_euler()
# warm and colored lighting, without external textures.
for name,loc,power,size,color in [('Warm key',(-3,-2,7),2250,6,(1,.77,.48)),('Cyan rim',(4,9,6),2200,5,(.27,.85,1)),('Violet fill',(-5,7,4),1650,6,(.68,.43,1)),('Front',(2,0,4),850,4,(.96,.92,1))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,4,1.1))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(7.25,-8.15,6.1));cam=bpy.context.object;cam.rotation_euler=(Vector((0,3.4,1.2))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=13.2;bpy.context.scene.camera=cam
s=bpy.context.scene;s.world.color=(.18,.22,.29);s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_denoising=False;s.render.resolution_x=768;s.render.resolution_y=480;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=str(out/'bowling-cover.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'bowling-cover.blend'));bpy.ops.render.render(write_still=True)
