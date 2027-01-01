from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1]);dest=Path(__file__).resolve().parents[2]/'arcade/media'
for name in ['van','pickup','truck','taxi','bus','barrier','cone','puddle','crates','package','scene-0','scene-1','scene-2']:
 im=Image.open(src/(name+'.png')).convert('RGB' if name.startswith('scene-') else 'RGBA')
 if name.startswith('scene-'):im.thumbnail((640,420))
 else:
  # Trim transparent borders without clipping shadows, preserve unique silhouettes.
  box=im.getbbox()
  if box:im=im.crop(box)
  im.thumbnail((220,245))
 im.save(dest/('night-delivery-'+name+'.webp'),'WEBP',quality=84,method=6)
