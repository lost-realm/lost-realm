import struct,base64,json,sys,gzip
d=open(sys.argv[1],'rb').read(); n=struct.unpack_from('<I',d)[0]; out=sys.argv[2]; o=4+32*n; P=[]; files={}; cur=0; sz=0
for i in range(n):
    k,x,y,z,X,Y,Z,s=struct.unpack_from('<8i',d,4+32*i); b=d[o:o+s]; o+=s
    if sz and sz+s>380000: cur+=1; sz=0
    f=f'js/world/{cur:02d}.js'; files.setdefault(f,[]).append(f'WORLD_PART[{i}]="{base64.b64encode(b).decode()}";'); sz+=s; P.append([k,x,y,X,Y,Z,s,f])
import os; os.makedirs(out+'/js/world',exist_ok=True)
for f,t in files.items(): open(out+'/'+f,'w').write('\n'.join(t))
open(out+'/js/world-parts.js','w').write('window.WORLD_PART=[];window.WORLD_PARTS='+json.dumps({'parts':P},separators=(',',':'))+';')
open(out+'/js/world-nav.js','w').write('window.WORLD_NAV="'+base64.b64encode(gzip.compress(open('nav.dat','rb').read(),9)).decode()+'";')
print(len(files),'files',sum(len(''.join(t)) for t in files.values())>>10,'K')
