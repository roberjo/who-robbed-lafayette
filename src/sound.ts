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
