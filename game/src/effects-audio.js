// effects-audio.js — floating damage numbers, particle bursts, screen
// shakes and fully synthesised WebAudio sounds (no audio files, no network).

let audioContext = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureAudioContext() {
  if (muted) return null;
  try {
    if (!audioContext) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      audioContext = new AudioCtor();
    }
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  } catch (error) {
    return null;
  }
}

// One enveloped oscillator note. The whole soundscape is built from these.
function playTone(frequency, startOffset, duration, type = "sine", volume = 0.16) {
  const context = ensureAudioContext();
  if (!context) return;
  const start = context.currentTime + startOffset;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

function playNoiseBurst(startOffset, duration, volume = 0.1, filterFrequency = 900) {
  const context = ensureAudioContext();
  if (!context) return;
  const start = context.currentTime + startOffset;
  const buffer = context.createBuffer(1, Math.max(1, Math.floor(context.sampleRate * duration)), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFrequency;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(start);
}

export const sounds = {
  deal() { playNoiseBurst(0, 0.14, 0.05, 2400); playTone(660, 0.02, 0.1, "triangle", 0.05); },
  play() { playTone(392, 0, 0.16, "triangle", 0.14); playTone(587, 0.07, 0.2, "triangle", 0.12); playNoiseBurst(0, 0.1, 0.05, 1600); },
  select() { playTone(880, 0, 0.08, "sine", 0.07); },
  hit() { playNoiseBurst(0, 0.2, 0.16, 700); playTone(130, 0, 0.24, "sawtooth", 0.1); },
  faceHit() { playNoiseBurst(0, 0.28, 0.2, 520); playTone(98, 0, 0.34, "sawtooth", 0.14); playTone(196, 0.05, 0.26, "square", 0.07); },
  heal() { playTone(523, 0, 0.22, "sine", 0.11); playTone(659, 0.1, 0.24, "sine", 0.11); playTone(784, 0.2, 0.3, "sine", 0.1); },
  burn() { playNoiseBurst(0, 0.34, 0.13, 1100); playTone(220, 0, 0.3, "sawtooth", 0.06); },
  resonance() {
    playTone(659, 0, 0.3, "triangle", 0.13);
    playTone(988, 0.09, 0.34, "triangle", 0.13);
    playTone(1319, 0.18, 0.44, "sine", 0.12);
  },
  death() { playTone(330, 0, 0.22, "triangle", 0.1); playTone(196, 0.12, 0.34, "triangle", 0.1); },
  error() { playTone(185, 0, 0.16, "square", 0.07); playTone(175, 0.1, 0.18, "square", 0.07); },
  endTurn() { playTone(440, 0, 0.14, "triangle", 0.09); playTone(349, 0.1, 0.2, "triangle", 0.09); },
  win() {
    [523, 659, 784, 1047, 1319].forEach((note, index) => playTone(note, index * 0.14, 0.5, "triangle", 0.15));
    playTone(1568, 0.75, 0.9, "sine", 0.13);
  },
  loss() {
    [392, 330, 262, 196].forEach((note, index) => playTone(note, index * 0.24, 0.55, "triangle", 0.13));
    playTone(131, 1.05, 1.1, "sine", 0.11);
  },
};

// ---------- visual effects ----------

function fxLayer() {
  return document.getElementById("fx-layer");
}

export function elementCentre(element) {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function floatNumberAt(x, y, text, kind = "damage") {
  const layer = fxLayer();
  if (!layer) return;
  const node = document.createElement("div");
  node.className = `float-number ${kind === "heal" ? "heal" : kind === "buff" ? "buff" : ""}`;
  node.textContent = text;
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  layer.appendChild(node);
  window.setTimeout(() => node.remove(), 1250);
}

export function floatNumberOver(element, text, kind = "damage") {
  if (!element) return;
  const centre = elementCentre(element);
  floatNumberAt(centre.x, centre.y - 10, text, kind);
}

export function burstParticles(x, y, colour, count = 22, spread = 130) {
  const layer = fxLayer();
  if (!layer) return;
  for (let i = 0; i < count; i += 1) {
    const particle = document.createElement("div");
    particle.className = "particle";
    const size = 4 + Math.random() * 7;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.background = colour;
    particle.style.boxShadow = `0 0 10px ${colour}`;
    const angle = Math.random() * Math.PI * 2;
    const distance = spread * (0.35 + Math.random() * 0.85);
    particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--dy", `${Math.sin(angle) * distance - 36}px`);
    layer.appendChild(particle);
    window.setTimeout(() => particle.remove(), 1050);
  }
}

export function celebrateWin() {
  const colours = ["#ffc95c", "#7fe7dc", "#c9a7ff", "#ff9a3c", "#7dd87d"];
  for (let wave = 0; wave < 5; wave += 1) {
    window.setTimeout(() => {
      const x = window.innerWidth * (0.18 + Math.random() * 0.64);
      const y = window.innerHeight * (0.22 + Math.random() * 0.4);
      burstParticles(x, y, colours[wave % colours.length], 30, 170);
    }, wave * 260);
  }
}

export function shakeElement(element) {
  if (!element) return;
  element.classList.remove("shake");
  void element.offsetWidth; // restart the CSS animation
  element.classList.add("shake");
  window.setTimeout(() => element.classList.remove("shake"), 520);
}

let toastTimer = null;
export function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add("hidden"), 2600);
}

// Ambient rising motes behind everything.
export function seedMotes(count = 34) {
  const holder = document.getElementById("motes");
  if (!holder || holder.childElementCount > 0) return;
  for (let i = 0; i < count; i += 1) {
    const mote = document.createElement("div");
    mote.className = "mote";
    const size = 3 + Math.random() * 9;
    mote.style.width = `${size}px`;
    mote.style.height = `${size}px`;
    mote.style.left = `${Math.random() * 100}%`;
    mote.style.top = `${55 + Math.random() * 55}%`;
    mote.style.animationDuration = `${11 + Math.random() * 16}s`;
    mote.style.animationDelay = `${-Math.random() * 18}s`;
    holder.appendChild(mote);
  }
}

export function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}
