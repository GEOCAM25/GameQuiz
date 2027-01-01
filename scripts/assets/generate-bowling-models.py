"""Original lathed tenpin and dimpled bowling ball meshes authored in Blender."""
import bpy,bmesh,math,sys,json
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mesh(name,verts,faces):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(m);bm.free();m.update()
 for f in m.polygons:f.use_smooth=True
 return o
def export(o):
 p=[];n=[];idx=[]
 for v in o.data.vertices:
  p.extend(round(x,5) for x in (v.co.x,v.co.z,-v.co.y));a=v.normal.normalized();n.extend(round(x,5) for x in (a.x,a.z,-a.y))
 for f in o.data.polygons:idx.extend(f.vertices)
 return {'position':p,'normal':n,'index':idx}
def pin(high):
 # Height 37; max belly radius 6.15. Long continuous neck and rounded crown.
 profile=[(.0,3.85),(.55,4.25),(1.2,4.5),(3.2,5.05),(6.1,5.84),(10.0,6.15),(13.7,5.73),(17.3,4.65),(21.2,3.35),(24.0,2.85),(27.5,3.1),(30.3,4.08),(33,4.3),(35.1,3.25),(36.6,1.55),(37,0.18)]
 if not high:profile=[profile[i] for i in [0,2,4,5,7,9,10,12,14,15]]
 segments=32 if high else 12;v=[];f=[]
 for z,r in profile:
  for j in range(segments):a=j*2*math.pi/segments;v.append((r*math.cos(a),r*math.sin(a),z))
 for i in range(len(profile)-1):
  for j in range(segments):a=i*segments+j;b=i*segments+(j+1)%segments;f.append((a,b,b+segments,a+segments))
 f.extend([tuple(range(segments-1,-1,-1)),tuple((len(profile)-1)*segments+j for j in range(segments))]);return mesh('Pin high' if high else 'Pin low',v,f)
def ball(high):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=48 if high else 20,ring_count=32 if high else 12,radius=1)
 o=bpy.context.object;o.name='Ball high' if high else 'Ball low'
 holes=[Vector((x,-z,math.sqrt(10.5**2-x*x-z*z))).normalized() for x,z in [(-3,5),(3,5),(0,9)]]
 if high:
  for v in o.data.vertices:
   a=v.co.normalized();theta=min(a.angle(h) for h in holes)
   if theta<.15:k=(1-theta/.15);v.co*=1-.115*k*k
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();o.data.update()
 for f in o.data.polygons:f.use_smooth=True
 return o
models={}
for name,fn in [('pin',pin),('ball',ball)]:
 models[name]={}
 for level,high in [('high',True),('low',False)]:
  o=fn(high);models[name][level]=export(o);o.location.x=0 if name=='pin' else 15;o.location.y=0 if high else 18
bpy.ops.wm.save_as_mainfile(filepath=str(out/'bowling-models.blend'))
data='// Original Blender-authored pin and ball meshes (Z-up converted to Y-up).\nexport const BOWLING_MESHES='+json.dumps(models,separators=(',',':'))+';\n'
Path('arcade/bowling-models.mjs').write_text(data)
for n,m in models.items():print(n,{k:len(v['index'])//3 for k,v in m.items()})
