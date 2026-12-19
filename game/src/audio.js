// All sound is synthesised with WebAudio: no files, no network.
let ctx = null;
let master = null;
let muted = false;
let engine = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.18, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, cutoff) {
  if (!ctx || muted) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = cutoff || 900;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start();
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.12); },
  stamp() { noiseBurst(0.09, 0.25, 1400); tone(180, 0.12, 'sine', 0.22, 90); },
  delivered(perfect) {
    tone(523, 0.14, 'triangle', 0.16);
    tone(659, 0.14, 'triangle', 0.16, null, 0.09);
    tone(perfect ? 1047 : 784, 0.22, 'triangle', 0.18, null, 0.18);
  },
  missed() { tone(330, 0.3, 'sawtooth', 0.07, 196); },
  late() { tone(440, 0.16, 'square', 0.06); tone(440, 0.16, 'square', 0.06, null, 0.22); },
  pickup() { tone(880, 0.1, 'sine', 0.15); tone(1319, 0.16, 'sine', 0.14, null, 0.07); },
  crash() { noiseBurst(0.35, 0.4, 500); tone(120, 0.35, 'sine', 0.3, 55); },
  warning() { tone(988, 0.12, 'square', 0.05); },
  gameOver() { tone(392, 0.3, 'triangle', 0.16); tone(330, 0.3, 'triangle', 0.16, null, 0.28); tone(262, 0.55, 'triangle', 0.16, null, 0.56); },
};

// A soft propeller-and-wind loop whose pitch follows the throttle.
export function engineSound(speedRatio, flying) {
  if (!ctx) return;
  if (!flying) {
    if (engine) { try { engine.osc.stop(); engine.wind.stop(); } catch (e) { /* already stopped */ } engine = null; }
    return;
  }
  if (!engine) {
    const osc = ctx.createOscillator(); osc.type = 'sawtooth';
    const oscGain = ctx.createGain(); oscGain.gain.value = 0.015;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    osc.connect(filter); filter.connect(oscGain); oscGain.connect(master); osc.start();
    const n = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const white = Math.random() * 2 - 1; last = (last + 0.03 * white) / 1.03; data[i] = last * 3; }
    const wind = ctx.createBufferSource(); wind.buffer = buffer; wind.loop = true;
    const windGain = ctx.createGain(); windGain.gain.value = 0.05;
    wind.connect(windGain); windGain.connect(master); wind.start();
    engine = { osc, oscGain, wind, windGain };
  }
  const t = ctx.currentTime;
  engine.osc.frequency.setTargetAtTime(52 + speedRatio * 46, t, 0.1);
  engine.windGain.gain.setTargetAtTime(muted ? 0 : 0.03 + speedRatio * 0.07, t, 0.1);
}
