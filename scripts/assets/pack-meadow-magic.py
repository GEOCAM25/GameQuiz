from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1]);dest=Path(__file__).resolve().parents[2]/'arcade/media'
for name in ['garden-0','garden-1','garden-2','bee-0','bee-1','bee-2','butterfly','bird','flower-0','flower-1','flower-2','flower-3']:
 im=Image.open(src/(name+'.png')).convert('RGB' if name.startswith('garden') else 'RGBA')
 im.save(dest/('meadow-magic-'+name+'.webp'),'WEBP',quality=84,method=6)
# A real sprite cycle rendered in Blender, with static alternatives for reduced motion.
frames=[Image.open(src/f'bee-{i}.png').convert('RGBA') for i in (0,1,2,1)]
frames[0].save(dest/'meadow-magic-bee-fly.webp','WEBP',save_all=True,append_images=frames[1:],duration=[115,115,115,115],loop=0,quality=82,method=6)
