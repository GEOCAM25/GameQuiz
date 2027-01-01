"""Four original Blender stage sets for Zumba Carnaval. Run with Blender -b -t 4 -P this file -- OUTPUT_DIR.
No downloaded props or textures; all geometry is generated below."""
import bpy, math, random, sys, pathlib
from mathutils import Vector
from math import sin, cos, pi
out = pathlib.Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/franco-carnaval')
out.mkdir(parents=True,exist_ok=True)
rng=random.Random(327)
def mat(name,color,metal=0,rough=.38,glow=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if glow:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=glow
    return m
def addmat(o,m):
    o.data.materials.append(m);return o
def cube(name,loc,scale,m,bevel=.08):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('soft edges','BEVEL');mod.width=bevel;mod.segments=3
        o.modifiers.new('weighted normals','WEIGHTED_NORMAL')
    return addmat(o,m)
def ball(name,loc,scale,m,segments=20,rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc);o=bpy.context.object;o.name=name;o.scale=scale
    addmat(o,m);bpy.ops.object.shade_smooth();return o
def tube(name,a,b,r,m,vertices=20,r2=None):
    a,b=Vector(a),Vector(b);vec=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=r,radius2=r if r2 is None else r2,depth=vec.length,location=(a+b)/2)
    o=bpy.context.object;o.name=name;o.rotation_mode='QUATERNION';o.rotation_quaternion=vec.to_track_quat('Z','Y');addmat(o,m)
    if vertices>8:bpy.ops.object.shade_smooth()
    return o
def mesh(name,verts,faces,m):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);addmat(o,m);return o
def ring(name,loc,r,minor,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=minor,major_segments=48,minor_segments=12,location=loc,rotation=rot)
    o=bpy.context.object;o.name=name;addmat(o,m);bpy.ops.object.shade_smooth();return o
def light(kind,loc,color,power,size=5,aim=(0,0,1)):
    bpy.ops.object.light_add(type=kind,location=loc);o=bpy.context.object;o.data.energy=power;o.data.color=color
    if kind=='AREA':o.data.shape='DISK';o.data.size=size
    o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler();return o
def text(label,loc,size,m):
    bpy.ops.object.text_add(location=loc,rotation=(pi/2,0,0));o=bpy.context.object;o.data.body=label;o.data.align_x='CENTER';o.data.size=size;o.data.extrude=.015;o.data.bevel_depth=.007;addmat(o,m)
def palm(x,y,k,wood,leaf,leaf2):
    points=[(x,y,0),(x+.15*k,y,1.5*k),(x+.4*k,y,2.8*k),(x+.25*k,y,3.9*k)]
    for j in range(3):tube('palm trunk',points[j],points[j+1],(.15-.022*j)*k,wood,r2=(.128-.018*j)*k)
    a=Vector(points[-1]);ball('palm crown',a,(.23*k,.23*k,.18*k),wood)
    for j in range(8):
        ang=j*pi/4+.12
        vs=[tuple(a)]
        for i in range(1,7):
            t=i/6;center=a+Vector((cos(ang)*2*k*t,sin(ang)*2*k*t,(.52*sin(t*pi)-.52*t)*k))
            width=(sin(t*pi)**.65)*.35*k
            vs += [tuple(center+Vector((-sin(ang)*width,cos(ang)*width,0))),tuple(center+Vector((sin(ang)*width,-cos(ang)*width,0)))]
        faces=[(0,1,2)]+[(2*i-1,2*i+1,2*i+2,2*i) for i in range(1,6)]
        o=mesh('folded palm leaf',vs,faces,leaf if j%2 else leaf2);mod=o.modifiers.new('leaf thickness','SOLIDIFY');mod.thickness=.025
def star(x,y,z,r,m,phase=0):
    vs=[]
    for i in range(10):
        a=pi/2+i*pi/5+phase;rr=r if i%2==0 else r*.46;vs.append((x+cos(a)*rr,y,z+sin(a)*rr))
    o=mesh('festival star',vs,[tuple(range(10))],m);mod=o.modifiers.new('thick star','SOLIDIFY');mod.thickness=.09;mod=o.modifiers.new('rounded star','BEVEL');mod.width=.025;mod.segments=2
def speaker(x,y,z,palette,black):
    cube('speaker case',(x,y,z+.65),(.89,.72,1.52),black,.1)
    for off,rad in [(0.19,.25),(.94,.17)]:
        ring('speaker ring',(x,y-.37,z+off),rad,.034,palette,rot=(pi/2,0,0))
        ball('speaker cone',(x,y-.39,z+off),(rad*.88,.045,rad*.88),black)
        ball('speaker cap',(x,y-.44,z+off),(.075,.035,.075),palette)
def pennants(x1,x2,y,z,colors):
    tube('festoon cable',(x1,y,z),(x2,y,z),.019,colors[0])
    for i in range(15):
        x=x1+(x2-x1)*(i+.5)/15;h=z-.08-.10*cos(i*.44)
        o=mesh('bunting flag',[(x-.23,y,h),(x+.23,y,h),(x,y,h-.49)],[(0,1,2)],colors[i%len(colors)])
        o.modifiers.new('cloth','SOLIDIFY').thickness=.025
def stage(i):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_x=768;sc.render.resolution_y=480;sc.render.resolution_percentage=100
    sc.view_settings.view_transform='Standard';sc.view_settings.look='None'
    palettes=[
      ((.20,.65,.85),(.14,.78,.56),(1,.38,.18),(1,.82,.20),(.075,.18,.30)),
      ((.12,.29,.61),(.86,.18,.25),(.17,.64,1),(1,.89,.48),(.10,.19,.38)),
      ((.11,.70,.83),(1,.46,.70),(.20,.89,.84),(1,.77,.16),(.11,.25,.40)),
      ((.08,.04,.22),(.67,.12,1),(.05,.85,1),(1,.57,.12),(.075,.065,.19))]
    sky,col1,col2,col3,base=palettes[i]
    world=bpy.data.worlds.new('Carnaval world');sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(*sky,1);world.node_tree.nodes['Background'].inputs[1].default_value=.32
    a=mat('main',col1,.15);b=mat('secondary',col2,.12);c=mat('sunshine',col3,.1);dark=mat('floor',base,.25,.28)
    gl=mat('LED',col2,.05,.25,2.0);gold=mat('warm LED',col3,0,.3,1.8);white=mat('ivory',(1,.94,.83),.05)
    charcoal=mat('dark speaker',(.025,.023,.08),.25);ocean=mat('water',(.045,.5,.62),.28,.17)
    wood=mat('deck',(.56,.28,.12),0,.55);leaf=mat('leaf',(.025,.46,.15));leaf2=mat('leaf lime',(.24,.69,.12))
    pink=mat('flower',(1,.12,.4));blue=mat('sky blue',(.08,.41,1));red=mat('flag red',(.9,.035,.075))
    skyM=mat('cyclorama',sky,0,.7,.3)
    # Cyclorama and layered, real rounded stage geometry.
    cube('sky wall',(0,9,4.1),(34,.3,12),skyM,.1)
    cube('ground',(0,2,-.32),(34,30,.35),a,.12)
    cube('dance floor',(0,-.55,.07),(14,7.9,.34),dark,.26)
    cube('front rim',(0,-4.47,.12),(13.6,.16,.20),gl,.06)
    cube('stage back riser',(0,3.48,.34),(12.5,.8,.54),a,.15)
    for x in range(-6,7):
        cube('floor luminous joints',(x,-.52,.25),(.024,7.45,.012),gl,.005)
    for y in [-3,-1.2,.6,2.4]:
        cube('floor joints',(0,y,.25),(13.6,.022,.012),gl,.005)
    for sign in (-1,1):
        x=sign*5.8
        speaker(x,2.6,.27,c,charcoal)
        speaker(x,2.6,1.8,b,charcoal)
        for z in [.5,1.4,2.3,3.2]:
            cube('LED truss',(sign*6.27,3.31,z),(.23,.26,.8),gl,.05)
    # Party branding and wide empty center where the canvas dancers are placed.
    cube('stage LED header',(0,3.9,4.47),(8,.32,.82),dark,.18)
    for x in [-3.65,3.65]:star(x,3.71,4.46,.23,gold)
    text(['JARDIN TROPICAL','CARNAVAL CHILENO','PISCINA DE COLORES','ESTADIO ESTELAR'][i],(0,3.69,4.30),.42,white)
    ring('center logo halo',(0,4.3,2.38),1.28,.07,gold,(pi/2,0,0))
    for sign in (-1,1):
        for j in range(4):
            x=sign*(2.1+j*.75);cube('LED equalizer',(x,4.25,1.2),(.42,.2,1.2+(j%3)*.32),[a,b,c][j%3],.08)
    if i==0:
        for x,y,k in [(-7,2.8,1.25),(7.2,2.6,1.35),(-4.8,5.5,.95),(4.4,5.8,1.05)]:palm(x,y,k,wood,leaf,leaf2)
        ball('glowing sunset',(0,8,4.8),(2.4,.22,2.4),gold)
        for side in (-1,1):
            for j in range(8):
                x=side*(4.7+(j%4)*.55);y=4.5+(j//4)*1.05
                ball('flower bed',(x,y,.2),(.6,.55,.3),leaf)
                for k in range(5):
                    ang=k*2*pi/5;ball('flower petal',(x+.18*cos(ang),y+.18*sin(ang),.49),(.13,.13,.11),pink if j%2 else c)
                ball('flower heart',(x,y,.54),(.1,.1,.1),gold)
        pennants(-6.2,6.2,3.8,5.18,[c,b,a,pink])
    elif i==1:
        for j in range(8):
            x=-13+j*3.7;h=3.4+(j%3)*.95
            mesh('Andes mountain',[(x-2.4,7.8,0),(x+2.5,7.8,0),(x,7.8,h)],[(0,1,2)],dark)
            mesh('Andes snow',[(x-.8,7.76,h*.67),(x+.85,7.76,h*.67),(x,7.76,h)],[(0,1,2)],white)
        for x in [-7.3,7.3]:
            cube('plaza tower',(x,4.4,1.3),(1.8,1.3,2.6),white,.1)
            cube('terracotta roof',(x,4.4,2.7),(2.0,1.6,.25),red,.09)
            for off in [-.45,.45]:cube('plaza window',(x+off,3.73,1.35),(.38,.12,.75),blue,.03)
            pole=x+(.3 if x<0 else -.3);tube('flagpole',(pole,3,0),(pole,3,4.2),.042,white)
            cube('Chilean flag white stripe',(pole+.55,3,3.94),(1.07,.045,.37),white,.01)
            cube('Chilean flag red stripe',(pole+.55,3,3.58),(1.07,.045,.36),red,.01)
            cube('Chilean flag blue canton',(pole+.2,2.97,3.94),(.38,.045,.37),blue,.01)
            star(pole+.2,2.935,3.94,.12,white)
        pennants(-6.3,6.3,3.7,5.24,[red,white,blue])
    elif i==2:
        for side in [-1,1]:
            cube('pool',(side*9,1.2,-.02),(4.9,8.1,.42),ocean,.45)
            ring('floatie',(side*8.4,.1,.33),.75,.19,b)
            ring('floatie',(side*9.5,3.2,.25),.52,.14,c)
            x=side*6.7;y=4.6;tube('umbrella pole',(x,y,.2),(x,y,3.3),.07,white)
            for j in range(8):
                a0=j*pi/4;a1=(j+1)*pi/4
                mesh('umbrella stripe',[(x,y,3.51),(x+1.4*cos(a0),y+1.4*sin(a0),3.04),(x+1.4*cos(a1),y+1.4*sin(a1),3.04)],[(0,1,2)],white if j%2 else b)
            for j in range(4):
                ball('pool ball',(side*(6.9+j*.36),5.9,.36),(.32,.32,.32),[pink,blue,gold,a][j])
        pennants(-6.3,6.3,3.8,5.22,[pink,white,b,c])
    else:
        for x in [-8.2,8.2]:
            for j in range(4):
                cube('arena tier',(x,6.4-j*.55,.45+j*.6),(4.3,.8,.53),dark,.08)
                for k in range(10):
                    xx=x-1.9+k*.42
                    ball('audience light',(xx,6.2-j*.55,.85+j*.6),(.09,.09,.11),[gl,gold,a,b][(j+k)%4])
            for j in range(3):
                ring('arena light halo',(x,4.8,3.5+j*.74),.45,.08,gl,(pi/2,0,0))
        for j in range(9):star(-5.6+j*1.4,5.5,5.4+sin(j)*.32,.23+(j%2)*.08,gold)
        ball('disco sphere',(0,4.8,5.6),(.64,.64,.64),mat('disco mirror',(.6,.75,.85),.9,.15),24,16)
        for j in range(14):
            a0=j*2*pi/14;ball('disco facet',(.63*cos(a0),4.8+.63*sin(a0),5.58),(.08,.08,.08),gl)
    # Camera and three-point festival lighting.
    bpy.ops.object.camera_add(location=(0,-17.8,8.6));cam=bpy.context.object;cam.rotation_euler=(Vector((0,1.6,2.1))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=15.4;sc.camera=cam
    light('AREA',(-5,-6,9),(1,.84,.68),950,8)
    light('AREA',(5,-3,7),(.52,.83,1),680,7)
    light('AREA',(0,5,8),(1,.48,.75),950,6)
    sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/f'carnaval-{i}.png');bpy.ops.render.render(write_still=True)
for i in range(4):stage(i)
