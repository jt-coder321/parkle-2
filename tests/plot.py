import json,sys,math
from PIL import Image,ImageDraw
out=json.load(open(sys.argv[1]));sel=sys.argv[3] if len(sys.argv)>3 else None
im=Image.new('RGB',(412*2,915*2),'white');d=ImageDraw.Draw(im)
cols=[(220,40,40),(30,120,220),(20,160,80),(200,120,0),(140,60,200),(0,150,150)]
for n,o in enumerate(out):
  if sel and str(o['lv'])!=sel: continue
  c=cols[n%len(cols)];tr=o['tr']
  for i in range(1,len(tr)):d.line([(tr[i-1][0]*2,tr[i-1][1]*2),(tr[i][0]*2,tr[i][1]*2)],fill=c,width=2)
  for i in range(0,len(tr),4):
    x,y,h,s=tr[i];L=9 if s!='leave' else 7
    d.line([(x*2,y*2),(x*2+math.cos(h)*L*2,y*2+math.sin(h)*L*2)],fill=(0,0,0),width=1)
im.save(sys.argv[2])
