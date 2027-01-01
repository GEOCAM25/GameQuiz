"""Original Blender domino geometry, table and promotion art; no external assets."""
import bpy,math,sys,random
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
random.seed(82)
def mat(name,color,rough=.35,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
ivory=mat('Ivory ceramic',(.94,.88,.74),.26);pip=mat('Obsidian inset',(.025,.042,.048),.25);line=mat('Divider',(.22,.15,.082),.3);base=mat('Mahogany back',(.18,.07,.038),.3);felt=mat('Deep green cloth',(.024,.23,.145),.78);walnut=mat('Walnut rail',(.19,.072,.029),.32);brass=mat('Brass inlay',(.66,.37,.09),.35,.65);dark=mat('Deep blue environment',(.014,.028,.043),.7)
def cube(name,loc,dim,m,bevel=.03,parent=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:q=o.modifiers.new('Rounded edges','BEVEL');q.width=bevel;q.segments=4;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 if parent:o.parent=parent
 return o
pips={0:[],1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],4:[(-1,-1),(-1,1),(1,-1),(1,1)],5:[(-1,-1),(-1,1),(1,-1),(1,1),(0,0)],6:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)],7:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1),(0,0)],8:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1),(0,-1),(0,1)],9:[(x,y) for x in [-1,0,1] for y in [-1,0,1]],10:[(x,y) for x in [-1,1] for y in [-1,-.5,0,.5,1]]}
def tile(name,at,angle,a,b):
 parent=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(parent)
 cube('Back plate',(0,0,.08),(2.06,1.04,.16),base,.065,parent);cube('Glazed face',(0,0,.19),(2.06,1.04,.17),ivory,.065,parent);cube('Divider',(0,0,.276),(.025,.88,.008),line,.003,parent)
 for dx,num in [(-.52,a),(.52,b)]:
  for x,y in pips[num]:
   bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=(dx+x*.27,y*.32,.276));o=bpy.context.object;o.name='Inlaid pip';r=.072 if num==10 else .083;o.scale=(r,r,.015);o.data.materials.append(pip);o.parent=parent
   for f in o.data.polygons:f.use_smooth=True
 parent.location=at;parent.rotation_euler.z=angle;return parent
# tabletop physical set: green felt framed by soft walnut and fine brass trim.
cube('Table pedestal',(0,0,-.55),(10.6,7.4,.8),walnut,.20);cube('Felt',(0,0,-.13),(9.75,6.65,.17),felt,.13)
for x in [-4.96,4.96]:
 cube('Long rail',(x,0,.12),(.44,7.35,.45),walnut,.13);cube('Brass inlay',(x,0,.36),(.047,7.0,.025),brass,.009)
for y in [-3.51,3.51]:
 cube('Short rail',(0,y,.12),(10.55,.45,.45),walnut,.13);cube('Brass inlay',(0,y,.36),(10.1,.048,.025),brass,.009)
# center domino sequence; aligned ends, separate small pile and upright racks.
for i,(a,b) in enumerate([(2,5),(5,6),(6,6),(6,4)]):tile('Center '+str(i),(-3.2+i*2.13,.05,.015),0,a,b)
for i,(a,b) in enumerate([(0,0),(2,8),(3,4),(7,9)]):
 t=tile('Reserve '+str(i),(2.7+(i%2)*.28,-1.65+(i//2)*.26,.05+i*.2),-.18+i*.22,a,b)
for side in [-1,1]:
 for i,(a,b) in enumerate([(1,4),(3,6),(8,8)]):
  t=tile('Rack '+str(side)+' '+str(i),(-2.7+i*1.30,side*2.65,.58),math.pi/2,a,b);t.rotation_euler.x=side*math.radians(65)
cube('Backdrop',(0,0,-1.05),(200,200,.3),dark,.02)
def light(name,loc,energy,color,size):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.color=color;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
light('Warm key',(1,-4,8),1700,(1,.82,.6),6);light('Cool rim',(-5,4,6),2200,(.44,.76,1),5);light('Soft fill',(5,3,5),950,(.9,1,.87),5)
bpy.ops.object.camera_add(location=(3.7,-8.4,9.0));cam=bpy.context.object;cam.rotation_euler=(Vector((-.2,0,.1))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=11.7
scene=bpy.context.scene;scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.resolution_x=840;scene.render.resolution_y=560;scene.render.resolution_percentage=100;scene.world.color=(.12,.12,.12);scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out/'domino-cover.png');bpy.ops.render.render(write_still=True)
# Preserve the actual designed geometry for later reuse.
bpy.ops.wm.save_as_mainfile(filepath=str(out/'domino-table.blend'))
# Render isolated tile as face texture for playable board (pips added by vector UI).
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
tile('Single blank tile',(0,0,0),0,0,0);light('Tile key',(-2,-3,6),600,(1,.88,.72),4);light('Tile fill',(2,1,4),300,(.74,.87,1),4)
bpy.ops.object.camera_add(location=(0,0,8));cam=bpy.context.object;cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=2.12;scene.camera=cam
scene.render.film_transparent=True;scene.render.resolution_x=512;scene.render.resolution_y=256;scene.render.filepath=str(out/'domino-tile.png');bpy.ops.render.render(write_still=True)
