# the room behind the water: render layers + the light along its walk -> js/chamber-data.js
import sys,json,os; sys.path.insert(0,'..')
from img import *
d,W,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]; H=W*3//4
def raw(n): return np.fromfile(d+n+'.raw',np.float32).reshape(H,W,3)
def half(a,k): return a.reshape(H//k,k,W//k,k,-1).mean((1,3))
D={}; size={}
def put(n,a,sc,q,k=1):
    a=half(a,k) if k>1 else a; print(n,'clipped %.3f%%'%(100*(a>sc).mean())); wr(d+n+'.webp',255*np.sqrt(np.clip(a/sc,0,1))+.5,q); b=open(d+n+'.webp','rb').read(); size[n]=len(b)>>10; D[n]=base64.b64encode(b).decode()
put('amb',raw('amb'),.25,84); put('sun',raw('sun'),2.5,86); put('bou',raw('bou'),.4,82,2); put('ra',raw('ra'),.12,80,2); put('rs',raw('rs'),2.,82,2); put('beam',raw('beam'),1.,80,4)
M=np.fromfile(d+'mask.raw',np.uint8).reshape(H,W,4); m=M[::2,::2].copy(); m[:,:,0]=half(M[:,:,:1].astype(np.float32),2)[:,:,0]
# where no sun ever falls there is no arrival time; fill those gaps from around them so the edge of the light stays clean
def fill(v,w):
    if min(v.shape)<4: return np.where(w>0,v/np.maximum(w,1e-6),float((v.sum()+1e-6)/(w.sum()+1e-6)))
    a,b=v.shape; P=np.pad(v,((0,a%2),(0,b%2))); Q=np.pad(w,((0,a%2),(0,b%2))); d=lambda q:q.reshape(q.shape[0]//2,2,q.shape[1]//2,2).sum((1,3))
    lo=fill(d(P),d(Q)); up=np.repeat(np.repeat(lo,2,0),2,1)[:a,:b]; k=np.minimum(w,1); return np.where(w>1e-6,v/np.maximum(w,1e-6),0)*k+up*(1-k)
for c in(2,3):
    w=(m[:,:,c]<255).astype(np.float64); q=fill(m[:,:,c]*w,w)
    for _ in range(2): q=(np.roll(q,1,0)+np.roll(q,-1,0)+np.roll(q,1,1)+np.roll(q,-1,1)+2*q)/6
    m[:,:,c]=np.clip(q+.5,0,255)
wr(d+'mask.webp',np.repeat(np.concatenate([m[:,:,c:c+1] for c in range(4)],0),3,2),90); b=open(d+'mask.webp','rb').read(); size['mask']=len(b)>>10; D['mask']=base64.b64encode(b).decode()
D['path']=json.load(open('room.js')); open(out,'w').write('window.CHAMBER='+json.dumps(D,separators=(',',':'))+';'); print(size,os.path.getsize(out)>>10,'K')
