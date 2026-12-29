import type { Sound } from '../audio';
import type { Controls } from '../input/controls';
import { COLORS, css, furColor, lighten, type ColorKey } from '../colors';
import { type Progress, slotState } from '../progress';
import { saveSettings, type Outfit, type Settings } from '../settings';
import { LEVEL_COUNT } from '../sim/levels';
import type { GameEvent } from '../sim/types';
import type { World } from '../sim/world';
import { bannerOpacity, sinceStart } from './banner';
import { isArrow, nextBox } from './nav';

export interface UiHooks {
  settings: Settings;
  sound: Sound;
  controls: Controls;
  onOutfit: () => void;
  progress: () => Progress;
  /** Starts a level from the beginning. */
  onStart: (level: number) => void;
  onPause: () => void;
  onResume: () => void;
  /** Ends the scene after the win early. */
  onSkip: () => void;
}

type Page = 'title' | 'levels' | 'outfit' | 'settings' | 'pause';

const STAGES = ['', 'ยังสงบ', 'เริ่มระแวง', 'ไล่ล่า!'];

const COLOR_BUTTONS = (Object.keys(COLORS) as ColorKey[])
  .map((key) => `<button data-color="${key}"><i style="background:${furColor(key)}"></i>${COLORS[key].name}</button>`).join('');

const SLOTS = Array.from({ length: LEVEL_COUNT }, (_, i) => `<button class="slot" data-level="${i + 1}">${i + 1}</button>`).join('');

/** The menu pages are HTML over the game. `data-go` opens a page, `data-back` goes one page back. */
const TEMPLATE = `
<div class="hud" hidden>
  <div class="meter" id="food"><i class="icon" style="--f:0"></i><div class="track"><b></b></div><span></span><em></em></div>
  <div class="meter" id="suspicion"><i class="icon"></i><div class="track"><b></b></div><span></span></div>
  <button class="pause" aria-label="หยุดเกม">II</button>
</div>
<div class="banner" role="status" hidden></div>
<div class="toast" role="status"></div>
<button class="skip" hidden><span></span></button>
<div class="touch" hidden>
  <div class="pad">
    <button data-button="up" aria-label="ขึ้น"><i class="icon" style="--f:6"></i></button>
    <button data-button="left" aria-label="ซ้าย"><i class="icon" style="--f:4"></i></button>
    <button data-button="right" aria-label="ขวา"><i class="icon" style="--f:5"></i></button>
    <button data-button="down" aria-label="ลง"><i class="icon flip" style="--f:6"></i></button>
  </div>
  <div class="acts">
    <button data-button="action" aria-label="คุ้ยขยะ"><i class="icon" style="--f:7"></i></button>
    <button data-button="jump" aria-label="กระโดด">โดด</button>
  </div>
</div>
<div class="screen">
  <section class="title" data-page="title" hidden>
    <h1><img class="logo" src="art/menu_logo.png" alt="Raccoon Night Alley" width="1000" height="339" /></h1>
    <nav>
      <button class="big first" data-go="levels">เล่นเกม</button>
      <button class="big" data-go="outfit">ปรับแต่งแรคคูน</button>
      <button class="big" data-go="settings">ตั้งค่า</button>
    </nav>
  </section>
  <section class="levels" data-page="levels" hidden>
    <header><h1>เลือกด่าน</h1><p class="message" role="status"></p></header>
    <div class="slots">${SLOTS}</div>
    <button class="back" data-back>ย้อนกลับ</button>
  </section>
  <section class="panel outfit" data-page="outfit" hidden>
    <canvas class="preview" width="256" height="256" role="img" aria-label="แรคคูนของคุณ"></canvas>
    <div class="choices">
      <h1>ปรับแต่งแรคคูน</h1>
      <h2>สีขน</h2>
      <div class="colors" role="group" aria-label="สีขน">${COLOR_BUTTONS}</div>
      <h2>หมวก</h2>
      <div class="hats" role="group" aria-label="หมวก">
        <button data-hat="0">ไม่ใส่</button><button data-hat="1">หมวกแก๊ป</button><button data-hat="2">หมวกปาร์ตี้</button>
      </div>
    </div>
    <button class="back" data-back>ย้อนกลับ</button>
  </section>
  <section class="panel settings" data-page="settings" hidden>
    <h1>ตั้งค่า</h1>
    <label class="row"><span>เสียงเพลง</span><input type="range" min="0" max="100" data-volume="music" /></label>
    <label class="row"><span>เสียงเอฟเฟกต์</span><input type="range" min="0" max="100" data-volume="sfx" /></label>
    <div class="row full"><span>หน้าจอ</span><button></button></div>
    <div class="row later"><span>ภาษา</span><em>ยังไม่พร้อมใช้งาน</em></div>
    <div class="row later"><span>ปรับปุ่มควบคุม</span><em>ยังไม่พร้อมใช้งาน</em></div>
    <button class="back" data-back>ย้อนกลับ</button>
  </section>
  <section class="panel paused" data-page="pause" hidden>
    <h1>หยุดเกมชั่วคราว</h1>
    <nav>
      <button class="big first" data-back>เล่นต่อ</button>
      <button class="big restart">เริ่มด่านใหม่</button>
      <button class="big" data-go="outfit">ปรับแต่งแรคคูน</button>
      <button class="big" data-go="settings">ตั้งค่า</button>
      <button class="big" data-go="levels">เลือกด่าน</button>
      <button class="big" data-go="title">หน้าแรก</button>
    </nav>
    <p>กลับไปเลือกด่านหรือหน้าแรก จะต้องเริ่มด่านนี้ใหม่</p>
  </section>
</div>
<div class="rotate" hidden><p>หมุนโทรศัพท์เป็นแนวนอนเพื่อเล่น</p></div>`;

export class Ui {
  touch = window.matchMedia('(pointer: coarse)').matches;
  private mode: 'menu' | 'playing' | 'paused' | 'leaving' = 'menu';
  private page: Page = 'title';
  private level = 1;
  private art: Record<string, HTMLImageElement> = {};
  private toastTimer = 0;
  private shown = '';
  private canSkip = false;
  /** Seconds since the level started. */
  private played = 0;
  /** The level number shows once per start: not again after a pause or after being caught. */
  private bannerOver = false;

  constructor(private root: HTMLElement, private hooks: UiHooks) {
    root.innerHTML = TEMPLATE;
    hooks.controls.attachTouch(this.$('.touch'));
    this.$('.pause').addEventListener('click', () => this.pause());
    this.root.querySelectorAll<HTMLElement>('[data-go]').forEach((el) =>
      el.addEventListener('click', () => { hooks.sound.play('click'); this.open(el.dataset.go as Page); }));
    this.root.querySelectorAll('[data-back]').forEach((el) => el.addEventListener('click', () => this.back()));
    this.root.querySelectorAll<HTMLElement>('[data-level]').forEach((el) =>
      el.addEventListener('click', () => this.choose(Number(el.dataset.level))));
    // The whole screen skips, on the end of the tap, so the same tap cannot press a button of the next screen.
    this.$('.skip').addEventListener('click', () => hooks.onSkip());
    this.$('.restart').addEventListener('click', () => this.start(this.level));
    if (document.fullscreenEnabled) {
      const button = this.$('.full button');
      const label = () => { button.textContent = document.fullscreenElement ? 'ออกจากเต็มจอ' : 'เปิดเต็มจอ'; };
      button.addEventListener('click', () => void this.toggleFullscreen());
      document.addEventListener('fullscreenchange', label);
      label();
    } else this.$('.full').remove();

    window.addEventListener('keydown', (e) => {
      if (this.mode === 'leaving') {
        e.preventDefault();
        if (!e.repeat && this.canSkip) hooks.onSkip();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.mode === 'playing') {
        if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) this.pause();
      } else this.menuKey(e);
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
    this.open('title');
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
    this.$('.screen').classList.toggle('over', this.mode === 'paused');
    this.root.querySelectorAll<HTMLElement>('[data-page]').forEach((el) => { el.hidden = el.dataset.page !== this.page; });
    this.$('.skip').hidden = this.mode !== 'leaving' || !this.canSkip;
    this.drawBanner();
    this.hooks.controls.clear();
    this.hooks.controls.enabled = playing;
    this.hooks.sound.playing = playing;
  }

  /** Shows a page. The keyboard starts at the button that led to the page we come from, or else at the main one. */
  private open(page: Page, message = ''): void {
    const from = this.page;
    // From the pause page, these two leave the level.
    if (page === 'title' || page === 'levels') this.mode = 'menu';
    this.page = page;
    if (page === 'levels') this.drawSlots();
    this.say(message);
    this.layout();
    const section = this.$(`[data-page=${page}]`);
    const playable = [...section.querySelectorAll<HTMLElement>('.slot:not([aria-disabled=true])')].pop();
    const start = section.querySelector<HTMLElement>(`[data-go=${from}]`) ?? playable
      ?? section.querySelector<HTMLElement>('.first, [aria-pressed=true], input');
    start?.focus({ preventScroll: true });
  }

  private back(): void {
    if (this.page === 'title') return;
    if (this.page === 'pause') return this.play();
    this.hooks.sound.play('click');
    this.open(this.mode === 'paused' ? 'pause' : 'title');
  }

  private menuKey(e: KeyboardEvent): void {
    const target = e.target as HTMLElement;
    if (e.code === 'Escape' || (e.code === 'KeyP' && this.page === 'pause')) {
      if (!e.repeat) this.back();
    } else if (e.repeat && (e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault(); // A key still held from the page before must not press a button here.
    } else if (isArrow(e.code)) {
      if (target.matches('input') && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return; // moves the slider
      e.preventDefault();
      const all = [...this.$(`[data-page=${this.page}]`).querySelectorAll<HTMLElement>('button, input')];
      const boxes = all.map((el) => el.getBoundingClientRect());
      const at = all.indexOf(target);
      all[at < 0 ? 0 : nextBox(boxes[at], boxes, e.code)]?.focus();
    }
  }

  private drawSlots(): void {
    const names = { locked: 'ล็อกอยู่', open: 'เล่นได้', done: 'ผ่านแล้ว' };
    this.root.querySelectorAll<HTMLElement>('[data-level]').forEach((el) => {
      const state = this.slot(Number(el.dataset.level));
      el.dataset.state = state;
      el.setAttribute('aria-label', `ด่าน ${el.dataset.level} ${names[state]}`);
      el.setAttribute('aria-disabled', String(state === 'locked'));
    });
  }

  private slot(level: number) {
    return slotState(this.hooks.progress(), level);
  }

  private choose(level: number): void {
    if (this.slot(level) !== 'locked') return this.start(level);
    this.say(`ด่าน ${level} ล็อกอยู่ ต้องผ่านด่าน ${level - 1} ก่อน`);
  }

  private say(message: string): void {
    this.$('.message').textContent = message;
  }

  /** Phone held upright: cover the game and stop it. */
  private setPortrait(on: boolean): void {
    this.$('.rotate').hidden = !on;
    if (on) this.pause();
  }

  private pause(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    if (this.played > 0) this.bannerOver = true;
    this.hooks.onPause();
    this.page = 'pause'; // so that the keyboard starts at "play on"
    this.open('pause');
  }

  /** Starts the level after the one just won. Waits on the pause page if the player looked away during the scene. */
  goOn(level: number): void {
    this.start(level);
    if (document.hidden || !document.hasFocus() || !this.$('.rotate').hidden) this.pause();
  }

  private start(level: number): void {
    this.level = level;
    this.played = 0;
    this.bannerOver = false;
    this.$('.banner').textContent = `ด่าน ${level}`;
    this.hooks.onStart(level);
    this.play();
  }

  private play(): void {
    this.hooks.sound.play('click');
    (document.activeElement as HTMLElement | null)?.blur();
    this.mode = 'playing';
    this.layout();
    this.toast('');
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
    const canvas = this.$<HTMLCanvasElement>('.preview');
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
    this.played = sinceStart(world);
    this.drawBanner();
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
    exit.textContent = world.exitOpen ? 'ฝาท่อเปิดแล้ว' : 'ฝาท่อยังปิด';
    exit.classList.toggle('open', world.exitOpen);
    set('#suspicion', world.suspicion, STAGES[world.stage]);
    this.$('#suspicion').dataset.stage = String(world.stage);
    this.$('#suspicion .icon').style.setProperty('--f', String(world.stage));
  }

  private drawBanner(): void {
    const opacity = this.mode === 'playing' && !this.bannerOver ? bannerOpacity(this.played) : 0;
    const el = this.$('.banner');
    el.hidden = opacity === 0;
    el.style.opacity = String(opacity);
  }

  event(e: GameEvent, world: World): void {
    if (e.type === 'caught') this.bannerOver = true;
    switch (e.type) {
      case 'loot': this.toast(`ได้${e.food.name} อร่อย!`); break;
      case 'quota': this.toast('อิ่มแปล้! ฝาท่อเปิดแล้ว ไปทางขวาเลย'); break;
      case 'needFood': this.toast(`ฝาท่อไม่ขยับ! กินไป ${world.food}/${world.level.quota} ขาดอีก ${world.level.quota - world.food}`); break;
      case 'caught': this.toast('โดนจับ! รอบนี้เขาแค่เตือนแล้วปล่อย'); break;
      case 'checkpoint': this.toast('ถึงจุดพักแล้ว'); break;
      case 'stage':
        if (e.stage === 2) this.toast('เจ้าหน้าที่เริ่มระแวงแล้ว');
        if (e.stage === 3) this.toast('โดนไล่ล่า! หนีขึ้นที่สูง แล้วเงียบไว้');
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

  /** The picture has closed to a circle: the rest of the scene can be skipped. */
  offerSkip(): void {
    this.canSkip = true;
    this.$('.skip span').textContent = this.touch ? 'แตะเพื่อข้าม' : 'กดปุ่มใดก็ได้เพื่อข้าม';
    this.layout();
  }

  /** The last level is done, the end of the game: back to the level page, with the result and a rain of food. */
  cleared(level: number, world: World): void {
    const time = `${Math.floor(world.time / 60)}:${String(Math.floor(world.time % 60)).padStart(2, '0')}`;
    const caught = world.timesCaught === 0 ? 'ไม่ถูกจับเลย' : `ถูกจับ ${world.timesCaught} ครั้ง`;
    this.open('levels', `จบเกม! ผ่านครบ ${level} ด่านแล้ว · ด่านนี้ ${time} · ${caught}`);
    this.rainFood();
    // Not on a level, so that a key pressed to skip the scene does not start it.
    this.$('.levels .back').focus({ preventScroll: true });
  }

  private rainFood(): void {
    const party = document.createElement('div');
    party.className = 'party';
    party.setAttribute('aria-hidden', 'true');
    party.innerHTML = Array.from({ length: 24 }, (_, i) =>
      `<span style="left:${(i * 37) % 97}%;animation-delay:${(i % 8) * 0.35}s">${['🍕', '🍎', '🍌', '🍗', '🐟'][i % 5]}</span>`).join('');
    this.$('.levels').append(party);
    window.setTimeout(() => party.remove(), 7000);
  }

  private toast(text: string): void {
    const el = this.$('.toast');
    window.clearTimeout(this.toastTimer);
    if (text) el.textContent = text;
    el.classList.toggle('on', text !== '');
    if (text) this.toastTimer = window.setTimeout(() => el.classList.remove('on'), 2400);
  }
}
