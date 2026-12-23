from PIL import Image, ImageDraw, ImageFilter
import numpy as np
im=Image.open('/home/user/Sapinhos-sapecas/public/assets/aistudio/153103_049e06f5.jpg').convert('RGB')
f=im.copy()
for p in [(0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)]:
    ImageDraw.floodfill(f,p,(255,0,255),thresh=60)
a=np.array(f); mask=~((a[...,0]==255)&(a[...,1]==0)&(a[...,2]==255))
m=Image.fromarray((mask*255).astype('uint8')).filter(ImageFilter.MinFilter(5))
bb=m.getbbox(); print(im.size,bb)
im=im.crop(bb); m=m.crop(bb)
pal=[0x1a1020,0xffffff,0xe8f0d8,0xb8ea5a,0x9adf5e,0x7bc96b,0x5cb072,0x3a9a6a,0xf4ee50,0xffd21c,0xffc400,0xc99a1a,0x9a6a10,0xff9a10,0xff7a0c,0xff4a08,0xe03018,0xd02020,0xff5a4a,0xc02a30,0x8a2430,0x6a1828,0x9ad4e8,0x5a4020,0xffa840]
P=np.array([[c>>16,c>>8&255,c&255] for c in pal],float)
for W in (264,):
    H=round(im.height*W/im.width)
    s=np.array(im.resize((W,H),Image.BOX)).astype(float); al=np.array(m.resize((W,H),Image.BOX))
    # realce
    b=np.array(im.resize((W,H),Image.LANCZOS)).astype(float); s=np.clip(b*1.0,0,255)
    d=((s[:,:,None,:]-P)**2*np.array([.6,1.,.5])).sum(-1); q=P[d.argmin(-1)].astype('uint8')
    out=np.dstack([q,((al>128)*255).astype('uint8')]); o=Image.fromarray(out,'RGBA'); o.save(f'logo{W}.png')
    bg=Image.new('RGBA',(W+20,H+20),(20,50,60,255)); bg.alpha_composite(o,(10,10)); bg.resize((bg.width*4,bg.height*4),0).save('logo_prev.png'); print(W,H)
