// Quiet water, wind in leaves and a few slow notes, all made live. Starts only when asked.
window.Sound = (() => {
  let A, out, room, wind, fall, noise, bus, pan, near, on = false, timer; const SCALE = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392, 440];
  function start() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; A = new C(); out = A.createGain(); out.gain.value = 0; const lim = A.createDynamicsCompressor(); lim.threshold.value = -14; out.connect(lim).connect(A.destination);
    const ir = A.createBuffer(2, A.sampleRate * 4, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const p = i / d.length; l += ((Math.random() * 2 - 1) - l) * (.45 - p * .38); d[i] = l * Math.pow(1 - p, 2.6); } } room = A.createConvolver(); room.buffer = ir; room.connect(out);
    const n = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = n;
    bus = A.createGain(); bus.gain.value = 1; pan = A.createStereoPanner ? A.createStereoPanner() : A.createGain(); bus.connect(pan).connect(out); near = A.createGain(); near.connect(out); const hiss = (f, q, v, type = 'bandpass', to = out) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = n; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = v; s.connect(b).connect(g).connect(to); s.start(0, Math.random() * 3); return { b, g }; }, lfo = (p, f, a) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.value = a; o.connect(g).connect(p); o.start(); };
    fall = hiss(900, .5, .05, 'bandpass', bus); const low = hiss(300, .6, .07, 'lowpass', bus); lfo(fall.b.frequency, .23, 180); lfo(low.g.gain, .11, .02); wind = hiss(520, .9, .035, 'bandpass', near); lfo(wind.g.gain, .07, .022); lfo(wind.b.frequency, .05, 200); return true;
  }
  function note(f, v, len, at = 0) { const t = A.currentTime + at, o = A.createOscillator(), p = A.createOscillator(), g = A.createGain(), h = A.createGain(); o.type = 'sine'; p.type = 'triangle'; o.frequency.value = f; p.frequency.value = f * 2; h.gain.value = .12; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.exponentialRampToValueAtTime(.0002, t + len); o.connect(g); p.connect(h).connect(g); g.connect(room); g.connect(out); o.start(t); p.start(t); o.stop(t + len + .1); p.stop(t + len + .1); }
  function phrase() { if (on && A.state === 'running') { const i = Math.random() * 5 | 0; note(SCALE[i] / 2, .05, 6); window.Wanderer && Wanderer.note(i); [0, 2, 4, 3].slice(0, 2 + Math.random() * 3 | 0).forEach((k, j) => note(SCALE[(i + k) % 9], .035, 4.5, j * (1.1 + Math.random() * .5))); } timer = setTimeout(phrase, 7000 + Math.random() * 6000); }
  return {
    toggle() { if (!A && !start()) return false; on = !on; A.resume(); out.gain.setTargetAtTime(on ? 1.4 : 0, A.currentTime, on ? .8 : .2); clearTimeout(timer); if (on) timer = setTimeout(phrase, 1500); return on; },
    sleep(h) { if (A && on) h ? A.suspend() : A.resume(); },
    drop(k = 1) { if (!on) return; const t = A.currentTime, o = A.createOscillator(), g = A.createGain(), f = 520 + Math.random() * 320; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07 * k, t + .008); g.gain.exponentialRampToValueAtTime(.0002, t + .22); o.connect(g); g.connect(out); g.connect(room); o.start(t); o.stop(t + .3); },
    // a boot on stone: a dull knock and a little grit
    step(v = 1) { if (!on) return; const t = A.currentTime, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; b.type = 'lowpass'; b.frequency.value = 420 + Math.random() * 260; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045 + .03 * v, t + .012); g.gain.exponentialRampToValueAtTime(.0002, t + .16); s.connect(b).connect(g); g.connect(out); g.connect(room); s.start(t, Math.random() * 3); s.stop(t + .2); },
    // how near the falling water is (0 to 1), on which side, and how open the sky
    place(f, p, open) { if (!on) return; const t = A.currentTime; bus.gain.setTargetAtTime(.10 + 2.6 * f, t, .15); if (pan.pan) pan.pan.setTargetAtTime(p * (1 - f * .5), t, .15); near.gain.setTargetAtTime(.35 + .75 * Math.min(1, open * 1.3), t, .4); },
    // old stone, waking
    stone() { if (!on) return; const t = A.currentTime, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; b.type = 'lowpass'; b.frequency.setValueAtTime(90, t); b.frequency.linearRampToValueAtTime(260, t + 1.2); b.frequency.linearRampToValueAtTime(80, t + 2.8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + 1); g.gain.exponentialRampToValueAtTime(.0002, t + 3); s.connect(b).connect(g); g.connect(out); g.connect(room); s.start(t); s.stop(t + 3.1); },
    found() { if (!on) return; [0, 4, 7, 8].forEach((k, i) => note(SCALE[k], .05, 6, .2 + i * .42)); },
    get on() { return on; },
    rustle() { if (!on) return; wind.g.gain.setTargetAtTime(.13, A.currentTime, .08); wind.g.gain.setTargetAtTime(.035, A.currentTime + .4, .5); }
  };
})();
