// Everything that isn't the world: dialogue, journal, title, touch controls.
import type { Flag, Page } from './story';
import { blip, select } from './sound';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const touch = matchMedia('(pointer: coarse)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pitchOf = (who?: string) => who ? 220 + [...who].reduce((a, c) => a + c.charCodeAt(0) * 7, 0) % 320 : 150;

export class UI {
  onFlag: (f: Flag) => void = () => {};
  onHeal = () => {};
  onTune = () => {};
  onNext = () => {};
  onWait: (w: 'night' | 'day') => void = () => {};
  private queue: Page[] = [];
  private done: () => void = () => {};
  private timer = 0;
  private full = '';
  private typing = false;
  private closedAt = 0;
  talking = false; lastCard = '';
  /** Is the player near the bottom of the view? If so, talk at the top. */
  playerLow = () => false;
  modal: HTMLElement | null = null;

  constructor() { $('dialog').addEventListener('click', e => { if (!(e.target as HTMLElement).closest('#choices')) this.advance(); });
    $('quest').addEventListener('click', () => this.peek(!$('quest').classList.contains('open')));
  }

  /** True while the world should hold still. The short tail stops one key press doing two things. */
  get busy() { return this.talking || !!this.modal || performance.now() - this.closedAt < 160; }

  say(pages: Page[], done: () => void = () => {}) {
    this.queue = [...pages]; this.done = done; this.talking = true;
    $('dialog').classList.toggle('top', this.playerLow()); $('dialog').hidden = false; document.body.classList.add('talking');
    this.next();
  }
  private next() {
    const p = this.queue.shift();
    $('choices').replaceChildren();
    if (!p) {
      this.talking = false; this.closedAt = performance.now();
      $('dialog').hidden = true; document.body.classList.remove('talking');
      this.done(); if (this.newGoal && !this.talking) this.showGoal(); return;
    }
    if (p.set) this.onFlag(p.set);
    if (p.heal) this.onHeal();
    if (p.tune) this.onTune();
    if (p.wait) this.onWait(p.wait);
    const said = p.run?.(); if (typeof said === 'string') p.text = said;
    if (p.next || p.decide?.()) this.onNext();
    $('who').textContent = p.who ?? '';
    $('who').hidden = !p.who;
    $('dialog').classList.toggle('narrator', !p.who);
    $('spoken').textContent = (p.who ? p.who + ': ' : '') + p.text;
    this.full = p.text; this.typing = true; $('more').hidden = true;
    let i = 0;
    const finish = () => {
      clearInterval(this.timer); this.typing = false;
      $('line').textContent = this.full;
      if (p.choices) {
        $('choices').replaceChildren(...p.choices.map(c => {
          const b = document.createElement('button');
          b.textContent = c.label;
          b.onclick = () => { select(); this.queue.unshift(...c.then); this.next(); };
          return b;
        }));
        ($('choices').firstChild as HTMLElement).focus({ preventScroll: true });
      } else $('more').hidden = false;
    };
    this.finish = finish;
    clearInterval(this.timer);
    if (calm.matches) return finish();
    $('line').textContent = '';
    const pitch = pitchOf(p.who);
    this.timer = window.setInterval(() => {
      i += 1; $('line').textContent = this.full.slice(0, i);
      if (i % 3 === 0 && this.full[i] !== ' ') blip(pitch);
      if (i >= this.full.length) finish();
    }, 22);
  }
  private finish = () => {};
  advance() {
    if (!this.talking) return;
    if (this.typing) return this.finish();
    const picks = [...$('choices').children] as HTMLButtonElement[];
    if (picks.length) return (picks.find(b => b === document.activeElement) ?? picks[0]).click();
    select(); this.next();
  }
  moveChoice(d: number) {
    const picks = [...$('choices').children] as HTMLElement[];
    if (picks.length) picks[(picks.indexOf(document.activeElement as HTMLElement) + d + picks.length) % picks.length].focus();
  }

  open(id: string) { this.modal = $(id); this.modal.hidden = false; this.modal.querySelector('button')?.focus({ preventScroll: true }); }
  close() {
    if (!this.modal) return;
    this.modal.hidden = true; this.modal = null; this.closedAt = performance.now();
    (document.activeElement as HTMLElement | null)?.blur();
  }
  card(title: string, text: string[], share = false) {
    $('end-share').hidden = !share; this.lastCard = title;
    $('card-title').textContent = title;
    $('card-text').replaceChildren(...text.map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
    this.open('end');
  }
  /** Big seconds in the middle of the screen. */
  count(secs: number) { $('count').hidden = secs <= 0; $('count').textContent = String(Math.ceil(secs)); }
  hud(goal: string, found: Record<string, boolean>) {
    if ($('goal').textContent !== goal) { $('goal').textContent = goal; this.showGoal(); }
    for (const [k, v] of Object.entries(found)) $('c-' + k).classList.toggle('got', v);
  }
  fillJournal(entries: { title: string; text: string }[]) {
    $('entries').replaceChildren(...entries.map(e => {
      const d = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p');
      h.textContent = e.title; p.textContent = e.text; d.append(h, p); return d;
    }));
  }
  // On touch screens the status panel folds down to one line; it opens on a tap, or by itself for a new goal.
  private peekTimer = 0; private newGoal = false;
  private peek(open: boolean) { clearTimeout(this.peekTimer); $('quest').classList.toggle('open', open); $('peek').setAttribute('aria-expanded', String(open)); }
  showGoal() {
    this.newGoal = this.talking || !document.body.classList.contains('playing');
    if (this.newGoal || !touch.matches) return; // wait until it can be read
    this.peek(true); this.peekTimer = window.setTimeout(() => this.peek(false), 5000);
  }
  private toastTimer = 0;
  toast(text: string, low = document.body.classList.contains('indoors')) {
    $('toast').textContent = text; $('toast').classList.toggle('low', low); $('toast').classList.add('on');
    clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => $('toast').classList.remove('on'), 1400 + text.length * 28);
  }
}

/** Direction the player wants to go, from the keyboard or the touch stick. */
export const move = { x: 0, y: 0 };
export function controls(ui: UI, act: () => void, toggleJournal: () => void, toggleMute: () => void, toggleMap: () => void, punch: () => void) {
  const held = new Set<string>();
  const DIR: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  const sync = () => { let x = 0, y = 0; held.forEach(k => { x += DIR[k][0]; y += DIR[k][1]; }); move.x = Math.sign(x); move.y = Math.sign(y); };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLSelectElement) return;
    if (DIR[e.code]) { e.preventDefault(); if (ui.talking && !e.repeat) ui.moveChoice(DIR[e.code][0] + DIR[e.code][1]); held.add(e.code); sync(); return; }
    const onButton = document.activeElement instanceof HTMLButtonElement && !ui.talking;
    if (['Enter', 'Space', 'KeyE', 'KeyZ'].includes(e.code)) {
      if (ui.modal?.id === 'play' && (document.activeElement as HTMLElement | null)?.dataset.do !== 'close') { e.preventDefault(); if (!e.repeat) act(); return; }
      if (onButton && e.code !== 'KeyE' && e.code !== 'KeyZ') return; // let the focused button have it
      e.preventDefault(); if (!e.repeat) act();
    } else if (e.repeat) return;
    else if (e.code === 'KeyX' || e.code === 'KeyF') punch();
    else if (e.code === 'KeyJ') toggleJournal();
    else if (e.code === 'KeyM') toggleMap();
    else if (e.code === 'KeyN') toggleMute();
    else if (e.code === 'Escape' && ui.modal && ui.modal.id !== 'title') ui.close();
  });
  addEventListener('keyup', e => { if (held.delete(e.code)) sync(); });
  addEventListener('blur', () => { held.clear(); sync(); });

  const pad = $('stick'), nub = $('nub');
  let finger = -1;
  const steer = (e: PointerEvent) => {
    const b = pad.getBoundingClientRect(), dx = e.clientX - b.left - b.width / 2, dy = e.clientY - b.top - b.height / 2, d = Math.hypot(dx, dy);
    const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, on = d > b.width * .1;
    move.x = on ? Math.round(Math.cos(a)) : 0; move.y = on ? Math.round(Math.sin(a)) : 0;
    const k = Math.min(1, b.width * .3 / (d || 1));
    nub.style.transform = `translate(${dx * k}px,${dy * k}px)`;
  };
  const release = (e: PointerEvent) => { if (e.pointerId !== finger) return; finger = -1; move.x = move.y = 0; nub.style.transform = ''; };
  pad.addEventListener('pointerdown', e => { finger = e.pointerId; pad.setPointerCapture(finger); steer(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === finger) steer(e); });
  pad.addEventListener('pointerup', release); pad.addEventListener('pointercancel', release);
  $('punch').addEventListener('pointerdown', e => { e.preventDefault(); punch(); });
  $('act').addEventListener('pointerdown', e => { e.preventDefault(); act(); });
  addEventListener('contextmenu', e => { if ((e.target as HTMLElement).closest?.('#pad')) e.preventDefault(); });
  for (const b of document.querySelectorAll<HTMLElement>('[data-do]')) b.addEventListener('click', () => {
    b.blur(); ({ map: () => toggleMap(), journal: toggleJournal, mute: toggleMute, close: () => ui.close() } as Record<string, () => void>)[b.dataset.do!]();
  });
}
