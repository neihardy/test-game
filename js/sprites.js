'use strict';

/* Cartoon top-down character art, drawn with canvas paths. */

function drawShadow(c, x, y, rx, ry, alpha = 0.32) {
  c.save();
  c.fillStyle = `rgba(0,0,0,${alpha})`;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
  c.restore();
}

function drawPlayerBody(c, ent, opt = {}) {
  const atkP = ent.attackAnim > 0 ? clamp(1 - ent.attackAnim / (ent.attackDur || 0.22), 0, 1) : 0;
  const moving = !!ent.moving;
  const wt = ent.walkTime || 0;
  const swing = atkP > 0 ? Math.sin(atkP * Math.PI) : 0;
  const breathe = Math.sin((ent.animTime || 0) * 2.2) * 0.6;

  c.save();
  c.translate(ent.x, ent.y);
  c.rotate(ent.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);
  if (opt.alpha !== undefined) c.globalAlpha *= opt.alpha;

  /* Boots */
  for (const s of [-1, 1]) {
    const lx = -9 + (moving ? Math.sin(wt + (s > 0 ? Math.PI : 0)) * 6 : 0);
    c.fillStyle = '#1c2834';
    c.beginPath();
    c.ellipse(lx, s * 8, 8, 5.2, 0, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.09)';
    c.beginPath();
    c.ellipse(lx - 2, s * 8 - 1, 3.4, 2, 0, 0, TAU);
    c.fill();
  }

  /* Hi-vis torso */
  const g = c.createLinearGradient(-17, -14, 10, 14);
  g.addColorStop(0, '#ffb13d');
  g.addColorStop(1, '#e3761f');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(-2 + breathe * 0.2, 0, 15, 15.6, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(45,22,5,.42)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#ffe08a';
  c.fillRect(-10, -12.5, 3.6, 25);
  c.fillRect(-1, -13.5, 3.6, 27);

  /* Blue sleeves */
  c.fillStyle = '#2b688b';
  c.beginPath();
  c.ellipse(5, -12, 5.6, 6, 0, 0, TAU);
  c.ellipse(5, 12, 5.6, 6, 0, 0, TAU);
  c.fill();

  /* Arms and work gloves */
  for (const s of [-1, 1]) {
    let ex = 12 + (moving ? Math.sin(wt + (s > 0 ? 0 : Math.PI)) * 4 : 0);
    if (s === 1 && ent.attackAnim > 0) ex = 18 + swing * (ent.attackHeavy ? 21 : 15);
    const gy = s * 16;
    c.strokeStyle = '#2b688b';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(3, s * 12);
    c.lineTo(ex - 3, gy);
    c.stroke();
    c.fillStyle = '#f4ecda';
    c.beginPath();
    c.arc(ex, gy, 6.4, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(40,25,10,.3)';
    c.lineWidth = 1.6;
    c.stroke();
    c.fillStyle = 'rgba(0,0,0,.14)';
    c.beginPath();
    c.arc(ex + 1.3, gy + 1.4, 4.2, 0.2, 1.9);
    c.fill();
  }

  /* Hard hat, face and brim */
  c.fillStyle = '#f4c43a';
  c.beginPath();
  c.arc(0, 0, 11.6, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(20,14,5,.38)';
  c.lineWidth = 1.8;
  c.stroke();
  c.fillStyle = '#c9931d';
  c.beginPath();
  c.arc(0, 0, 8.6, 0.9, 2.3);
  c.lineTo(0, 0);
  c.closePath();
  c.fill();
  c.fillStyle = '#e8ad7e';
  c.beginPath();
  c.arc(5.4, 0, 9.1, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(50,25,10,.32)';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = 'rgba(30,15,5,.26)';
  c.beginPath();
  c.ellipse(9.6, 0, 2.1, 8.6, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#ffdc62';
  c.beginPath();
  c.ellipse(11.4, 0, 4, 7.4, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(60,35,5,.4)';
  c.lineWidth = 1.4;
  c.stroke();

  /* Punch arc */
  if (ent.attackAnim > 0) {
    const arc = ent.attackHeavy ? 1.36 : 1.16;
    const reach = ent.attackHeavy ? 98 : 86;
    const sweep = (atkP - 0.5) * arc * 0.42;
    c.save();
    c.globalAlpha *= Math.pow(Math.sin(atkP * Math.PI), 0.7) * 0.9;
    c.lineCap = 'round';
    c.strokeStyle = ent.attackHeavy ? '#ffe27a' : '#fff4dd';
    c.lineWidth = ent.attackHeavy ? 13 : 9;
    c.beginPath();
    c.arc(0, 0, reach * 0.72, -arc * 0.78 + sweep, arc * 0.78 + sweep);
    c.stroke();
    c.globalAlpha *= 0.32;
    c.lineWidth = ent.attackHeavy ? 25 : 17;
    c.beginPath();
    c.arc(0, 0, reach * 0.72, -arc * 0.78 + sweep, arc * 0.78 + sweep);
    c.stroke();
    c.restore();
  }
  c.restore();
}

/* Clipboard Cathy */
function drawCathyBody(c, b, opt = {}) {
  const t = b.animTime || 0;
  const wind = b.state === 'windup' ? clamp(1 - (b.stateTimer || 0.6) / 0.65, 0, 1) : 0;
  const lift = wind * Math.sin(wind * Math.PI) * 7;
  c.save();
  c.translate(b.x, b.y + Math.sin(t * 3) * 0.5);
  c.rotate(b.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);

  for (const s of [-1, 1]) {
    c.fillStyle = '#2a2f3d';
    c.beginPath();
    c.ellipse(-8, s * 8, 8, 5, 0, 0, TAU);
    c.fill();
  }

  /* Clipboard held out in front */
  c.save();
  c.translate(20, 15);
  c.rotate(-0.35 - lift * 0.07);
  c.strokeStyle = '#b9413b';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-14, -6);
  c.lineTo(-4, -1);
  c.stroke();
  c.fillStyle = '#6d4529';
  rr(c, -4, -13, 10, 26, 2.5);
  c.fill();
  c.strokeStyle = 'rgba(20,10,5,.45)';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#f9f2e2';
  rr(c, -1, -10, 5, 18, 1);
  c.fill();
  c.fillStyle = '#bca98a';
  c.fillRect(0, -6, 2, 7);
  c.fillRect(0, 3, 2, 4);
  c.fillStyle = '#b9c1c7';
  rr(c, 0, -14.5, 3.4, 5, 1);
  c.fill();
  c.fillStyle = '#f0b98b';
  c.beginPath();
  c.arc(-3, 0, 5, 0, TAU);
  c.fill();
  c.restore();

  /* Red blazer */
  const g = c.createLinearGradient(-15, -14, 10, 14);
  g.addColorStop(0, '#d2554b');
  g.addColorStop(1, '#9e302f');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(-2, 0, 15, 15.5, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(35,10,10,.42)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#f6e8cf';
  c.beginPath();
  c.moveTo(8, -4.5);
  c.lineTo(14.5, 0);
  c.lineTo(8, 4.5);
  c.closePath();
  c.fill();
  c.strokeStyle = '#b9413b';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(1, -11);
  c.lineTo(8, -17);
  c.stroke();
  c.fillStyle = '#f0b98b';
  c.beginPath();
  c.arc(10, -17, 5.2, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(50,25,10,.3)';
  c.lineWidth = 1.5;
  c.stroke();

  /* Hair bun, head and glasses */
  c.fillStyle = '#70412c';
  c.beginPath();
  c.arc(-9, 0, 7.5, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(25,12,5,.35)';
  c.lineWidth = 1.6;
  c.stroke();
  c.fillStyle = '#f0b98b';
  c.beginPath();
  c.arc(4.5, 0, 10.3, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(45,22,8,.32)';
  c.lineWidth = 1.7;
  c.stroke();
  c.fillStyle = '#7c4931';
  c.beginPath();
  c.arc(1, 0, 10.7, Math.PI * 0.56, Math.PI * 1.44);
  c.closePath();
  c.fill();
  c.strokeStyle = '#3c2133';
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(10.6, -4.4, 3.3, 0, TAU);
  c.stroke();
  c.beginPath();
  c.arc(10.6, 4.4, 3.3, 0, TAU);
  c.stroke();
  c.beginPath();
  c.moveTo(10.6, -1.1);
  c.lineTo(10.6, 1.1);
  c.stroke();
  c.fillStyle = '#2a1a22';
  c.beginPath();
  c.arc(11.4, -4.4, 1, 0, TAU);
  c.arc(11.4, 4.4, 1, 0, TAU);
  c.fill();
  c.restore();
}

/* Forklift Frank */
function drawFrankBody(c, b, opt = {}) {
  const t = b.animTime || 0;
  const charging = b.state === 'charge';
  const shake = charging ? Math.sin(t * 55) * 1.1 : 0;
  c.save();
  c.translate(b.x + shake, b.y);
  c.rotate(b.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);

  /* Wheels */
  c.fillStyle = '#11151a';
  for (const [wx, wy] of [[-23, -20], [-23, 13], [7, -20], [7, 13]]) {
    rr(c, wx, wy, 14, 8, 3);
    c.fill();
  }

  /* Yellow chassis */
  const g = c.createLinearGradient(-30, -20, 14, 20);
  g.addColorStop(0, '#ffd447');
  g.addColorStop(1, '#e39c1c');
  rr(c, -28, -20, 42, 40, 9);
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = 'rgba(35,22,5,.5)';
  c.lineWidth = 2.2;
  c.stroke();
  rr(c, -28, -14, 9, 28, 3);
  c.fillStyle = '#3b3e40';
  c.fill();
  c.fillStyle = 'rgba(25,22,18,.72)';
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(-17 + i * 5, 0);
    c.rotate(0.55);
    c.fillRect(-2, -19, 3, 38);
    c.restore();
  }

  /* Seat and driver */
  rr(c, -10, -10, 17, 20, 5);
  c.fillStyle = '#272c32';
  c.fill();
  c.fillStyle = '#2b688b';
  c.beginPath();
  c.ellipse(-2, 0, 10, 10.5, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(10,14,18,.35)';
  c.lineWidth = 1.8;
  c.stroke();
  c.fillStyle = '#ffb13d';
  rr(c, -6.5, -8, 10, 16, 4);
  c.fill();
  c.fillStyle = '#ffe08a';
  c.fillRect(-3.3, -8, 3, 16);
  c.fillStyle = '#f4c43a';
  c.beginPath();
  c.arc(-0.5, 0, 7.6, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(25,15,5,.4)';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#e8ad7e';
  c.beginPath();
  c.arc(2.5, 0, 5.7, 0, TAU);
  c.fill();
  c.fillStyle = '#ffdc62';
  c.beginPath();
  c.ellipse(7.6, 0, 2.6, 5.2, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#1a1d21';
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(12, 0, 7, -0.9, 0.9);
  c.stroke();

  /* Mast and forks */
  rr(c, 11, -22, 7, 44, 2.5);
  c.fillStyle = '#2c333a';
  c.fill();
  c.strokeStyle = '#5d6974';
  c.lineWidth = 1.4;
  c.stroke();
  c.fillStyle = '#8d9aa4';
  c.fillRect(15, -21, 3, 42);
  c.fillStyle = '#39434c';
  c.fillRect(17, -18, 19, 6);
  c.fillRect(17, 12, 19, 6);
  c.fillStyle = '#bcc7cf';
  c.fillRect(17, -18, 19, 2);
  c.fillRect(17, 12, 19, 2);
  c.fillStyle = '#ffb238';
  c.fillRect(32, -18, 4, 6);
  c.fillRect(32, 12, 4, 6);

  /* Beacon */
  c.fillStyle = charging ? '#ff5a4a' : '#ffd447';
  c.beginPath();
  c.arc(-18, -13, 4, 0, TAU);
  c.fill();
  if (charging) {
    c.save();
    c.globalAlpha = 0.5;
    c.fillStyle = '#ff5a4a';
    c.beginPath();
    c.arc(-18, -13, 9 + Math.sin(t * 22) * 2, 0, TAU);
    c.fill();
    c.restore();
  }

  /* Fleet number */
  c.save();
  c.translate(-4, 15.5);
  c.rotate(Math.PI / 2);
  c.fillStyle = 'rgba(30,22,8,.74)';
  c.font = '800 10px "Barlow Condensed", Impact, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('F-2', 0, 0);
  c.restore();
  c.restore();
}

/* Inventory Ivan */
function drawIvanBody(c, b, opt = {}) {
  const t = b.animTime || 0;
  const casting = b.state === 'windup';
  c.save();
  c.translate(b.x, b.y + Math.sin(t * 2.9) * 0.9);
  c.rotate(b.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);

  for (const s of [-1, 1]) {
    c.fillStyle = '#20302a';
    c.beginPath();
    c.ellipse(-8, s * 8.5, 8, 5.2, 0, 0, TAU);
    c.fill();
  }

  /* Scanner arm with green scan light */
  c.strokeStyle = '#2e7d5b';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(4, 11);
  c.lineTo(18, 16);
  c.stroke();
  c.save();
  c.translate(21, 16);
  c.rotate(-0.3 + (casting ? Math.sin(t * 22) * 0.25 : 0));
  rr(c, -3, -7, 10, 14, 3);
  c.fillStyle = '#26332e';
  c.fill();
  c.strokeStyle = '#8fd9b8';
  c.lineWidth = 1.4;
  c.stroke();
  c.fillStyle = casting ? '#c7ffe4' : '#6fd6a0';
  c.beginPath();
  c.arc(5, 0, 2.6, 0, TAU);
  c.fill();
  if (casting) {
    c.save();
    c.globalAlpha = 0.34 + Math.sin(t * 18) * 0.12;
    c.fillStyle = '#8dffc4';
    c.beginPath();
    c.arc(9, 0, 13, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();

  /* Hi-vis green vest */
  const g = c.createLinearGradient(-15, -14, 10, 14);
  g.addColorStop(0, '#4fbf8c');
  g.addColorStop(1, '#2b7d5c');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(-2, 0, 15.5, 16, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(8,30,20,.45)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#e8f7ee';
  c.fillRect(-8, -12.5, 3.4, 25);
  c.fillRect(1, -13.5, 3.4, 27);
  c.fillStyle = '#ffd447';
  rr(c, 1, -5, 8, 10, 2);
  c.fill();
  c.fillStyle = '#2b2f2c';
  c.fillRect(3, -3, 4, 2);
  c.fillRect(3, 1, 4, 2);
  c.strokeStyle = '#7a4f2b';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(1, -11);
  c.lineTo(8, -16);
  c.stroke();
  c.fillStyle = '#e8b58d';
  c.beginPath();
  c.arc(10, -16, 5.2, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(40,20,6,.32)';
  c.lineWidth = 1.5;
  c.stroke();

  /* Green cap and head */
  c.fillStyle = '#2f7d5b';
  c.beginPath();
  c.arc(2, 0, 10.8, Math.PI * 0.54, Math.PI * 1.46);
  c.closePath();
  c.fill();
  c.fillStyle = '#e8b58d';
  c.beginPath();
  c.arc(5, 0, 9.6, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(40,20,6,.32)';
  c.lineWidth = 1.7;
  c.stroke();
  c.fillStyle = '#3fae7a';
  c.beginPath();
  c.arc(4, 0, 10.4, Math.PI * 0.62, Math.PI * 1.38);
  c.closePath();
  c.fill();
  c.fillStyle = '#2f7d5b';
  c.beginPath();
  c.ellipse(14.5, 0, 4, 7.4, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(8,30,20,.45)';
  c.lineWidth = 1.4;
  c.stroke();
  c.restore();
}

/* Meeting Melanie */
function drawMelanieBody(c, b, opt = {}) {
  const t = b.animTime || 0;
  const casting = b.state === 'windup';
  c.save();
  c.translate(b.x, b.y + Math.sin(t * 2.7) * 1.1);
  c.rotate(b.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);

  for (const s of [-1, 1]) {
    c.fillStyle = '#2b2437';
    c.beginPath();
    c.ellipse(-8, s * 8, 7.6, 4.8, 0, 0, TAU);
    c.fill();
  }

  /* Tablet arm */
  c.strokeStyle = '#733aa6';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(4, 10);
  c.lineTo(18, 15);
  c.stroke();
  c.save();
  c.translate(21, 15);
  c.rotate(-0.35 + (casting ? Math.sin(t * 20) * 0.28 : 0));
  rr(c, -3, -9, 8, 18, 2.5);
  c.fillStyle = '#1d2533';
  c.fill();
  c.strokeStyle = '#93a1b5';
  c.lineWidth = 1.4;
  c.stroke();
  rr(c, -1, -7, 4, 14, 1);
  c.fillStyle = casting ? '#a6f8ff' : '#66d9e8';
  c.fill();
  if (casting) {
    c.save();
    c.globalAlpha = 0.32 + Math.sin(t * 18) * 0.12;
    c.fillStyle = '#8ce9ff';
    c.beginPath();
    c.arc(1, 0, 15, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();

  /* Purple blazer */
  const g = c.createLinearGradient(-15, -14, 10, 14);
  g.addColorStop(0, '#a65be0');
  g.addColorStop(1, '#6c31a6');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(-2, 0, 15, 15.5, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(25,10,40,.42)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#ff8bc2';
  c.beginPath();
  c.moveTo(8, -3.6);
  c.lineTo(14.2, 0);
  c.lineTo(8, 3.6);
  c.closePath();
  c.fill();
  c.strokeStyle = '#7a3eb3';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(1, -11);
  c.lineTo(8, -16);
  c.stroke();
  c.fillStyle = '#f1c9a8';
  c.beginPath();
  c.arc(10, -16, 5, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(50,25,10,.3)';
  c.lineWidth = 1.5;
  c.stroke();

  /* Ponytail, hair, head and earrings */
  c.fillStyle = '#8f2f3c';
  c.beginPath();
  c.arc(-11, 0, 7, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(-17, 3, 8.5, 5.5, 0.4, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(0, 0, 11, 0, TAU);
  c.fill();
  c.fillStyle = '#f4c9a8';
  c.beginPath();
  c.arc(5, 0, 9.7, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(50,25,10,.3)';
  c.lineWidth = 1.7;
  c.stroke();
  c.fillStyle = '#a13a47';
  c.beginPath();
  c.arc(2.5, 0, 10.2, Math.PI * 0.6, Math.PI * 1.4);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffd447';
  c.beginPath();
  c.arc(2, -9.4, 1.7, 0, TAU);
  c.arc(2, 9.4, 1.7, 0, TAU);
  c.fill();
  c.restore();
}

/* Loss Prevention Rita */
function drawRitaBody(c, b, opt = {}) {
  const t = b.animTime || 0;
  const charging = b.state === 'charge';
  const casting = b.state === 'windup' || b.state === 'attack';
  c.save();
  c.translate(b.x, b.y + Math.sin(t * 2.8) * 0.9);
  c.rotate(b.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);

  for (const s of [-1, 1]) {
    c.fillStyle = '#1c2533';
    c.beginPath();
    c.ellipse(-8, s * 8.5, 8, 5.2, 0, 0, TAU);
    c.fill();
  }

  /* Torch arm with blue beam */
  c.strokeStyle = '#2f5fa8';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(4, 11);
  c.lineTo(18, 16);
  c.stroke();
  c.save();
  c.translate(21, 16);
  c.rotate(-0.3 + (casting ? Math.sin(t * 20) * 0.2 : 0));
  rr(c, -3, -6, 9, 12, 3);
  c.fillStyle = '#25313f';
  c.fill();
  c.strokeStyle = '#9cc8ff';
  c.lineWidth = 1.4;
  c.stroke();
  c.fillStyle = charging ? '#ffffff' : '#6fb9ff';
  c.beginPath();
  c.arc(6, 0, 3, 0, TAU);
  c.fill();
  if (casting || charging) {
    c.save();
    c.globalAlpha = 0.32 + Math.sin(t * 18) * 0.12;
    c.fillStyle = '#8fcaff';
    c.beginPath();
    c.arc(10, 0, 13, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();

  /* Blue security blazer */
  const g = c.createLinearGradient(-15, -14, 10, 14);
  g.addColorStop(0, '#4a8fe0');
  g.addColorStop(1, '#24549c');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(-2, 0, 15.5, 16, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(6,18,38,.45)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#eef4fb';
  c.beginPath();
  c.moveTo(8, -4);
  c.lineTo(14.2, 0);
  c.lineTo(8, 4);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffd447';
  starPath(c, 4, -7, 4.2, 1.9, 5);
  c.fill();
  c.strokeStyle = '#2f5fa8';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(1, -11);
  c.lineTo(8, -16);
  c.stroke();
  c.fillStyle = '#efc09a';
  c.beginPath();
  c.arc(10, -16, 5.2, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(45,22,8,.32)';
  c.lineWidth = 1.5;
  c.stroke();

  /* Dark ponytail, head and visor cap */
  c.fillStyle = '#20242e';
  c.beginPath();
  c.arc(-11, 0, 7, 0, TAU);
  c.fill();
  c.beginPath();
  c.arc(-17, 2, 6.2, 0, TAU);
  c.fill();
  c.fillStyle = '#efc09a';
  c.beginPath();
  c.arc(5, 0, 9.6, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(45,22,8,.32)';
  c.lineWidth = 1.7;
  c.stroke();
  c.fillStyle = '#2c3f63';
  c.beginPath();
  c.arc(2, 0, 10.5, Math.PI * 0.58, Math.PI * 1.42);
  c.closePath();
  c.fill();
  c.fillStyle = '#3d5c94';
  c.beginPath();
  c.ellipse(14, 0, 4.2, 7.6, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(6,18,38,.45)';
  c.lineWidth = 1.4;
  c.stroke();
  c.fillStyle = '#ffd447';
  c.beginPath();
  c.arc(4, 0, 2, 0, TAU);
  c.fill();
  c.restore();
}

/* Pulsating Vain (Marc) */
function drawMarcBody(c, b, opt = {}) {
  const t = b.animTime || 0;
  const enr = !!b.enraged;
  const casting = b.state === 'windup' || b.state === 'attack';
  c.save();
  c.translate(b.x, b.y + Math.sin(t * 3) * 0.9);
  c.rotate(b.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);

  /* Pulsing pink aura */
  const pulse = 0.5 + 0.5 * Math.sin(t * (enr ? 11 : 6));
  c.save();
  c.globalAlpha = (enr ? 0.3 : 0.18) + pulse * 0.14;
  c.fillStyle = '#ff5fa8';
  c.beginPath();
  c.arc(0, 0, 33 + pulse * 6 + (casting ? 4 : 0), 0, TAU);
  c.fill();
  c.restore();

  for (const s of [-1, 1]) {
    c.fillStyle = '#2a1b2c';
    c.beginPath();
    c.ellipse(-8, s * 9, 8, 5.4, 0, 0, TAU);
    c.fill();
  }

  /* Mirror arm with glowing hand mirror */
  c.strokeStyle = '#d23f8f';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(4, 11);
  c.lineTo(18, 16);
  c.stroke();
  c.save();
  c.translate(21, 16);
  c.rotate(-0.3 + (casting ? Math.sin(t * 22) * 0.24 : 0));
  c.fillStyle = '#f2d0e4';
  c.beginPath();
  c.ellipse(3, 0, 8, 6, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#ff9bcf';
  c.lineWidth = 1.8;
  c.stroke();
  c.fillStyle = casting ? '#ffffff' : '#ffe0f2';
  c.beginPath();
  c.ellipse(4, 0, 4.5, 3.6, 0, 0, TAU);
  c.fill();
  if (casting) {
    c.save();
    c.globalAlpha = 0.36 + Math.sin(t * 20) * 0.14;
    c.fillStyle = '#ff8ac4';
    c.beginPath();
    c.arc(6, 0, 14, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();

  /* Pink designer jacket */
  const g = c.createLinearGradient(-16, -15, 11, 15);
  g.addColorStop(0, '#ff6fb4');
  g.addColorStop(1, '#b32d7a');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(-2, 0, 16, 16.5, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(50,8,32,.45)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#ffe9f4';
  c.beginPath();
  c.moveTo(8, -4.4);
  c.lineTo(14.8, 0);
  c.lineTo(8, 4.4);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffd447';
  starPath(c, 4, -7, 4.2, 1.9, 5);
  c.fill();
  c.strokeStyle = '#d23f8f';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(1, -11);
  c.lineTo(8, -16);
  c.stroke();
  c.fillStyle = '#f1c2a0';
  c.beginPath();
  c.arc(10, -16, 5.2, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(50,25,10,.32)';
  c.lineWidth = 1.5;
  c.stroke();

  /* Big swept platinum hair and head */
  c.fillStyle = '#f0e3b8';
  c.beginPath();
  c.arc(-9, 0, 9.5, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(-17, -2, 8, 6, -0.4, 0, TAU);
  c.fill();
  c.fillStyle = '#f1c2a0';
  c.beginPath();
  c.arc(4.5, 0, 9.8, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(50,25,10,.32)';
  c.lineWidth = 1.7;
  c.stroke();
  c.fillStyle = '#f4e8c0';
  c.beginPath();
  c.arc(2, 0, 10.4, Math.PI * 0.56, Math.PI * 1.44);
  c.closePath();
  c.fill();
  /* Sunglasses pushed up on the forehead */
  c.fillStyle = '#1c1420';
  c.beginPath();
  c.ellipse(11, -4.2, 3.2, 2.2, 0, 0, TAU);
  c.ellipse(11, 4.2, 3.2, 2.2, 0, 0, TAU);
  c.fill();
  c.fillStyle = enr ? '#ff5fa8' : '#ffffff';
  c.beginPath();
  c.arc(12, -4.2, 1.1, 0, TAU);
  c.arc(12, 4.2, 1.1, 0, TAU);
  c.fill();
  c.restore();
}

/* The Big Boss */
function drawBigBossBody(c, b, opt = {}) {
  const t = b.animTime || 0;
  const enr = !!b.enraged;
  const wind = b.state === 'windup' && b.action === 'slam';
  const quake = b.state === 'attack' && b.action === 'slam';
  c.save();
  c.translate(b.x, b.y + (wind ? Math.sin(t * 24) * 1.2 : 0));
  c.rotate(b.facing);
  if (opt.scale) c.scale(opt.scale, opt.scale);

  if (enr) {
    c.save();
    c.globalAlpha = 0.2 + Math.sin(t * 7) * 0.07;
    c.fillStyle = '#ff5a4a';
    c.beginPath();
    c.arc(0, 0, 43 + Math.sin(t * 7) * 3, 0, TAU);
    c.fill();
    c.restore();
  }

  for (const s of [-1, 1]) {
    c.fillStyle = '#151820';
    c.beginPath();
    c.ellipse(-11, s * 11, 10, 6.5, 0, 0, TAU);
    c.fill();
  }

  /* Shoulders and fists */
  c.fillStyle = '#2b2d39';
  c.beginPath();
  c.ellipse(2, -20, 11, 9, 0, 0, TAU);
  c.ellipse(2, 20, 11, 9, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,.4)';
  c.lineWidth = 2;
  c.stroke();
  const reach = wind || quake ? 8 : 0;
  c.fillStyle = '#e8b58d';
  c.beginPath();
  c.arc(12 + reach, -23, 7.4, 0, TAU);
  c.arc(12 + reach, 23, 7.4, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(35,18,6,.34)';
  c.lineWidth = 1.6;
  c.stroke();

  /* Suit */
  const g = c.createLinearGradient(-21, -18, 18, 20);
  g.addColorStop(0, '#3c3e4c');
  g.addColorStop(1, '#1d1e27');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(-2, 0, 19, 20, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(5,6,10,.55)';
  c.lineWidth = 2.2;
  c.stroke();
  c.fillStyle = '#f3ecdf';
  c.beginPath();
  c.moveTo(11, -6);
  c.lineTo(19, 0);
  c.lineTo(11, 6);
  c.closePath();
  c.fill();
  c.fillStyle = enr ? '#ffcb3d' : '#ff4d4d';
  c.beginPath();
  c.moveTo(13, -2.2);
  c.lineTo(20, 0);
  c.lineTo(13, 2.2);
  c.lineTo(10.5, 0);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,.45)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(10, -7); c.lineTo(3, -14);
  c.moveTo(10, 7); c.lineTo(3, 14);
  c.stroke();
  c.fillStyle = '#ffd447';
  c.beginPath();
  c.arc(1, -11.5, 2.2, 0, TAU);
  c.fill();

  /* Head and slick hair */
  c.fillStyle = '#e8b58d';
  c.beginPath();
  c.arc(7, 0, 10.6, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(35,18,6,.36)';
  c.lineWidth = 1.8;
  c.stroke();
  c.fillStyle = '#19181d';
  c.beginPath();
  c.arc(4.5, 0, 10.9, Math.PI * 0.5, Math.PI * 1.5);
  c.closePath();
  c.fill();
  if (enr) {
    c.fillStyle = '#fff0a0';
    c.beginPath();
    c.arc(14, -3.6, 1.3, 0, TAU);
    c.arc(14, 3.6, 1.3, 0, TAU);
    c.fill();
  }
  c.restore();
}

function drawManagerBody(c, b, opt = {}) {
  if (b.id === 'cathy') drawCathyBody(c, b, opt);
  else if (b.id === 'frank') drawFrankBody(c, b, opt);
  else if (b.id === 'ivan') drawIvanBody(c, b, opt);
  else if (b.id === 'melanie') drawMelanieBody(c, b, opt);
  else if (b.id === 'rita') drawRitaBody(c, b, opt);
  else if (b.id === 'marc') drawMarcBody(c, b, opt);
  else drawBigBossBody(c, b, opt);
}

function drawStunStars(b) {
  ctx.save();
  ctx.translate(b.x, b.y - b.r - 18);
  for (let i = 0; i < 3; i++) {
    const a = game.time * 4 + (i * TAU) / 3;
    ctx.save();
    ctx.translate(Math.cos(a) * 17, Math.sin(a) * 5);
    ctx.rotate(a);
    starPath(ctx, 0, 0, 5.5, 2.5, 4);
    ctx.fillStyle = '#ffe27a';
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawVanishSwirl(b) {
  const t = game.time;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.globalAlpha = 0.85;
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = `rgba(213,139,255,${0.6 - k * 0.16})`;
    ctx.lineWidth = 3 - k * 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, 16 + k * 9, t * (3 + k), t * (3 + k) + 2.2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(213,139,255,.16)';
  ctx.beginPath();
  ctx.arc(0, 0, 12 + Math.sin(t * 20) * 2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawSpeechBubble(b) {
  if (!b.speech || !(b.speechLife > 0)) return;
  const age = (b.speechMax || 1.2) - b.speechLife;
  const a = clamp(Math.min(b.speechLife / 0.22, age / 0.1 + 0.15), 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = '700 14px "Barlow", "Trebuchet MS", sans-serif';
  const w = ctx.measureText(b.speech).width + 22;
  const bx = clamp(b.x - w / 2, 10, W - w - 10);
  const by = Math.max(8, b.y - b.r - 58);
  ctx.fillStyle = '#fff6e4';
  ctx.strokeStyle = 'rgba(0,0,0,.36)';
  ctx.lineWidth = 2;
  rr(ctx, bx, by, w, 28, 8);
  ctx.fill();
  ctx.stroke();
  const tipX = clamp(b.x, bx + 12, bx + w - 12);
  ctx.beginPath();
  ctx.moveTo(tipX - 7, by + 27);
  ctx.lineTo(tipX, by + 38);
  ctx.lineTo(tipX + 7, by + 27);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1b2027';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.speech, bx + w / 2, by + 14.5);
  ctx.restore();
}
