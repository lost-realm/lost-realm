// Lays the wanderer's walk over the real block world, checks it, and reads the light along it.
#define main render_main
#include "../render.cpp"
#undef main
#include "secret.h"
struct P2{float x,y;};
static bool leaf(u8 m){return (m>=GOLD&&m<=OLIVE)||m==PAD||m==FLOWER||m==FALL;}
static int stand(int x,int y,int near){ // height one stands on, closest to `near`
  for(int d=0;d<=7;d++)for(int s:{1,-1}){int z=near+d*s;u8 a=get(x,y,z-1),b=get(x,y,z);if(a&&!leaf(a)&&a!=WATER&&(!b||leaf(b))){bool ok=true;for(int k=1;k<12&&ok;k++){u8 q=get(x,y,z+k);if(q&&!leaf(q))ok=false;}if(ok)return z;}}
  return -1;}
static vector<P2> spline(const vector<P2>&p,float step){vector<P2> o;int n=p.size();float acc=0;P2 prev=p[0];o.push_back(prev);for(int i=0;i<n-1;i++){P2 a=i?p[i-1]:P2{2*p[0].x-p[1].x,2*p[0].y-p[1].y},b=p[i],c=p[i+1],d=i+2<n?p[i+2]:P2{2*c.x-b.x,2*c.y-b.y};
  auto kn=[](P2 u,P2 v){return powf(hypotf(u.x-v.x,u.y-v.y),.5f)+1e-4f;};float t0=0,t1=kn(a,b),t2=t1+kn(b,c),t3=t2+kn(c,d);for(int s=1;s<=400;s++){float t=t1+(t2-t1)*s/400;auto L=[&](P2 u,P2 v,float ta,float tb){float k=(t-ta)/(tb-ta);return P2{u.x+(v.x-u.x)*k,u.y+(v.y-u.y)*k};};P2 A1=L(a,b,t0,t1),A2=L(b,c,t1,t2),A3=L(c,d,t2,t3),B1=L(A1,A2,t0,t2),B2=L(A2,A3,t1,t3),C1=L(B1,B2,t1,t2);acc+=hypotf(C1.x-prev.x,C1.y-prev.y);prev=C1;if(acc>=step){acc-=step;o.push_back(C1);}}}return o;}
int main(int c,char**v){
 pal[STONE]=hex(0xa9ac98);pal[PALE]=hex(0xd8d2b8);pal[TILE]=hex(0x8a5a45);pal[SOIL]=hex(0x3a2c1c);pal[GOLD]=hex(0xa8652a);pal[RED]=hex(0xb0401f);pal[BROWN]=hex(0x7a4a24);pal[OLIVE]=hex(0x5c5228);pal[TRUNK]=hex(0x4a382a);pal[FLOOR]=hex(0x6f7a5c);pal[FLOWER]=hex(0xf0c4c0);pal[LAMP]=hex(0xe8dcc0);pal[WOOD]=hex(0x3c2a20);pal[FALL]=hex(0xeaf4f0);
 G=(u8*)malloc((size_t)NX*NY*NZ);FILE*wf=fopen("/tmp/world.bin","rb");size_t k=0;fread(G,(size_t)NX*NY*NZ,1,wf);fread(&k,8,1,wf);lamps.resize(k);fread(lamps.data(),sizeof(Lamp),k,wf);fclose(wf);passage();
 B=(u8*)calloc(BX*BY*BZ,1);parx(0,NX,[&](int x){for(int y=0;y<NY;y++)for(int z=0;z<NZ;z++)if(G[I(x,y,z)])B[((x>>3)*BY+(y>>3))*BZ+(z>>3)]=1;});
 vector<vector<P2>> W={
  {{240,-36},{224,-14},{196,-3},{174,-7},{152,-9.5},{132,-10},{112,-5},{84,3},{63,17},{52,39},{32,56.5},{10,64.5},{-14,63.5},{-36,52},{-50,31},{-54,13},{-70,2},{-124,0},{-178,0},{-203,10},{-206.5,40},{-206.5,90},{-206.5,150},{-202,184},{-182,203},{-150,206},{-120,208.5},{-90,206},{-48,205},{0,204},{56,204},{102,206},{150,208.5},{180,208},{212,205},{234,192},{230,172},{224,150},{224,128},{223.5,112},{224.5,92},{224.5,60},{230,24},{240,-8},{240,-36}},
  {{-184,0},{-200,-6},{-206.5,-28},{-207,-90},{-206,-150},{-202,-186},{-198,-214},{-197.5,-234},{-190,-244},{-176,-245},{-162,-245}},
  {{-252,-85},{-236,-85},{-222,-86},{-209,-98},{-207,-120}}};
 const char*N[]={"walk","secret","arcade"};printf("window.WANDER_PATH={step:2");
 for(int w=0;w<3;w++){auto p=spline(W[w],2);int n=p.size();vector<float> h(n);vector<int> bad;float H=100;for(int i=0;i<n;i++){int X=p[i].x+O,Y=p[i].y+O;int z=stand(X,Y,(int)(H+.5f));float s=0;int m=0;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){int q=stand(X+a,Y+b,(int)(H+.5f));if(q>0){s+=q;m++;}}if(!m){bad.push_back(i);h[i]=H;}else{h[i]=s/m;H=h[i];}(void)z;}
  {auto hh=h;for(int i=0;i<n;i++){vector<float> q;for(int k=-4;k<=4;k++)if(i+k>=0&&i+k<n)q.push_back(hh[i+k]);sort(q.begin(),q.end());h[i]=q[q.size()/2];}hh=h;for(int i=1;i<n-1;i++)h[i]=(hh[i-1]+2*hh[i]+hh[i+1])/4;}
  // clearance: nearest wall, rail or edge
  float worst=99;vector<float> cl(n);for(int i=0;i<n;i++){float c0=9;for(int a=-9;a<=9;a++)for(int b=-9;b<=9;b++){float d=hypotf(a,b);if(d>=c0)continue;int q=stand(p[i].x+O+a,p[i].y+O+b,h[i]+.5f);if(q<0||fabsf(q-h[i])>4.5f)c0=d;}cl[i]=c0;if(c0<worst)worst=c0;if(c0<2.6f)fprintf(stderr,"%s tight at %d (%.0f,%.0f) h %.1f clear %.1f\n",N[w],i,p[i].x,p[i].y,h[i],c0);}
  fprintf(stderr,"%s: %d samples, %.0f blocks, worst clearance %.1f, holes %zu\n",N[w],n,n*2.f,worst,bad.size());for(int i:bad)fprintf(stderr," hole %d (%.0f,%.0f)\n",i,p[i].x,p[i].y);
  vector<std::string> rows(n);parx(0,n,[&](int i){Rng r{(uint32_t)i*7919u+13u};float X=p[i].x+O,Y=p[i].y+O;float sv[3];for(int q=0;q<3;q++){int hit=0;const int M=96;for(int s=0;s<M;s++){v3 o{X+(r.f()-.5f)*4,Y+(r.f()-.5f)*4,h[i]+(q==0?2.5f:q==1?8.f:14.5f)+(r.f()-.5f)*3};hit+=vis(o,jit(sunD,.03f,r),1e4,r)>.4f;}sv[q]=hit/(float)M;}
   v3 up{0,0,0},side{0,0,0},bo{0,0,0};const int M=700;for(int s=0;s<M;s++){v3 o{X+(r.f()-.5f)*3,Y+(r.f()-.5f)*3,h[i]+4+r.f()*11};bool u=s&1;int ax=u?2:((s>>1)&1),sg=u?1:((s>>2)&1)?1:-1;Lit L=light(o,ax,sg,LAMP,r,false);v3 n=ax==2?v3{0,0,(float)sg}:ax==0?v3{(float)sg,0,0}:v3{0,(float)sg,0};float c0=max(0.f,dot(n,sunD));(void)c0;if(u)up=up+L.amb;else side=side+L.amb;}
   // light bounced off sunny stone, without the direct sun
   for(int s=0;s<400;s++){v3 o{X,Y,h[i]+4+r.f()*11};int ax=s%3,sg=(s/3)&1?1:-1;if(ax==2)sg=1;v3 d=cosine(ax,sg,r);Hit g;if(trace(o,d,1e4,1u<<LAMP|1u<<FALL,g)){v3 q=o+d*(g.t-.02f);int s2=(g.ax==2?d.z:g.ax==0?d.x:d.y)>0?-1:1;v3 nn=g.ax==2?v3{0,0,(float)s2}:g.ax==0?v3{(float)s2,0,0}:v3{0,(float)s2,0};float cc=dot(nn,sunD);if(cc>0)bo=bo+(g.m==WATER?v3{.05f,.12f,.11f}:albedo(g))*sunC*(cc*vis(q,sunD,1e4,r));}}
   up=up*(2.f/M);side=side*(2.f/M);bo=bo*(1/400.f);v3 ld{0,0,0};float li=0;for(auto&l:lamps){v3 d{l.x-X,l.y-Y,l.z-h[i]-9};float D=sqrtf(dot(d,d));d=d*(1/D);Hit g;if(trace({X,Y,h[i]+9},d,D-4,1u<<WATER|1u<<LAMP|1u<<FALL,g))continue;float e=l.p*900/(D*D+60)*.35f;li+=e;ld=ld+d*e;}if(li>0)ld=ld*(1/li);
   float ed=30;for(int s=1;s<43;s++){int q=stand(X+s*.7071f,Y+s*.7071f,h[i]+.5f);if(q<0&&get(X+s*.7071f,Y+s*.7071f,h[i]-6)==AIR){ed=s;break;}}
   int ce=30;for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++)for(int q=8;q<30;q++){u8 m=get(X+a,Y+b,h[i]+.5f+q);if(m&&!leaf(m)){ce=min(ce,q);break;}}
   char b[300];snprintf(b,300,"%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d",(int)lrintf(p[i].x*10),(int)lrintf(p[i].y*10),(int)lrintf(h[i]*10),(int)(sv[0]*100),(int)(sv[1]*100),(int)(sv[2]*100),(int)(up.x*100),(int)(up.y*100),(int)(up.z*100),(int)(side.x*100),(int)(side.y*100),(int)(side.z*100),(int)(bo.x*100),(int)(bo.y*100),(int)(bo.z*100),(int)(li*100),(int)(ld.x*100),(int)(ld.y*100),(int)(ld.z*100),(int)ed,ce);rows[i]=b;});
  printf(",\n%s:[",N[w]);for(int i=0;i<n;i++)printf("%s%s",i?",":"",rows[i].c_str());printf("]");}
 printf("};\n");}
