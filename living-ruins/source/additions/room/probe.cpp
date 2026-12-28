// Light along the short walk inside the hidden room, in the same form as the court's walk.
#define PROBE
static int probe();
#include "chamber.cpp"
static int probe(){struct P{float x,y;};vector<P> c={{-43,46},{-30,46},{-12,46},{-3,45},{1.5f,41},{3,35},{3,26.5f}},p;
 for(size_t i=0;i+1<c.size();i++)for(int k=0;k<200;k++){float t=k/200.f;auto g=[&](int j){return c[min(max(j,0),(int)c.size()-1)];};P a=g(i-1),b=g(i),d=g(i+1),e=g(i+2);auto q=[&](float A,float B,float D,float E){return .5f*(2*B+(D-A)*t+(2*A-5*B+4*D-E)*t*t+(3*B-A-3*D+E)*t*t*t);};p.push_back({q(a.x,b.x,d.x,e.x),q(a.y,b.y,d.y,e.y)});}
 vector<P> o={p[0]};float acc=0;for(size_t i=1;i<p.size();i++){acc+=hypotf(p[i].x-p[i-1].x,p[i].y-p[i-1].y);if(acc>=2){acc-=2;o.push_back(p[i]);}}
 printf("[");for(size_t i=0;i<o.size();i++){Rng r{(uint32_t)i*7919u+13u};v3 up{0,0,0},sd{0,0,0},bo{0,0,0};int sv[3]={0,0,0};const int M=1500;for(int q=0;q<3;q++)for(int s=0;s<200;s++){v3 w=toF({o[i].x+(r.f()-.5f)*4,o[i].y+(r.f()-.5f)*4,4+(q==0?2.5f:q==1?8.f:14.5f)+(r.f()-.5f)*3});sv[q]+=see(w,jit(S,.03f,r),1e4,r)>.4f;}
  for(int s=0;s<M;s++){bool u=s&1;v3 n=u?v3{0,0,1}:(s>>1)&1?v3{1,0,0}:v3{0,(s>>2)&1?1.f:-1.f,0};v3 w=toF({o[i].x,o[i].y,8+r.f()*10});Out L=gather(w,n,false,r);if(u)up=up+L.a;else sd=sd+L.a;bo=bo+L.b;}up=up*(200.f/M);sd=sd*(200.f/M);bo=bo*(100.f/M);
  float ce=30;for(int q=32;q<120;q++){v3 f=toF({o[i].x,o[i].y,4});u8 m=get(f.x,f.y,f.z+q);if(m&&m!=GHOST&&!leafy(m)){ce=q/4.f;break;}}
  v3 g=toF({o[i].x,o[i].y,4.1f});bool ok=true;for(int a=-8;a<=8;a++)for(int b=-8;b<=8;b++)if(get(g.x+a,g.y+b,(int)((3.2f+OZ)*K))==AIR)ok=false;if(!ok)fprintf(stderr,"edge near %zu (%.0f,%.0f)\n",i,o[i].x,o[i].y);
  printf("%s%d,%d,40,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,0,0,0,0,5,%d",i?",":"",(int)lrintf(o[i].x*10),(int)lrintf(o[i].y*10),sv[0]/2,sv[1]/2,sv[2]/2,(int)(up.x*100+.5),(int)(up.y*100+.5),(int)(up.z*100+.5),(int)(sd.x*100+.5),(int)(sd.y*100+.5),(int)(sd.z*100+.5),(int)(bo.x*100+.5),(int)(bo.y*100+.5),(int)(bo.z*100+.5),(int)ce);}printf("]\n");fprintf(stderr,"%zu samples\n",o.size());return 0;}
