"""Pool Club original Blender cover using the authored spherical and cue geometry."""
import bpy,math,sys
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
ballmesh=bpy.data.objects['Ball high'].data.copy();stripe=bpy.data.objects['Stripe high'].data.copy();capA=bpy.data.objects['White cap A high'].data.copy();capB=bpy.data.objects['White cap B high'].data.copy()
cueparts={k:bpy.data.objects['Cue '+k+' high'].data.copy() for k in ['butt','grip','wood','ferrule','tip','ring1','ring2']}
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,rough=.3,metal=0):
 m=bpy.data.materials.new(n);m.use_nodes=True;m.diffuse_color=(*c,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
felt=mat('Malachite cloth',(.025,.25,.15),.78);rail=mat('Cushion',(.015,.10,.07),.5);wood=mat('Walnut',(.17,.068,.023),.27);dark=mat('Dark room',(.02,.035,.036),.65);gold=mat('Brass',(.68,.4,.13),.26,.65);leather=mat('Black leather',(.018,.014,.012),.6);white=mat('Ceramic white',(.96,.93,.84),.18)
colors=[white]+[mat('Ball '+str(i),c,.19) for i,c in enumerate([(.93,.58,.02),(.025,.22,.75),(.86,.025,.032),(.42,.08,.58),(.98,.23,.025),(.03,.52,.21),(.49,.045,.028),(.014,.019,.026)],1)]
def cube(n,loc,dim,m,b=.04):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
 if b:q=o.modifiers.new('Soft edge','BEVEL');q.width=b;q.segments=4;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def disc(n,loc,r,depth,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=depth,location=loc);o=bpy.context.object;o.name=n;o.data.materials.append(m);return o
def geometry(n,data,loc,scale,m,rot=(0,0,0)):
 o=bpy.data.objects.new(n,data.copy());bpy.context.collection.objects.link(o);o.location=loc;o.scale=scale;o.rotation_euler=rot;o.data.materials.append(m);return o
cube('Base',(0,0,-.55),(10.7,5.8,.8),wood,.19);cube('Pool cloth',(0,0,-.14),(10,5,.19),felt,.06)
for side in [-1,1]:
 for x in [-2.45,2.45]:
  cube('Rail section',(x,side*2.64,.045),(4.51,.42,.36),wood,.07);cube('Cushion inside',(x,side*2.46,.12),(4.48,.16,.20),rail,.045)
 for y in [0]:
  cube('End rail',(side*5.14,y,.04),(.42,4.53,.36),wood,.08);cube('End cushion',(side*4.96,y,.12),(.16,4.50,.20),rail,.045)
 for y in [-1.4,0,1.4]:cube('Brass sight',(side*5.16,y,.23),(.085,.085,.018),gold,.008)
 for x in [-3.4,-1.7,1.7,3.4]:cube('Brass sight',(x,side*2.66,.23),(.085,.085,.018),gold,.008)
for x in [-5,0,5]:
 for y in [-2.5,2.5]:
  disc('Pocket lip',(x,y,-.015),.30,.12,leather);disc('Pocket inner',(x,y,.05),.24,.02,dark)
def ball(n,x,y):
 pos=(x,y,.116);r=.116
 if n>8:
  rot=(.72,1.31,n*.42)
  for k,mesh,m in [('capA',capA,white),('band',stripe,colors[n-8]),('capB',capB,white)]:geometry('Ball '+str(n)+' '+k,mesh,pos,(r,r,r),m,rot)
 else:geometry('Ball '+str(n),ballmesh,pos,(r,r,r),colors[n])
 # White medallion and black number hint, visible even at thumbnail.
 if n:
  disc('Number spot',(x,y,.220),.046,.007,white);bpy.ops.object.text_add(location=(x,y,.225),rotation=(0,0,0));o=bpy.context.object;o.data.body=str(n);o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=.055;o.data.materials.append(colors[8])
for n,x,y in [(0,-2.5,-.5),(1,.4,.1),(2,1.05,-.25),(3,1.4,.45),(4,.8,.87),(5,2.2,.2),(6,2.65,-.7),(7,3.2,.5),(8,2.1,1.2),(9,2.55,.75),(10,3.5,1.2),(12,3.55,-.4),(13,4.1,.6),(14,4.05,-.8),(15,3.8,-1.4)]:ball(n,x,y)
cuecolors={'wood':mat('Maple',(.8,.53,.24),.28),'butt':wood,'grip':leather,'ferrule':white,'tip':mat('Blue chalk',(.03,.38,.55),.55),'ring1':gold,'ring2':gold}
# scaled cue tapered along its axis, tip near cue ball.
for k,d in cueparts.items():geometry('Cue '+k,d,(-2.75,-.57,.10),(.023,.023,.023),cuecolors[k],(0,0,.22))
cube('Room',(0,0,-1.1),(160,160,.25),dark,.01)
for n,loc,power,size,color in [('Warm pool lamp',(0,-1,7),1550,5,(1,.83,.65)),('Cool rim',(5,3,4.5),1900,4,(.38,.76,1)),('Soft fill',(-6,2,5),1100,5,(.85,1,.8))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(4.2,-8.8,8.4));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,-.05))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=12.6
s=bpy.context.scene;s.camera=cam;s.world.color=(.1,.12,.15);s.render.engine='CYCLES';s.cycles.samples=48;s.cycles.use_denoising=False;s.render.resolution_x=840;s.render.resolution_y=560;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.filepath=str(out/'pool-cover.png')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'pool-cover.blend'));bpy.ops.render.render(write_still=True)
# Cinematic thumbnail: an original close-angle composition, with readable 8,
# ceramic finish and procedural cloth microtexture.
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
nodes=felt.node_tree.nodes;links=felt.node_tree.links;noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=230;noise.inputs['Detail'].default_value=2
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.002;links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])
cube('Felt surface',(0,0,-.08),(11,5.5,.14),felt,.03);cube('Rear rail',(0,2.68,.045),(11,.48,.32),wood,.08);cube('Rear cushion',(0,2.43,.12),(11,.17,.18),rail,.04)
# Foreground ball arrangement, enlarged for legibility via camera placement.
camera_loc=Vector((.18,-2.52,.34));focus=Vector((.0,-1.86,.116))
geometry('Hero black eight',ballmesh,focus,(.116,.116,.116),colors[8]);n=(camera_loc-focus).normalized();spot_radius=.052;spot_loc=focus+n*.1175
sp=disc('Number medallion',spot_loc,spot_radius,.004,white);sp.rotation_euler=n.to_track_quat('Z','Y').to_euler()
bpy.ops.object.text_add(location=spot_loc+n*.0045,rotation=n.to_track_quat('Z','Y').to_euler());o=bpy.context.object;o.data.body='8';o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=.078;o.data.materials.append(colors[8])
geometry('Cue ball',ballmesh,(.23,-1.57,.116),(.116,.116,.116),white)
for name,n,pos,rot in [('Orange stripe',13,(-.30,-1.78,.116),(.3,.8,1)),('Purple stripe',12,(.45,-1.26,.116),(.9,1.1,.4)),('Yellow stripe',9,(-.25,-1.36,.116),(1.2,.4,1.5))]:
 for k,mesh,m in [('capA',capA,white),('band',stripe,colors[n-8]),('capB',capB,white)]:geometry(name+' '+k,mesh,pos,(.116,.116,.116),m,rot)
for n,pos in [(1,(.12,-.87,.116)),(2,(-.34,-.92,.116)),(3,(.62,-.68,.116))]:geometry('Background ball '+str(n),ballmesh,pos,(.116,.116,.116),colors[n])
for k,d in cueparts.items():geometry('Hero cue '+k,d,(.32,-1.50,.145),(.012,.012,.012),cuecolors[k],(0,0,math.pi*1.17))
# Warm/cool strip light highlights, dark room beyond the green surface.
for name,loc,energy,color,size in [('Amber key',(-.6,-.4,1.4),65,(1,.69,.36),1.15),('Blue rim',(1.3,-.65,.76),55,(.36,.69,1),.8),('Soft overhead',(.15,-2.3,1.4),34,(1,1,.94),.65)]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.color=color;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=size*.48;o.rotation_euler=(focus-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=camera_loc);cam=bpy.context.object;cam.rotation_euler=(Vector((.02,-1.72,.125))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='PERSP';cam.data.lens=46;cam.data.dof.use_dof=True;cam.data.dof.focus_distance=(camera_loc-focus).length;cam.data.dof.aperture_fstop=4.2;s.camera=cam;s.world.color=(.025,.026,.032);s.cycles.samples=80;s.render.filepath=str(out/'pool-hero.png');bpy.ops.wm.save_as_mainfile(filepath=str(out/'pool-hero.blend'));bpy.ops.render.render(write_still=True)
