"""Original Bit 64 pocket console shells."""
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
 world=bpy.data.worlds.new('Studio lighting');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.60,.78,1);world.node_tree.nodes['Background'].inputs[1].default_value=.32;s.world=world
 bpy.ops.object.camera_add(location=position);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=scale;s.camera=o
 light((-4,-5,7),(0,0,1),1450,(1,.90,.77),5);light((6,2,5),(0,0,1),1150,(.68,.88,1),5)
 return s
def render(s,name):
 s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))




def console(i):
 s=setup(500,300,True,(4,-7,8),(0,0,.4),7.1)
 base=mat('Shell '+str(i),[(.22,.70,.53),(.40,.23,.80),(.97,.35,.24)][i],.12,.33)
 lightcase=mat('Front panel',[(.65,.94,.74),(.70,.58,1),(.99,.65,.39)][i],.05,.38)
 dark=mat('Matte trim',(.035,.06,.09),.1,.38)
 screen=mat('Display',[(.05,.17,.11),(.13,.07,.24),(.24,.075,.07)][i],.15,.25)
 pixels=mat('LCD segments',[(.72,1,.50),(.79,.66,1),(.99,.84,.41)][i],0,.45,.25)
 accent=mat('Button accents',[(.98,.75,.22),(.30,.86,.92),(.96,.82,.35)][i],.1,.4)
 box('Pocket body',(0,0,.30),(5.4,3.2,.60),base,.21)
 box('Molded face',(0,0,.59),(5.22,3.02,.14),lightcase,.13)
 box('Display bezel',(-.05,.42,.69),(3.74,1.86,.15),dark,.12)
 box('LCD',(-.05,.42,.78),(3.40,1.53,.035),screen,.055)
 # Display original pixel rocket plus four stars
 for x,y in [(0,0),(1,0),(-1,0),(0,1),(0,2),(-1,-1),(1,-1),(-1,-2),(1,-2),(7,3),(-8,2),(-6,-3),(8,-2)]:
  box('LCD pixel',(-.05+x*.15,.42+y*.15,.81),(.125,.125,.025),pixels,.005)
 for x,y in [(-1.8,-.83),(-1.8,-1.26),(-2.02,-1.04),(-1.58,-1.04)]:box('Directional pad',(x,y,.73),(.44,.44,.22),dark,.08)
 for x,y in [(1.55,-1.09),(2.05,-.87)]:cyl('Action button',(x,y,.75),.25,.22,accent)
 for x in [-.52,.13]:box('Menu switch',(x,-1.17,.71),(.38,.14,.11),dark,.06)
 for y in [-.93,-.74,-.55]:
  box('Speaker port',(2.16,y,.68),(.32,.065,.05),dark,.024)
 cyl('Power LED',(-2.3,.93,.70),.07,.045,pixels)
 render(s,['bit64-mint','bit64-nova','bit64-sunset'][i])
for i in range(3):console(i)
