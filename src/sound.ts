let ac: AudioContext | undefined;
export let muted = false;
export const setMuted = (m: boolean) => { muted = m; };
/** Must be called from a click or key press the first time. */
export function unlock() { try { ac ??= new AudioContext(); void ac.resume().catch(() => {}); } catch { /* no audio: play silently */ } }
function tone(freq: number, at: number, len: number, vol: number, type: OscillatorType = 'square') {
  if (!ac || muted || ac.state !== 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
export const blip = (pitch: number) => tone(pitch * (1 + Math.random() * .08), 0, .045, .025);
export const select = () => tone(660, 0, .06, .04);
export const jingle = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, i === 3 ? .5 : .14, .06));
export const honk = () => { tone(349, 0, .16, .04, 'sawtooth'); tone(440, 0, .16, .04, 'sawtooth'); };
export const splash = () => { for (let i = 0; i < 5; i++) tone(500 + Math.random() * 900, i * .03, .06, .02, 'triangle'); };
export const alarm = () => { tone(740, 0, .08, .05); tone(740, .13, .08, .05); };
export const whoosh = () => { tone(300, 0, .07, .03, 'triangle'); tone(180, .05, .08, .025, 'triangle'); };
export const bonk = () => { tone(190, 0, .07, .08); tone(95, .05, .14, .08, 'triangle'); };
export const groan = () => { tone(92, 0, .5, .035, 'sawtooth'); tone(78, .35, .6, .03, 'sawtooth'); };
export const tink = () => { tone(2100, 0, .12, .05, 'triangle'); tone(2800, .06, .3, .04, 'triangle'); };
export const howl = () => { [0, .5].forEach(t => { tone(330, t, .18, .05, 'triangle'); tone(440, t + .14, .2, .05, 'triangle'); tone(554, t + .3, .5, .05, 'triangle'); tone(440, t + .75, .4, .03, 'triangle'); }); };
export const ouch = () => { tone(220, 0, .12, .06, 'sawtooth'); tone(147, .1, .22, .06, 'sawtooth'); };
export const pop = () => { for (let i = 0; i < 4; i++) tone(120 + Math.random() * 260, i * .04, .12, .025, 'triangle'); };
let hiss: GainNode | undefined;
/** Steady rain, 0 to 1. */
export function rain(level: number) {
  if (!ac || ac.state !== 'running') return;
  if (!hiss) {
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1400;
    hiss = ac.createGain(); hiss.gain.value = 0; s.connect(f).connect(hiss).connect(ac.destination); s.start();
  }
  hiss.gain.setTargetAtTime(muted ? 0 : level * .035, ac.currentTime, .4);
}
/** A few bars of Beethoven, as performed by a very small orchestra. */
export function tune() { [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2].forEach((n, i) => { const at = i * .28 + (i > 13 ? .1 : 0), f = 392 * 2 ** (n / 12); tone(f, at, i === 12 ? .4 : .27, .045, 'triangle'); tone(f / 2, at, .27, .025, 'sine'); if (i % 4 === 0) tone(i % 8 ? 147 : 196, at, 1, .03, 'triangle'); }); }
export const crackle = (near: number) => { for (let i = 0; i < 2; i++) tone(900 + Math.random() * 2600, Math.random() * .08, .015, .02 * near, 'square'); };

// ---------- The lodge: a room full of people, and a band that isn't in a hurry ----------
let crowd: GainNode | undefined, band: GainNode | undefined, nextBeat = 0, step = 0, was = '';
function voices(a: AudioContext) { // six seconds of nobody in particular saying nothing in particular
  const b = a.createBuffer(1, a.sampleRate * 6, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < 190; i++) {
    const at = Math.random() * d.length | 0, len = (.07 + Math.random() * .2) * a.sampleRate | 0, f = (i % 4 ? 105 + Math.random() * 130 : 250 + Math.random() * 150) / a.sampleRate * 6.283, v = 2 + (Math.random() * 5 | 0), loud = .04 + Math.random() * .07, bend = (Math.random() - .5) * .25;
    for (let k = 0; k < len; k++) { const p = f * k * (1 + bend * k / len); d[(at + k) % d.length] += loud * Math.sin(k / len * Math.PI) * (Math.sin(p) * .5 + Math.sin(p * v) * .4 + Math.sin(p * (v + 3)) * .15 + (Math.random() - .5) * .12); }
  }
  return b;
}
const note = (semi: number, at: number, len: number, vol: number, type: OscillatorType) => { const o = ac!.createOscillator(), g = ac!.createGain(); o.type = type; o.frequency.value = 261.63 * 2 ** (semi / 12); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .015); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(band!); o.start(at); o.stop(at + len + .02); };
const CHORDS = [[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [-5, -1, 2, 5]], LEAD = [16, , 14, , 12, , , 11, , , 12, , , , , , 14, , 12, , 9, , , 7, , , 9, , , , , , 17, , 16, , 14, , , 12, , , 14, , 16, , , , 14, , , 11, , , 7, , , , , , , , , , , ,];
const ROMP = [0, 0, 4, 7, 9, 7, 4, , 5, 5, 4, 2, 0, , 7, , 0, 0, 4, 7, 9, 12, 9, , 7, 5, 4, 2, 0, , 0, ,];
// Four on the floor. 124 beats a minute, in A minor, made from scratch out of sine waves and static.
const SIXTEENTH = 60 / 124 / 4; let downbeat = 0, fuzz: AudioBuffer | undefined;
/** Beats since the house music started, so the lights can keep time with it. Without sound, they keep their own. */
export const beat = (time: number) => ac && downbeat && was === 'house' && !muted && ac.state === 'running' ? Math.max(0, (ac.currentTime - downbeat) / SIXTEENTH / 4) : time / 1000 * 124 / 60;
function tsss(at: number, len: number, vol: number, freq: number, type: BiquadFilterType) {
  if (!fuzz) { fuzz = ac!.createBuffer(1, ac!.sampleRate, ac!.sampleRate); const d = fuzz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac!.createBufferSource(), f = ac!.createBiquadFilter(), g = ac!.createGain(); s.buffer = fuzz; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(f).connect(g).connect(band!); s.start(at, Math.random() * .5); s.stop(at + len + .02);
}
function saw(semi: number, at: number, len: number, vol: number, open: number) { const o = ac!.createOscillator(), f = ac!.createBiquadFilter(), g = ac!.createGain(); o.type = 'sawtooth'; o.frequency.value = 220 * 2 ** (semi / 12); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(open, at); f.frequency.exponentialRampToValueAtTime(Math.max(90, open * .25), at + len); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(f).connect(g).connect(band!); o.start(at); o.stop(at + len + .02); }
const ROOTS = [0, 0, -4, -2], ARP = [0, 12, 7, 15, 12, 19, 15, 12];
function house(n: number, at: number) {
  const k = n % 16, bar = n >> 4, part = (bar >> 3) % 4, root = ROOTS[(bar >> 1) % 4], quiet = part === 2 && bar % 8 < 6, minor = root ? 4 : 3;
  if (k % 4 === 0 && !quiet) { const o = ac!.createOscillator(), g = ac!.createGain(); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(44, at + .11); g.gain.setValueAtTime(.16, at); g.gain.exponentialRampToValueAtTime(.0001, at + .24); o.connect(g).connect(band!); o.start(at); o.stop(at + .26); }
  if (k % 4 === 2) tsss(at, .09, .028, 7500, 'highpass'); else if (part && k % 2) tsss(at, .03, .009, 9000, 'highpass');
  if ((k === 4 || k === 12) && !quiet) tsss(at, .13, .05, 1700, 'bandpass');
  if (!quiet && [2, 3, 6, 10, 11, 14].includes(k)) saw(root - 24 + (k === 11 ? 12 : 0), at, .16, .055, 620);
  if (part && [0, 3, 6, 11].includes(k)) [0, minor, 7].forEach(q => saw(root + q, at, .2, .011, 1100 + part * 500));
  if (part !== 1) saw(root + 12 + ARP[(n + bar) % 8], at, .13, .01 + (quiet ? .006 : 0), 900 + Math.sin(n / 40) * 600 + (quiet ? bar % 8 * 260 : 0));
}
/** Call often. People: 0 to 1. Music: 0 to 1. The band plays lounge, or party music for a show, or stops dead for a freeze. */
export function lodge(people: number, music: number, mood: 'lounge' | 'party' | 'hush' | 'house' = 'lounge') {
  if (!ac || ac.state !== 'running' || (!crowd && !people && !music)) return;
  const t = ac.currentTime;
  if (!crowd) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); crowd = ac.createGain(); band = ac.createGain(); crowd.gain.value = band.gain.value = 0; s.buffer = voices(ac); s.loop = true; f.type = 'lowpass'; f.frequency.value = 950; s.connect(f).connect(crowd).connect(ac.destination); band.connect(ac.destination); s.start(); }
  crowd.gain.setTargetAtTime(muted ? 0 : people * .1 * (1 + Math.sin(t / 3) * .2), t, .5); band!.gain.setTargetAtTime(muted || mood === 'hush' ? 0 : music, t, mood === 'hush' || was === 'hush' ? .03 : .4);
  if (mood !== was) { if (mood !== 'hush' && was !== 'hush') { step = 0; nextBeat = t + .3; downbeat = 0; } was = mood; }
  if (!music || muted) { nextBeat = 0; return; } if (nextBeat < t) nextBeat = t + .05;
  for (; nextBeat < t + .25; step++) {
    const at = nextBeat;
    if (mood === 'house') { if (step % 16 === 0) downbeat = at - step * SIXTEENTH; house(step, at); nextBeat += SIXTEENTH; }
    else if (mood === 'lounge') { // a small, sleepy bossa nova
      const c = CHORDS[(step >> 4) % 4], k = step % 16; if (k % 8 === 0 || k % 8 === 6) note(c[0] - 24 + (k === 8 ? 7 : 0), at, .5, .06, 'triangle'); if ([0, 3, 6, 10, 13].includes(k)) c.slice(1).forEach(q => note(q, at, .35, .011, 'triangle'));
      const m = LEAD[step % 64]; if (m !== undefined && (step >> 6) % 3 < 2) { note(m, at, 1.1, .028, 'sine'); note(m + 12, at, .5, .007, 'sine'); } nextBeat += .19;
    } else { const k = step % 8, m = ROMP[step % 32], c = [0, 5, 0, 7][(step >> 3) % 4]; if (k % 4 === 0) note(c - 12, at, .18, .06, 'triangle'); if (k % 4 === 2) [c, c + 4, c + 7].forEach(q => note(q, at, .1, .014, 'square')); if (m !== undefined) note(m + 12, at, .2, .03, 'triangle'); nextBeat += .17; }
  }
}
/** Nobody wants a lobby band playing in a tab they can't see. */
document.addEventListener('visibilitychange', () => { if (ac) void (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });
