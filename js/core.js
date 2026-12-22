'use strict';

/* ---------- Constants ---------- */
const W = 1000;
const H = 620;
const TAU = Math.PI * 2;
const WALL_H = 116;
const ARENA = { left: 28, top: 140, right: 972, bottom: 606 };
const START = { x: 226, y: 402 };
const PLAYER_SPEED = 262;
const DASH_SPEED = 690;
const DASH_TIME = 0.16;
const DASH_CD = 1.0;
const OT_TIME = 0.7;
const OT_RADIUS = 240;
const BEST_KEY = 'shiftShowdownBest_v1';
const MUTE_KEY = 'shiftShowdownMuted_v1';

const OBSTACLES = [
  { x: 48, y: 160, w: 154, h: 64, type: 'shelf' },
  { x: 798, y: 160, w: 154, h: 64, type: 'shelf' },
  { x: 44, y: 500, w: 140, h: 86, type: 'pallet' },
  { x: 816, y: 500, w: 140, h: 86, type: 'pallet' }
];

const BOSSES = [
  {
    id: 'cathy', name: 'Clipboard Cathy', title: 'TEAM LEAD', hp: 220, speed: 104, r: 24, mass: 1,
    bonus: 500, accent: '#ffb238', quote: "Let's touch base. In private.", spawn: { x: 768, y: 404 }
  },
  {
    id: 'frank', name: 'Forklift Frank', title: 'SHIFT SUPERVISOR', hp: 290, speed: 100, r: 30, mass: 0.55,
    bonus: 800, accent: '#ffd447', quote: "Beep beep. You're in my lane.", spawn: { x: 760, y: 392 }
  },
  {
    id: 'ivan', name: 'Inventory Ivan', title: 'STOCK AUDITOR', hp: 320, speed: 108, r: 26, mass: 0.9,
    bonus: 1000, accent: '#6fd6a0', quote: 'I counted every box. You are one short.', spawn: { x: 762, y: 398 }
  },
  {
    id: 'melanie', name: 'Meeting Melanie', title: 'REGIONAL MANAGER', hp: 350, speed: 118, r: 23, mass: 1.05,
    bonus: 1200, accent: '#d58bff', quote: "Let's circle back to your performance.", spawn: { x: 770, y: 402 }
  },
  {
    id: 'rita', name: 'Loss Prevention Rita', title: 'LOSS PREVENTION', hp: 410, speed: 110, r: 25, mass: 0.8,
    bonus: 1600, accent: '#6fb9ff', quote: 'That looks like a return. Receipt, please.', spawn: { x: 764, y: 396 }
  },
  {
    id: 'marc', name: 'Pulsating Vain', title: 'BRAND MANAGER', hp: 440, speed: 114, r: 27, mass: 0.75,
    bonus: 1800, accent: '#ff5fa8', quote: "It's Marc. M-A-R-C. Say it like you mean it.", spawn: { x: 760, y: 396 }
  },
  {
    id: 'bigboss', name: 'The Big Boss', title: 'VP OF OPERATIONS', hp: 480, speed: 112, r: 29, mass: 0.5,
    bonus: 2000, accent: '#ff6257', quote: 'My office. Now.', spawn: { x: 758, y: 396 }
  }
];

/* ---------- Small helpers ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function turnToward(cur, target, maxStep) {
  const d = angleDiff(target, cur);
  return cur + clamp(d, -maxStep, maxStep);
}

function easeOut(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

function hexToRgb(hex) {
  let h = String(hex).replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbaHex(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

function rr(c, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r === undefined ? 4 : r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function starPath(c, x, y, outer, inner, points = 4, rot = 0) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmt(n) {
  return Math.max(0, Math.round(n)).toString().padStart(5, '0');
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/* ---------- Saved data ---------- */
function loadBest() {
  try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (err) { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch (err) { /* private mode */ }
}
function loadMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (err) { return false; }
}
function saveMuted(v) {
  try { localStorage.setItem(MUTE_KEY, v ? '1' : '0'); } catch (err) { /* private mode */ }
}

/* ---------- Shared game state ---------- */
const player = {
  x: START.x, y: START.y, r: 17, facing: 0, hp: 100, maxHp: 100, momentum: 0,
  invuln: 0, hurtTimer: 0, dashCd: 0, dashTimer: 0, dashDirX: 1, dashDirY: 0,
  attackCooldown: 0, attackAnim: 0, attackDur: 0.22, attackHeavy: false, punchIndex: 0,
  pendingHit: null, moving: false, walkTime: 0, kbX: 0, kbY: 0, trailTimer: 0,
  otTimer: 0, otProgress: 0, otRadius: 0, otHit: false, animTime: 0
};

const game = {
  state: 'title', time: 0, titleTime: 0,
  score: 0, best: loadBest(), bestAtStart: 0, newBest: false,
  roundIndex: 0, boss: null, phase: 'intro', phaseTimer: 0,
  hazards: [], projectiles: [], rings: [], blasts: [], decals: [], particles: [], floaters: [], pickups: [], trails: [],
  combo: 0, comboTimer: 0, comboBest: 0, hitsLanded: 0, managersDown: 0, coffee: 0, damageTaken: 0,
  shake: 0, hitstop: 0, flash: 0, damageFlash: 0, otFlash: 0, pickupTimer: 7.5,
  bannerTimer: null, bannerHideTimer: null
};

const keys = new Set();
const touchMoves = new Map();
let touchPunchHeld = false;
let mouseHeld = false;
let mousePos = { x: 500, y: 360 };
let canvasPointerId = null;

/* ---------- DOM references ---------- */
const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const ui = {
  titleOverlay: $('titleOverlay'), pauseOverlay: $('pauseOverlay'), gameoverOverlay: $('gameoverOverlay'), victoryOverlay: $('victoryOverlay'),
  startBtn: $('startBtn'), resumeBtn: $('resumeBtn'), restartBtn: $('restartBtn'), retryBtn: $('retryBtn'), playAgainBtn: $('playAgainBtn'),
  soundBtn: $('soundBtn'), pauseBtn: $('pauseBtn'),
  scoreVal: $('scoreVal'), bestVal: $('bestVal'), bossRound: $('bossRound'), bossTitle: $('bossTitle'), bossName: $('bossName'),
  bossHpText: $('bossHpText'), bossBar: $('bossBar'), bossBarFill: $('bossBarFill'),
  comboBox: $('comboBox'), comboMult: $('comboMult'), comboLabel: $('comboLabel'),
  playerHud: $('playerHud'), hpVal: $('hpVal'), hpFill: $('hpFill'), otVal: $('otVal'), otFill: $('otFill'),
  banner: $('banner'), bannerTag: $('bannerTag'), bannerTitle: $('bannerTitle'), bannerSub: $('bannerSub'),
  dashHint: $('dashHint'), otHint: $('otHint'),
  goScore: $('goScore'), goManagers: $('goManagers'), goCombo: $('goCombo'), goBest: $('goBest'), goNewBest: $('goNewBest'),
  vicGrade: $('vicGrade'), vicGradeText: $('vicGradeText'), vicScore: $('vicScore'), vicNewBest: $('vicNewBest'),
  vicCombo: $('vicCombo'), vicTime: $('vicTime'), vicBest: $('vicBest'),
  touchBar: $('touchBar'), tPunch: $('tPunch'), tDash: $('tDash'), tOvertime: $('tOvertime'), stage: $('stage')
};

let dpr = 1;
let sceneCanvas = null;
