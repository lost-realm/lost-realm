/* The room behind the water. A second picture, lit by the same rules as the court: sky light, one shaft of sun, and what the sun
   throws back from the stone. The sun is stored with the place in the tall window it came through, so it can arrive slowly.
   Nothing here is written over the picture; the lettering is cut into the stone and lit like the rest of it. */
window.Chamber = (() => {
  const HX = 60, HY = 45, AZ = 24 * Math.PI / 180, EL = 27 * Math.PI / 180, O = 640, { sin, cos, min, max, exp, abs } = Math;
  const EYE = { R: [-sin(AZ), cos(AZ), 0], U: [-sin(EL) * cos(AZ), -sin(EL) * sin(AZ), cos(EL)], D: [cos(EL) * cos(AZ), cos(EL) * sin(AZ), sin(EL)], O: [O, O, 22] };
  const v3 = a => `vec3(${a.map(n => n.toFixed(6)).join(',')})`;
  const ROOM = head => head + `
uniform sampler2D amb,sun,bou,ra,rs,beam,mask,hero,heroR;uniform vec2 res;uniform vec3 view,cSun,cAmb,hLamp;uniform float time,dawn,kLamp,dim,still;uniform vec4 hBox,rBox,foot0,foot1,rip[6];out vec4 o;
vec3 sq(vec3 c){return c*c;}
vec4 figure(sampler2D t,vec4 b,vec2 s){vec2 u=(s-b.xy)/b.z*.5+.5;if(b.w<.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);vec4 c=textureLod(t,u,0.);if(c.a<.004)return vec4(0.);vec3 k=c.rgb/c.a;return vec4(k*k*4.*c.a,c.a);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
// how much of the sun has reached a place that is lit through part a of the window (0 top, 1 sill)
float come(float a){float e=dawn*1.24-.12;return 1.-smoothstep(e-.10,e+.03,a);}
void main(){vec2 s=(gl_FragCoord.xy-res*.5)*view.z+view.xy,uv=vec2(s.x,-s.y)/vec2(120.,90.)+.5;vec4 m=texture(mask,uv);float t=m.g*180.-90.;
 vec3 p=${v3(EYE.O)}+${v3(EYE.R)}*s.x+${v3(EYE.U)}*s.y+${v3(EYE.D)}*t;
 float full=clamp(dawn,0.,1.),G=pow(full,1.3),sway=.90+.16*(n(vec2(time*.35,s.y*.06))-.5)+.08*n(vec2(time*.9,s.x*.1));vec3 S=cSun*sway;float water=smoothstep(.35,.7,m.r);
 // the floor of the water, seen through small moving waves
 vec2 q=p.xy;vec2 e=vec2(.35,0.),a=q*.16+vec2(time*.055,time*.04),b=q*.43-vec2(time*.08,-time*.06);vec2 N=vec2(n(a+e.xy)-n(a-e.xy),n(a+e.yx)-n(a-e.yx))*.34+vec2(n(b+e.xy)-n(b-e.xy),n(b+e.yx)-n(b-e.yx))*.15;float ring=0.;
 for(int i=0;i<6;i++){vec4 r=rip[i];if(r.w<=0.)continue;float age=time-r.z,d=length(q-r.xy),f=age*7.;float k=exp(-abs(d-f)*.55)*exp(-age*.75)*r.w;float w=sin((d-f)*1.7);N+=(q-r.xy)/(d+.3)*w*k*.55;ring+=max(0.,w)*k;}
 vec2 off=vec2(N.y*.9-N.x*.4,-(N.x*.41+N.y*.18));vec2 u2=uv;if(water>.01){u2=uv+off*1.5/vec2(120.,-90.)*still;if(texture(mask,u2).r<.5)u2=uv;}
 float lit=come(texture(mask,u2).b);float panel=step(abs(p.x-626.),1.2)*step(abs(p.y-640.),12.3)*step(12.7,p.z)*step(p.z,45.9); // unlit, the cuts are full of dust and shadow and hardly show
 vec3 A=sq(mix(texture(amb,u2,panel*(1.-lit)*.7).rgb,textureLod(amb,u2,4.6).rgb,panel*(1.-lit)*.62))*.25,B=sq(texture(sun,u2).rgb)*2.5,E=sq(mix(texture(bou,u2).rgb,textureLod(bou,u2,4.).rgb,panel*(1.-lit)))*.4*mix(1.,.45+.55*lit,panel);
 float feet=.66*max(exp(-dot(p-foot0.xyz,p-foot0.xyz)/2.4)*foot0.w,exp(-dot(p-foot1.xyz,p-foot1.xyz)/2.4)*foot1.w)*hBox.w;
 vec3 col=(A*1.75*cAmb+B*S*lit+E*2.7*S*G)*(1.-feet);
 // his lantern
 vec3 d=p-hLamp;vec3 tone=A/max(.004,max(A.r,max(A.g,A.b)));col+=tone*vec3(1.,.52,.20)*kLamp*hBox.w*(1.-.6*feet)*2.0/(dot(d,d)+34.)*(.94+.06*n(vec2(time*6.,1.)));
 // light thrown up from the water onto the stone
 {vec2 c=vec2(p.y,p.z*.8+p.x*.5)*.13+.4*vec2(n(p.yz*.09+time*.05),n(p.yz*.08-time*.06));float t1=1.-abs(n(c+vec2(time*.05,time*.03))*2.-1.),t2=1.-abs(n(c*1.8-vec2(time*.04,-time*.06)+4.)*2.-1.);float th=pow(t1,12.)*.8+pow(t2,14.)*.6;col+=(1.-water)*tone*S*G*th*.055*exp(-max(p.z-4.,0.)*.055)*smoothstep(60.,10.,length(p.xy-vec2(632.,640.)))*still;}
 if(water>.01){vec2 u3=uv+off*vec2(2.4,5.)/vec2(120.,-90.)*still;vec3 Q=sq(texture(ra,u3).rgb)*.12*cAmb*2.+sq(texture(rs,u3).rgb)*2.*S*come(texture(mask,u3).a);vec4 HR=figure(heroR,rBox,s+off*vec2(1.6,-3.)*still);Q=mix(Q,HR.rgb,HR.a*.94);col=mix(col,Q,.40*water)+(cAmb*.02+S*G*.05)*ring*water;}
 // air: dust hangs in the shaft
 vec3 h3=sq(texture(beam,uv).rgb);float haze=h3.r*come(.17)+h3.g*come(.5)+h3.b*come(.83);float dust=.62+.75*fbm(s*.05+vec2(time*.02,-time*.013)+n(s*.02+time*.02));vec4 HE=figure(hero,hBox,s);
 vec3 air=S*vec3(3.3,2.85,2.1)*haze*dust*.022+cAmb*vec3(.0022,.0030,.0030);col+=air;vec3 soft=sq(textureLod(sun,uv,4.5).rgb)*2.5*S*lit+sq(textureLod(sun,uv,6.).rgb)*2.5*S*G*.5;col+=soft*.055;
 col=col*(1.-HE.a)+HE.rgb+air*HE.a*.35;
 col*=1.30;float l=dot(col,vec3(.3,.55,.15));col=mix(vec3(l),col,.86);col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(col,vec3(1./2.2));l=dot(col,vec3(.3,.55,.15));
 col=mix(col*vec3(.95,1.02,.96)+vec3(.012,.019,.016),col*vec3(1.02,1.,.93),smoothstep(.1,.75,l));vec2 vg=(gl_FragCoord.xy-res*.5)/res;col*=1.-dot(vg,vg)*.85;col*=dim;col+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.020;o=vec4(col,1.);}`;
  // dust: each speck knows whether the sun is on it
  const N = 150, DUST = `#version 300 es
precision highp float;uniform vec2 res;uniform vec3 view;uniform float time,dawn,px;out float k;
float r(float i,float s){return fract(sin(i*12.9898+s*78.233)*43758.5453);}
void main(){float i=float(gl_VertexID);vec3 p=vec3(-14.+44.*r(i,1.),-34.+58.*r(i,2.),4.+58.*r(i,3.));p+=vec3(sin(time*.11*(.5+r(i,4.))+i),cos(time*.09*(.5+r(i,5.))+i*2.),sin(time*.07+i*3.))*2.4;p.z=4.+mod(p.z-4.-time*(.12+.25*r(i,6.)),58.);
 float a=(p.y+36.)/.74;float x=p.x+.40*a,z=p.z+.54*a;float on=smoothstep(-3.4,-1.8,x)*smoothstep(17.2,15.,x)*smoothstep(17.,20.,z)*smoothstep(98.,90.,z);float e=dawn*1.24-.12;on*=1.-smoothstep(e-.1,e+.03,clamp((94.-z)/74.,0.,1.));
 vec3 q=p-vec3(0.,0.,22.);vec2 s=vec2(dot(q,${v3(EYE.R)}),dot(q,${v3(EYE.U)}));gl_Position=vec4((s-view.xy)/view.z/res*2.,0.,1.);float tw=.55+.45*sin(time*(.6+r(i,7.))+i);k=on*tw*(.35+.65*r(i,8.));gl_PointSize=px*(1.2+1.9*r(i,9.));}`, DUST_F = `#version 300 es
precision highp float;in float k;uniform vec3 cSun;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=k*smoothstep(1.,.1,d)*.62;o=vec4(cSun*vec3(1.,.93,.76)*a,0.);}`;

  let C, W, gl, pRoom, pDust, vd, tex = {}, view = { x: 0, y: 0, k: 1 }, dawn = 0, dim = 0, to = 1, leaving = false, open = false, age = 0, say, rip = Array.from({ length: 6 }, () => [0, 0, 0, 0]), ri = 0, drip = 2, cam = null;
  async function start(court) {
    C = court; W = window.Wanderer; gl = C.gl; const D = window.CHAMBER; window.CHAMBER = null; pRoom = C.prog(C.QUAD, ROOM(C.HEAD)); pDust = C.prog(DUST, DUST_F); vd = gl.createVertexArray();
    const small = C.mw < 1600; for (const n of ['amb', 'sun', 'bou', 'ra', 'rs', 'beam']) { let i = await C.pic(D[n]); if (small && i.width > 1700) { const j = await createImageBitmap(i, { resizeWidth: 1760, resizeHeight: 1320, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); i.close(); i = j; } tex[n] = C.upload(i, n === 'sun' || n === 'amb' || n === 'bou'); i.close(); D[n] = null; await C.rest(); }
    { const i = await C.pic(D.mask), w = i.width, h = i.height / 4, c = document.createElement('canvas'); c.width = w; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const m = new Uint8ClampedArray(w * h * 4); for (let k = 0; k < 4; k++) { const d = x.getImageData(0, h * k, w, h).data; for (let j = 0; j < d.length; j += 4) m[j + k] = d[j]; await C.rest(); }
      // raw bytes: the fourth channel is data, not transparency
      const t = tex.mask = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(m.buffer)); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); i.close(); }
    for (const p of [pRoom, pDust]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('chamber ' + p.s.map(q => gl.getShaderInfoLog(q)).join('\n'));
    W.P.chamber = D.path; say = document.createElement('p'); say.className = 'sr'; say.setAttribute('role', 'status'); C.cv.after(say); return api;
  }
  // a view is a middle and how much must be visible; the picture is always wide enough to cover the screen
  const fit = f => { const k = min(max(f[2] / C.W, f[3] / C.H), 2 * HX / C.W, 2 * HY / C.H), a = max(0, HX - C.W * k / 2), b = max(0, HY - C.H * k / 2); return [min(a, max(-a, f[0])), min(b, max(-b, f[1])), k]; };
  const DOOR = [40, -8, 30, 50], WHOLE = [9, 0, 41, 76], STONE = () => C.W > C.H ? [9.5, 2.5, 40, 58] : [11, 2, 40, 50];
  const ease = t => { t = min(1, max(0, t)); return t * t * t * (t * (6 * t - 15) + 10); };
  function frame(dt) { if (!cam) return; cam.t += dt; const a = fit(cam.a), b = fit(cam.b), e = C.calm ? 1 : ease(cam.t / cam.len); view.x = a[0] + (b[0] - a[0]) * e; view.y = a[1] + (b[1] - a[1]) * e; view.k = a[2] * Math.pow(b[2] / a[2], e); }
  const shot = (b, len) => { cam = { a: cam ? cam.b : b, b, t: 0, len }; };
  const drop = (x, y, k) => { rip[ri = (ri + 1) % 6] = [x + O, y + O, C.time, k]; };
  function step(dt) { age += dt; dim += (to - dim) * (1 - exp(-dt * 1.6)); frame(dt); if ((drip -= dt) < 0) { drip = 3.5 + Math.random() * 5; const on = window.Sound && Sound.on; drop(8 + Math.random() * 22, -14 + Math.random() * 30, on ? 1 : .6); on && Sound.drop(.55); } }
  function draw(M) {
    if (!open) return false; const u = C.u, night = max(0, (M.lamp - .5) * 2); // at night it is the moon that comes in, so the eye opens a little wider
    const sun = M.sun.map(c => c * (1 + night * 3.4)), amb = M.amb.map(c => c * (1 + night * 2.2)), lamp = max(.26, M.lamp * .5); W.before({ sun: sun.map(c => c * dawn * 6), amb: amb.map(c => c * 4.6), lamp }, 0);
    gl.viewport(0, 0, C.W, C.H); gl.useProgram(pRoom); C.useGrain(pRoom); ['amb', 'sun', 'bou', 'ra', 'rs', 'beam'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(u(pRoom, n), i); }); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, tex.mask); gl.uniform1i(u(pRoom, 'mask'), 10); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u(pRoom, 'hero'), 7); gl.uniform1i(u(pRoom, 'heroR'), 8); W.bind(pRoom); gl.uniform2f(u(pRoom, 'res'), C.W, C.H); gl.uniform3f(u(pRoom, 'view'), view.x, view.y, view.k); gl.uniform3f(u(pRoom, 'cSun'), ...sun); gl.uniform3f(u(pRoom, 'cAmb'), ...amb); gl.uniform1f(u(pRoom, 'time'), C.time); gl.uniform1f(u(pRoom, 'dawn'), dawn); gl.uniform1f(u(pRoom, 'kLamp'), lamp); gl.uniform1f(u(pRoom, 'dim'), dim); gl.uniform1f(u(pRoom, 'still'), C.calm ? .3 : 1); gl.uniform4fv(u(pRoom, 'rip'), rip.flat());
    gl.bindVertexArray(C.vq); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (dawn > .02) { gl.useProgram(pDust); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vd); gl.uniform2f(u(pDust, 'res'), C.W, C.H); gl.uniform3f(u(pDust, 'view'), view.x, view.y, view.k); gl.uniform1f(u(pDust, 'time'), C.calm ? 0 : C.time); gl.uniform1f(u(pDust, 'dawn'), dawn); gl.uniform1f(u(pDust, 'px'), max(1, C.H / 900)); gl.uniform3f(u(pDust, 'cSun'), ...sun.map(c => c * dim)); gl.drawArrays(gl.POINTS, 0, N); gl.disable(gl.BLEND); }
    return true;
  }
  const TOP = [-14, 0, 42], LINES = [-14, 1, 27], LOW = [-14, 1, 16];
  // walks in from the dark, stands, and lets the sun find the stone
  function* story(again) {
    const he = W.me, wait = function* (s) { while (s > 0 && !leaving) s -= yield; }, go = function* (to, v) { const g = W.walk(to, v); let r = g.next(0); while (!r.done && !leaving) r = g.next(yield); if (leaving) he.v = 0; };
    // the second time the sun is there already, and nobody has to wait for it
    if (again) { cam = null; dawn = .62; shot(WHOLE, 1); shot(STONE(), 7.5); he.look = LINES; const g = go(W.count('chamber') - 1.1, 1.05); let r = g.next(0), s = 0; while (!leaving && (!r.done || s < 9)) { const dt = yield; s += dt; dawn = min(1, .62 + s * .09); if (!r.done) r = g.next(dt); else he.face = [-14, 6, 30]; } to = 0; yield* W.wait(leaving ? .6 : 1.2); return; }
    cam = null; shot(DOOR, 1); shot(WHOLE, 9.5); he.look = null; yield* go(W.count('chamber') - 6, .78); he.look = TOP; yield* go(W.count('chamber') - 1.1, .55); he.face = [-14, 6, 30]; yield* wait(2.2);
    // the sun comes round to the window
    let t = 0; shot(STONE(), 15); while (t < 11.5 && !leaving) { const dt = yield; t += dt; dawn = min(1, t / 11.5); dawn = dawn * dawn * (3 - 2 * dawn) * .55 + dawn * .45; if (t > 4.5) he.look = LINES; if (t > 9) he.look = LOW; }
    if (!leaving) { dawn = 1; say.textContent = 'Cut into the stone, and lit now by the sun: Every world begins with someone who imagines it. Created by Jay P.'; } yield* wait(6); he.look = LINES; yield* wait(4.5); he.look = [-2, -36, 60]; yield* wait(3); he.look = LOW; yield* wait(5.5); to = 0; yield* W.wait(leaving ? .6 : 1.4);
  }
  const api = { story,
    open(again) { open = true; leaving = false; dawn = 0; dim = 0; to = 1; age = 0; cam = null; view.x = 0; W.eye({ ...EYE, view, mask: tex.mask }); W.sun([.40, -.74, .54]); W.put('chamber', again ? max(4, W.count('chamber') - 16) : 4); C.other = { draw, step, tap: () => { if (age > 4) leaving = true; return true; } }; },
    close() { open = false; C.other = null; say.textContent = ''; W.eye(null); W.sun(null); }, leave() { leaving = true; },
    set dawn(v) { dawn = v; }, get dawn() { return dawn; }, view, STONE, WHOLE, DOOR, look(f) { cam = null; shot(f, 1); frame(0); dim = to = 1; } };
  return { start };
})();
