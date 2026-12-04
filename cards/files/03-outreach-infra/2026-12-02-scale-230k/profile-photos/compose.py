from PIL import Image, ImageDraw, ImageFilter
import numpy as np, json, sys
crown=Image.open(__import__('os').path.join(__import__('os').path.dirname(__file__),'crown.png')).convert('RGBA'); meta=json.load(open(__import__('os').path.join(__import__('os').path.dirname(__file__),'crown.json')))
def backdrop(raw,W):
    top=np.array([58,26,120.]); bot=np.array([24,12,56.])
    yy=np.linspace(0,1,W)[:,None,None]; xx=np.linspace(-1,1,W)[None,:,None]
    g=top*(1-yy)+bot*yy
    vig=1-0.20*(xx**2)
    glow=1+0.14*np.exp(-((xx)**2+(yy-0.42)**2)/0.12)
    img=np.clip(g*vig*glow,0,255).astype('uint8'); return Image.fromarray(np.broadcast_to(img,(W,W,3)).copy(),'RGB')
def compose(raw,cut,out_path,size=640,scale=0.70):
    W=raw.size[0]
    bb=cut.getbbox(); person=cut.crop(bb)
    s=W*scale/max(person.size[0]*0.95,1); s=min(s,W*0.74/person.size[1]) if person.size[1]*s>W*0.74 else s
    person=person.resize((int(person.size[0]*s),int(person.size[1]*s)),Image.LANCZOS)
    px=(W-person.size[0])//2; py=W-person.size[1]
    A=np.array(person.split()[3])>40; rows=np.where(A.any(1))[0]; top=rows.min()
    cols=np.where(A[top:top+int(person.size[1]*0.10)].any(0))[0]; cx=px+(cols.min()+cols.max())/2; head_top=py+top
    plate=backdrop(raw,W).convert('RGBA')
    w=int(W*0.96); c=crown.resize((w,int(w*crown.size[1]/crown.size[0])),Image.LANCZOS)
    ox=int(cx-meta['root_x']*w); oy=int(head_top+W*0.05-meta['root_y']*c.size[1])
    plate.alpha_composite(c,(ox,max(oy,int(W*0.02))))
    plate.alpha_composite(person,(px,py))
    plate.convert('RGB').resize((size,size),Image.LANCZOS).save(out_path,quality=92)
if __name__=='__main__':
    compose(Image.open(sys.argv[1]).convert('RGB'),Image.open(sys.argv[2]).convert('RGBA'),sys.argv[3])
