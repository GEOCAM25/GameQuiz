"""Pack the four generated Blender renders into one offline WebP atlas.
Usage: python scripts/assets/pack-franco-carnaval.py /path/to/renders"""
from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1])
out=Path(__file__).resolve().parents[2]/'arcade/media/franco-carnaval.webp'
atlas=Image.new('RGB',(1536,960))
for i in range(4):
    with Image.open(src/f'carnaval-{i}.png') as im:
        assert im.size==(768,480)
        atlas.paste(im.convert('RGB'),((i%2)*768,(i//2)*480))
atlas.save(out,'WEBP',quality=88,method=6)
print(out.name,out.stat().st_size)
