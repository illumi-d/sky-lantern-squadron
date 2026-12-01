// Sky Lantern Squadron — the game itself: states, waves, formations,
// movement, collisions, scoring and combos. Rendering lives in render.js;
// this file only moves numbers around, so it can be reasoned about
// without a canvas.

import { VIEW, PLAYER, WAVES, COMBO, ENEMY_KINDS, clamp, dist2 } from './config.js';
import { makePlayer, makeEnemy, makeBullet, makeOrb, makePickup, rollPickup, makeParticle, makeFloatText } from './entities.js';

export const BEST_KEY = 'sky-lantern-squadron-best';

export function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    if (score > loadBest()) window.localStorage.setItem(BEST_KEY, String(score));
  } catch { /* storage unavailable: best score just does not persist */ }
}

export class World {
  constructor(sound) {
    this.sound = sound;
    this.state = 'title'; // title | play | pause | victory | over
    this.best = loadBest();
    this.resetRun();
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random() * VIEW.width,
        y: Math.random() * VIEW.height,
        r: 0.5 + Math.random() * 1.5,
        speed: 24 + Math.random() * 70,
        tw: Math.random() * Math.PI * 2,
      });
    }
    // Distant paper lanterns drifting up through the night, for atmosphere.
    this.driftLanterns = [];
    for (let i = 0; i < 7; i++) {
      this.driftLanterns.push({
        x: Math.random() * VIEW.width,
        y: Math.random() * VIEW.height,
        r: 7 + Math.random() * 9,
        speed: 9 + Math.random() * 12,
        sway: Math.random() * Math.PI * 2,
      });
    }
    this.shake = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.time = 0;
  }

  resetRun() {
    this.player = makePlayer();
    this.enemies = [];
    this.bullets = [];
    this.orbs = [];
    this.pickups = [];
    this.particles = [];
    this.floats = [];
    this.score = 0;
    this.kills = 0;
    this.wave = 0;
    this.waveLeft = 0;
    this.spawnTimer = 0;
    this.betweenTimer = 0;
    this.combo = 0;
    this.mult = 1;
    this.runTime = 0;
    this.shield = false;
    this.nextOneUp = 10000;
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
    this.bombCooldown = 0;
  }

  startGame() {
    this.resetRun();
    this.state = 'play';
    this.nextWave();
    this.sound.stopDrone();
    this.sound.wave();
  }

  nextWave() {
    this.wave += 1;
    const isBoss = this.wave === WAVES.bossWave;
    this.waveLeft = isBoss ? 0 : 6 + this.wave * 2;
    this.spawnTimer = 0.5;
    this.betweenTimer = 0;
    this.banner = isBoss ? 'THE SKY ADMIRAL APPROACHES' : `WAVE ${this.wave}`;
    this.bannerTimer = 2.2;
    if (isBoss) {
      this.enemies.push(makeEnemy('boss', VIEW.width / 2, -70, this.wave));
    }
    // A fresh bomb each wave, up to the cap: bombs refill slowly, as promised.
    this.player.bombs = Math.min(PLAYER.maxBombs, this.player.bombs + 1);
  }

  spawnOne() {
    const wave = this.wave;
    let kind = 'darter';
    const r = Math.random();
    if (wave >= 2 && r < 0.3) kind = 'weaver';
    else if (wave >= 3 && r < 0.5) kind = 'gunboat';
    const x = 40 + Math.random() * (VIEW.width - 80);
    this.enemies.push(makeEnemy(kind, x, -30, wave));
    this.waveLeft -= 1;
  }

  addScore(base, x, y) {
    const gained = base * this.mult;
    this.score += gained;
    this.floats.push(makeFloatText(x, y, `+${gained}`, this.mult > 1 ? '#ffd75e' : '#f4f1ff'));
    if (this.score >= this.nextOneUp) {
      this.nextOneUp += 10000;
      this.player.lives += 1;
      this.floats.push(makeFloatText(this.player.x, this.player.y - 30, '1-UP!', '#7dffb0'));
      this.sound.pickup();
    }
  }

  bumpCombo() {
    this.combo += 1;
    this.mult = Math.min(COMBO.maxMult, 1 + Math.floor(this.combo / COMBO.perMult));
  }

  killEnemy(e, index) {
    this.enemies.splice(index, 1);
    this.kills += 1;
    this.bumpCombo();
    this.addScore(e.score, e.x, e.y);
    this.particles.push(...makeParticle(e.x, e.y, ENEMY_KINDS[e.kind].color, e.kind === 'boss' ? 60 : 16, 200, 0.6));
    this.sound.kill();
    this.shake = Math.max(this.shake, e.kind === 'boss' ? 16 : 5);
    const drop = rollPickup(e.x, e.y);
    if (drop) this.pickups.push(drop);
    if (e.kind === 'boss') {
      this.state = 'victory';
      saveBest(this.score);
      this.best = Math.max(this.best, this.score);
      this.sound.victory();
    }
  }

  hurtPlayer() {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'play') return;
    if (this.shield) {
      this.shield = false;
      p.invuln = 1.0;
      this.particles.push(...makeParticle(p.x, p.y, '#4de3ff', 22, 220, 0.5));
      this.floats.push(makeFloatText(p.x, p.y - 26, 'SHIELD!', '#4de3ff'));
      this.sound.hit();
      return;
    }
    p.lives -= 1;
    p.invuln = PLAYER.hurtInvuln;
    this.combo = 0;
    this.mult = 1;
    this.shake = 13;
    this.particles.push(...makeParticle(p.x, p.y, '#ff5d7a', 26, 240, 0.6));
    this.sound.hurt();
    if (p.lives <= 0) {
      this.state = 'over';
      saveBest(this.score);
      this.best = Math.max(this.best, this.score);
      this.sound.gameOver();
    }
  }

  useBomb() {
    const p = this.player;
    if (this.state !== 'play' || p.bombs <= 0 || this.bombCooldown > 0) return;
    p.bombs -= 1;
    this.bombCooldown = 0.5;
    p.bombFlash = 0.45;
    this.orbs = [];
    this.sound.bomb();
    this.shake = 10;
    // The blast hurts every foe on screen and shatters their shots.
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hp -= 4;
      e.flash = 1;
      if (e.hp <= 0) this.killEnemy(e, i);
    }
    this.particles.push(...makeParticle(p.x, p.y, '#ffd75e', 40, 320, 0.7));
  }

  update(dt, input) {
    this.time += dt;
    for (const s of this.stars) {
      s.y += s.speed * dt;
      s.tw += dt * 2;
      if (s.y > VIEW.height + 4) { s.y = -4; s.x = Math.random() * VIEW.width; }
    }
    for (const l of this.driftLanterns) {
      l.y -= l.speed * dt;
      l.sway += dt * 0.8;
      if (l.y < -30) { l.y = VIEW.height + 30; l.x = Math.random() * VIEW.width; }
    }
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);

    // Particles and floating text drift on every screen, so end screens feel alive.
    this.updateParticles(dt);

    if (this.state === 'title') {
      this.sound.startDrone();
      if (this.enemies.length < 4 && Math.random() < dt * 0.5) {
        this.enemies.push(makeEnemy('darter', Math.random() * VIEW.width, -24, 1));
      }
      for (const e of this.enemies) {
        e.y += 40 * dt;
        e.phase += dt;
      }
      this.enemies = this.enemies.filter((e) => e.y < VIEW.height + 40);
      return;
    }
    if (this.state !== 'play') return;

    this.runTime += dt;
    const p = this.player;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.bombFlash > 0) p.bombFlash -= dt;
    if (this.bombCooldown > 0) this.bombCooldown -= dt;
    // The combo only falls when the player is hit (hurtPlayer resets it).

    // --- movement: keys, or glide toward the mouse when it moves ---
    const mv = input.moveVector();
    const speed = input.focusing() ? PLAYER.focusSpeed : PLAYER.speed;
    if (mv.x !== 0 || mv.y !== 0) {
      p.x += mv.x * speed * dt;
      p.y += mv.y * speed * dt;
    } else if (input.mouseSeen) {
      const dx = input.mouseX - p.x;
      const dy = input.mouseY - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const step = Math.min(d, speed * dt);
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
    }
    p.x = clamp(p.x, PLAYER.radius + 6, VIEW.width - PLAYER.radius - 6);
    p.y = clamp(p.y, 60, VIEW.height - PLAYER.radius - 6);
    p.trail += dt;
    if (p.trail > 0.06) {
      p.trail = 0;
      this.particles.push(...makeParticle(p.x, p.y + 16, '#ffb347', 1, 26, 0.3));
    }

    // --- auto-fire: the lanterns always burn; focus tightens the spread ---
    p.fireTimer -= dt;
    if (p.fireTimer <= 0) {
      p.fireTimer = PLAYER.fireInterval;
      this.firePlayerShots();
      this.sound.shoot();
    }

    // --- spawning ---
    if (this.waveLeft > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = WAVES.spawnInterval;
        this.spawnOne();
      }
    } else if (this.enemies.length === 0 && this.state === 'play') {
      this.betweenTimer += dt;
      if (this.betweenTimer >= WAVES.betweenWaves) {
        this.score += 100 * this.wave;
        this.floats.push(makeFloatText(VIEW.width / 2, 130, `WAVE BONUS +${100 * this.wave}`, '#ffd75e'));
        if (this.wave >= WAVES.bossWave) {
          this.state = 'victory'; // guard: boss death already ends the game
        } else {
          this.nextWave();
          this.sound.wave();
        }
      }
    }

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateOrbs(dt);
    this.updatePickups(dt, p);
  }

  firePlayerShots() {
    const p = this.player;
    const y = p.y - 18;
    if (p.weapon === 1) {
      this.bullets.push(makeBullet(p.x, y, -Math.PI / 2, PLAYER.bulletSpeed));
    } else if (p.weapon === 2) {
      this.bullets.push(makeBullet(p.x - 8, y, -Math.PI / 2, PLAYER.bulletSpeed));
      this.bullets.push(makeBullet(p.x + 8, y, -Math.PI / 2, PLAYER.bulletSpeed));
    } else {
      this.bullets.push(makeBullet(p.x, y, -Math.PI / 2, PLAYER.bulletSpeed));
      this.bullets.push(makeBullet(p.x - 9, y, -Math.PI / 2 - 0.14, PLAYER.bulletSpeed));
      this.bullets.push(makeBullet(p.x + 9, y, -Math.PI / 2 + 0.14, PLAYER.bulletSpeed));
    }
  }

  nearestEnemy(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      const d = dist2(x, y, e.x, e.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      e.flash = Math.max(0, e.flash - dt * 6);
      e.phase += dt;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (e.kind === 'darter') {
        // Drift down, then dive at the player once close.
        e.y += e.speed * dt;
        if (e.y > 120) {
          e.x += (dx / d) * 90 * dt;
          e.y += (dy / d) * 60 * dt;
        }
      } else if (e.kind === 'weaver') {
        e.y += e.speed * dt;
        e.x += Math.sin(e.phase * 3) * 90 * dt + e.drift * 0.2 * dt;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > 0 && e.y < 380) {
          e.shootTimer = ENEMY_KINDS.weaver.shootInterval;
          this.orbs.push(makeOrb(e.x, e.y + 12, Math.atan2(dy, dx), ENEMY_KINDS.weaver.orbSpeed));
          this.sound.tone(240, 0.11, 'square', 0.05, 120);
        }
      } else if (e.kind === 'gunboat') {
        e.y += e.speed * dt;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > 0 && e.y < 300) {
          e.shootTimer = ENEMY_KINDS.gunboat.shootInterval;
          for (const off of [-0.18, 0, 0.18]) {
            this.orbs.push(makeOrb(e.x, e.y + 18, Math.atan2(dy, dx) + off, ENEMY_KINDS.gunboat.orbSpeed));
          }
          this.sound.tone(200, 0.13, 'square', 0.06, 100);
        }
      } else {
        // The boss airship: slow descent, hover, two phases of fire.
        if (e.y < 110) e.y += e.speed * dt;
        else e.x += Math.sin(e.phase * 0.7) * 55 * dt;
        e.shootTimer -= dt;
        const phase2 = e.hp < e.maxHp / 2;
        if (e.shootTimer <= 0 && e.y > 0) {
          e.shootTimer = phase2 ? 1.1 : 1.6;
          if (phase2) {
            for (let i = 0; i < 10; i++) {
              this.orbs.push(makeOrb(e.x, e.y + 30, (i / 10) * Math.PI * 2 + e.phase * 0.3, 140));
            }
          } else {
            for (const off of [-0.3, -0.15, 0, 0.15, 0.3]) {
              this.orbs.push(makeOrb(e.x, e.y + 30, Math.atan2(dy, dx) + off, 170));
            }
          }
          this.sound.tone(170, 0.18, 'sawtooth', 0.09, 70);
        }
        if (phase2 && Math.random() < dt * 0.4 && this.enemies.length < 10) {
          this.enemies.push(makeEnemy('darter', e.x + (Math.random() - 0.5) * 80, e.y + 40, this.wave));
        }
      }
      // Off the bottom edge, a foe is gone for good (no cheap score).
      if (e.y > VIEW.height + 60) {
        e.hp = 0;
      }
      // Touching a foe hurts.
      if (this.state === 'play' && dist2(e.x, e.y, p.x, p.y) < (e.radius + p.radius - 3) * (e.radius + p.radius - 3)) {
        this.hurtPlayer();
        if (e.kind !== 'boss') {
          e.hp = 0;
          this.particles.push(...makeParticle(e.x, e.y, ENEMY_KINDS[e.kind].color, 14, 180, 0.5));
        }
      }
    }
    // Sweep foes that flew off or were rammed to zero.
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0 && e.kind !== 'boss') this.enemies.splice(i, 1);
      else if (e.hp <= 0 && e.kind === 'boss') this.killEnemy(e, i);
    }
  }

  updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.y < -20 || b.x < -20 || b.x > VIEW.width + 20) {
        this.bullets.splice(i, 1);
        continue;
      }
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        const rr = e.radius + b.radius;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          this.bullets.splice(i, 1);
          e.hp -= 1;
          e.flash = 1;
          this.particles.push(...makeParticle(b.x, b.y, '#ffd75e', 4, 120, 0.25));
          this.sound.hit();
          if (e.hp <= 0) this.killEnemy(e, j);
          break;
        }
      }
    }
  }

  updateOrbs(dt) {
    const p = this.player;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      if (o.life <= 0 || o.y > VIEW.height + 20 || o.x < -20 || o.x > VIEW.width + 20 || o.y < -20) {
        this.orbs.splice(i, 1);
        continue;
      }
      const rr = o.radius + p.radius - 4;
      if (dist2(o.x, o.y, p.x, p.y) < rr * rr) {
        this.orbs.splice(i, 1);
        this.hurtPlayer();
      }
    }
  }

  updatePickups(dt, p) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.bob += dt * 4;
      pk.y += 42 * dt; // pickups drift down with the sky
      if (pk.life <= 0 || pk.y > VIEW.height + 20) { this.pickups.splice(i, 1); continue; }
      const d = Math.hypot(p.x - pk.x, p.y - pk.y) || 1;
      if (d < 110) {
        pk.x += ((p.x - pk.x) / d) * 170 * dt;
        pk.y += ((p.y - pk.y) / d) * 170 * dt;
      }
      const rr = pk.radius + p.radius;
      if (d < rr) {
        this.pickups.splice(i, 1);
        this.applyPickup(pk);
      }
    }
  }

  applyPickup(pk) {
    const p = this.player;
    if (pk.type === 'weapon') {
      p.weapon = Math.min(3, p.weapon + 1);
      this.floats.push(makeFloatText(pk.x, pk.y - 16, p.weapon >= 3 ? 'MAX WEAPON!' : 'WEAPON UP!', '#4de3ff'));
    } else if (pk.type === 'shield') {
      this.shield = true;
      this.floats.push(makeFloatText(pk.x, pk.y - 16, 'SHIELD UP', '#4de3ff'));
    } else if (pk.type === 'bomb') {
      p.bombs = Math.min(PLAYER.maxBombs, p.bombs + 1);
      this.floats.push(makeFloatText(pk.x, pk.y - 16, '+1 BOMB', '#ffd75e'));
    }
    this.particles.push(...makeParticle(pk.x, pk.y, '#ffd75e', 12, 150, 0.4));
    this.sound.pickup();
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y -= 30 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }
}
