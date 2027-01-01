from PIL import Image
from pathlib import Path
import sys
src=Path(sys.argv[1] if len(sys.argv)>1 else 'tools/cross-obstacles-render')
names=['car','taxi','bus','truck','motorbike','van','tractor','log','raft','ferry','turtle','lily','pontoon']
out=Path('arcade/media')
for name in names:
    im=Image.open(src/(name+'.png')).convert('RGBA');im=im.crop(im.getbbox())
    padded=Image.new('RGBA',(im.width+8,im.height+8));padded.alpha_composite(im,(4,4));padded.thumbnail((360,200))
    padded.save(out/('cross3d-'+name+'.webp'),'WEBP',quality=84,method=4)
print('13 transparent 3D obstacles encoded')
