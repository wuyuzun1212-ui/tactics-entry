// Synthesized sound only — no assets. Created lazily on first user gesture.
'use strict';

let AC = null;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
}
function tone(freq, dur, type, gain, slideTo) {
  if (!AC) return;
  const t = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain || 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noiseBurst(dur, gain, lowpass) {
  if (!AC) return;
  const t = AC.currentTime;
  const len = Math.floor(AC.sampleRate * dur);
  const buf = AC.createBuffer(1, len, AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass || 900;
  const g = AC.createGain(); g.gain.value = gain || 0.12;
  src.connect(f).connect(g).connect(AC.destination);
  src.start(t);
}
const SFX = {
  select: () => tone(620, 0.07, 'triangle', 0.05),
  move: () => tone(300, 0.09, 'triangle', 0.04, 380),
  shove: () => { noiseBurst(0.35, 0.16, 500); tone(90, 0.3, 'sine', 0.12, 55); },
  crush: () => { noiseBurst(0.25, 0.2, 700); tone(70, 0.35, 'sine', 0.16, 40); },
  hit: () => { noiseBurst(0.12, 0.14, 1400); tone(180, 0.14, 'square', 0.05, 90); },
  shoot: () => tone(900, 0.16, 'sawtooth', 0.035, 240),
  blocked: () => tone(240, 0.12, 'triangle', 0.06, 200),
  hurt: () => tone(220, 0.18, 'square', 0.05, 130),
  win: () => [523, 659, 784, 1047].forEach((f, i) =>
    setTimeout(() => tone(f, 0.32, 'triangle', 0.09), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) =>
    setTimeout(() => tone(f, 0.4, 'triangle', 0.08), i * 180)),
};
