// Sky Lantern Squadron — everything the player sees. Canvas 2D only, no
// images: the art is drawn shapes, glow and a scrolling starfield, so the
// game has no assets to load and its screenshots are renders of this file.

import { VIEW, PALETTE, PLAYER, ENEMY_KINDS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world, input) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    // A bomb flash whites the whole sky for a beat.
    if (world.player.bombFlash > 0) {
      ctx.fillStyle = `rgba(255, 240, 200, ${Math.min(0.5, world.player.bombFlash)})`;
      ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
    }
    this.drawBackground(world);
    this.drawPickups(world);
    this.drawEnemies(world);
    this.drawBullets(world);
    this.drawOrbs(world);
    this.drawPlayer(world);
    this.drawParticles(world);
    this.drawFloats(world);
    ctx.restore();

    if (world.state === 'play' || world.state === 'pause') this.drawHud(world);
    if (world.bannerTimer > 0 && world.state === 'play') this.drawBanner(world);
    if (world.state === 'title') this.drawTitle(world);
    if (world.state === 'pause') this.drawPause();
    if (world.state === 'victory') this.drawEnd(world, true);
    if (world.state === 'over') this.drawEnd(world, false);
  }

  drawBackground(world) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);

    for (const s of world.stars) {
      ctx.globalAlpha = 0.3 + 0.45 * Math.abs(Math.sin(s.tw));
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Distant paper lanterns rising through the night.
    for (const l of world.driftLanterns) {
      const lx = l.x + Math.sin(l.sway) * 8;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath(); ctx.arc(lx, l.y, l.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd75e';
      ctx.beginPath(); ctx.arc(lx, l.y, l.r * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPlayer(world) {
    const ctx = this.ctx;
    const p = world.player;
    if (world.state === 'over') return;
    const blink = p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;

    // Lantern glow, then the paper-lantern ship: a warm body, ribs and flame.
    const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 52);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x, p.y, 52, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 16);
    ctx.lineTo(p.x + 12, p.y - 4);
    ctx.lineTo(p.x + 10, p.y + 12);
    ctx.lineTo(p.x, p.y + 16);
    ctx.lineTo(p.x - 10, p.y + 12);
    ctx.lineTo(p.x - 12, p.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 50, 0, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 5); ctx.lineTo(p.x + 11, p.y - 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 10, p.y + 4); ctx.lineTo(p.x + 10, p.y + 4); ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(p.x, p.y - 2, 4.5, 0, Math.PI * 2); ctx.fill();
    // Tail fins and the little flame underneath.
    ctx.fillStyle = '#ff7b2f';
    ctx.beginPath(); ctx.moveTo(p.x - 8, p.y + 12); ctx.lineTo(p.x - 16, p.y + 20); ctx.lineTo(p.x - 4, p.y + 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(p.x + 8, p.y + 12); ctx.lineTo(p.x + 16, p.y + 20); ctx.lineTo(p.x + 4, p.y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(p.x, p.y + 20, 3.5, 0, Math.PI * 2); ctx.fill();

    if (world.shield) {
      ctx.strokeStyle = 'rgba(77, 227, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawEnemies(world) {
    const ctx = this.ctx;
    for (const e of world.enemies) {
      const base = ENEMY_KINDS[e.kind];
      ctx.save();
      if (e.flash > 0) ctx.globalAlpha = 0.6 + 0.4 * e.flash;
      ctx.fillStyle = base.color;
      ctx.shadowColor = base.color;
      ctx.shadowBlur = 13;
      if (e.kind === 'darter') {
        // A dark paper dart, nose down, diving at the ship.
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + e.radius);
        ctx.lineTo(e.x + e.radius, e.y - e.radius * 0.6);
        ctx.lineTo(e.x, e.y - e.radius * 0.3);
        ctx.lineTo(e.x - e.radius, e.y - e.radius * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath(); ctx.arc(e.x, e.y + 2, 3, 0, Math.PI * 2); ctx.fill();
      } else if (e.kind === 'weaver') {
        ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#2a1040';
        ctx.beginPath(); ctx.arc(e.x - 5, e.y - 1, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x + 5, e.y - 1, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.lantern;
        ctx.beginPath(); ctx.arc(e.x, e.y + 6, 4, 0, Math.PI); ctx.fill();
      } else if (e.kind === 'gunboat') {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + e.phase * 0.2;
          const px = e.x + Math.cos(a) * e.radius;
          const py = e.y + Math.sin(a) * e.radius;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#2a0a12';
        ctx.beginPath(); ctx.arc(e.x, e.y, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd7de';
        ctx.beginPath(); ctx.arc(e.x, e.y, 3, 0, Math.PI * 2); ctx.fill();
      } else {
        // The Sky Admiral: a great golden airship with a crown of lamps.
        ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fff3d6';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.radius - 10, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#2a1a00';
        ctx.beginPath(); ctx.arc(e.x - 16, e.y - 6, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x + 16, e.y - 6, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.rose;
        ctx.beginPath(); ctx.arc(e.x, e.y + 12, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff3d6';
        for (const off of [-30, 0, 30]) {
          ctx.beginPath(); ctx.arc(e.x + off, e.y - e.radius - 4, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      // Health bar over anything hurt.
      if (e.hp < e.maxHp) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(e.x - 20, e.y - e.radius - 13, 40, 5);
        ctx.fillStyle = '#7dffb0';
        ctx.fillRect(e.x - 20, e.y - e.radius - 13, 40 * (e.hp / e.maxHp), 5);
      }
      ctx.restore();
    }
  }

  drawBullets(world) {
    const ctx = this.ctx;
    ctx.fillStyle = '#ffe9a8';
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 10;
    for (const b of world.bullets) {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  drawOrbs(world) {
    const ctx = this.ctx;
    for (const o of world.orbs) {
      ctx.fillStyle = '#e0aaff';
      ctx.shadowColor = '#b388ff';
      ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  drawPickups(world) {
    const ctx = this.ctx;
    for (const pk of world.pickups) {
      const bobY = pk.y + Math.sin(pk.bob) * 3;
      const fade = pk.life < 3 ? 0.4 + 0.6 * Math.abs(Math.sin(world.time * 8)) : 1;
      ctx.globalAlpha = fade;
      ctx.textAlign = 'center';
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      if (pk.type === 'weapon') {
        ctx.fillStyle = '#4de3ff';
        ctx.shadowColor = '#4de3ff';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(pk.x, bobY, 12, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#06222b';
        ctx.fillText('P', pk.x, bobY + 5);
      } else if (pk.type === 'shield') {
        ctx.strokeStyle = '#4de3ff';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#4de3ff';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(pk.x, bobY, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#4de3ff';
        ctx.fillText('S', pk.x, bobY + 5);
      } else {
        ctx.fillStyle = '#ffd75e';
        ctx.shadowColor = '#ffd75e';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(pk.x, bobY, 12, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#2a1a00';
        ctx.fillText('B', pk.x, bobY + 5);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  drawParticles(world) {
    const ctx = this.ctx;
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloats(world) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    for (const f of world.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(world) {
    const ctx = this.ctx;
    const p = world.player;
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`SCORE ${world.score}`, 18, 34);
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`WAVE ${world.wave}  •  BEST ${world.best}`, 18, 58);

    // Lives as little lanterns, top right.
    for (let i = 0; i < p.lives; i++) {
      const x = VIEW.width - 26 - i * 28;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(x, 26, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(x, 26, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    // Bombs, weapon and combo under the lives.
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`BOMB x${p.bombs}  [Shift]`, VIEW.width - 18, 62);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(`WEAPON Lv${p.weapon}`, VIEW.width - 18, 84);
    if (world.mult > 1) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
      ctx.fillText(`COMBO x${world.mult}`, VIEW.width - 18, 108);
    }
    if (world.shield) {
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
      ctx.fillText('SHIELD READY', VIEW.width - 18, 128);
    }
    // Focus hint + foes left, bottom.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Hold Space / click to focus fire', 18, VIEW.height - 16);
    ctx.textAlign = 'right';
    const left = world.enemies.length + world.waveLeft;
    ctx.fillText(world.wave === 5 ? 'DEFEAT THE SKY ADMIRAL' : `FOES LEFT: ${left}`, VIEW.width - 18, VIEW.height - 16);
  }

  drawBanner(world) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 32px "Trebuchet MS", sans-serif';
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.lanternHot;
    ctx.shadowBlur = 18;
    ctx.fillText(world.banner, VIEW.width / 2, 110);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(5, 7, 18, 0.84)';
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
  }

  drawTitle(world) {
    const ctx = this.ctx;
    this.panel(ctx, 170, 72, 620, 396);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.lantern;
    ctx.shadowColor = PALETTE.lanternHot;
    ctx.shadowBlur = 22;
    ctx.font = 'bold 46px "Trebuchet MS", sans-serif';
    ctx.fillText('SKY LANTERN', VIEW.width / 2, 142);
    ctx.font = 'bold 46px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('SQUADRON', VIEW.width / 2, 192);
    ctx.shadowBlur = 0;
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Fly the night. Light the dark.', VIEW.width / 2, 226);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillText('Darters dive, weavers shoot, gunboats hold the sky —', VIEW.width / 2, 258);
    ctx.fillText('survive 5 waves and sink the Sky Admiral to win.', VIEW.width / 2, 280);
    ctx.fillText('Grab P for weapons, S for a shield, B for bombs.', VIEW.width / 2, 302);
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillText('WASD / arrows or mouse to fly  •  auto-fire  •  Shift bomb', VIEW.width / 2, 340);
    ctx.fillText('Hold Space / click to focus fire', VIEW.width / 2, 362);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO FLY', VIEW.width / 2, 404);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText(world.best > 0 ? `Best score: ${world.best}` : 'No best score yet — set the first one.', VIEW.width / 2, 436);
  }

  drawPause() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 7, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 260);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Press P to resume  •  R to restart', VIEW.width / 2, 296);
  }

  drawEnd(world, won) {
    const ctx = this.ctx;
    this.panel(ctx, 210, 92, 540, 356);
    ctx.textAlign = 'center';
    if (won) {
      ctx.fillStyle = PALETTE.gold;
      ctx.shadowColor = PALETTE.lanternHot;
      ctx.shadowBlur = 18;
      ctx.font = 'bold 38px "Trebuchet MS", sans-serif';
      ctx.fillText('THE SKY IS LIT!', VIEW.width / 2, 168);
      ctx.shadowBlur = 0;
      ctx.font = '18px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('The Sky Admiral is down. Dawn breaks over the valley.', VIEW.width / 2, 202);
    } else {
      ctx.fillStyle = PALETTE.rose;
      ctx.shadowColor = PALETTE.rose;
      ctx.shadowBlur = 18;
      ctx.font = 'bold 38px "Trebuchet MS", sans-serif';
      ctx.fillText('THE LIGHT GOES OUT', VIEW.width / 2, 168);
      ctx.shadowBlur = 0;
      ctx.font = '18px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('Your squadron falls on wave ' + world.wave + '.', VIEW.width / 2, 202);
    }
    const mins = Math.floor(world.runTime / 60);
    const secs = Math.floor(world.runTime % 60).toString().padStart(2, '0');
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`SCORE  ${world.score}`, VIEW.width / 2, 252);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`Waves cleared: ${won ? 5 : Math.max(0, world.wave - 1)}   •   Foes downed: ${world.kills}`, VIEW.width / 2, 284);
    ctx.fillText(`Time: ${mins}:${secs}   •   Best combo: x${world.mult}   •   Best score: ${world.best}`, VIEW.width / 2, 310);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.fillText(won ? 'PRESS R TO FLY AGAIN' : 'PRESS R TO FLY AGAIN', VIEW.width / 2, 366);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText('Enter also restarts.', VIEW.width / 2, 396);
  }
}
