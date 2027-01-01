"""Package original Blender renders into compact WebP; usage: python script RENDER_DIR."""
from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1]);dest=Path(__file__).resolve().parents[2]/'arcade/media'
for kind in ('stadium','keeper','striker'):
 for i in range(3):
  name=f'{kind}-{i}'
  im=Image.open(src/(name+'.png')).convert('RGB' if kind=='stadium' else 'RGBA')
  im.save(dest/('penalty-cup-'+name+'.webp'),'WEBP',quality=84,method=6)
