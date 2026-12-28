/* The way in. The arch beside the falling water has an old doorway behind it. This file sets the doorway into the picture,
   watches for anyone who has really found it, and takes the wanderer (and the view) through and back again.
   There is no sign for it on the page: only a faint warm light in the arch, and leaves that keep blowing that way. */
window.Passage = (() => {
  const ARCH = { x: -18, y: 189 }, MID = [-204, -188, 108], DOOR = [-186, -245, 110], O = 640; // on the picture, then in the court
  let C, W, veil, state = 'quiet', dwell = 0, warm = 0, fall = 4, seen = false, room = null, loading = null, home = null;
  const { max, min, abs, sin } = Math, near = (v, to, r, dt) => v + (to - v) * (1 - Math.exp(-r * dt));
  const known = () => { try { return localStorage.getItem('court.door') === '1'; } catch (_) { return false; } }, learn = () => { seen = true; try { localStorage.setItem('court.door', '1'); } catch (_) { /* private window */ } };

  async function start(court) {
    C = court; W = window.Wanderer; seen = known(); await patch();
    // the same walk, the other way round, for coming back
    const s = W.P.secret, n = s.length / 21, back = []; for (let i = n - 1; i >= 0; i--) back.push(...s.slice(i * 21, i * 21 + 21)); W.P.back = back;
    veil = document.createElement('div'); veil.id = 'veil'; C.cv.after(veil);
    addEventListener('keydown', e => { if (e.key === 'Escape' && state === 'inside') room.leave(); });
  }
  // the doorway is a small piece of the same rendering, laid over the first picture
  async function patch() {
    const D = window.PASSAGE; if (!D) return; window.PASSAGE = null; const gl = C.gl, [x, y, w, h] = D.at, big = C.mw === 1600, f = big ? 1 : .7;
    const get = async (b64, k) => { const i = await C.pic(b64); const W0 = Math.round(w * f / k), H0 = Math.round(h * f / k); if (i.width === W0) return i; const j = await createImageBitmap(i, { resizeWidth: W0, resizeHeight: H0, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); i.close(); return j; };
    for (const [n, k] of [['amb', 1], ['sun', 1], ['lamp', 2], ['refl', 4]]) { const i = await get(D[n], k); gl.bindTexture(gl.TEXTURE_2D, C.tex[n]); gl.texSubImage2D(gl.TEXTURE_2D, 0, Math.round(x * f / k), Math.round(y * f / k), gl.RGBA, gl.UNSIGNED_BYTE, i); if (n !== 'refl') gl.generateMipmap(gl.TEXTURE_2D); i.close(); await C.rest(); }
    // heights, so leaves land on the new stones and the wanderer passes behind the right ones
    const i = await C.pic(D.mask), mw = Math.round(w * f / 2), mh = Math.round(h * f / 2), c = document.createElement('canvas'); c.width = mw; c.height = mh * 3; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, mw, mh * 3); i.close(); const out = new ImageData(mw, mh), X = Math.round(x * f / 2), Y = Math.round(y * f / 2);
    for (let k = 0; k < 3; k++) { const d = g.getImageData(0, mh * k, mw, mh).data; for (let j = 0; j < d.length; j += 4) out.data[j + k] = d[j]; } for (let j = 3; j < out.data.length; j += 4) out.data[j] = 255;
    for (let r = 0; r < mh; r++) C.map.set(out.data.subarray(r * mw * 4, (r + 1) * mw * 4), ((Y + r) * C.mw + X) * 4); gl.bindTexture(gl.TEXTURE_2D, C.maskTex()); gl.texSubImage2D(gl.TEXTURE_2D, 0, X, Y, gl.RGBA, gl.UNSIGNED_BYTE, out);
  }
  const fetchRoom = () => loading || (loading = Promise.all([C.load('js/chamber.js'), C.load('js/chamber-data.js')]).then(() => window.Chamber.start(C)).then(r => (room = r)).catch(e => { console.error(e); loading = null; state = 'quiet'; W.cam.hold = false; W.release(); W.me.gone = false; W.resume(); }));

  /* ---- noticing ---- */
  const framed = v => abs(ARCH.x - v.x) < C.W * v.k * .24 && abs(ARCH.y - v.y) < C.H * v.k * .27, drawn = v => abs(ARCH.x - v.x) < C.W * v.k * .5 && abs(ARCH.y - v.y) < C.H * v.k * .5;
  function step(dt) {
    if (!C) return; const v = C.view, he = W.me;
    if (state === 'quiet') {
      // looking closely, on purpose, for a while; sooner when the wanderer is already looking there himself
      const close = he.near ? v.z > 1.12 : v.z > 1.32, chosen = C.drag.last > 0 && !W.cam.on; dwell = close && chosen && framed(v) && !C.drag.on ? dwell + dt : max(0, dwell - dt * 1.5); if (dwell > (he.near ? 1.6 : 3)) begin();
      if (!C.calm && drawn(v) && (fall -= dt) < 0) { fall = 5 + Math.random() * 7; const l = C.leaves[Math.random() * C.leaves.length | 0]; if (l) { const p = C.toScreen(-226 + Math.random() * 14 + O, -196 + Math.random() * 16 + O, 150); C.drift(l, p[0], p[1], 150); l.vx = 3; l.vy = -9; } }
    }
    const want = state === 'quiet' ? .10 + .05 * sin(C.time * .7) + (he.near ? .55 : 0) + min(1, dwell / 2) * .9 : state === 'inside' ? 0 : 1.15; warm = near(warm, want, 1.1, dt); C.glow.v = warm * (.9 + .1 * sin(C.time * 5.3) * sin(C.time * 3.1)); C.glow.x = ARCH.x; C.glow.y = ARCH.y - 8; C.glow.r = 30;
  }
  function tap(x, y) { if (state !== 'quiet' || !C || x < ARCH.x - 24 || x > ARCH.x + 26 || y < ARCH.y - 24 || y > ARCH.y + 27) return false; begin(); return true; }

  /* ---- he goes in ---- */
  const cover = on => { veil.classList.toggle('on', on); };
  function begin() { if (state !== 'quiet') return; state = 'going'; dwell = 0; fetchRoom(); C.wake(120000); const v = C.view; home = W.cam.home || [v.tx, v.ty, v.tz]; W.release(); W.cam.hold = true; W.run(enter()); }
  const free = () => C.drag.on && C.drag.moved; // the picture was taken in hand again
  function* until(ok, limit) { let t = 0; while (!ok() && t < limit) t += yield; return t < limit; }
  function* enter() {
    const he = W.me, v = C.view; let letGo = false; const hand = g => (function* () { for (let r = g.next(0); !r.done;) { const dt = yield; if (free() && !letGo) { letGo = true; W.cam.hold = false; W.release(); } r = g.next(dt); } })();
    yield* hand(W.halt());
    W.shotTo(MID, 1.9 / v.tz, 1, 4.2, true); if (C.calm) { v.tz = 1.8; const s = C.toScreen(MID[0] + O, MID[1] + O, MID[2]); v.tx = s[0]; v.ty = s[1]; C.clamp(); }
    const p = he.pos, onWay = he.route === 'walk' && Math.hypot(p[0] + 203, p[1] - 10) < 26;
    if (onWay) { he.look = DOOR; yield* hand(W.wait(1.2)); W.join('secret'); yield* hand(W.walk(W.find('secret', -207, -112), 1.05)); }
    else { yield* until(() => !he.seen, 4.4); if (he.seen) { he.gone = true; } W.put('arcade', 0); he.gone = false; he.look = null; yield* hand(W.walk(W.count('arcade') - 8, 1.1)); W.join('secret'); yield* hand(W.walk(W.find('secret', -206, -150), .95)); }
    // he sees it: stops, the head turns, then the rest of him
    he.look = DOOR; yield* hand(W.wait(1.5)); he.face = DOOR; yield* hand(W.wait(1.7)); he.look = [-129, -205, 126]; yield* hand(W.wait(1.5)); he.look = DOOR; yield* hand(W.wait(.7));
    const n = W.count('secret') - 1.2, door = W.find('secret', -192, -243); if (!letGo) W.shotTo([-198, -222, 114], 2.9 / (W.cam.home || [0, 0, 1])[2], 1, 11, true); yield* hand(W.walk(door - 3, .62)); he.look = [-160, -245, 112]; yield* hand(W.wait(1.1));
    const walkIn = W.walk(n, .6); let r = walkIn.next(0), t = 0; while (!r.done && t < 2.4) { const dt = yield; t += dt; r = walkIn.next(dt); }
    if (letGo && !framed(v)) { yield* hand(W.wait(5)); return yield* out(); }
    cover(true); t = 0; while (t < 1.5) { const dt = yield; t += dt; if (!r.done) r = walkIn.next(dt); } he.v = 0;
    if (!(yield* until(() => room, 12))) { cover(false); return yield* out(); }
    state = 'inside'; C.root.classList.add('inside'); const kept = [v.tx, v.ty, v.tz]; room.open(); cover(false); yield* room.story(); learn();
    cover(true); yield* W.wait(1.5); room.close(); C.root.classList.remove('inside'); [v.tx, v.ty, v.tz] = kept; [v.x, v.y, v.z] = kept; C.clamp(); state = 'going'; yield* W.wait(.3); yield* out();
  }
  // and comes back to his walk, as if nothing had happened
  function* out() {
    const he = W.me; he.gone = false; W.put('back', 4); cover(false); const v = C.view; if (W.cam.hold) { W.cam.home = home; W.cam.from = [v.tx, v.ty, v.tz]; W.cam.to = home; W.cam.t = 0; W.cam.len = 11; W.cam.on = !C.calm; W.cam.back = false; if (C.calm) [v.tx, v.ty, v.tz] = home; }
    yield* W.walk(W.find('back', -207, -90), .8); W.cam.hold = false; W.release(); state = 'quiet'; dwell = 0; yield* W.walk(W.find('back', -203, -14), .95); W.join('walk', W.find('walk', -206, 26)); W.resume();
  }
  return { start, step, tap, begin, get state() { return state; }, get found() { return seen; } };
})();
