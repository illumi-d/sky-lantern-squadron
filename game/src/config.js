// Sky Lantern Squadron — tuning numbers and palette in one place.
// Every other module reads from here, so a balance change is a one-line edit.

export const VIEW = { width: 960, height: 540 };

export const PALETTE = {
  skyTop: '#0a0e24',
  skyBottom: '#1c1440',
  star: '#d5dcff',
  lantern: '#ffb347',
  lanternHot: '#ff7b2f',
  cyan: '#4de3ff',
  mint: '#7dffb0',
  rose: '#ff5d7a',
  violet: '#b388ff',
  gold: '#ffd75e',
  text: '#f4f1ff',
  dim: '#9aa0c3',
};

export const PLAYER = {
  radius: 13,
  speed: 300,
  focusSpeed: 170,
  maxLives: 3,
  fireInterval: 0.15,
  bulletSpeed: 560,
  bulletRadius: 4,
  startBombs: 2,
  maxBombs: 3,
  hurtInvuln: 1.4,
};

export const COMBO = { maxMult: 5, perMult: 5 };

export const WAVES = {
  bossWave: 5,
  betweenWaves: 2.4,
  spawnInterval: 0.7,
};

export const ENEMY_KINDS = {
  darter: { hp: 1, speed: 150, radius: 12, score: 50, color: '#ff7b2f' },
  weaver: { hp: 2, speed: 95, radius: 14, score: 100, color: '#b388ff', shootInterval: 2.6, orbSpeed: 165 },
  gunboat: { hp: 8, speed: 42, radius: 24, score: 300, color: '#ff5d7a', shootInterval: 2.0, orbSpeed: 150 },
  boss: { hp: 70, speed: 30, radius: 52, score: 5000, color: '#ffd75e' },
};

export const PICKUPS = {
  dropChance: 0.15,
  weaponChance: 0.45,
  shieldChance: 0.3,
};

// Small deterministic RNG (mulberry32) so screenshot scenes are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
