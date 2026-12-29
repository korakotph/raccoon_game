import type { Sound } from '../audio';
import type { Controls } from '../input/controls';
import { COLORS, css, furColor, lighten, type ColorKey } from '../colors';
import { saveSettings, type Outfit, type Settings } from '../settings';
import type { GameEvent } from '../sim/types';
import type { World } from '../sim/world';

export interface UiHooks {
  settings: Settings;
  sound: Sound;
  controls: Controls;
  onOutfit: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  /** Ends the scene after the win early. */
  onSkip: () => void;
}

const STAGES = ['', 'Calm', 'Alert', 'Manhunt'];

const COLOR_BUTTONS = (Object.keys(COLORS) as ColorKey[])
  .map((key) => `<button data-color="${key}"><i style="background:${furColor(key)}"></i>${COLORS[key].name}</button>`).join('');

const TEMPLATE = `
<div class="hud" hidden>
  <div class="meter" id="food"><i class="icon" style="--f:0"></i><div class="track"><b></b></div><span></span><em></em></div>
  <div class="meter" id="suspicion"><i class="icon"></i><div class="track"><b></b></div><span></span></div>
  <button class="pause" aria-label="Pause">II</button>
</div>
<div class="toast" role="status"></div>
<button class="skip" hidden><span></span></button>
<div class="touch" hidden>
  <div class="pad">
    <button data-button="up" aria-label="Up"><i class="icon" style="--f:6"></i></button>
    <button data-button="left" aria-label="Left"><i class="icon" style="--f:4"></i></button>
    <button data-button="right" aria-label="Right"><i class="icon" style="--f:5"></i></button>
    <button data-button="down" aria-label="Down"><i class="icon flip" style="--f:6"></i></button>
  </div>
  <div class="acts">
    <button data-button="action" aria-label="Search"><i class="icon" style="--f:7"></i></button>
    <button data-button="jump" aria-label="Jump">Jump</button>
  </div>
</div>
<div class="screen" hidden>
  <div class="panel">
    <section class="main">
      <h1></h1>
      <p class="lead"></p>
      <div class="buttons">
        <button class="primary"></button>
        <button class="restart">Start over</button>
        <button class="full">Fullscreen</button>
      </div>
      <label>Music <input type="range" min="0" max="100" data-volume="music" /></label>
      <label>Effects <input type="range" min="0" max="100" data-volume="sfx" /></label>
    </section>
    <section class="outfit">
      <canvas width="256" height="256" aria-label="Your raccoon"></canvas>
      <div class="hats" role="group" aria-label="Hat">
        <button data-hat="0">No hat</button><button data-hat="1">Cap</button><button data-hat="2">Party</button>
      </div>
      <div class="colors" role="group" aria-label="Color">${COLOR_BUTTONS}</div>
    </section>
  </div>
</div>
<div class="rotate" hidden><p>Turn your phone sideways to play</p></div>`;

export class Ui {
  touch = window.matchMedia('(pointer: coarse)').matches;
  private mode: 'title' | 'playing' | 'paused' | 'leaving' | 'won' = 'title';
  private art: Record<string, HTMLImageElement> = {};
  private toastTimer = 0;
  private shown = '';
  private canSkip = false;

  constructor(private root: HTMLElement, private hooks: UiHooks) {
    root.innerHTML = TEMPLATE;
    hooks.controls.attachTouch(this.$('.touch'));
    this.$('.pause').addEventListener('click', () => this.pause());
    this.$('.primary').addEventListener('click', () => this.primary());
    // The whole screen skips, on the end of the tap, so the same tap cannot press a button of the next screen.
    this.$('.skip').addEventListener('click', () => hooks.onSkip());
    this.$('.restart').addEventListener('click', () => this.play(true));
    this.$('.full').addEventListener('click', () => void this.toggleFullscreen());
    if (!document.fullscreenEnabled) this.$('.full').remove();

    window.addEventListener('keydown', (e) => {
      if (this.mode === 'leaving') {
        e.preventDefault();
        if (!e.repeat && this.canSkip) hooks.onSkip();
        return;
      }
      if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
      if (this.mode === 'playing') this.pause();
      else if (this.mode === 'paused') this.play(false);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    window.addEventListener('blur', () => this.pause());
    const portrait = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
    portrait.addEventListener('change', () => this.setPortrait(portrait.matches));
    this.setPortrait(portrait.matches);
    window.addEventListener('pointerdown', (e) => {
      hooks.sound.unlock();
      this.setTouch(e.pointerType === 'touch' || (this.touch && e.pointerType !== 'mouse'));
    }, true);
    window.addEventListener('keydown', () => hooks.sound.unlock(), true);

    this.bindSettings();
    for (const name of ['raccoon', 'hat_1', 'hat_2']) {
      const img = new Image();
      img.onload = () => this.drawPreview();
      img.src = `art/${name}.png`;
      this.art[name] = img;
    }
    this.showTitle();
  }

  private $<T extends HTMLElement = HTMLElement>(selector: string): T {
    return this.root.querySelector<T>(selector)!;
  }

  private setTouch(on: boolean): void {
    if (on === this.touch) return;
    this.touch = on;
    this.layout();
    this.hooks.onOutfit(); // also refreshes the hints in the level
  }

  private layout(): void {
    const playing = this.mode === 'playing';
    this.$('.hud').hidden = !playing;
    this.$('.touch').hidden = !playing || !this.touch;
    this.$('.screen').hidden = playing || this.mode === 'leaving';
    this.$('.skip').hidden = this.mode !== 'leaving' || !this.canSkip;
    this.$('.restart').hidden = this.mode !== 'paused';
    this.hooks.controls.clear();
    this.hooks.controls.enabled = playing;
    this.hooks.sound.playing = playing;
  }

  private screen(title: string, lead: string, button: string): void {
    this.$('h1').textContent = title;
    this.$('.lead').textContent = lead;
    this.$('.primary').textContent = button;
    this.layout();
    this.$('.primary').focus({ preventScroll: true });
  }

  private showTitle(): void {
    this.screen('Trash Panda: Night Alley',
      'Three trash cans, two grumpy officers, one empty belly. Fill up, and the manhole at the end opens.', 'Play');
  }

  /** Phone held upright: cover the game and stop it. */
  private setPortrait(on: boolean): void {
    this.$('.rotate').hidden = !on;
    if (on) this.pause();
  }

  private pause(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.hooks.onPause();
    this.screen('Paused', 'The officers agreed to a coffee break.', 'Resume');
  }

  private primary(): void {
    this.play(this.mode !== 'paused');
  }

  private play(fresh: boolean): void {
    this.hooks.sound.play('click');
    (document.activeElement as HTMLElement | null)?.blur();
    this.mode = 'playing';
    this.layout();
    this.toast('');
    if (fresh) this.hooks.onStart();
    this.hooks.onResume();
  }

  private async toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen();
      await document.documentElement.requestFullscreen();
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
    } catch {
      // Orientation lock exists only on some phones.
    }
  }

  // ---------------------------------------------------------------- settings

  private bindSettings(): void {
    const { settings, sound } = this.hooks;
    const { outfit } = settings;
    this.root.querySelectorAll<HTMLInputElement>('[data-volume]').forEach((el) => {
      const key = el.dataset.volume as 'music' | 'sfx';
      el.value = String(settings[key]);
      el.addEventListener('input', () => {
        settings[key] = Number(el.value);
        sound.setVolume(settings.music, settings.sfx);
        saveSettings(settings);
      });
      el.addEventListener('change', () => { if (key === 'sfx') sound.play('loot'); });
    });
    const changed = () => {
      saveSettings(settings);
      this.drawPreview();
      this.hooks.onOutfit();
    };
    this.root.querySelectorAll<HTMLElement>('[data-color]').forEach((el) =>
      el.addEventListener('click', () => {
        outfit.color = el.dataset.color as ColorKey;
        sound.play('click');
        changed();
      }));
    this.root.querySelectorAll<HTMLElement>('[data-hat]').forEach((el) =>
      el.addEventListener('click', () => {
        outfit.hat = Number(el.dataset.hat) as Outfit['hat'];
        sound.play('click');
        changed();
      }));
    sound.setVolume(settings.music, settings.sfx);
  }

  private drawPreview(): void {
    const { outfit } = this.hooks.settings;
    this.root.querySelectorAll<HTMLElement>('[data-hat]').forEach((el) =>
      el.setAttribute('aria-pressed', String(Number(el.dataset.hat) === outfit.hat)));
    this.root.querySelectorAll<HTMLElement>('[data-color]').forEach((el) =>
      el.setAttribute('aria-pressed', String(el.dataset.color === outfit.color)));
    const { tint, light } = COLORS[outfit.color];
    const canvas = this.$<HTMLCanvasElement>('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const frame = (img: HTMLImageElement | undefined) => {
      if (img?.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, 128, 128, 0, 0, 256, 256);
    };
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, 256, 256);
    frame(this.art.raccoon);
    if (light) {
      const image = ctx.getImageData(0, 0, 256, 256);
      lighten(image.data);
      ctx.putImageData(image, 0, 0);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = css(tint);
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'destination-in';
    frame(this.art.raccoon);
    ctx.globalCompositeOperation = 'source-over';
    if (outfit.hat) frame(this.art[`hat_${outfit.hat}`]);
  }

  // ---------------------------------------------------------------- in game

  update(world: World): void {
    if (this.mode !== 'playing') return;
    const { quota } = world.level;
    const key = `${world.food}|${Math.round(world.suspicion)}|${world.stage}`;
    if (key === this.shown) return;
    this.shown = key;
    const set = (id: string, percent: number, text: string) => {
      this.$(`${id} b`).style.width = `${Math.min(100, percent)}%`;
      this.$(`${id} span`).textContent = text;
    };
    set('#food', (world.food / quota) * 100, `${world.food}/${quota}`);
    const exit = this.$('#food em');
    exit.textContent = world.exitOpen ? 'Manhole open' : 'Manhole shut';
    exit.classList.toggle('open', world.exitOpen);
    set('#suspicion', world.suspicion, STAGES[world.stage]);
    this.$('#suspicion').dataset.stage = String(world.stage);
    this.$('#suspicion .icon').style.setProperty('--f', String(world.stage));
  }

  event(e: GameEvent, world: World): void {
    switch (e.type) {
      case 'loot': this.toast(`${e.food.name}. Delicious.`); break;
      case 'quota': this.toast('Belly full! The manhole is open. Head right.'); break;
      case 'needFood': this.toast(`The lid will not budge: ${world.food}/${world.level.quota} eaten, ${world.level.quota - world.food} to go.`); break;
      case 'caught': this.toast('Busted! They let you go with a warning.'); break;
      case 'checkpoint': this.toast('Checkpoint reached'); break;
      case 'stage':
        if (e.stage === 2) this.toast('The officers are on alert.');
        if (e.stage === 3) this.toast('Manhunt! Get up high and stay quiet.');
        break;
    }
  }

  /** The raccoon is on its way down the manhole. */
  leave(): void {
    this.mode = 'leaving';
    this.canSkip = false;
    this.toast('');
    this.layout();
  }

  /** The screen is black: the scene that follows can be skipped. */
  offerSkip(): void {
    this.canSkip = true;
    this.$('.skip span').textContent = this.touch ? 'Tap to skip' : 'Press any key to skip';
    this.layout();
  }

  win(world: World): void {
    this.mode = 'won';
    const time = `${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, '0')}`;
    const caught = world.timesCaught === 0 ? 'never caught' : `caught ${world.timesCaught}x`;
    this.toast('');
    this.screen(world.timesCaught === 0 ? 'Out, unseen and full' : 'Out and full',
      `${time} on the clock, ${world.food}/${world.level.quota} eaten, ${caught}, suspicion peaked at ${Math.round(world.peakSuspicion)}%. The cat saw nothing. End of the demo.`,
      'Play again');
  }

  private toast(text: string): void {
    const el = this.$('.toast');
    window.clearTimeout(this.toastTimer);
    if (text) el.textContent = text;
    el.classList.toggle('on', text !== '');
    if (text) this.toastTimer = window.setTimeout(() => el.classList.remove('on'), 2400);
  }
}
