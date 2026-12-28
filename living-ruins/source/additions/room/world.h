// The place, built from small blocks. World axes: x runs to the lower left of the picture, y to the lower right, z up.
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <functional>
#include <cstring>
#include <thread>
#include <atomic>
using std::vector; using std::min; using std::max;
const int NX=512,NY=512,NZ=480,O=176; typedef uint8_t u8;
enum{AIR,STONE,PALE,TILE,SOIL,GOLD,RED,BROWN,OLIVE,TRUNK,FLOOR,PAD,FLOWER,LAMP,WATER,FALL,WOOD,IVY};
static u8*G; static inline size_t I(int x,int y,int z){return ((size_t)x*NY+y)*NZ+z;}
static inline bool in(int x,int y,int z){return (unsigned)x<NX&&(unsigned)y<NY&&(unsigned)z<NZ;}
static inline u8 get(int x,int y,int z){return in(x,y,z)?G[I(x,y,z)]:0;}
static inline void put(int x,int y,int z,u8 m){if(in(x,y,z))G[I(x,y,z)]=m;}
static inline uint32_t hs(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;return h^(h>>13);}
static inline float hf(int x,int y,int z){return (hs(x,y,z)>>8)*(1.f/16777216.f);}
static inline float sm(float t){return t*t*(3-2*t);} static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static float vn(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);float a=sm(x-i),b=sm(y-j),c=sm(z-k);
 return mix(mix(mix(hf(i,j,k),hf(i+1,j,k),a),mix(hf(i,j+1,k),hf(i+1,j+1,k),a),b),mix(mix(hf(i,j,k+1),hf(i+1,j,k+1),a),mix(hf(i,j+1,k+1),hf(i+1,j+1,k+1),a),b),c);}
static float fbm(float x,float y,float z,int o=3){float s=0,a=.5,n=0;for(int i=0;i<o;i++){s+=a*vn(x,y,z);n+=a;a*=.5;x=x*2.03f+17;y=y*2.03f+31;z=z*2.03f+7;}return s/n;}
template<class F> void parx(int a,int b,F f){vector<std::thread>t;std::atomic<int>n(a);for(int i=0;i<(int)std::max(2u,std::thread::hardware_concurrency()-1);i++)t.emplace_back([&]{int x;while((x=n++)<b)f(x);});for(auto&q:t)q.join();}
// every builder works in coordinates measured from the middle of the court
template<class F> void vol(int x0,int x1,int y0,int y1,int z0,int z1,F f){for(int x=max(x0,-O);x<min(x1,NX-O);x++)for(int y=max(y0,-O);y<min(y1,NY-O);y++)for(int z=max(z0,0);z<min(z1,NZ);z++){int m=f(x,y,z);if(m>=0)G[I(x+O,y+O,z)]=m;}}
static void box(int x0,int x1,int y0,int y1,int z0,int z1,u8 m){vol(x0,x1,y0,y1,z0,z1,[=](int,int,int){return m;});}
static bool arch(float s,float z,float w,float spring){return fabsf(s)<w&&(z<spring||z-spring<sqrtf(max(0.f,w*w-s*s)));}
const int ZL=24,ZM=80,ZD=100,ZA=214;
struct Lamp{float x,y,z,p;}; static vector<Lamp> lamps;
static void lantern(int x,int y,int z,float p=1){box(x-3,x+4,y-3,y+4,z,z+2,PALE);box(x-1,x+2,y-1,y+2,z+2,z+9,STONE);box(x-3,x+4,y-3,y+4,z+9,z+10,PALE);box(x-2,x+3,y-2,y+3,z+10,z+14,LAMP);for(int a:{-3,3})for(int b:{-3,3})box(x+a,x+a+1,y+b,y+b+1,z+10,z+14,STONE);box(x-4,x+5,y-4,y+5,z+14,z+15,TILE);box(x-3,x+4,y-3,y+4,z+15,z+16,TILE);box(x-1,x+2,y-1,y+2,z+16,z+18,TILE);lamps.push_back({x+.5f+O,y+.5f+O,z+12.f,p});}
// a parapet: posts, a rail and small openings; ax 0 runs along x, 1 along y
static void rail(int ax,int a,int b,int c,int z,int gapA=1<<20,int gapB=1<<20){for(int s=a;s<b;s++){if(s>=gapA&&s<gapB)continue;for(int t=0;t<4;t++)for(int h=0;h<9;h++){bool post=((s-a)%24)<5;if(!post&&t==0)continue;if(!post&&h>1&&h<6&&((s-a)%4)<2)continue;if(!post&&h>7)continue;if(fbm(s*.05f,c*.3f,3)>.66f&&h>2)continue;int x=ax?c+t:s,y=ax?s:c+t;put(x+O,y+O,z+h,(h>5)?PALE:STONE);}if(((s-a)%24)<5)for(int t=-1;t<5;t++){int x=ax?c+t:s,y=ax?s:c+t;put(x+O,y+O,z+9,PALE);}}}
// tiled roof with its ridge along one axis
static void roof(int ax,int a,int b,int c,int half,int z,float sl){for(int s=a;s<b;s++)for(int t=-half;t<=half;t++){float d=abs(t);float top=z+(half-d)*sl;int rib=((s-a)%7<3)?1:0;int lap=((int)(half-d)%9<2)?1:0;if(fabsf(t)<4){top+=2;}
  float gone=fbm(s*.035f+c,t*.05f,z*.1f);if(gone>.74f)continue;int hi=top+rib+lap;for(int h=(int)top-3;h<=hi;h++){int x=ax?c+t:s,y=ax?s:c+t;put(x+O,y+O,h,h<(int)top-2?WOOD:TILE);}}}
static void leafBlob(float cx,float cy,float cz,float r,float ry,u8 m,uint32_t sd,float dens=.42f){int R=r+3;vol(cx-R,cx+R+1,cy-R,cy+R+1,cz-ry-3,cz+ry+4,[&](int x,int y,int z){float dx=(x-cx)/r,dy=(y-cy)/r,dz=(z-cz)/ry;float q=dx*dx+dy*dy+dz*dz;float n=fbm(x*.13f+sd,y*.13f,z*.19f,2);q+=(n-.5f)*2.1f+(hf(x>>2,y>>2,(z>>1)+sd)-.5f)*.35f;if(q>1||q<.18f)return -1;if(G[I(x+O,y+O,z)]!=AIR)return -1;
  int cl=hs(x>>1,y>>1,(z>>1)+sd)>>9&1023;if(cl>dens*1023)return -1;if(hf(x,y,z)>.8f)return -1;float k=hf((x+sd)>>3,y>>3,z>>3);u8 q2=m;if(k>.86f)q2=m==RED?GOLD:m==GOLD?(sd&1?RED:OLIVE):GOLD;return (int)q2;});}
static void limb(float x,float y,float z,float X,float Y,float Z,float r0,float r1){int n=max({fabsf(X-x),fabsf(Y-y),fabsf(Z-z),1.f})*1.3f;for(int i=0;i<=n;i++){float t=i/(float)n,r=mix(r0,r1,t),px=mix(x,X,t)+sinf(t*7+x)*r*.4f,py=mix(y,Y,t)+cosf(t*6+y)*r*.4f,pz=mix(z,Z,t);int R=ceilf(r);for(int a=-R;a<=R;a++)for(int b=-R;b<=R;b++)for(int c=-R;c<=R;c++)if(a*a+b*b+c*c<=r*r+.3f)put(px+a+O,py+b+O,pz+c,TRUNK);}}
static void maple(int x,int y,int z,float s,u8 m,uint32_t sd){float h=46*s;limb(x,y,z-6,x+4*s,y-3*s,z+h*.6f,5*s,3.4f*s);int n=7+(int)(s*4);for(int i=0;i<n;i++){float a=i*2.399f+sd,rr=(i==0?0:(16+hf(i,sd,1)*20)*s),hh=h*(.62f+.55f*hf(i,sd,2))+(i==0?h*.35f:0);float X=x+4*s+cosf(a)*rr,Y=y-3*s+sinf(a)*rr,Z=z+hh;limb(x+4*s,y-3*s,z+h*.5f,X,Y,Z-3,2.2f*s,1);leafBlob(X,Y,Z,(17+hf(i,sd,3)*9)*s,(8.5f+hf(i,sd,4)*4)*s,m,sd*31+i*7);}}
static void willow(int x,int y,int z,float s,uint32_t sd){limb(x,y,z-6,x-3,y+2,z+48*s,5*s,3*s);for(int i=0;i<9;i++){float a=i*2.399f+sd,rr=(8+hf(i,sd,1)*20)*s;leafBlob(x+cosf(a)*rr,y+sinf(a)*rr,z+(48+hf(i,sd,2)*14)*s,16*s,8*s,i%5?OLIVE:BROWN,sd+i*5,.30f);}
  for(int i=0;i<520*s;i++){float a=hf(i,sd,5)*6.283f,rr=(4+40*sqrtf(hf(i,sd,6)))*s;float X=x+cosf(a)*rr,Y=y+sinf(a)*rr,Z=z+(60-rr*.30f)*s;int len=(10+hf(i,sd,7)*52)*s;for(int k=0;k<len;k++){float q=k/(float)len;int px=X+cosf(a)*q*5+sinf(k*.12f+i)*2.2f,py=Y+sinf(a)*q*7+cosf(k*.1f+i*3)*1.6f;if(hf(i,k,sd)<.8f&&get(px+O,py+O,Z-k)==AIR)put(px+O,py+O,Z-k,hf(i,2,sd)>.8f?BROWN:hf(i,k>>3,sd)>.86f?GOLD:OLIVE);}}}
static bool court(int x,int y){return x>=-212&&x<262&&y>=-212&&y<222;}
static float ground(int x,int y){float n=fbm(x*.012f+5,y*.012f+9,1,4);float base=74+n*62;if(x>330||y>300){float d=max((x-352)/60.f,(y-322)/60.f);float k=min(1.f,max(0.f,d));base=mix(14,30+n*34,sm(k));if(x>352-40&&y<-120)base=mix(base,86+n*40,min(1.f,(-120-y)/80.f));}
  return base;}
static void build(){
  G=(u8*)calloc((size_t)NX*NY*NZ,1);
  // land and the lower canal
  parx(0,NX,[&](int X){int x=X-O;for(int y=-O;y<NY-O;y++){int h=max(2.f,ground(x,y)),Y=y+O;bool canal=(x>=258||y>=218)&&(x<372||y<342)&&!(x<258&&y<218);if(canal&&(x>-260||y<240)){int f=8+fbm(x*.03f,y*.03f,4)*10;h=min(h,x>330||y>300?h:f);}
    if(court(x,y))h=ZM-10-fbm(x*.02f,y*.02f,6)*16;for(int z=0;z<h;z++)G[I(X,Y,z)]=court(x,y)?FLOOR:(canal&&h<ZL+3)?FLOOR:SOIL;int w=court(x,y)?ZM:(canal?ZL:0);for(int z=h;z<w;z++)G[I(X,Y,z)]=WATER;}});
  // drowned pieces on the pond floor
  for(int i=0;i<26;i++){int x=-190+hf(i,1,1)*430,y=-190+hf(i,2,1)*380;float a=hf(i,3,1)*3;int L=16+hf(i,4,1)*30;for(int s=0;s<L;s++)for(int q=-4;q<=4;q++)for(int k=0;k<8;k++)if(q*q+(k-4)*(k-4)<18)put(x+cosf(a)*s-sinf(a)*q+O,y+sinf(a)*s+cosf(a)*q+O,ZM-19+k+(int)(s*.18f),STONE);}
  // retaining walls of the court with niches towards the canal
  vol(214,262,-212,222,4,ZD,[](int x,int y,int z){float s=fmodf(y+212+2000,62)-31;bool n=x>247&&arch(s,z,19,58)&&z>20;if(x<222&&z<ZD-10&&arch(s,z,20,72))return -1;if(n)return z<ZL?(int)WATER:0;return z>ZD-3?(int)PALE:(int)STONE;});
  vol(-212,262,180,222,4,ZD,[](int x,int y,int z){float s=fmodf(x+212+2000,62)-31;bool n=y>207&&arch(s,z,19,58)&&z>20;if(y<187&&z<ZD-10&&arch(s,z,20,72))return -1;if(n)return z<ZL?(int)WATER:0;return z>ZD-3?(int)PALE:(int)STONE;});
  for(int k=0;k<3;k++){box(214-k,265+k*2-2,-212,225+k*2-2,ZD-7+k*2,ZD-6+k*2+1,PALE);box(-212,265+k*2-2,180-k,225+k*2-2,ZD-7+k*2,ZD-6+k*2+1,PALE);}
  box(214,262,-212,222,ZD-6,ZD,PALE);box(-212,262,180,222,ZD-6,ZD,PALE);
  for(int i=0;i<8;i++){int s=-212+62*i;box(258,268,s-5,s+5,6,ZD-8,STONE);box(258,270,s-6,s+6,ZD-12,ZD-8,PALE);if(s<250){box(s-5,s+5,218,228,6,ZD-8,STONE);box(s-6,s+6,218,230,ZD-12,ZD-8,PALE);}}
  // the corner bastion, a round platform
  vol(180,330,140,290,4,ZD+6,[](int x,int y,int z){float d=hypotf(x-246,y-206);float r=46+(z<14?6:0)+(z>ZD-4?3:0)+(z>ZD+2?-6:0);if(d>r)return -1;return z>=ZD+2||z>ZD-4?(int)PALE:(int)STONE;});
  vol(190,310,150,270,ZD+6,ZD+15,[](int x,int y,int z){float d=hypotf(x-246,y-206),a=atan2f(y-206,x-246);if(d<40||d>46)return -1;if(a<-1.9f||a>2.7f)return -1;int k=(int)((a+4)*46);bool post=k%22<5;if(!post&&z>ZD+7&&z<ZD+12&&k%4<2)return -1;return z>ZD+11?(int)PALE:(int)STONE;});
  // steps down to the canal
  for(int i=0;i<36;i++){int z=ZD-2-i*2;box(262,296,150-i*4-4,150-i*4,4,z,STONE);box(262,296,150-i*4-4,150-i*4,z-1,z,PALE);if(i%6==0)box(292,298,150-i*4-4,150-i*4+2,z,z+9,PALE);}
  box(262,312,-30,8,4,30,PALE);
  // aqueduct across the back, water running along its top
  vol(-640,640,-262,-212,30,ZA+10,[](int x,int y,int z){float s=fmodf(x+38+2000,78)-39,s2=fmodf(x+38+2000,39)-19.5f;bool lo=arch(s,z,28,128)&&z<158;bool hi=z>172&&z<198&&arch(s2,z,11,184);if(lo||hi){return (int)AIR;}if(fabsf(s)>35&&false)return -1;bool ch=y>-252&&y<-222&&z>=ZA-6;if(ch)return z<ZA+3?(int)WATER:(int)AIR;if(x>-150&&x<-108&&z>150&&y>-240&&y>-236-(z-150)*.2f+(fbm(x*.1f,z*.1f,1)*16-8))return (int)AIR;return z>ZA+6||(z>160&&z<166)?(int)PALE:(int)STONE;});
  for(int e=0;e<3;e++){vol(-640,640,-214+e,-213+e+1,160-2*(2-e)*0,167,[e](int x,int y,int z){if(x>-150&&x<-106)return -1;return z>=162-0&&z<166-e?(int)PALE:-1;});vol(-640,640,-213+e,-212+e,ZA-2,ZA+8,[e](int x,int,int z){if(x>-150&&x<-106)return -1;return z>=ZA+e&&z<ZA+8-e?(int)PALE:-1;});}
  for(int i=-8;i<9;i++){int x=i*78+40-78+37;if(x>-160&&x<-100)continue;box(x-5,x+5,-214,-205,40,158,STONE);box(x-7,x+7,-214,-203,154,160,PALE);box(x-7,x+7,-214,-202,40,92,STONE);}
  // the break, and water falling from it
  vol(-146,-112,-240,-204,ZM,ZA-3,[](int x,int y,int z){float t=(ZA-3-z)/60.f;float yc=-224+min(16.f,t*13);float w=15+sinf(z*.05f)*2;float th=2.2f+t*1.6f;if(fabsf(x+129)>w||fabsf(y-yc)>th)return -1;if(fbm(x*.35f,z*.03f,2,2)>.60f)return -1;return hf(x,y,z)<.75f?(int)FALL:-1;});
  for(int i=0;i<26;i++){int x=-129+(hf(i,9,1)-.5f)*70,y=-196+hf(i,9,2)*30,s=4+hf(i,9,3)*8;box(x-s,x+s,y-s*.7f,y+s*.8f,ZM-20,ZM-4+hf(i,9,4)*9,STONE);}
  // gate tower where the aqueduct meets the long hall
  vol(-330,-206,-300,-196,30,262,[](int x,int y,int z){bool a=arch(y+248,z,24,138)&&z>ZD&&x>-240;bool b=arch(x+268,z,24,138)&&z>ZD&&y>-230;if(a||b)return (int)AIR;bool w1=z>196&&z<232&&(arch(fmodf(y+500,26)-13,z,7,218)&&x>-214);bool w2=z>196&&z<232&&(arch(fmodf(x+500,26)-13,z,7,218)&&y>-204);if(w1||w2)return (int)AIR;bool band=(z>176&&z<182)||(z>240&&z<246)||z>257;if(!band&&(x>=-208||y>=-198))return -1;return band?(int)PALE:(int)STONE;});
  for(int k=0;k<46;k++){int q=46-k;float f=q/46.f;int hx=8+f*62,hy=6+f*54;int z=262+k;box(-268-hx,-268+hx,-248-hy,-248+hy,z,z+1,TILE);if(k%6<2)box(-269-hx,-267+hx,-249-hy,-247+hy,z,z+1,TILE);}
  // long hall on the right with an open arcade towards the pond
  vol(-300,-212,-196,420,30,176,[](int x,int y,int z){bool band=(z>158&&z<163)||z>172;if(x>=-214&&!band)return -1;if(z>=ZD){float s=fmodf(y+200,46)-23;if(x>-226&&arch(s,z,16,136))return (int)AIR;if(x>-288&&x<=-226&&z<170)return (int)AIR;}return band?(int)PALE:(int)STONE;});
  roof(1,-200,424,-258,54,170,.72f);
  box(-226,-180,-212,222,ZD-8,ZD,PALE);box(-226,-184,-212,222,4,ZD-8,STONE);
  // round temple on its island
  vol(-90,90,-90,90,30,ZD+10,[](int x,int y,int z){float d=hypotf(x,y);float r=z<ZM+3?82:z<ZM+8?78:z<ZM+13?73:z<ZD?69:z<ZD+3?60:z<ZD+6?56:52;if(d>r)return -1;return z>ZM-4?(int)PALE:(int)STONE;});
  vol(-60,60,-60,60,ZD+10,206,[](int x,int y,int z){float d=hypotf(x,y),a=atan2f(y,x)/6.2832f*8;float s=(a-floorf(a)-.5f)*2*3.1416f/8*43;float ro=z>172&&z<178?51:z>196?54:z>190?51:z<118?49:46;if(d>ro||d<36)return d<36&&z>200?(int)WOOD:-1;if(arch(s,z,10.5f,152)&&z>ZD+10)return -1;bool band=z>172&&z<178;if(z>=180&&z<190&&fabsf(s)<4&&d>40)return -1;return band||z>190?(int)PALE:(int)STONE;});
  vol(-66,66,-66,66,200,262,[](int x,int y,int z){float d=hypotf(x,y),a=atan2f(y,x);float t=z-204;float R=60-t*1.12f;if(t<0||R<0)return -1;int seg=(int)((a+3.1416f)*30/3.1416f*1.0f*1000)%1000;float rib=seg<400?1.6f:0;float lap=((int)t%8<2)?1.2f:0;if(d>R+rib+lap||d<R-4)return -1;if(fbm(x*.05f,y*.05f,9)>.72f&&t<30)return -1;return (int)TILE;});
  box(-3,4,-3,4,254,266,PALE);box(-2,3,-2,3,266,272,PALE);lamps.push_back({O+.5f,O+.5f,ZD+34.f,2.6f});box(-3,4,-3,4,ZD+10,ZD+26,STONE);box(-5,6,-5,6,ZD+26,ZD+28,PALE);box(-3,4,-3,4,ZD+28,ZD+33,LAMP);
  for(int i=0;i<8;i++){float a=(i)*.7854f;int x=cosf(a)*49,y=sinf(a)*49;vol(x-5,x+6,y-5,y+6,ZD+10,176,[=](int X,int Y,int z){float d=hypotf(X-x,Y-y);return d<(z<ZD+16||z>170?5:3.4f)?(int)(z>170||z<ZD+16?PALE:STONE):-1;});}
  // causeway to the front left, half of it fallen
  vol(60,218,-34,34,50,ZD+1,[](int x,int y,int z){float s=fmodf(x-62+400,38)-19;if(z<ZD-7&&arch(s,z,14,76))return -1;float brk=6+fbm(x*.09f,3,1)*30-15;if(x>128&&x<172&&y>brk-4)return -1;bool band=z>ZD-7;if(!band&&abs(y)>29)return -1;if(abs(y)>31&&z<ZD-3)return -1;return band?(int)PALE:(int)STONE;});
  for(int i=0;i<16;i++){int x=132+hf(i,5,1)*44,y=14+hf(i,5,2)*34,s=4+hf(i,5,3)*7;for(int a=-s;a<s;a++)for(int b=-s;b<s;b++)for(int c=0;c<4;c++)put(x+a+O,y+b+O,ZM-8+c+(int)(a*.35f*(hf(i,5,4)*2-1)+hf(i,5,6)*12),PALE);}
  rail(0,62,214,-34,ZD+1);rail(0,62,126,30,ZD+1);rail(0,176,214,30,ZD+1);
  // hump bridge to the hall
  vol(-190,-58,-26,26,60,ZD+34,[](int x,int y,int z){float t=(x+124)/66.f;int step=((x+400)/5)*5-400;float ts=(step+2+124)/66.f;float top=ZD+22*max(0.f,1-ts*ts);if(z>top)return -1;if(arch(x+124,z,38,ZM-6)&&z<top-7)return -1;(void)t;return z>top-4?(int)PALE:(int)STONE;});
  for(int s:{-26,22})vol(-190,-58,s,s+4,ZD,ZD+36,[](int x,int,int z){float t=(x+124)/66.f;float top=ZD+22*max(0.f,1-t*t);if(z<top||z>top+8)return -1;bool post=(x+400)%22<4;if(!post&&z>top+2&&z<top+6&&(x+400)%4<2)return -1;return z>top+5?(int)PALE:(int)STONE;});
  // great arch over the canal
  vol(20,92,218,372,6,ZD+1,[](int x,int y,int z){float s=y-290;if(arch(s,z,46,34))return z<ZL?(int)WATER:-1;bool band=z>ZD-6;if(!band&&(x<24||x>87))return -1;float rg=sqrtf(s*s+(z-34.f)*(z-34.f));if(rg<52&&z>34)return (int)PALE;return band?(int)PALE:(int)STONE;});
  rail(1,224,372,20,ZD+1);rail(1,224,372,88,ZD+1);
  rail(1,-206,176,257,ZD,-40,-39);rail(0,-206,200,217,ZD,20,93);rail(1,-206,-30,-184,ZD);rail(1,28,176,-184,ZD);rail(1,-206,-40,214,ZD);rail(1,36,150,214,ZD);
  // houses round about: a boat house over the canal, a gate at the end of the arch, two halls in the woods
  auto house=[](int x0,int x1,int y0,int y1,int z0,int z1,int ax,float sl){int cx=(x0+x1)/2,cy=(y0+y1)/2;vol(x0,x1,y0,y1,8,z1,[=](int x,int y,int z){bool band=z>z1-5||(z>z0-5&&z<z0);bool shell=x>x1-7||y>y1-7||x<x0+4||y<y0+4;if(z>=z0){float s=fmodf((x>x1-7?y-y0:x-x0)+0.f,34)-17;bool edge=(x>x1-7?min(y-y0,y1-1-y):min(x-x0,x1-1-x))<6;if(shell&&!edge&&arch(s,z,8,z0+(z1-z0)*.45f)&&z<z1-10)return (int)AIR;if(!shell)return (int)AIR;}int rr=band?0:((x>=x1-1)||(y>=y1-1));if(rr)return -1;return band?(int)PALE:(int)STONE;});if(ax)roof(1,y0-7,y1+7,cx,(x1-x0)/2+8,z1-3,sl);else roof(0,x0-7,x1+7,cy,(y1-y0)/2+8,z1-3,sl);
    for(int t=0;t<(ax?x1-x0:y1-y0)/2;t++){int h=((ax?x1-x0:y1-y0)/2-t)*sl;if(ax){box(cx-t,cx+t+1,y1-6,y1-1,z1,z1+h,STONE);}else box(x1-6,x1-1,cy-t,cy+t+1,z1,z1+h,STONE);}};
  house(372,470,-150,40,44,92,1,.62f);box(330,372,-90,-40,6,40,STONE);box(328,374,-92,-38,40,44,PALE);
  house(-2,114,372,446,ZD,150,0,.66f);
  house(10,210,-460,-372,120,176,0,.7f);house(-470,-380,60,330,90,150,1,.68f);house(-430,-352,-330,-200,120,196,1,.7f);house(440,520,150,330,40,84,1,.6f);
  for(int i=0;i<14;i++){box(372-i*3,375-i*3,60,110,6,46-i*3,STONE);box(372-i*3,375-i*3,60,110,46-i*3-1,46-i*3,PALE);}
  vol(330,640,330,640,6,60,[](int x,int y,int z){int a=min(x,y);if(a<380||a>392||z>52+fbm(x*.05f,y*.05f,7)*22-12)return -1;return z>48?(int)PALE:(int)STONE;});
  // loose drums and a few standing columns on the walks
  for(int i=0;i<9;i++){int x=-150+i*42,y=192;if(x>10&&x<100)continue;int h=(i*37%5)*11+8;vol(x-6,x+7,y-6,y+7,ZD,ZD+h+4,[=](int X,int Y,int z){float d=hypotf(X-x,Y-y);bool e=z<ZD+4||(h>45&&z>ZD+h);if(d>(e?6:4.4f)||z>ZD+h+fbm(X*.4f,Y*.4f,i)*6-2)return -1;return (int)(e?PALE:STONE);});}
  // lights
  lantern(236,-70,ZD+0);lantern(236,60,ZD);lantern(196,-20,ZD+1,.8f);lantern(100,-22,ZD+1,.8f);lantern(56,240,ZD+1);lantern(56,336,ZD+1);lantern(-120,200,ZD);lantern(150,200,ZD);lantern(-196,-90,ZD);lantern(-196,90,ZD);lantern(300,-12,30);lantern(-196,-28,ZD,.8f);
  for(int i=0;i<5;i++){int y=-170+i*92;box(-262,-256,y-3,y+3,ZD+22,ZD+28,LAMP);lamps.push_back({O-259.f,O+(float)y,ZD+25.f,1.5f});}
}
static void nature(){
  // worn edges and joints
  vector<u8> cut;static vector<vector<size_t>> rm(NX);parx(1,NX-1,[&](int x){for(int y=1;y<NY-1;y++)for(int z=5;z<NZ-1;z++){u8 m=G[I(x,y,z)];if(m!=STONE&&m!=PALE&&m!=TILE)continue;auto op=[&](int a,int b,int c){u8 q=G[I(a,b,c)];return q==AIR||q==WATER;};int ex=op(x+1,y,z)+op(x-1,y,z),ey=op(x,y+1,z)+op(x,y-1,z),ez=op(x,y,z+1);int e=(ex>0)+(ey>0)+ez;if(!e)continue;
    float n=fbm(x*.055f,y*.055f,z*.055f,3);float h=hf(x,y,z);bool go=false;if(m==TILE){go=e>1&&h<.05f&&n>.55f;}else{if(e>=2&&h<(n>.55f?.42f:.10f))go=true;if(e==1&&n>.60f&&hf(x>>1,y>>1,z>>1)<.22f)go=true;if(hf(x>>2,y>>2,z>>1)<.012f)go=true;
     if(m==STONE&&!ez){int row=z/11;int off=(row&1)*13;bool j=z%11==0||((x+y+off)%27==0);if(j&&h<.62f)go=true;if(hf((x+y+off)/27,row,ex?1:2)<.035f&&h<.8f)go=true;}
     if(m==PALE&&ez&&!ex&&!ey){bool j=(x%23==0)||((y+(x/23)*9)%29==0);if(j&&h<.7f)go=true;}}
    if(go)rm[x].push_back(I(x,y,z));}});
  for(auto&v:rm)for(size_t i:v)G[i]=AIR;
  // ivy that hangs from ledges and climbs
  static vector<vector<std::pair<size_t,u8>>> ad(NX);parx(6,NX-6,[&](int x){for(int y=6;y<NY-6;y++){for(int z=8;z<NZ-8;z++){u8 m=G[I(x,y,z)];if(m!=STONE&&m!=PALE&&m!=TILE)continue;bool side=G[I(x+1,y,z)]==AIR||G[I(x,y+1,z)]==AIR,up=G[I(x,y,z+1)]==AIR;if(!side&&!up)continue;float v=fbm(x*.017f+3,y*.017f,z*.009f,3)+.35f*(vn(x*.11f,y*.11f,z*.045f)-.5f);float th=.635f;if(m==TILE)th=.64f;float d2=hypotf(x-O,y-O);if(d2<62)th+=.07f;if(v<th){ if(up&&!side){float f=fbm(x*.03f,y*.03f,8,3);if(hf(x,y,z)<max(0.f,(f-.52f))*.42f)ad[x].push_back({I(x,y,z+1),hf(x,z,y)<.4f?RED:GOLD});}continue;}
      int T=1+(v-th)*30;T=min(T,5);for(int k=1;k<=T;k++){if(hf(x+k,y,z)<.62f){int a=x,b=y,c=z;if(up)c+=k;else if(G[I(x+1,y,z)]==AIR)a+=k;else b+=k;float w=vn(x*.05f,y*.05f,z*.05f);u8 q=w>.70f?RED:w>.5f?GOLD:w>.28f?BROWN:OLIVE;ad[x].push_back({I(a,b,c),q});}}}}});
  for(auto&v:ad)for(auto&p:v)if(G[p.first]==AIR)G[p.first]=p.second;
  // the leaf floor of the woods
  parx(1,NX-1,[&](int x){for(int y=1;y<NY-1;y++)for(int z=NZ-2;z>2;z--){u8 m=G[I(x,y,z)];if(m==AIR)continue;if(m==SOIL){int h=1+hf(x>>1,y>>1,1)*3;for(int k=1;k<=h;k++)if(hf(x,y,k)<.6f){float w=fbm(x*.04f,y*.04f,2);G[I(x,y,z+k)]=w>.62f?RED:w>.48f?GOLD:w>.36f?BROWN:OLIVE;}}break;}});
  // water plants
  auto pads=[&](int n,int lv,std::function<bool(int,int)> ok,int sd){for(int i=0;i<n;i++){int x=hf(i,sd,1)*NX,y=hf(i,sd,2)*NY;if(!ok(x-O,y-O)||get(x,y,lv-1)!=WATER||get(x,y,lv)!=AIR)continue;float c=fbm(x*.02f+sd,y*.02f,3,3);if(c<.575f)continue;float r=1.6f+hf(i,sd,3)*3.4f,a0=hf(i,sd,4)*6.28f;int R=6;for(int a=-R;a<=R;a++)for(int b=-R;b<=R;b++){float d=hypotf(a,b);if(d>r)continue;float g=atan2f(b,a)-a0;if(d>1&&fabsf(sinf(g/2))<.16f)continue;if(get(x+a,y+b,lv-1)==WATER&&get(x+a,y+b,lv)==AIR)put(x+a,y+b,lv,PAD);}if(hf(i,sd,5)<.05f)for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int k=1;k<3;k++)if(k==1||(!a&&!b))put(x+a,y+b,lv+k,FLOWER);}};
  pads(60000,ZM,[](int x,int y){return court(x,y);},11);pads(60000,ZL,[](int x,int y){return !court(x,y);},23);
  // chosen trees
  maple(228,-176,ZD,1.35f,GOLD,3);willow(-186,170,ZD-2,1.15f,5);maple(236,120,ZD,.62f,RED,8);
  // woods
  vector<std::pair<int,int>> T;for(int i=0;i<4200;i++){int x=-630+hf(i,77,1)*1250,y=-630+hf(i,77,2)*1250;bool ok=false;if(y<-300)ok=true;if(x<-345)ok=true;if(x>400||y>400)ok=true;auto near=[&](int a,int b,int c,int d,int m){return x>a-m&&x<b+m&&y>c-m&&y<d+m;};if(near(372,470,-150,40,34)||near(-2,114,372,446,40)||near(10,210,-460,-372,32)||near(-470,-380,60,330,30)||near(-430,-352,-330,-200,30)||near(440,520,150,330,30))ok=false;if(x+y>560&&x+y<900&&abs(x-y)<150&&hf(i,3,3)<.8f)ok=false;if(x>470&&x<620&&y>-150&&y<60&&hf(i,3,4)<.7f)ok=false;bool front=x>380||y>380;if(!ok)continue;bool f=false;for(auto&q:T)if(hypotf(q.first-x,q.second-y)<48){f=true;break;}if(f)continue;T.push_back({x,y});float g=ground(x,y);float k=hf(i,77,3);maple(x,y,g,(front?.55f:.95f)+hf(i,77,4)*(front?.4f:.75f),k<.55f?GOLD:k<.72f?RED:k<.9f?BROWN:OLIVE,i);}
  fprintf(stderr,"trees %zu lamps %zu\n",T.size(),lamps.size());
}
