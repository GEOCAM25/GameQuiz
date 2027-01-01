"""Original Blender-authored cue and three-piece spherical pool balls, high/low LOD."""
import bpy,bmesh,math,json,sys
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mesh(name,vertices,faces):
 m=bpy.data.meshes.new(name);m.from_pydata(vertices,[],faces);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(m);bm.free();m.update()
 for f in m.polygons:f.use_smooth=True
 return o
def export(o):
 ps=[];ns=[];inds=[]
 for v in o.data.vertices:ps.extend(round(x,5) for x in (v.co.x,v.co.z,-v.co.y));n=v.normal.normalized();ns.extend(round(x,5) for x in (n.x,n.z,-n.y))
 for f in o.data.polygons:inds.extend(f.vertices)
 return {'position':ps,'normal':ns,'index':inds}
def sphere(name,t0,t1,segments,rings):
 v=[];rows=[];f=[]
 for i in range(rings+1):
  t=t0+(t1-t0)*i/rings
  if abs(math.sin(t))<1e-7:
   rows.append([len(v)]);v.append((0,0,math.cos(t)))
  else:
   row=[]
   for j in range(segments):
    a=j*2*math.pi/segments;row.append(len(v));v.append((math.sin(t)*math.cos(a),math.sin(t)*math.sin(a),math.cos(t)))
   rows.append(row)
 for a,b in zip(rows[:-1],rows[1:]):
  if len(a)==1:
   for j in range(segments):f.append((a[0],b[(j+1)%segments],b[j]))
  elif len(b)==1:
   for j in range(segments):f.append((a[j],a[(j+1)%segments],b[0]))
  else:
   for j in range(segments):f.append((a[j],a[(j+1)%segments],b[(j+1)%segments],b[j]))
 return mesh(name,v,f)
def cue(name,profile,segments):
 v=[];f=[]
 for x,r in profile:
  for j in range(segments):
   a=j*2*math.pi/segments;v.append((x,r*math.cos(a),r*math.sin(a)))
 for i in range(len(profile)-1):
  for j in range(segments):a=i*segments+j;b=i*segments+(j+1)%segments;f.append((a,b,b+segments,a+segments))
 f.extend([tuple(range(segments-1,-1,-1)),tuple((len(profile)-1)*segments+j for j in range(segments))]);return mesh(name,v,f)
parts={'butt':[(-160,3.7),(-159.5,4.0),(-126,3.8),(-125.5,3.7)],'grip':[(-126,3.76),(-125,3.85),(-92,3.55),(-91,3.2)],'wood':[(-91,3.15),(-55,2.72),(-22,2.18),(-7,1.82)],'ferrule':[(-7,1.82),(-6.6,1.84),(-2,1.66)],'tip':[(-2,1.66),(-1.7,1.7),(-.25,1.7),(0,1.48)],'ring1':[(-129,3.86),(-128.7,4.02),(-127.1,4.02),(-127,3.84)],'ring2':[(-93,3.5),(-92.8,3.75),(-91.2,3.75),(-91,3.3)]}
models={}
for name,seg,rings in [('high',40,30),('low',18,14)]:
 pack={};pack['ball']=export(sphere('Ball '+name,0,math.pi,seg,rings));pack['capA']=export(sphere('White cap A '+name,0,math.pi*.29,seg,max(4,int(rings*.29))));pack['stripe']=export(sphere('Stripe '+name,math.pi*.29,math.pi*.71,seg,max(6,int(rings*.42))));pack['capB']=export(sphere('White cap B '+name,math.pi*.71,math.pi,seg,max(4,int(rings*.29))));pack['cue']={}
 for k,p in parts.items():pack['cue'][k]=export(cue('Cue '+k+' '+name,p,16 if name=='high' else 8))
 models[name]=pack
Path('arcade/pool-models.mjs').write_text('// Original Blender pool meshes (Z-up to Y-up).\nexport const POOL_MESHES='+json.dumps(models,separators=(',',':'))+';\n')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'pool-models.blend'))
print({k:sum(len(v['index'])//3 for x,v in d.items() if x!='cue')+sum(len(v['index'])//3 for v in d['cue'].values()) for k,d in models.items()})
