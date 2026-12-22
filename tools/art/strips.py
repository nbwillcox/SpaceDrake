import sys
from PIL import Image, ImageDraw
out,w,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); T=[]
for i in sys.argv[4:]:
    try: im=Image.open('sheet/%s.png'%i).convert('RGB')
    except Exception: continue
    im=im.resize((w,int(im.height*w/im.width)),Image.LANCZOS); ImageDraw.Draw(im).text((4,2),i,fill=(200,0,0)); T.append(im)
h=max(t.height for t in T)+3; R=(len(T)+cols-1)//cols; S=Image.new('RGB',(cols*(w+3),R*h))
for k,t in enumerate(T): S.paste(t,((k%cols)*(w+3),(k//cols)*h))
S.save(out,quality=86); print(S.size)
