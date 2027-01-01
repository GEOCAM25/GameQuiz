from PIL import Image
from pathlib import Path
import sys
src=Path(sys.argv[1] if len(sys.argv)>1 else 'tools/cross-runners-render')
out=Path('arcade/media/cross-runners');out.mkdir(parents=True,exist_ok=True)
for i in range(40):
    frames=[Image.frombytes('RGBA',(160,160),(src/f'c{i}-{k}.rgba').read_bytes()) for k in range(2)]
    bounds=[x.getbbox() for x in frames];assert all(bounds)
    crop=(min(x[0] for x in bounds),min(x[1] for x in bounds),max(x[2] for x in bounds),max(x[3] for x in bounds))
    width,height=crop[2]-crop[0],crop[3]-crop[1];scale=min(120/width,120/height);w=round(width*scale);h=round(height*scale)
    sheet=Image.new('RGBA',(256,128))
    for k,frame in enumerate(frames):
        frame=frame.crop(crop).resize((w,h),Image.Resampling.LANCZOS)
        sheet.alpha_composite(frame,(128*k+(128-w)//2,124-h))
    sheet.save(out/f'c{i}.webp','WEBP',quality=82,method=4)
print('40 transparent two-frame WebP avatar sheets')
