from PIL import Image,ImageDraw
from pathlib import Path

import random,math
out=Path(__file__).resolve().parents[1]/'public/art'
def c2(c):return tuple(int(c[i:i+2],16) for i in (1,3,5))
def mix(a,b,f):
 a=c2(a) if isinstance(a,str) else a;b=c2(b) if isinstance(b,str) else b
 return tuple(round(x+(y-x)*f)for x,y in zip(a,b))
rng=random.Random(7333)
im=Image.new('RGB',(560,320));d=ImageDraw.Draw(im)
def box(x,y,w,h,c):
 if w>0 and h>0:d.rectangle((int(x),int(y),max(int(x),int(x+w-1)),max(int(y),int(y+h-1))),c)
def poly(pts,c): d.polygon(pts,c)
def line(pts,c,sw=1):d.line(pts,c,width=sw)
def noise(x,y,w,h,n,palette,maxw=2):
 for _ in range(n):box(x+rng.randrange(int(w)),y+rng.randrange(int(h)),rng.randint(1,maxw),1,rng.choice(palette))
def ell(x,y,w,h,c):d.ellipse((x,y,x+w-1,y+h-1),fill=c)
def farblocks(x0,ybase,n,cols,windows):
 x=x0
 for i in range(n):
  w=rng.randrange(9,32);h=rng.randrange(12,54); y=ybase-h; col=rng.choice(cols)
  box(x,y,w,h,col);box(x+3,y-3,w-7,3,col)
  if rng.random()<.38:box(x+4,y-rng.randrange(5,17),1,11,col)
  for yy in range(y+4,ybase-2,6):
   for xx in range(x+3,x+w-2,5):
    if rng.random()<.44:box(xx,yy,2,rng.choice((1,2)),rng.choice(windows))
  x+=w-2
def tree(x,y,scale,night=True):
 # Dense foliage has discrete sunlit clusters and stepped breaks.
 def px(xx,yy,w,h,co):box(x+xx*scale,y+yy*scale,w*scale,h*scale,co)
 leaves=['#273f43','#364e49','#4a5f4f','#626c50','#8a8158'] if night else ['#456a62','#62876c','#769a73','#97aa7b','#bdc489']
 px(13,20,3,31,'#634c46' if night else '#6d6455');px(12,44,2,7,'#443e3c' if night else '#5c6050')
 for xx,yy,rr in [(12,13,12),(24,17,10),(3,19,8),(18,7,12),(9,5,6),(28,11,6)]:
  for dy in range(-rr,rr+1):
   half=int((rr*rr-dy*dy)**.5);px(xx-half,yy+dy,2*half+1,1,leaves[0])
  for j in range(19):
   x1=xx+rng.randint(-rr+2,rr-2);y1=yy+rng.randint(-rr+1,rr-1)
   if (x1-xx)**2+(y1-yy)**2<(rr-1)**2:px(x1,y1,rng.choice([2,3,4]),rng.choice([1,2]),rng.choice(leaves[1:4]) if x1<xx+2 and y1<yy+1 else leaves[1])
 for j in range(8):px(2+rng.randrange(20),3+rng.randrange(16),2,1,leaves[4])
def pc(x,y,clothes,hat=False,sc=1,side=False):
 def b(xx,yy,w,h,c):box(x+xx*sc,y+yy*sc,w*sc,h*sc,c)
 # grounded figures; dark shoes, tapered leg, face, neck, short arm.
 b(3,0,5,1,'#3b3d42');b(2,1,7,4,'#484143');b(3,4,6,4,'#b37c61');b(5,8,3,2,'#c18c6c');b(3,5,1,2,'#d7a17e')
 if hat:b(2,0,7,2,'#d7ae5b');b(3,-1,4,1,'#f0c877');b(1,2,8,1,'#caa152')
 b(3,10,6,8,clothes);b(1,11,3,5,clothes);b(8,11,3,5,clothes);b(2,15,2,3,'#b88264');b(9,15,2,3,'#b88264')
 b(3,18,6,2,'#4c5360');b(3,20,2,6,'#364951');b(7,20,2,6,'#3c4e55');b(2,25,3,2,'#273c43');b(7,25,4,2,'#273c43')
def tile_roof(x,y,w,h,night=True):
 cols=['#514a55','#665c61','#7e6767','#8d716c'] if night else ['#525f65','#657578','#7b8580','#8a9186']
 poly([(x+7,y),(x+w-6,y),(x+w+5,y+h),(x-6,y+h)],cols[0])
 for yy in range(1,h-1,3):
  shift=yy*.43;xx=x+8-int(shift)
  while xx<x+w-6+int(shift):
   box(xx,y+yy,7,2,rng.choice(cols[1:3]));box(xx,y+yy,5,1,cols[3] if rng.random()<.43 else cols[2]);xx+=8
 box(x-6,y+h-1,w+12,3,'#473f45');box(x-1,y+h+2,w+3,2,'#735c59')
def pole(x,top,ground):
 box(x,top,4,ground-top,'#493e47');box(x+2,top+2,1,ground-top-2,'#705959')
 box(x-13,top+8,29,2,'#48414a')
 for i in [-9,-1,10]:box(x+i,top+5,2,4,'#736268');box(x+i-1,top+5,4,1,'#9c8880')
def wire(x1,y1,x2,y2,sag,col):
 pts=[]
 for i in range(61):
  q=i/60;pts.append((int(x1+(x2-x1)*q),int(y1+(y2-y1)*q+4*q*(1-q)*sag)))
 line(pts,col)
def titleart():
 global im,d
 im=Image.new('RGB',(560,320));d=ImageDraw.Draw(im)
 for y in range(320):
  if y<110:c=mix('#526176','#d99680',y/109)
  elif y<179:c=mix('#d99680','#e6b387',(y-110)/69)
  else:c='#718485'
  box(0,y,560,1,c)
 for _ in range(45):
  x=rng.randint(-15,575);y=rng.randint(12,86);w=rng.randint(8,35)
  box(x,y,w,1,mix('#9d8b94','#b39796',rng.random()));box(x+3,y-1,w//2,1,'#9d8c94')
 ell(407,45,39,39,'#edb58e');box(400,66,45,1,'#d49d88')
 farblocks(-3,133,35,['#8b8291','#948795'],['#b89b92','#ac9494'])
 farblocks(-12,148,35,['#71788b','#737f8e'],['#b19889','#baa188','#8e8a93'])
 poly([(-10,164),(32,147),(65,154),(108,154),(141,149),(190,153),(251,146),(330,145),(372,161),(570,153),(560,176),(-4,178)],'#526a78')
 box(0,165,560,57,'#74868a')
 for j in range(820):
  x=rng.randrange(557); y=rng.randrange(167,222); w=rng.randrange(1,11)
  box(x,y,w,1,rng.choice(['#82918e','#73868a','#657d83','#9e9a89','#98a095']))
 # Low river wall, masonry, and old bridge crossing to the lit neighborhood.
 poly([(-3,218),(218,185),(351,190),(560,211),(560,320),(0,320)],'#414d58')
 poly([(0,214),(220,182),(350,187),(560,207),(560,212),(351,193),(216,188),(0,222)],'#a39b89')
 for x in range(0,228,20):
  yy=214-int(x*.144);box(x,yy-10,2,11,'#667a79');box(x,yy-11,3,2,'#b3aa91')
 line([(0,205),(222,173)],'#6a7a79',1)
 # Near 3/4 storefront complex: warm cream facade and a shaded right-side wall.
 poly([(323,104),(465,88),(528,113),(528,222),(324,234)],'#66565b')
 poly([(325,104),(461,88),(461,220),(325,235)],'#b2876f');poly([(461,88),(526,113),(526,222),(461,220)],'#8d7167')
 for yy in range(107,163,5):
  for xx in range(331+(yy%3),459,11):
   if rng.random()<.27:box(xx,yy,3,1,'#c0977c')
 for xx in [332,355,381,409,436]:
  yy=113-int((xx-332)*.10);box(xx,yy,17,25,'#785f5b');box(xx+1,yy+1,15,21,'#5a6a6a')
  box(xx+2,yy+3,6,15,'#78807a');box(xx+5,yy+1,1,19,'#b3997c');box(xx+1,yy+13,16,1,'#5a5c58')
  box(xx-1,yy+24,19,2,'#8c7062')
 for j,(xx,yy) in enumerate([(476,119),(500,128)]):
  box(xx,yy,14,20,'#645d5b');box(xx+2,yy+2,10,16,'#929284');box(xx+5,yy,2,20,'#655e5c')
 # stepping and texture on pitched tiles
 tile_roof(320,81,149,22);poly([(467,81),(530,108),(535,125),(472,102)],'#5a515b')
 for i in range(9):line([(472+i*6,87+i*2),(479+i*6,103+i*2)],'#766263')
 box(400,65,10,19,'#847171');box(398,65,14,3,'#a1877b');box(448,61,2,22,'#655c63');box(440,63,18,1,'#70646c')
 # Illuminated shop lintel, noodle window & counter.
 poly([(318,150),(467,137),(470,160),(319,175)],'#51484a');poly([(322,151),(463,140),(465,157),(323,169)],'#dfb37b')
 for yv in range(154,160):box(326,yv,32,1,'#e6be87')
 # Lettering is typeset on this blank lintel at the screen's native resolution.
 for j in range(17):
  xx=318+j*9; yy=169-int(j*.73)
  poly([(xx,yy),(xx+9,yy-1),(xx+5,yy+12),(xx-4,yy+13)],'#9d5045' if j%2==0 else '#c98463')
  box(xx-4,yy+12,9,3,'#733f40' if j%2==0 else '#9a6052')
 poly([(321,187),(457,172),(458,218),(324,234)],'#705046')
 for i in range(6):
  xx=327+i*21; yy=185-int(i*2.1); hh=32
  box(xx,yy,16,hh,'#ce895d');box(xx+1,yy+2,14,hh-7,'#e3b77b');box(xx+3,yy+3,9,12,'#eac88c')
  box(xx+4,yy+13,5,9,'#b78560');box(xx+10,yy+7,3,15,'#c59a69');box(xx+1,yy+25,15,2,'#835d49');box(xx,yy+30,17,2,'#5a4945')
 # Wall AC grille and dangling tubing.
 box(476,156,22,14,'#6c6c65');box(477,157,20,11,'#a6a290')
 for yy in range(159,167,2):box(480,yy,12,1,'#747c72')
 line([(497,164),(503,165),(503,184),(512,184)],'#726d65',2)
 for j,x in enumerate([339,435]):
  y=173-j*9;line([(x,y-2),(x,y+3)],'#6e5148');ell(x-4,y+2,9,11,'#9c5746');box(x-2,y+4,5,7,'#e09a62');box(x-1,y+13,3,4,'#b67c4f')
 # Road plane and tram-like curb. No live controls in the art.
 poly([(0,276),(289,234),(562,203),(560,320),(0,320)],'#657579')
 poly([(0,273),(289,230),(560,199),(560,204),(289,237),(0,280)],'#a79a86')
 for j in range(200):
  x=rng.randrange(560);y=rng.randrange(237,320)
  if y>275-.14*x:box(x,y,rng.randint(1,5),1,rng.choice(['#6e7c7b','#637478','#798280']))
 for x in range(-20,570,67):
  yy=302-int(x*.12);poly([(x,yy),(x+27,yy-3),(x+28,yy-2),(x,yy+1)],'#b6aa8d')
 # Worktop with stacked bowls, stools and kitchen figures.
 pc(399,189,'#6c6562',False,.93);pc(444,187,'#a8967c',False,.87)
 for xx,yy in [(355,212),(419,205)]:
  ell(xx,yy,12,3,'#f0d49b');box(xx+3,yy+2,7,2,'#ad906d')
 tree(507,120,1.7);tree(298,168,1.12);pole(284,28,228)
 wire(-10,43,284,33,24,'#524f59');wire(284,33,564,10,26,'#5e555a')
 wire(-5,46,284,36,25,'#656167');wire(284,42,562,17,22,'#666064')
 # Foreground balcony silhouettes frame the scene: left is intentionally quiet.
 tree(-24,145,2.1);poly([(0,279),(70,265),(70,270),(0,286)],'#33474e')
 for x in [4,38,71]:box(x,255-int(x*.14),3,53,'#394a4f')
 line([(0,258),(82,244)],'#4b5a59',3);line([(0,276),(80,263)],'#405254',2)
 # A measured dusk wash keeps native title text legible at left.
 pix=im.load()
 for yy in range(320):
  for xx in range(560):
   f=max(0,min(1,(350-xx)/330));v=.47*f+.18*f*(yy/319)
   if v:pix[xx,yy]=mix(pix[xx,yy],'#192e3e',v)
 im.save(out/'riverside.png',optimize=True)
titleart()
