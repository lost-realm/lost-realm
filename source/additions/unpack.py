from img import *
R="../../js/"
for k in 'l','s':
    t=open(R+f'layers-{k}.js').read(); L=json.loads(t[t.index('{'):t.rindex('}')+1])
    for n,v in L.items():
        p=f'ship_{k}_{n}.webp'; open(p,'wb').write(base64.b64decode(v)); a=rd(p); print(k,n,a.shape,len(v)*3//4)
