# the doorway: a small window of the new rendering, eased into the picture the page already has -> js/passage-data.js
import sys,json
from img import *
X,Y,W,H=1240,120,480,480; out=sys.argv[1]
def crop(a,k): return a[Y//k:(Y+H)//k,X//k:(X+W)//k]
def feather(w,h,f):
    x=np.minimum(np.arange(w)+.5,w-np.arange(w)-.5)/f; y=np.minimum(np.arange(h)+.5,h-np.arange(h)-.5)/f; m=np.clip(np.minimum(x[None],y[:,None]),0,1); return (m*m*(3-2*m))[:,:,None]
D={'at':[X,Y,W,H]}
import os
for n,k in (('amb',1),('sun',1),('lamp',2),('refl',4)):
    a=crop(rd('patch/%s.ppm'%n),1); a=resize(a,W//k,H//k) if k>1 else a; s=crop(rd('ship_l_%s.webp'%n)[:,:,:3],k); f=feather(W//k,H//k,60/k); r=a*f+s*(1-f); wr('patch/p_%s.webp'%n,r,88); D[n]=base64.b64encode(open('patch/p_%s.webp'%n,'rb').read()).decode()
    if n=='sun': wr('patch/cmp.png',np.concatenate([s,r],1))
m=crop(rd('patch/mask.ppm'),1); s=rd('ship_l_mask.webp')[:,:,:1]; h=s.shape[0]//3; ch=[]
for c in range(3):
    a=m[:,:,c:c+1]; a=a[::2,::2] if c==1 else resize(a,W//2,H//2); t=crop(s[h*c:h*(c+1)],2); f=(feather(W//2,H//2,8)>.5); ch.append(np.where(f,a,t))
wr('patch/p_mask.webp',np.repeat(np.concatenate(ch,0),3,2),92); D['mask']=base64.b64encode(open('patch/p_mask.webp','rb').read()).decode()
open(out,'w').write('window.PASSAGE='+json.dumps(D)+';'); print(os.path.getsize(out)>>10,'K')
