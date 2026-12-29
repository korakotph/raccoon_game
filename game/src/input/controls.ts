import { noInput, type InputState } from '../sim/types';

export type Button = keyof InputState;

const KEYS: Record<string, Button> = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyK: 'jump',
  KeyE: 'action', KeyJ: 'action',
};

/** Merges keyboard and touch into one InputState. The game logic never sees the device. */
export class Controls {
  enabled = false;
  private keys = new Map<string, Button>();
  private pointers = new Map<number, Button>();
  /** Taps shorter than one game step still count once. */
  private latched = new Set<Button>();

  constructor() {
    window.addEventListener('keydown', (e) => {
      const button = KEYS[e.code];
      if (!this.enabled || !button || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) this.latched.add(button);
      this.keys.set(e.code, button);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
  }

  /** Touch layer: a finger may slide from one button to the next. */
  attachTouch(layer: HTMLElement): void {
    const paint = () => {
      const held = new Set(this.pointers.values());
      layer.querySelectorAll<HTMLElement>('[data-button]').forEach((el) =>
        el.classList.toggle('held', held.has(el.dataset.button as Button)));
    };
    const update = (e: PointerEvent) => {
      const before = this.pointers.get(e.pointerId);
      const button = padDirection(e, before) ?? hitButton(e);
      if (button && button !== before) {
        this.latched.add(button);
        this.pointers.set(e.pointerId, button);
      } else if (!button && before) {
        this.pointers.delete(e.pointerId);
      }
      paint();
    };
    const pad = layer.querySelector<HTMLElement>('.pad')!;
    const hitButton = (e: PointerEvent) =>
      document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-button]')
        ?.dataset.button as Button | undefined;
    /** The pad has no gaps: the nearest direction wins, also a little outside its edge while held. */
    const padDirection = (e: PointerEvent, before?: Button): Button | undefined => {
      const r = pad.getBoundingClientRect();
      const held = before === 'left' || before === 'right' || before === 'up' || before === 'down';
      const reach = r.width / 2 + (held ? 40 : 0);
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (Math.abs(dx) > reach || Math.abs(dy) > reach) return undefined;
      if (Math.hypot(dx, dy) < 12) return before;
      if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
      return dy < 0 ? 'up' : 'down';
    };
    const active = new Set<number>();
    layer.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      active.add(e.pointerId);
      update(e);
    });
    window.addEventListener('pointermove', (e) => { if (active.has(e.pointerId)) update(e); });
    const end = (e: PointerEvent) => {
      if (!active.delete(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      paint();
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    layer.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  clear(): void {
    this.keys.clear();
    this.pointers.clear();
    this.latched.clear();
  }

  /** Read once per game step. */
  sample(): InputState {
    const state = noInput();
    if (!this.enabled) return state;
    for (const b of this.keys.values()) state[b] = true;
    for (const b of this.pointers.values()) state[b] = true;
    for (const b of this.latched) state[b] = true;
    this.latched.clear();
    return state;
  }
}
