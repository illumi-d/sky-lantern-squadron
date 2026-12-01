// Sky Lantern Squadron — deterministic screenshot scenes. A shot URL looks
// like
//   game/index.html?shot=play&seed=1
// The scene is built from a seeded RNG at a fixed simulated moment, drawn
// once, and window.__shotReady is set so a headless browser knows the frame
// is final. Nothing here runs the live game loop.

import { mulberry32 } from './config.js';
import { makeEnemy, makeBullet, makeOrb, makePickup, makeParticle, makeFloatText } from './entities.js';

function sceneRng(seed) {
  return mulberry32(seed || 1);
}

// Build the exact world state a named shot shows. `world` is a real World
// instance; this only arranges its pieces, it never starts the loop.
export function buildShot(world, name, seed) {
  const rng = sceneRng(seed);
  const p = world.player;
  void rng;

  if (name === 'start') {
    world.state = 'title';
    world.best = 3120;
    world.enemies = [];
    const spots = [[200, 120], [760, 180], [700, 420], [150, 380], [620, 90]];
    for (const [x, y] of spots) {
      world.enemies.push(makeEnemy('darter', x, y, 1));
    }
    return;
  }

  if (name === 'boss') {
    world.state = 'play';
    world.wave = 5;
    world.score = 7420;
    world.kills = 64;
    world.runTime = 241;
    world.best = 7420;
    world.combo = 12;
    world.mult = 3;
    world.banner = '';
    world.bannerTimer = 0;
    p.x = 480;
    p.y = 460;
    p.lives = 2;
    p.bombs = 1;
    p.weapon = 3;
    const boss = makeEnemy('boss', 480, 110, 5);
    boss.hp = 38;
    world.enemies = [boss];
    world.enemies.push(makeEnemy('darter', 300, 220, 5));
    world.enemies.push(makeEnemy('weaver', 660, 200, 5));
    world.bullets = [
      makeBullet(472, 420, -Math.PI / 2, 560),
      makeBullet(488, 420, -Math.PI / 2, 560),
      makeBullet(460, 400, -Math.PI / 2 - 0.14, 560),
    ];
    for (const b of world.bullets) { b.y -= 120; }
    world.orbs = [
      makeOrb(440, 180, 1.2, 170),
      makeOrb(480, 170, 1.57, 170),
      makeOrb(520, 180, 1.9, 170),
    ];
    world.particles.push(...makeParticle(480, 110, '#ffd75e', 18, 170, 0.8));
    world.floats.push(makeFloatText(480, 200, '+300', '#ffd75e'));
    return;
  }

  if (name === 'end') {
    world.state = 'victory';
    world.score = 12450;
    world.kills = 96;
    world.wave = 5;
    world.runTime = 312;
    world.best = 12450;
    world.mult = 5;
    world.enemies = [];
    world.particles.push(...makeParticle(480, 240, '#ffd75e', 40, 200, 1.2));
    world.particles.push(...makeParticle(300, 300, '#ffb347', 24, 160, 1.0));
    world.particles.push(...makeParticle(660, 300, '#4de3ff', 24, 160, 1.0));
    return;
  }

  // Default: 'play' — a busy wave-3 moment with HUD, combo and pickups.
  world.state = 'play';
  world.wave = 3;
  world.score = 2860;
  world.kills = 31;
  world.runTime = 96;
  world.best = 3120;
  world.combo = 11;
  world.mult = 3;
  world.banner = '';
  world.bannerTimer = 0;
  p.x = 480;
  p.y = 450;
  p.lives = 3;
  p.bombs = 2;
  p.weapon = 2;
  world.shield = true;

  const foes = [
    ['darter', 420, 140], ['darter', 540, 110], ['weaver', 660, 180],
    ['weaver', 300, 200], ['gunboat', 760, 120], ['darter', 180, 160],
  ];
  world.enemies = foes.map(([kind, x, y]) => makeEnemy(kind, x, y, 3));
  world.bullets = [
    makeBullet(472, 420, -Math.PI / 2, 560),
    makeBullet(488, 420, -Math.PI / 2, 560),
  ];
  for (const b of world.bullets) { b.y -= 150; }
  world.orbs = [makeOrb(640, 220, 1.9, 165), makeOrb(320, 240, 1.2, 165)];
  world.pickups = [makePickup(600, 320, 'weapon'), makePickup(360, 360, 'bomb')];
  world.particles.push(...makeParticle(420, 140, '#ff7b2f', 14, 170, 0.7));
  world.particles.push(...makeParticle(600, 320, '#4de3ff', 8, 120, 0.6));
  world.floats.push(makeFloatText(420, 110, '+100', '#ffd75e'));
  world.floats.push(makeFloatText(600, 300, 'WEAPON UP!', '#4de3ff'));
}
