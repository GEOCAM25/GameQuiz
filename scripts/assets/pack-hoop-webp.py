"""Pack original Blender orbital basketball assets. Usage: python scripts/assets/pack-hoop-webp.py /path/to/hoop-render."""
from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1]);dst=Path('arcade/media')
for files in [sorted(src.glob('ball-*.png')),[src/'mascot.png',src/'mascot-cheer.png'],[src/'backboard.png']]:
    ims=[Image.open(f).convert('RGBA') for f in files];bs=[i.getbbox() for i in ims];w,h=ims[0].size
    box=(max(0,min(b[0] for b in bs)-4),max(0,min(b[1] for b in bs)-4),min(w,max(b[2] for b in bs)+4),min(h,max(b[3] for b in bs)+4))
    for f,im in zip(files,ims):
        im=im.crop(box);im.thumbnail((300,360),Image.Resampling.LANCZOS)
        im.save(dst/('hoop-'+f.stem+'.webp'),quality=87,method=6)
for f in sorted(src.glob('court-*.png')):
    im=Image.open(f).convert('RGBA');bg=Image.new('RGBA',im.size,'#263448');bg.alpha_composite(im)
    bg.convert('RGB').save(dst/('hoop-'+f.stem+'.webp'),quality=85,method=6)
