"""Original 32-panel arcade football, generated in Blender 4.3.
Usage: blender -b --python scripts/assets/generate-football-ball.py -- <module.mjs> <optional.blend>
The portable Three.js geometry uses the same Blender mesh vertices, not a screenshot.
"""
import bpy, math, itertools, sys, json
from pathlib import Path
from mathutils import Vector

args=sys.argv[sys.argv.index('--')+1:]
output=Path(args[0])
phi=(1+math.sqrt(5))/2
verts=[Vector(v) for v in [(0,a,b*phi) for a in (-1,1) for b in (-1,1)]+[(a,b*phi,0) for a in (-1,1) for b in (-1,1)]+[(b*phi,0,a) for a in (-1,1) for b in (-1,1)]]
edge=min((verts[i]-verts[j]).length for i,j in itertools.combinations(range(12),2))
neighbors={i:[j for j in range(12) if i!=j and abs((verts[i]-verts[j]).length-edge)<1e-5] for i in range(12)}
triangles=[(i,j,k) for i,j,k in itertools.combinations(range(12),3) if j in neighbors[i] and k in neighbors[i] and k in neighbors[j]]
assert len(triangles)==20 and all(len(v)==5 for v in neighbors.values())
cut=lambda i,j:verts[i]*2/3+verts[j]/3
def ordered(points):
    center=sum(points,Vector((0,0,0)))/len(points)
    n=center.normalized();u=(points[0]-center).normalized();v=n.cross(u)
    ring=sorted(points,key=lambda p:math.atan2((p-center).dot(v),(p-center).dot(u)))
    if (ring[1]-ring[0]).cross(ring[2]-ring[0]).dot(n)<0:ring.reverse()
    return ring
def panel(points,positions,faces,radius=.46,sub=3):
    ring=ordered(points);center=sum(ring,Vector((0,0,0)))/len(ring)
    ring=[center+(p-center)*.93 for p in ring]
    def put(p):
        p=p.normalized()*radius;idx=len(positions);positions.append(tuple(p));return idx
    for a,b in zip(ring,ring[1:]+ring[:1]):
        grid={}
        for i in range(sub+1):
            for j in range(sub-i+1):
                grid[i,j]=put(center+(a-center)*(i/sub)+(b-center)*(j/sub))
        for i in range(sub):
            for j in range(sub-i):
                faces.append((grid[i,j],grid[i+1,j],grid[i,j+1]))
                if i+j<sub-1: faces.append((grid[i+1,j],grid[i+1,j+1],grid[i,j+1]))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
parts=[];low=[]
for name,polys,color in [
    ('Ink pentagons',[[cut(i,j) for j in neighbors[i]] for i in range(12)],(0.018,.035,.085,1)),
    ('Ivory hexagons',[[cut(i,j),cut(j,i),cut(j,k),cut(k,j),cut(k,i),cut(i,k)] for i,j,k in triangles],(.92,.93,.84,1))
]:
    positions=[];faces=[]
    for poly in polys:panel(poly,positions,faces)
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(positions,[],faces);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new(name);mat.diffuse_color=color;mat.use_nodes=True;bsdf=mat.node_tree.nodes.get("Principled BSDF");bsdf.inputs["Base Color"].default_value=color;bsdf.inputs["Roughness"].default_value=.53;obj.data.materials.append(mat)
    for p in mesh.polygons:p.use_smooth=True
    # Blender's Z-up coordinates are rotated into Three.js Y-up coordinates.
    coords=[];normals=[]
    for v in mesh.vertices:
        p=v.co;normal=p.normalized();coords.extend(round(x,5) for x in (p.x,p.z,-p.y));normals.extend(round(x,5) for x in (normal.x,normal.z,-normal.y))
    indices=[i for poly in mesh.polygons for i in poly.vertices]
    parts.append({'name':name,'position':coords,'normal':normals,'index':indices})
    lp=[];lf=[]
    for poly in polys:panel(poly,lp,lf,sub=1)
    lc=[];ln=[]
    for v in lp:
        px,py,pz=v;n=Vector(v).normalized()
        lc.extend(round(x,5) for x in (px,pz,-py));ln.extend(round(x,5) for x in (n.x,n.z,-n.y))
    low.append({'name':name,'position':lc,'normal':ln,'index':[i for f in lf for i in f]})
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=.440)
core=bpy.context.object;core.name='Deep seams';mat=bpy.data.materials.new('Deep seams');mat.diffuse_color=(.035,.047,.06,1);core.data.materials.append(mat)
bpy.context.scene['asset']='GameQuiz original football - 12 pentagonal + 20 hexagonal panels'
bpy.context.scene['generator']='Blender 4.3 script generate-football-ball.py'
output.write_text('// Original Blender-generated football: 12 pentagons, 20 hexagons; portable indexed mesh.\nexport const FOOTBALL_BALL_MODEL='+json.dumps(parts,separators=(',',':'))+';\nexport const FOOTBALL_BALL_LOW='+json.dumps(low,separators=(',',':'))+';\n')
if len(args)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
print('FOOTBALL BALL',[(p['name'],len(p['position'])//3,len(p['index'])//3) for p in parts],output.stat().st_size)
