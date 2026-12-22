'use strict';

/* Per-frame rendering: title art, arena layers, characters and screen flashes. */

function drawBossSprite(b) {
  if (!b) return;
  if (b.state === 'vanish') {
    drawVanishSwirl(b);
    return;
  }
  const dead = b.state === 'dead';
  const alpha = dead ? clamp(b.deathTimer / 1.2, 0, 1) : 1;
  ctx.save();
  if (dead) ctx.globalAlpha = alpha * 0.92;
  drawShadow(ctx, b.x + 3, b.y + 10, b.r * 1.12, b.r * 0.62, 0.34);
  drawManagerBody(ctx, b, { scale: dead ? 0.72 + 0.28 * alpha : 1 });
  if (b.flash > 0 && !dead) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(b.flash / 0.1, 0, 1) * 0.28;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 1.05, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  if (b.state === 'stunned') drawStunStars(b);
}

function drawPlayerSprite() {
  const p = player;
  for (const g of game.trails) {
    drawPlayerBody(ctx, {
      x: g.x, y: g.y, facing: g.facing, attackAnim: 0, attackDur: 0.22,
      moving: false, walkTime: 0, animTime: 0, attackHeavy: false
    }, { alpha: (g.life / g.maxLife) * 0.42 });
  }
  drawShadow(ctx, p.x + 2, p.y + 9, 22, 12, 0.34);
  ctx.save();
  if (p.hurtTimer > 0 && Math.floor(game.time * 32) % 2 === 0) ctx.globalAlpha = 0.48;
  drawPlayerBody(ctx, p);
  ctx.restore();
}

function drawFloorLayer() {
  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
  ctx.clip();
  drawDecals();
  drawHazards();
  drawRings();
  drawBlasts();
  drawOvertimeRing();
  drawPickups();
  drawProjectiles();
  ctx.restore();
}

function drawEntities() {
  if (game.boss) drawBossSprite(game.boss);
  drawPlayerSprite();
  drawParticles();
  drawFloaters();
  drawSpeech();
}

function drawScreenFx() {
  if (game.damageFlash > 0) {
    const a = Math.min(0.42, game.damageFlash * 1.2);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
    g.addColorStop(0, 'rgba(255,40,40,0)');
    g.addColorStop(1, `rgba(255,40,40,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (game.otFlash > 0) {
    const a = Math.min(0.3, game.otFlash * 0.9);
    const g = ctx.createRadialGradient(player.x, player.y, 30, player.x, player.y, 340);
    g.addColorStop(0, 'rgba(255,220,120,0)');
    g.addColorStop(0.7, `rgba(255,200,90,${a * 0.4})`);
    g.addColorStop(1, `rgba(255,200,90,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,246,220,${Math.min(0.48, game.flash * 0.7)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function renderTitle() {
  const t = game.titleTime;
  drawBase();
  drawLighting(t);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
  ctx.clip();

  /* Warm spotlight behind the managers */
  let g = ctx.createRadialGradient(795, 385, 20, 795, 385, 300);
  g.addColorStop(0, 'rgba(255,170,70,.17)');
  g.addColorStop(0.55, 'rgba(255,140,50,.055)');
  g.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = g;
  ctx.fillRect(470, 80, 560, 540);

  /* Painted VS on the floor */
  ctx.save();
  ctx.translate(688, 350);
  ctx.rotate(-0.06);
  ctx.font = '900 100px "Barlow Condensed", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(8,12,16,.52)';
  ctx.strokeText('VS', 0, 0);
  ctx.fillStyle = 'rgba(255,178,56,.34)';
  ctx.fillText('VS', 0, 0);
  ctx.restore();

  const lineup = [
    { id: 'cathy', x: 736, y: 284, r: 24, facing: Math.PI, animTime: t, state: 'idle', flash: 0, speechLife: 0, enraged: false },
    { id: 'melanie', x: 878, y: 292, r: 23, facing: Math.PI, animTime: t + 1, state: 'idle', flash: 0, speechLife: 0, enraged: false },
    { id: 'frank', x: 738, y: 422, r: 30, facing: Math.PI, animTime: t, state: 'idle', flash: 0, speechLife: 0, enraged: false },
    { id: 'bigboss', x: 874, y: 444, r: 29, facing: Math.PI, animTime: t, state: 'idle', flash: 0, speechLife: 0, enraged: false },
    { id: 'ivan', x: 808, y: 242, r: 26, facing: Math.PI, animTime: t + 0.5, state: 'idle', flash: 0, speechLife: 0, enraged: false },
    { id: 'rita', x: 942, y: 360, r: 25, facing: Math.PI, animTime: t + 1.5, state: 'idle', flash: 0, speechLife: 0, enraged: false },
    { id: 'marc', x: 808, y: 348, r: 27, facing: Math.PI, animTime: t + 0.8, state: 'idle', flash: 0, speechLife: 0, enraged: false }
  ];
  for (const b of lineup) {
    drawShadow(ctx, b.x + 3, b.y + 10, b.r * 1.1, b.r * 0.6, 0.34);
    drawManagerBody(ctx, b);
  }

  /* Loose papers drifting through the lamp light */
  for (let i = 0; i < 6; i++) {
    const x = 690 + ((i * 83.7) % 260) + Math.sin(t * 0.5 + i * 2) * 14;
    const y = 230 + ((i * 59.3) % 250) + Math.sin(t * 0.7 + i) * 10;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (0.3 + i * 0.07) + i);
    ctx.fillStyle = 'rgba(240,234,220,.24)';
    ctx.fillRect(-6, -4, 12, 8);
    ctx.restore();
  }

  const pp = {
    x: 632, y: 395, r: 17, facing: 0, animTime: t, walkTime: 0,
    moving: false, attackAnim: 0, attackDur: 0.22, attackHeavy: false
  };
  drawShadow(ctx, pp.x + 2, pp.y + 9, 23, 12, 0.36);
  drawPlayerBody(ctx, pp);
  ctx.restore();
}

function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a1017';
  ctx.fillRect(0, 0, W, H);

  if (game.state === 'title') {
    renderTitle();
    return;
  }

  ctx.save();
  if (game.state === 'playing' && game.shake > 0.1) {
    ctx.translate((Math.random() * 2 - 1) * game.shake, (Math.random() * 2 - 1) * game.shake);
  }
  drawBase();
  drawLighting(game.time);
  drawFloorLayer();
  drawEntities();
  ctx.restore();
  drawScreenFx();
}
