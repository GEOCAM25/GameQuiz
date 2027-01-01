"""Original repeatable turf reflectance texture, generated into a Blender image."""
import bpy, sys, math, random
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
n=512;rng=random.Random(381745)
image=bpy.data.images.new('GameQuiz original turf reflectance',width=n,height=n,alpha=False)
pixels=[0.0]*(n*n*4)
# Tileable broad and fine mowing impressions; high-frequency grain is original.
for y in range(n):
    for x in range(n):
        u,v=x/n,y/n
        broad=.035*math.sin(2*math.pi*(u*8+v*2))+.028*math.cos(2*math.pi*(u*3-v*5))
        tuft=.06*math.sin(2*math.pi*(x*.5+math.sin(y*.17)*.35))+.04*math.cos(2*math.pi*(y*.285+x*.013))
        speck=rng.uniform(-.11,.11)
        val=max(.62,min(.98,.82+broad+tuft+speck))
        i=(y*n+x)*4;pixels[i:i+4]=[val,val,val,1.0]
image.pixels.foreach_set(pixels);image.filepath_raw=str(out.resolve());image.file_format='PNG';image.save()
print('TURF',out,out.stat().st_size)
