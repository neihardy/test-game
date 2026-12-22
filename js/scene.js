'use strict';

/* Static warehouse scene, cached once in an offscreen canvas. */
let hazardPatCache = null;

function setupCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sceneCanvas = document.createElement('canvas');
  sceneCanvas.width = Math.round(W * dpr);
  sceneCanvas.height = Math.round(H * dpr);
  buildScene();
}

function buildScene() {
  if (!sceneCanvas) return;
  const s = sceneCanvas.getContext('2d');
  s.setTransform(dpr, 0, 0, dpr, 0, 0);
  s.clearRect(0, 0, W, H);
  drawStaticScene(s);
}

function drawBase() {
  if (sceneCanvas) ctx.drawImage(sceneCanvas, 0, 0, W, H);
}

function makeHazardPattern(c) {
  if (!hazardPatCache) {
    const pc = document.createElement('canvas');
    pc.width = 16;
    pc.height = 16;
    const p = pc.getContext('2d');
    p.fillStyle = '#e0a52e';
    p.fillRect(0, 0, 16, 16);
    p.strokeStyle = '#131a20';
    p.lineWidth = 8;
    p.beginPath();
    p.moveTo(-4, 20); p.lineTo(20, -4);
    p.moveTo(4, 28); p.lineTo(28, 4);
    p.stroke();
    hazardPatCache = pc;
  }
  return c.createPattern(hazardPatCache, 'repeat');
}

function drawWindow(c, x, y, w, h) {
  c.fillStyle = '#091117';
  rr(c, x - 6, y - 6, w + 12, h + 12, 5);
  c.fill();
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#467893');
  g.addColorStop(0.55, '#2b536d');
  g.addColorStop(1, '#1b344a');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(225,240,250,.22)';
  c.beginPath();
  c.arc(x + w * 0.76, y + h * 0.32, 8, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(8,14,22,.5)';
  c.fillRect(x, y + h - 13, w, 13);
  c.fillStyle = 'rgba(8,14,22,.38)';
  c.fillRect(x + w * 0.16, y + h - 24, w * 0.22, 12);
  c.fillStyle = 'rgba(8,14,22,.3)';
  c.fillRect(x + w * 0.6, y + h - 20, w * 0.18, 8);
  c.strokeStyle = '#0b131b';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h);
  c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.15)';
  c.lineWidth = 1.5;
  c.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function drawBoxShape(c, x, y, w, h, seed) {
  const tones = [
    ['#d39559', '#aa6c38'],
    ['#c9884c', '#9a5d2f'],
    ['#dda369', '#b37541'],
    ['#bc7d46', '#91572a']
  ];
  const t = tones[Math.abs(seed) % tones.length];
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, t[0]);
  g.addColorStop(1, t[1]);
  rr(c, x, y, w, h, 3);
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = 'rgba(40,20,5,.34)';
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.1)';
  c.fillRect(x + 2, y + 2, Math.max(0, w - 4), 2);
  c.fillStyle = 'rgba(238,207,158,.72)';
  c.fillRect(x + w * 0.45, y + 1, Math.max(2, w * 0.1), Math.max(0, h - 2));
  if (w > 18 && h > 16) {
    const lw = Math.min(15, w - 9);
    c.fillStyle = 'rgba(250,244,230,.86)';
    c.fillRect(x + 4, y + h - 11, lw, 7);
    c.fillStyle = 'rgba(30,20,12,.52)';
    c.fillRect(x + 6, y + h - 9, 2, 3);
    c.fillRect(x + 9, y + h - 9, 1, 3);
    c.fillRect(x + 11, y + h - 9, 2, 3);
  }
}

function drawShelfObstacle(c, o, seed) {
  c.save();
  c.fillStyle = 'rgba(0,0,0,.34)';
  rr(c, o.x + 7, o.y + 9, o.w, o.h, 8);
  c.fill();
  const g = c.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
  g.addColorStop(0, '#46535f');
  g.addColorStop(1, '#242d37');
  rr(c, o.x, o.y, o.w, o.h, 7);
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,.13)';
  c.lineWidth = 1.5;
  c.stroke();
  rr(c, o.x + 8, o.y + 7, o.w - 16, o.h - 14, 3);
  c.fillStyle = '#151d25';
  c.fill();
  const rng = mulberry32(seed);
  const rowH = (o.h - 14) / 2;
  for (let row = 0; row < 2; row++) {
    let bx = o.x + 11;
    const by = o.y + 9 + row * rowH;
    while (bx < o.x + o.w - 22) {
      const bw = Math.min(22 + Math.floor(rng() * 20), o.x + o.w - 12 - bx);
      drawBoxShape(c, bx, by, bw - 3, rowH - 4, Math.floor(rng() * 4) + seed);
      bx += bw;
    }
  }
  c.fillStyle = '#4b5764';
  c.fillRect(o.x + 1, o.y + 2, 6, o.h - 4);
  c.fillRect(o.x + o.w - 7, o.y + 2, 6, o.h - 4);
  c.fillStyle = 'rgba(255,255,255,.16)';
  c.fillRect(o.x + 1, o.y + 2, 2, o.h - 4);
  c.fillRect(o.x + o.w - 7, o.y + 2, 2, o.h - 4);
  c.fillStyle = '#ffb238';
  rr(c, o.x + o.w * 0.5 - 19, o.y + o.h - 9, 38, 6.5, 2);
  c.fill();
  c.fillStyle = '#1b1206';
  c.font = '800 7px "Barlow Condensed", Impact, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('RACK A-9', o.x + o.w * 0.5, o.y + o.h - 5.5);
  c.restore();
}

function drawPalletObstacle(c, o, seed) {
  c.save();
  c.fillStyle = 'rgba(0,0,0,.34)';
  rr(c, o.x + 6, o.y + 9, o.w, o.h, 7);
  c.fill();
  rr(c, o.x + 2, o.y + o.h - 20, o.w - 4, 18, 3);
  c.fillStyle = '#805a37';
  c.fill();
  c.strokeStyle = 'rgba(30,16,5,.4)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(o.x + 4, o.y + o.h - 14); c.lineTo(o.x + o.w - 4, o.y + o.h - 14);
  c.moveTo(o.x + 4, o.y + o.h - 8); c.lineTo(o.x + o.w - 4, o.y + o.h - 8);
  c.stroke();
  const rng = mulberry32(seed);
  let bx = o.x + 6;
  while (bx < o.x + o.w - 22) {
    const bw = Math.min(32 + Math.floor(rng() * 24), o.x + o.w - 6 - bx);
    drawBoxShape(c, bx, o.y + 5, bw - 4, 36, Math.floor(rng() * 4) + seed);
    bx += bw;
  }
  const fw = (o.w - 20) / 2;
  drawBoxShape(c, o.x + 7, o.y + 26, fw - 2, 38, 2 + seed);
  drawBoxShape(c, o.x + 11 + fw, o.y + 24, fw - 2, 40, 1 + seed);
  c.globalAlpha = 0.16;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(o.x + 12, o.y + o.h - 25); c.lineTo(o.x + o.w - 18, o.y + 12);
  c.moveTo(o.x + 30, o.y + o.h - 25); c.lineTo(o.x + o.w - 8, o.y + 28);
  c.stroke();
  c.restore();
}

function drawStaticScene(c) {
  /* Back wall */
  let g = c.createLinearGradient(0, 0, 0, WALL_H);
  g.addColorStop(0, '#0b1219');
  g.addColorStop(0.5, '#17232e');
  g.addColorStop(1, '#1d2b37');
  c.fillStyle = g;
  c.fillRect(0, 0, W, WALL_H);
  for (let x = 0; x < W; x += 26) {
    c.fillStyle = 'rgba(255,255,255,.022)';
    c.fillRect(x, 0, 12, WALL_H);
    c.fillStyle = 'rgba(0,0,0,.14)';
    c.fillRect(x + 12, 0, 2, WALL_H);
  }
  g = c.createLinearGradient(0, 0, 0, 48);
  g.addColorStop(0, 'rgba(0,0,0,.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, 48);

  drawWindow(c, 56, 18, 150, 50);
  drawWindow(c, 738, 18, 126, 50);

  /* Exit door */
  c.fillStyle = '#080e14';
  rr(c, 886, 22, 80, 94, 3);
  c.fill();
  c.strokeStyle = '#2b3a47';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#1e2c38';
  rr(c, 894, 42, 64, 74, 2);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.07)';
  c.fillRect(898, 46, 2, 64);
  c.fillStyle = '#3a4b5b';
  c.fillRect(904, 82, 44, 6);
  c.fillStyle = '#091a13';
  rr(c, 899, 24, 54, 15, 3);
  c.fill();
  c.fillStyle = '#7af2a6';
  c.font = '800 11px "Barlow Condensed", Impact, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('EXIT', 926, 32);

  /* Hanging floor sign */
  c.save();
  c.translate(500, 44);
  c.fillStyle = 'rgba(0,0,0,.38)';
  rr(c, -136, -24, 280, 64, 7);
  c.fill();
  rr(c, -140, -31, 280, 64, 7);
  c.fillStyle = '#0c141c';
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,.14)';
  c.lineWidth = 2;
  c.stroke();
  c.save();
  c.globalAlpha = 0.7;
  c.fillStyle = makeHazardPattern(c);
  c.fillRect(-134, -25, 8, 52);
  c.fillRect(126, -25, 8, 52);
  c.restore();
  c.fillStyle = '#ffb238';
  c.font = '700 11px "Barlow Condensed", Impact, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('NIGHT SHIFT  ·  AISLE 09', 0, -15);
  c.fillStyle = '#f6efdf';
  c.font = '900 38px "Barlow Condensed", Impact, sans-serif';
  c.fillText('FLOOR 9', 0, 14);
  c.restore();

  /* Pipes and conduit */
  g = c.createLinearGradient(0, 86, 0, 96);
  g.addColorStop(0, '#40505e');
  g.addColorStop(0.4, '#637585');
  g.addColorStop(1, '#26313c');
  c.fillStyle = g;
  c.fillRect(0, 87, W, 8);
  c.fillStyle = '#2c3945';
  for (let x = 40; x < W; x += 132) c.fillRect(x, 84, 8, 14);
  c.fillStyle = '#1d2832';
  c.fillRect(0, 98, W, 5);

  /* Baseboard */
  c.fillStyle = '#070d13';
  c.fillRect(0, 112, W, 9);
  c.fillStyle = 'rgba(255,255,255,.05)';
  c.fillRect(0, 112, W, 1.5);

  /* Floor */
  g = c.createLinearGradient(0, WALL_H, 0, H);
  g.addColorStop(0, '#2b3641');
  g.addColorStop(0.5, '#242e38');
  g.addColorStop(1, '#1a232c');
  c.fillStyle = g;
  c.fillRect(0, WALL_H, W, H - WALL_H);

  c.strokeStyle = 'rgba(255,255,255,.035)';
  c.lineWidth = 2;
  for (const y of [225, 325, 430, 535]) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
  }
  for (const x of [160, 330, 500, 670, 840]) {
    c.beginPath(); c.moveTo(x, WALL_H); c.lineTo(x, H); c.stroke();
  }

  /* Giant floor stencil */
  c.save();
  c.font = '900 330px "Barlow Condensed", Impact, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(255,255,255,.032)';
  c.fillText('09', 500, 390);
  c.restore();

  /* Forklift lane lines */
  c.save();
  c.strokeStyle = 'rgba(255,205,80,.16)';
  c.lineWidth = 5;
  c.setLineDash([28, 20]);
  for (const x of [300, 700]) {
    c.beginPath(); c.moveTo(x, 152); c.lineTo(x, 590); c.stroke();
  }
  c.restore();
  c.save();
  c.fillStyle = 'rgba(255,215,120,.15)';
  c.font = '700 17px "Barlow Condensed", Impact, sans-serif';
  c.textAlign = 'center';
  c.fillText('F O R K L I F T   C R O S S I N G', 500, 570);
  c.restore();

  /* Wear, scuffs and stains */
  const rng = mulberry32(1337);
  for (let i = 0; i < 70; i++) {
    const x = rng() * W;
    const y = WALL_H + 10 + rng() * (H - WALL_H - 20);
    c.save();
    c.translate(x, y);
    c.rotate(rng() * TAU);
    const len = 8 + rng() * 34;
    c.strokeStyle = rng() < 0.55 ? `rgba(0,0,0,${0.07 + rng() * 0.06})` : `rgba(255,255,255,${0.025 + rng() * 0.025})`;
    c.lineWidth = 1 + rng() * 2;
    c.beginPath();
    c.moveTo(-len / 2, 0); c.lineTo(len / 2, 0);
    c.stroke();
    c.restore();
  }
  for (const [x, y, rx, ry] of [[420, 285, 58, 22], [600, 500, 42, 18], [265, 185, 30, 14], [530, 440, 24, 12]]) {
    c.fillStyle = 'rgba(0,0,0,.08)';
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0.2, 0, TAU);
    c.fill();
  }

  /* Hazard border */
  c.save();
  c.globalAlpha = 0.62;
  c.fillStyle = makeHazardPattern(c);
  c.fillRect(20, 126, 960, 7);
  c.fillRect(20, 603, 960, 7);
  c.fillRect(20, 126, 7, 484);
  c.fillRect(973, 126, 7, 484);
  c.restore();
  c.strokeStyle = 'rgba(0,0,0,.32)';
  c.lineWidth = 2;
  c.strokeRect(27, 135, 946, 474);

  /* Obstacles */
  drawShelfObstacle(c, OBSTACLES[0], 101);
  drawShelfObstacle(c, OBSTACLES[1], 202);
  drawPalletObstacle(c, OBSTACLES[2], 303);
  drawPalletObstacle(c, OBSTACLES[3], 404);

  /* Hanging lamps (static metal parts) */
  for (const lx of [270, 730]) {
    c.strokeStyle = '#0b1118';
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, 72); c.stroke();
    c.fillStyle = '#101820';
    c.beginPath();
    c.moveTo(lx - 36, 92);
    c.quadraticCurveTo(lx - 27, 73, lx, 73);
    c.quadraticCurveTo(lx + 27, 73, lx + 36, 92);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.14)';
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = '#ffe4a8';
    c.beginPath();
    c.ellipse(lx, 92, 15, 6, 0, 0, TAU);
    c.fill();
  }
}

/* Light pools, lamp glow, exit glow and dust motes. Redrawn each frame. */
function drawLighting(t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, WALL_H, W, H - WALL_H);
  ctx.clip();
  for (const lx of [270, 730]) {
    const a = 0.072 + Math.sin(t * 1.8 + lx * 0.01) * 0.012;
    const g = ctx.createRadialGradient(lx, 350, 10, lx, 350, 280);
    g.addColorStop(0, `rgba(255,193,116,${a})`);
    g.addColorStop(0.55, `rgba(255,170,90,${a * 0.36})`);
    g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 280, 70, 560, 560);
  }
  ctx.restore();

  for (const lx of [270, 730]) {
    const a = 0.3 + 0.035 * Math.sin(t * 2.2 + lx);
    const g = ctx.createRadialGradient(lx, 94, 2, lx, 94, 135);
    g.addColorStop(0, `rgba(255,214,150,${a})`);
    g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, 94, 135, 0, TAU);
    ctx.fill();
  }

  const eg = ctx.createRadialGradient(926, 33, 2, 926, 33, 48);
  eg.addColorStop(0, 'rgba(90,240,150,.2)');
  eg.addColorStop(1, 'rgba(90,240,150,0)');
  ctx.fillStyle = eg;
  ctx.fillRect(876, 0, 100, 92);

  for (let i = 0; i < 26; i++) {
    const bx = 60 + ((i * 173.7) % 880);
    const by = 170 + ((i * 97.3) % 400);
    const x = bx + Math.sin(t * 0.35 + i * 2.1) * 22;
    const y = by + Math.sin(t * 0.5 + i * 1.3) * 16;
    const a = Math.max(0, 0.1 + 0.08 * Math.sin(t * 1.4 + i));
    ctx.fillStyle = `rgba(255,224,180,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3) * 0.5, 0, TAU);
    ctx.fill();
  }

  const sg = ctx.createRadialGradient(500, 380, 200, 500, 380, 650);
  sg.addColorStop(0, 'rgba(0,0,0,0)');
  sg.addColorStop(1, 'rgba(0,0,0,.34)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, WALL_H, W, H - WALL_H);
}
