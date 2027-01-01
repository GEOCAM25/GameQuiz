"""Original Costa Nitro cartoon vehicle shells generated in Blender 4.3.
Coordinates match the existing game chassis; each shell has two geometry LODs.
Usage: blender -b --python scripts/assets/generate-motor-shells.py -- <module.mjs> <optional.blend>
"""
import bpy,math,sys,json
from pathlib import Path
from mathutils import Vector

argv=sys.argv[sys.argv.index('--')+1:];out=Path(argv[0])
# longitudinal station, half width, vertical center, vertical radius
profiles={
 'sport':[(-2.06,.08,.61,.035),(-1.92,.77,.62,.17),(-1.58,1.02,.70,.26),(-.92,1.04,.76,.34),(-.25,.99,.70,.31),(.52,1.03,.73,.33),(1.25,1.03,.77,.30),(1.79,.87,.64,.23),(2.04,.08,.61,.04)],
 'kart':[(-1.98,.08,.60,.03),(-1.84,.61,.59,.18),(-1.33,.80,.73,.24),(-.65,.82,.60,.18),(.15,.73,.57,.17),(.80,.78,.60,.22),(1.49,.78,.65,.24),(1.98,.08,.57,.04)],
 'truck':[(-2.06,.10,.69,.04),(-1.9,.91,.72,.24),(-1.44,1.09,.80,.35),(-.80,1.09,.82,.37),(.30,1.09,.78,.31),(1.37,1.11,.82,.36),(1.91,.90,.72,.25),(2.08,.12,.68,.05)],
 'formula':[(-2.20,.06,.51,.035),(-1.94,.34,.57,.15),(-1.4,.40,.64,.21),(-.65,.48,.65,.25),(.12,.56,.62,.25),(.90,.55,.59,.25),(1.47,.43,.59,.20),(2.02,.07,.54,.035)],
 'buggy':[(-1.96,.07,.60,.04),(-1.76,.79,.64,.18),(-1.14,.96,.71,.26),(-.40,.87,.64,.24),(.45,.90,.64,.21),(1.25,.94,.70,.28),(1.72,.74,.63,.18),(1.91,.10,.59,.04)]
}
colors={'sport':(.97,.04,.16,1),'kart':(.85,.045,.42,1),'truck':(.97,.3,.02,1),'formula':(.015,.57,.68,1),'buggy':(.28,.76,.025,1)}
def build(stations,segments):
    verts=[];faces=[]
    exp=.86
    for z,w,y,h in stations:
        for k in range(segments):
            a=2*math.pi*k/segments;ca,sa=math.cos(a),math.sin(a)
            # Blender Z-up via (x, -forward, y); soft square cross section.
            x=w*math.copysign(abs(ca)**exp,ca);height=y+h*math.copysign(abs(sa)**exp,sa)
            verts.append((x,-z,height))
    for i in range(len(stations)-1):
        for j in range(segments):
            a=i*segments+j;b=i*segments+(j+1)%segments;c=(i+1)*segments+(j+1)%segments;d=(i+1)*segments+j
            faces.extend([(a,b,c),(a,c,d)])
    faces.append(tuple(reversed(range(segments))))
    start=(len(stations)-1)*segments;faces.append(tuple(range(start,start+segments)))
    mesh=bpy.data.meshes.new('Motor shell');mesh.from_pydata(verts,[],faces);mesh.update()
    # Orient all triangles outward and compute smooth averaged normals.
    import bmesh
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.to_mesh(mesh);bm.free();mesh.update()
    for p in mesh.polygons:p.use_smooth=True
    return mesh
def emit(mesh):
    positions=[];normals=[];indices=[]
    for v in mesh.vertices:
        p=v.co;n=v.normal.normalized();positions.extend(round(x,5) for x in (p.x,p.z,-p.y));normals.extend(round(x,5) for x in (n.x,n.z,-n.y))
    for face in mesh.polygons:indices.extend(face.vertices)
    return {'position':positions,'normal':normals,'index':indices}
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
full={};low={}
for i,(name,stations) in enumerate(profiles.items()):
    hi=build(stations,24);lo=build(stations,10)
    full[name]=emit(hi);low[name]=emit(lo)
    obj=bpy.data.objects.new(name+' · original shell',hi);bpy.context.collection.objects.link(obj)
    obj.location.x=(i-2)*3.1
    m=bpy.data.materials.new(name+' paint');m.diffuse_color=colors[name];m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=colors[name];node.inputs['Roughness'].default_value=.34;node.inputs['Metallic'].default_value=.09
    obj.data.materials.append(m)
    bpy.data.meshes.remove(lo)
out.write_text('// Original Blender-generated cartoon chassis, five models, two geometry LODs.\nexport const MOTOR_SHELLS='+json.dumps(full,separators=(',',':'))+';\nexport const MOTOR_SHELLS_LOW='+json.dumps(low,separators=(',',':'))+';\n')
if len(argv)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(argv[1]).resolve()))
print('MOTOR SHELLS',[(k,len(v['index'])//3,len(low[k]['index'])//3)for k,v in full.items()],out.stat().st_size)
