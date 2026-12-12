// sound.js — every Lanterndeep sound is generated with WebAudio:
// soft footsteps, a brass key chime, a door creak, a trap snap, a portal
// whoosh and a small win arpeggio. No audio files, nothing to download.

let audioContext = null;
let masterGain = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
  }
  const Factory = window.AudioContext || window.webkitAudioContext;
  if (!Factory) return null;
  audioContext = new Factory();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioContext.destination);
  return audioContext;
}

function tone(freq, seconds, type, volume, slideTo, delay) {
  if (!audioContext || !masterGain) return;
  const start = audioContext.currentTime + (delay || 0);
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume || 0.2, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(masterGain);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, volume, filterFreq) {
  if (!audioContext || !masterGain) return;
  const frames = Math.floor(audioContext.sampleRate * seconds);
  const buffer = audioContext.createBuffer(1, frames, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 900;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(masterGain);
  source.start();
}

export const sound = {
  step() { tone(180 + Math.random() * 40, 0.07, 'triangle', 0.05); },
  bump() { tone(90, 0.1, 'square', 0.06, 60); },
  locked() { tone(240, 0.12, 'square', 0.08); tone(190, 0.16, 'square', 0.08, null, 0.1); },
  key() { tone(1180, 0.18, 'sine', 0.22); tone(1760, 0.3, 'sine', 0.18, null, 0.09); },
  door() { tone(140, 0.5, 'sawtooth', 0.07, 320); noiseBurst(0.35, 0.08, 500); },
  gem() { tone(1560, 0.14, 'sine', 0.16); tone(2090, 0.22, 'sine', 0.12, null, 0.06); },
  trap() { noiseBurst(0.18, 0.3, 2400); tone(320, 0.25, 'square', 0.14, 90); },
  portal() { tone(420, 0.45, 'sine', 0.2, 1420); tone(840, 0.45, 'triangle', 0.1, 2100, 0.05); },
  bomb() { noiseBurst(0.5, 0.5, 320); tone(70, 0.5, 'sine', 0.4, 34); },
  bombPickup() { tone(520, 0.12, 'triangle', 0.16); tone(780, 0.18, 'triangle', 0.14, null, 0.08); },
  win() {
    [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.42, 'triangle', 0.2, null, i * 0.13));
    tone(1318, 0.7, 'sine', 0.16, null, 0.55);
  },
};

export function setMuted(muted) {
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
}
