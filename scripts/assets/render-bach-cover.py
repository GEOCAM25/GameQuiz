"""Original editorial stationery composition for Bachillerato STOP (no external images)."""
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
import math,sys
out=Path(sys.argv[1]);W,H=760,510
reg='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def f(n,b=False):return ImageFont.truetype(bold if b else reg,n)
im=Image.new('RGBA',(W,H))
p=im.load()
for y in range(H):
 for x in range(W):
  h=max(0,1-math.hypot((x-180)/640,(y-60)/440))
  p[x,y]=(int(35+52*h),int(22+35*h),int(61+74*h),255)
d=ImageDraw.Draw(im)
# Subtle ruled-paper pattern and scattered geometric confetti.
for y in range(42,H,42):d.line((0,y,W,y),fill=(106,68,143,65),width=1)
for x in range(38,W,74):d.line((x,0,x,H),fill=(93,60,128,38),width=1)
for x,y,r,c in [(60,70,4,'#f6d384'),(660,88,5,'#d7aeff'),(710,400,5,'#f59cae'),(77,445,4,'#acd9bd'),(620,452,3,'#ffd488')]:d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def layer_card(x,y,w,h,angle,label,subtitle,color,ink='#352440'):
 card=Image.new('RGBA',(w+28,h+28),(0,0,0,0));a=ImageDraw.Draw(card)
 a.rounded_rectangle((14,15,w+14,h+15),22,fill=(0,0,0,110))
 a.rounded_rectangle((3,3,w+3,h+3),20,fill='#b0a4c0')
 a.rounded_rectangle((3,1,w+3,h-5),20,fill=color,outline='#fff3d6',width=2)
 a.text((w/2+3,h*.39),label,anchor='mm',font=f(int(h*.48),True),fill=ink)
 a.text((w/2+3,h*.79),subtitle,anchor='mm',font=f(max(10,int(h*.12)),True),fill=ink)
 card=card.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(card,(int(x-card.width/2),int(y-card.height/2)))
layer_card(202,209,154,168,14,'A','NOMBRE','#c9ebd5')
layer_card(361,185,181,198,-4,'C','LETRA','#ffe2a4')
layer_card(518,211,154,168,-13,'S','COSA','#f8c5db')
# A ruled answer sheet under the letters.
sheet=Image.new('RGBA',(435,160),(0,0,0,0));s=ImageDraw.Draw(sheet)
s.rounded_rectangle((12,10,430,158),18,fill=(0,0,0,105));s.rounded_rectangle((2,2,420,146),17,fill='#f9f1da',outline='#e3c99d',width=3)
for i,(a,b) in enumerate([('PAÍS','Chile'),('FRUTA','Cereza'),('ANIMAL','Caballo')]):
 y=18+i*40;s.text((18,y),a,font=f(11,True),fill='#785b80');s.line((110,y+25,396,y+25),fill='#c7b5cc',width=2);s.text((117,y-1),b,font=f(23,True),fill='#3b2947');s.ellipse((373,y+1,390,y+18),fill='#b8e4c3');s.line((377,y+9,381,y+13,387,y+5),fill='#32714d',width=3,joint='curve')
sheet=sheet.rotate(-3,resample=Image.Resampling.BICUBIC,expand=True);im.alpha_composite(sheet,(154,294))
d=ImageDraw.Draw(im)
# Gold timer and genuine title, kept readable even on a small catalog card.
d.rounded_rectangle((26,24,734,84),22,fill=(32,18,47,170),outline='#b79ace',width=2)
d.text((380,55),'BACHILLERATO',font=f(28,True),anchor='mm',fill='#fff0d1')
# Octagonal STOP badge.
cx,cy,R=631,318,71
poly=[(cx+R*math.cos(math.radians(22.5+i*45)),cy+R*math.sin(math.radians(22.5+i*45))) for i in range(8)]
d.polygon([(x+5,y+7)for x,y in poly],fill='#28102b')
d.polygon(poly,fill='#d93963',outline='#ffd7b8',width=4)
d.text((cx,cy-2),'STOP',font=f(29,True),anchor='mm',fill='white')
d.text((380,477),'SEIS CATEGORÍAS  •  UNA LETRA',font=f(17,True),anchor='mm',fill='#e6cbf8')
im.convert('RGB').save(out,quality=88,method=6)
