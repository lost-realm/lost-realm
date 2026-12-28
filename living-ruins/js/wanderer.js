/* The wanderer. A rigged figure who walks a set route through the court, stops, looks, and goes on.
   scene.js calls Wanderer.start(court) once the picture is live, then step(dt), before() and bind() every frame.
   In the walkable world he has no route: C.drive(dt) moves him, and the feet, the staff and the cloak follow from that.
   Lengths here are metres (one metre is 9.5 blocks); places in the court are blocks measured from its middle. */
window.Wanderer = (() => {
  const S = 9.5, O = 640, TAU = Math.PI * 2, WATER = 80;
  const { sin, cos, abs, min, max, hypot, atan2, sqrt, exp, PI, random: R } = Math;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
  const near = (v, to, rate, dt) => v + (to - v) * (1 - exp(-rate * dt)), wrap = a => atan2(sin(a), cos(a));
  // small vectors and 3x3 matrices (rows)
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mul = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; };
  const app = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]], tapp = (M, v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]];
  const rx = a => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)], ry = a => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)], rz = a => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1];
  // the turn that carries one direction (and a side) onto another
  const frame = (d, s) => { const z = norm(d), x = norm(add(s, z, -dot(s, z))), y = cross(z, x); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
  const carry = (d0, s0, d1, s1) => { const A = frame(d1, s1), B = frame(d0, s0); return mul(A, [B[0], B[3], B[6], B[1], B[4], B[7], B[2], B[5], B[8]]); };

  let C, gl, model, P = {}, ready = false, co = null, time = 0;
  const B = { pelvis: 0, spine: 1, chest: 2, neck: 3, head: 4, arm: [5, 8], leg: [11, 14], staff: 17, lantern: 18, cloak: 19 }, NC = 7, NS = 4;
  const me = { route: 'walk', u: 0, v: 0, yaw: 0, want: 0, face: null, look: null, kneel: 0, kneelTo: 0, reach: 0, reachTo: 0, reachAt: null, phase: 0, gone: false, hi: 0, listen: 0, idle: 0, duck: 0, head: PI, run: 0, turn: 0, pos: [0, 0, 0], shown: 1, wind: 0, off: [0, 0] };
  let bones, rest, feet, tip, cloth, pelvisDrop = .03, headYaw = 0, headPitch = 0, sway = 0, lampA = [0, 0], lampV = [0, 0], lanternAt = [0, 0, 0], lastPelvis = null;

  /* ---- the route: samples every two blocks with height, sun, sky, bounce, lamps, nearest edge and headroom ---- */
  const N = 21, route = n => P[n], count = n => P[n].length / N;
  function sample(n, u, k) { if (n === 'free') return k < 2 ? place(n, u)[k] * 10 : k === 2 ? me.pos[2] * 10 : k === 7 ? me.open * 100 : k === 20 ? me.room : 0; const a = P[n], m = a.length / N; u = n === 'walk' ? ((u % (m - 1)) + m - 1) % (m - 1) : clamp(u, 0, m - 1.001); const i = u | 0, f = u - i; return mix(a[i * N + k], a[(i + 1) * N + k], f); }
  const place = (n, u) => n === 'free' ? ahead2(u * 2) : [sample(n, u, 0) / 10, sample(n, u, 1) / 10, sample(n, u, 2) / 10], heading = (n, u, d = 2) => { if (n === 'free') return me.head; const a = place(n, u - d), b = place(n, u + d); return atan2(b[1] - a[1], b[0] - a[0]); };
  const find = (n, x, y) => { let b = 0, d = 1e9; for (let i = 0; i < count(n); i++) { const q = hypot(P[n][i * N] / 10 - x, P[n][i * N + 1] / 10 - y); if (q < d) { d = q; b = i; } } return b; };

  // the ground a little way in front of him
  const ahead2 = d => { const p = me.pos, x = p[0] + cos(me.head) * d, y = p[1] + sin(me.head) * d, z = d ? C.floor(x, y, p[2]) : p[2]; return [x, y, clamp(z, p[2] - 5, p[2] + 5)]; };
  const here = u => { const p = place(me.route, u); p[0] += me.off[0]; p[1] += me.off[1]; return p; };
  function join(n, u) { const p = me.pos; if (u === undefined) u = find(n, p[0], p[1]); me.route = n; me.u = u; const q = place(n, u); me.off = [p[0] - q[0], p[1] - q[1]]; }

  /* ---- drawing ---- */
  const VERT = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in uvec4 j;layout(location=4)in vec4 w;
uniform vec4 bone[141];uniform vec3 at,cR,cU,cD,org;uniform vec4 box;uniform highp int pass;uniform vec3 sA,sB,sD;out vec3 W,N0,L;out vec4 K;flat out float mat;
void main(){vec4 q=vec4(p.xyz/16000.*32767.,1.);vec4 a=vec4(0.),b=a,d=a;for(int i=0;i<4;i++){int k=int(j[i])*3;a+=bone[k]*w[i];b+=bone[k+1]*w[i];d+=bone[k+2]*w[i];}
 vec3 m=vec3(dot(a,q),dot(b,q),dot(d,q));W=at+m*9.5;N0=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(d.xyz,n));L=q.xyz;K=c;mat=floor(p.w*32767.+.5);
 if(pass==2){vec3 r=W-at;gl_Position=vec4(dot(r,sA)/box.z-box.x,dot(r,sB)/box.z-box.y,-dot(r,sD)/40.,1.);return;}
 vec3 v=W;if(pass==1)v.z=box.w*2.-v.z;vec3 r=v-org;vec2 s=vec2(dot(r,cR),dot(r,cU));float t=dot(r,cD);
 gl_Position=vec4((s-box.xy)/box.z,-(t-dot(at-org,cD))/90.,1.);}`;
  const SHADE = `
uniform sampler2D mask,shadowMap;uniform vec3 at,cR,cU,cD,org,sA,sB,sD,cSun,cAmb,vis,up,side,bounce,lampDir,lantern;uniform vec4 box,sBox;uniform float cloud,time,kLamp,lampE,hi,occl,cham;uniform highp int pass;in vec3 W,N0,L;in vec4 K;flat in float mat;out vec4 o;
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
void main(){
 if(pass==2){o=vec4(dot(W-at,sD)/40.*.5+.5,0.,0.,1.);return;}
 vec3 r=W-org;vec2 s=vec2(dot(r,cR),dot(r,cU));float t=dot(r,cD);
 // hidden behind anything in the picture that stands nearer
 if(pass==0&&cham>0.){float d=texture(mask,vec2(s.x,-s.y)/vec2(120.,90.)+.5).g*180.-90.;if(d>t+1.6)discard;}else if(pass==0&&occl>0.){vec2 uv=vec2(s.x,-s.y)/(vec2(357.143,267.857)*2.)+.5;float z=texture(mask,uv).g*336.;float d=(z-104.-.809017*s.y)/.587785;if(d>t+3.4+max(0.,2.5-(W.z-at.z))*1.2)discard;}
 // behind the stone lip of the water's edge
 if(pass==1&&(W.z-at.z)<occl)discard;
 vec3 N=normalize(N0),V=cD;float h=clamp((W.z-at.z)/17.,0.,1.);
 vec3 c=K.rgb*K.rgb;vec3 cell=floor(L*42.);float g1=h3(cell),g2=n(L.xz*230.+L.y*90.);c*=mat==2.?1.:(.86+.26*g1)*(.93+.14*g2);
 float sv=h<.47?mix(vis.x,vis.y,clamp((h-.15)/.32,0.,1.)):mix(vis.y,vis.z,clamp((h-.47)/.38,0.,1.));
 // its own shadow
 vec3 q=W-at+N*.35;vec2 u=(vec2(dot(q,sA),dot(q,sB))/sBox.z-sBox.xy)*.5+.5;float me=dot(q,sD)/40.*.5+.5,sh=0.;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)-.5;sh+=step(me+.012,texture(shadowMap,u+e*.011).r);}sv*=1.-sh*.25;
 float ndl=dot(N,sD),wrapd=mat==1.?max(ndl,0.):max(0.,(ndl+.18)/1.18);float shade=smoothstep(.30,.62,fb(W.xy*.0042+vec2(time*.013,-time*.009)));shade=mix(1.,.22+.78*shade,cloud);vec3 S=cSun*shade;
 vec3 amb=mix(side,up,N.z>0.?N.z:0.)*(N.z<0.?1.+N.z*.45:1.)*K.a;vec3 col=c*(amb*1.12*cAmb+bounce*S*K.a*(1.-.4*max(N.z,0.))+vec3(3.1,2.75,2.15)*S*wrapd*sv*mix(1.,K.a,.35));
 // a thin edge of light on cloth, a little stronger while the light is being moved
 float rim=pow(1.-max(dot(N,V),0.),3.);col+=(vec3(3.1,2.75,2.15)*S*sv*max(0.,.35+ndl)*.10*(1.+hi*1.6)+cAmb*up*.10)*rim*K.a*(.4+c*2.);
 if(mat==1.){vec3 H=normalize(V+sD);col+=S*sv*pow(max(dot(N,H),0.),24.)*.35*(1.+hi)*K.a;}
 vec3 ld=lantern-W;float d2=dot(ld,ld);col+=c*vec3(1.,.52,.20)*kLamp*(lampE*max(0.,.35+.65*dot(N,lampDir))*2.6+14.*max(.25,dot(N,ld/sqrt(d2)))/(d2+9.))*K.a;if(mat==3.)col+=vec3(5.,2.5,.9)*kLamp*(.9+.1*n(vec2(time*6.,1.)));
 o=vec4(sqrt(clamp(col*.25,0.,1.)),1.);}`;
  /* ---- the same figure in the walkable world: real distance, and light looked up where he stands ---- */
  const VERT3 = `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in uvec4 j;layout(location=4)in vec4 w;
uniform vec4 bone[141];uniform vec3 at;uniform mat4 vp;uniform float flip;out vec3 W,N0,L;out vec4 K;flat out float mat;
void main(){vec4 q=vec4(p.xyz/16000.*32767.,1.);vec4 a=vec4(0.),b=a,d=a;for(int i=0;i<4;i++){int k=int(j[i])*3;a+=bone[k]*w[i];b+=bone[k+1]*w[i];d+=bone[k+2]*w[i];}
 vec3 m=vec3(dot(a,q),dot(b,q),dot(d,q));W=at+m*9.5;N0=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(d.xyz,n));L=q.xyz;K=c;mat=floor(p.w*32767.+.5);vec3 v=W;if(flip>0.)v.z=2.*flip-v.z;gl_Position=vp*vec4(v,1.);}`;
  const SHADE3 = `
uniform vec4 lit;uniform vec3 lantern;uniform float hi,flip,veil;in vec3 W,N0,L;in vec4 K;flat in float mat;out vec4 o;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){if(veil>0.&&h(gl_FragCoord.xy+fract(time)*17.)<veil)discard;vec3 N=normalize(N0),V=normalize(eye-W);
 vec3 c=K.rgb*K.rgb;vec3 cell=floor(L*42.);float g1=h3(cell),g2=n(L.xz*230.+L.y*90.);c*=mat==2.?1.:.66*(.86+.26*g1)*(.93+.14*g2);
 float sv=sunny(W,N);vec3 q=W-hAt+N*.35;vec2 u=(vec2(dot(q,sA),dot(q,sB))/sBox.z-sBox.xy)*.5+.5;float me=dot(q,sunD)/40.*.5+.5,sh=0.;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)-.5;sh+=step(me+.012,textureLod(heroS,u+e*.011,0.).r);}sv*=1.-sh*.25;
 float ndl=dot(N,sunD),wrapd=mat==1.?max(ndl,0.):max(0.,(ndl+.18)/1.18);vec3 S=cSun*clouds(W.xy);
 vec3 up=SKYC*lit.x*1.309+vec3(.085,.088,.082),side=SKYC*lit.y*1.309+vec3(.075,.078,.073);vec3 amb=mix(side,up,max(N.z,0.))*(N.z<0.?1.+N.z*.45:1.)*K.a;vec3 col=c*(amb*1.18*cAmb+lit.z*SUNC*.36*S*K.a*(1.-.4*max(N.z,0.))+SUNC*S*wrapd*sv*mix(1.,K.a,.35));
 // light along the edges of the cloth keeps him apart from the stone behind him
 float rim=pow(1.-max(dot(N,V),0.),3.);col+=(SUNC*S*sv*max(0.,.35+ndl)*.10*(1.+hi*1.6)+cAmb*up*.16)*rim*K.a*(.4+c*2.);
 if(mat==1.){vec3 H=normalize(V+sunD);col+=S*sv*pow(max(dot(N,H),0.),24.)*.35*(1.+hi)*K.a;}
 vec3 ld=lantern-W;float d2=dot(ld,ld);col+=c*vec3(1.,.52,.20)*kLamp*(lit.w*(.6+.4*N.z)+14.*max(.25,dot(N,ld/sqrt(d2)))/(d2+9.))*K.a;if(mat==3.)col+=vec3(5.,2.5,.9)*kLamp*(.9+.1*n(vec2(time*6.,1.)));
 o=vec4(sqrt(clamp(mist(col,W)*.25,0.,1.)),.5);}`;
  let prog3, moved = [0, 0, 0], wasAt = null; const worldProg = () => { const w = C.WORLD; prog3 = C.prog(VERT3, w.HEAD + w.AIRY + w.SHADOWS + SHADE3); };
  // what World asks of whoever walks in it
  const hero = {
    ready() { if (!ready) return; const w = [me.pos[0] + O, me.pos[1] + O, me.pos[2]]; moved = wasAt ? sub(w, wasAt) : [0, 0, 0]; wasAt = w; const g = C.around(me.pos[0], me.pos[1]); me.lit = me.lit ? me.lit.map((v, i) => mix(v, g[i], .15)) : g.slice(0, 4);
      gl.useProgram(prog); C.useGrain(prog); gl.bindVertexArray(vao); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform4fv(C.u(prog, 'bone'), bones); gl.uniform3f(C.u(prog, 'at'), ...w); for (const [k, a] of [['sA', sunA], ['sB', sunB], ['sD', sunDir]]) gl.uniform3f(C.u(prog, k), ...a); sBox[0] = 8.6 * sunA[2] / sBox[2]; sBox[1] = 8.6 * sunB[2] / sBox[2]; for (const t of [gl.TEXTURE1, gl.TEXTURE0]) { gl.activeTexture(t); gl.bindTexture(gl.TEXTURE_2D, null); } gl.uniform1i(C.u(prog, 'shadowMap'), 1); gl.uniform1i(C.u(prog, 'mask'), 0); pass(2, cast, sBox); },
    shadow(p, bind) { const u = C.u; bind(p, 'heroS', 4, cast.tex); gl.uniform4f(u(p, 'sBox'), sBox[0], sBox[1], sBox[2], ready && !me.gone ? 1 : 0); gl.uniform3f(u(p, 'hAt'), me.pos[0] + O, me.pos[1] + O, me.pos[2]); if (feet) feet.forEach((f, i) => { const q = add(f.p, [cos(f.yaw), sin(f.yaw), 0], .05); gl.uniform4f(u(p, 'foot' + i), q[0] * S + O, q[1] * S + O, q[2] * S, me.gone ? 0 : exp(-max(0, f.p[2] - me.pos[2] / S) * 14)); }); },
    draw(v, M, vp, flip, kit) { if (!ready || me.gone) return; const p = prog3, u = C.u; kit.common(p, v, M, vp); kit.shadows(p); gl.uniform1f(u(p, 'flip'), flip); if (flip) gl.uniform3f(u(p, 'eye'), v.eye[0], v.eye[1], 2 * flip - v.eye[2]); gl.uniform4fv(u(p, 'bone'), bones); gl.uniform3f(u(p, 'at'), me.pos[0] + O, me.pos[1] + O, me.pos[2]); gl.uniform4f(u(p, 'lit'), ...me.lit); gl.uniform3f(u(p, 'lantern'), lanternAt[0] + O, lanternAt[1] + O, lanternAt[2]); gl.uniform1f(u(p, 'hi'), me.hi); gl.uniform1f(u(p, 'veil'), flip ? 0 : v.veil || 0); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, model.ni, gl.UNSIGNED_SHORT, 0); },
    lamp: () => me.gone ? [0, 0, -999] : [lanternAt[0] + O, lanternAt[1] + O, lanternAt[2]], moved: () => moved };
  let prog, vao, tris, shot, mirror, cast;
  const target = (n, msaa) => { const o = { n: 0 }; o.size = m => { if (m === o.n) return; for (const k of ['tex', 'fb', 'rb', 'db', 'mb']) if (o[k]) (k === 'tex' ? gl.deleteTexture(o[k]) : k === 'fb' || k === 'mb' ? gl.deleteFramebuffer(o[k]) : gl.deleteRenderbuffer(o[k])); o.n = m; o.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m, m, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); o.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
      const s = msaa ? min(4, gl.getParameter(gl.MAX_SAMPLES)) : 0; if (s) { o.mb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, o.mb); o.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA8, m, m); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.rb); }
      o.db = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.db); if (s) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT16, m, m); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, m, m); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.db); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }; if (n) o.size(n); return o; };
  const unpack = async b64 => { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
  async function start(court) {
    C = court; gl = C.gl; P = window.WANDER_PATH; P.walk = [...P.walk, ...P.walk.slice(0, N)]; /* close the loop */ const buf = await unpack(window.WANDER_MODEL); if (C.WORLD) worldProg(); window.WANDER_MODEL = null; const [nv, ni, nb] = new Uint32Array(buf, 0, 4), J = new Float32Array(buf, 16, nb * 4); rest = Array.from({ length: nb }, (_, i) => [J[i * 4], J[i * 4 + 1], J[i * 4 + 2]]); model = { at: 16 + nb * 16, nv, ni, nb };
    prog = C.prog(VERT, C.HEAD + 'float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}' + SHADE); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('wanderer ' + prog.s.map(q => gl.getShaderInfoLog(q)).join('\n') + gl.getProgramInfoLog(prog));
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buf, model.at, nv * 24), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(buf, model.at + nv * 24, ni * 2), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 4, gl.SHORT, true, 24, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 12); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 24, 16); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 24, 20); for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i); gl.bindVertexArray(null);
    shot = target(0, true); mirror = target(0); cast = target(256); bones = new Float32Array(141 * 4); if (C.free) { me.route = 'free'; me.open = 1; me.room = 60; putAt(...C.free); } else { put('walk', 0); co = journey(); } ready = true; for (let i = 0; i < 40; i++) step(1 / 30, true);
  }
  // set the figure down somewhere, at rest
  function put(n, u, yaw) { me.route = n; me.u = u; me.v = 0; me.yaw = me.want = yaw === undefined ? heading(n, u) : yaw; me.off = [0, 0]; me.pos = place(n, u).slice(); me.kneel = me.kneelTo = me.reach = me.reachTo = 0; me.face = null; const g = me.pos; feet = [0, 1].map(i => { const q = side(g, me.yaw, i ? -.095 : .095, 0); return { p: q, yaw: me.yaw, a: q, b: q, t: 1, ya: me.yaw, yb: me.yaw, lift: 0 }; }); tip = { p: side(g, me.yaw, .34, .16), t: 1 }; tip.a = tip.b = tip.p; cloth = null; lastPelvis = null; }
  function putAt(x, y, yaw) { me.pos = [x, y, C.floor(x, y, 100)]; me.head = yaw; put('free', 0, yaw); }
  const M = b => [b[0] / S, b[1] / S, b[2] / S], side = (g, yaw, r, f) => { const m = M(g); return [m[0] + sin(yaw) * r + cos(yaw) * f, m[1] - cos(yaw) * r + sin(yaw) * f, m[2]]; };

  /* ---- the body ---- */
  const LEN = { thigh: .4305, shin: .4128, upper: .2838, fore: .2540 };
  // two bones between a fixed root and a goal, bent towards a pole
  function limb(root, goal, a, b, pole) { let d = sub(goal, root), l = hypot(...d); const m = a + b - .002; if (l > m) { d = d.map(v => v * m / l); l = m; } l = max(l, abs(a - b) + .02); const n = norm(d), q = norm(add(pole, n, -dot(pole, n))), x = (a * a - b * b + l * l) / (2 * l), h = sqrt(max(0, a * a - x * x)); return { mid: add(add(root, n, x), q, h), end: add(root, n, l), q }; }
  const pose = Array.from({ length: 47 }, () => ({ R: [1, 0, 0, 0, 1, 0, 0, 0, 1], p: [0, 0, 0] })), set = (i, Rm, p) => { pose[i].R = Rm; pose[i].p = p; }, on = (i, j) => add(pose[i].p, app(pose[i].R, sub(rest[j], rest[i])));
  function body(dt) {
    const g = M(me.pos), sp = me.v, w = clamp(sp / .55), ph = me.phase * TAU, kn = ease(me.kneel), br = sin(time * 1.55 + sin(time * .31) * .6), Y = rz(me.yaw - PI / 2), fw = [cos(me.yaw), sin(me.yaw), 0], rt = [sin(me.yaw), -cos(me.yaw), 0];
    // weight goes over the foot that carries it
    const shift = (1 - w) * .028 * sin(time * .37 + sin(time * .13) * 2) + w * .020 * sin(ph + .5); sway = near(sway, shift, 5, dt);
    let mid = [(feet[0].p[0] + feet[1].p[0]) / 2, (feet[0].p[1] + feet[1].p[1]) / 2], pz = g[2] + .955 - pelvisDrop - .018 * w + (.016 * (1 - me.run) - .034 * me.run) * w * cos(ph * 2 + .6) - .035 * me.run - kn * .44 - me.duck * .10 + br * .0018 * (1 - w); const fx = mix(mid[0], g[0], .35 + .65 * w), fy = mix(mid[1], g[1], .35 + .65 * w); let pel = [fx + rt[0] * sway + fw[0] * (kn * .02), fy + rt[1] * sway + fw[1] * (kn * .02), pz];
    // never let a leg be pulled too long
    let need = -1; const Rp = mul(Y, mul(rz(-.075 * w * sin(ph + .3)), mul(rx(-(.03 * w + kn * .22)), ry(.035 * w * sin(ph + .4) + sway * 1.1 + me.turn * .5)))); set(0, Rp, pel); const ank = feet.map(f => add(add(f.p, [0, 0, 1], .088), [cos(f.yaw), sin(f.yaw), 0], -.012)); for (let i = 0; i < 2; i++) { const lift = feet[i].heel || 0; ank[i] = add(add(ank[i], [0, 0, 1], sin(lift) * .15), [cos(feet[i].yaw), sin(feet[i].yaw), 0], (1 - cos(lift)) * .15); const h = on(0, B.leg[i]), d = sub(ank[i], h), L = LEN.thigh + LEN.shin - .006, hz = hypot(d[0], d[1]); need = max(need, -d[2] - sqrt(max(.01, L * L - hz * hz))); }
    pelvisDrop = near(pelvisDrop, clamp(pelvisDrop + need, .03, .30), need > 0 ? 16 : 9, dt); if (need > 0) { pel = add(pel, [0, 0, 1], -need); set(0, Rp, pel); }
    // the legs
    for (let i = 0; i < 2; i++) { const [a, b, c] = [B.leg[i], B.leg[i] + 1, B.leg[i] + 2], h = on(0, a), f = feet[i], kd = norm(add(add(fw, [cos(f.yaw), sin(f.yaw), 0]), rt, (i ? -1 : 1) * (.12 + kn * .35))), q = limb(h, ank[i], LEN.thigh, LEN.shin, kd), s0 = [1, 0, 0]; const sx = cross(norm(kd), [0, 0, 1]); set(a, carry(sub(rest[b], rest[a]), s0, sub(q.mid, h), sx), h); set(b, carry(sub(rest[c], rest[b]), s0, sub(q.end, q.mid), sx), q.mid); set(c, mul(rz(f.yaw - PI / 2), rx(-(f.heel || 0) + (f.toe || 0))), q.end); }
    // back, chest, neck and head: the head leads, the chest follows
    const lean = .045 * w + .17 * me.run + kn * .27 + me.duck * .42 + me.reach * (1 - kn) * .06, cy = .085 * w * sin(ph + .3) + headYaw * .16; set(1, mul(Rp, mul(rx(-lean * .5), rz(cy * .5))), on(0, 1)); set(2, mul(pose[1].R, mul(rx(-lean * .5 + br * .010), mul(rz(cy * .5 + .05 * w * sin(ph + .3)), ry(-sway * 1.3)))), on(1, 2));
    set(3, mul(pose[2].R, mul(rz(headYaw * .30), rx(lean * .45 + headPitch * .35 - me.duck * .5))), on(2, 3)); set(4, mul(pose[3].R, mul(rz(headYaw * .54), rx(lean * .40 + headPitch * .65 - me.duck * .3 - br * .006))), on(3, 4));
    // right arm: the hand is where the staff needs it
    { const sh = on(2, 5), wish = add(add(add([pel[0], pel[1], g[2]], rt, .315), fw, clamp(.17 + .55 * (dot(sub(tip.p, pel), fw) - .17), -.12, .46) + kn * .06), [0, 0, 1], .93 - kn * .16 - pelvisDrop * .5), up = norm(sub(wish, tip.p)), hand = add(tip.p, up, .872), out = norm(add(add(rt, fw, -.9), [0, 0, 1], -.35)), a = limb(sh, hand, LEN.upper, LEN.fore, out), s0 = [0, 1, 0], sf = add(fw, rt, -.25); set(5, carry(sub(rest[6], rest[5]), s0, sub(a.mid, sh), sf), sh); set(6, carry(sub(rest[7], rest[6]), s0, sub(a.end, a.mid), sf), a.mid); const top = norm(sub(a.end, tip.p)); set(7, carry([0, 0, 1], [0, 1, 0], top, sf), a.end); set(17, pose[7].R, on(7, 17)); }
    // left arm: swings with the walk, rests by the lantern, or reaches out
    { const sh = on(2, 8), sw = -(.34 + .42 * me.run) * w * sin(ph + .25) + .03 * br, lf = rt.map(v => -v), free = add(add(add(sh, lf, .075 + .02 * w), fw, .035 + sin(sw) * -.46 + kn * .22), [0, 0, 1], -.505 + .05 * w * abs(sin(ph)) + kn * .10 + me.run * (.15 + .10 * max(0, sin(sw)))); let goal = free; if (me.reachAt) { const r = ease(me.reach), t = me.reachAt.map(v => v / S), d = sub(t, sh), l = hypot(...d), q = l > .515 ? add(sh, d, .515 / l) : t; goal = add(free, sub(q, free), r); } const a = limb(sh, goal, LEN.upper, LEN.fore, norm(add(add(lf, fw, -.8), [0, 0, 1], -.3))), s0 = [0, 1, 0]; set(8, carry(sub(rest[9], rest[8]), s0, sub(a.mid, sh), fw), sh); set(9, carry(sub(rest[10], rest[9]), s0, sub(a.end, a.mid), fw), a.mid); set(10, mul(pose[9].R, rx(ease(me.reach) * .35)), a.end); }
    // the lantern swings a little behind every movement
    { const hook = on(0, B.lantern); if (lastPelvis && dt > 0) { const ax = (hook[0] - lastPelvis[0]) / dt, ay = (hook[1] - lastPelvis[1]) / dt, pv = me.hv || [ax, ay]; for (let k = 0; k < 2; k++) { const acc = clamp(([ax, ay][k] - pv[k]) / dt, -6, 6); lampV[k] += (-lampA[k] * 60 - lampV[k] * 2.4 - acc * 5) * dt; lampA[k] = clamp(lampA[k] + lampV[k] * dt, -.5, .5); } me.hv = [ax, ay]; } lastPelvis = hook; const dn = norm([lampA[0], lampA[1], -1]); set(18, carry([0, 0, -1], [0, 1, 0], dn, fw), hook); lanternAt = add(hook, dn, .10).map(v => v * S); }
    drape(dt, g, w, kn);
    for (let i = 0; i < model.nb; i++) { const q = pose[i], r = rest[i], t = app(q.R, r), o = i * 12; for (let k = 0; k < 3; k++) { bones[o + k * 4] = q.R[k * 3]; bones[o + k * 4 + 1] = q.R[k * 3 + 1]; bones[o + k * 4 + 2] = q.R[k * 3 + 2]; bones[o + k * 4 + 3] = q.p[k] - t[k] - g[k]; } }
  }
  /* the cloak: seven hanging lines of five points, tied sideways, kept off the body and the ground */
  const ci = (k, m) => k * (NS + 1) + m, crest = []; function cloakRest() { for (let k = 0; k < NC; k++) { for (let m = 0; m < NS; m++) crest[ci(k, m)] = rest[B.cloak + k * NS + m]; const a = crest[ci(k, 3)], b = crest[ci(k, 2)], d = sub(a, b); crest[ci(k, 4)] = [a[0] + d[0] * .9, a[1] + d[1] * .9, .22]; } }
  function drape(dt, g, w, kn) {
    if (!crest.length) cloakRest(); const Rt = pose[2].R, Rb = pose[0].R, goal = crest.map((r, i) => { const m = i % (NS + 1), a = add(pose[2].p, app(Rt, sub(r, rest[2]))), b = add(pose[0].p, app(Rb, sub(r, rest[0]))), t = clamp(m * .45); return add(a, sub(b, a), t); });
    if (!cloth) cloth = goal.map(p => ({ p: p.slice(), o: p.slice() })); const steps = dt > .026 ? 3 : 2, h = dt / steps; if (h <= 0) return;
    const gust = (.5 + .5 * sin(time * .5 + sin(time * .23) * 2)) * me.wind, wx = .42 * .9 * gust + .25 * sin(time * 2.1) * gust, wy = .62 * .9 * gust + .25 * cos(time * 1.7) * gust;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < cloth.length; i++) { const c = cloth[i], m = i % (NS + 1), q = goal[i]; if (m === 0) { c.o = c.p; c.p = q.slice(); continue; } const f = m / NS, damp = exp(-3.2 * h), stiff = mix(60, 13, f) * h * h, n = [0, 0, 0]; for (let a = 0; a < 3; a++) n[a] = c.p[a] + (c.p[a] - c.o[a]) * damp + (q[a] - c.p[a]) * stiff; n[2] -= 2.2 * h * h; n[0] += (wx + .5 * sin(time * 3 + i)*gust) * f * 2.4 * h * h; n[1] += (wy + .5 * cos(time * 2.6 + i * 1.7)*gust) * f * 2.4 * h * h; c.o = c.p; c.p = n; }
      for (let it = 0; it < 3; it++) {
        const tie = (i, j, k, up) => { const a = cloth[i], b = cloth[j], L = hypot(...sub(crest[i], crest[j])), d = sub(b.p, a.p), l = hypot(...d) || 1e-6; if (up === 2 && l < L && l > L * .72) return; const e = (l - (up === 2 && l < L ? L * .72 : L)) / l * k; if (i % (NS + 1) === 0) b.p = add(b.p, d, -e); else { a.p = add(a.p, d, e * .5); b.p = add(b.p, d, -e * .5); } };
        for (let k = 0; k < NC; k++) for (let m = 0; m < NS; m++) tie(ci(k, m), ci(k, m + 1), 1, 1); for (let k = 0; k < NC - 1; k++) for (let m = 1; m <= NS; m++) tie(ci(k, m), ci(k + 1, m), .5, 2);
        // keep it outside the body, the legs and the ground
        for (let i = 0; i < cloth.length; i++) { const m = i % (NS + 1); if (!m) continue; const c = cloth[i]; const l = tapp(Rb, sub(c.p, pose[0].p)), rr = hypot(l[0] / .225, (l[1] + .01) / .165); if (l[2] > -.42 && rr < 1) { const k = 1 / max(rr, .2); c.p = add(pose[0].p, app(Rb, [l[0] * k, (l[1] + .01) * k - .01, l[2]])); } for (let i2 = 0; i2 < 2; i2++) for (const [a, b, r] of [[B.leg[i2], B.leg[i2] + 1, .125], [B.leg[i2] + 1, B.leg[i2] + 2, .115]]) { const p0 = pose[a].p, d = sub(pose[b].p, p0), t = clamp(dot(sub(c.p, p0), d) / dot(d, d)), q = add(p0, d, t), v = sub(c.p, q), e = hypot(...v); if (e < r) c.p = add(q, v, r / (e || 1e-6)); } if (c.p[2] < g[2] + .03) c.p[2] = g[2] + .03; }
      } }
    for (let k = 0; k < NC; k++) for (let m = 0; m < NS; m++) { const a = ci(k, m), l = max(0, k - 1), r = min(NC - 1, k + 1), s0 = sub(crest[ci(r, m)], crest[ci(l, m)]), s1 = sub(cloth[ci(r, m)].p, cloth[ci(l, m)].p); set(B.cloak + k * NS + m, carry(sub(crest[a + 1], crest[a]), s0, sub(cloth[a + 1].p, cloth[a].p), s1), cloth[a].p); }
  }

  /* ---- walking: feet are planted in the court and stay there until they are lifted ---- */
  let ST = .59; const groundAt = (n, u) => sample(n, u, 2) / 10;
  function gait(dt) {
    const rn = me.run; ST = mix(.59, .38, rn); const stride = me.v < 1.1 ? mix(.80, 1.18, clamp(me.v / 1.1)) : 1.18 + (me.v - 1.1) * .52, f = me.v / stride, moving = me.v > .06; const old = me.phase; me.phase = (me.phase + f * dt) % 1;
    const ahead = (d, r, fo = 0) => { const u = me.u + d * S / 2 * me.dir, p = here(u), y = moving ? heading(me.route, u) + (me.dir < 0 ? PI : 0) : me.yaw; return { p: side(p, y, r, fo), y }; };
    for (let i = 0; i < 2; i++) {
      const F = feet[i], off = i * .5, p = (me.phase + off) % 1, q = (old + off) % 1, r = i ? -.085 : .085; const kn = me.kneelTo; if (moving) { F.idle = false; if (F.t >= 1 && (q < ST && p >= ST || p > ST + .02 && p < .8)) { F.t = 0; F.a = F.p; F.ya = F.yaw; F.rate = 1; } }
      else if (F.t >= 1 && feet[1 - i].t >= 1) { const go = side(me.pos, me.yaw, r * (1 + kn * .35), kn ? (i ? .24 : -.24) : (i ? .035 : -.03)), far = hypot(go[0] - F.p[0], go[1] - F.p[1]), tw = abs(wrap(me.yaw + (i ? .16 : -.16) - F.yaw)); if (far > .085 || tw > .50) { F.t = 0; F.a = F.p; F.ya = F.yaw; F.idle = true; } }
      if (F.t < 1) {
        let goal; if (moving) { const left = (1 - F.t) * (1 - ST) / max(f, .2), st = ST / max(f, .2); goal = ahead(min(me.v * (left + st * .5) - .05 * clamp(me.v), max(.0, me.left === undefined ? 9 : me.left + .04)), r); F.t += dt * f / (1 - ST); } else { goal = { p: side(me.pos, me.yaw, r * (1 + kn * .35), kn ? (i ? .24 : -.24) : (i ? .035 : -.03)), y: me.yaw }; F.t += dt / .52; }
        const t = clamp(F.t), e = t * t * (3 - 2 * t), yaw = goal.y + (i ? .13 : -.13); F.b = near3(F.b, goal.p, F.t < .15 ? 1e3 : 14 + 12 * rn, dt); F.p = [mix(F.a[0], F.b[0], e), mix(F.a[1], F.b[1], e), max(mix(F.a[2], F.b[2], e), 0) + sin(PI * pow(t, .8)) * (moving ? .085 + .13 * rn : .045) + max(0, F.b[2] - F.a[2]) * sin(PI * t) * .6]; F.yaw = F.ya + wrap(yaw - F.ya) * e; F.heel = moving ? (.92 + .55 * rn) * (1 - clamp(t * (2.2 - .5 * rn))) : .25 * sin(PI * t); F.toe = moving ? .30 * clamp((t - .55) * 2.4) : 0; if (F.t >= 1) { F.t = 1; F.p = F.b.slice(); step1(i); } }
      else { const late = moving ? clamp((p - .32) / (ST - .32)) : 0; F.heel = near(F.heel || 0, moving ? late * .95 : kn && !i ? .95 * ease(me.kneel) : 0, 16, dt); F.toe = near(F.toe || 0, 0, 18, dt); }
    }
    // the staff goes forward with the left foot
    const L = feet[1]; me.carry = near(me.carry || 0, rn > .3 ? 1 : 0, 6, dt); if (rn > .3) { // running, he carries the staff low in the hand
      const c = side(me.pos, me.yaw, .36, .50 + .10 * sin(me.phase * TAU)); c[2] += .34 + .05 * cos(me.phase * TAU * 2); tip.p = tip.p.map((v, i) => mix(v + (i < 2 ? (i ? sin(me.head) : cos(me.head)) * me.v * dt : 0), c[i], 1 - exp(-9 * dt))); tip.t = 1; tip.up = true; return; }
    if (tip.up) { tip.up = false; tip.t = 0; tip.a = tip.p; }
    if (tip.t >= 1) { const want = side(me.pos, me.yaw, .345, .17 + me.kneelTo * .10), d = hypot(want[0] - tip.p[0], want[1] - tip.p[1]); if (moving ? L.t < .2 && d > .1 : d > .17) { tip.t = 0; tip.a = tip.p; } } if (tip.t < 1) { const go = moving ? (() => { const u = me.u + min(me.v * .52, me.left === undefined ? 9 : me.left) * S / 2 * me.dir, p = here(u); return side(p, heading(me.route, u) + (me.dir < 0 ? PI : 0), .335, .13); })() : side(me.pos, me.yaw, .345, .17 + me.kneelTo * .10); tip.t += dt / (moving ? .46 : .55); const t = clamp(tip.t), e = t * t * (3 - 2 * t); tip.b = near3(tip.b, go, t < .15 ? 1e3 : 14, dt); tip.p = [mix(tip.a[0], tip.b[0], e), mix(tip.a[1], tip.b[1], e), mix(tip.a[2], tip.b[2], e) + sin(PI * t) * .07]; if (tip.t >= 1) { tip.t = 1; tip.p = tip.b.slice(); } }
  }
  const pow = Math.pow, near3 = (a, b, r, dt) => a.map((v, i) => near(v, b[i], r, dt));
  let settled = true; function step1() { if (settled && !me.quiet) window.Sound && Sound.step && Sound.step(me.v); }

  // where he goes in a scene of his own: straight to a place, then he stands
  function* goTo(x, y, speed = .9, stop = .6) { me.goal = [x, y, speed]; let t = 0, last = 1e9, stuck = 0; while (t < 14) { const dt = yield; t += dt; const d = hypot(x - me.pos[0], y - me.pos[1]); if (d < stop) break; if (d > last - .4 * dt) { stuck += dt; if (stuck > .8) break; } else stuck = 0; last = d; } me.goal = null; }
  function step(dt, silent) {
    if (!ready) return; settled = !silent; time += dt; if (co && !silent) { const r = co.next(dt); if (r.done) co = me.route === 'free' ? null : journey(true); } const free = me.route === 'free'; if (free) { me.u = 0; me.dir = 1; if (!silent) C.drive(dt); const g = C.around(me.pos[0], me.pos[1]); me.open = g[0]; me.room = g[4]; } me.run = near(me.run, clamp((me.v - 1.75) / 1.3), 5, dt);
    // turning: the wish turns first, the head with it, the body after
    const walking = me.v > .05 && !me.back2, aim = walking ? heading(me.route, me.u + 3 * me.dir, 3) + (me.dir < 0 ? PI : 0) : me.face ? atan2(me.face[1] - me.pos[1], me.face[0] - me.pos[0]) : me.yaw; const fast = free && (walking || me.quick), tr = fast ? 7.5 : 2.2, y0 = me.yaw; me.want = wrap(me.want + clamp(wrap(aim - me.want), -tr * dt, tr * dt)); me.yaw += wrap(me.want - me.yaw) * (1 - exp(-(fast ? 10 : walking ? 4.5 : 2.6) * dt)); me.turn = near(me.turn, clamp(dt > 0 ? wrap(me.yaw - y0) / dt * .05 * clamp(me.v / 2) : 0, -.16, .16), 6, dt); me.yaw = wrap(me.yaw);
    { const k = exp(-me.v * dt * .9); me.off[0] *= k; me.off[1] *= k; } me.pos = here(me.u); me.kneel = near(me.kneel, me.kneelTo, 2.2, dt); me.reach = near(me.reach, me.reachTo, 2.0, dt); me.hi = near(me.hi, 0, .5, dt); const room = sample(me.route, me.u, 20); me.duck = near(me.duck, min(room, sample(me.route, me.u + 2.5 * me.dir, 20)) < 18 ? 1 : 0, 3.2, dt); me.wind = near(me.wind, me.route === 'chamber' ? .08 : clamp(sample(me.route, me.u, 7) / 60, .15, 1), 1, dt);
    { let y = 0, p = -.10; const t = me.look || (walking ? [...place(me.route, me.u + 11 * me.dir)].map((v, i) => i === 2 ? v + 11 : v) : null); if (t) { const eye = [me.pos[0], me.pos[1], me.pos[2] + 15.5 - me.kneel * 4.5]; const d = sub(t, eye); y = wrap(atan2(d[1], d[0]) - me.yaw); p = atan2(d[2], hypot(d[0], d[1])); } else { y = .5 * sin(time * .21) * sin(time * .093 + 1); p = .06 * sin(time * .17); } if (walking && me.look) y *= .8; headYaw = near(headYaw, clamp(y, -1.15, 1.15), 3.0, dt); headPitch = near(headPitch, clamp(p, -.75, .55), 2.8, dt); }
    gait(dt); body(dt);
  }

  /* ---- the story, told as one long sequence ---- */
  const cam = { on: false, t: 0, len: 1, e: 0 };
  // where the court's own view goes for a while; anyone who touches the picture takes it back
  function shotTo(p, zoom, pull, secs, lead) { if (C.calm || !lead && (C.busy() || cam.hold)) return false; const v = C.view; if (!cam.home) cam.home = [v.tx, v.ty, v.tz]; const s = p ? C.toScreen(p[0] + O, p[1] + O, p[2]) : null, h = cam.home; cam.from = [v.tx, v.ty, v.tz]; cam.to = p ? [mix(h[0], s[0], pull), mix(h[1], s[1], pull), min(3, h[2] * zoom)] : h.slice(); cam.t = 0; cam.len = secs; cam.on = true; cam.back = !p; return true; }
  const release = () => { cam.on = false; cam.home = null; };
  function camera(dt) { if (!cam.on) return; if (C.busy() && !cam.hold) { release(); return; } cam.t += dt; const e = ease(cam.t / cam.len), v = C.view; v.tx = mix(cam.from[0], cam.to[0], e); v.ty = mix(cam.from[1], cam.to[1], e); v.tz = mix(cam.from[2], cam.to[2], e); if (cam.back && cam.t > cam.len) release(); }

  const spot = (x, y, z = 100) => [x, y, z], TOWER = spot(0, 0, 200), DOOR = spot(-197, -225, 112), FALL = spot(-129, -205, 120), COLUMN = spot(-66, 192, 124);
  function* wait(s) { while (s > 0) s -= yield; }
  function* gaze(p, s) { me.look = p; yield* wait(s); }
  function* walk(to, speed = 1) { const n = count(me.route) - 1; let d = to - me.u; me.dir = me.dir || 1; me.dir = 1; if (me.route === 'walk') { d = ((d % n) + n) % n; if (d > n - 2) d = 0; } me.face = null; let left = d * 2 / S; while (left > .02) { const dt = yield; const top = min(speed * me.pace(), sqrt(2 * .55 * max(left - .015, .0004)) + .02), aim = heading(me.route, me.u + 2, 2), turn = abs(wrap(aim - me.yaw)); if (me.v < .06 && turn > .7) { me.face = here(me.u + 5); me.v = 0; continue; } me.face = null; me.v += clamp(top - me.v, -1.6 * dt, .75 * dt); const go = min(left, me.v * dt); me.left = left; me.u += go * S / 2; left -= go; } me.v = 0; me.left = undefined; if (me.route === 'walk') me.u %= n; }
  function* halt() { while (me.v > .03) { const dt = yield; me.v = max(0, me.v - 1.3 * dt); me.u += me.v * dt * S / 2; } me.v = 0; me.left = undefined; }
  me.dir = 1; me.pace = () => 1 - .35 * me.duck;
  // stops along the loop, in order; after any interruption he carries on from the next one
  const at = (x, y) => find('walk', x, y);
  const STOPS = [
    [188, -5, .95, function* () { me.look = spot(150, 14, WATER); }],
    // the walk has fallen in here, and the pond lies open at his feet
    [152, -9.5, .6, water],
    [108, -5, .82, function* () { me.face = spot(0, 0); shotTo(spot(50, 0, 140), 1.10, .35, 7); yield* wait(3.6); yield* gaze(spot(0, 0, 250), 3.2); yield* gaze(spot(30, -20, 130), 2.4); me.look = null; yield* wait(1.2); shotTo(null, 1, 0, 6); }, () => { me.look = TOWER; }],
    // round the foot of it, behind, and over the bridge
    [46, 47, .85, function* () { me.look = spot(40, 130, WATER); }],
    [12, 64, .7, function* () { yield* wait(2.5); me.look = null; }],
    [-124, 0, .9, function* () { me.face = spot(-140, -120); yield* gaze(FALL, 5); me.look = null; }],
    // from here the arch by the falling water can be seen, and it holds him for a moment
    [-203, 10, .9, function* () { me.face = DOOR; me.near = true; yield* gaze(FALL, 3); yield* gaze(DOOR, 6.5); me.look = null; yield* wait(1.4); me.near = false; }],
    [-206, 140, .95], [-90, 206, .95], [-53, 205, .6, column, () => { me.look = COLUMN; }],
    [56, 204, .95, function* () { me.face = spot(56, 300); yield* gaze(spot(60, 330, 120), 4); me.look = null; }],
    [236, 188, .95, function* () { me.face = spot(120, 60); yield* gaze(TOWER, 4.5); yield* gaze(spot(90, 90, 80), 3); me.look = null; }],
    [225, 70, .95], [240, -36, .95, function* () { me.face = spot(120, 0); yield* gaze(TOWER, 7); me.look = null; yield* wait(4); }]];
  function* journey(again) {
    if (!again) { me.face = spot(120, 0); me.look = TOWER; yield* wait(3.5); me.look = null; yield* wait(2.5); yield* gaze(spot(60, 120, 80), 2.6); me.look = null; }
    for (;;) { const end = count('walk') - 1.01, places = STOPS.map((q, i) => i === STOPS.length - 1 ? end : at(q[0], q[1])); let i = me.u > end - 2 ? 0 : places.findIndex(u => u > me.u + 3); if (i < 0) i = 0; if (me.u > end - 2) me.u = 0;
      for (; i < STOPS.length; i++) { const [, , speed, act, first] = STOPS[i]; first && first(); yield* walk(places[i], speed); if (act) yield* act(); } }
  }
  // slows, kneels at the edge, reaches down; the water answers and the fish come to see
  function* water() {
    const g = place('walk', me.u), x = g[0], y = g[1], loud = () => window.Sound && Sound.on ? 1.5 : 1, drop = (a, b, k) => C.ripple(x + a + O, y + b + O, WATER, k * loud()); me.face = spot(x - 4, y + 60); me.look = spot(x, y + 16, WATER); yield* wait(1.6); shotTo(spot(x, y + 6, 96), 1.18, .4, 6.5); yield* wait(1.8); me.kneelTo = 1; yield* wait(1.8);
    me.reachAt = [x + 1, y + 8.5, g[2] - 1.5]; me.reachTo = 1; yield* wait(1.7); drop(1, 10, .8); C.feed(x + 12 + O, y + 58 + O); window.Sound && Sound.drop(.8); yield* wait(1.5); drop(2, 12, .5); yield* wait(1.6); me.reachTo = 0; me.look = spot(x + 6, y + 34, WATER); yield* wait(3.4); drop(-2, 13, .35); yield* wait(1.4);
    me.kneelTo = 0; yield* wait(2.2); me.reachAt = null; yield* wait(1.2); me.look = null; shotTo(null, 1, 0, 6.5); yield* wait(.8);
  }
  // an old column with cut signs; a cloud moves off it while he looks
  function* column() { me.face = COLUMN; shotTo(COLUMN, 1.28, .5, 6.5); yield* wait(2.4); me.look = spot(-66, 192, 134); C.mark.to = 1; yield* wait(3); me.reachAt = [-60.5, 196.5, 113.5]; me.reachTo = 1; me.look = spot(-66, 192, 116); yield* wait(4.2); me.reachTo = 0; yield* wait(1.6); C.mark.to = 0; me.look = spot(-66, 192, 150); yield* wait(2); me.reachAt = null; me.look = null; shotTo(null, 1, 0, 6.5); yield* wait(.8); }

  /* ---- every frame, before the court is painted ---- */
  const sD = norm([.42, -.50, .86]), sA = norm(cross([0, 0, 1], sD)), sB = cross(sD, sA); const box = [0, 0, 12.5], sBox = [0, 0, 13], rBox = [0, 0, 12.5]; let light = {}, lip = 99, sunDir = sD, sunA = sA, sunB = sB; const COURT = { R: [-Math.SQRT1_2, Math.SQRT1_2, 0], U: [-.415627, -.415627, .809017], D: [.572061, .572061, .587785], O: [O, O, 104] }; let eye = COURT;
  const flat = w => { const r = sub(w, eye.O); return [dot(r, eye.R), dot(r, eye.U)]; };
  function pass(k, t, b, w4) { const u = C.u; gl.uniform1i(u(prog, 'pass'), k); gl.bindFramebuffer(gl.FRAMEBUFFER, t.mb || t.fb); gl.viewport(0, 0, t.n, t.n); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform4f(u(prog, 'box'), b[0], b[1], b[2], w4 || 0); gl.drawElements(gl.TRIANGLES, model.ni, gl.UNSIGNED_SHORT, 0); if (t.mb) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.mb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.fb); gl.blitFramebuffer(0, 0, t.n, t.n, 0, 0, t.n, t.n, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); } }
  function before(M0, cloud) {
    if (!ready || me.gone) return; const p = me.pos, w = [p[0] + O, p[1] + O, p[2]], u = C.u, s = flat([w[0], w[1], w[2] + 8.6]), v = eye.view || C.view, room = me.route === 'chamber', hw = C.W * v.k / 2 + 14, hh = C.H * v.k / 2 + 14; me.seen = abs(s[0] - v.x) < hw && abs(s[1] - v.y) < hh; if (!me.seen) return;
    box[0] = s[0]; box[1] = s[1]; const px = 2 * box[2] / v.k, n = px > 512 ? 1024 : px > 250 ? 512 : px > 120 ? 256 : 128; shot.size(n); const q = k => sample(me.route, me.u, k) / (room ? 1e4 : 100); light = { vis: room ? [0, 0, 0] : [q(3), q(4), q(5)], up: [q(6), q(7), q(8)], side: [q(9), q(10), q(11)], bounce: [q(12), q(13), q(14)], e: q(15), dir: [q(16), q(17), q(18)] }; lip = sample(me.route, me.u, 19); const level = room ? 2 : WATER; const refl = lip < 26; if (refl) mirror.size(max(128, n >> 1));
    gl.useProgram(prog); C.useGrain(prog); gl.bindVertexArray(vao); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.uniform4fv(u(prog, 'bone'), bones); gl.uniform3f(u(prog, 'at'), ...w); for (const [k, a] of [['cR', eye.R], ['cU', eye.U], ['cD', eye.D], ['org', eye.O]]) gl.uniform3f(u(prog, k), ...a); gl.uniform1f(u(prog, 'cham'), room ? 1 : 0); gl.uniform3f(u(prog, 'sA'), ...sunA); gl.uniform3f(u(prog, 'sB'), ...sunB); gl.uniform3f(u(prog, 'sD'), ...sunDir);
    const mid = 8.6; sBox[0] = mid * sunA[2] / sBox[2]; sBox[1] = mid * sunB[2] / sBox[2]; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.uniform1i(u(prog, "shadowMap"), 1); gl.uniform1i(u(prog, 'mask'), 0); pass(2, cast, sBox);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cast.tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, eye.mask || C.maskTex()); gl.uniform4f(u(prog, 'sBox'), sBox[0], sBox[1], sBox[2], 0); for (const [k, a] of [['cSun', M0.sun], ['cAmb', M0.amb], ['vis', light.vis], ['up', light.up], ['side', light.side], ['bounce', light.bounce], ['lampDir', light.dir], ['lantern', [lanternAt[0] + 0, lanternAt[1] + 0, lanternAt[2]]]]) gl.uniform3f(u(prog, k), ...a); gl.uniform3f(u(prog, 'lantern'), lanternAt[0] + O, lanternAt[1] + O, lanternAt[2]); gl.uniform1f(u(prog, 'cloud'), cloud); gl.uniform1f(u(prog, 'time'), C.time); gl.uniform1f(u(prog, 'kLamp'), M0.lamp); gl.uniform1f(u(prog, 'lampE'), light.e); gl.uniform1f(u(prog, 'hi'), me.hi); gl.uniform1f(u(prog, 'occl'), 1);
    pass(0, shot, box); if (refl) { const m = flat([w[0], w[1], 2 * level - w[2] - 8.6]); rBox[0] = m[0]; rBox[1] = m[1]; gl.uniform1f(u(prog, 'occl'), room ? 0 : lip * .727); pass(1, mirror, rBox, level); }
    me.refl = refl; gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
  }
  // what the court's own shader needs to know about him
  function bind(p) {
    if (!C) return; // the page may draw before his data has arrived
    const u = C.u, see = ready && !me.gone && me.seen; gl.uniform4f(u(p, 'hBox'), box[0], box[1], box[2], see ? 1 : 0); if (!see) return; [[7, 'hero', shot], [8, 'heroR', me.refl ? mirror : cast], [9, 'heroS', cast]].forEach(([i, n, t]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(u(p, n), i); }); gl.activeTexture(gl.TEXTURE0); gl.uniform4f(u(p, 'rBox'), rBox[0], rBox[1], rBox[2], me.refl ? 1 : 0); gl.uniform4f(u(p, 'sBox'), sBox[0], sBox[1], sBox[2], 0); gl.uniform3f(u(p, 'sA'), ...sunA); gl.uniform3f(u(p, 'sB'), ...sunB); gl.uniform3f(u(p, 'sD'), ...sunDir);
    const w = [me.pos[0] + O, me.pos[1] + O, me.pos[2]], a = place(me.route, me.u - 2), b = place(me.route, me.u + 2), d = [b[0] - a[0], b[1] - a[1]], L = d[0] * d[0] + d[1] * d[1] || 1, g = (b[2] - a[2]) / L; gl.uniform3f(u(p, 'hAt'), ...w); gl.uniform2f(u(p, 'hUp'), d[0] * g, d[1] * g); feet.forEach((f, i) => { const q = add(f.p, [cos(f.yaw), sin(f.yaw), 0], .05); gl.uniform4f(u(p, 'foot' + i), q[0] * S + O, q[1] * S + O, q[2] * S, exp(-max(0, f.p[2] - groundAt(me.route, me.u) / S) * 14)); }); gl.uniform3f(u(p, 'hLamp'), lanternAt[0] + O, lanternAt[1] + O, lanternAt[2]);
  }
  /* ---- what he notices ---- */
  let heard = 0; const glance = (p, s) => { if (co && me.route === 'free' || me.look || me.kneelTo || me.gone) return; me.look = p; const t = p; setTimeout(() => { if (me.look === t) me.look = null; }, s * 1000); };
  return { water, column, hero, putAt, goTo, stop() { co = null; me.goal = null; }, get busy() { return !!co; },
    start, step(dt) { step(dt); camera(dt); }, before, bind, me, cam, shotTo, release, put, find, place, count, wait, gaze, walk, halt, ease,
    light() { me.hi = 1; glance(TOWER.slice(), 3.2); }, sound(on) { if (on) glance(FALL.slice(), 3.6); }, note(i) { if (time - heard > 11) { heard = time; glance([spot(-129, -205, 130), spot(0, 0, 220), spot(60, 330, 130), spot(-186, 170, 150)][i % 4], 2.6); } },
    run(g) { me.kneelTo = me.reachTo = 0; me.near = false; me.look = me.face = null; C.mark.to = 0; co = g; }, resume() { me.near = false; co = journey(true); }, join, sample, spot, eye(e) { eye = e || COURT; }, lantern: () => lanternAt, feet: () => feet, get ready() { return ready; }, get P() { return P; }, sun(d) { sunDir = d ? norm(d) : sD; sunA = norm(cross([0, 0, 1], sunDir)); sunB = cross(sunDir, sunA); }, debug: { pose, feet: () => feet, tip: () => tip, cloth: () => cloth }
  };
})();
