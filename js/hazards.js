'use strict';

/* Movement collision plus all timed threats: circles, lanes, projectiles, shockwaves and coffee. */

function hitsObstacle(x, y, r) {
  for (const o of OBSTACLES) {
    const cx = clamp(x, o.x, o.x + o.w);
    const cy = clamp(y, o.y, o.y + o.h);
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}

function inBounds(x, y, r) {
  return x >= ARENA.left + r && x <= ARENA.right - r && y >= ARENA.top + r && y <= ARENA.bottom - r;
}

function isFreeSpot(x, y, r) {
  return inBounds(x, y, r) && !hitsObstacle(x, y, r + 5);
}

/* Move an entity by (dx, dy). Slides along walls and racks. Returns true when blocked. */
function moveCircle(e, dx, dy) {
  let hit = false;
  const nx = e.x + dx;
  const cx = clamp(nx, ARENA.left + e.r, ARENA.right - e.r);
  if (Math.abs(cx - nx) > 1e-6) hit = true;
  if (!hitsObstacle(cx, e.y, e.r)) e.x = cx;
  else hit = true;
  const ny = e.y + dy;
  const cy = clamp(ny, ARENA.top + e.r, ARENA.bottom - e.r);
  if (Math.abs(cy - ny) > 1e-6) hit = true;
  if (!hitsObstacle(e.x, cy, e.r)) e.y = cy;
  else hit = true;
  return hit;
}

/* ---------- Telegraphed hazards ---------- */
function addHazard(o) {
  game.hazards.push(Object.assign({
    type: 'circle', phase: 'delay', timer: o.delay, total: o.delay, blastDur: 0.28,
    owner: 'boss', color: '#ff5a4a', damage: 14
  }, o));
}

function clearBossHazards(includeBlasts) {
  for (let i = game.hazards.length - 1; i >= 0; i--) {
    const h = game.hazards[i];
    if (h.owner === 'boss' && (h.phase === 'delay' || includeBlasts)) game.hazards.splice(i, 1);
  }
}

function updateHazards(dt) {
  for (let i = game.hazards.length - 1; i >= 0; i--) {
    if (game.state !== 'playing') return;
    const h = game.hazards[i];
    h.timer -= dt;
    if (h.phase === 'delay') {
      if (h.timer <= 0) {
        if (h.type === 'circle') {
          triggerCircleHazard(h);
          h.phase = 'blast';
          h.timer = h.blastDur;
        } else {
          h.phase = 'blast';
          h.timer = 0.16;
        }
      }
    } else {
      h.timer -= dt;
      if (h.timer <= 0) game.hazards.splice(i, 1);
    }
  }
}

function triggerCircleHazard(h) {
  addBlast(h.x, h.y, h.r, h.color, 0.3);
  addDecal(h.x, h.y, h.r * 0.82);
  const paper = h.kind === 'invite' || h.kind === 'review';
  spawnBurst(h.x, h.y, paper ? [h.color, '#ffffff', '#ffd9ec'] : [h.color, '#ffd447', '#fff4dd'], 12, {
    minSpeed: 40, maxSpeed: 210, minLife: 0.25, maxLife: 0.55, minSize: 2.5, maxSize: 6, gravity: 200,
    kind: paper ? ['paper', 'spark'] : 'spark'
  });
  game.shake = Math.max(game.shake, h.kind === 'review' ? 9 : 6);
  Sound.slam(h.kind === 'invite' ? 'invite' : 'slam');
  if (game.phase === 'fight' && dist(player.x, player.y, h.x, h.y) <= h.r - 2) {
    const hurt = hurtPlayer(h.damage, h.x, h.y, 350);
    if (!hurt && player.invuln > 0) addFloater(player.x, player.y - 30, 'DODGED!', '#bfe9ff', 0.55, 19);
  }
}

/* ---------- Boss shockwave rings ---------- */
function spawnShockRing(b, color) {
  const col = color || '#ff5a4a';
  game.rings.push({ x: b.x, y: b.y, r: 74, maxR: 335, speed: 430, thickness: 26, damage: 16, hit: false, age: 0, color: col });
  addBlast(b.x, b.y, 96, col, 0.24);
  addDecal(b.x, b.y, 70);
  game.shake = Math.max(game.shake, 8);
  Sound.slam('shock');
  spawnBurst(b.x, b.y, [col, '#ffd447', '#aebbc4', '#fff4dd'], 18, {
    minSpeed: 100, maxSpeed: 300, minLife: 0.25, maxLife: 0.55, minSize: 3, maxSize: 6.5, gravity: 120, kind: ['spark', 'star']
  });
  if (game.phase === 'fight' && dist(player.x, player.y, b.x, b.y) <= 96) {
    const hurt = hurtPlayer(15, b.x, b.y, 360);
    if (!hurt && player.invuln > 0) addFloater(player.x, player.y - 30, 'DODGED!', '#bfe9ff', 0.55, 19);
  }
}

function updateRings(dt) {
  for (let i = game.rings.length - 1; i >= 0; i--) {
    if (game.state !== 'playing') return;
    const ring = game.rings[i];
    ring.age += dt;
    ring.r += ring.speed * dt;
    const d = dist(player.x, player.y, ring.x, ring.y);
    if (!ring.hit && game.phase === 'fight' && Math.abs(d - ring.r) <= ring.thickness * 0.5 + 8) {
      ring.hit = true;
      const hurt = hurtPlayer(ring.damage, ring.x, ring.y, 380);
      if (!hurt && player.invuln > 0) addFloater(player.x, player.y - 30, 'DODGED!', '#bfe9ff', 0.55, 19);
      if (game.state !== 'playing') return;
    }
    if (ring.r >= ring.maxR) game.rings.splice(i, 1);
  }
}

/* ---------- Flying boxes and memos ---------- */
function updateProjectiles(dt) {
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    if (game.state !== 'playing') return;
    const q = game.projectiles[i];
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.spin += q.spinSpeed * dt;
    q.life -= dt;
    let dead = false;
    if (q.life <= 0 || q.x < ARENA.left + q.r || q.x > ARENA.right - q.r || q.y < ARENA.top + q.r || q.y > ARENA.bottom - q.r || hitsObstacle(q.x, q.y, q.r)) {
      dead = true;
    } else if (game.phase === 'fight' && dist(player.x, player.y, q.x, q.y) <= player.r + q.r - 3) {
      hurtPlayer(q.damage, q.x, q.y, 260);
      dead = true;
      if (game.state !== 'playing') return;
    }
    if (dead) breakProjectile(i, false);
  }
}

function breakProjectile(i, swatted) {
  const q = game.projectiles[i];
  if (!q) return;
  game.projectiles.splice(i, 1);
  if (q.kind === 'box') {
    spawnBurst(q.x, q.y, ['#c68549', '#e7c188', '#8f5528', '#fff4dd'], swatted ? 12 : 8, {
      minSpeed: 40, maxSpeed: swatted ? 220 : 150, minLife: 0.3, maxLife: 0.6, minSize: 3, maxSize: 6, gravity: 260, kind: 'paper'
    });
  } else {
    spawnBurst(q.x, q.y, ['#ffffff', '#ffe7a3', '#ff8bc2', '#9bd7ff'], swatted ? 12 : 8, {
      minSpeed: 40, maxSpeed: swatted ? 220 : 150, minLife: 0.3, maxLife: 0.6, minSize: 3, maxSize: 6, gravity: 120, drag: 2.4, kind: 'paper'
    });
  }
  if (swatted) Sound.boxBreak();
}

/* ---------- Coffee pickups ---------- */
function updatePickups(dt) {
  if (game.phase === 'fight') {
    game.pickupTimer -= dt;
    if (game.pickupTimer <= 0) {
      game.pickupTimer = rand(9, 12);
      if (game.pickups.length < 2) spawnCoffee();
    }
  }
  for (let i = game.pickups.length - 1; i >= 0; i--) {
    if (game.state !== 'playing') return;
    const pk = game.pickups[i];
    pk.age += dt;
    if (dist(player.x, player.y, pk.x, pk.y) <= player.r + pk.r + 2) {
      game.pickups.splice(i, 1);
      collectCoffee(pk);
      continue;
    }
    if (pk.age > pk.life) game.pickups.splice(i, 1);
  }
}

function spawnCoffee() {
  for (let tries = 0; tries < 40; tries++) {
    const x = rand(100, W - 100);
    const y = rand(ARENA.top + 70, ARENA.bottom - 76);
    if (!isFreeSpot(x, y, 22)) continue;
    if (dist(x, y, player.x, player.y) < 115) continue;
    if (game.boss && game.boss.state !== 'dead' && dist(x, y, game.boss.x, game.boss.y) < 105) continue;
    if (game.pickups.some((p) => dist(p.x, p.y, x, y) < 90)) continue;
    game.pickups.push({ x, y, r: 15, age: 0, life: 15 });
    return;
  }
}

function collectCoffee(pk) {
  const before = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + 18);
  const healed = Math.round(player.hp - before);
  addPoints(50);
  game.coffee++;
  addFloater(pk.x, pk.y - 26, healed > 0 ? `COFFEE  +${healed} HP` : 'COFFEE  +50', '#ffe27a', 1.05, 21);
  spawnBurst(pk.x, pk.y, ['#ffe27a', '#ffffff', '#c68549', '#8df2b0'], 10, {
    minSpeed: 30, maxSpeed: 130, minLife: 0.3, maxLife: 0.55, minSize: 2.5, maxSize: 5, gravity: 80
  });
  Sound.coffee();
}
