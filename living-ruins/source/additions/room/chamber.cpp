// The room behind the water. Built from the same small blocks as the court, four to a court block, and lit the same way.
// Places are in court blocks: x comes towards us, y runs to the right, z is up; the face of the stone is the plane x = -14.
#define main render_main
#include "render.cpp"
#undef main
enum{GHOST=18,CUT=19};                       // GHOST: walls that hold the light in but are cut away for the eye; CUT: the lettered face
const float K=4,OZ=8,OX=44; const float FACE=-14,TW=25,TY0=-12.5f,TZ1=36.6f; // lettering: width, left edge, top
static v3 toF(v3 p){return{(p.x+OX)*K,(p.y+OX)*K,(p.z+OZ)*K};} static v3 toB(v3 p){return{p.x/K-OX,p.y/K-OX,p.z/K-OZ};}
template<class F> void fill(float x0,float x1,float y0,float y1,float z0,float z1,F f){int a=max(0,(int)lrintf((x0+OX)*K)),b=min(NX,(int)lrintf((x1+OX)*K)),c=max(0,(int)lrintf((y0+OX)*K)),d=min(NY,(int)lrintf((y1+OX)*K)),e=max(0,(int)lrintf((z0+OZ)*K)),g=min(NZ,(int)lrintf((z1+OZ)*K));
 parx(a,b,[&](int x){for(int y=c;y<d;y++)for(int z=e;z<g;z++){int m=f((x+.5f)/K-OX,(y+.5f)/K-OX,(z+.5f)/K-OZ,x,y,z);if(m>=0)G[I(x,y,z)]=m;}});}
static float pillow(float u,float len){float q=u-floorf(u/len)*len;return min(q,len-q);}
// dressed stone in courses: how far the face stands back here, in court blocks
static float courses(float s,float z,int id,float h=5.5f,float l=12){int r=floorf(z/h);float o=(r&1)*l*.5f+hf(r,id,3)*2;int c=floorf((s+o)/l);float e=min(pillow(z,h),pillow(s+o,l));float w=fbm(s*.35f+id*7,z*.35f,id,3);float d=e<.25f?.5f:e<.5f&&w>.5f?.25f:0;d+=.25f*(int)(hf(r,c,id)*2.2f);if(w>.60f)d+=.25f;if(w>.68f)d+=.35f;float big=fbm(s*.07f+id,z*.07f,5,2);if(big>.70f&&hf(c,r,id+9)>.45f)d+=1.4f;return d;}
static float lancet(float s,float z,float w,float spring){if(z<spring)return w-fabsf(s);float h=(z-spring);float R=w*2.f;return R-hypotf(fabsf(s)+R-w,h);}
static void moss(float x0,float x1,float y0,float y1,float z0,float z1,float amount,int seed){int a=(x0+OX)*K,b=(x1+OX)*K,c=(y0+OX)*K,d=(y1+OX)*K,e=(z0+OZ)*K,g=(z1+OZ)*K;for(int x=max(a,1);x<min(b,NX-1);x++)for(int y=max(c,1);y<min(d,NY-1);y++)for(int z=g;z>e;z--){u8 u=G[I(x,y,z-1)];if(G[I(x,y,z)]!=AIR||!(u==STONE||u==PALE||u==FLOOR))continue;float f=fbm(x*.035f+seed,y*.035f,z*.05f,4)+.06f*(hf(x,y,z)-.5f);if(f<amount)continue;int h=f>amount+.10f?3:f>amount+.05f?2:1;if(hf(x>>1,y>>1,seed)<.25f)h++;for(int k=0;k<h&&z+k<NZ;k++)if(G[I(x,y,z+k)]==AIR&&hf(x,y,z+k+seed)<.86f)G[I(x,y,z+k)]=hf(x>>2,y>>2,seed+3)>.90f?GOLD:OLIVE;}}
// a strand of ivy: hangs from a point, clings to a wall whose outward side is n
static void ivy(float x,float y,float z,int ax,float len,uint32_t sd,float full=1){float s=0,vx=0;for(int i=0;i<len*K;i++){vx+=(hf(i,sd,1)-.5f)*.10f;vx*=.97f;s+=vx;float z1=z-i/K;float X=ax==0?x+.3f+.4f*hf(i>>3,sd,8):x+s,Y=ax==0?y+s:y+.3f+.4f*hf(i>>3,sd,8);v3 f=toF({X,Y,z1});int a=f.x,b=f.y,c=f.z;if(!in(a,b,c))break;if(get(a,b,c)==AIR)put(a,b,c,TRUNK);float dens=full*(.30f+.5f*fbm(i*.05f,sd,2,2));for(int k=0;k<3;k++)if(hf(i,sd,20+k)<dens){int p=(hf(i,sd,30+k)-.5f)*9,q=hf(i,sd,40+k)*3,r=(hf(i,sd,50+k)-.5f)*4;int m=hf(i>>3,sd,60)>.975f?RED:hf(i>>2,sd,61)>.90f?GOLD:OLIVE;for(int u=0;u<3;u++)for(int w=0;w<2;w++){int A=a+(ax==0?q:p+u),B=b+(ax==0?p+u:q),D=c+r-w-(u!=1);if(get(A,B,D)==AIR&&hf(u,w,i+k)<.9f)put(A,B,D,m);}}}}
static void fern(float x,float y,float z,float s,uint32_t sd){int n=9+hf(1,sd,1)*5;for(int i=0;i<n;i++){float a=i*2.399f+hf(i,sd,2),l=(3.2f+2.6f*hf(i,sd,3))*s,up=(2.6f+1.8f*hf(i,sd,4))*s;for(float t=0;t<1;t+=.03f){float X=x+cosf(a)*l*t,Y=y+sinf(a)*l*t,Z=z+up*(1.9f*t-1.75f*t*t);float w=(1-t)*.95f*s*(t<.15f?t*6:1);int leaf=((int)(t*22))&1;v3 f=toF({X,Y,Z});put(f.x,f.y,f.z,OLIVE);if(leaf)for(float q=.2f;q<w;q+=.2f)for(int e:{-1,1}){v3 g=toF({X-sinf(a)*q*e,Y+cosf(a)*q*e,Z-q*.35f});if(get(g.x,g.y,g.z)==AIR)put(g.x,g.y,g.z,hf(i,sd,7)>.88f?GOLD:OLIVE);}}}}
static void room(){
 const float WL=2; // water
 // floor under the water: broad slabs, silted
 fill(-44,84,-44,84,-8,84,[](float,float,float z,int,int,int){return z<-3?(int)STONE:-1;});
 fill(-30,84,-36,84,-3,-1,[](float x,float y,float z,int,int,int){float j=min(pillow(x,14),pillow(y+7*(((int)floorf((x+280)/14))&1),14));float h=-1.4f+.35f*hf(floorf(x/14),floorf(y/14),2)-(j<.4f?.5f:0)+(fbm(x*.09f,y*.09f,3)-.5f)*1.2f;return z<h?(int)FLOOR:-1;});
 // back wall with a shallow arched niche behind the stone, and piers beside it
 fill(-44,-29,-44,84,-3,110,[](float x,float y,float z,int,int,int){float d=courses(y,z+3,1);float n=lancet(y,z,25,30);if(n>0)d+=6+courses(y+4,z,2)*.6f;else if(n>-3.4f){float a=atan2f(z-30,fabsf(y));d=z>30&&(pillow(a*32,4.2f)<.22f)?.5f:-.8f+(fbm(y*.3f,z*.3f,2)>.62f?.5f:0);}
   float pier=min(fabsf(y-31.5f),fabsf(y+31.5f));if(pier<3.6f){d=-2.4f+(pillow(z+3,7.5f)<.25f?.5f:0)+(3.6f-pier<.4f?.4f:0)+(fbm(y*.4f,z*.4f,8)>.64f?.4f:0);if(z>48&&z<52)d-=1.0f;if(z<6)d-=.9f;}
   float dr=lancet(y-46,z,6.4f,17);if(dr>0)return x<-43?(int)SOIL:-1;if(dr>-2.6f)d=-.6f+(pillow(z,5)<.2f?.4f:0);
   return x<-30-d?((n>-3.4f&&n<=0)||pier<3.6f?(int)PALE:(int)STONE):-1;});
 // left wall, with one tall narrow opening to the day
 fill(-44,84,-44,-32,-3,110,[](float x,float y,float z,int,int,int){float t=(-36-y)/6;t=min(1.f,max(0.f,t));float cx=6.0f+t*3.4f,w=9.2f;float q=lancet(x-cx,z-t*3,w,86);float rag=(fbm(x*.18f,z*.16f,y*.2f,3)-.5f)*2.6f;if(q>rag*.7f&&z>17+t*3+rag+1.5f*hf(floorf(x/4),3,1))return -1;float d=courses(x,z+3,4);float fr=lancet(x-6.f,z,9.2f,86);if(fr>-3&&z>14)d=-.7f+(pillow(z,6)<.22f?.5f:0)+(fbm(x*.3f,z*.3f,5)>.60f?.6f:0);if(z>14&&z<17&&fabsf(x-6.f)<14)d=-1.8f;
   float pier=min(fabsf(x+17),fabsf(x-30));if(pier<3.4f)d=-2.2f+(pillow(z+3,7.5f)<.25f?.5f:0);return y<-36-d*1.f?((fr>-3&&z>14)||pier<3.4f?(int)PALE:(int)STONE):-1;});
 fill(-44,84,-44,-42,-8,120,[](float x,float y,float z,int,int,int){return z>112?(int)GHOST:-1;});
 // what the eye looks through: roof, right wall and front wall
 fill(-44,84,-44,84,110,111,[](float,float,float,int,int,int){return (int)GHOST;});fill(-44,84,83,84,-3,111,[](float,float,float,int,int,int){return (int)GHOST;});fill(83,84,-44,84,-3,111,[](float,float,float,int,int,int){return (int)GHOST;});
 // two low steps, then the stone
 fill(-28,-3,-22,22,-3,6,[](float x,float y,float z,int,int,int){float e=(fbm(x*.25f,y*.25f,1)-.5f);bool a=x<-4.2f+e*.9f&&fabsf(y)<20.6f+e*.8f,b=x<-8.6f+e*.8f&&fabsf(y)<17+e*.7f;float j=min(pillow(y+3,9),99.f);float h=b?5.5f-(j<.25f?.3f:0):a?3.4f-(pillow(y,8)<.25f?.3f:0):-9;if(hf(floorf(y/8),1,4)>.8f&&!b)h-=.3f;return z<h?(b?(int)PALE:(int)STONE):-1;});
 // a square temple stele: base mouldings, a slightly narrowing body, a deep cornice and a worn stepped cap
 fill(-25,-11,-19,19,5.5f,58,[](float x,float y,float z,int X,int,int){float ed=max(0.f,(fbm(y*.22f,z*.22f,x*.2f,3)-.46f)*2.0f);if(y>7&&z>45)ed+=(y-7)*.30f*(z-45)*.22f*(1+.5f*fbm(y*.5f,z*.5f,x*.5f,2));if(y<-12&&z>50)ed+=.8f;
   float hw=14.2f-(z-14)*.012f,front=FACE,back=-22.5f;bool letters=fabsf(y)<12.35f&&z<46.0f&&z>12.6f;
   if(z<8.2f){hw=16.6f;front=FACE+2.2f;}else if(z<9.6f){hw=16.0f;front=FACE+1.6f;}else if(z<10.6f){hw=15.2f;front=FACE+.9f;}
   else if(z>47.2f&&z<48.2f){hw=14.9f;front+=.7f;}else if(z>=48.2f&&z<49.2f){hw=15.7f;front+=1.5f;}else if(z>=49.2f&&z<51.6f){hw=16.6f;front+=2.3f;}else if(z>=51.6f&&z<53.4f){hw=14.2f;front-=.2f;back=-21.8f;}else if(z>=53.4f&&z<55.2f){hw=11.6f;front-=2.0f;back=-20.4f;}else if(z>=55.2f)return -1;
   float q=min(hw-fabsf(y),min(front-x+(letters?9.f:0),x-back+3));if(hw-fabsf(y)<ed*.8f||(!letters&&front-x<ed*.55f-.1f))return -1;(void)q;float dep=0;
   if(!letters&&z>10.6f&&z<47.2f){float m=min(hw-fabsf(y),min(z-10.6f,47.2f-z));if(m>1.0f&&m<1.35f)dep=.25f;}
   if(x>=front-dep||x<back)return -1;if(letters&&X==(int)lrintf((FACE+OX)*K)-1)return (int)CUT;return (int)PALE;});
 // the way in: a stone walk out of the low door, turning towards the stone
 fill(-34,9,20,53,-3,5,[](float x,float y,float z,int,int,int){float e=(fbm(x*.22f,y*.22f,6)-.5f)*2.2f;bool a=fabsf(y-46)<5.6f+e&&x<9+e,b=fabsf(x-3)<5.4f+e&&y>22+e*1.4f&&y<49;if(!(a||b))return -1;float j=a&&x<-3?min(pillow(x,8.5f),pillow(y-46+(((int)floorf((x+85)/8.5f))&1)*5,11)):min(pillow(y,8.5f),pillow(x-3+(((int)floorf(y/8.5f))&1)*5,11));float h=4-(j<.25f?.4f:0)-(fbm(x*.3f,y*.3f,3)>.66f?.25f:0);return z<h?(int)STONE:-1;});
 fill(-37,-30,39,53,-3,4,[](float,float,float z,int,int,int){return (int)STONE;});
 // broken stones in the water
 for(int i=0;i<26;i++){float x=-24+hf(i,1,2)*70,y=-34+hf(i,2,2)*88,s=1+hf(i,3,2)*2.6f,h=.6f+hf(i,4,2)*3.4f;if((fabsf(y)<23&&x<-1)||(x<46&&y>-16&&y<20)||(x<11&&y>18&&y<54))continue;if(i<9){y=-34+hf(i,5,2)*7;x=-14+hf(i,6,2)*40;h+=1.5f;s+=.8f;}float a=hf(i,7,2)*1.5f;fill(x-6,x+6,y-6,y+6,-2,h+1,[=](float X,float Y,float z,int,int,int){float u=(X-x)*cosf(a)+(Y-y)*sinf(a),v=-(X-x)*sinf(a)+(Y-y)*cosf(a);float e=(fbm(X*.4f,Y*.4f,z*.4f+i,2)-.5f)*1.4f;return fabsf(u)<s+e&&fabsf(v)<s*.75f+e&&z<h+u*.22f+e*.4f?(i%3?(int)STONE:(int)PALE):-1;});}
 fill(-44,84,-36,84,-3,WL,[](float x,float y,float,int X,int Y,int Z){return G[I(X,Y,Z)]==AIR&&y>-37&&x>-37?(int)WATER:-1;});
 // what has grown since
 moss(-28,-3,-22,22,3,8,.60f,11);moss(-36,9,20,53,3.4f,5,.60f,23);moss(-32,60,-36,-26,2,18,.50f,31);moss(-25,-11,-17,17,48,57,.50f,7);moss(-26,46,-34,60,2,7,.52f,41);moss(-36,-27,-36,60,2,20,.60f,53);
 for(int i=0;i<16;i++)ivy(-3+hf(i,1,9)*17,-36+.9f,(i%3?96:20)-hf(i,2,9)*3,1,i%3?6+hf(i,3,9)*16:4+hf(i,3,9)*9,900+i,1.1f);
 for(int i=0;i<10;i++){float y=-30+hf(i,1,8)*62;float z=30+sqrtf(max(0.f,1-fabsf(y)/26))*26;ivy(-29.4f,y,fabsf(y)<25?z:60,0,6+hf(i,3,8)*(fabsf(y)<14?9:24),700+i,1.2f);}
 for(int i=0;i<9;i++)ivy(18+hf(i,1,7)*40,-35.4f,72-hf(i,2,7)*22,1,14+hf(i,3,7)*34,500+i,1.2f);
 fern(-7,-19.5f,3.3f,1,1);fern(-6,18.8f,3.3f,.9f,2);fern(-12,19.2f,3.3f,.8f,3);fern(-26.5f,-21,3.3f,1.2f,4);fern(-3,49.5f,3.9f,.9f,5);fern(7.4f,24,3.9f,.62f,6);fern(-20,-19,3.3f,1.1f,8);fern(12,-33,3,1.3f,9);fern(-9,-32.5f,3,1.2f,10);fern(-26,39,3.9f,.9f,12);
 // leaves that blew in from the court
 for(int i=0;i<120;i++){float x=-6+hf(i,1,6)*34,y=-34+hf(i,2,6)*70;if(i>60){x=-24+hf(i,1,6)*60;y=-34+hf(i,2,6)*88;}v3 f=toF({x,y,0});int z=(9+OZ)*K;while(z>4&&get(f.x,f.y,z)==AIR)z--;u8 u=get(f.x,f.y,z);if((i%4&&x>-2&&x<36&&fabsf(y)<15)||u==CUT||(u>=GOLD&&u<=OLIVE)||u==TRUNK)continue;int m=i%5<2?RED:i%5<4?GOLD:BROWN;for(int a=0;a<3;a++)for(int b=0;b<2;b++)if(hf(i,a,b)<.85f)put(f.x+a,f.y+b,z+1,m);}
}
/* ---- light ---- */
static vector<u8> cutImg;static int CW,CH;
static float cutAt(float y,float z){float u=(y-TY0)/TW*CW,v=(TZ1-z)/TW*CW;float w=(fbm(y*2.2f,z*2.2f,3,2)-.5f)*.045f;if(v<0){float Y=y,Z=z-42.f,R=hypotf(Y,Z),q=max(.20f-fabsf(R-3.35f),.13f-fabsf(R-1.45f));q=max(q,.62f-R);float an=atan2f(Z,Y),st=.5236f,k=(an/st-floorf(an/st+.5f))*st,pu=R*cosf(k),pv=R*sinf(k);if(R>1.6f&&R<3.2f){float m=(pu-2.38f)/.62f;q=max(q,.21f*(1-m*m)-fabsf(pv));}float ax=fabsf(Y);if(ax>4.6f&&ax<11.4f)q=max(q,.12f*min(1.f,(11.4f-ax)*.8f)-fabsf(Z));q=max(q,.26f-.72f*(fabsf(ax-4.95f)+fabsf(Z)));return max(0.f,max(0.f,q)*1.5f+w);}
 if(u<0||u>=CW-1||v>=CH-1)return max(0.f,w);int i=u,j=v;float a=u-i,b=v-j;auto T=[&](int x,int y){return (float)cutImg[(y*CW+x)*3];};float q=(T(i,j)*(1-a)+T(i+1,j)*a)*(1-b)+(T(i,j+1)*(1-a)+T(i+1,j+1)*a)*b;q=q/255*16/CW*TW; // width to the edge, in blocks
 float chip=fbm(y*1.1f,z*1.1f,17,2);return max(0.f,q*2.0f*(chip>.70f?.55f:1.f)+w);}
static v3 S=nrm({.40f,-.74f,.54f});static const v3 SC={3.5f,2.95f,2.2f};
static v3 tint(const Hit&h){float X=h.x,Y=h.y,Z=h.z;float a=hf(h.x,h.y,h.z);v3 c=pal[h.m==CUT?PALE:h.m==GHOST?STONE:h.m];float k=.80f+.40f*a;v3 b=toB({X,Y,Z});switch(h.m){case GHOST:return c*.35f;
 case STONE:case PALE:case CUT:{float s=fbm(X*.03f,Y*.03f,Z*.010f,3),w=fbm(X*.012f+9,Y*.012f,Z*.012f,2);v3 mint=hex(0x86a596),dark=hex(0x4b5046),rose=hex(0xb59a86);float damp=max(0.f,1-(b.z-2)/9.f);float g=max(0.f,w-.44f)*1.7f*(h.m==CUT?.55f:1);c=c*(1-g)+mint*g;float d=min(.8f,max(0.f,s-.5f)*2.3f*(h.ax==2?.5f:1.f)*(h.m==CUT?.45f:1)+damp*.5f);c=c*(1-d)+dark*d;if(w<.38f){float q=(.38f-w)*1.8f;c=c*(1-q)+rose*q;}k=.90f+.16f*a;break;}
 case FLOOR:{float w=fbm(X*.03f,Y*.03f,2,3);c=c*(.5f+w*.95f);break;}
 case OLIVE:{c=c*.75f+hex(0x59692f)*.45f;k=.60f+.65f*a;break;}
 default:k=.60f+.60f*a;}return c*k;}
const uint32_t THRU=1u<<WATER|1u<<LAMP|1u<<FALL;
static float see(v3 p,v3 d,float tm,Rng&r){Hit h;if(!trace(p,d,tm,THRU,h))return 1;if(h.m>=GOLD&&h.m<=OLIVE&&r.f()<.30f){Hit g;return trace(p+d*(h.t+2.5f),d,tm-h.t,THRU,g)?0:.8f;}return 0;}
struct Out{v3 a,s,b;float ar,aw;};   // sky, first sun, bounced sun; ar/aw where in the opening the sun came through
static bool leafy(u8 m){return m>=GOLD&&m<=OLIVE;}
static float slot(v3 p){v3 b=toB(p);float t=(b.y+36)/-S.y;return min(1.f,max(0.f,(94-(b.z+S.z*t))/74.f));} // 0 at the head of the opening, 1 at its sill
static v3 dome(v3 d){return skyC*(.75f+.55f*max(0.f,d.z));}
// open sky, sampled through the one opening there is
static v3 portal(v3 p,v3 n,bool leaf,Rng&r){v3 b=toB(p);v3 q{-4+r.f()*24,-41.9f,16+r.f()*88};v3 l=q+b*-1.f;float D2=dot(l,l);l=l*(1/sqrtf(D2));float c=leaf?.35f+.4f*max(0.f,dot(n,l)):dot(n,l);if(c<=0||l.y>-.01f)return{0,0,0};float v=see(p,l,1e4,r);if(v<=0)return{0,0,0};return dome(l)*(v*c*(-l.y)*(24*88)/(3.14159f*D2));}
static v3 around(v3 n,Rng&r){float a=r.f()*6.28318f,z=r.f()*2-1,s=sqrtf(max(0.f,1-z*z));v3 d{n.x+cosf(a)*s*.999f,n.y+sinf(a)*s*.999f,n.z+z*.999f};return nrm(d);}
static Out gather(v3 p,v3 n,bool leaf,Rng&r,int depth=4){Out o{{0,0,0},{0,0,0},{0,0,0},0,0};float c=dot(n,S);if(leaf)c=.42f+.40f*max(0.f,c);if(c>0){float v=see(p,jit(S,.022f,r),1e4,r);if(v>0){o.s=SC*(c*v);o.ar=slot(p)*v;o.aw=v;}}
 o.a=portal(p,n,leaf,r);v3 th{1,1,1};for(int k=0;k<depth;k++){v3 d=around(n,r);Hit h;if(!trace(p,d,1e4,1u<<LAMP|1u<<FALL,h))break;int sg=(h.ax==2?d.z:h.ax==0?d.x:d.y)>0?-1:1;n=h.ax==2?v3{0,0,(float)sg}:h.ax==0?v3{(float)sg,0,0}:v3{0,(float)sg,0};p=p+d*(h.t-.02f);if(h.m==WATER)th=th*v3{.10f,.17f,.15f};else th=th*tint(h);bool lf=leafy(h.m);float cc=lf?.45f:dot(n,S);if(cc>0){float v=see(p,S,1e4,r);if(v>0)o.b=o.b+th*SC*(cc*v);}o.a=o.a+th*portal(p,n,lf,r);}
 // a little light always finds its way round
 o.a=o.a+v3{.020f,.028f,.030f};return o;}
static v3 faceN(const Hit&h,v3 d){int sg=(h.ax==2?d.z:h.ax==0?d.x:d.y)>0?-1:1;return h.ax==2?v3{0,0,(float)sg}:h.ax==0?v3{(float)sg,0,0}:v3{0,(float)sg,0};}
// meet the lettered face: follow the ray down into the cut
struct Skin{v3 p,n;float deep;bool cut;};
static Skin meet(const Hit&h,v3 o,v3 d){v3 p=o+d*(h.t-.02f);Skin s{p,faceN(h,d),0,false};if(h.m!=CUT||h.ax!=0||d.x>=0)return s;v3 b=toB(p);float px=b.x,t=0;float st=.012f;for(int i=0;i<160;i++){float D=px-(b.x+d.x*t);if(D>=cutAt(b.y+d.y*t,b.z+d.z*t))break;t+=st;}float y=b.y+d.y*t,z=b.z+d.z*t,e=.012f;float gy=(cutAt(y+e,z)-cutAt(y-e,z))/(2*e),gz=(cutAt(y,z+e)-cutAt(y,z-e))/(2*e);s.n=nrm({1,gy,gz});s.deep=cutAt(y,z);s.p={p.x,(y+OX)*K,(z+OZ)*K};s.cut=true;return s;}
static bool climbs(const Skin&s,v3 l){if(!s.cut||s.deep<.004f)return true;if(l.x<=0)return false;v3 b=toB(s.p);float D=s.deep-.006f;float k=1/l.x;for(float q=D;q>0;q-=.010f){float t=(D-q)*k;if(q>cutAt(b.y+l.y*t,b.z+l.z*t)+.004f)return false;}return true;}
static Out shadeSkin(const Skin&s,bool leaf,Rng&r){if(!s.cut)return gather(s.p,s.n,leaf,r);Out o=gather(s.p,s.n,false,r);v3 l=jit(S,.022f,r);if(!climbs(s,l)){o.s={0,0,0};}
 float open=0;for(int i=0;i<2;i++)open+=climbs(s,around({1,0,0},r))?.5f:0;o.a=o.a*(.42f+.58f*open);o.b=o.b*(.42f+.58f*open);return o;}
int main(int c,char**v){int W=atoi(v[1]),H=W*3/4,SP=atoi(v[2]);std::string out=v[3];int y0=c>4?atoi(v[4])*H/100:0,y1=c>5?atoi(v[5])*H/100:H;
 pal[STONE]=hex(0xa3a692);pal[PALE]=hex(0xcfc9b0);pal[TILE]=hex(0x8a5a45);pal[SOIL]=hex(0x3a2c1c);pal[GOLD]=hex(0xa8652a);pal[RED]=hex(0xa53c20);pal[BROWN]=hex(0x7a4a24);pal[OLIVE]=hex(0x55562a);pal[TRUNK]=hex(0x4a382a);pal[FLOOR]=hex(0x6f7a5c);pal[WATER]=hex(0x203030);
 G=(u8*)calloc((size_t)NX*NY*NZ,1);room();B=(u8*)calloc(BX*BY*BZ,1);parx(0,NX,[&](int x){for(int y=0;y<NY;y++)for(int z=0;z<NZ;z++)if(G[I(x,y,z)])B[((x>>3)*BY+(y>>3))*BZ+(z>>3)]=1;});
 {FILE*f=fopen("cut.ppm","rb");int m;if(!f||fscanf(f,"P6 %d %d %d",&CW,&CH,&m)!=3)return 1;fgetc(f);cutImg.resize(CW*CH*3);fread(cutImg.data(),1,cutImg.size(),f);fclose(f);}
#ifdef PROBE
 return probe();
#endif
 const float az=24*M_PI/180,el=27*M_PI/180;v3 D{cosf(el)*cosf(az),cosf(el)*sinf(az),sinf(el)},R{-sinf(az),cosf(az),0},U{-sinf(el)*cosf(az),-sinf(el)*sinf(az),cosf(el)};float ppb=W/120.f;v3 C{0,0,22};
 int HH=y1-y0;size_t N=(size_t)W*HH;vector<float> A(N*3),Su(N*3),Bo(N*3),Ra(N*3),Rs(N*3),Al(N*3),Be(N*3),Gd(N*4);vector<u8> M(N*4);std::atomic<int> done(0);clock_t t0=clock();
 parx(0,HH,[&](int row){int py=row+y0;Rng r{(uint32_t)py*7919u+13u};for(int px=0;px<W;px++){size_t i=((size_t)row*W+px);v3 a{0,0,0},s{0,0,0},b{0,0,0},ra{0,0,0},rs{0,0,0},al{0,0,0},be{0,0,0};float wt=0,dep=0,ar=0,aw=0,rr=0,rw=0;v3 gn{0,0,0};float gd=0;int wc=0;
  for(int k=0;k<SP;k++){v3 o=toF(C+R*((px+r.f()-W*.5f)/ppb)+U*((H*.5f-py-r.f())/ppb)+D*150);v3 d=D*-1.f;Hit h;if(!trace(o,d,4000,1u<<GHOST,h))continue;Skin q=meet(h,o,d);float t=150-h.t/K;dep+=t;gn=gn+q.n;v3 bp=toB(q.p);gd+=dot(bp,q.cut?v3{1,0,0}:q.n);
   if(k<max(4,SP/4)){float len=h.t,near=0;{Hit g;(void)g;}float u=len-r.f()*min(len,120*K);v3 p=o+d*u;v3 pb=toB(p);if(pb.x<84&&pb.y<84&&pb.z<109&&pb.y>-36){Hit g;if(!trace(p,S,1e4,THRU,g)){float x=slot(p);int bin=min(2,(int)(x*3));float e=min(len/K,120.f)/60;(bin==0?be.x:bin==1?be.y:be.z)+=e;}}(void)near;}
   if(h.m==WATER){wc++;wt+=1;v3 rd=h.ax==2?v3{d.x,d.y,-d.z}:d;Hit g;if(h.ax==2&&trace(q.p,rd,1e4,1u<<GHOST,g)){Skin z=meet(g,q.p,rd);Out L=shadeSkin(z,leafy(g.m),r);v3 t2=tint(g);ra=ra+t2*(L.a+L.b*.0f);rs=rs+t2*L.s+t2*L.b;rr+=L.ar;rw+=L.aw;}else ra=ra+v3{.006f,.009f,.010f};
     v3 f=nrm({d.x*.75f,d.y*.75f,d.z*1.30f});if(!trace(q.p+d*.05f,f,1e4,1u<<WATER|1u<<GHOST,g))continue;float D2=g.t/K;v3 th{expf(-D2*.13f),expf(-D2*.055f),expf(-D2*.062f)};Skin z=meet(g,q.p+d*.05f,f);Out L=gather(z.p,z.n,leafy(g.m),r);v3 t2=tint(g)*th;float sc=1-expf(-D2*.10f);v3 scat{.012f,.040f,.036f};al=al+v3{1,1,1};a=a+t2*L.a+scat*L.a*sc;s=s+t2*L.s+scat*L.s*(sc*.8f);b=b+t2*L.b+scat*L.b*sc;ar+=L.ar;aw+=L.aw;continue;}
   v3 t2=tint(h);if(q.cut&&q.deep>.03f)t2=t2*(1-.34f*min(1.f,q.deep*6));al=al+t2;Out L=shadeSkin(q,leafy(h.m),r);a=a+L.a;b=b+L.b;s=s+t2*L.s;ar+=L.ar;aw+=L.aw;}
  float k=1.f/SP;auto P=[&](vector<float>&f,v3 q,float w){f[i*3]=q.x*w;f[i*3+1]=q.y*w;f[i*3+2]=q.z*w;};P(A,a,k);P(Su,s,k);P(Bo,b,k);P(Al,al,k);P(Be,be,1.f/max(4,SP/4));float w=max(1,wc);P(Ra,ra,1/w);P(Rs,rs,1/w);Gd[i*4]=gn.x*k;Gd[i*4+1]=gn.y*k;Gd[i*4+2]=gn.z*k;Gd[i*4+3]=gd*k;
  M[i*4]=255*wt*k;M[i*4+1]=min(255.f,max(0.f,(dep*k+90)/180*255));M[i*4+2]=aw>0?255*min(1.f,ar/aw):255;M[i*4+3]=rw>0?255*min(1.f,rr/rw):255;}
  if(++done%max(1,HH/10)==0)fprintf(stderr,"%d%% ",done*100/HH);});fprintf(stderr,"\ntraced, cpu %.0fs\n",(clock()-t0)/1e6);
 // sky and bounced light are soft: smooth them along each flat face, never across an edge
 auto smooth=[&](vector<float>&f){vector<float> g(f.size());for(int it=0;it<4;it++){int st=1<<it;parx(0,HH,[&](int y){for(int x=0;x<W;x++){size_t i=(size_t)y*W+x;float s[3]={0,0,0},w=0;const float*n=&Gd[i*4];float L=sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++){int X=x+b*st,Y=y+a*st;if(X<0||Y<0||X>=W||Y>=HH)continue;size_t j=(size_t)Y*W+X;const float*m=&Gd[j*4];float dn=(n[0]-m[0])*(n[0]-m[0])+(n[1]-m[1])*(n[1]-m[1])+(n[2]-m[2])*(n[2]-m[2]);float dp=fabsf(n[3]-m[3]);if(M[i*4]!=M[j*4]&&(M[i*4]<128)!=(M[j*4]<128))continue;float q=expf(-dn*9-dp*3.2f)*(a?abs(a)==1?.25f:.0625f:.375f)*(b?abs(b)==1?.25f:.0625f:.375f);(void)L;w+=q;for(int k=0;k<3;k++)s[k]+=f[j*3+k]*q;}for(int k=0;k<3;k++)g[i*3+k]=s[k]/w;}});f.swap(g);}};
 smooth(A);smooth(Bo);for(size_t i=0;i<A.size();i++){A[i]*=Al[i];Bo[i]*=Al[i];}
 auto raw=[&](const char*n,vector<float>&f){FILE*F=fopen((out+n+".raw").c_str(),y0?"ab":"wb");fwrite(f.data(),4,f.size(),F);fclose(F);};raw("amb",A);raw("sun",Su);raw("bou",Bo);raw("ra",Ra);raw("rs",Rs);raw("beam",Be);FILE*F=fopen((out+"mask.raw").c_str(),y0?"ab":"wb");fwrite(M.data(),1,M.size(),F);fclose(F);fprintf(stderr,"done %.0fs cpu\n",(clock()-t0)/1e6);}
