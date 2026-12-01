// Sky Lantern Squadron — boot and the fixed-step loop.
// State changes (start / pause / restart / mute / bomb) live here; the rules
// of the game live in world.js and every pixel in render.js.

import { VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const sound = new SoundBank();
const input = new Input(canvas);
const world = new World(sound);
const renderer = new Renderer(canvas);
// Exposed only so a play-test can read the live state; the game never needs it.
window.__world = world;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

if (shotName) {
  // Screenshot mode: one composed frame, then signal readiness.
  const seed = Number(params.get('seed') || '1');
  buildShot(world, shotName, seed);
  renderer.draw(world, input);
  window.__shotReady = true;
} else {
  // Live mode: a 60 Hz fixed step so the game plays the same everywhere.
  const STEP = 1 / 60;
  let acc = 0;
  let last = performance.now();

  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    while (acc >= STEP) {
      tick(STEP);
      acc -= STEP;
    }
    renderer.draw(world, input);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  function tick(dt) {
    // Global keys, available on every screen.
    if (input.wasPressed('m')) {
      const muted = sound.toggleMute();
      world.floats.push({ kind: 'float', x: VIEW.width / 2, y: 60, text: muted ? 'MUTED' : 'SOUND ON', color: '#9aa0c3', life: 0.9, maxLife: 0.9 });
    }
    if (input.wasPressed('shift', 'b') && world.state === 'play') {
      world.useBomb();
    }
    if (input.wasPressed('enter') || (input.mouseDown && world.state === 'title')) {
      sound.ensure();
      if (world.state === 'title' || world.state === 'victory' || world.state === 'over') {
        world.startGame();
        input.mouseDown = false;
      }
    }
    if (input.wasPressed('r') && world.state !== 'title') {
      sound.ensure();
      world.startGame();
    }
    if (input.wasPressed('p') && (world.state === 'play' || world.state === 'pause')) {
      world.state = world.state === 'play' ? 'pause' : 'play';
    }
    if (input.wasPressed(' ') && world.state === 'title') {
      sound.ensure();
      world.startGame();
    }
    if (world.state === 'title' && input.mouseDown) sound.ensure();
    world.update(dt, input);
  }

  // Any first gesture unlocks audio, even before the game starts.
  window.addEventListener('pointerdown', () => sound.ensure(), { once: true });
  window.addEventListener('keydown', () => sound.ensure(), { once: true });

  requestAnimationFrame(frame);
}
