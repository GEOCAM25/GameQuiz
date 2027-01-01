"""Pack first-party railway props and scenes as optimized WebP."""
from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1]);dest=Path(__file__).resolve().parents[2]/'arcade/media'
for name in ['scene-0','scene-1','scene-2','clock','bag','ticket','note','inspector']:
 im=Image.open(src/(name+'.png')).convert('RGB' if name.startswith('scene') else 'RGBA')
 if not name.startswith('scene'):
  box=im.getbbox()
  if box:im=im.crop(box)
  im.thumbnail((220,220))
 else:im.thumbnail((720,415))
 im.save(dest/('train-case-'+name+'.webp'),'WEBP',quality=85,method=6)
