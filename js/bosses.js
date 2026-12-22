'use strict';

/* Score helpers and all four manager brains. */

function comboMult() {
  return 1 + Math.min(2, Math.floor(game.combo / 6));
}

function bumpScoreUI() {
  if (!ui.scoreVal) return;
  ui.scoreVal.classList.remove('bump');
  void ui.scoreVal.offsetWidth;
  ui.scoreVal.classList.add('bump');
}

function bumpBest() {
  if (game.score > game.best) {
    game.best = game.score;
    saveBest(game.best);
    setText(ui.bestVal, fmt(game.best));
  }
  if (game.score > game.bestAtStart) game.newBest = true;
}

function addPoints(n) {
  game.score += n;
  bumpBest();
  bumpScoreUI();
}

function say(b, text, dur = 1.2) {
  b.speech = text;
  b.speechMax = dur;
  b.speechLife = dur;
}

/* ---------- Round setup ---------- */
function createBoss(index) {
  const cfg = BOSSES[index];
  return Object.assign({}, cfg, {
    x: cfg.spawn.x, y: cfg.spawn.y, hp: cfg.hp, maxHp: cfg.hp, facing: Math.PI,
    state: 'wait', stateTimer: 0, animTime: 0, flash: 0, kbX: 0, kbY: 0,
    cd: 0.35, postCd: null, action: null, attackIndex: 0,
    speech: '', speechLife: 0, speechMax: 1.2,
    strafeDir: Math.random() < 0.5 ? 1 : -1, strafeTimer: 1.5,
    enraged: false, deathTimer: 0, chargeHit: false, chargeTail: 0,
    slamTotal: 0, slamsDone: 0, slamTimer: 0, chargeOpts: null, tossOpts: null
  });
}

function beginRound(index) {
  game.roundIndex = index;
  game.phase = 'intro';
  game.phaseTimer = 1.55;
  game.hazards = [];
  game.projectiles = [];
  game.rings = [];
  game.pickups = [];
  game.blasts = [];
  game.decals = [];
  game.trails = [];

  player.x = START.x;
  player.y = START.y;
  player.facing = 0;
  player.kbX = 0;
  player.kbY = 0;
  player.dashTimer = 0;
  player.pendingHit = null;
  player.attackAnim = 0;
  player.attackCooldown = 0;
  player.otTimer = 0;
  player.otProgress = 0;
  player.otRadius = 0;
  player.otHit = false;
  player.invuln = 0.5;
  player.hurtTimer = 0;

  if (index > 0) {
    const before = player.hp;
    player.hp = Math.min(player.maxHp, player.hp + 28);
    if (player.hp > before) {
      addFloater(player.x, player.y - 44, `+${Math.round(player.hp - before)} HP`, '#7fe08f', 1.1, 22);
      spawnBurst(player.x, player.y, ['#7fe08f', '#d7ffe2'], 10, {
        minSpeed: 30, maxSpeed: 110, minLife: 0.3, maxLife: 0.5, minSize: 2.5, maxSize: 4, gravity: -40
      });
    }
  }

  game.boss = createBoss(index);
  game.pickupTimer = 7.5;
  const cfg = BOSSES[index];
  showBanner({
    kind: '', tag: `MANAGER ${index + 1} OF ${BOSSES.length}  ·  ${cfg.title}`,
    title: `${cfg.name} WANTS A WORD`, sub: `"${cfg.quote}"`, ms: 1450
  });
  Sound.roundStart(index);
  updateHud();
}

function startFight() {
  game.phase = 'fight';
  const b = game.boss;
  if (b && b.state !== 'dead') {
    b.state = 'chase';
    b.cd = 0.35;
  }
  hideBanner();
}

function enterRecover(b, t, postCd) {
  b.state = 'recover';
  b.stateTimer = t;
  b.postCd = postCd === undefined ? 0.3 : postCd;
  b.action = null;
}

function setStunned(b, t) {
  b.state = 'stunned';
  b.stateTimer = t;
  b.postCd = null;
  b.action = null;
  b.kbX = 0;
  b.kbY = 0;
  b.chargeHit = false;
  b.chargeOpts = null;
  b.tossOpts = null;
  b.slamTimer = 0;
  b.speechLife = 0;
}

function clearBossAttackState(b) {
  b.action = null;
  b.slamTimer = 0;
  b.speechLife = 0;
  b.chargeOpts = null;
  b.tossOpts = null;
  b.chargeHit = false;
  clearBossHazards(false);
  game.rings = [];
}

/* ---------- Boss tick ---------- */
function updateBoss(dt) {
  const b = game.boss;
  if (!b) return;
  b.animTime += dt;
  b.flash = Math.max(0, b.flash - dt);
  if (b.speechLife > 0) b.speechLife = Math.max(0, b.speechLife - dt);

  if (Math.abs(b.kbX) + Math.abs(b.kbY) > 2) {
    moveCircle(b, b.kbX * dt, b.kbY * dt);
    const damp = Math.exp(-8 * dt);
    b.kbX *= damp;
    b.kbY *= damp;
  } else {
    b.kbX = 0;
    b.kbY = 0;
  }

  if (b.state === 'dead') {
    b.deathTimer -= dt;
    return;
  }

  const dx = player.x - b.x;
  const dy = player.y - b.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const ang = Math.atan2(dy, dx);

  if (game.phase === 'intro') {
    b.facing = turnToward(b.facing, ang, dt * 3);
    return;
  }

  if (b.state === 'stunned') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      b.state = 'chase';
      b.cd = 0.35;
      b.postCd = null;
      b.action = null;
    }
    return;
  }
  if (b.state === 'recover') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      b.state = 'chase';
      b.cd = b.postCd === null || b.postCd === undefined ? 0.3 : b.postCd;
      b.postCd = null;
      b.action = null;
    }
    return;
  }
  if (b.state === 'charge') {
    updateBossCharge(b, dt);
    return;
  }

  if (b.id === 'cathy') updateCathy(b, dt, d, ang);
  else if (b.id === 'frank') updateFrank(b, dt, d, ang);
  else if (b.id === 'ivan') updateIvan(b, dt, d, ang);
  else if (b.id === 'melanie') updateMelanie(b, dt, dx, dy, d, ang);
  else if (b.id === 'rita') updateRita(b, dt, d, ang);
  else if (b.id === 'marc') updateMarc(b, dt, d, ang);
  else updateBigBoss(b, dt, d, ang);
}

/* ---------- 1. Clipboard Cathy ---------- */
function updateCathy(b, dt, d, ang) {
  if (b.state === 'chase') {
    b.facing = turnToward(b.facing, ang, dt * 8);
    if (d > 104) moveCircle(b, Math.cos(b.facing) * b.speed * dt, Math.sin(b.facing) * b.speed * dt);
    b.cd -= dt;
    if (b.cd <= 0 && d < 140) {
      const two = b.hp < b.maxHp * 0.52;
      b.comboLeft = two ? 2 : 1;
      startCathysSlam(b, two ? 0.55 : 0.62, true);
    }
  } else if (b.state === 'windup') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      if (b.comboLeft > 1) {
        b.comboLeft--;
        startCathysSlam(b, 0.46, false);
      } else {
        b.state = 'recover';
        b.stateTimer = 0.72;
        b.postCd = 0.12;
        b.action = null;
      }
    }
  }
}

function startCathysSlam(b, windup, first) {
  const dx = player.x - b.x;
  const dy = player.y - b.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const step = Math.min(112, d);
  const tx = clamp(b.x + (dx / d) * step, 60, W - 60);
  const ty = clamp(b.y + (dy / d) * step, ARENA.top + 52, ARENA.bottom - 52);
  b.facing = Math.atan2(ty - b.y, tx - b.x);
  b.state = 'windup';
  b.action = 'slam';
  b.stateTimer = windup;
  addHazard({ type: 'circle', kind: 'cathy', x: tx, y: ty, r: 64, damage: 15, delay: windup, color: '#ff9a3c', blastDur: 0.28 });
  if (first) say(b, pick(["Let's touch base.", 'Performance review!', 'My office. Now-ish.']));
  Sound.warnCast();
}

/* ---------- 2. Forklift Frank ---------- */
function updateFrank(b, dt, d, ang) {
  if (b.state === 'chase') {
    b.facing = turnToward(b.facing, ang, dt * 4.5);
    b.cd -= dt;
    const nx = Math.cos(ang);
    const ny = Math.sin(ang);
    let vx = 0;
    let vy = 0;
    const desired = 235;
    if (d > desired + 40) { vx = nx; vy = ny; }
    else if (d < desired - 55) { vx = -nx; vy = -ny; }
    else {
      b.strafeTimer -= dt;
      if (b.strafeTimer <= 0) { b.strafeDir *= -1; b.strafeTimer = rand(1.5, 2.6); }
      vx = -ny * b.strafeDir * 0.55;
      vy = nx * b.strafeDir * 0.55;
    }
    moveCircle(b, vx * b.speed * dt, vy * b.speed * dt);
    if (b.cd <= 0) {
      if (d < 150 || b.attackIndex % 3 === 1) {
        b.attackIndex++;
        startToss(b, {
          windup: 0.55, count: 3, spread: 0.34, speed: 305, r: 15, damage: 12, kind: 'box',
          color: '#ffcf5a', laneWidth: 26, recover: 0.7, postCd: 0.35,
          cries: ['Pallet incoming!', 'Special delivery!']
        });
      } else {
        b.attackIndex++;
        startChargeWindup(b, {
          windup: 0.88, speed: 720, time: 0.85, length: 940, width: 88, damage: 22, crashStun: 1.25,
          postCd: 0.45, color: '#ffb238', cries: ['Beep beep!', 'Coming through!']
        });
      }
    }
  } else if (b.state === 'windup') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      if (b.action === 'charge') beginCharge(b);
      else if (b.action === 'toss') launchToss(b);
      else enterRecover(b, 0.5, 0.3);
    }
  }
}

function startChargeWindup(b, o) {
  const windup = o.windup * (b.enraged ? 0.84 : 1);
  b.state = 'windup';
  b.action = 'charge';
  b.stateTimer = windup;
  b.chargeAngle = Math.atan2(player.y - b.y, player.x - b.x);
  b.facing = b.chargeAngle;
  b.chargeOpts = Object.assign({}, o, { windup, enragedFactor: b.enraged ? 0.86 : 1 });
  addHazard({
    type: 'lane', kind: 'charge', x: b.x, y: b.y, angle: b.chargeAngle,
    length: o.length || 940, width: o.width, delay: windup, color: o.color || '#ffb238'
  });
  say(b, pick(o.cries));
  Sound.warnLane(false);
}

function beginCharge(b) {
  const o = b.chargeOpts;
  if (!o) { enterRecover(b, 0.4, 0.3); return; }
  b.state = 'charge';
  b.action = 'charge';
  b.stateTimer = o.time * (o.enragedFactor || 1);
  b.chargeSpeed = o.speed * (o.enragedFactor || 1);
  b.chargeDamage = o.damage;
  b.chargeCrashStun = o.crashStun;
  b.chargePostCd = o.postCd === undefined ? 0.45 : o.postCd;
  b.chargeHit = false;
  b.chargeTail = 0;
  b.chargeOpts = null;
  Sound.chargeGo();
}

function updateBossCharge(b, dt) {
  const step = b.chargeSpeed * dt;
  const hit = moveCircle(b, Math.cos(b.chargeAngle) * step, Math.sin(b.chargeAngle) * step);
  b.chargeTail -= dt;
  if (b.chargeTail <= 0) {
    b.chargeTail = 0.035;
    const ca = b.chargeAngle;
    game.particles.push({
      x: b.x - Math.cos(ca) * b.r, y: b.y - Math.sin(ca) * b.r + rand(-10, 10),
      vx: -Math.cos(ca) * rand(20, 70) + rand(-25, 25), vy: -Math.sin(ca) * rand(20, 70) + rand(-25, 25),
      life: 0.34, maxLife: 0.34, size: rand(5, 9), color: '#aebbc4', kind: 'dust',
      rot: 0, vr: 0, gravity: 0, drag: 2.2
    });
  }
  const pd = dist(player.x, player.y, b.x, b.y);
  if (!b.chargeHit && pd <= b.r + player.r - 2) {
    b.chargeHit = true;
    const hurt = hurtPlayer(b.chargeDamage, b.x, b.y, 430);
    if (!hurt) addFloater(player.x, player.y - 30, 'DODGED!', '#bfe9ff', 0.55, 19);
    if (game.state !== 'playing') return;
  }
  if (hit) {
    addFloater(b.x, b.y - b.r - 28, 'CRASH!', '#ffe27a', 0.95, 27);
    spawnBurst(b.x, b.y, ['#ffd447', '#fff4dd', '#9aa5ae', '#ff9a3c'], 16, {
      minSpeed: 80, maxSpeed: 320, minLife: 0.25, maxLife: 0.55, minSize: 2.5, maxSize: 6, gravity: 220, kind: ['spark', 'star']
    });
    game.shake = Math.max(game.shake, 13);
    Sound.crash();
    setStunned(b, b.chargeCrashStun);
    return;
  }
  b.stateTimer -= dt;
  if (b.stateTimer <= 0) enterRecover(b, 0.5, b.chargePostCd);
}

function startToss(b, o) {
  const enr = b.enraged ? 1 : 0;
  const windup = o.windup * (enr ? 0.84 : 1);
  const base = Math.atan2(player.y - b.y, player.x - b.x);
  const spread = o.spread * (enr ? 1.14 : 1);
  const count = enr && o.count >= 5 ? o.count + 2 : o.count;
  b.state = 'windup';
  b.action = 'toss';
  b.stateTimer = windup;
  b.facing = base;
  b.tossOpts = {
    count, spread, speed: o.speed, r: o.r, damage: o.damage, kind: o.kind, base,
    recover: o.recover * (enr ? 0.86 : 1), postCd: o.postCd
  };
  for (let i = 0; i < count; i++) {
    const f = count === 1 ? 0 : i / (count - 1) - 0.5;
    addHazard({
      type: 'lane', kind: 'aim', x: b.x, y: b.y, angle: base + f * spread,
      length: 900, width: o.laneWidth || 24, delay: windup, color: o.color || '#ffcf5a'
    });
  }
  say(b, pick(o.cries));
  Sound.warnLane(true);
}

function launchToss(b) {
  const o = b.tossOpts;
  if (!o) { enterRecover(b, 0.5, 0.3); return; }
  for (let i = 0; i < o.count; i++) {
    const f = o.count === 1 ? 0 : i / (o.count - 1) - 0.5;
    const a = o.base + f * o.spread;
    game.projectiles.push({
      x: b.x + Math.cos(a) * (b.r + 10), y: b.y + Math.sin(a) * (b.r + 10), r: o.r,
      vx: Math.cos(a) * o.speed, vy: Math.sin(a) * o.speed, damage: o.damage, kind: o.kind,
      angle: a, spin: Math.random() * TAU, spinSpeed: (Math.random() < 0.5 ? -1 : 1) * rand(4, 8), life: 4.5
    });
  }
  Sound.toss();
  enterRecover(b, o.recover, o.postCd);
}

/* ---------- 3. Inventory Ivan ---------- */
function updateIvan(b, dt, d, ang) {
  if (b.state === 'chase') {
    b.facing = turnToward(b.facing, ang, dt * 6);
    if (d > 120) moveCircle(b, Math.cos(b.facing) * b.speed * dt, Math.sin(b.facing) * b.speed * dt);
    b.cd -= dt;
    if (b.cd <= 0 && d < 430) {
      if (b.attackIndex % 2 === 0) {
        b.attackIndex++;
        startToss(b, {
          windup: 0.58, count: 3, spread: 0.42, speed: 290, r: 15, damage: 12, kind: 'box',
          color: '#6fd6a0', laneWidth: 26, recover: 0.72, postCd: 0.35,
          cries: ['Stock take!', 'These are not on the list!']
        });
      } else {
        startPalletSlam(b);
      }
    }
  } else if (b.state === 'windup') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      if (b.action === 'toss') launchToss(b);
      else enterRecover(b, 0.62, 0.3);
    }
  }
}

function startPalletSlam(b) {
  const weak = b.hp < b.maxHp * 0.5;
  const windup = 0.68 * (weak ? 0.84 : 1);
  const count = weak ? 5 : 4;
  b.attackIndex++;
  b.state = 'windup';
  b.action = 'pallet';
  b.stateTimer = windup;
  b.facing = Math.atan2(player.y - b.y, player.x - b.x);
  const pts = [{ x: player.x, y: player.y }];
  let guard = 0;
  while (pts.length < count && guard++ < 80) {
    const p = openPointNear(player.x, player.y, 74, 190, 14);
    if (pts.some((q) => dist(q.x, q.y, p.x, p.y) < 82)) continue;
    pts.push(p);
  }
  pts.forEach((q, i) => {
    addHazard({
      type: 'circle', kind: 'pallet', x: q.x, y: q.y, r: 56, damage: 15,
      delay: windup + i * 0.1, color: '#6fd6a0', blastDur: 0.28, owner: 'boss'
    });
  });
  say(b, pick(['Pallet drop!', 'Count this!', 'Restock incoming!']));
  Sound.warnCast();
}

/* ---------- 4. Meeting Melanie ---------- */
function updateMelanie(b, dt, dx, dy, d, ang) {
  if (b.state === 'chase') {
    b.facing = turnToward(b.facing, ang, dt * 7);
    b.cd -= dt;
    const nx = dx / d;
    const ny = dy / d;
    const radial = clamp((d - 255) / 85, -1, 1);
    const strafe = b.strafeDir;
    let vx = nx * radial - ny * strafe * 0.9;
    let vy = ny * radial + nx * strafe * 0.9;
    const m = Math.hypot(vx, vy) || 1;
    vx /= m;
    vy /= m;
    const ox = b.x;
    const oy = b.y;
    moveCircle(b, vx * b.speed * dt, vy * b.speed * dt);
    if (dist(ox, oy, b.x, b.y) < b.speed * dt * 0.35) {
      b.strafeDir *= -1;
      b.strafeTimer = 1.5;
      const cx = W / 2 - b.x;
      const cy = (ARENA.top + ARENA.bottom) / 2 - b.y;
      const cm = Math.hypot(cx, cy) || 1;
      moveCircle(b, (cx / cm * 0.85 + ny * strafe * 0.35) * b.speed * dt, (cy / cm * 0.85 - nx * strafe * 0.35) * b.speed * dt);
    }
    b.strafeTimer -= dt;
    if (b.strafeTimer <= 0) { b.strafeDir *= -1; b.strafeTimer = rand(1.5, 2.8); }
    if (b.cd <= 0) {
      if (b.attackIndex % 2 === 0 || d < 120) startInvites(b);
      else startTeleportSlam(b);
    }
  } else if (b.state === 'windup') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) enterRecover(b, 0.8, 0.45);
  } else if (b.state === 'vanish') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) appearTelSlash(b);
  }
}

function openPointNear(cx, cy, minD, maxD, r) {
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * TAU;
    const dd = rand(minD, maxD);
    const x = clamp(cx + Math.cos(a) * dd, 66, W - 66);
    const y = clamp(cy + Math.sin(a) * dd, ARENA.top + 50, ARENA.bottom - 50);
    if (!hitsObstacle(x, y, r)) return { x, y };
  }
  return { x: clamp(cx + rand(-90, 90), 66, W - 66), y: clamp(cy + rand(-90, 90), ARENA.top + 50, ARENA.bottom - 50) };
}

function startInvites(b) {
  const weak = b.hp < b.maxHp * 0.5;
  const dur = 0.82 * (weak ? 0.84 : 1);
  const count = weak ? 6 : 5;
  b.state = 'windup';
  b.action = 'invites';
  b.stateTimer = dur;
  b.facing = Math.atan2(player.y - b.y, player.x - b.x);
  b.attackIndex++;
  const pts = [{ x: player.x, y: player.y }];
  let guard = 0;
  while (pts.length < count && guard++ < 80) {
    const p = openPointNear(player.x, player.y, 68, 180, 14);
    if (pts.some((q) => dist(q.x, q.y, p.x, p.y) < 76)) continue;
    pts.push(p);
  }
  pts.forEach((q, i) => {
    addHazard({
      type: 'circle', kind: 'invite', x: q.x, y: q.y, r: 47, damage: 14,
      delay: dur + i * 0.12, color: '#ff6bb5', blastDur: 0.28, owner: 'boss'
    });
  });
  say(b, pick(['Quick sync!', "Let's circle back.", 'Calendar invite!']));
  Sound.warnCast();
}

function poofAt(x, y, color) {
  spawnBurst(x, y, [color, '#ffffff', '#2a1a3a'], 14, {
    minSpeed: 40, maxSpeed: 170, minLife: 0.3, maxLife: 0.6, minSize: 3, maxSize: 7, gravity: -40, drag: 2.6, kind: ['star', 'dust']
  });
  addBlast(x, y, 36, color, 0.28);
}

function startTeleportSlam(b) {
  b.attackIndex++;
  b.state = 'vanish';
  b.action = 'vanish';
  b.stateTimer = 0.36;
  b.speechLife = 0;
  b.kbX = 0;
  b.kbY = 0;
  poofAt(b.x, b.y, '#b06cff');
  Sound.vanish();
}

function findVanishPoint(b) {
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * TAU;
    const dd = rand(142, 188);
    const x = clamp(player.x + Math.cos(a) * dd, ARENA.left + 42, ARENA.right - 42);
    const y = clamp(player.y + Math.sin(a) * dd, ARENA.top + 44, ARENA.bottom - 44);
    if (isFreeSpot(x, y, 30) && dist(x, y, player.x, player.y) > 116) return { x, y };
  }
  for (let i = 0; i < 40; i++) {
    const x = rand(ARENA.left + 46, ARENA.right - 46);
    const y = rand(ARENA.top + 46, ARENA.bottom - 46);
    if (isFreeSpot(x, y, 30) && dist(x, y, player.x, player.y) > 130) return { x, y };
  }
  return isFreeSpot(b.x, b.y, 30) ? { x: b.x, y: b.y } : { x: START.x + 100, y: START.y };
}

function appearTelSlash(b) {
  const pt = findVanishPoint(b);
  b.x = pt.x;
  b.y = pt.y;
  b.facing = Math.atan2(player.y - b.y, player.x - b.x);
  poofAt(b.x, b.y, '#b06cff');
  Sound.teleport();
  const windup = 0.62 * (b.hp < b.maxHp * 0.5 ? 0.88 : 1);
  const tx = clamp(b.x + Math.cos(b.facing) * 76, 58, W - 58);
  const ty = clamp(b.y + Math.sin(b.facing) * 76, ARENA.top + 46, ARENA.bottom - 46);
  b.state = 'windup';
  b.action = 'review';
  b.stateTimer = windup;
  addHazard({
    type: 'circle', kind: 'review', x: tx, y: ty, r: 96, damage: 18, delay: windup,
    color: '#ff6bb5', blastDur: 0.3, owner: 'boss'
  });
  say(b, pick(["Let's review.", 'My turn to talk.']));
  Sound.warnCast();
}

/* ---------- 5. Loss Prevention Rita ---------- */
function updateRita(b, dt, d, ang) {
  if (b.state === 'chase') {
    b.facing = turnToward(b.facing, ang, dt * 6);
    b.cd -= dt;
    if (d > 160) moveCircle(b, Math.cos(b.facing) * b.speed * dt, Math.sin(b.facing) * b.speed * dt);
    else if (d < 90) moveCircle(b, -Math.cos(ang) * b.speed * 0.7 * dt, -Math.sin(ang) * b.speed * 0.7 * dt);
    if (b.cd <= 0) {
      if (b.attackIndex % 2 === 0) startRitaSlam(b);
      else {
        b.attackIndex++;
        startChargeWindup(b, {
          windup: 0.8, speed: 700, time: 0.78, length: 960, width: 92, damage: 21, crashStun: 1.2,
          postCd: 0.4, color: '#6fb9ff', cries: ['Spot check!', 'Stop right there!']
        });
      }
    }
  } else if (b.state === 'windup') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      if (b.action === 'charge') beginCharge(b);
      else if (b.action === 'slam') {
        b.state = 'attack';
        b.action = 'slam';
        b.slamsDone = 0;
        b.slamTimer = 0.05;
      } else enterRecover(b, 0.5, 0.3);
    }
  } else if (b.state === 'attack' && b.action === 'slam') {
    b.slamTimer -= dt;
    if (b.slamTimer <= 0 && b.slamsDone < b.slamTotal) {
      spawnShockRing(b);
      b.slamsDone++;
      if (b.slamsDone >= b.slamTotal) {
        b.state = 'recover';
        b.stateTimer = 0.82;
        b.postCd = 0.35;
        b.action = null;
      } else {
        b.slamTimer = 0.52;
      }
    }
  } else if (b.state === 'attack') {
    enterRecover(b, 0.55, 0.3);
  }
}

function startRitaSlam(b) {
  const weak = b.hp < b.maxHp * 0.5;
  const windup = 0.7 * (weak ? 0.84 : 1);
  b.attackIndex++;
  b.state = 'windup';
  b.action = 'slam';
  b.stateTimer = windup;
  b.facing = Math.atan2(player.y - b.y, player.x - b.x);
  b.slamTotal = weak ? 3 : 2;
  b.slamsDone = 0;
  b.slamTimer = 0;
  say(b, pick(['Receipt check!', 'Please empty your pockets.', 'Alarm sweep!']));
  Sound.warnSlam();
}

/* ---------- 6. Pulsating Vain (Marc) ---------- */
function updateMarc(b, dt, d, ang) {
  if (!b.enraged && b.hp <= b.maxHp * 0.45) {
    b.enraged = true;
    say(b, pick(['LOOK AT ME!', 'Stop ignoring me!']), 1.9);
    addFloater(b.x, b.y - b.r - 34, 'PRIMADONNA MODE!', '#ff5fa8', 1.3, 26);
    spawnBurst(b.x, b.y, ['#ff5fa8', '#ffd447', '#ffffff'], 22, {
      minSpeed: 60, maxSpeed: 260, minLife: 0.3, maxLife: 0.65, minSize: 3, maxSize: 6.5, gravity: 160, kind: ['spark', 'star']
    });
    game.shake = Math.max(game.shake, 10);
    Sound.roar();
  }

  if (b.state === 'chase') {
    b.facing = turnToward(b.facing, ang, dt * 6);
    b.cd -= dt;
    if (d > 130) moveCircle(b, Math.cos(b.facing) * b.speed * dt, Math.sin(b.facing) * b.speed * dt);
    if (b.cd <= 0) {
      if (b.attackIndex % 2 === 0) startMarcPulse(b);
      else startVanityPose(b);
    }
  } else if (b.state === 'windup') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      if (b.action === 'slam') {
        b.state = 'attack';
        b.action = 'slam';
        b.slamsDone = 0;
        b.slamTimer = 0.05;
      } else {
        enterRecover(b, 0.62, 0.32);
      }
    }
  } else if (b.state === 'attack' && b.action === 'slam') {
    b.slamTimer -= dt;
    if (b.slamTimer <= 0 && b.slamsDone < b.slamTotal) {
      spawnShockRing(b, '#ff5fa8');
      b.slamsDone++;
      if (b.slamsDone >= b.slamTotal) {
        b.state = 'recover';
        b.stateTimer = b.enraged ? 0.72 : 0.84;
        b.postCd = 0.3;
        b.action = null;
      } else {
        b.slamTimer = 0.5 * (b.enraged ? 0.8 : 1);
      }
    }
  } else if (b.state === 'attack') {
    enterRecover(b, 0.55, 0.32);
  }
}

function startMarcPulse(b) {
  const windup = 0.62 * (b.enraged ? 0.82 : 1);
  b.attackIndex++;
  b.state = 'windup';
  b.action = 'slam';
  b.stateTimer = windup;
  b.facing = Math.atan2(player.y - b.y, player.x - b.x);
  b.slamTotal = b.enraged ? 3 : 2;
  b.slamsDone = 0;
  b.slamTimer = 0;
  say(b, pick(['Feel the pulse!', 'Behold the glow!', 'Pulse check!']));
  Sound.warnSlam();
}

function startVanityPose(b) {
  const weak = b.hp < b.maxHp * 0.5;
  const windup = 0.68 * (weak ? 0.84 : 1);
  const count = weak ? 5 : 4;
  b.attackIndex++;
  b.state = 'windup';
  b.action = 'pose';
  b.stateTimer = windup;
  b.facing = Math.atan2(player.y - b.y, player.x - b.x);
  const pts = [{ x: player.x, y: player.y }];
  let guard = 0;
  while (pts.length < count && guard++ < 80) {
    const p = openPointNear(player.x, player.y, 72, 186, 14);
    if (pts.some((q) => dist(q.x, q.y, p.x, p.y) < 80)) continue;
    pts.push(p);
  }
  pts.forEach((q, i) => {
    addHazard({
      type: 'circle', kind: 'pose', x: q.x, y: q.y, r: 54, damage: 14,
      delay: windup + i * 0.1, color: '#ff5fa8', blastDur: 0.28, owner: 'boss'
    });
  });
  say(b, pick(['This is my good side.', 'No photos. Just pain.', 'Rate my pose!']));
  Sound.warnCast();
}

/* ---------- 7. The Big Boss ---------- */
function updateBigBoss(b, dt, d, ang) {
  if (!b.enraged && b.hp <= b.maxHp * 0.45) {
    b.enraged = true;
    say(b, pick(['Performance mode!', 'No more Mr. Nice Boss!']), 1.9);
    addFloater(b.x, b.y - b.r - 34, 'PERFORMANCE MODE!', '#ff6257', 1.3, 26);
    spawnBurst(b.x, b.y, ['#ff5a4a', '#ffb238', '#fff4dd'], 22, {
      minSpeed: 60, maxSpeed: 260, minLife: 0.3, maxLife: 0.65, minSize: 3, maxSize: 6.5, gravity: 160, kind: ['spark', 'star']
    });
    game.shake = Math.max(game.shake, 10);
    Sound.roar();
  }

  if (b.state === 'chase') {
    b.facing = turnToward(b.facing, ang, dt * 5.2);
    b.cd -= dt;
    if (d > 150) moveCircle(b, Math.cos(b.facing) * b.speed * dt, Math.sin(b.facing) * b.speed * dt);
    if (b.cd <= 0) {
      const act = ['charge', 'slam', 'storm'][b.attackIndex % 3];
      b.attackIndex++;
      if (act === 'charge') {
        startChargeWindup(b, {
          windup: 0.68, speed: 680, time: 0.82, length: 970, width: 98, damage: 24, crashStun: 1.05,
          postCd: 0.28, color: '#ff6a4d', cries: ['Out of my way!', "You're fired!"]
        });
      } else if (act === 'slam') {
        startBossSlam(b);
      } else {
        startToss(b, {
          windup: 0.56, count: 5, spread: 0.68, speed: 340, r: 14, damage: 13, kind: 'memo',
          color: '#ffcf5a', laneWidth: 26, recover: 0.72, postCd: 0.28, cries: ['Synergy!', 'Take these memos!']
        });
      }
    }
  } else if (b.state === 'windup') {
    b.stateTimer -= dt;
    if (b.stateTimer <= 0) {
      if (b.action === 'slam') {
        b.state = 'attack';
        b.action = 'slam';
        b.slamsDone = 0;
        b.slamTimer = 0.05;
      } else if (b.action === 'charge') beginCharge(b);
      else if (b.action === 'toss') launchToss(b);
      else enterRecover(b, 0.5, 0.3);
    }
  } else if (b.state === 'attack' && b.action === 'slam') {
    b.slamTimer -= dt;
    if (b.slamTimer <= 0 && b.slamsDone < b.slamTotal) {
      spawnShockRing(b);
      b.slamsDone++;
      if (b.slamsDone >= b.slamTotal) {
        b.state = 'recover';
        b.stateTimer = b.enraged ? 0.72 : 0.86;
        b.postCd = 0.3;
        b.action = null;
      } else {
        b.slamTimer = 0.5 * (b.enraged ? 0.82 : 1);
      }
    }
  } else if (b.state === 'attack') {
    enterRecover(b, 0.6, 0.3);
  }
}

function startBossSlam(b) {
  const windup = 0.72 * (b.enraged ? 0.82 : 1);
  b.state = 'windup';
  b.action = 'slam';
  b.stateTimer = windup;
  b.facing = Math.atan2(player.y - b.y, player.x - b.x);
  b.slamTotal = b.enraged ? 4 : 3;
  b.slamsDone = 0;
  b.slamTimer = 0;
  say(b, pick(['My office. Now.', 'Kneel before the org chart!', 'I called this meeting.']));
  Sound.warnSlam();
}

/* ---------- Damage and defeat ---------- */
function damageBoss(base, meta) {
  const b = game.boss;
  if (!b || game.phase !== 'fight' || b.state === 'dead' || b.state === 'wait' || b.state === 'vanish') return;
  const stunned = b.state === 'stunned';
  const dmg = base + (stunned ? Math.round(base * 0.35) : 0);
  b.hp = Math.max(0, b.hp - dmg);
  b.flash = 0.1;
  game.combo++;
  game.comboTimer = 3.3;
  game.comboBest = Math.max(game.comboBest, game.combo);
  game.hitsLanded++;
  const pts = Math.round((meta.heavy ? 25 : 10) * (stunned ? 1.5 : 1) * comboMult());
  game.score += pts;
  bumpBest();
  bumpScoreUI();
  player.momentum = Math.min(100, player.momentum + (meta.heavy ? 16 : 8));
  const invMass = 1 / (b.mass || 1);
  b.kbX += Math.cos(meta.angle) * (meta.heavy ? 185 : 75) * invMass;
  b.kbY += Math.sin(meta.angle) * (meta.heavy ? 185 : 75) * invMass;
  game.hitstop = Math.max(game.hitstop, meta.heavy ? 0.07 : 0.035);
  game.shake = Math.max(game.shake, meta.heavy ? 8 : 4);
  addFloater(b.x + rand(-10, 10), b.y - b.r - 16 + rand(-4, 4), `${stunned ? 'CRIT ' : ''}-${dmg}`, meta.heavy ? '#ffe27a' : '#fff4dd', 0.78, meta.heavy ? 27 : 21);
  spawnHitParticles(meta.x, meta.y, meta.angle, meta.heavy, b.accent);
  Sound.hit(meta.heavy, stunned);
  if (b.hp <= 0) killBoss();
}

function killBoss() {
  const b = game.boss;
  if (!b || b.state === 'dead') return;
  b.state = 'dead';
  b.hp = 0;
  b.deathTimer = 1.2;
  b.speechLife = 0;
  b.kbX = 0;
  b.kbY = 0;
  clearBossHazards(true);
  game.rings = [];
  for (const q of game.projectiles) {
    spawnBurst(q.x, q.y, q.kind === 'box' ? ['#c68549', '#e7c188', '#fff4dd'] : ['#ffffff', '#ffd447', '#ff8bc2'], 5, {
      minSpeed: 30, maxSpeed: 140, minLife: 0.25, maxLife: 0.5, minSize: 2.5, maxSize: 5, gravity: 160, kind: 'paper'
    });
  }
  game.projectiles = [];
  game.phase = 'cleared';
  game.phaseTimer = 2.4;
  game.managersDown++;
  addPoints(b.bonus);
  game.hitstop = Math.max(game.hitstop, 0.12);
  game.shake = Math.max(game.shake, 17);
  game.flash = 0.38;
  game.otFlash = Math.max(game.otFlash, 0.15);
  player.invuln = Math.max(player.invuln, 1.4);
  spawnBurst(b.x, b.y, [b.accent, '#fff4dd', '#ffd447', '#ff8bc2', '#8be0ff'], 22, {
    minSpeed: 80, maxSpeed: 340, minLife: 0.45, maxLife: 0.95, minSize: 3, maxSize: 7, gravity: 260, kind: ['star', 'spark']
  });
  spawnBurst(b.x, b.y, ['#ffffff', '#f3ead8', '#ffd447', '#b8c3ca'], 26, {
    minSpeed: 50, maxSpeed: 270, minLife: 0.7, maxLife: 1.5, minSize: 4, maxSize: 7, gravity: 150, drag: 1.6, kind: 'paper'
  });
  spawnBurst(b.x, b.y, ['#aebbc4', '#858f98'], 10, {
    minSpeed: 20, maxSpeed: 100, minLife: 0.5, maxLife: 0.9, minSize: 8, maxSize: 16, gravity: -30, drag: 2.5, kind: 'dust'
  });
  Sound.managerDown();
  const next = game.roundIndex + 1 < BOSSES.length ? BOSSES[game.roundIndex + 1] : null;
  showBanner({
    kind: next ? 'down' : 'final',
    tag: 'MANAGER DOWN',
    title: `${b.name} IS OUT!`,
    sub: next ? `+${b.bonus} BONUS  ·  NEXT: ${next.name.toUpperCase()}` : `+${b.bonus} BONUS  ·  CORNER OFFICE UNLOCKED`,
    ms: 2200
  });
  updateHud();
}
