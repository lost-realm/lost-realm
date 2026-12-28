# wanderer.bin + path.js -> js/wanderer-data.js (one file, loaded after the first picture)
import gzip,base64,sys
b=gzip.compress(open('wanderer.bin','rb').read(),9,mtime=0); p=open('path.js').read().strip()
open(sys.argv[1],'w').write(p+'\nwindow.WANDER_MODEL="'+base64.b64encode(b).decode()+'";\n'); print(len(b))
