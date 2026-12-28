// 効果音はその場で合成。曲は「木琴のさんぽ」（作曲：Claude）を楽器ごとに重ね、高く積むほど楽器がふえる
let ac, master, sfxOut, music, duck, buf, layers = null, loading = false, on = true, count = 0;
try { on = localStorage.getItem('burger3-sound') !== '0'; } catch {}
export const isOn = () => on;
const PAD = 1, LOOP = 32 * 4 * 60 / 108, VOL = 0.62, NEED = { mel: 0, bass: 3, chord: 8, rhythm: 14, extra: 22 };
export function unlock() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.connect(ac.destination);
      master = ac.createGain(); master.gain.value = on ? 0.9 : 0; master.connect(c);
      sfxOut = ac.createGain(); sfxOut.connect(master);
      duck = ac.createBiquadFilter(); duck.type = 'lowpass'; duck.frequency.value = 18000;
      music = ac.createGain(); music.gain.value = 0.55; music.connect(duck).connect(master);
      buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
    if (!layers && !loading) load();
  } catch {}
}
async function load() {
  loading = true;
  try {
    const names = Object.keys(NEED);
    const bs = await Promise.all(names.map(async n => ac.decodeAudioData(await (await fetch(new URL(`../audio/${n}.mp3`, import.meta.url))).arrayBuffer())));
    const t = ac.currentTime + 0.1; layers = {};
    names.forEach((n, i) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bs[i]; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LOOP; g.gain.value = 0; s.connect(g).connect(music); s.start(t, PAD); layers[n] = { g: g.gain, s }; });
    setCount(count);
  } catch {}
  loading = false;
}
export function setCount(n) { count = n; if (layers) for (const k in layers) layers[k].g.setTargetAtTime(n >= NEED[k] ? VOL : 0, ac.currentTime, 0.4); }
export function setOn(v) { on = v; try { localStorage.setItem('burger3-sound', v ? '1' : '0'); } catch {} if (master) master.gain.setTargetAtTime(v ? 0.9 : 0, ac.currentTime, 0.02); }
export function pause(v) { try { if (ac) v ? ac.suspend() : ac.resume(); } catch {} }
// あぶないほど、曲がこもって小さくなる
let lastD = -1;
export function danger(d) {
  if (!ac || Math.abs(d - lastD) < 0.02) return; lastD = d; const t = ac.currentTime;
  duck.frequency.setTargetAtTime(18000 * Math.pow(0.022, d), t, 0.12); music.gain.setTargetAtTime(0.55 * (1 - 0.55 * d), t, 0.12);
}
export function musicStop() { if (!ac) return; const t = ac.currentTime; lastD = -1; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(0, t, 0.08); if (layers) for (const k in layers) { const r = layers[k].s.playbackRate; r.cancelScheduledValues(t); r.setTargetAtTime(0.4, t, 0.18); } }
export function musicStart() { if (!ac) return; const t = ac.currentTime; lastD = -1; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(0.55, t, 0.3); duck.frequency.setTargetAtTime(18000, t, 0.05); if (layers) for (const k in layers) { const r = layers[k].s.playbackRate; r.cancelScheduledValues(t); r.setValueAtTime(1, t); } }
function tone(type, a, b, dur, vol, delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxOut); o.start(t); o.stop(t + dur + 0.02);
}
function noise(type, a, b, dur, vol, delay = 0, q = 1) {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(sfxOut); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const SC = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const S = {
  // 具材ごとに ちがう音
  patty() { tone('sine', 190, 75, 0.2, 0.6); noise('lowpass', 900, 200, 0.12, 0.45); },              // どすっ
  cheese() { tone('sine', 300, 620, 0.16, 0.34); tone('triangle', 610, 420, 0.14, 0.14, 0.05); },      // むにっ
  lettuce() { for (let i = 0; i < 4; i++) noise('highpass', 3200 + i * 500, 5000, 0.05, 0.28, i * 0.028); }, // しゃきっ
  tomato() { noise('bandpass', 1300, 350, 0.17, 0.7, 0, 2); tone('sine', 420, 160, 0.13, 0.3); },      // べちゃ
  egg() { tone('sine', 240, 480, 0.1, 0.36); tone('sine', 480, 250, 0.16, 0.26, 0.09); },              // ぷるん
  bacon() { for (let i = 0; i < 6; i++) noise('bandpass', 2600 + Math.random() * 2500, 2000, 0.03, 0.4, i * 0.024 + Math.random() * 0.01, 3); }, // ぱりっ
  onion() { tone('triangle', 720, 980, 0.12, 0.3); noise('highpass', 4000, 6000, 0.05, 0.16); },       // ぽこっ
  perfect(n) { const i = Math.min(n - 1, 6); tone('triangle', SC[i], SC[i], 0.22, 0.32); tone('triangle', SC[i + 2], SC[i + 2], 0.35, 0.28, 0.08); tone('sine', SC[i] * 4, SC[i] * 4, 0.3, 0.05, 0.08); },
  miss() { tone('sine', 620, 190, 0.38, 0.16); },
  creak(d) { tone('sawtooth', 95 + 60 * d, 62 + 30 * d, 0.32, 0.05 + 0.07 * d); noise('bandpass', 420, 300, 0.22, 0.18 * d, 0, 5); },
  heart() { tone('sine', 88, 48, 0.13, 0.75); tone('sine', 80, 42, 0.15, 0.55, 0.17); },
  save() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.25, 0.3, i * 0.06)); },
  skewfall() { tone('sine', 1300, 500, 0.5, 0.1); },
  skewer() { noise('lowpass', 3000, 300, 0.16, 0.8); tone('square', 240, 90, 0.12, 0.2); tone('sine', 120, 50, 0.3, 0.7, 0.1); [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.4, 0.26, 0.2 + i * 0.07)); },
  snap() { noise('highpass', 1800, 900, 0.06, 0.5); tone('sine', 700, 130, 0.9, 0.28); },
  crash() { // どっかーん（出だしは少しだけなめらかに）
    tone('sine', 130, 32, 1.1, 0.95); tone('triangle', 75, 30, 0.8, 0.5); noise('lowpass', 2600, 130, 1.1, 0.95); noise('bandpass', 1300, 300, 0.7, 0.5, 0.05, 0.8);
    for (let i = 0; i < 9; i++) { tone('sine', 500 + Math.random() * 700, 200, 0.12, 0.14, 0.25 + Math.random() * 0.9); noise('bandpass', 900 + Math.random() * 1500, 400, 0.09, 0.4, 0.3 + Math.random() * 1.1, 2); }
  },
  thud() { tone('sine', 150 + Math.random() * 120, 60, 0.11, 0.35); noise('lowpass', 800, 200, 0.07, 0.25); },
  bunfall() { tone('sine', 1150, 420, 0.62, 0.16); },
  posu() { noise('lowpass', 1100, 220, 0.24, 0.65); tone('sine', 250, 140, 0.2, 0.5); tone('sine', 900, 1250, 0.11, 0.12, 0.17); }, // ぽすっ…きゅ
  result() { [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.3, 0.24, i * 0.1)); },
  record() { [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => tone('triangle', f, f, i > 6 ? 0.8 : 0.2, 0.32, [0, .1, .2, .3, .45, .6, .7, .82][i])); tone('triangle', 659, 659, 0.8, 0.2, 0.82); },
  flag() { [784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.3, 0.28, i * 0.08)); },
  tap() { tone('triangle', 660, 880, 0.09, 0.24); },
};
const last = {};
export function sfx(n, a) { if (!ac || !on || ac.state !== 'running' || ac.currentTime - (last[n] ?? -1) < 0.045) return; last[n] = ac.currentTime; try { S[n](a); } catch {} }
export const info = () => ({ state: ac && ac.state, layers: layers && Object.keys(layers).filter(k => layers[k].g.value > 0.1) });
