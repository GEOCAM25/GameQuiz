"""Original Blender models for El último tren, a fictional family mystery game."""
import bpy,math,sys,random
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
rng=random.Random(1927)
def mat(name,col,metal=0,rough=.6,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1)
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit;return m
def finish(o,m):o.data.materials.append(m);return o
def box(name,pos,dims,m,bevel=.045):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:b=o.modifiers.new('Rounded edges','BEVEL');b.width=bevel;b.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return finish(o,m)
def sphere(name,pos,scale,m):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=pos);o=bpy.context.object;o.name=name;o.scale=scale;
 for poly in o.data.polygons:poly.use_smooth=True
 return finish(o,m)
def cyl(name,pos,r,depth,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=depth,location=pos,rotation=rot);o=bpy.context.object;o.name=name;return finish(o,m)
def aim(o,pos):o.rotation_euler=(Vector(pos)-o.location).to_track_quat('-Z','Y').to_euler()
def light(pos,target,power,col,size):
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.size=size;aim(o,target)
def setup(w,h,transparent,position,target,scale):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=transparent;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.05
 world=bpy.data.worlds.new('Orchard sunlight');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.60,.78,1);world.node_tree.nodes['Background'].inputs[1].default_value=.32;s.world=world
 bpy.ops.object.camera_add(location=position);o=bpy.context.object;aim(o,target);o.data.type='ORTHO';o.data.ortho_scale=scale;s.camera=o
 light((-4,-5,7),(0,0,1),1450,(1,.90,.77),5);light((6,2,5),(0,0,1),1150,(.68,.88,1),5)
 return s
def render(s,name):
 s.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))



def colors():
 return dict(leaf=mat('Mint foliage',(.10,.62,.21)),lime=mat('Lime green',(.44,.87,.15)),mint=mat('Snake mint',(.13,.65,.26)),coral=mat('Snake coral',(.90,.27,.28)),nova=mat('Snake cosmic violet',(.35,.23,.82)),cream=mat('Warm ivory',(.98,.92,.69)),white=mat('White shine',(.98,.98,.97)),dark=mat('Midnight pupil',(.025,.035,.075)),red=mat('Apple red',(.89,.07,.09),.04,.3),yellow=mat('Banana yellow',(.99,.72,.07)),berry=mat('Blue fruit',(.14,.22,.67),.05,.3),melon=mat('Melon rind',(.05,.54,.26)),pink=mat('Melon pink',(.97,.30,.43)),gold=mat('Golden fruit',(.98,.65,.08),.65,.24),wood=mat('Bark',(.40,.19,.08)),stone=mat('River stone',(.42,.48,.55)),crystal=mat('Amethyst crystal',(.42,.20,.76),.2,.25),sky=mat('Pond blue',(.08,.60,.84),.15,.3),soil=mat('Garden soil',(.40,.26,.13)))
def leaf(x,y,z,c,s=1,rot=0):
 a=sphere('Leaf',(x,y,z),(.33*s,.13*s,.06*s),c['leaf']);a.rotation_euler[2]=rot
def fruit(kind,x,y,z,c,s=1):
 if kind in ['apple','gold']:
  col=c['red'] if kind=='apple' else c['gold']
  sphere(kind+' left lobe',(x-.16*s,y,z+.35*s),(.37*s,.38*s,.39*s),col)
  sphere(kind+' right lobe',(x+.16*s,y,z+.35*s),(.37*s,.38*s,.39*s),col)
  a=cyl('Fruit stem',(x,y,z+.76*s),.045*s,.25*s,c['wood']);a.rotation_euler[1]=.18
  leaf(x+.17*s,y,z+.87*s,c,.74*s,.35)
 elif kind=='banana':
  for offset in [-.15,0,.15]:
   curve=bpy.data.curves.new('Banana curved peel','CURVE');curve.dimensions='3D';curve.bevel_depth=.115*s;curve.bevel_resolution=6;sp=curve.splines.new('BEZIER');sp.bezier_points.add(4)
   for bp,co in zip(sp.bezier_points,[(-.48+offset,0,.57),(-.32+offset,0,.28),(offset,0,.16),(.32+offset,0,.27),(.49+offset,0,.58)]):
    bp.co=(x+co[0]*s,y+offset*.5*s,z+co[2]*s);bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
   a=bpy.data.objects.new('Curved banana',curve);bpy.context.collection.objects.link(a);curve.materials.append(c['yellow'])
  sphere('Banana joined stem',(x-.47*s,y,z+.62*s),(.12*s,.13*s,.12*s),c['wood'])
 elif kind=='berry':
  for dx,dy,dz in [(-.24,.12,.24),(.22,.10,.25),(0,-.19,.27),(0,.27,.32),(0,.02,.52)]:
   sphere('Blueberry',(x+dx*s,y+dy*s,z+dz*s),(.24*s,.23*s,.23*s),c['berry']);cyl('Berry blossom',(x+dx*s,y+dy*s,z+(dz+.225)*s),.08*s,.035*s,c['nova'])
  leaf(x+.20*s,y,z+.65*s,c,.45*s,.6)
 else:
  # A round fruit with green rind and exposed pink slice.
  sphere('Watermelon whole',(x-.14*s,y,z+.34*s),(.43*s,.37*s,.36*s),c['melon'])
  for k in range(5):
   a=k*math.tau/5;sphere('Rind stripe',(x-.14*s+math.cos(a)*.32*s,y+math.sin(a)*.24*s,z+.37*s),(.075*s,.08*s,.29*s),c['lime'])
  sphere('Melon slice rind',(x+.32*s,y-.10*s,z+.29*s),(.14*s,.35*s,.33*s),c['melon'])
  sphere('Pink melon flesh',(x+.41*s,y-.10*s,z+.29*s),(.08*s,.31*s,.28*s),c['pink'])
  for dy,dz in [(-.16,.10),(.07,.16),(.17,-.05),(-.04,-.12)]:sphere('Melon seed',(x+.49*s,y-.10*s+dy*s,z+.29*s+dz*s),(.018*s,.024*s,.045*s),c['dark'])
def obstacle(kind,x,y,z,c,s=1):
 if kind=='stone':
  for dx,dy,r in [(-.19,.06,.27),(.22,.1,.30),(.02,-.22,.22)]:sphere('Rounded rock',(x+dx*s,y+dy*s,z+r*.6*s),(r*s,r*.85*s,r*.68*s),c['stone'])
 elif kind=='log':
  cyl('Log bark',(x,y,z+.23*s),.23*s,.96*s,c['wood'],(0,math.pi/2,0))
  for sign in [-1,1]:
   cyl('End grain',(x+sign*.49*s,y,z+.23*s),.205*s,.035*s,c['cream'],(0,math.pi/2,0));cyl('Growth ring',(x+sign*.515*s,y,z+.23*s),.10*s,.02*s,c['soil'],(0,math.pi/2,0))
  for y1 in [-.15,.15]:box('Bark stripe',(x,y+y1*s,z+.39*s),(.70*s,.04*s,.05*s),c['soil'],.012*s)
 else:
  for dx,dy,h,col in [(-.24,.07,.60,'crystal'),(.15,.10,.88,'nova'),(.29,-.16,.48,'sky')]:
   bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=.20*s,radius2=.10*s,depth=h*s,location=(x+dx*s,y+dy*s,z+h*.5*s));o=bpy.context.object;o.name='Crystal prism';finish(o,c[col])
def snake(kind,x,y,z,c,s=1):
 skin=c[{'mint':'mint','coral':'coral','nova':'nova'}[kind]]
 sphere('Round snake head',(x,y,z+.27*s),(.65*s,.43*s,.37*s),skin)
 sphere('Snout',(x+.39*s,y,z+.23*s),(.36*s,.34*s,.23*s),skin)
 sphere('Cream chin',(x+.31*s,y,z+.09*s),(.31*s,.33*s,.11*s),c['cream'])
 for dy in [-.26,.26]:
  sphere('Eye white',(x+.14*s,y+dy*s,z+.55*s),(.19*s,.16*s,.17*s),c['white'])
  sphere('Pupil',(x+.23*s,y+dy*s,z+.64*s),(.105*s,.095*s,.075*s),c['dark'])
  sphere('Eye gleam',(x+.26*s,y+(dy-.025)*s,z+.704*s),(.027*s,.027*s,.027*s),c['white'])
  sphere('Nostril',(x+.67*s,y+dy*.6*s,z+.31*s),(.036*s,.035*s,.031*s),c['dark'])
 for p in [-.4,-.18]:sphere('Skin spot',(x+p*s,y,z+.56*s),(.09*s,.09*s,.04*s),c['lime'] if kind=='mint' else c['cream'] if kind=='coral' else c['sky'])
 if kind=='mint':
  leaf(x-.25*s,y,z+.67*s,c,.7*s,1.1);leaf(x-.40*s,y,z+.62*s,c,.6*s,-.7)
 elif kind=='coral':
  for dy in [-.19,0,.19]:sphere('Coral soft crest',(x-.39*s,y+dy*s,z+.63*s),(.11*s,.10*s,.16*s),c['yellow'])
 else:
  for dy in [-.24,.24]:
   a=cyl('Nova antenna',(x-.28*s,y+dy*s,z+.66*s),.04*s,.31*s,c['sky']);a.rotation_euler[1]=-.30
   sphere('Antenna star',(x-.34*s,y+dy*s,z+.85*s),(.09*s,.09*s,.09*s),c['yellow'])
def tree(x,y,c,s=1):
 cyl('Tree trunk',(x,y,.6*s),.12*s,1.2*s,c['wood'])
 for dx,dy,z,r in [(-.25,0,1.2,.42),(.25,0,1.35,.49),(0,.05,1.66,.55)]:sphere('Tree canopy',(x+dx*s,y+dy*s,z*s),(r*s,r*s,r*s),c['leaf'])
 for dx,dy in [(-.27,-.31),(.23,-.30)]:sphere('Tree fruit',(x+dx*s,y+dy*s,1.42*s),(.13*s,.13*s,.13*s),c['red'])
def scene(i):
 s=setup(768,450,False,(6,-11,9),(0,.6,.6),13.5);c=colors();ground=mat('Board grass',[(.40,.73,.25),(.12,.61,.48),(.22,.26,.58)][i]);tile=mat('Board checker',[(.55,.83,.35),(.21,.70,.56),(.32,.36,.72)][i])
 box('Diorama base',(0,0,-.30),(11.2,8,.55),c['dark'],.27);box('Garden bed',(0,0,.0),(11,7.8,.18),ground,.18)
 for x in range(8):
  for y in range(5):
   if (x+y)%2==0:box('Playful field tile',(-4.75+x*1.34,-2.6+y*1.31,.11),(1.27,1.24,.04),tile,.025)
 if i==0:
  for x,y in [(-4,2.7),(-1.3,2.7),(1.4,2.7),(4,2.7)]:tree(x,y,c,.9)
  for x,y in [(-3.5,-1.9),(3.7,0),(4,-2.2)]:obstacle('stone',x,y,.15,c,.8)
 elif i==1:
  for x,y in [(-4,2.5),(0,2.6),(4,2.5)]:tree(x,y,c,.95)
  for x,y in [(-3.5,-1.9),(3.7,0),(4,-2.2)]:obstacle('log',x,y,.15,c,.82)
  box('Pond',(0,1.15,.17),(2.7,1.15,.13),c['sky'],.24)
 else:
  for x,y in [(-4,2.5),(-2,2.9),(0,2.5),(2,2.8),(4,2.6)]:obstacle('crystal',x,y,.15,c,1.4)
  for x,y in [(-3.5,-1.9),(3.7,0),(4,-2.2)]:obstacle('crystal',x,y,.15,c,.8)
 for n,(x,y,k) in enumerate([(-1.8,-1.25,'apple'),(1.5,.9,'banana'),(3,-1,'berry'),(-3,1,'melon')]):fruit(k,x,y,.15,c,.83)
 # Curved snake body made of distinct smooth segments.
 kind=['mint','coral','nova'][i];skin=c[kind]
 for j in range(6):
  x=-2.4+j*.58;y=-.3+math.sin(j*.72)*.67;sval=.36+.028*j;sphere('Snake body segment',(x,y,.36),(sval,sval,.31),skin)
 snake(kind,1.2,-.44,.18,c,.94);render(s,'scene-'+str(i))
def prop(kind):
 if kind.startswith('snake-'):
  s=setup(240,240,True,(0,-3.7,7),(0,0,.40),2.05);c=colors();snake(kind.split('-')[1],0,0,.02,c)
 elif kind in ['stone','log','crystal']:
  s=setup(180,180,True,(2,-4,5),(0,0,.30),1.65);c=colors();obstacle(kind,0,0,0,c)
 else:
  s=setup(180,180,True,(2,-4,5),(0,0,.38),1.65);c=colors();fruit(kind,0,0,0,c)
 render(s,kind)
wanted=set(sys.argv[sys.argv.index('--')+2:])
for i in range(3):
 if not wanted or 'scene-'+str(i) in wanted:scene(i)
for kind in ['snake-mint','snake-coral','snake-nova','apple','banana','berry','melon','gold','stone','log','crystal']:
 if not wanted or kind in wanted:prop(kind)
