// Synthesised WebAudio sounds: no files, no network. Every note is made here.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.16, gain = 0.16, delay = 0, slide = 0 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.12, gain = 0.12, delay = 0, freq = 1400 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// A card leaves the hand: paper snap.
export function sfxPlay() { noiseBurst({ freq: 2200, gain: 0.14 }); tone(660, { type: 'triangle', dur: 0.1 }); }
// Damage lands: low thud scaled by size.
export function sfxHit(big = false) {
  tone(big ? 90 : 140, { type: 'sine', dur: 0.3, gain: 0.3, slide: -60 });
  noiseBurst({ freq: 500, gain: 0.16, dur: 0.18 });
}
// Shield goes up: glassy ring.
export function sfxGuard() { tone(1180, { type: 'sine', dur: 0.28, gain: 0.12 }); tone(1770, { dur: 0.2, gain: 0.07, delay: 0.05 }); }
// Healing / energy: soft rising chime.
export function sfxChime() { [523, 659, 784].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.22, delay: i * 0.07, gain: 0.12 })); }
// Burning a card for energy: whoosh of flame.
export function sfxBurn() { noiseBurst({ freq: 900, gain: 0.2, dur: 0.32 }); tone(220, { type: 'sawtooth', dur: 0.25, gain: 0.05, slide: 320 }); }
// Combo triggers: bright two-note sting.
export function sfxCombo() { tone(880, { type: 'square', dur: 0.12, gain: 0.07 }); tone(1320, { type: 'square', dur: 0.2, gain: 0.07, delay: 0.09 }); }
// Turn passes: gentle bell.
export function sfxTurn() { tone(440, { type: 'sine', dur: 0.35, gain: 0.1 }); }
// Victory fanfare and defeat fall, both written for this game.
export function sfxWin() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.34, delay: i * 0.14, gain: 0.16 })); }
export function sfxLose() { [392, 370, 349, 262].forEach((f, i) => tone(f, { type: 'sine', dur: 0.45, delay: i * 0.2, gain: 0.15 })); }
// Dealing a fresh hand: three soft paper flicks.
export function sfxDeal() { [0, 1, 2].forEach((i) => noiseBurst({ freq: 2600, gain: 0.07, dur: 0.07, delay: i * 0.09 })); }
