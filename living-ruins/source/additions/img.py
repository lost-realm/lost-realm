import numpy as np, OpenImageIO as o, json, base64, sys
def rd(p):
    i=o.ImageInput.open(p); s=i.spec(); a=i.read_image(0,0,0,s.nchannels,'uint8'); i.close(); return np.array(a).reshape(s.height,s.width,s.nchannels)
def wr(p,a,q=None):
    a=np.ascontiguousarray(np.clip(a,0,255).astype(np.uint8)); s=o.ImageSpec(a.shape[1],a.shape[0],a.shape[2],'uint8')
    if q: s.attribute('Compression','webp:%d'%q)
    f=o.ImageOutput.create(p); assert f.open(p,s),f.geterror(); f.write_image(a); f.close()
def resize(a,w,h,filt='lanczos3'):
    b=o.ImageBuf(np.ascontiguousarray(a)); r=o.ImageBufAlgo.resize(b,filt,0,o.ROI(0,w,0,h,0,1,0,a.shape[2])); return np.array(r.get_pixels('uint8')).reshape(h,w,-1)
