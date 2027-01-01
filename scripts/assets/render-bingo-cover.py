"""Original bingo cover: handcrafted Blender cage, balls, wood and card. No downloaded art."""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def material(name,color,rough=.4,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;return m
gold=material('Satin gold',(.61,.34,.105),.29,.68)
dark=material('Deep green felt',(.015,.17,.13),.83)
wood=material('Walnut',(.14,.056,.026),.48)
paper=material('Ivory tickets',(.87,.82,.65),.58)
ink=material('Forest ink',(.035,.115,.13),.55)
red=material('Red stamp',(.75,.045,.12),.39)
palette=[material('Enamel '+name,c,.24,.06) for name,c in [('red',(.8,.04,.17)),('green',(.05,.58,.29)),('gold',(.98,.54,.035)),('blue',(.025,.37,.80)),('violet',(.39,.14,.75))]]
white=material('Porcelain inset',(.95,.94,.83),.32)
def box(name,loc,dim,m,bevel=.06):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if bevel:q=o.modifiers.new('Softened corners','BEVEL');q.width=bevel;q.segments=3
 return o
def cylinder(name,loc,r,h,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=h,location=loc);o=bpy.context.object;o.name=name;o.data.materials.append(m);return o
def ring(name,location,r,t,m,rotation=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=10,major_radius=r,minor_radius=t,location=location,rotation=rotation);o=bpy.context.object;o.name=name;o.data.materials.append(m);return o
def sphere(name,location,r,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=location);o=bpy.context.object;o.name=name;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def label(body,loc,size,m,rotation=(0,0,0)):
 c=bpy.data.curves.new('Lettering','FONT');c.body=str(body);c.align_x='CENTER';c.align_y='CENTER';c.size=size;c.extrude=.002;o=bpy.data.objects.new('Printed '+str(body),c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rotation;o.data.materials.append(m);return o
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
box('Gaming felt tabletop',(0,0,-.18),(26,26,.3),dark,.02)
# Gold spherical mechanical cage; all rings are solid curved rods, not images.
center=(-1.17,.65,2.06);radius=1.5
box('Walnut machine plinth',(-1.17,.65,.17),(3.53,2.65,.32),wood,.22)
box('Gold machine trim',(-1.17,.65,.38),(3.33,2.45,.15),gold,.18)
cylinder('Cage support',(-1.17,.65,.68),.46,.60,gold)
for k in range(8):
 ring('Meridian '+str(k),center,radius,.035,gold,(math.pi/2,0,k*math.pi/8))
for z in [-.92,-.46,0,.46,.92]:
 ring('Latitude',(center[0],center[1],center[2]+z),math.sqrt(radius**2-z**2),.029,gold)
ring('Access door',(-1.17,-.83,2.06),.52,.065,gold,(math.pi/2,0,0))
# Balls arranged in cage as an authentic three-dimensional pile.
ball_coords=[(-.74,-.48,-.90),(0,-.64,-.91),(.69,-.45,-.9),(-.56,.3,-.92),(.18,.17,-.99),(.68,.4,-.79),(-.38,-.25,-.29),(.36,-.26,-.31),(0,.39,-.24),(.12,-.13,.41)]
for i,(x,y,z) in enumerate(ball_coords):sphere('Cage ball '+str(i),(center[0]+x,center[1]+y,center[2]+z),.34,palette[i%len(palette)])
# One numbered ball on the feed ramp and two on the felt. White number disk faces the camera.
def numbered(n,at,r,m):
 sphere('Number ball '+str(n),at,r,m)
 direction=Vector((7,-10,13))-Vector(at);direction.normalize()
 rot=direction.to_track_quat('Z','Y').to_euler()
 disc=sphere('Porcelain number panel',Vector(at)+direction*(r*.95),r*.55,white);disc.rotation_euler=rot;disc.scale=(1,1,.12)
 label(n,Vector(at)+direction*(r*1.03),r*.63,ink,rot)
box('Feed ramp',(-1.1,-1.08,.57),(.64,.88,.11),gold,.04)
numbered(24,(-1.12,-1.34,.94),.36,palette[0]);numbered(7,(.78,-1.72,.39),.38,palette[2]);numbered(68,(-2.45,-1.77,.40),.39,palette[3])
# Original 90-ball style ticket, with numbered squares and a few ink tokens.
ticket=box('Ticket base',(1.55,.17,.075),(2.82,1.77,.095),paper,.045);ticket.rotation_euler.z=-.16
# Grid child positions are in world coordinates rotated around the ticket.
ang=-.16
def ticket_at(x,y,z):return (1.55+x*math.cos(ang)-y*math.sin(ang),.17+x*math.sin(ang)+y*math.cos(ang),z)
label('BINGO',ticket_at(0,.64,.14),.34,ink,(0,0,ang))
rows=[[4,0,24,38,0,0,61,0,85],[0,16,0,0,42,57,0,72,89],[8,0,27,36,0,59,68,0,0]]
for y,row in enumerate(rows):
 for x,n in enumerate(row):
  xx=(x-4)*.288;yy=.29-y*.32
  o=box('Ticket cell',ticket_at(xx,yy,.139),(.272,.295,.023),white if n else ink,.008);o.rotation_euler.z=ang
  if n:label(n,ticket_at(xx,yy,.154),.17,ink,(0,0,ang))
  if n in [24,42,68]:
   mark=ring('Red bingo ink',ticket_at(xx,yy,.172),.104,.013,red)
label('90  ·  CLUB',ticket_at(0,-.666,.15),.21,ink,(0,0,ang))
def area(name,loc,energy,c,size,target=(0,0,1)):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=c;d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;point(o,target)
area('Soft golden key',(-5,-5,8),1050,(1,.83,.65),5)
area('Cyan rim',(5,4,7),1200,(.51,.84,1),4)
area('Soft front',(1,-8,5),650,(1,.94,.78),5)
d=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',d);bpy.context.collection.objects.link(cam);cam.location=(5.4,-9.8,7.6);point(cam,(-.28,-.08,1.37));d.type='ORTHO';d.ortho_scale=7.9
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.render.resolution_x=700;sc.render.resolution_y=485;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out.resolve());sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.10,.15,.18,1);sc.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.56;sc.view_settings.look='AgX - Medium High Contrast'
bpy.ops.render.render(write_still=True)
if len(args)>1:bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
