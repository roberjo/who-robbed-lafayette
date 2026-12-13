import '@fontsource/vt323/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import './style.css';
import Phaser from 'phaser';
import { World } from './scene';

const stage = document.getElementById('stage')!;
/** Whole-number zoom in real screen pixels keeps the pixel art crisp at any size. */
function fit() {
  const dpr = window.devicePixelRatio || 1, w = Math.max(1, stage.clientWidth * dpr), h = Math.max(1, stage.clientHeight * dpr), wide = w > h * 1.15;
  const zoom = Math.max(1, Math.round(Math.min(w / (wide ? 340 : 230), h / (wide ? 205 : 250))));
  return { w: Math.ceil(w / zoom), h: Math.ceil(h / zoom), css: zoom / dpr };
}
const size = fit();
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: stage, width: size.w, height: size.h, pixelArt: true, banner: false,
  scale: { mode: Phaser.Scale.NONE }, input: { keyboard: false, mouse: false, touch: false, gamepad: false }, audio: { noAudio: true },
  scene: World,
});
const apply = () => { const s = fit(); game.scale.resize(s.w, s.h); game.canvas.style.width = s.w * s.css + 'px'; game.canvas.style.height = s.h * s.css + 'px'; };
game.events.once('ready', apply);
new ResizeObserver(() => { if (game.isBooted) apply(); }).observe(stage);
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
