'use strict';

/* Floor hazards, projectiles, pickups, particles and floating score text. */

function drawDecals() {
  for (const d of game.decals) {
    const k = clamp(d.life / d.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = k;
    const g = ctx.createRadialGradient(d.x, d.y, d.r * 0.2, d.x, d.y, d.r);
    g.addColorStop(0, 'rgba(3,6,9,.38)');
    g.addColorStop(0.75, 'rgba(3,6,9,.18)');
    g.addColorStop(1, 'rgba(3,6,9,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,12,16,.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = i * 1.31 + 0.4;
      ctx.moveTo(d.x + Math.cos(a) * d.r * 0.12, d.y + Math.sin(a) * d.r * 0.12);
      ctx.lineTo(d.x + Math.cos(a + 0.25) * d.r * 0.6, d.y + Math.sin(a + 0.25) * d.r * 0.6);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawOvertimeRing() {
  if (player.otTimer <= 0) return;
  const prog = clamp(player.otProgress, 0, 1);
  const rad = 40 + easeOut(prog) * 200;
  const a = clamp(player.otTimer / 0.45, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(player.x, player.y, rad * 0.55, player.x, player.y, rad);
  g.addColorStop(0, 'rgba(255,200,70,0)');
  g.addColorStop(0.72, 'rgba(255,200,70,.18)');
  g.addColorStop(0.93, 'rgba(255,226,122,.58)');
  g.addColorStop(1, 'rgba(255,226,122,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(player.x, player.y, rad, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,238,166,.95)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, rad - 4, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawHazards() {
  for (const h of game.hazards) drawHazard(h);
}

function drawHazard(h) {
  const t = game.time;
  if (h.type === 'lane') {
    const a = h.phase === 'delay' ? 1 : clamp(h.timer / 0.16, 0, 1);
    const rgb = hexToRgb(h.color);
    const col = (al) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${al})`;
    const w = h.width;
    const len = h.length;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.angle);
    if (h.kind === 'aim') {
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, col(0.32 * a));
      g.addColorStop(0.8, col(0.14 * a));
      g.addColorStop(1, col(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, -w / 2, len, w);
      ctx.strokeStyle = col(0.62 * a);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(0, -w / 2); ctx.lineTo(len, -w / 2);
      ctx.moveTo(0, w / 2); ctx.lineTo(len, w / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const pulse = 0.72 + 0.28 * Math.sin(t * 20);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, col(0.3 * a * pulse));
      g.addColorStop(0.75, col(0.12 * a * pulse));
      g.addColorStop(1, col(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, -w / 2, len, w);
      ctx.strokeStyle = col(0.86 * a);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -w / 2); ctx.lineTo(len, -w / 2);
      ctx.moveTo(0, w / 2); ctx.lineTo(len, w / 2);
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = `rgba(255,245,220,${0.23 * a})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'square';
      const spacing = 64;
      const off = (t * 240) % spacing;
      ctx.beginPath();
      for (let x = off; x < len - 20; x += spacing) {
        ctx.moveTo(x - 16, -w / 2 + 12);
        ctx.lineTo(x + 8, 0);
        ctx.lineTo(x - 16, w / 2 - 12);
      }
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = col(0.9 * a);
      ctx.beginPath();
      ctx.moveTo(len - 4, 0);
      ctx.lineTo(len - 26, -12);
      ctx.lineTo(len - 26, 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const rgb = hexToRgb(h.color);
  const col = (al) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${al})`;
  ctx.save();
  if (h.phase === 'delay') {
    const prog = clamp(1 - h.timer / Math.max(0.001, h.total), 0, 1);
    const pulse = 0.72 + 0.28 * Math.sin(t * 16);
    ctx.fillStyle = col(0.16 * pulse);
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill();
    ctx.fillStyle = col(0.15 + 0.1 * pulse);
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * Math.sqrt(prog), 0, TAU); ctx.fill();
    ctx.strokeStyle = col(0.95);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,230,.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -t * 30;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r - 6, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    if (h.kind === 'invite') {
      const w = Math.max(18, h.r * 0.44);
      const hh = w * 0.66;
      ctx.strokeStyle = 'rgba(255,246,230,.88)';
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      rr(ctx, h.x - w / 2, h.y - hh / 2, w, hh, 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(h.x - w / 2, h.y - hh / 2);
      ctx.lineTo(h.x, h.y + hh * 0.1);
      ctx.lineTo(h.x + w / 2, h.y - hh / 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,246,230,.86)';
      ctx.font = `900 ${Math.round(h.r * 0.6)}px "Barlow Condensed", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', h.x, h.y + 2);
    }
  } else {
    const k = clamp(h.timer / Math.max(0.001, h.blastDur || 0.28), 0, 1);
    ctx.fillStyle = col(0.38 * k);
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (1 + 0.06 * (1 - k)), 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,250,235,${0.34 * k})`;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.55 * (1 - 0.2 * (1 - k)), 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(255,240,220,${0.9 * k})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (1 + 0.04 * (1 - k)), 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function drawBlasts() {
  for (const b of game.blasts) {
    const k = clamp(b.life / b.maxLife, 0, 1);
    const rgb = hexToRgb(b.color);
    ctx.save();
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.3 * k})`;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1.05 + 0.1 * (1 - k)), 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(255,245,225,${0.8 * k})`;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 + 0.06 * (1 - k)), 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

function drawRings() {
  for (const r of game.rings) {
    const fade = clamp((r.maxR - r.r) / 55, 0, 1);
    ctx.save();
    ctx.globalAlpha = 0.95 * fade;
    const col = r.color || '#ff7a46';
    ctx.strokeStyle = rgbaHex(col, .2);
    ctx.lineWidth = r.thickness + 16;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgbaHex(col, .9);
    ctx.lineWidth = r.thickness;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,232,170,.95)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r + r.thickness * 0.28, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

function drawPickups() {
  for (const pk of game.pickups) {
    const bob = Math.sin(pk.age * 3.2) * 2.2;
    const fade = pk.age > pk.life - 2 ? clamp((pk.life - pk.age) / 2, 0, 1) : 1;
    const pulse = 0.5 + 0.5 * Math.sin(pk.age * 4.5);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(pk.x, pk.y + bob);
    ctx.strokeStyle = `rgba(255,210,71,${0.35 + 0.3 * pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 22 + pulse * 4, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(5,9,13,.32)';
    ctx.beginPath(); ctx.ellipse(0, 22, 15, 6, 0, 0, TAU); ctx.fill();
    c_cup();
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.25 * Math.sin(pk.age * 5)})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const s of [-4, 4]) {
      ctx.beginPath();
      ctx.moveTo(s, -21);
      ctx.quadraticCurveTo(s + 3, -27, s, -32);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.font = '800 12px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(5,9,13,.82)';
    ctx.lineWidth = 4;
    ctx.strokeText('COFFEE +HP', pk.x, pk.y - 46 + bob);
    ctx.fillStyle = 'rgba(255,236,190,.96)';
    ctx.fillText('COFFEE +HP', pk.x, pk.y - 46 + bob);
    ctx.restore();
  }

  function c_cup() {
    rr(ctx, -10, -8, 20, 26, 5);
    ctx.fillStyle = '#f7f0e2';
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,20,10,.35)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    rr(ctx, -9, -1, 18, 11, 2);
    ctx.fillStyle = '#ffb238';
    ctx.fill();
    rr(ctx, -12, -15, 24, 9, 4);
    ctx.fillStyle = '#5b3520';
    ctx.fill();
    rr(ctx, -9, -17, 18, 5, 2.5);
    ctx.fillStyle = '#7c4b2e';
    ctx.fill();
  }
}

function drawProjectiles() {
  for (const q of game.projectiles) {
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(3, 7, q.r * 1.1, q.r * 0.65, 0, 0, TAU); ctx.fill();
    ctx.rotate(q.spin);
    if (q.kind === 'box') {
      const s = q.r * 1.75;
      rr(ctx, -s / 2, -s / 2, s, s, 3);
      ctx.fillStyle = '#b9773f';
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,20,6,.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, 2.5);
      ctx.fillStyle = '#e7c188';
      ctx.fillRect(-s * 0.07, -s / 2, s * 0.14, s);
      ctx.fillStyle = '#f5efe2';
      ctx.fillRect(-s * 0.34, s * 0.06, s * 0.3, s * 0.24);
      ctx.fillStyle = 'rgba(20,14,8,.55)';
      ctx.fillRect(-s * 0.3, s * 0.12, 2, s * 0.12);
      ctx.fillRect(-s * 0.24, s * 0.12, 1.5, s * 0.12);
      ctx.fillRect(-s * 0.18, s * 0.12, 2, s * 0.12);
    } else {
      const w = q.r * 1.9;
      const hh = q.r * 1.35;
      rr(ctx, -w / 2, -hh / 2, w, hh, 2);
      ctx.fillStyle = '#f7f2e6';
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,30,40,.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#9fb7d4';
      for (let k = 0; k < 3; k++) ctx.fillRect(-w / 2 + 4, -hh / 2 + 4 + k * 4, w * (k === 2 ? 0.45 : 0.62), 1.6);
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath(); ctx.arc(w * 0.25, hh * 0.1, 2.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function drawParticles() {
  for (const p of game.particles) {
    const k = clamp(p.life / p.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(0, 0, p.size * 0.55 + 0.6, 0, TAU); ctx.fill();
    } else if (p.kind === 'star') {
      starPath(ctx, 0, 0, p.size * 1.25, p.size * 0.5, 4);
      ctx.fillStyle = p.color;
      ctx.fill();
    } else if (p.kind === 'paper') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 1.35, -p.size * 0.85, p.size * 2.7, p.size * 1.7);
      ctx.strokeStyle = 'rgba(20,25,35,.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-p.size * 1.35, -p.size * 0.85, p.size * 2.7, p.size * 1.7);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(0, 0, p.size * (1.1 + (1 - k) * 0.6), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloaters() {
  for (const f of game.floaters) {
    const k = clamp(f.life / f.maxLife, 0, 1);
    const pop = k > 0.8 ? 1 + (k - 0.8) * 2.4 : 1;
    ctx.save();
    ctx.globalAlpha = clamp(f.life / 0.25, 0, 1);
    ctx.translate(f.x, f.y);
    ctx.scale(pop, pop);
    ctx.font = `800 ${f.size}px "Barlow Condensed", Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(8,12,16,.82)';
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
}

function drawSpeech() {
  const b = game.boss;
  if (b && b.state !== 'dead') drawSpeechBubble(b);
}
