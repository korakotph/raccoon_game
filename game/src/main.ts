import Phaser from 'phaser';
import './ui/style.css';
import { Sound } from './audio';
import { Controls } from './input/controls';
import { GameScene } from './render/GameScene';
import { DEFAULT_WALL, isWallKey, WALLS } from './render/wall';
import { loadProgress, saveProgress, withCleared } from './progress';
import { loadSettings } from './settings';
import { levelAt, nextLevel } from './sim/levels';
import { applySize, DEFAULT_SIZE, isSizeKey, SIZES } from './sim/size';
import { Ui } from './ui/ui';

// ?size=A|B|C|D|mix tries another size of raccoon and props, ?wall=A|D|old other colors
// of the house wall and the buildings behind it. Each shows links to switch.
const bar = document.createElement('nav');
bar.className = 'sizes';
function option<K extends string>(name: string, title: string, keys: string[], isKey: (key: string | null) => key is K, standard: K): K {
  const query = new URLSearchParams(location.search);
  const asked = query.get(name);
  const active = [asked, asked?.toUpperCase() ?? null].find(isKey) ?? standard;
  if (asked === null) return active;
  bar.append(title);
  for (const key of keys) {
    const link = document.createElement('a');
    query.set(name, key);
    link.href = `?${query}`;
    link.textContent = key;
    if (key === active) link.setAttribute('aria-current', 'true');
    bar.append(link);
  }
  document.body.append(bar);
  return active;
}
applySize(option('size', 'Size', Object.keys(SIZES), isSizeKey, DEFAULT_SIZE));
const wall = WALLS[option('wall', 'Wall', Object.keys(WALLS), isWallKey, DEFAULT_WALL)];

const settings = loadSettings();
const sound = new Sound();
const controls = new Controls();
let scene: GameScene | undefined;
let wantRunning = false;
let progress = loadProgress();
let level = 1;

const setRunning = (on: boolean) => {
  wantRunning = on;
  if (scene) scene.running = on;
};

const ui = new Ui(document.getElementById('ui')!, {
  settings,
  sound,
  controls,
  onOutfit: () => {
    scene?.applyOutfit();
    scene?.refreshHints();
  },
  progress: () => progress,
  onStart: (number) => {
    level = number;
    sound.stage = 1;
    scene?.restart();
  },
  onPause: () => setRunning(false),
  onResume: () => setRunning(true),
  onSkip: () => scene?.skipExit(),
});

const pixels = () => {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  return { width: Math.round(window.innerWidth * ratio), height: Math.round(window.innerHeight * ratio) };
};

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  ...pixels(),
  backgroundColor: '#1d1a33',
  scale: { mode: Phaser.Scale.NONE },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  audio: { noAudio: true },
  banner: false,
  scene: new GameScene({
    controls,
    sound,
    wall,
    level: () => levelAt(level)!,
    outfit: () => settings.outfit,
    isTouch: () => ui.touch,
    onReady: (s) => {
      scene = s;
      s.running = wantRunning;
      // For testing: open the page with ?debug and use window.raccoon.world
      if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { raccoon: s });
    },
    onFrame: (world) => ui.update(world),
    onEvent: (event, world) => {
      ui.event(event, world);
      if (event.type !== 'win') return;
      setRunning(false);
      // Saved before the scene, so closing the page during it loses nothing.
      progress = withCleared(progress, level);
      saveProgress(progress);
      ui.leave();
      scene!.playExit(() => ui.offerSkip(), () => {
        const next = nextLevel(level);
        if (next) ui.goOn(next);
        else ui.cleared(level, world);
      });
    },
  }),
});

window.addEventListener('resize', () => {
  const { width, height } = pixels();
  game.scale.resize(width, height);
  // Phaser writes a pixel size on the canvas; CSS keeps it at full window size.
  game.canvas.style.width = game.canvas.style.height = '100%';
});
game.events.once(Phaser.Core.Events.READY, () => {
  game.canvas.style.width = game.canvas.style.height = '100%';
});
