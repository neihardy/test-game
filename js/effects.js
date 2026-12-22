'use strict';

/* Particles, floating text, dash trails, blast flashes and floor marks. */

function addFloater(x, y, text, color, life = 0.8, size = 20) {
  game.floaters.push({
    x: clamp(x, 76, W - 76), y, text: String(text), color: color || '#fff4dd',
    life, maxLife: life, size
  });
  if (game.floaters.length > 32) game.floaters.shift();
}

function spawnBurst(x, y, colors, count, opts = {}) {
  const minSpeed = opts.minSpeed === undefined ? 60 : opts.minSpeed;
  const maxSpeed = opts.maxSpeed === undefined ? 260 : opts.maxSpeed;
  const minLife = opts.minLife === undefined ? 0.3 : opts.minLife;
  const maxLife = opts.maxLife === undefined ? 0.65 : opts.maxLife;
  const minSize = opts.minSize === undefined ? 3 : opts.minSize;
  const maxSize = opts.maxSize === undefined ? 6 : opts.maxSize;
  for (let i = 0; i < count; i++) {
    const a = opts.angle !== undefined
      ? opts.angle + (Math.random() - 0.5) * (opts.spread === undefined ? 2.2 : opts.spread)
      : Math.random() * TAU;
    const sp = rand(minSpeed, maxSpeed);
    const life = rand(minLife, maxLife);
    const kind = Array.isArray(opts.kind) ? pick(opts.kind) : (opts.kind || 'spark');
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life, maxLife: life, size: rand(minSize, maxSize),
      color: pick(colors), kind, rot: rand(TAU), vr: rand(-9, 9),
      gravity: opts.gravity === undefined ? 260 : opts.gravity,
      drag: opts.drag === undefined ? 2.2 : opts.drag
    });
  }
  if (game.particles.length > 420) game.particles.splice(0, game.particles.length - 420);
}

function spawnHitParticles(x, y, angle, heavy, color) {
  const cols = [color || '#ffd447', '#fff4dd', '#ffd447'];
  spawnBurst(x, y, cols, heavy ? 16 : 9, {
    kind: ['spark', 'star'], angle, spread: heavy ? 2.3 : 1.8,
    minSpeed: 70, maxSpeed: heavy ? 330 : 240,
    minLife: 0.2, maxLife: heavy ? 0.55 : 0.45,
    minSize: 2.5, maxSize: heavy ? 6.5 : 5, gravity: 180
  });
}

function updateFxTimers(dt) {
  game.shake = Math.max(0, game.shake - dt * 42);
  game.flash = Math.max(0, game.flash - dt * 1.5);
  game.damageFlash = Math.max(0, game.damageFlash - dt * 1.7);
  game.otFlash = Math.max(0, game.otFlash - dt * 1.6);
}

function updateParticles(dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life -= dt;
    if (p.life <= 0) { game.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    const damp = Math.exp(-p.drag * dt);
    p.vx *= damp;
    p.vy *= Math.exp(-p.drag * 0.35 * dt);
    p.rot += p.vr * dt;
    if (p.x < 4) { p.x = 4; p.vx = Math.abs(p.vx) * 0.4; }
    if (p.x > W - 4) { p.x = W - 4; p.vx = -Math.abs(p.vx) * 0.4; }
    if (p.y > H - 4) { p.y = H - 4; p.vy = -Math.abs(p.vy) * 0.35; p.vx *= 0.8; }
    if (p.y < 4) { p.y = 4; p.vy = Math.abs(p.vy) * 0.4; }
  }
}

function updateFloaters(dt) {
  for (let i = game.floaters.length - 1; i >= 0; i--) {
    const f = game.floaters[i];
    f.life -= dt;
    f.y -= 38 * dt;
    if (f.life <= 0) game.floaters.splice(i, 1);
  }
}

function updateTrails(dt) {
  for (let i = game.trails.length - 1; i >= 0; i--) {
    game.trails[i].life -= dt;
    if (game.trails[i].life <= 0) game.trails.splice(i, 1);
  }
}

function updateBlasts(dt) {
  for (let i = game.blasts.length - 1; i >= 0; i--) {
    game.blasts[i].life -= dt;
    if (game.blasts[i].life <= 0) game.blasts.splice(i, 1);
  }
}

function updateDecals(dt) {
  for (let i = game.decals.length - 1; i >= 0; i--) {
    game.decals[i].life -= dt;
    if (game.decals[i].life <= 0) game.decals.splice(i, 1);
  }
}

function addBlast(x, y, r, color, life = 0.28) {
  game.blasts.push({ x, y, r, color: color || '#ffb238', life, maxLife: life });
  if (game.blasts.length > 14) game.blasts.shift();
}

function addDecal(x, y, r) {
  game.decals.push({ x, y, r, life: 4.2, maxLife: 4.2 });
  if (game.decals.length > 10) game.decals.shift();
}
