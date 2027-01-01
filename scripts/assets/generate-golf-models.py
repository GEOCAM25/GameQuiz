"""Original stylized landmark sculptures & putter for Minigolf; source .blend retained."""
import bpy,bmesh,math,json,sys
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,hex):
 m=bpy.data.materials.new(name);m.diffuse_color=tuple(int(hex[i:i+2],16)/255 for i in (0,2,4))+(1,);return m
def finish(name,obj,color):
 obj.name=name;obj.data.materials.append(mat(name,color));return (obj,color)
def cone(name,x,y,z,r1,r2,d,color,n=24):
 bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=d,location=(x,y,z));return finish(name,bpy.context.object,color)
def sphere(name,x,y,z,sx,sy,sz,color,n=18):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=max(6,n//2),radius=1,location=(x,y,z));o=bpy.context.object;o.scale=(sx,sy,sz);return finish(name,o,color)
def cube(name,x,y,z,sx,sy,sz,color,bevel=.07):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.scale=(sx,sy,sz);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);b=o.modifiers.new('Rounded edges','BEVEL');b.width=bevel;b.segments=2;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return finish(name,o,color)
def export(obj,color):
 dg=bpy.context.evaluated_depsgraph_get();o=obj.evaluated_get(dg);m=o.to_mesh();m.calc_loop_triangles();ps=[];ns=[];idx=[]
 normalMatrix=obj.matrix_world.to_3x3().inverted().transposed()
 for v in m.vertices:
  co=obj.matrix_world@v.co;n=(normalMatrix@v.normal).normalized()
  ps.extend(round(a,4) for a in (co.x,co.z,-co.y));ns.extend(round(a,4) for a in (n.x,n.z,-n.y))
 for face in m.loop_triangles:idx.extend(face.vertices)
 o.to_mesh_clear();return {'color':'#'+color,'position':ps,'normal':ns,'index':idx}
groups={}
groups['lighthouse']=[
 cone('Rock plinth',0,0,.14,1.5,1.30,.27,'bd966b',16),cone('Lighthouse base',0,0,.4,1,.8,.5,'fff0d1'),cone('Tower lower',0,0,1.05,.75,.64,1,'f5e3c3'),
 cone('Red ring',0,0,1.72,.64,.58,.35,'d74451'),cone('Tower upper',0,0,2.20,.58,.46,.6,'fff1d3'),cone('Gallery',0,0,2.58,.92,.85,.22,'633b35'),
 cone('Lamp glass',0,0,2.94,.57,.57,.52,'fbe7a5'),cone('Roof',0,0,3.35,.9,.06,.42,'d74451'),sphere('Roof finial',0,0,3.61,.13,.13,.13,'f3bb55',12)]
for i in range(8):
 a=i*math.pi/4; groups['lighthouse'].append(cone('Window mullion',.59*math.cos(a),.59*math.sin(a),2.94,.055,.055,.54,'534946',8))
groups['cactus']=[cone('Sand base',0,0,.11,1.35,1.04,.22,'d8b381',14),cone('Saguaro trunk',0,0,1.45,.42,.39,2.8,'499451',18),sphere('Crown',0,0,2.87,.39,.39,.49,'499451')]
for side,h in [(-1,1.65),(1,2.15)]:
 groups['cactus'] += [sphere('Branch elbow',side*.5,0,h-.34,.62,.28,.29,'69ab58'),cone('Branch',side*.88,0,h,.25,.23,.76,'63a853',16),sphere('Branch top',side*.88,0,h+.39,.23,.23,.29,'63a853')]
for i in range(8):
 a=i*math.pi/4;groups['cactus'].append(cube('Rib',.405*math.cos(a),.405*math.sin(a),1.42,.045,.045,2.42,'36784c',.015))
groups['crystal']=[cone('Obsidian base',0,0,.16,1.35,1.2,.32,'26275e',10)]
for i,(x,y,h,r,c) in enumerate([(0,0,2.55,.48,'59d6ea'),(-.72,.2,1.56,.35,'704de5'),(.65,-.12,1.83,.38,'ff7bc2'),(.1,.62,1.1,.27,'90e1ff')]):
 groups['crystal'] += [cone('Crystal shaft',x,y,h*.42,r,r*.83,h*.8,c,6),cone('Crystal tip',x,y,h*.91,r*.83,0,h*.24,'baf4ff',6)]
groups['putter']=[cube('Putter face',0,0,.18,1.8,.42,.36,'2a3855',.09),cube('Putter polished insert',0,-.23,.22,1.56,.08,.17,'f2d99a',.025),cone('Shaft',-.79,0,1.20,.055,.045,2,'d8e7f3',16),cone('Grip',-.79,0,2.43,.09,.105,.62,'d84f63',16),cube('Alignment line',0,0,.38,.08,.33,.045,'fef8dc',.01)]
data={k:[export(o,c) for o,c in parts] for k,parts in groups.items()}
for i,(key,parts) in enumerate(groups.items()):
 for o,c in parts:o.location.x+=i*6
bpy.ops.wm.save_as_mainfile(filepath=str(out/'golf-models.blend'))
(out/'golf-models.mjs').write_text('export const GOLF_MODELS='+json.dumps(data,separators=(',',':'))+';\n')
print({k:sum(len(p['index'])//3 for p in v) for k,v in data.items()})
