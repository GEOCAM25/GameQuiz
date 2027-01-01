"""Pack original Blender garden sprites, with matched mascot pose crops."""
from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1]);dst=Path('arcade/media')
for f in sorted(src.glob('*.png')):
 if f.stem.startswith('world-'):
  im=Image.open(f).convert('RGBA');bg=Image.new('RGBA',im.size,'#184f55');bg.alpha_composite(im);bg.convert('RGB').save(dst/('garden-gem-'+f.stem+'.webp'),quality=84,method=6)
 elif not f.stem.startswith('keeper'):
  im=Image.open(f).convert('RGBA');im=im.crop(im.getbbox());im.thumbnail((260,260),Image.Resampling.LANCZOS);im.save(dst/('garden-gem-'+f.stem+'.webp'),quality=87,method=6)
files=[src/'keeper.png',src/'keeper-cheer.png'];ims=[Image.open(f).convert('RGBA') for f in files];boxes=[im.getbbox() for im in ims];w,h=ims[0].size;crop=(max(0,min(b[0] for b in boxes)-4),max(0,min(b[1] for b in boxes)-4),min(w,max(b[2] for b in boxes)+4),min(h,max(b[3] for b in boxes)+4))
for f,im in zip(files,ims):
 im=im.crop(crop);im.thumbnail((300,320),Image.Resampling.LANCZOS);im.save(dst/('garden-gem-'+f.stem+'.webp'),quality=86,method=6)
