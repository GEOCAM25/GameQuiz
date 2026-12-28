from PIL import Image,ImageFilter,ImageDraw
from pathlib import Path
import math,sys
src=Path(sys.argv[1] if len(sys.argv)>1 else 'tools/avatar-render')
out=Path('arcade/media/avatars');out.mkdir(parents=True,exist_ok=True)
colors=['#72dbb5','#a69afa','#ffac82','#76c7f2','#f0cf62','#f594bc','#e0e6e8','#779bdf']
for i in range(40):
    im=Image.frombytes('RGBA',(192,192),(src/f'c{i}.rgba').read_bytes())
    p=tuple(int(colors[i%8][j:j+2],16) for j in (1,3,5))
    bg=Image.new('RGBA',(192,192));pixels=bg.load()
    for y in range(192):
        for x in range(192):
            light=max(0,1-math.hypot((x-65)/157,(y-40)/160))
            pixels[x,y]=tuple(int(v*(.64+.36*(1-light))+255*.36*light) for v in p)+(255,)
    # Subtle pedestal shadow beneath existing actual 3D mesh.
    shadow=Image.new('RGBA',(192,192));d=ImageDraw.Draw(shadow);d.ellipse((45,153,147,176),fill=(31,23,58,65));shadow=shadow.filter(ImageFilter.GaussianBlur(6));bg=Image.alpha_composite(bg,shadow)
    bg=Image.alpha_composite(bg,im)
    bg.convert('RGB').save(out/f'c{i}.webp','WEBP',quality=88,method=6)
print('40 WebP avatars encoded')
