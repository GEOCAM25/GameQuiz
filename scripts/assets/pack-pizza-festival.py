from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1]);dest=Path(__file__).resolve().parents[2]/'arcade/media'
for kind in ('kitchen','chef','pie'):
 for i in range(2 if kind=='pie' else 3):
  name=f'{kind}-{i}'
  im=Image.open(src/(name+'.png')).convert('RGB' if kind=='kitchen' else 'RGBA')
  im.save(dest/('pizza-festival-'+name+'.webp'),'WEBP',quality=85,method=6)
