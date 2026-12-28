// Turns the block world into what the browser needs: every block that can be seen, the light that reaches it, and where one can walk.
#define main render_main
#include "render.cpp"
#undef main
#include "secret.h"
#include <string>
static bool leafy(u8 m){return m>=GOLD&&m<=OLIVE;}
static bool solid(u8 m){return m!=AIR&&m!=WATER&&m!=FALL;}
const int DI[6][3]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};
/* binary arithmetic coder, two learning speeds */
struct Enc{vector<u8>o;uint64_t low=0;uint32_t rng=0xFFFFFFFFu;u8 cache=0;uint64_t cs=1;void sl(){if((uint32_t)low<0xFF000000u||(low>>32)){u8 c=cache;do{o.push_back(c+(u8)(low>>32));c=0xFF;}while(--cs);cache=(u8)(low>>24);}cs++;low=(low&0x00FFFFFF)<<8;}
 void bit(uint16_t*p,int b){uint32_t pr=(p[0]+p[1])>>5;pr=pr<1?1:pr>4094?4094:pr;uint32_t bd=(rng>>12)*pr;if(!b){rng=bd;p[0]+=(65535-p[0])>>4;p[1]+=(65535-p[1])>>7;}else{low+=bd;rng-=bd;p[0]-=p[0]>>4;p[1]-=p[1]>>7;}while(rng<(1u<<24)){rng<<=8;sl();}}
 void end(){for(int i=0;i<5;i++)sl();}};
struct Mod{vector<uint16_t>p;Mod(int n):p(n*2,32768){}uint16_t*at(int i){return &p[i*2];}};
static void tree(Enc&e,Mod&m,int base,int bits,int v){int n=1;for(int i=bits-1;i>=0;i--){int b=v>>i&1;e.bit(m.at(base+n),b);n=n*2+b;}}
/* a grid of kinds: 0 air, 255 hidden, else the block */
struct Vol{int X,Y,Z;vector<u8>v;u8&at(int x,int y,int z){return v[((size_t)x*Y+y)*Z+z];}};
struct LV{u8 s,b,l;};
static size_t szO,szM,szL;
template<class L> static vector<u8> encode(Vol&V,int ax,int ay,int az,L lightAt){Enc e;const int X=V.X,Y=V.Y,Z=V.Z;Mod br(27*4),oc(4096),mt(20*32*2+20*8),li(3*64*40);auto S=[&](int x,int y,int z){return x<0||y<0||z<0||z>=Z?0:V.at(x,y,z)!=0;};
 int bx=(X+7)/8,by=(Y+7)/8,bz=(Z+7)/8;vector<u8>bk(bx*by*bz);auto BK=[&](int a,int b,int c)->int{return a<0||b<0||c<0?0:bk[(a*by+b)*bz+c];};
 for(int a=0;a<bx;a++)for(int b=0;b<by;b++)for(int c=0;c<bz;c++){int n=0,t=0;for(int x=a*8;x<min(X,a*8+8);x++)for(int y=b*8;y<min(Y,b*8+8);y++)for(int z=c*8;z<min(Z,c*8+8);z++){t++;n+=V.at(x,y,z)!=0;}int k=n==0?0:n==t?1:2;int cx=BK(a-1,b,c)*9+BK(a,b-1,c)*3+BK(a,b,c-1);e.bit(br.at(cx*4),k!=0);if(k)e.bit(br.at(cx*4+1),k==2);bk[(a*by+b)*bz+c]=k;}
 for(int x=0;x<X;x++)for(int y=0;y<Y;y++)for(int c=0;c<bz;c++){if(BK(x>>3,y>>3,c)!=2)continue;for(int z=c*8;z<min(Z,c*8+8);z++){int cx=S(x-1,y,z)|S(x,y-1,z)<<1|S(x,y,z-1)<<2|S(x-1,y-1,z)<<3|S(x-1,y,z-1)<<4|S(x,y-1,z-1)<<5|S(x-1,y,z+1)<<6|S(x,y-1,z+1)<<7|S(x,y,z-2)<<8|S(x-2,y,z)<<9|S(x,y-2,z)<<10|(z+1<Z&&x>0&&y+1<Y&&S(x-1,y+1,z))<<11;e.bit(oc.at(cx),V.at(x,y,z)!=0);}}
 szO+=e.o.size();size_t q0=e.o.size();
 // kinds, only where a side shows
 auto open=[&](int x,int y,int z){return x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z&&V.at(x,y,z)==0;};vector<u8>K((size_t)X*Y*Z,0);auto k=[&](int x,int y,int z)->int{return x<0||y<0||z<0?0:K[((size_t)x*Y+y)*Z+z];};
 for(int x=0;x<X;x++)for(int y=0;y<Y;y++)for(int z=0;z<Z;z++){u8 m=V.at(x,y,z);if(!m)continue;bool ex=false;for(auto&d:DI)if(open(x+d[0],y+d[1],z+d[2])){ex=true;break;}if(!ex)continue;if(m==255)m=STONE;int a=k(x,y,z-1),b=k(x,y-1,z),c=k(x-1,y,z);if(!a)a=k(x-1,y,z-1);if(!b)b=k(x,y-1,z-1);if(!c)c=k(x-1,y-1,z);int g=a?a:b?b:c;int ag=(a&&a==b)+(a&&a==c)*2+(b&&b==c)*4;if(g){e.bit(mt.at(1280+g*8+ag),m==g);}if(!g||m!=g){int g2=b&&b!=g?b:c&&c!=g?c:0;tree(e,mt,g*32+(g2?640:0),5,m);}K[((size_t)x*Y+y)*Z+z]=m;}
 szM+=e.o.size()-q0;q0=e.o.size();
 // light, one value for every group of 4 blocks and side that shows
 int ox=ax>>2,oy=ay>>2,oz=az>>2,cx=((ax+X-1)>>2)-ox+1,cy=((ay+Y-1)>>2)-oy+1,cz=((az+Z-1)>>2)-oz+1;vector<u8>has((size_t)cx*cy*cz*6,0);for(int x=1;x<X-1;x++)for(int y=1;y<Y-1;y++)for(int z=0;z<Z;z++){if(!k(x,y,z))continue;for(int d=0;d<6;d++)if(open(x+DI[d][0],y+DI[d][1],z+DI[d][2]))has[((((size_t)((ax+x)>>2)-ox)*cy+((ay+y)>>2)-oy)*cz+((az+z)>>2)-oz)*6+d]=1;}
 vector<LV>lv(has.size());for(int d=0;d<6;d++)for(int a=0;a<cx;a++)for(int b=0;b<cy;b++)for(int c=0;c<cz;c++){size_t i=(((size_t)a*cy+b)*cz+c)*6+d;if(!has[i])continue;LV w=lightAt(a+ox,b+oy,c+oz,d);int n=0,s[3]={0,0,0};auto add=[&](bool ok,size_t j){if(ok&&has[j]){n++;s[0]+=lv[j].s;s[1]+=lv[j].b;s[2]+=lv[j].l;}};add(c>0,i-6);add(b>0,i-6*cz);add(a>0,i-(size_t)6*cz*cy);int v[3]={w.s,w.b,w.l};for(int t=0;t<3;t++){int pr=n?(s[t]+n/2)/n:(t==0?12:0);int r=v[t]-pr,zz=r>0?r*2-1:-r*2;int bs=(t*4+min(n,3))*128;/*exp golomb-like: zero, sign folded, unary to 6 then 6 bits*/int u=min(zz,20);for(int q=0;q<20;q++){e.bit(li.at(bs+q),q<u);if(q>=u)break;}if(zz>=20)tree(e,li,bs+32,6,min(63,zz-20));}lv[i]=w;}
 e.end();szL+=e.o.size()-q0;return e.o;}
static void u32(FILE*f,uint32_t v){fwrite(&v,4,1,f);}
static float luma(v3 c){return c.x*.3f+c.y*.55f+c.z*.15f;}
int main(){
 pal[STONE]=hex(0xa9ac98);pal[PALE]=hex(0xd8d2b8);pal[TILE]=hex(0x8a5a45);pal[SOIL]=hex(0x3a2c1c);pal[GOLD]=hex(0xa8652a);pal[RED]=hex(0xb0401f);pal[BROWN]=hex(0x7a4a24);pal[OLIVE]=hex(0x5c5228);pal[TRUNK]=hex(0x4a382a);pal[FLOOR]=hex(0x6f7a5c);pal[FLOWER]=hex(0xf0c4c0);pal[LAMP]=hex(0xe8dcc0);pal[WOOD]=hex(0x3c2a20);pal[FALL]=hex(0xeaf4f0);
 const size_t N=(size_t)NX*NY*NZ;G=(u8*)malloc(N);FILE*wf=fopen("/tmp/world.bin","rb");size_t k=0;fread(G,N,1,wf);fread(&k,8,1,wf);lamps.resize(k);fread(lamps.data(),sizeof(Lamp),k,wf);fclose(wf);passage();
 B=(u8*)calloc(BX*BY*BZ,1);parx(0,NX,[&](int x){for(int y=0;y<NY;y++)for(int z=0;z<NZ;z++)if(G[I(x,y,z)])B[((x>>3)*BY+(y>>3))*BZ+(z>>3)]=1;});
 // air that can be reached from outside
 vector<u8>K(N,255);{vector<uint32_t>q;q.reserve(1<<24);auto go=[&](size_t i){if(K[i]==255&&!solid(G[i])){K[i]=0;q.push_back(i);}};for(int x=0;x<NX;x++)for(int y=0;y<NY;y++)go(I(x,y,NZ-1));while(!q.empty()){size_t i=q.back();q.pop_back();int z=i%NZ,y=i/NZ%NY,x=i/NZ/NY;if(x)go(i-(size_t)NY*NZ);if(x<NX-1)go(i+(size_t)NY*NZ);if(y)go(i-NZ);if(y<NY-1)go(i+NZ);if(z)go(i-1);if(z<NZ-1)go(i+1);}}
 parx(0,NX,[&](int x){for(int y=0;y<NY;y++)for(int z=0;z<NZ;z++){size_t i=I(x,y,z);if(!solid(G[i])||K[i]==0)continue;for(auto&d:DI){int a=x+d[0],b=y+d[1],c=z+d[2];if(in(a,b,c)&&K[I(a,b,c)]==0){K[i]=G[i];break;}}}});
 fprintf(stderr,"seen %.1f\n",clock()/1e6);
 // the near part keeps every block; the woods around are kept at half size
 const int NX0=320,NX1=1024,NY0=320,NY1=1088;auto nearB=[&](int x,int y){return x>=NX0&&x<NX1&&y>=NY0&&y<NY1;};
 struct Cell{u8 n;uint32_t c;uint32_t f[16];};
 auto bakeCells=[&](int sh,int x0,int x1,int y0,int y1,int SP,vector<LV>&out,vector<int>&id){int s=1<<sh,cx=NX>>sh,cy=NY>>sh,cz=NZ>>sh;id.assign((size_t)cx*cy*cz*6,-1);vector<Cell>C;Rng r{77};for(int x=x0;x<x1;x++)for(int y=y0;y<y1;y++)for(int z=0;z<NZ;z++){size_t i=I(x,y,z);u8 m=K[i];if(m==0||m==255)continue;for(int d=0;d<6;d++){int a=x+DI[d][0],b=y+DI[d][1],c=z+DI[d][2];if(!in(a,b,c)||K[I(a,b,c)])continue;size_t j=(((size_t)(x>>sh)*cy+(y>>sh))*cz+(z>>sh))*6+d;if(id[j]<0){id[j]=C.size();C.push_back({0,0,{}});}Cell&q=C[id[j]];q.c++;if(q.n<16)q.f[q.n++]=i;else{uint32_t t=(uint32_t)(r.f()*q.c);if(t<16)q.f[t]=i;}}}
  vector<uint8_t>dir(C.size());for(size_t j=0;j<id.size();j++)if(id[j]>=0)dir[id[j]]=j%6;out.resize(C.size());(void)s;
  static const float AO[4]={.45f,.68f,.86f,1};parx(0,(C.size()+1023)/1024,[&](int blk){Rng r{(uint32_t)blk*7919u+13u};for(size_t q=(size_t)blk*1024;q<min(C.size(),(size_t)(blk+1)*1024);q++){Cell&c=C[q];int d=dir[q],ax=d>>1,sg=d&1?-1:1;float A=0,Bo=0,La=0,W=0;for(int t=0;t<SP;t++){size_t i=c.f[t%c.n];int z=i%NZ,y=i/NZ%NY,x=i/NZ/NY;float u=r.f(),v=r.f();v3 p{x+.5f,y+.5f,z+.5f};float P[3]={(float)x,(float)y,(float)z};int a1=(ax+1)%3,a2=(ax+2)%3;P[ax]+=sg>0?1.02f:-.02f;P[a1]+=u;P[a2]+=v;p={P[0],P[1],P[2]};
     // the small dark in corners is added again in the browser, so it is divided out here
     int n[3]={x+DI[d][0],y+DI[d][1],z+DI[d][2]};int s1[3]={0,0,0},s2[3]={0,0,0};s1[a1]=u>.5f?1:-1;s2[a2]=v>.5f?1:-1;auto oc=[&](int a,int b){int X=n[0]+s1[0]*a+s2[0]*b,Y=n[1]+s1[1]*a+s2[1]*b,Z=n[2]+s1[2]*a+s2[2]*b;return in(X,Y,Z)&&K[I(X,Y,Z)]!=0;};int o1=oc(1,0),o2=oc(0,1),o3=oc(1,1);W+=AO[o1&&o2?0:3-o1-o2-o3];
     u8 m=K[i];bool wet=G[I(n[0],n[1],n[2])]==WATER;uint32_t ps=1u<<LAMP|1u<<FALL|(wet?1u<<WATER:0);v3 dd=cosine(ax,sg,r);Hit h;if(!trace(p,dd,1e4,ps,h))A+=luma(sky(dd));else{v3 q2=p+dd*(h.t-.02f);int s=(h.ax==2?dd.z:h.ax==0?dd.x:dd.y)>0?-1:1;v3 al=h.m==WATER?v3{.05f,.12f,.11f}:albedo(h);v3 nn=h.ax==2?v3{0,0,(float)s}:h.ax==0?v3{(float)s,0,0}:v3{0,(float)s,0};float cc=dot(nn,sunD);if(leafy(h.m))cc=max(cc,.3f);if(cc>0)Bo+=luma(al*sunC)*(cc*vis(q2,sunD,1e4,r));v3 d2=cosine(h.ax,s,r);Hit g;if(!trace(q2,d2,1e4,ps,g))A+=luma(al*sky(d2));else A+=luma(al*skyC)*.10f;}
     {float tot=0;float w[64];int k=lamps.size();v3 nn=ax==2?v3{0,0,(float)sg}:ax==0?v3{(float)sg,0,0}:v3{0,(float)sg,0};for(int j=0;j<k;j++){float dx=lamps[j].x-p.x,dy=lamps[j].y-p.y,dz=lamps[j].z-p.z;w[j]=lamps[j].p/(dx*dx+dy*dy+dz*dz+60);tot+=w[j];}float uu=r.f()*tot;int j=0;while(j<k-1&&(uu-=w[j])>0)j++;v3 l={lamps[j].x+(r.f()-.5f)*4-p.x,lamps[j].y+(r.f()-.5f)*4-p.y,lamps[j].z+(r.f()-.5f)*3-p.z};float D=sqrtf(dot(l,l));l=l*(1/D);float cl=dot(nn,l);if(leafy(m))cl=.3f+.4f*max(0.f,cl);if(cl>0){Hit g;if(!trace(p,l,D-3,1u<<WATER|1u<<LAMP|1u<<FALL,g))La+=cl*lamps[j].p*900/(D*D+60)*(tot/w[j])*.35f;}}}
    float iw=1/max(W,.01f),im=1.f/SP;auto Q=[](float v,float s){return (u8)min(63.f,sqrtf(v/s)*63+.5f);};out[q]={Q(A*iw,1.1f),Q(Bo*iw,2.0f),Q(La*im,6.f)};}});fprintf(stderr,"cells %d: %zu, %.1f\n",1<<sh,C.size(),clock()/1e6);};
 vector<LV>l4,l8;vector<int>i4,i8;const char*sp=getenv("SP");int SP=sp?atoi(sp):64;bakeCells(2,NX0-4,NX1+4,NY0-4,NY1+4,SP,l4,i4);bakeCells(3,1,NX-1,1,NY-1,max(8,SP/2),l8,i8);
 // half-size blocks for the woods
 const int HX=NX/2,HY=NY/2,HZ=NZ/2;vector<u8>H((size_t)HX*HY*HZ,0);parx(0,HX,[&](int x){for(int y=0;y<HY;y++)for(int z=0;z<HZ;z++){int n=0,ex=0,lf=0;int cnt[20]={0};for(int q=0;q<8;q++){u8 m=K[I(x*2+(q&1),y*2+(q>>1&1),z*2+(q>>2))];if(!m)continue;n++;if(m==255)continue;ex++;cnt[m]++;lf+=leafy(m);}bool s=n>=4||(lf&&n>=3);if(!s)continue;int b=0,m=255;for(int i=1;i<20;i++)if(cnt[i]>b){b=cnt[i];m=i;}H[((size_t)x*HY+y)*HZ+z]=ex?m:255;}});
 FILE*f=fopen("world.dat","wb");struct Part{int kind,x,y,z,X,Y,Z;vector<u8>d;};vector<Part>P;
 for(int x=NX0;x<NX1;x+=64)P.push_back({0,x-2,NY0-2,0,68,NY1-NY0+4,NZ,{}});
 for(int x=0;x<HX;x+=64){int xe=min(HX,x+64);bool mid=x*2>=NX0&&xe*2<=NX1;auto ad=[&](int y0,int y1){int a=max(0,x-2),b=min(HX,xe+2),c=max(0,y0-2),d=min(HY,y1+2);P.push_back({1,a,c,0,b-a,d-c,HZ,{}});};if(mid){ad(0,NY0/2);ad(NY1/2,HY);}else ad(0,HY);}
 std::atomic<int>dn(0);parx(0,P.size(),[&](int i){Part&p=P[i];Vol V{p.X,p.Y,p.Z,vector<u8>((size_t)p.X*p.Y*p.Z)};for(int x=0;x<p.X;x++)for(int y=0;y<p.Y;y++)for(int z=0;z<p.Z;z++)V.at(x,y,z)=p.kind?H[((size_t)(p.x+x)*HY+p.y+y)*HZ+z]:K[I(p.x+x,p.y+y,z)];
  if(p.kind==0)p.d=encode(V,p.x,p.y,0,[&](int a,int b,int c,int d){int j=i4[(((size_t)a*(NY/4)+b)*(NZ/4)+c)*6+d];return j<0?LV{12,2,0}:l4[j];});
  else p.d=encode(V,p.x,p.y,0,[&](int a,int b,int c,int d){int cy=NY/8,cz=NZ/8;for(int t=0;t<6;t++){int q=t==0?d:(t<=d?t-1:t);int j=i8[(((size_t)min(a,NX/8-1)*cy+min(b,cy-1))*cz+min(c,cz-1))*6+q];if(j>=0)return l8[j];}return LV{12,2,0};});});
 u32(f,P.size());size_t tot=0,s0=0;for(auto&p:P){for(int v:{p.kind,p.x,p.y,p.z,p.X,p.Y,p.Z,(int)p.d.size()})u32(f,v);tot+=p.d.size();if(!p.kind)s0+=p.d.size();}for(auto&p:P)fwrite(p.d.data(),1,p.d.size(),f);fclose(f);
 fprintf(stderr,"parts %zu: near %zu K, all %zu K (shape %zu, kinds %zu, light %zu K) %.1f\n",P.size(),s0>>10,tot>>10,szO>>10,szM>>10,szL>>10,clock()/1e6);
}
