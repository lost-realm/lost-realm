#include <ctime>
#include "../world.h"
#include "secret.h"
struct v3{float x,y,z;}; static v3 operator+(v3 a,v3 b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static v3 operator*(v3 a,float k){return{a.x*k,a.y*k,a.z*k};}static v3 operator*(v3 a,v3 b){return{a.x*b.x,a.y*b.y,a.z*b.z};}static float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}static v3 nrm(v3 a){return a*(1/sqrtf(dot(a,a)));}
static u8*B;const int BS=8,BX=NX/8,BY=NY/8,BZ=NZ/8; struct Hit{int x,y,z;u8 m;int ax;float t;};
struct Rng{uint32_t s;float f(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216.f);}};
// steps through blocks, skipping empty groups of 8; pass = materials the ray ignores
static bool trace(v3 o,v3 d,float tmax,uint32_t pass,Hit&h){float t0=0,t1=tmax;float O3[3]={o.x,o.y,o.z},D[3]={d.x,d.y,d.z},N[3]={NX,NY,NZ};for(int i=0;i<3;i++){if(fabsf(D[i])<1e-6f)D[i]=1e-6f;float a=(0-O3[i])/D[i],b=(N[i]-O3[i])/D[i];if(a>b)std::swap(a,b);t0=max(t0,a);t1=min(t1,b);}if(t0>=t1)return false;
 float iv[3]={1/D[0],1/D[1],1/D[2]};int st[3]={D[0]>0?1:-1,D[1]>0?1:-1,D[2]>0?1:-1};float t=t0+1e-3f;int ax=2;
 int guard=0,la[3];for(int i=0;i<3;i++)la[i]=st[i]>0?-1:N[i]+9;while(t<t1){if(++guard>4000){static std::atomic<int> n(0);if(n++<8)fprintf(stderr,"stuck t %g t1 %g o %g %g %g d %g %g %g\n",t,t1,O3[0],O3[1],O3[2],D[0],D[1],D[2]);return false;}float p[3]={O3[0]+D[0]*t,O3[1]+D[1]*t,O3[2]+D[2]*t};int c[3]={(int)p[0],(int)p[1],(int)p[2]};for(int i=0;i<3;i++){c[i]=st[i]>0?max(c[i],la[i]):min(c[i],la[i]);if(c[i]<0&&st[i]<0)return false;if(c[i]>=N[i]&&st[i]>0)return false;}if((unsigned)c[0]>=NX||(unsigned)c[1]>=NY||(unsigned)c[2]>=NZ){t+=.02f;if(p[0]<-1||p[1]<-1||p[2]<-1)return false;continue;}
  int b[3]={c[0]>>3,c[1]>>3,c[2]>>3};float te=1e9;int ea=0;for(int i=0;i<3;i++){float q=((b[i]+(st[i]>0))*8-O3[i])*iv[i];if(q<te){te=q;ea=i;}}
  if(!B[(b[0]*BY+b[1])*BZ+b[2]]){t=max(te,t);ax=ea;la[0]=c[0];la[1]=c[1];la[2]=c[2];la[ea]=st[ea]>0?(b[ea]+1)*8:b[ea]*8-1;continue;}
  float tm[3],td[3];for(int i=0;i<3;i++){tm[i]=((c[i]+(st[i]>0))-O3[i])*iv[i];td[i]=fabsf(iv[i]);}
  while(true){u8 m=G[I(c[0],c[1],c[2])];if(m&&!(pass>>m&1)){if(t>t1)return false;h={c[0],c[1],c[2],m,ax,t};return true;}int a=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);t=tm[a];ax=a;c[a]+=st[a];tm[a]+=td[a];if(t>=t1)return false;if((c[a]>>3)!=b[a]){la[0]=c[0];la[1]=c[1];la[2]=c[2];break;}}}
 return false;}
static v3 hex(int c){auto f=[](int v){return powf(v/255.f,2.2f);};return{f(c>>16&255),f(c>>8&255),f(c&255)};}
static v3 pal[32];
static v3 albedo(const Hit&h){float a=hf(h.x,h.y,h.z),b=hf(h.x>>1,h.y>>1,h.z>>1);v3 c=pal[h.m];float k=.78f+.44f*a;switch(h.m){
 case STONE:case PALE:{float s=fbm(h.x*.05f,h.y*.05f,h.z*.013f,3),w=fbm(h.x*.02f+9,h.y*.02f,h.z*.02f,2);v3 mint=hex(0x8fae9f),dark=hex(0x4f5349),rose=hex(0xb59a86);float damp=max(0.f,1-(h.z-(h.x-O>262||h.y-O>222?ZL:ZM))/26.f);if(h.z<ZM-2&&h.x-O<255&&h.y-O<215)damp=1;c=c*(1-max(0.f,w-.42f)*1.8f)+mint*(max(0.f,w-.42f)*1.8f);float d=min(.8f,max(0.f,s-.5f)*2.6f*(h.ax==2?.45f:1.f)+damp*.45f);c=c*(1-d)+dark*d;if(w<.36f){float q=(.36f-w)*2;c=c*(1-q)+rose*q;}int row=h.z/11;float bl=hf((h.x+h.y+(row&1)*13)/27,row,h.ax);k=(.88f+.2f*a)*(h.ax==2?1.f:.82f+.3f*bl);break;}
 case TILE:{float w=fbm(h.x*.04f,h.y*.04f,h.z*.04f,2);c=c*(.55f+w*.95f);if(b>.86f)c=c*.6f;if(b<.1f)c=c*1.3f;break;}
 case FLOOR:{float w=fbm(h.x*.05f,h.y*.05f,2,3);c=c*(.45f+w*1.1f);break;}
 case PAD:{float w=hf(h.x>>3,h.y>>3,4);c=w<.35f?hex(0x85552a):w<.6f?hex(0x6f6a34):w<.8f?hex(0x9c7434):hex(0x4b6038);break;}
 default:k=.62f+.76f*a*b+.3f*a;}
 return c*k;}
static v3 sunD=nrm({.42f,-.50f,.86f}); static const v3 skyC={.62f,.80f,.92f}; static const v3 sunC={3.1f,2.75f,2.15f};
static v3 sky(v3 d){float u=max(0.f,d.z);return skyC*(.55f+.55f*u);}
static v3 cosine(int ax,int sg,Rng&r){float a=r.f()*6.28318f,q=r.f(),s=sqrtf(q),z=sqrtf(1-q),x=cosf(a)*s,y=sinf(a)*s;return ax==2?v3{x,y,z*sg}:ax==0?v3{z*sg,x,y}:v3{x,z*sg,y};}
struct Lit{v3 amb,sun,lamp;};
static float vis(v3 p,v3 d,float tm,Rng&r){Hit h;const uint32_t P=1u<<WATER|1u<<LAMP|1u<<FALL;if(!trace(p,d,tm,P,h))return 1;if((h.m>=GOLD&&h.m<=OLIVE)&&r.f()<.28f){Hit g;return trace(p+d*(h.t+2.5f),d,tm-h.t,P,g)?0:.85f;}return 0;}
static v3 jit(v3 d,float k,Rng&r){return nrm({d.x+(r.f()-.5f)*k,d.y+(r.f()-.5f)*k,d.z+(r.f()-.5f)*k});}
// light arriving at a face: open sky, sun with one bounce, lanterns
static Lit light(v3 p,int ax,int sg,u8 m,Rng&r,bool full){Lit L{{0,0,0},{0,0,0},{0,0,0}};bool leaf=m>=GOLD&&m<=OLIVE;v3 n=ax==2?v3{0,0,(float)sg}:ax==0?v3{(float)sg,0,0}:v3{0,(float)sg,0};float c=dot(n,sunD);if(leaf)c=.30f+.45f*max(0.f,c)+.12f;if(c>0)L.sun=sunC*(c*vis(p,jit(sunD,.03f,r),1e4,r));
 v3 d=cosine(ax,sg,r);Hit h;if(!trace(p,d,1e4,1u<<LAMP|1u<<FALL,h))L.amb=sky(d);else{v3 q=p+d*(h.t-.02f);int s=(h.ax==2?d.z:h.ax==0?d.x:d.y)>0?-1:1;v3 al=h.m==WATER?v3{.05f,.12f,.11f}:albedo(h);v3 nn=h.ax==2?v3{0,0,(float)s}:h.ax==0?v3{(float)s,0,0}:v3{0,(float)s,0};float cc=dot(nn,sunD);if(h.m>=GOLD&&h.m<=OLIVE)cc=max(cc,.3f);if(cc>0)L.sun=L.sun+al*sunC*(cc*vis(q,sunD,1e4,r));v3 d2=cosine(h.ax,s,r);Hit g;if(!trace(q,d2,1e4,1u<<LAMP|1u<<FALL,g))L.amb=al*sky(d2);else L.amb=al*skyC*.10f;}
 if(full){float tot=0;static thread_local float w[64];int k=lamps.size();for(int i=0;i<k;i++){float dx=lamps[i].x-p.x,dy=lamps[i].y-p.y,dz=lamps[i].z-p.z;w[i]=lamps[i].p/(dx*dx+dy*dy+dz*dz+60);tot+=w[i];}float u=r.f()*tot;int i=0;while(i<k-1&&(u-=w[i])>0)i++;v3 l={lamps[i].x+(r.f()-.5f)*4-p.x,lamps[i].y+(r.f()-.5f)*4-p.y,lamps[i].z+(r.f()-.5f)*3-p.z};float D=sqrtf(dot(l,l));l=l*(1/D);float cl=dot(n,l);if(leaf)cl=.3f+.4f*max(0.f,cl);if(cl>0){Hit g;if(!trace(p,l,D-3,1u<<WATER|1u<<LAMP|1u<<FALL,g)){float e=lamps[i].p*900/(D*D+60)*(tot/w[i])*1.f;L.lamp=v3{1.f,.52f,.20f}*(cl*e*.35f);}}}
 return L;}
int main(int c,char**v){int W=atoi(v[1]),H=atoi(v[2]),SP=atoi(v[3]);std::string out=v[4];float S=4.f*W/3200;if(c>5)S*=atof(v[5]);float ox=c>6?atof(v[6]):0,oy=c>7?atof(v[7]):0;
 pal[STONE]=hex(0xa9ac98);pal[PALE]=hex(0xd8d2b8);pal[TILE]=hex(0x8a5a45);pal[SOIL]=hex(0x3a2c1c);pal[GOLD]=hex(0xa8652a);pal[RED]=hex(0xb0401f);pal[BROWN]=hex(0x7a4a24);pal[OLIVE]=hex(0x5c5228);pal[TRUNK]=hex(0x4a382a);pal[FLOOR]=hex(0x6f7a5c);pal[FLOWER]=hex(0xf0c4c0);pal[LAMP]=hex(0xe8dcc0);pal[WOOD]=hex(0x3c2a20);pal[FALL]=hex(0xeaf4f0);
 G=(u8*)malloc((size_t)NX*NY*NZ);FILE*wf=fopen("/tmp/world.bin","rb");lamps.clear();if(wf){size_t k=0;if(!fread(G,(size_t)NX*NY*NZ,1,wf)||!fread(&k,8,1,wf))return 1;lamps.resize(k);if(!fread(lamps.data(),sizeof(Lamp),k,wf))return 1;fclose(wf);}else{free(G);build();nature();wf=fopen("/tmp/world.bin","wb");size_t k=lamps.size();fwrite(G,(size_t)NX*NY*NZ,1,wf);fwrite(&k,8,1,wf);fwrite(lamps.data(),sizeof(Lamp),k,wf);fclose(wf);}passage();B=(u8*)calloc(BX*BY*BZ,1);parx(0,NX,[&](int x){for(int y=0;y<NY;y++)for(int z=0;z<NZ;z++)if(G[I(x,y,z)])B[((x>>3)*BY+(y>>3))*BZ+(z>>3)]=1;});fprintf(stderr,"built %.1f\n",clock()/1e6);
 float E=36*M_PI/180,ca=cosf(E)*M_SQRT1_2,sa=sinf(E);v3 D={ca,ca,sa},R={-(float)M_SQRT1_2,(float)M_SQRT1_2,0},U={-sa*(float)M_SQRT1_2,-sa*(float)M_SQRT1_2,cosf(E)},C={O+0.f,O+0.f,104};
 vector<float> A(W*H*3),Su(W*H*3),La(W*H*3),Re(W*H*3);vector<u8> M(W*H*3);std::atomic<int> done(0);
 parx(0,H,[&](int py){Rng r{(uint32_t)py*7919u+13u};if(py<120||py>=600)return;for(int px=1240;px<1720;px++){v3 a{0,0,0},s{0,0,0},l{0,0,0},re{0,0,0};int kinds[5]={0,0,0,0,0};float hz=0,dep=0;for(int i=0;i<SP;i++){float jx=r.f(),jy=r.f();v3 o=C+R*((px+jx-W*.5f)/S+ox)+U*((H*.5f-py-jy)/S-oy)+D*900;v3 d=D*-1.f;Hit h;v3 thr{1,1,1};if(!trace(o,d,4000,0,h))continue;
   bool wet=false;if(h.m==FALL){kinds[3]++;hz+=h.z;v3 q=o+d*(h.t-.02f);Lit L=light(q,2,1,FALL,r,true);v3 al{.60f,.72f,.71f};a=a+al*L.amb;s=s+al*L.sun*.38f;l=l+al*L.lamp;continue;}
   if(h.m==WATER){wet=true;kinds[1]++;hz+=h.z;v3 q=o+d*(h.t-.02f);v3 rd=h.ax==2?v3{d.x,d.y,-d.z}:d;Hit g;if(h.ax==2){if(!trace(q,rd,1e4,0,g))re=re+sky(rd);else{v3 p2=q+rd*(g.t-.02f);int sg=(g.ax==2?rd.z:g.ax==0?rd.x:rd.y)>0?-1:1;Lit L=light(p2,g.ax,sg,g.m,r,false);re=re+albedo(g)*(L.amb+L.sun);}}
     v3 f=nrm({d.x*.75f,d.y*.75f,d.z*1.1f});v3 q2=q+d*.05f;if(!trace(q2,f,1e4,1u<<WATER,g))continue;float D2=g.t;dep+=D2;thr={expf(-D2*.060f),expf(-D2*.020f),expf(-D2*.024f)};v3 scat{.010f,.050f,.046f};float sc=1-expf(-D2*.045f);v3 p2=q2+f*(g.t-.02f);int sg=(g.ax==2?f.z:g.ax==0?f.x:f.y)>0?-1:1;Lit L=light(p2,g.ax,sg,g.m,r,true);v3 al=albedo(g)*thr;a=a+al*L.amb+scat*(sc*1.2f);s=s+al*L.sun+scat*(sc*vis(q,sunD,1e4,r)*2.2f);l=l+al*L.lamp;continue;}
   int sg=1;v3 q=o+d*(h.t-.02f);if(h.m==LAMP){l=l+v3{6,3.4f,1.5f};}bool leaf=h.m>=GOLD&&h.m<=OLIVE;if(leaf)kinds[2]++;else if(h.m==PAD||h.m==FLOWER)kinds[4]++;else kinds[0]++;hz+=h.z;Lit L=light(q,h.ax,sg,h.m,r,true);v3 al=albedo(h);a=a+al*L.amb;s=s+al*L.sun;l=l+al*L.lamp;}
   float k=1.f/SP;size_t i=((size_t)py*W+px)*3;A[i]=a.x*k;A[i+1]=a.y*k;A[i+2]=a.z*k;Su[i]=s.x*k;Su[i+1]=s.y*k;Su[i+2]=s.z*k;La[i]=l.x*k;La[i+1]=l.y*k;La[i+2]=l.z*k;float w=max(1,kinds[1]);Re[i]=re.x/w;Re[i+1]=re.y/w;Re[i+2]=re.z/w;
   M[i]=255*(kinds[1]*k);M[i+1]=min(255.f,hz*k*255/NZ);M[i+2]=kinds[3]*2>SP?40+215*kinds[3]*k*0+215:kinds[2]*2>SP?128:0;}
   if(++done%(H/10)==0)fprintf(stderr,"%d%%\n",done*100/H);});
 auto save=[&](const char*n,vector<float>&f,float sc){FILE*F=fopen((out+n+".ppm").c_str(),"wb");fprintf(F,"P6 %d %d 255\n",W,H);vector<u8>b(f.size());double hi=0;for(size_t i=0;i<f.size();i++){float q=sqrtf(max(0.f,f[i]/sc));if(q>1)hi++;b[i]=min(255.f,q*255+.5f);}fwrite(b.data(),1,b.size(),F);fclose(F);fprintf(stderr,"%s clipped %.3f%%\n",n,hi*100/f.size());};
 save("amb",A,1);save("sun",Su,2.5f);save("lamp",La,4);save("refl",Re,2);FILE*F=fopen((out+"mask.ppm").c_str(),"wb");fprintf(F,"P6 %d %d 255\n",W,H);fwrite(M.data(),1,M.size(),F);fclose(F);
 // a quick day picture to judge the place
 vector<u8> P(W*H*3);for(size_t i=0;i<P.size();i+=3)for(int k=0;k<3;k++){float w=M[i]/255.f*.35f;float q=(A[i+k]+Su[i+k])*(1-w)+Re[i+k]*w*.8f;q*=.72f;q=(q*(2.51f*q+.03f))/(q*(2.43f*q+.59f)+.14f);P[i+k]=255*powf(min(1.f,q),1/2.2f);}F=fopen((out+"day.ppm").c_str(),"wb");fprintf(F,"P6 %d %d 255\n",W,H);fwrite(P.data(),1,P.size(),F);fclose(F);}
