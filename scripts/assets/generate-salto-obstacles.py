"""Original low-poly Salto Turbo obstacle meshes, authored in Blender, Z-up -> Y-up."""
import bpy,bmesh,math,json,sys
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def triangulate(obj):
 m=obj.data;bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(m);bm.free();m.update()
 for f in m.polygons:f.use_smooth=True
 return obj
def export(obj):
 m=obj.data;m.update();p=[];n=[];idx=[]
 for v in m.vertices:
  p.extend(round(x,5) for x in (v.co.x,v.co.z,-v.co.y))
  a=v.normal.normalized();n.extend(round(x,5) for x in (a.x,a.z,-a.y))
 for f in m.polygons:idx.extend(f.vertices)
 return {'position':p,'normal':n,'index':idx}
def bumper(detail):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24 if detail else 12,ring_count=16 if detail else 8,radius=1)
 o=bpy.context.object;o.name='Bumper'
 # molded ridges make the soft toy bumper recognizably original
 for v in o.data.vertices:
  a=math.atan2(v.co.y,v.co.x);wave=1+.045*math.cos(a*8)*(1-abs(v.co.z));v.co.x*=wave;v.co.y*=wave
 return triangulate(o)
def ring(detail):
 bpy.ops.mesh.primitive_torus_add(major_segments=24 if detail else 12,minor_segments=8 if detail else 5,major_radius=.98,minor_radius=.07)
 o=bpy.context.object;o.name='Bumper belt';return triangulate(o)
def pad(detail):
 bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name='Spring platform'
 mod=o.modifiers.new('Rounded safety corners','BEVEL');mod.width=.13;mod.segments=3 if detail else 1
 bpy.ops.object.modifier_apply(modifier=mod.name)
 return triangulate(o)
def blade(detail):
 bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name='Rounded wind vane'
 for v in o.data.vertices:
  if v.co.x>0:v.co.y*=.55;v.co.z*=.65
 mod=o.modifiers.new('Softened edge','BEVEL');mod.width=.11;mod.segments=3 if detail else 1
 bpy.ops.object.modifier_apply(modifier=mod.name);return triangulate(o)
assets={}
for i,(name,fn) in enumerate([('bumper',bumper),('belt',ring),('pad',pad),('blade',blade)]):
 assets[name]={}
 for kind,detail in [('high',True),('low',False)]:
  o=fn(detail);assets[name][kind]=export(o);o.location=(i*3,0 if detail else 3,1)
  mat=bpy.data.materials.new(name+' '+kind);mat.diffuse_color=({'bumper':(.95,.06,.22),'belt':(.99,.88,.72),'pad':(.03,.69,.39),'blade':(.29,.79,.9)}[name]+(1,));o.data.materials.append(mat)
out.write_text('// Blender-created obstacle kit, high and low LOD.\nexport const SALTO_MESHES='+json.dumps(assets,separators=(',',':'))+';\n')
if len(args)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
print({k:{lod:len(data['index'])//3 for lod,data in v.items()}for k,v in assets.items()})
