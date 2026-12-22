'use strict';

/* HUD, menus, keyboard/touch input and the main loop. */

const hudCache = { bossPct: null, hpPct: null, otPct: null };

function setText(el, val) {
  if (!el) return;
  const s = String(val);
  if (el.textContent !== s) el.textContent = s;
}

function setClass(el, cls, on) {
  if (el && el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on);
}

function updateHud() {
  setText(ui.scoreVal, fmt(game.score));
  setText(ui.bestVal, fmt(game.best));

  if (!game.boss) {
    setText(ui.bossRound, 'NIGHT SHIFT · AISLE 9');
    setText(ui.bossTitle, '6 MANAGERS AWAIT');
    setText(ui.bossName, 'Ready to clock in?');
    setText(ui.bossHpText, '');
    if (hudCache.bossPct !== 100) {
      hudCache.bossPct = 100;
      ui.bossBarFill.style.width = '100%';
      ui.bossBar.setAttribute('aria-valuenow', '100');
    }
    setClass(ui.bossBar, 'low', false);
  } else {
    const b = game.boss;
    const hpPct = clamp((b.hp / b.maxHp) * 100, 0, 100);
    setText(ui.bossRound, `MANAGER ${game.roundIndex + 1} OF ${BOSSES.length}`);
    setText(ui.bossTitle, b.title);
    setText(ui.bossName, b.name);
    setText(ui.bossHpText, `${Math.max(0, Math.ceil(b.hp))} / ${b.maxHp}`);
    if (hudCache.bossPct === null || Math.abs(hudCache.bossPct - hpPct) > 0.05) {
      hudCache.bossPct = hpPct;
      ui.bossBarFill.style.width = hpPct.toFixed(1) + '%';
      ui.bossBar.setAttribute('aria-valuenow', String(Math.round(hpPct)));
    }
    setClass(ui.bossBar, 'low', hpPct <= 30 && b.hp > 0);
  }

  const mult = comboMult();
  const comboActive = game.combo >= 1;
  setText(ui.comboMult, 'x' + mult);
  setText(ui.comboLabel, comboActive ? `COMBO ${game.combo}` : 'NO COMBO');
  setClass(ui.comboBox, 'active', comboActive);
  setClass(ui.comboBox, 'hot', comboActive && mult >= 2);

  const hpPct = clamp((player.hp / player.maxHp) * 100, 0, 100);
  setText(ui.hpVal, String(Math.ceil(player.hp)));
  if (hudCache.hpPct === null || Math.abs(hudCache.hpPct - hpPct) > 0.05) {
    hudCache.hpPct = hpPct;
    ui.hpFill.style.width = hpPct.toFixed(1) + '%';
  }
  setClass(ui.playerHud, 'danger', player.hp <= 30 && player.hp > 0);

  const ot = clamp(player.momentum, 0, 100);
  const otReady = ot >= 100 && player.otTimer <= 0;
  if (hudCache.otPct === null || Math.abs(hudCache.otPct - ot) > 0.05) {
    hudCache.otPct = ot;
    ui.otFill.style.width = ot.toFixed(1) + '%';
  }
  setText(ui.otVal, otReady ? 'READY' : `${Math.floor(ot)}%`);
  setClass(ui.playerHud, 'ready', otReady);
  setClass(ui.otHint, 'ready', otReady);
  setClass(ui.tOvertime, 'ready', otReady);

  const dashCooling = player.dashCd > 0.05 || player.dashTimer > 0;
  setClass(ui.dashHint, 'cooling', dashCooling);
  setClass(ui.tDash, 'cooling', dashCooling);
}

/* ---------- Versus banner ---------- */
function showBanner({ tag, title, sub, ms = 1400, kind = '' }) {
  clearTimeout(game.bannerTimer);
  clearTimeout(game.bannerHideTimer);
  ui.banner.className = 'vs-banner' + (kind ? ' ' + kind : '');
  ui.bannerTag.textContent = tag || '';
  ui.bannerTitle.textContent = title || '';
  ui.bannerSub.textContent = sub || '';
  ui.bannerSub.style.display = sub ? '' : 'none';
  void ui.banner.offsetWidth;
  ui.banner.classList.add('show');
  game.bannerTimer = setTimeout(() => {
    ui.banner.classList.remove('show');
    ui.banner.classList.add('hide');
    game.bannerHideTimer = setTimeout(() => {
      ui.banner.className = 'vs-banner' + (kind ? ' ' + kind : '');
    }, 215);
  }, Math.max(350, ms));
}

function hideBanner() {
  clearTimeout(game.bannerTimer);
  clearTimeout(game.bannerHideTimer);
  game.bannerTimer = null;
  game.bannerHideTimer = null;
  ui.banner.className = 'vs-banner';
}

/* ---------- Overlays and flow ---------- */
function hideOverlays() {
  for (const o of [ui.titleOverlay, ui.pauseOverlay, ui.gameoverOverlay, ui.victoryOverlay]) o.hidden = true;
}

function focusGame() {
  try { canvas.focus({ preventScroll: true }); } catch (err) { canvas.focus(); }
}

function setPauseButton(paused) {
  setClass(ui.pauseBtn, 'is-paused', paused);
  ui.pauseBtn.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
  ui.pauseBtn.title = paused ? 'Resume (P)' : 'Pause (P)';
}

function clearHeldInput() {
  keys.clear();
  touchMoves.clear();
  touchPunchHeld = false;
  mouseHeld = false;
  canvasPointerId = null;
  document.querySelectorAll('.tbtn.pressed').forEach((b) => b.classList.remove('pressed'));
}

function resetPickupTimer() {
  game.pickupTimer = 7.5;
}

function startGame() {
  Sound.init();
  Sound.ui();
  hideOverlays();
  hideBanner();
  ui.stage.classList.remove('is-title');
  clearHeldInput();
  resetPlayer();
  Object.assign(game, {
    state: 'playing', time: 0, score: 0, bestAtStart: game.best, newBest: false,
    roundIndex: 0, boss: null, phase: 'intro', phaseTimer: 0,
    hazards: [], projectiles: [], rings: [], blasts: [], decals: [], particles: [], floaters: [], pickups: [], trails: [],
    combo: 0, comboTimer: 0, comboBest: 0, hitsLanded: 0, managersDown: 0, coffee: 0, damageTaken: 0,
    shake: 0, hitstop: 0, flash: 0, damageFlash: 0, otFlash: 0
  });
  resetPickupTimer();
  hudCache.bossPct = null;
  hudCache.hpPct = null;
  hudCache.otPct = null;
  setPauseButton(false);
  beginRound(0);
  updateHud();
  focusGame();
}

function pauseGame() {
  if (game.state !== 'playing') return;
  game.state = 'paused';
  clearHeldInput();
  ui.pauseOverlay.hidden = false;
  setPauseButton(true);
  setTimeout(() => {
    if (game.state === 'paused') {
      try { ui.resumeBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }, 30);
}

function resumeGame() {
  if (game.state !== 'paused') return;
  game.state = 'playing';
  ui.pauseOverlay.hidden = true;
  setPauseButton(false);
  focusGame();
}

function endGame(win) {
  if (game.state !== 'playing') return;
  game.state = win ? 'victory' : 'gameover';
  clearHeldInput();
  hideBanner();
  hideOverlays();
  bumpBest();
  const nb = game.newBest && game.score > 0;
  setPauseButton(false);

  if (win) {
    const grade = game.score >= 10500 ? 'S' : game.score >= 7500 ? 'A' : game.score >= 5000 ? 'B' : 'C';
    const texts = {
      S: 'Legendary shift. They are naming a forklift after you.',
      A: 'Corner-office material. Clean work.',
      B: 'Solid shift. The managers felt that.',
      C: 'You survived. That counts for payroll.'
    };
    ui.vicGrade.textContent = grade;
    ui.vicGradeText.textContent = texts[grade];
    ui.vicScore.textContent = fmt(game.score);
    ui.vicNewBest.hidden = !nb;
    ui.vicCombo.textContent = String(game.comboBest);
    ui.vicTime.textContent = fmtTime(game.time);
    ui.vicBest.textContent = fmt(game.best);
    ui.victoryOverlay.hidden = false;
    Sound.victory();
    setTimeout(() => {
      if (game.state === 'victory') {
        try { ui.playAgainBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      }
    }, 380);
  } else {
    ui.goScore.textContent = fmt(game.score);
    ui.goManagers.textContent = `${game.managersDown} / ${BOSSES.length}`;
    ui.goCombo.textContent = String(game.comboBest);
    ui.goBest.textContent = fmt(game.best);
    ui.goNewBest.hidden = !nb;
    ui.gameoverOverlay.hidden = false;
    Sound.gameover();
    setTimeout(() => {
      if (game.state === 'gameover') {
        try { ui.retryBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      }
    }, 360);
  }
  updateHud();
}

function syncSoundButton() {
  setClass(ui.soundBtn, 'is-muted', !Sound.enabled);
  ui.soundBtn.setAttribute('aria-label', Sound.enabled ? 'Turn sound off' : 'Turn sound on');
}

function toggleSound() {
  Sound.init();
  Sound.setEnabled(!Sound.enabled);
  saveMuted(!Sound.enabled);
  syncSoundButton();
  if (Sound.enabled) Sound.ui();
}

/* ---------- Simulation tick ---------- */
function update(dt) {
  if (game.state !== 'playing') return;
  game.time += dt;
  updateFxTimers(dt);

  if (game.phase === 'intro') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) startFight();
  }

  updatePlayer(dt);
  if (game.state !== 'playing') {
    updateParticles(dt);
    updateFloaters(dt);
    updateHud();
    return;
  }

  updateBoss(dt);
  updateHazards(dt);
  if (game.state !== 'playing') {
    updateParticles(dt);
    updateFloaters(dt);
    updateHud();
    return;
  }

  updateProjectiles(dt);
  if (game.state !== 'playing') {
    updateParticles(dt);
    updateFloaters(dt);
    updateHud();
    return;
  }

  updateRings(dt);
  if (game.state !== 'playing') {
    updateParticles(dt);
    updateFloaters(dt);
    updateHud();
    return;
  }

  separatePlayerBoss();
  updatePickups(dt);
  if (game.state !== 'playing') {
    updateParticles(dt);
    updateFloaters(dt);
    updateHud();
    return;
  }

  updateParticles(dt);
  updateFloaters(dt);
  updateTrails(dt);
  updateBlasts(dt);
  updateDecals(dt);

  if (game.phase === 'cleared') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) {
      if (game.roundIndex >= BOSSES.length - 1) endGame(true);
      else beginRound(game.roundIndex + 1);
    }
  }
  updateHud();
}

let lastTs = 0;
function frame(ts) {
  if (!lastTs) lastTs = ts;
  let dt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  if (dt > 0.05) dt = 0.05;

  if (game.state === 'playing') {
    if (game.hitstop > 0) {
      game.hitstop = Math.max(0, game.hitstop - dt);
      updateFxTimers(dt);
      updateParticles(dt);
      updateFloaters(dt);
      updateTrails(dt);
      updateBlasts(dt);
      updateHud();
    } else {
      update(dt);
    }
  } else if (game.state === 'title') {
    game.titleTime += dt;
  } else if (game.state === 'gameover' || game.state === 'victory') {
    updateFxTimers(dt);
    updateParticles(dt);
    updateFloaters(dt);
    updateTrails(dt);
    updateBlasts(dt);
    updateDecals(dt);
    updateHud();
  }

  render();
  requestAnimationFrame(frame);
}

/* ---------- Input ---------- */
const BLOCK_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'KeyJ', 'KeyF', 'KeyQ', 'KeyE', 'KeyK', 'ShiftLeft', 'ShiftRight'
]);

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}

function onKeyDown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const code = e.code;

  if (game.state === 'title') {
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') {
      e.preventDefault();
      startGame();
    }
    return;
  }
  if (game.state === 'paused') {
    if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      resumeGame();
    }
    return;
  }
  if (game.state === 'gameover' || game.state === 'victory') {
    const active = document.activeElement;
    if ((code === 'Enter' || code === 'NumpadEnter') && !(active && active.tagName === 'BUTTON')) {
      e.preventDefault();
      startGame();
    }
    return;
  }
  if (game.state !== 'playing') return;

  if (BLOCK_KEYS.has(code)) e.preventDefault();
  if (e.repeat) return;

  if (code === 'Escape' || code === 'KeyP') {
    e.preventDefault();
    pauseGame();
    return;
  }
  if (code === 'KeyJ' || code === 'KeyF') {
    keys.add(code);
    attemptAttack();
    return;
  }
  if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') {
    keys.add(code);
    attemptDash();
    return;
  }
  if (code === 'KeyQ' || code === 'KeyE') {
    keys.add(code);
    attemptOvertime();
    return;
  }
  keys.add(code);
}

function onKeyUp(e) {
  keys.delete(e.code);
}

function bindEvents() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    clearHeldInput();
    if (game.state === 'playing') pauseGame();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearHeldInput();
      if (game.state === 'playing') pauseGame();
    }
  });

  ui.startBtn.addEventListener('click', () => startGame());
  ui.resumeBtn.addEventListener('click', () => resumeGame());
  ui.restartBtn.addEventListener('click', () => startGame());
  ui.retryBtn.addEventListener('click', () => startGame());
  ui.playAgainBtn.addEventListener('click', () => startGame());
  ui.pauseBtn.addEventListener('click', () => {
    Sound.init();
    if (game.state === 'playing') pauseGame();
    else if (game.state === 'paused') resumeGame();
  });
  ui.soundBtn.addEventListener('click', toggleSound);

  /* Mouse or pen on the arena punches toward the pointer. */
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (game.state !== 'playing') return;
    e.preventDefault();
    Sound.init();
    if (canvasPointerId !== null) return;
    canvasPointerId = e.pointerId;
    mousePos = canvasPoint(e);
    mouseHeld = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (player.attackCooldown <= 0) attemptAttack(Math.atan2(mousePos.y - player.y, mousePos.x - player.x));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (game.state !== 'playing') return;
    mousePos = canvasPoint(e);
  });
  const endCanvasPointer = (e) => {
    if (e.pointerId === canvasPointerId) {
      mouseHeld = false;
      canvasPointerId = null;
    }
  };
  window.addEventListener('pointerup', endCanvasPointer);
  window.addEventListener('pointercancel', endCanvasPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  /* Touch d-pad */
  const releaseMove = (e) => {
    touchMoves.delete(e.pointerId);
    e.currentTarget.classList.remove('pressed');
  };
  document.querySelectorAll('[data-move]').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Sound.init();
      if (game.state !== 'playing') return;
      touchMoves.set(e.pointerId, btn.dataset.move);
      btn.classList.add('pressed');
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    btn.addEventListener('pointerup', releaseMove);
    btn.addEventListener('pointercancel', releaseMove);
    btn.addEventListener('lostpointercapture', releaseMove);
  });

  /* Touch punch: tap or hold */
  ui.tPunch.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.init();
    if (game.state !== 'playing') return;
    touchPunchHeld = true;
    ui.tPunch.classList.add('pressed');
    try { ui.tPunch.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    attemptAttack();
  });
  const releasePunch = () => {
    touchPunchHeld = false;
    ui.tPunch.classList.remove('pressed');
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => ui.tPunch.addEventListener(ev, releasePunch));

  /* Touch dash and Overtime buttons */
  const bindTap = (btn, fn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Sound.init();
      btn.classList.add('pressed');
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (game.state === 'playing') fn();
    });
    const off = () => btn.classList.remove('pressed');
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, off));
  };
  bindTap(ui.tDash, attemptDash);
  bindTap(ui.tOvertime, attemptOvertime);

  window.addEventListener('resize', () => {
    const nd = Math.min(window.devicePixelRatio || 1, 2);
    if (nd !== dpr) setupCanvas();
  });
}

/* Load the bundled fonts through the FontFace API, then repaint the cached warehouse sign. */
const FONT_FACES = [
  ['Barlow Condensed', 600, '/assets/fonts/barlow-condensed-600.woff2'],
  ['Barlow Condensed', 700, '/assets/fonts/barlow-condensed-700.woff2'],
  ['Barlow Condensed', 800, '/assets/fonts/barlow-condensed-800.woff2'],
  ['Barlow Condensed', 900, '/assets/fonts/barlow-condensed-900.woff2'],
  ['Barlow', 500, '/assets/fonts/barlow-500.woff2'],
  ['Barlow', 600, '/assets/fonts/barlow-600.woff2'],
  ['Barlow', 700, '/assets/fonts/barlow-700.woff2']
];

function loadGameFonts() {
  if (!window.FontFace || !document.fonts) return Promise.resolve();
  /* Load one at a time so simple static file servers do not drop parallel font requests. */
  let chain = Promise.resolve();
  FONT_FACES.forEach(([family, weight, url]) => {
    chain = chain.then(() => {
      try {
        const face = new FontFace(family, `url("${url}")`, { weight: String(weight), style: 'normal' });
        return face.load().then((loaded) => { document.fonts.add(loaded); }, () => null);
      } catch (err) {
        return null;
      }
    });
  });
  return chain
    .then(() => (document.fonts.ready ? document.fonts.ready.catch(() => null) : null))
    .then(() => { buildScene(); })
    .catch(() => {});
}

function initGame() {
  Sound.enabled = !loadMuted();
  syncSoundButton();
  setupCanvas();
  bindEvents();
  updateHud();
  loadGameFonts();
  requestAnimationFrame(frame);
}

initGame();
