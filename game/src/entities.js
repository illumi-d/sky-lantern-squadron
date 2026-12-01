// Sky Lantern Squadron — the things that fly in the night sky: the lantern
// ship, three foe kinds plus the boss airship, shots, pickups, sparks and
// score popups. Each kind is a plain object made by a factory; update logic
// lives in world.js.

import { ENEMY_KINDS, PLAYER, PICKUPS } from './config.js';

export function makePlayer() {
  return {
    kind: 'player',
    x: 480, y: 470,
    vx: 0, vy: 0,
    radius: PLAYER.radius,
    lives: PLAYER.maxLives,
    fireTimer: 0,
    invuln: 0,
    weapon: 1, // 1 single, 2 twin, 3 spread
    bombs: PLAYER.startBombs,
    bombFlash: 0,
    trail: 0,
  };
}

let nextId = 1;

export function makeEnemy(kind, x, y, wave) {
  const base = ENEMY_KINDS[kind];
  const hpBoost = kind === 'boss' ? 0 : Math.floor((wave - 1) / 3);
  return {
    id: nextId++,
    kind,
    x, y,
    vx: 0, vy: 0,
    radius: base.radius,
    hp: base.hp + hpBoost,
    maxHp: base.hp + hpBoost,
    speed: base.speed + wave * 2,
    score: base.score,
    shootTimer: base.shootInterval ? base.shootInterval * (0.7 + Math.random() * 0.6) : 0,
    phase: 0, // weaver sine phase / boss phase
    phaseTimer: 0,
    flash: 0,
    drift: (Math.random() - 0.5) * 40,
  };
}

export function makeBullet(x, y, angle, speed) {
  return {
    kind: 'bullet',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: PLAYER.bulletRadius,
    life: 1.4,
    friendly: true,
  };
}

export function makeOrb(x, y, angle, speed) {
  return {
    kind: 'orb',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 7,
    life: 6,
    friendly: false,
  };
}

export function makePickup(x, y, type) {
  return {
    kind: 'pickup',
    type, // 'weapon' | 'shield' | 'bomb'
    x, y,
    vx: 0, vy: 0,
    radius: 11,
    life: 11,
    bob: Math.random() * Math.PI * 2,
  };
}

export function rollPickup(x, y) {
  if (Math.random() > PICKUPS.dropChance) return null;
  const r = Math.random();
  if (r < PICKUPS.weaponChance) return makePickup(x, y, 'weapon');
  if (r < PICKUPS.weaponChance + PICKUPS.shieldChance) return makePickup(x, y, 'shield');
  return makePickup(x, y, 'bomb');
}

export function makeParticle(x, y, color, count, speed, life) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    out.push({
      kind: 'particle',
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      radius: 1 + Math.random() * 2.5,
      color,
      life: life * (0.6 + Math.random() * 0.4),
      maxLife: life,
    });
  }
  return out;
}

export function makeFloatText(x, y, text, color) {
  return { kind: 'float', x, y, text, color, life: 0.9, maxLife: 0.9 };
}
