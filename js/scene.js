/* The picture is stored as separate light (open sky, sun, lamps, reflections) plus a map of heights and water.
   The page mixes them live, so light, clouds, water, fish and leaves can all move. */
(() => {
  const $ = s => document.querySelector(s), root = document.documentElement, cv = $('#view'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const HW = 357.143, HH = 267.857, RT = Math.SQRT1_2, SA = .587785, CA = .809017, ZN = 336, POND = 80, CANAL = 24; // the camera of the picture, in blocks
  const toScreen = (x, y, z) => { const a = x - 640, b = y - 640, c = z - 104; return [(b - a) * RT, -(a + b) * SA * RT + c * CA, (a + b) * CA * RT + c * SA]; };
  const toWorld = (sx, sy, z) => { const t = (z - 104 - CA * sy) / SA; return [640 - RT * sx - SA * RT * sy + CA * RT * t, 640 + RT * sx - SA * RT * sy + CA * RT * t]; };
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) { words(); $('#bar').hidden = true; return; }

  /* ---- shaders ---- */
  const HEAD = `#version 300 es
precision highp float;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
uniform highp sampler2D noise;
float n(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(noise,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}
`;
  const SCENE = HEAD + `
uniform sampler2D amb,sun,lamp,refl,mask,fish;uniform vec2 res;uniform vec3 view;uniform float time,cloud;uniform vec3 cSun,cAmb;uniform float kLamp,haze,still;uniform vec4 rip[12];out vec4 o;
uniform sampler2D hero,heroR,heroS;uniform vec4 hBox,rBox,sBox,foot0,foot1,mark,glow;uniform vec3 sA,sB,sD,hAt,hLamp;uniform vec2 hUp;
const vec2 HALF=vec2(357.143,267.857);
vec3 sq(vec3 c){return c*c;}
vec2 uvOf(vec2 s){return vec2(s.x,-s.y)/(HALF*2.)+.5;}
vec2 ground(vec2 s,float z){float t=(z-104.-.809017*s.y)/.587785;return vec2(640.-.707107*s.x,640.+.707107*s.x)-.415627*s.y+.572061*t;}
vec4 figure(sampler2D t,vec4 b,vec2 s){vec2 u=(s-b.xy)/b.z*.5+.5;if(b.w<.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);vec4 c=textureLod(t,u,0.);if(c.a<.004)return vec4(0.);vec3 k=c.rgb/c.a;return vec4(k*k*4.*c.a,c.a);}
// shadow from the sun (x) and the dark under his feet (y), for a place in the court
vec2 under(vec2 s,vec2 g,float z){if(hBox.w<.5||length(g-hAt.xy)>34.)return vec2(0.);float zg=hAt.z+dot(g-hAt.xy,hUp);if(abs(z-zg)<4.5){z=zg;g=ground(s,z);}vec3 r=vec3(g,z)-hAt;vec2 u=(vec2(dot(r,sA),dot(r,sB))/sBox.z-sBox.xy)*.5+.5;float me=dot(r,sD)/40.*.5+.5,k=0.;if(u.x>.02&&u.y>.02&&u.x<.98&&u.y<.98){float a=h(gl_FragCoord.xy)*6.283;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));float soft=.004+.016*clamp((textureLod(heroS,u,0.).r-me)*2.5,0.,1.);for(int i=0;i<8;i++){float q=float(i)+.5;vec2 e=m*vec2(cos(q*2.4),sin(q*2.4))*sqrt(q/8.)*soft;k+=step(me+.010,textureLod(heroS,u+e,0.).r);}k/=8.;}
  vec3 p=vec3(g,z);vec3 a=p-foot0.xyz,b=p-foot1.xyz;float c=.62*max(exp(-dot(a,a)/2.6)*foot0.w,exp(-dot(b,b)/2.6)*foot1.w)+.26*exp(-dot(r.xy,r.xy)/20.)*exp(-abs(r.z)*.25);return vec2(k,min(c,.8));}
// signs cut into an old column
float signs(vec2 s){float a=(s.x-182.43)/4.7;if(abs(a)>.93)return 0.;a=asin(a);float z=104.+(s.y+(127.+6.65*cos(a))*.415627)/.809017;vec2 q=vec2(a*4.4/2.9,(z-108.)/3.7);vec2 i=floor(q),f=fract(q);float k=0.;for(int j=0;j<3;j++){float e=float(j);vec2 A=floor(vec2(h(i+e*3.1),h(i+e*5.7+1.))*3.)*.28+.22,B=floor(vec2(h(i+e*7.3+2.),h(i+e*2.9+4.))*3.)*.28+.22;vec2 v=B-A;float t=clamp(dot(f-A,v)/max(dot(v,v),.001),0.,1.);k=max(k,1.-smoothstep(.055,.13,length(f-A-v*t)));}return k*step(112.,z)*step(z,141.4)*step(.12,h(i+3.3));}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
void main(){
  vec2 px=gl_FragCoord.xy-res*.5,s=px*view.z+view.xy,uv=uvOf(s);vec4 m=texture(mask,uv);float z=m.g*336.;vec2 g=ground(s,z);
  // leaves breathe with the wind
  float leaf=smoothstep(.3,.5,m.b)*(1.-smoothstep(.55,.7,m.b));if(leaf>.01){vec2 w=vec2(n(g*.05+vec2(time*.55,0.))-.5,n(g*.06+vec2(3.,time*.5))-.5)+.5*vec2(n(g*.3+time*1.3)-.5,n(g*.33-time*1.1)-.5);uv+=leaf*w*vec2(3.4,2.4)/(HALF*2.)*still;}
  float shade=smoothstep(.30,.62,fbm(g*.0042+vec2(time*.013,-time*.009)));shade=mix(1.,.22+.78*shade,cloud);
  float seen=mark.w*exp(-dot(vec3(g,z)-mark.xyz,vec3(g,z)-mark.xyz)*.0011);shade=mix(shade,1.12,clamp(seen,0.,1.));vec2 dk=under(s,g,z);
  float water=smoothstep(.35,.75,m.r),fall=smoothstep(.72,.9,m.b);vec3 S=cSun*shade;
  vec3 col;
  if(water>.01){
    float lvl=z>150.?217.:z>50.?80.:24.;vec2 q=ground(s,lvl);float run=lvl>150.?1.:0.;vec2 fl=run>0.?vec2(time*9.,0.):vec2(0.);
    vec2 e=vec2(.6,0.);vec2 a=q*.085+fl*.085+vec2(time*.10,time*.07),b=q*.21-vec2(time*.16,-time*.11)+fl*.2;
    vec2 N=vec2(n(a+e.xy)-n(a-e.xy),n(a+e.yx)-n(a-e.yx))*.8+vec2(n(b+e.xy)-n(b-e.xy),n(b+e.yx)-n(b-e.yx))*.4;
    float d0=length(q-vec2(511.,434.));if(lvl>50.&&lvl<150.){float k=exp(-d0*.022);N+=normalize(q-vec2(511.,434.))*sin(d0*.45-time*4.)*k*.9;}
    float ring=0.;for(int i=0;i<12;i++){vec4 r=rip[i];if(r.w<=0.)continue;float age=time-r.z;float d=length(q-r.xy),f=age*15.;float k=exp(-abs(d-f)*.22)*exp(-age*.9)*r.w*step(abs(lvl-(r.w>5.?24.:80.)),1.);k=min(k,1.);float v=sin((d-f)*.75);N+=(q-r.xy)/(d+.5)*v*k*1.1;ring+=max(0.,v)*k;}
    vec2 off=vec2(N.y-N.x,-(N.x+N.y)*.6);vec2 u2=uv+off*3.2/(HALF*2.)*vec2(1.,-1.)*still;if(texture(mask,u2).r<.5)u2=uv;
    vec3 A=sq(texture(amb,u2).rgb),B=sq(texture(sun,u2).rgb)*2.5,L=sq(texture(lamp,u2).rgb)*4.;
    // thin moving threads of light, as in shallow running water
    vec2 c=q*.055+N*.55;float t1=1.-abs(n(c+vec2(time*.06,time*.03))*2.-1.),t2=1.-abs(n(c*1.7+vec2(-time*.05,time*.07)+4.)*2.-1.);float th=pow(t1,16.)*.8+pow(t2,18.)*.6;
    float lit=smoothstep(.0,.12,dot(B,vec3(.33)));
    vec3 base=A*cAmb*1.05+B*S+L*kLamp;base+=vec3(.42,.62,.52)*th*(S*lit*.55+cAmb*.10+dot(L,vec3(.33))*kLamp*.5);
    vec4 F=texture(fish,gl_FragCoord.xy/res+off*2.6/view.z/res);vec3 fc=F.rgb*(cAmb*.42+S*(.28+.55*lit)+vec3(1.,.6,.3)*kLamp*.10);base=mix(vec3(dot(base,vec3(.3,.55,.15))),base,.80);base=mix(base,fc/max(F.a,.001),F.a*.94);
    vec2 u3=uv+off*vec2(5.,11.)/(HALF*2.)*still;vec3 Q=sq(texture(refl,u3).rgb)*2.;Q=mix(Q,vec3(dot(Q,vec3(.3,.5,.2)))*vec3(.60,.92,.80),.62);
    Q*=cAmb*.55+S*.45;vec3 up=sq(textureLod(lamp,uv+off*vec2(4.,16.)/(HALF*2.)-vec2(0.,.022),3.).rgb)*4.;
    vec4 HR=figure(heroR,rBox,s+off*vec2(3.2,-5.5)*still);Q=mix(Q,HR.rgb*vec3(.80,1.,.92),HR.a*.92);
    float fr=(.17+.24*clamp(length(N),0.,1.))*(1.-.6*F.a);col=mix(base,Q,fr)+up*kLamp*.5;col+=(cAmb*.10+S*.25)*ring*.5;
    if(lvl>50.&&lvl<150.){float k=exp(-d0*.05);float fo=smoothstep(.52-.35*k,.95,n(q*.35-normalize(q-vec2(511.,434.))*time*2.2)*.6+n(q*.9+time*.7)*.4)*k*1.6;col=mix(col,(cAmb*.45+S*.4)*vec3(.86,.95,.92),clamp(fo,0.,.9));}
    if(run>0.){float st=pow(n(vec2(q.x*.05+time*.8,q.y*.5)),3.);col+=(cAmb*.2+S*.35)*st*.7;}
    if(water<.99){vec3 dry=sq(texture(amb,uv).rgb)*cAmb+sq(texture(sun,uv).rgb)*2.5*S+sq(texture(lamp,uv).rgb)*4.*kLamp;col=mix(dry,col,water);}
  }else{
    vec3 B=sq(texture(sun,uv).rgb)*2.5,A=sq(texture(amb,uv).rgb),L=sq(texture(lamp,uv).rgb)*4.;if(seen>.02){float on=smoothstep(.15,.8,seen)*step(z,146.)*step(length(g-vec2(574.5,832.5)),9.),c=signs(s)*on,e=signs(s+vec2(.25,-.45))*on;float d=1.-.66*c;B*=d+.40*max(0.,e-c)+.38*seen;A*=d+.22*seen;}
    col=A*cAmb*(1.-dk.y)+B*S*(1.-.86*dk.x)*(1.-.45*dk.y)+L*(kLamp*(.93+.07*n(vec2(time*5.,floor(g.x*.02))))+glow.w*exp(-dot(s-glow.xy,s-glow.xy)/(glow.z*glow.z)));
    if(hBox.w>.5&&kLamp>.01){vec3 d=vec3(g,z)-hLamp;float q=dot(d,d);if(q<4000.)col+=A*vec3(1.,.52,.20)*kLamp*(1.-.5*dk.y)*260./(q+52.)*(.94+.06*n(vec2(time*6.,1.)));}
    if(fall>0.){float v=n(vec2(g.x*.55-g.y*.2,z*.045+time*2.6))*.6+n(vec2(g.x*1.3,z*.10+time*4.2))*.4;col=mix(col,(cAmb*.40+S*.34)*(.25+1.35*v*v*1.6)*vec3(.86,.97,.95)+vec3(.02,.05,.05),fall*still);}
  }
  // spray, air and glow
  vec2 fs=vec2((434.-511.)*.707107,-(511.+434.-1280.)*.415627+(84.-104.)*.809017);float md=length((s-fs)*vec2(1.,1.5));float mist=md>110.?0.:exp(-md*.045)*(.35+.65*fbm(s*.05+vec2(time*.05,-time*.35)));col=mix(col,cAmb*.42+S*.30,clamp(mist*.62,0.,.8));
  vec3 gl1=sq(textureLod(lamp,uv,4.).rgb)*4.,gl2=sq(textureLod(lamp,uv,6.).rgb)*4.;col+=(gl1*.7+gl2*1.6)*kLamp;
  vec3 soft=sq(textureLod(sun,uv,4.5).rgb)*2.5*S+sq(textureLod(amb,uv,4.5).rgb)*cAmb;col=mix(col,max(col,soft*1.15),.30);
  vec4 HE=figure(hero,hBox,s);col=col*(1.-HE.a)+HE.rgb;if(HE.a>.01)col=mix(col,max(col,soft*.8),.10);
  float far=clamp(.5+s.y/(HALF.y*2.),0.,1.);float air=haze*(.18+.9*far*far)*(.55+.75*fbm(s*.007+vec2(time*.012,0.)))+haze*.35*smoothstep(95.,10.,z);col=mix(col,cAmb*vec3(.40,.44,.40)+cSun*vec3(.16,.14,.10),clamp(air,0.,.85));
  // finish: muted colour, green shade, cream light
  col*=.74;float l=dot(col,vec3(.3,.55,.15));col=mix(vec3(l),col,.80);col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(col,vec3(1./2.2));l=dot(col,vec3(.3,.55,.15));
  col=mix(col*vec3(.95,1.02,.94)+vec3(.020,.030,.022),col*vec3(1.02,1.,.93),smoothstep(.1,.75,l));vec2 vg=px/res;col*=1.-dot(vg,vg)*.62;col+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.022;o=vec4(col,1.);}`;
  const QUAD = `#version 300 es
layout(location=0)in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const SPR_V = `#version 300 es
layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in vec4 b;out vec4 A,B;void main(){A=a;B=b;gl_Position=vec4(p,0.,1.);}`;
  // A: place on the sprite x,y, seed, phase; B: colour and strength
  const FISH_F = HEAD + `in vec4 A,B;out vec4 o;void main(){float l=A.x,w=A.y+sin(l*2.2+A.w)*.10*(1.15-l);float c=clamp((l+1.)*.5,0.,1.);float body=.25*pow(max(0.,sin(3.1416*pow(min(c/.95,1.),1.45))),.8);float tail=step(l,-.5)*step(-1.,l)*(.05+.30*pow(clamp((-.5-l)/.5,0.,1.),1.1));float fork=smoothstep(.0,.10,abs(w)-.13*clamp((-.74-l)/.26,0.,1.));float d=max(body-abs(w),(tail-abs(w))*fork);vec2 f=vec2(l-.32,abs(w)-.24);f=vec2(f.x+f.y*.9,f.y);float fin=.10-length(f*vec2(1.,.7));float a=smoothstep(0.,.07,d),af=smoothstep(0.,.08,fin)*.55+smoothstep(-.05,.06,tail-abs(w))*fork*.45*step(l,-.4);if(B.a<0.){o=vec4(0.,0.,0.,max(a,af)*.34);return;}
    float sp=n(vec2(l*2.3+A.z*17.,w*3.+A.z*5.));vec3 k=mix(vec3(1.05,.98,.88),B.rgb,smoothstep(.34,.44,sp));if(fract(A.z*7.3)>.6)k=mix(k,vec3(.09,.09,.10),smoothstep(.66,.70,n(vec2(l*3.+A.z*9.,w*4.+2.))));k*=.72+.5*smoothstep(.0,.14,body-abs(w));float al=max(a,af);o=vec4(k*al,al)*B.a;}`;
  const AIR_F = HEAD + `in vec4 A,B;out vec4 o;void main(){float a;if(A.w<.5){float w=.46*(1.-A.x*A.x)*(1.+.25*sin(A.x*9.));a=smoothstep(0.,.14,w-abs(A.y));}else{float fl=A.z;float x=abs(A.x);float y=A.y-(x*(1.-x)*1.7*fl);float wing=.16*(1.-x)+.03;a=smoothstep(0.,.10,wing-abs(y))*step(x,1.);a=max(a,smoothstep(0.,.1,.13-length(A.xy*vec2(1.6,.55))));}a*=B.a;o=vec4(B.rgb*a,a);}`;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); p.s = (p.s || []).concat(q); } gl.linkProgram(p); return p; }, U = {}, u = (p, n) => (p.u || (p.u = {}))[n] || (p.u[n] = gl.getUniformLocation(p, n));
  let pScene, pFish, pAir, fbo, ftex, W = 0, H = 0, map, mw, mh, tex = {};
  const vq = gl.createVertexArray(), bq = gl.createBuffer(); gl.bindVertexArray(vq); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const vs = gl.createVertexArray(), bs = gl.createBuffer(); gl.bindVertexArray(vs); gl.bindBuffer(gl.ARRAY_BUFFER, bs); [[0, 2, 0], [1, 4, 8], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });
  const data = new Float32Array(40000); let dn = 0;

  const grain = (() => { const t = gl.createTexture(), d = new Float32Array(65536).map(Math.random); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 256, 256, 0, gl.RED, gl.FLOAT, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; })();
  const useGrain = p => { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, grain); gl.uniform1i(u(p, 'noise'), 6); gl.activeTexture(gl.TEXTURE0); };

  /* ---- where we look ---- */
  const view = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, k: 1 }; let time = 0;
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, grade || (weak ? .5 : slow ? 1 : 2)), w = Math.round(r.width * d), h = Math.round(r.height * d); if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; gl.bindTexture(gl.TEXTURE_2D, ftex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); clamp(); view.x = view.tx; view.y = view.ty; }
  const unit = z => Math.min(HW * 2 / W, HH * 2 / H) / z; let slow = false, weak = false, wake = 0, grade = 0; // weak: no working graphics chip, so it only moves for a while after a touch
  function clamp() { const k = unit(view.tz), a = Math.max(0, HW - W * k / 2 - 3), b = Math.max(0, HH - H * k / 2 - 3); view.tx = Math.max(-a, Math.min(a, view.tx)); view.ty = Math.max(-b, Math.min(b, view.ty)); }
  const at = (cx, cy) => { const r = cv.getBoundingClientRect(), d = W / r.width; return [((cx - r.left) * d - W / 2) * view.k + view.x, (H / 2 - (cy - r.top) * d) * view.k + view.y]; };
  const look = (sx, sy) => { const x = Math.floor((sx / (HW * 2) + .5) * mw), y = Math.floor((.5 - sy / (HH * 2)) * mh); if (x < 0 || y < 0 || x >= mw || y >= mh) return null; const i = (y * mw + x) * 4; return { water: map[i] > 128, z: map[i + 1] * ZN / 255, leaf: map[i + 2] > 90 && map[i + 2] < 170 }; };

  /* ---- koi ---- */
  const R = Math.random, fish = [], ripples = Array.from({ length: 12 }, () => [0, 0, 0, 0]); let ri = 0, food = null;
  const ripple = (x, y, lvl, k = 1) => { ripples[ri = (ri + 1) % 12] = [x, y, time, lvl === CANAL ? 5 + k : k]; };
  const COL = [[1.05, .22, .02], [1.0, .16, .015], [1.05, .42, .04], [.95, .11, .03]];
  for (let i = 0; i < 17; i++) { const low = i > 12; fish.push({ low, x: low ? 910 + R() * 70 : 560 + R() * 260, y: low ? 520 + R() * 300 : i % 3 ? 740 + R() * 60 : 480 + R() * 50, a: R() * 6.28, s: 5 + R() * 3, len: 8.5 + R() * 4.5, ph: R() * 9, seed: R(), c: COL[i % 4], turn: 0, next: 0 }); }
  const blocked = (f, x, y) => { if (f.low) return x < 903 || x > 1000 || y < 440 || y > 960; if (x < 462 || x > 852 || y < 440 || y > 816) return true; return Math.hypot(x - 640, y - 640) < 92 || Math.hypot(x - 511, y - 440) < 44; };
  function swim(dt) { for (const f of fish) { if (time > f.next) { f.next = time + 1.5 + R() * 3; f.turn = (R() - .5) * 1.1; f.go = .6 + R() * .8; } let t = f.turn, sp = f.s * f.go; if (food && time - food.t < 7 && f.low === food.low) { const dx = food.x - f.x, dy = food.y - f.y, d = Math.hypot(dx, dy); if (d < 240) { let q = Math.atan2(dy, dx) - f.a; q = Math.atan2(Math.sin(q), Math.cos(q)); t = q * 2.2; sp = d > 12 ? 17 : 6; if (d < 7 && R() < dt * 2) ripple(f.x, f.y, f.low ? CANAL : POND, .5); } }
      for (const l of [14, 30]) { const X = f.x + Math.cos(f.a) * l, Y = f.y + Math.sin(f.a) * l; if (blocked(f, X, Y)) { const L = blocked(f, f.x + Math.cos(f.a + .9) * l, f.y + Math.sin(f.a + .9) * l); f.side = L ? -1 : blocked(f, f.x + Math.cos(f.a - .9) * l, f.y + Math.sin(f.a - .9) * l) ? 1 : f.side || 1; t = f.side * (l < 20 ? 2.4 : 1.2); break; } }
      f.w = (f.w || 0) + (t - (f.w || 0)) * Math.min(1, dt * 3); f.v = (f.v || sp) + (sp - (f.v || sp)) * Math.min(1, dt * 1.6); f.a += f.w * dt; const nx = f.x + Math.cos(f.a) * f.v * dt, ny = f.y + Math.sin(f.a) * f.v * dt; if (!blocked(f, nx, ny) || blocked(f, f.x, f.y)) { f.x = nx; f.y = ny; } else f.a += dt * 2; f.ph -= dt * (2.4 + f.v * .42); } }
  const ndc = p => [(p[0] - view.x) / view.k / W * 2, (p[1] - view.y) / view.k / H * 2];
  function quad(c, A, B) { for (const i of [0, 1, 2, 0, 2, 3]) { const q = c[i], s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i]; data[dn++] = q[0]; data[dn++] = q[1]; data[dn++] = s[0]; data[dn++] = s[1]; data[dn++] = A[0]; data[dn++] = A[1]; for (let k = 0; k < 4; k++) data[dn++] = B[k]; } }
  function fishQuads() { dn = 0; for (const sh of [1, 0]) for (const f of fish) { const z = (f.low ? CANAL : POND) - (sh ? 11 : 1), c = Math.cos(f.a) * f.len, s = Math.sin(f.a) * f.len, X = f.x + (sh ? -4 : 0), Y = f.y + (sh ? 5 : 0); quad([[-c + s, -s - c], [c + s, s - c], [c - s, s + c], [-c - s, -s + c]].map(([a, b]) => ndc(toScreen(X + a, Y + b, z))), [f.seed, f.ph], [...f.c, sh ? -1 : .96]); } }

  /* ---- leaves in the air, resting on the water, and birds ---- */
  const leaves = [], LC = [[.62, .33, .10], [.62, .18, .07], [.45, .25, .09], [.70, .45, .15]]; const spawn = (l, sx, sy, z, burst) => { const [x, y] = toWorld(sx, sy, z); Object.assign(l, { x, y, z, vx: burst ? (R() - .5) * 16 : 0, vy: burst ? (R() - .5) * 16 : 0, r: R() * 6.28, q: R() * 6.28, s: 1.5 + R() * 1.5, c: LC[R() * 4 | 0], on: 0, age: 0, fr: .7 + R() }); return l; };
  const drift = l => spawn(l, view.x + (R() - .5) * W * view.k * 1.2, view.y + (R() - .3) * H * view.k * 1.1, 190 + R() * 120); let birds = null, nextBirds = 9;
  function air(dt) { for (const l of leaves) { l.age += dt; if (!l.on) { const w = .8 + .5 * Math.sin(time * .3); l.q += dt * 2.4 * l.fr; l.vx += ((3 + Math.sin(l.q) * 9) * w - l.vx) * dt * 1.6; l.vy += ((4 + Math.cos(l.q * .8) * 7) * w - l.vy) * dt * 1.6; l.x += l.vx * dt; l.y += l.vy * dt; l.z -= (9 + 5 * Math.sin(l.q * 2)) * dt * l.fr; l.r += dt * (1.2 + Math.sin(l.q)); const p = toScreen(l.x, l.y, l.z), m = look(p[0], p[1]); l.hide = !m; if (m) { const d = (m.z - 104 - CA * p[1]) / SA; l.hide = d > p[2] + 14; if (l.age > .6 && Math.abs(m.z - l.z) < 3 && !l.hide) { l.on = 1; l.age = 0; l.w = m.water; if (m.water && l.z < 90) ripple(l.x, l.y, l.z > 50 ? POND : CANAL, .35); } } if (l.z < 14) l.die = true; } else if (l.w) { l.x += (1.2 + Math.sin(time * .4 + l.r)) * dt; l.y += Math.cos(time * .3 + l.r) * dt; l.r += dt * .15; } if (l.die || l.on && l.age > (l.w ? 9 : 4)) { l.die = false; drift(l); } }
    if (!birds && time > nextBirds) { birds = { t: 0, l: Array.from({ length: 6 }, (_, i) => [((i + 1) >> 1) * (i % 2 ? 1 : -1) * 13 + R() * 5, ((i + 1) >> 1) * 12 + R() * 6, R() * 6]) }; } if (birds) { birds.t += dt; if (birds.t > 17) { birds = null; nextBirds = time + 22 + R() * 20; } } }
  function airQuads(day) { dn = 0; const d = day, sq = (p, r, s, ay) => { const c = Math.cos(r) * s, q = Math.sin(r) * s; return [[-c + q, -q - c], [c + q, q - c], [c - q, q + c], [-c - q, -q + c]].map(([a, b]) => ndc([p[0] + a, p[1] + b * ay])); };
    for (const l of leaves) { if (l.hide) continue; const a = l.on ? Math.min(1, ((l.w ? 9 : 4) - l.age) * .8) : Math.min(1, l.age * 1.4), tw = l.on ? .62 : .35 + .65 * Math.abs(Math.sin(l.q * 1.7)); quad(sq(toScreen(l.x, l.y, l.z), l.r, l.s, tw), [0, 0], [l.c[0] * d[0], l.c[1] * d[1], l.c[2] * d[2], a * .95]); }
    if (birds) for (const b of birds.l) { const p = [-HW - 40 + birds.t * 52 + b[0] - b[1], -150 + birds.t * 21 + b[0] * .8 + Math.sin(birds.t * .7) * 14]; const g = (birds.t + b[2]) % 5 < 3.4 ? Math.sin(birds.t * 9 + b[2]) : .35; quad(sq(p, .1, 6.6, .85), [g, 1], [.86 * d[0], .86 * d[1], .82 * d[2], .92]); } }

  /* ---- the light of the hour ---- */
  const KEYS = [[0, [.80, .66, .50], [.62, .72, .78], .22, .46], [.36, [1, .95, .84], [.86, .95, .97], 0, .13], [.70, [1.12, .56, .25], [.50, .46, .58], .55, .26], [1, [.09, .14, .25], [.085, .135, .22], 1, .16]], hour = { v: .36, t: .36 };
  const mood = v => { let i = 0; while (i < 2 && v > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], k = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))), m = (p, q) => p + (q - p) * k; return { sun: a[1].map((x, j) => m(x, b[1][j])), amb: a[2].map((x, j) => m(x, b[2][j])), lamp: m(a[3], b[3]), haze: m(a[4], b[4]) }; };

  /* ---- drawing ---- */
  const mark = { v: 0, to: 0 }, glow = { v: 0, x: -6, y: 178, r: 46 }; let other = null; // other: a second place, painted instead of the court (js/chamber.js)
  function draw() { const M = mood(hour.v); view.k = unit(view.z); if (other && other.draw(M)) return; const he = window.Wanderer; he && he.before(M, .85); gl.viewport(0, 0, W, H);
    fishQuads(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pFish); useGrain(pFish); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vs); gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, dn), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, dn / 10); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(pScene); useGrain(pScene); ['amb', 'sun', 'lamp', 'refl', 'mask', 'fish'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, n === 'fish' ? ftex : tex[n]); gl.uniform1i(u(pScene, n), i); }); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(u(pScene, 'res'), W, H); gl.uniform3f(u(pScene, 'view'), view.x, view.y, view.k); gl.uniform1f(u(pScene, 'time'), time); gl.uniform1f(u(pScene, 'cloud'), .85); gl.uniform1f(u(pScene, 'still'), calm ? .35 : 1); gl.uniform3fv(u(pScene, 'cSun'), M.sun); gl.uniform3fv(u(pScene, 'cAmb'), M.amb); gl.uniform1f(u(pScene, 'kLamp'), M.lamp); gl.uniform1f(u(pScene, 'haze'), M.haze); gl.uniform4fv(u(pScene, 'rip'), ripples.flat()); gl.uniform4f(u(pScene, 'mark'), 574.5, 832.5, 128, mark.v); gl.uniform4f(u(pScene, 'glow'), glow.x, glow.y, glow.r, glow.v); he ? he.bind(pScene) : gl.uniform4f(u(pScene, 'hBox'), 0, 0, 0, 0); gl.bindVertexArray(vq); gl.drawArrays(gl.TRIANGLES, 0, 3);
    airQuads(M.sun.map((x, i) => Math.min(1.1, .12 + x * .5 + M.amb[i] * .45))); if (dn) { gl.useProgram(pAir); gl.enable(gl.BLEND); gl.bindVertexArray(vs); gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, dn), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, dn / 10); gl.disable(gl.BLEND); } }
  function step(dt) { time += dt; hour.v += (hour.t - hour.v) * Math.min(1, dt * 2.2); mark.v += (mark.to - mark.v) * Math.min(1, dt * .9); if (other) other.step(dt); window.Passage && Passage.step(dt); if (!drag.on && !calm) { drag.vx *= Math.exp(-dt * 3); drag.vy *= Math.exp(-dt * 3); view.tx += drag.vx * dt; view.ty += drag.vy * dt; if (time - drag.last > 7 && !(window.Wanderer && Wanderer.cam.on)) { view.tx += Math.sin(time * .05) * dt * 2.4; view.ty += Math.cos(time * .041) * dt * 1.3; } } window.Wanderer && Wanderer.step(dt); clamp(); const f = Math.min(1, dt * 9); view.x += (view.tx - view.x) * f; view.y += (view.ty - view.y) * f; view.z += (view.tz - view.z) * f; swim(dt); if (!calm) air(dt); }

  /* ---- touch, mouse, keys ---- */
  const drag = { on: false, vx: 0, vy: 0, last: 0 }, pts = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* released already */ } Object.assign(drag, { on: true, moved: pts.size > 1, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, vx: 0, vy: 0, t: performance.now() }); pinch = 0; });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const d = view.k * W / cv.clientWidth; if (pts.size > 1) { const [a, b] = [...pts.values()], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(q / pinch); pinch = q; drag.moved = true; return; } if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7) return; drag.moved = true; const dx = -(e.clientX - drag.x) * d, dy = (e.clientY - drag.y) * d, n = performance.now(), q = Math.max(.008, (n - drag.t) / 1000); drag.vx = drag.vx * .6 + dx / q * .4; drag.vy = drag.vy * .6 + dy / q * .4; view.tx += dx; view.ty += dy; clamp(); view.x = view.tx; view.y = view.ty; Object.assign(drag, { x: e.clientX, y: e.clientY, t: n }); });
  const up = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (pts.size) { const p = [...pts.values()][0]; drag.x = p[0]; drag.y = p[1]; return; } drag.on = false; drag.last = time; if (performance.now() - drag.t > 90) drag.vx = drag.vy = 0; if (!drag.moved && e.type === 'pointerup') touch(...at(e.clientX, e.clientY)); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const zoom = k => { view.tz = Math.max(1, Math.min(2, view.tz * k)); clamp(); }; cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0012)); drag.last = time; }, { passive: false });
  addEventListener('keydown', e => { if (e.target.closest('input,button')) return; const k = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, 26], ArrowDown: [0, -26] }[e.key]; if (k) { view.tx += k[0]; view.ty += k[1]; drag.last = time; clamp(); } else if (e.key === '+' || e.key === '=') zoom(1.15); else if (e.key === '-') zoom(1 / 1.15); });
  function touch(sx, sy) { if (other ? other.tap() : window.Passage && Passage.tap(sx, sy)) return; const m = look(sx, sy); if (!m) return; const pad = !m.water && [POND, CANAL].some(z => m.z > z - 3 && m.z < z + 5 && !blocked({ low: z === CANAL }, ...toWorld(sx, sy, z))); if (pad || m.water && m.z < 150) { const low = m.z < 50, [x, y] = toWorld(sx, sy, low ? CANAL : POND); ripple(x, y, low ? CANAL : POND, 1); food = { x, y, low, t: time }; window.Sound && Sound.drop(); } else if (m.leaf) { for (let i = 0; i < 16; i++) { const l = leaves[(burst = (burst + 1) % leaves.length)]; spawn(l, sx + (R() - .5) * 26, sy + (R() - .5) * 18, m.z + 5 + R() * 5, true); l.age = .3; } window.Sound && Sound.rustle(); } } let burst = 0;
  const hr = $('#hour'), NAMES = [[.18, 'Morning'], [.52, 'Midday'], [.84, 'Evening'], [2, 'Night']]; hr.addEventListener('input', () => { hour.t = hr.value / 100; hr.setAttribute('aria-valuetext', NAMES.find(n => hour.t < n[0])[1]); window.Wanderer && Wanderer.light(); }); hour.t = hour.v = hr.value / 100;
  $('#sound').addEventListener('click', e => { const on = !!Sound.toggle(); e.currentTarget.setAttribute('aria-pressed', String(on)); window.Wanderer && Wanderer.sound(on); }); document.addEventListener('visibilitychange', () => { last = 0; Sound.sleep(document.hidden); });

  /* ---- words, two lines at a time ---- */
  function words() { const L = [['The water kept the shape', 'of everyone who left.'], ['Some doors stay open', 'so the leaves can come home.'], ['I came to say goodbye', 'and the fish came to listen.'], ['Nothing here is waiting.', 'It is only staying.']], s = $('#words').children; let i = 0; const next = () => { s[0].textContent = L[i][0]; s[1].textContent = L[i][1]; i = (i + 1) % L.length; setTimeout(() => s[0].classList.add('on'), 80); setTimeout(() => s[1].classList.add('on'), 2400); setTimeout(() => { s[0].classList.remove('on'); s[1].classList.remove('on'); }, 9000); setTimeout(next, 12500); }; setTimeout(next, 1600); }

  /* ---- start ---- */
  let last = 0; const slowTest = [];
  function frame(t) { requestAnimationFrame(frame); if (document.hidden || window.HOLD || weak && t > wake) { last = 0; return; } const dt = last ? Math.min(.05, (t - last) / 1000) : .016; if (last && !slow && time < 12 && time > 1.5) { slowTest.push(t - last); if (slowTest.length === 60) { slowTest.sort((a, b) => a - b); if (slowTest[30] > 26) slow = true; slowTest.length = 0; } } last = t; size(); step(dt); draw(); }
  const pic = async b64 => { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }, rest = () => new Promise(r => setTimeout(r, 0));
  const upload = (img, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  async function start() {
    const small = Math.max(innerWidth, innerHeight * 4 / 3) * Math.min(devicePixelRatio || 1, 2) < 2300 || matchMedia('(pointer:coarse)').matches; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `js/layers-${small || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 3200 ? 's' : 'l'}.js`; s.onload = ok; s.onerror = no; document.head.append(s); });
    pScene = prog(QUAD, SCENE); pFish = prog(SPR_V, FISH_F); pAir = prog(SPR_V, AIR_F); await rest(); const L = window.LAYERS; for (const n of ['amb', 'sun', 'lamp', 'refl']) { const i = await pic(L[n]); tex[n] = upload(i, n !== 'refl'); i.close(); L[n] = null; await rest(); }
    { const i = await pic(L.mask), c = document.createElement('canvas'); mw = c.width = i.width; mh = i.height / 3; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); map = new Uint8ClampedArray(mw * mh * 4); for (let k = 0; k < 3; k++) { const d = x.getImageData(0, mh * k, mw, mh).data; for (let j = 0; j < d.length; j += 4) map[j + k] = d[j]; await rest(); } tex.mask = upload(new ImageData(map, mw, mh), false); i.close(); }
    for (const p of [pScene, pFish, pAir]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(p.s.map(q => gl.getShaderInfoLog(q)).join('\n') + gl.getProgramInfoLog(p));
    ftex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ftex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); size(); fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ftex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); view.k = unit(1);
    for (let i = 0; i < (calm ? 0 : 54); i++) { const l = drift({}); l.z = 90 + R() * 200; l.age = 1; leaves.push(l); } window.VIEW = { step, draw, size, view, hour, touch, fish, get time() { return time; }, set birds(v) { nextBirds = v; } }; 
    if (location.hash !== '#live') { // how long do the pixels between half and full size take?
      const px = new Uint8Array(4), cost = async k => { grade = k; size(); let best = 1e9; for (let i = 0; i < 3; i++) { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) best = Math.min(best, performance.now() - t); await rest(); } return best; };
      const half = await cost(.5); weak = half > 60 || await cost(1) - half > 28; grade = 0; size(); }
    if (weak) for (const e of ['pointerdown', 'keydown', 'input']) addEventListener(e, () => { wake = performance.now() + 5000; root.classList.add('live'); }); else { draw(); root.classList.add('live'); } requestAnimationFrame(frame); guests().catch(e => console.error(e)); }
  // the wanderer comes in once the picture is moving, so the first view is never held up by him
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function guests() { await new Promise(r => setTimeout(r, 300)); await Promise.all([load('js/wanderer.js'), load('js/wanderer-data.js')]); const court = { gl, prog, u, HEAD, QUAD, SCENE, useGrain, view, hour, ripple, fish, ripples, mark, glow, tex, vq, calm, load, pic, upload, rest, unit, clamp, drag, toScreen, toWorld, look, mood, drift: (l, x, y, z) => spawn(l, x, y, z), leaves, get W() { return W; }, get H() { return H; }, get time() { return time; }, maskTex: () => tex.mask, get map() { return map; }, get mw() { return mw; }, cv, root, busy: () => drag.on || time - drag.last < 9 && drag.last > 0, feed: (x, y) => { food = { x, y, low: false, t: time }; }, set other(v) { other = v; }, get other() { return other; }, wake: ms => { wake = performance.now() + ms; } }; window.COURT = court; const W0 = window.Wanderer; window.Wanderer = null; await W0.start(court); window.Wanderer = W0; await Promise.all([load('js/passage.js'), load('js/passage-data.js')]); await Passage.start(court); }
  words(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('live'); }); cv.addEventListener('webglcontextrestored', () => location.reload());
  const go = () => setTimeout(() => start().catch(e => { console.error(e); $('#bar').hidden = true; }), 150); if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
