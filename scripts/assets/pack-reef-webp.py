"""Pack the original Blender renders into transparent responsive WebP pairs.
Usage: python scripts/assets/pack-reef-webp.py /path/to/reef-render
"""
from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1])
dst=Path('arcade/media')
for base in sorted(src.glob('*.png')):
    if base.stem.endswith('-swim'): continue
    alternate=src/(base.stem+'-swim.png')
    poses=[base,alternate] if alternate.exists() else [base]
    images=[Image.open(p).convert('RGBA') for p in poses]
    boxes=[im.getbbox() for im in images]
    width,height=images[0].size
    crop=(max(0,min(b[0] for b in boxes)-4),max(0,min(b[1] for b in boxes)-4),min(width,max(b[2] for b in boxes)+4),min(height,max(b[3] for b in boxes)+4))
    for path,image in zip(poses,images):
        img=image.crop(crop)
        img.thumbnail((300,240),Image.Resampling.LANCZOS)
        img.save(dst/('reef-'+path.stem+'.webp'),quality=86,method=6)
