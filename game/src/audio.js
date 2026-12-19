// Procedural audio: twin-engine drone that tracks throttle, wind rush with speed,
// warning beeps and a touchdown thump. Starts on first user gesture; silent in shots.
let ctx = null, engineOsc = null, engineGain = null, windGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 62;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(lp).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(bp).connect(windGain).connect(ctx.destination);
    noise.start();
  } catch { ctx = null; }
}

export function updateAudio(state) {
  if (!ctx) return;
  const rpm = state.engineOut ? state.throttle * 0.55 : state.throttle;
  engineOsc.frequency.setTargetAtTime(48 + rpm * 72, ctx.currentTime, 0.1);
  engineGain.gain.setTargetAtTime(0.015 + rpm * 0.075, ctx.currentTime, 0.1);
  windGain.gain.setTargetAtTime(Math.min(0.09, state.speed / 2200), ctx.currentTime, 0.15);
}

export function beep(freq = 880, dur = 0.14, gain = 0.06) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}
