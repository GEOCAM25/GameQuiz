"""Render an isolated original machine from the companion bingo Blender scene."""
import bpy,sys
from mathutils import Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
for o in bpy.context.scene.objects:
 if o.name.startswith(('Gaming felt','Ticket','Red bingo ink','Printed','Number ball','Porcelain number panel','Feed ramp')):o.hide_render=True
sc=bpy.context.scene;cam=sc.camera;cam.location=(3.5,-8,5.7);target=Vector((-1.17,.65,1.96));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=4.25
sc.render.film_transparent=True;sc.cycles.samples=80;sc.render.resolution_x=400;sc.render.resolution_y=400;sc.render.image_settings.color_mode='RGBA';sc.render.filepath=str(out.resolve())
bpy.ops.render.render(write_still=True)
