// The one thing added to the court for the hidden passage: old slabs over the gap inside the arch beside the waterfall,
// a low doorway that turns behind the water, and a lamp nobody can see directly. Called after build() and nature().
static void passage(){
  // slabs across the gap, uneven and worn
  vol(-209,-186,-262,-211,88,101,[](int x,int y,int z){int k=(y+300)/9;int top=99+((hs(k,3,7)>>9)&1);if(z>=top)return -1;if((y+300)%9==0&&z>top-3&&hf(x,y,z)<.7f)return -1;if(x>-190&&hf(x>>1,y>>1,z>>1)<.35f)return -1;return z>top-4?(int)PALE:(int)STONE;});
  // the low door towards the back of the waterfall
  vol(-188,-150,-256,-234,100,130,[](int,int y,int z){return arch(y+245,z,8,116)?(int)AIR:-1;});
  vol(-188,-150,-256,-234,96,100,[](int,int,int){return (int)STONE;});
  // moss and ivy that found the way in
  vol(-209,-180,-262,-206,99,103,[](int x,int y,int z){if(get(x+O,y+O,z)!=AIR||get(x+O,y+O,z-1)==AIR)return -1;float f=fbm(x*.09f,y*.09f,4,3);return f>.61f&&hf(x,y,z)<.5f?(int)OLIVE:hf(x,y,z)<.03f?(int)RED:-1;});
  lamps.push_back({O-174.f,O-245.f,113.f,2.4f});
}
