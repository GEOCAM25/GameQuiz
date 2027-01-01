"""Original four toy pawns for Ludo 3D; high/low mesh LOD, Blender Z-up -> Three Y-up."""
import bpy,bmesh,math,sys,json
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0])
profiles=[
 [(0.02,.06),(.035,.37),(.09,.43),(.18,.43),(.245,.36),(.28,.30),(.38,.26),(.55,.22),(.69,.29),(.82,.36),(.93,.40),(1.07,.36),(1.18,.26),(1.245,.12),(1.26,.03)],
 [(0.02,.06),(.04,.38),(.09,.42),(.17,.42),(.23,.36),(.31,.30),(.47,.23),(.60,.24),(.72,.33),(.85,.395),(.98,.396),(1.09,.35),(1.185,.24),(1.24,.10),(1.25,.03)],
 [(0.02,.06),(.04,.36),(.10,.42),(.19,.42),(.25,.35),(.32,.28),(.47,.22),(.62,.27),(.75,.33),(.88,.39),(1.00,.38),(1.13,.34),(1.19,.28),(1.245,.13),(1.26,.03)],
 [(0.02,.06),(.035,.37),(.10,.43),(.175,.43),(.24,.35),(.32,.29),(.48,.23),(.61,.24),(.72,.30),(.85,.39),(.96,.40),(1.09,.35),(1.20,.24),(1.25,.10),(1.265,.03)]
]
colors=[(.94,.045,.16,1),(.01,.62,.40,1),(1,.51,.035,1),(.035,.34,.98,1)]
def mesh(profile,n,kind):
 v=[];faces=[]
 for i,(z,r) in enumerate(profile):
  for k in range(n):
   a=2*math.pi*k/n
   # Slightly rounded square/elliptic shapes distinguish the seats.
   modulation=1+([.0,.035,.045,.025][kind])*math.cos(a*4)
   v.append((r*math.cos(a)*modulation,r*math.sin(a)*modulation,z))
 for i in range(len(profile)-1):
  for k in range(n):
   a=i*n+k;b=i*n+(k+1)%n;c=(i+1)*n+(k+1)%n;d=(i+1)*n+k;faces.extend([(a,b,c),(a,c,d)])
 faces.append(tuple(reversed(range(n))));start=(len(profile)-1)*n;faces.append(tuple(range(start,start+n)))
 m=bpy.data.meshes.new('ToyPawn');m.from_pydata(v,[],faces);m.update();bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(m);bm.free();m.update()
 for f in m.polygons:f.use_smooth=True
 return m
def data(m):
 p=[];n=[];idx=[]
 for v in m.vertices:
  p.extend(round(i,5) for i in (v.co.x,v.co.z,-v.co.y));normal=v.normal.normalized();n.extend(round(i,5) for i in (normal.x,normal.z,-normal.y))
 for f in m.polygons:idx.extend(f.vertices)
 return {'position':p,'normal':n,'index':idx}
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
high=[];low=[]
for i,profile in enumerate(profiles):
 hi=mesh(profile,24,i);lo=mesh(profile[::2]+[profile[-1]] if (len(profile)-1)%2 else profile[::2],12,i);high.append(data(hi));low.append(data(lo))
 o=bpy.data.objects.new('Ludo pawn '+str(i+1),hi);bpy.context.collection.objects.link(o);o.location.x=(i-1.5)*1.4
 material=bpy.data.materials.new('Seat paint '+str(i));material.diffuse_color=colors[i];material.use_nodes=True;node=material.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=colors[i];node.inputs['Roughness'].default_value=.28;node.inputs['Metallic'].default_value=.07;o.data.materials.append(material);bpy.data.meshes.remove(lo)
out.write_text('// Original Blender Ludo toy pawns with high/low geometry.\nexport const LUDO_PAWNS='+json.dumps(high,separators=(',',':'))+';\nexport const LUDO_PAWNS_LOW='+json.dumps(low,separators=(',',':'))+';\n')
if len(args)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
print('LUDO PAWNS',[(len(h['index'])//3,len(l['index'])//3)for h,l in zip(high,low)],out.stat().st_size)
