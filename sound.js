// All sound is made here with Web Audio: wet, close and bassy, so it carries through a phone stream.
const Snd = (() => {
  let ac, out, noise, creak, creakG, creakF, flow, flowG, flowF, on = true;
  const R = Math.random;
  function boot() {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    out = ac.createGain(); out.gain.value = on ? .9 : 0; out.connect(comp); comp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    creak = ac.createOscillator(); creak.type = 'sawtooth'; creak.frequency.value = 60;
    creakF = ac.createBiquadFilter(); creakF.type = 'bandpass'; creakF.frequency.value = 500; creakF.Q.value = 6;
    creakG = ac.createGain(); creakG.gain.value = 0; creak.connect(creakF); creakF.connect(creakG); creakG.connect(out); creak.start();
    flow = ac.createBufferSource(); flow.buffer = noise; flow.loop = true;
    flowF = ac.createBiquadFilter(); flowF.type = 'lowpass'; flowF.frequency.value = 300; flowF.Q.value = 4;
    flowG = ac.createGain(); flowG.gain.value = .02; flow.connect(flowF); flowF.connect(flowG); flowG.connect(out); flow.start();
  }
  const env = (t, a, len, v) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; };
  function tone(f0, f1, len, v, type = 'sine', wait = 0) {
    if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(env(t, .006, len, v)); o.start(t); o.stop(t + len + .02);
  }
  function hiss(f0, f1, len, v, q = 2, wait = 0) {
    if (!ac) return; const t = ac.currentTime + wait, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); s.connect(b); b.connect(env(t, .004, len, v)); s.start(t, R() * 1.5); s.stop(t + len + .02);
  }
  return {
    boot,
    set(v) { on = v; if (out) out.gain.value = v ? .9 : 0; },
    squelch(k = 1) { tone(110 + R() * 160, 260 + R() * 420, .05 + R() * .05, .14 * k); hiss(700 + R() * 900, 1800 + R() * 1600, .05 + R() * .04, .16 * k, 5); },
    burst() { tone(420, 90, .13, .4); hiss(2600, 500, .16, .5, 1.5); for (let i = 0; i < 4; i++) tone(180 + R() * 200, 500 + R() * 300, .06, .16, 'sine', .05 + i * .045); },
    schlop() { tone(70, 340, .2, .6); hiss(400, 2600, .22, .6, 1.4); tone(300, 60, .22, .5, 'sine', .18); },
    ping() { tone(1500, 700, .12, .3, 'triangle'); hiss(5000, 3000, .05, .5, 2); },
    snap() { hiss(4000, 200, .3, 1.2, .6); tone(900, 40, .4, .8, 'triangle'); tone(180, 30, .8, .7, 'sine', .08); },
    clue() { [523, 784, 1047].forEach((f, i) => tone(f, f, .22, .16, 'triangle', i * .07)); },
    lock() { tone(330, 330, .09, .2, 'square'); tone(494, 494, .14, .2, 'square', .08); },
    growl() { tone(62, 38, 1.3, .8, 'sawtooth'); tone(48, 30, 1.4, .9); hiss(180, 90, 1.2, .8, 2); },
    beat() { tone(70, 38, .16, .9); tone(62, 34, .18, .7, 'sine', .2); },
    pop() { tone(60, 700, .12, .9); hiss(300, 5000, .2, 1.2, .8); tone(140, 32, .9, 1, 'sine', .1); [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, .5, .16, 'triangle', .55 + i * .09)); },
    good() { [659, 880, 1319].forEach((f, i) => tone(f, f, .3, .16, 'triangle', i * .09)); },
    bad() { tone(220, 90, .6, .3, 'sawtooth'); },
    live(tension, swirl) {
      if (!ac) return; const t = ac.currentTime, k = Math.max(0, tension - .35);
      creak.frequency.setTargetAtTime(38 + k * 90 + R() * 18, t, .03); creakF.frequency.setTargetAtTime(380 + k * 1300, t, .05); creakG.gain.setTargetAtTime(Math.min(.5, k * .5), t, .05);
      flowG.gain.setTargetAtTime(.02 + swirl * .5, t, .1); flowF.frequency.setTargetAtTime(260 + swirl * (500 + 300 * Math.sin(t * 17)), t, .04);
    },
  };
})();
