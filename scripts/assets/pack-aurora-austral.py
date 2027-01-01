"""Convert the three original Blender landscape renders to WebP, no external art."""
from pathlib import Path
from PIL import Image
import sys
src=Path(sys.argv[1])
dest=Path(__file__).resolve().parents[2]/'arcade/media'
for i in range(3):
    im=Image.open(src/f'scene-{i}.png').convert('RGB')
    im.thumbnail((720,432))
    im.save(dest/f'aurora-austral-scene-{i}.webp','WEBP',quality=87,method=6)
