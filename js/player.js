'use strict';

/* Player movement, punches, dash, Overtime and damage. */

function inputVector() {
  let ix = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  let iy = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  for (const dir of touchMoves.values()) {
    if (dir === 'left') ix -= 1;
    else if (dir === 'right') ix += 1;
    else if (dir === 'up') iy -= 1;
    else if (dir === 'down') iy += 1;
  }
  const len = Math.hypot(ix, iy);
  if (len > 1) { ix /= len; iy /= len; }
  return { x: ix, y: iy, len: Math.min(1, len) };
}

function resetPlayer() {
  Object.assign(player, {
    x: START.x, y: START.y, r: 17, facing: 0, hp: 100, maxHp: 100, momentum: 0,
    invuln: 0, hurtTimer: 0, dashCd: 0, dashTimer: 0, dashDirX: 1, dashDirY: 0,
    attackCooldown: 0, attackAnim: 0, attackDur: 0.22, attackHeavy: false, punchIndex: 0,
    pendingHit: null, moving: false, walkTime: 0, kbX: 0, kbY: 0, trailTimer: 0,
    otTimer: 0, otProgress: 0, otRadius: 0, otHit: false, animTime: 0
  });
}

function attemptAttack(angle) {
  const p = player;
  if (game.state !== 'playing' || p.dashTimer > 0 || p.attackCooldown > 0) return;
  let aim;
  if (typeof angle === 'number' && Number.isFinite(angle)) {
    aim = angle;
  } else {
    aim = p.facing;
    const b = game.boss;
    if (game.phase === 'fight' && b && b.state !== 'dead' && b.state !== 'vanish') {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      if (Math.hypot(dx, dy) < 168) aim = Math.atan2(dy, dx);
    }
  }
  p.facing = aim;
  p.punchIndex++;
  const heavy = p.punchIndex % 3 === 0;
  p.attackHeavy = heavy;
  const dur = heavy ? 0.27 : 0.22;
  p.attackAnim = dur;
  p.attackDur = dur;
  p.attackCooldown = heavy ? 0.33 : 0.25;
  p.pendingHit = {
    timer: 0.055, angle: aim, heavy,
    range: heavy ? 98 : 86, arc: heavy ? 1.36 : 1.16
  };
  Sound.swing(heavy);
}

function resolvePlayerHit(hit) {
  const p = player;
  const b = game.boss;

  if (game.phase === 'fight' && b && b.state !== 'dead' && b.state !== 'wait' && b.state !== 'vanish') {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const ang = Math.atan2(dy, dx);
    const tol = Math.asin(Math.min(1, b.r / Math.max(d, 1)));
    if (d <= hit.range + b.r && Math.abs(angleDiff(ang, hit.angle)) <= hit.arc + tol * 1.15) {
      const hx = b.x - Math.cos(ang) * b.r * 0.65;
      const hy = b.y - Math.sin(ang) * b.r * 0.65;
      damageBoss(hit.heavy ? 28 : 13, { x: hx, y: hy, angle: ang, heavy: hit.heavy });
    }
  }

  /* Swat flying boxes and memos out of the air. */
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const q = game.projectiles[i];
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.hypot(dx, dy) || 0.001;
    if (d <= hit.range + q.r + 4 && Math.abs(angleDiff(Math.atan2(dy, dx), hit.angle)) < hit.arc + 0.22) {
      breakProjectile(i, true);
      const pts = Math.round(20 * comboMult());
      game.score += pts;
      bumpBest();
      bumpScoreUI();
      p.momentum = Math.min(100, p.momentum + 6);
      addFloater(q.x, q.y - 18, `SWATTED +${pts}`, '#ffe27a', 0.8, 19);
    }
  }
}

function attemptDash() {
  const p = player;
  if (game.state !== 'playing' || p.dashTimer > 0 || p.dashCd > 0) return;
  const v = inputVector();
  let ix = v.x;
  let iy = v.y;
  if (v.len === 0) {
    ix = Math.cos(p.facing);
    iy = Math.sin(p.facing);
  }
  p.dashDirX = ix;
  p.dashDirY = iy;
  p.dashTimer = DASH_TIME;
  p.dashCd = DASH_CD;
  p.invuln = Math.max(p.invuln, 0.24);
  p.pendingHit = null;
  p.attackAnim = 0;
  p.attackCooldown = 0;
  p.trailTimer = 0;
  game.trails.push({ x: p.x, y: p.y, facing: p.facing, life: 0.22, maxLife: 0.22 });
  Sound.dash();
  spawnBurst(p.x, p.y, ['#cfe3ec', '#ffffff'], 5, {
    minSpeed: 20, maxSpeed: 90, minLife: 0.18, maxLife: 0.3, minSize: 2, maxSize: 4, gravity: 0, drag: 2.6, kind: 'dust'
  });
}

function attemptOvertime() {
  const p = player;
  if (game.state !== 'playing' || p.momentum < 100 || p.otTimer > 0 || game.phase !== 'fight') return;
  const b = game.boss;
  if (!b || b.state === 'dead' || b.state === 'vanish') return;
  p.momentum = 0;
  p.otTimer = OT_TIME;
  p.otProgress = 0;
  p.otRadius = 40;
  p.otHit = false;
  p.invuln = Math.max(p.invuln, 0.85);
  p.pendingHit = null;
  p.attackAnim = 0;
  p.attackCooldown = 0;
  game.otFlash = 0.35;
  game.shake = Math.max(game.shake, 12);
  addFloater(p.x, p.y - 52, 'OVERTIME!', '#ffe27a', 1.05, 32);
  spawnBurst(p.x, p.y, ['#ffd447', '#ffb238', '#fff4dd'], 22, {
    minSpeed: 100, maxSpeed: 320, minLife: 0.3, maxLife: 0.65, minSize: 3, maxSize: 6, gravity: 120, kind: ['spark', 'star']
  });
  Sound.overtime();
}

function updateOvertime(dt) {
  const p = player;
  if (p.otTimer <= 0) return;
  p.otTimer -= dt;
  p.otProgress = clamp(1 - p.otTimer / OT_TIME, 0, 1);
  p.otRadius = 40 + easeOut(p.otProgress) * 200;

  if (!p.otHit && p.otProgress >= 0.32) {
    p.otHit = true;
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      const q = game.projectiles[i];
      if (dist(q.x, q.y, p.x, p.y) <= p.otRadius + 20) {
        breakProjectile(i, true);
        addPoints(15);
        addFloater(q.x, q.y - 16, '+15', '#ffe27a', 0.7, 18);
      }
    }
    const b = game.boss;
    if (game.phase === 'fight' && b && b.state !== 'dead' && b.state !== 'vanish' && dist(b.x, b.y, p.x, p.y) <= p.otRadius + b.r) {
      overtimeHit(b);
    }
  }
  if (p.otTimer <= 0) {
    p.otTimer = 0;
    p.otProgress = 0;
    p.otRadius = 0;
  }
}

function overtimeHit(b) {
  const dmg = 48;
  b.hp = Math.max(0, b.hp - dmg);
  b.flash = 0.22;
  game.combo++;
  game.comboTimer = 3.6;
  game.comboBest = Math.max(game.comboBest, game.combo);
  game.hitsLanded++;
  addPoints(Math.round(60 * comboMult()));
  game.hitstop = Math.max(game.hitstop, 0.09);
  game.shake = Math.max(game.shake, 14);
  addFloater(b.x, b.y - b.r - 16, `-${dmg}`, '#ffe27a', 0.95, 30);
  spawnHitParticles(b.x, b.y, Math.atan2(b.y - player.y, b.x - player.x), true, '#ffd447');
  Sound.overtimeHit();
  clearBossAttackState(b);
  if (b.hp <= 0) { killBoss(); return; }
  setStunned(b, b.id === 'bigboss' ? 1.35 : 1.65);
  const a = Math.atan2(b.y - player.y, b.x - player.x);
  b.kbX = (Math.cos(a) * 150) / (b.mass || 1);
  b.kbY = (Math.sin(a) * 150) / (b.mass || 1);
  addFloater(b.x, b.y - b.r - 46, 'STUNNED!', '#bfe9ff', 1.0, 22);
}

function updatePlayer(dt) {
  const p = player;
  p.animTime += dt;
  p.invuln = Math.max(0, p.invuln - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);

  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  updateOvertime(dt);

  if (Math.abs(p.kbX) + Math.abs(p.kbY) > 4) {
    moveCircle(p, p.kbX * dt, p.kbY * dt);
    const damp = Math.exp(-9 * dt);
    p.kbX *= damp;
    p.kbY *= damp;
  } else {
    p.kbX = 0;
    p.kbY = 0;
  }

  p.moving = false;
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    const hit = moveCircle(p, p.dashDirX * DASH_SPEED * dt, p.dashDirY * DASH_SPEED * dt);
    p.trailTimer -= dt;
    if (p.trailTimer <= 0) {
      p.trailTimer = 0.022;
      game.trails.push({ x: p.x, y: p.y, facing: p.facing, life: 0.22, maxLife: 0.22 });
      if (game.trails.length > 12) game.trails.shift();
    }
    if (hit || p.dashTimer <= 0) {
      p.invuln = Math.max(p.invuln, 0.07);
      p.dashTimer = 0;
    }
    return;
  }

  const v = inputVector();
  if (v.len > 0) {
    p.facing = Math.atan2(v.y, v.x);
    p.moving = true;
    p.walkTime += dt * 14;
    moveCircle(p, v.x * PLAYER_SPEED * dt, v.y * PLAYER_SPEED * dt);
  }

  if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  if (p.attackAnim > 0) p.attackAnim = Math.max(0, p.attackAnim - dt);
  if (p.pendingHit) {
    p.pendingHit.timer -= dt;
    if (p.pendingHit.timer <= 0) {
      const h = p.pendingHit;
      p.pendingHit = null;
      resolvePlayerHit(h);
    }
  }

  const keyboardAtk = keys.has('KeyJ') || keys.has('KeyF');
  const wantAtk = keyboardAtk || touchPunchHeld || mouseHeld;
  if (wantAtk && p.attackCooldown <= 0) {
    if (mouseHeld && !keyboardAtk && !touchPunchHeld) {
      attemptAttack(Math.atan2(mousePos.y - p.y, mousePos.x - p.x));
    } else {
      attemptAttack();
    }
  }
}

function separatePlayerBoss() {
  const b = game.boss;
  if (!b || game.phase === 'intro' || b.state === 'dead' || b.state === 'vanish' || b.state === 'charge' || player.dashTimer > 0) return;
  const dx = player.x - b.x;
  const dy = player.y - b.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const overlap = player.r + b.r - 2 - d;
  if (overlap > 0) {
    const nx = dx / d;
    const ny = dy / d;
    moveCircle(player, nx * overlap * 0.7, ny * overlap * 0.7);
    moveCircle(b, -nx * overlap * 0.3, -ny * overlap * 0.3);
  }
}

function hurtPlayer(dmg, sx, sy, knock = 260) {
  const p = player;
  if (game.state !== 'playing' || game.phase !== 'fight' || p.invuln > 0 || p.dashTimer > 0) return false;
  p.hp = Math.max(0, p.hp - dmg);
  p.invuln = 0.78;
  p.hurtTimer = 0.36;
  game.damageTaken += dmg;
  const a = dist(p.x, p.y, sx, sy) < 1 ? Math.random() * TAU : Math.atan2(p.y - sy, p.x - sx);
  p.kbX += Math.cos(a) * knock;
  p.kbY += Math.sin(a) * knock;
  game.combo = 0;
  game.comboTimer = 0;
  game.damageFlash = 0.36;
  game.shake = Math.max(game.shake, 11);
  game.hitstop = Math.max(game.hitstop, 0.055);
  addFloater(p.x, p.y - 32, `-${dmg}`, '#ff8078', 0.9, 25);
  spawnBurst(p.x, p.y, ['#ff5f57', '#ffb238', '#ffffff'], 12, {
    minSpeed: 70, maxSpeed: 260, minLife: 0.25, maxLife: 0.5, minSize: 2.5, maxSize: 5.5, gravity: 220
  });
  Sound.hurt();
  if (p.hp <= 0) {
    endGame(false);
    return true;
  }
  return true;
}
