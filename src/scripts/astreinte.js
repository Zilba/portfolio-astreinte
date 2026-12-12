// Astreinte : jeu de tir à la première personne, moteur de lancer de rayons sans bibliothèque.
// Textures, créatures, sons et musique sont générés par ce fichier.
const $ = (id) => document.getElementById(id);
const L = JSON.parse($('strings').textContent);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

// ===== Réglages =====
const PLAYER = { speed: 4.7, dash: 15, dashTime: 0.16, dashWait: 1.1, radius: 0.24 };
const WEAPONS = [
  { wait: 0.13, damage: 13, pellets: 1, spread: 0.018, kick: 0.35 },
  { wait: 0.72, damage: 11, pellets: 9, spread: 0.11, kick: 1, push: 5, ammo: 6, max: 30 },
  { wait: 0.85, damage: 130, kick: 1.2, ammo: 3, max: 12, rocket: true },
];
const FOES = {
  bug:  { hp: 28, speed: 3.5, size: 0.55, r: 0.28, points: 100, goo: 0xff54d08a },
  leak: { hp: 52, speed: 1.9, size: 0.62, r: 0.3, z: 0.16, points: 200, goo: 0xffe0a03c },
  drip: { hp: 14, speed: 3, size: 0.34, r: 0.18, z: 0.1, points: 50, goo: 0xffe0a03c },
  loop: { hp: 75, speed: 2.2, size: 0.72, r: 0.32, points: 300, goo: 0xff3c8cf0 },
  boss: { hp: 2300, speed: 1.5, size: 0.97, wide: 1.45, r: 0.62, points: 5000, goo: 0xff4a48e2 },
};

// =====================================================================
// CARTE
// =====================================================================
const MW = 36, MH = 33;
const PANEL = 1, RACK = 2, PIPES = 3, CONSOLE = 4, CONSOLE_ON = 5, PILLAR = 6, DOOR = 8;
let map, doors, consoles;
const START = [18, 29], ARENA = { x: 16, y: 2, w: 16, h: 9 }, BOSS_AT = [26, 6.5], LOCKED = [18, 13];

function buildMap() {
  map = new Uint8Array(MW * MH).fill(PANEL);
  doors = new Map();
  const carve = (x, y, w, h, v = 0) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) map[j * MW + i] = v; };
  const room = (x, y, w, h, wall) => { carve(x - 1, y - 1, w + 2, h + 2, wall); carve(x, y, w, h); };
  room(2, 13, 8, 15, RACK); room(26, 13, 8, 15, PANEL); room(4, 2, 10, 8, PIPES); room(16, 2, 16, 9, PIPES);
  room(12, 16, 12, 9, PANEL); room(15, 27, 6, 4, PANEL); room(26, 29, 3, 2, PIPES);
  carve(17, 25, 1, 2); carve(10, 20, 2, 1); carve(24, 20, 2, 1); carve(5, 10, 1, 3); carve(13, 10, 1, 6); carve(18, 11, 1, 5); carve(27, 28, 1, 1);
  for (const x of [4, 7]) { carve(x, 15, 1, 4, RACK); carve(x, 22, 1, 4, RACK); }
  carve(28, 16, 4, 1, RACK); carve(28, 24, 4, 1, RACK); carve(29, 20, 2, 1, RACK);
  for (const [x, y] of [[14, 18], [21, 18], [14, 22], [21, 22], [7, 4], [10, 7], [20, 4], [20, 8], [27, 4], [27, 8]]) carve(x, y, 1, 1, PILLAR);
  for (const [x, y, locked] of [[17, 26], [10, 20], [25, 20], [5, 11], [13, 12], [...LOCKED, true]]) { map[y * MW + x] = DOOR; doors.set(y * MW + x, { x, y, open: 0, locked: !!locked }); }
  consoles = [[1, 14, 2.6, 14.5], [34, 26, 33.4, 26.5], [9, 1, 9.5, 2.6]].map(([x, y, px, py]) => { map[y * MW + x] = CONSOLE; return { x, y, px, py, progress: 0, done: false, spawn: 0, count: 0 }; });
}

const solid = (x, y) => { const i = Math.floor(y) * MW + Math.floor(x), c = map[i]; return c === DOOR ? doors.get(i).open < 0.7 : c > 0; };
const free = (x, y, r) => !solid(x - r, y - r) && !solid(x + r, y - r) && !solid(x - r, y + r) && !solid(x + r, y + r);

// Déplace un corps en glissant le long des murs ; renvoie vrai s'il a heurté quelque chose
function move(b, dx, dy, r) {
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.15) || 1;
  let bumped = false;
  for (let i = 0; i < n; i++) {
    if (free(b.x + dx / n, b.y, r)) b.x += dx / n; else bumped = true;
    if (free(b.x, b.y + dy / n, r)) b.y += dy / n; else bumped = true;
  }
  return bumped;
}

const hit = { d: 0, side: 0, cell: 0, u: 0, i: 0 };
function cast(ox, oy, dx, dy) {
  dx ||= 1e-9; dy ||= 1e-9;
  let mx = Math.floor(ox), my = Math.floor(oy), d = 0, side = 0;
  const ax = Math.abs(1 / dx), ay = Math.abs(1 / dy), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
  let tx = (dx < 0 ? ox - mx : mx + 1 - ox) * ax, ty = (dy < 0 ? oy - my : my + 1 - oy) * ay;
  for (let n = 0; n < 90; n++) {
    if (tx < ty) { d = tx; tx += ax; mx += sx; side = 0; } else { d = ty; ty += ay; my += sy; side = 1; }
    const i = my * MW + mx, c = map[i];
    if (!c) continue;
    let shift = 0;
    if (c === DOOR) { // porte coulissante, au milieu de la case
      const half = d + (side ? ay : ax) / 2, w = side ? ox + half * dx : oy + half * dy;
      if (Math.floor(w) !== (side ? mx : my)) continue;
      shift = doors.get(i).open;
      if (w - Math.floor(w) < shift) continue;
      d = half;
    }
    const w = side ? ox + d * dx : oy + d * dy;
    hit.u = w - Math.floor(w) - shift; hit.cell = c; hit.i = i;
    break;
  }
  hit.d = Math.max(d, 1e-4); hit.side = side;
  return hit;
}
function sees(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
  return cast(a.x, a.y, dx / d, dy / d).d >= d;
}

// Distance de marche depuis chaque case jusqu'à une cible
function distances(x, y) {
  const out = new Int16Array(MW * MH).fill(-1), queue = [Math.floor(y) * MW + Math.floor(x)];
  out[queue[0]] = 0;
  for (let q = 0; q < queue.length; q++) for (const s of [1, -1, MW, -MW]) {
    const i = queue[q] + s;
    if (out[i] !== -1 || (map[i] && !(map[i] === DOOR && !doors.get(i).locked))) continue;
    out[i] = out[queue[q]] + 1; queue.push(i);
  }
  return out;
}
function nextStep(field, x, y) {
  const i = Math.floor(y) * MW + Math.floor(x);
  let best = i;
  for (const s of [1, -1, MW, -MW]) if (field[i + s] >= 0 && field[i + s] < field[best]) best = i + s;
  return [best % MW + 0.5, Math.floor(best / MW) + 0.5];
}

// =====================================================================
// IMAGES : textures et créatures dessinées par le code
// =====================================================================
function paint(size, build) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  build(g, size);
  return { size, px: new Uint32Array(g.getImageData(0, 0, size, size).data.buffer) };
}
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const oval = (g, c, x, y, rx, ry = rx) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
const path = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
const grain = (g, s, a) => { for (let i = 0; i < s * s / 3; i++) box(g, `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`, Math.floor(rand(0, s)), Math.floor(rand(0, s)), 1, 1); };

const rackTexture = (seed) => paint(64, (g) => {
  box(g, '#17211e', 0, 0, 64, 64); box(g, '#3b4a45', 0, 0, 3, 64); box(g, '#3b4a45', 61, 0, 3, 64);
  for (let y = 2; y < 62; y += 10) {
    box(g, '#2a3834', 5, y, 54, 8); box(g, '#45574f', 5, y, 54, 1);
    for (let x = 24; x < 56; x += 3) box(g, '#121a17', x, y + 3, 2, 3);
    for (let k = 0; k < 4; k++) box(g, (y * 7 + k * 5 + seed * 3) % 4 ? '#4fe08f' : (y + k + seed) % 3 ? '#1d4a35' : '#ffb52e', 8 + k * 4, y + 4, 2, 2);
  }
});
const consoleTexture = (on) => paint(64, (g) => {
  box(g, '#aab59f', 0, 0, 64, 64); grain(g, 64, 0.07);
  box(g, '#55635b', 6, 6, 52, 34); box(g, on ? '#0f3a26' : '#4a130b', 9, 9, 46, 28);
  if (on) { g.strokeStyle = '#6dffb0'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 23); g.lineTo(29, 31); g.lineTo(45, 14); g.stroke(); }
  else { path(g, '#ff6a3c', [[32, 11], [46, 34], [18, 34]]); box(g, '#4a130b', 30, 18, 4, 9); box(g, '#4a130b', 30, 29, 4, 3); }
  for (let x = 8; x < 56; x += 8) box(g, on ? '#3fbf7f' : '#e2472c', x, 45, 5, 5);
  box(g, '#55635b', 6, 54, 52, 5);
});
const doorTexture = (locked) => paint(64, (g) => {
  box(g, '#6f7d73', 0, 0, 64, 64); box(g, '#8a988c', 4, 4, 56, 56); grain(g, 64, 0.08);
  for (let x = -64; x < 64; x += 16) path(g, '#22261f', [[x, 38], [x + 8, 38], [x + 18, 26], [x + 10, 26]]);
  box(g, locked ? '#e2472c' : '#3fbf7f', 26, 10, 12, 8); box(g, '#4b574f', 0, 0, 3, 64); box(g, '#4b574f', 61, 0, 3, 64);
});
const TEX = {
  panel: paint(64, (g) => { box(g, '#8fa08d', 0, 0, 64, 64); grain(g, 64, 0.09); box(g, '#5e6f62', 0, 44, 64, 20); box(g, '#c9a13a', 0, 42, 64, 2); for (const x of [0, 32]) { box(g, '#5c6b5f', x, 0, 1, 64); for (const y of [5, 37, 58]) box(g, '#3f4b43', x + 4, y, 2, 2); } }),
  racks: [0, 1, 2, 3].map(rackTexture),
  pipes: paint(64, (g) => { box(g, '#47605d', 0, 0, 64, 64); grain(g, 64, 0.1); for (const [y, c] of [[8, '#7fa9a6'], [26, '#b56a3f'], [46, '#7fa9a6']]) { box(g, '#22312f', 0, y - 1, 64, 12); box(g, c, 0, y, 64, 9); box(g, 'rgba(255,255,255,.35)', 0, y + 2, 64, 2); for (const x of [12, 44]) box(g, '#2e3f3c', x, y - 2, 5, 13); } }),
  pillar: paint(64, (g) => { box(g, '#59665d', 0, 0, 64, 64); grain(g, 64, 0.1); for (let x = -64; x < 64; x += 20) path(g, '#e3a51f', [[x, 64], [x + 10, 64], [x + 26, 46], [x + 16, 46]]); box(g, '#39443d', 0, 44, 64, 2); }),
  door: doorTexture(false), locked: doorTexture(true), off: consoleTexture(false), on: consoleTexture(true),
  floor: paint(64, (g) => { box(g, '#59655c', 0, 0, 64, 64); grain(g, 64, 0.12); box(g, '#39433c', 0, 0, 64, 2); box(g, '#39433c', 0, 0, 2, 64); for (let y = 10; y < 60; y += 9) for (let x = 10; x < 60; x += 9) box(g, '#465148', x, y, 3, 3); }),
  ceiling: paint(64, (g) => { box(g, '#323d38', 0, 0, 64, 64); grain(g, 64, 0.1); box(g, '#222b27', 0, 0, 64, 3); box(g, '#222b27', 0, 0, 3, 64); }),
  lamp: paint(64, (g) => { box(g, '#323d38', 0, 0, 64, 64); box(g, '#f4ffe9', 14, 6, 36, 52); box(g, '#b9cdb4', 31, 6, 2, 52); }),
};

const eye = (g, x, y, r, c = '#ffdf4a') => { oval(g, c, x, y, r); oval(g, '#1a0d0a', x, y + r * 0.1, r * 0.35, r * 0.75); };
const ART = {
  bug: [0, 1].map((f) => paint(96, (g) => {
    g.strokeStyle = '#173d2a'; g.lineWidth = 5; g.lineCap = 'round';
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const l = (i + f) % 2 ? 6 : 0; g.beginPath(); g.moveTo(48 + d * 18, 56 + i * 8); g.lineTo(48 + d * (36 + i * 2), 46 + i * 12 - l); g.lineTo(48 + d * (41 + i * 2), 80 + i * 6 - l); g.stroke(); }
    oval(g, '#1f6b45', 48, 58, 29, 26); oval(g, '#3fbf7f', 48, 52, 26, 21); box(g, '#1f6b45', 46, 32, 4, 40);
    oval(g, '#b6ffd4', 36, 43, 6, 4); oval(g, '#14301f', 48, 73, 19, 14); eye(g, 40, 70, 7); eye(g, 57, 70, 7);
    path(g, '#f5f1e1', [[38, 82], [42, 94], [46, 83]]); path(g, '#f5f1e1', [[58, 82], [54, 94], [50, 83]]);
  })),
  leak: [0, 1].map((f) => paint(96, (g) => {
    const w = f * 3; g.fillStyle = '#2a7fc4'; g.beginPath(); g.moveTo(48, 2 + w); g.bezierCurveTo(60, 26, 88 - w, 38, 86 - w, 62); g.bezierCurveTo(84, 98, 12, 98, 10 + w, 62); g.bezierCurveTo(8 + w, 38, 36, 26, 48, 2 + w); g.fill();
    oval(g, '#5cc0f5', 48, 60, 29, 26); oval(g, '#d8f5ff', 32, 44, 7, 10); eye(g, 48, 56, 14, '#fff2c0'); oval(g, '#123a5c', 48, 80, 13, 4 + f * 3);
  })),
  loop: [0, 1, 2, 3].map((f) => paint(96, (g) => {
    g.translate(48, 48); g.rotate(f * TAU / 12); g.lineWidth = 17; g.strokeStyle = '#8a3a08'; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.stroke();
    g.lineWidth = 11; g.strokeStyle = '#f08c3c'; g.beginPath(); g.arc(0, 0, 34, 0.3, TAU - 0.3); g.stroke();
    for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); path(g, '#ffe3b0', [[40, -5], [48, 0], [40, 5]]); }
    g.rotate(-f * TAU / 12); eye(g, 0, 0, 16);
  })),
  boss: [0, 1].map((f) => paint(128, (g) => {
    box(g, '#23302c', 12, 4, 104, 120); box(g, '#9aa68e', 16, 8, 96, 112); grain(g, 128, 0.08);
    for (const x of [34, 94]) { oval(g, '#2b3833', x, 30, 16); oval(g, '#c9a13a', x, 30, 12); oval(g, '#2b3833', x + (f ? 5 : -5), 30, 3); oval(g, '#2b3833', x, 30 + (f ? -5 : 5), 3); }
    box(g, '#2a0c08', 26, 54, 76, 32); eye(g, 64, 70, 15, '#ff4a2c'); oval(g, '#ffd9a0', 58, 63, 3);
    for (let i = 0; i < 8; i++) path(g, '#f5f1e1', [[28 + i * 9, 94], [37 + i * 9, 94], [32.5 + i * 9, 106 + (i + f) % 2 * 4]]);
    g.strokeStyle = '#171f1c'; g.lineWidth = 5; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(64 + d * 50, 60); g.quadraticCurveTo(64 + d * 66, 80 + f * 8, 64 + d * 56, 118); g.stroke(); }
  })),
  orb: [0, 1].map((f) => paint(32, (g) => { oval(g, '#e2472c', 16, 16, 14 - f * 2); oval(g, '#ffb52e', 16, 16, 9); oval(g, '#fff6d0', 16, 16, 4 + f); })),
  rocket: [paint(32, (g) => { oval(g, '#2a7fc4', 16, 16, 13); oval(g, '#8fe0ff', 16, 16, 9); oval(g, '#fff', 16, 16, 4); })],
  coffee: [paint(64, (g) => { g.strokeStyle = '#f5f1e1'; g.lineWidth = 5; g.beginPath(); g.arc(47, 42, 8, 0, TAU); g.stroke(); path(g, '#f5f1e1', [[14, 28], [48, 28], [44, 60], [18, 60]]); oval(g, '#5a3218', 31, 29, 16, 5); box(g, '#e2472c', 27, 37, 8, 18); box(g, '#e2472c', 22, 42, 18, 8); for (const x of [24, 36]) box(g, 'rgba(255,255,255,.8)', x, 10, 3, 12); })],
  ammo: [paint(64, (g) => { box(g, '#2b3833', 8, 30, 48, 30); box(g, '#c9a13a', 11, 33, 42, 24); for (let i = 0; i < 4; i++) { box(g, '#8fe0ff', 13 + i * 10, 18, 7, 18); box(g, '#fff', 15 + i * 10, 18, 2, 18); } })],
  blower: [paint(64, (g) => { box(g, '#c9a13a', 4, 32, 40, 14); box(g, '#2b3833', 40, 28, 20, 22); path(g, '#2b3833', [[12, 46], [24, 46], [18, 62], [8, 62]]); oval(g, '#e2472c', 28, 28, 9); })],
  rollback: [paint(64, (g) => { box(g, '#2a7fc4', 4, 26, 52, 18); box(g, '#8fe0ff', 46, 22, 14, 26); path(g, '#2b3833', [[16, 44], [28, 44], [24, 62], [12, 62]]); oval(g, '#fff', 24, 35, 6); })],
};

// =====================================================================
// SON
// =====================================================================
const audio = { ctx: null, on: true, step: 0, next: 0 };
function initAudio() {
  if (audio.ctx) { audio.ctx.resume(); return; }
  try {
    const ctx = audio.ctx = new AudioContext(), out = ctx.createDynamicsCompressor();
    audio.master = ctx.createGain(); audio.master.gain.value = audio.on ? 0.55 : 0;
    audio.master.connect(out).connect(ctx.destination);
    audio.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = audio.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { audio.ctx = null; } // sans carte son, le jeu reste jouable
}
function tone(from, to, length, type, volume, at = 0) {
  const { ctx } = audio;
  if (!ctx || !audio.on) return;
  const t = at || ctx.currentTime, o = ctx.createOscillator(), e = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  e.gain.setValueAtTime(volume, t); e.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(e).connect(audio.master); o.start(t); o.stop(t + length);
}
function hiss(length, kind, freq, volume, at = 0) {
  const { ctx } = audio;
  if (!ctx || !audio.on) return;
  const t = at || ctx.currentTime, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain();
  n.buffer = audio.noise; n.loop = true; f.type = kind; f.frequency.value = freq;
  e.gain.setValueAtTime(volume, t); e.gain.exponentialRampToValueAtTime(0.0001, t + length);
  n.connect(f).connect(e).connect(audio.master); n.start(t, Math.random() * 0.5); n.stop(t + length);
}
const SFX = {
  shot0: () => { hiss(0.05, 'highpass', 2500, 0.35); tone(700, 160, 0.06, 'square', 0.12); },
  shot1: () => { hiss(0.32, 'lowpass', 1500, 0.95); tone(170, 40, 0.25, 'sawtooth', 0.45); },
  shot2: () => { tone(220, 900, 0.25, 'sawtooth', 0.25); hiss(0.25, 'bandpass', 900, 0.4); },
  boom: () => { hiss(0.7, 'lowpass', 700, 1); tone(130, 28, 0.6, 'sine', 0.8); },
  hurtFoe: () => tone(420, 250, 0.05, 'square', 0.08),
  kill: () => { hiss(0.2, 'bandpass', 700, 0.6); tone(300, 60, 0.22, 'square', 0.2); },
  hurt: () => { tone(160, 70, 0.22, 'sawtooth', 0.45); hiss(0.1, 'lowpass', 600, 0.5); },
  spit: () => tone(500, 180, 0.18, 'triangle', 0.25),
  item: () => [0, 0.07, 0.14].forEach((d, i) => tone(520 * (1 + i / 4), 520 * (1 + i / 4), 0.12, 'triangle', 0.3, audio.ctx ? audio.ctx.currentTime + d : 0)),
  dash: () => hiss(0.18, 'bandpass', 1800, 0.4),
  door: () => { tone(90, 130, 0.25, 'sawtooth', 0.12); hiss(0.25, 'bandpass', 500, 0.15); },
  empty: () => tone(900, 700, 0.03, 'square', 0.1),
  charge: () => tone(200, 800, 0.45, 'sawtooth', 0.15),
  done: () => [0, 0.1, 0.2, 0.3].forEach((d, i) => tone([392, 494, 587, 784][i], [392, 494, 587, 784][i], 0.25, 'square', 0.18, audio.ctx ? audio.ctx.currentTime + d : 0)),
  alarm: () => [0, 0.35, 0.7].forEach((d) => tone(520, 260, 0.3, 'sawtooth', 0.22, audio.ctx ? audio.ctx.currentTime + d : 0)),
};
const BASS = [40, 40, 0, 40, 43, 0, 40, 46, 0, 45, 40, 0, 38, 38, 0, 39];
const LEAD = [64, 0, 0, 67, 0, 0, 70, 69, 0, 0, 67, 0, 62, 0, 63, 0, 64, 0, 0, 71, 0, 0, 70, 67, 0, 0, 63, 0, 62, 0, 59, 0];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
setInterval(() => {
  const { ctx } = audio;
  if (!ctx || ctx.state !== 'running' || mode !== 'play') return;
  if (audio.next < ctx.currentTime) audio.next = ctx.currentTime + 0.05;
  const heat = s.boss ? 2 : s.foes.some((f) => f.awake) ? 1 : 0; // la musique suit l'action
  while (audio.next < ctx.currentTime + 0.14) {
    const t = audio.next, i = audio.step++, n = BASS[i % 16], lead = LEAD[i % 32];
    if (n && (heat || i % 4 === 0)) tone(hz(n), hz(n), 0.13, 'sawtooth', heat ? 0.17 : 0.1, t);
    if (heat && i % 4 === 0) tone(140, 42, 0.14, 'sine', 0.5, t);
    if (heat && i % 8 === 4) hiss(0.12, 'highpass', 1400, 0.2, t);
    if (heat && i % 2) hiss(0.03, 'highpass', 7000, 0.1, t);
    if (heat === 2 && lead) tone(hz(lead), hz(lead), 0.16, 'square', 0.07, t);
    audio.next += 60 / (heat === 2 ? 152 : 136) / 4;
  }
}, 30);

// =====================================================================
// PARTIE
// =====================================================================
let s, mode = 'menu'; // menu, play, pause, over, win
const keys = {}, look = { x: 0 }, stick = { x: 0, y: 0 };
let firing = false, sensitivity = 1;
try { sensitivity = Number(localStorage.getItem('astreinte-sens')) || 1; } catch {}

function newGame() {
  buildMap();
  s = {
    p: { x: START[0], y: START[1], a: -Math.PI / 2, hp: 100, dash: 0, dashWait: 0, dx: 0, dy: 0 },
    time: 0, score: 0, kills: 0, shots: 0, hits: 0, deaths: 0, combo: 0, comboTime: 0, over: 0,
    weapon: 0, owned: [true, false, false], ammo: [Infinity, 0, 0], wait: 0, recoil: 0, flash: 0, walk: 0,
    hurt: 0, shake: 0, freeze: 0, foes: [], shots3d: [], items: [], bits: [], field: null, fieldTime: 0, boss: null, message: 0,
  };
  const place = (type, list) => { for (const [x, y] of list) addFoe(type, x + 0.5, y + 0.5); };
  place('bug', [[13, 17], [22, 17], [16, 19], [3, 17], [5, 24], [8, 26], [27, 15], [32, 18], [27, 22], [6, 6], [12, 4]]);
  place('leak', [[18, 17], [8, 15], [32, 14], [12, 8]]);
  place('loop', [[29, 26], [5, 3]]);
  for (const [type, x, y] of [['blower', 18, 20], ['rollback', 27, 30], ['coffee', 12, 24], ['coffee', 9, 27], ['coffee', 33, 13], ['coffee', 4, 9], ['ammo', 23, 24], ['ammo', 2, 27], ['ammo', 26, 27], ['ammo', 13, 2], ['coffee', 16, 10], ['ammo', 31, 10], ['ammo', 31, 2]]) addItem(type, x + 0.5, y + 0.5);
  say(L.msg.start, 5);
}

function addFoe(type, x, y, awake = false) {
  const k = FOES[type], f = { type, x, y, hp: k.hp, awake, t: rand(0, 5), wait: rand(0.6, 1.6), vx: 0, vy: 0, hurt: 0, state: '', clock: 0 };
  s.foes.push(f);
  return f;
}
function addItem(type, x, y) { s.items.push({ type, x, y, t: rand(0, 6) }); }
function say(text, seconds = 2.5) { $('message').textContent = text; s.message = seconds; }
function spray(x, y, z, color, n, force = 3) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0.3, force); s.bits.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(0, force * 0.9), life: rand(0.3, 0.9), color }); }
}
function shake(v) { if (!calm) s.shake = Math.max(s.shake, v); }

function hurtPlayer(n) {
  const { p } = s;
  if (p.dash > 0 || p.hp <= 0) return;
  p.hp -= n; s.hurt = 0.4; shake(0.35); SFX.hurt();
  if (p.hp <= 0) { p.hp = 0; s.deaths++; finish('over'); }
}

function hurtFoe(f, n, ax = 0, ay = 0) {
  if (f.hp <= 0) return;
  f.hp -= n; f.hurt = 0.08; f.awake = true;
  if (f.type !== 'boss') { f.vx += ax; f.vy += ay; }
  const k = FOES[f.type];
  spray(f.x, f.y, (k.z || 0) + k.size * 0.5, k.goo, 4, 2);
  if (f.hp > 0) return SFX.hurtFoe();
  s.kills++;
  s.combo = s.comboTime > 0 ? s.combo + 1 : 1; s.comboTime = 3;
  s.score += k.points * Math.min(s.combo, 10);
  spray(f.x, f.y, 0.4, k.goo, 34, 4.5); spray(f.x, f.y, 0.4, 0xffffffff, 6, 4);
  s.freeze = calm ? 0 : 0.035; SFX.kill();
  if (s.combo && s.combo % 6 === 0) { s.over = 6; say(L.msg.over); SFX.done(); }
  if (f.type === 'leak') for (const d of [-0.3, 0.3]) if (free(f.x + d, f.y, 0.18)) addFoe('drip', f.x + d, f.y, true);
  if (f.type === 'boss') {
    s.score += Math.max(0, 600 - Math.floor(s.time)) * 10;
    SFX.boom(); shake(1); for (const o of s.foes) if (o !== f) o.hp = 0;
    s.shots3d = []; s.ending = 2.2; say(L.msg.win, 3);
  } else if (Math.random() < 0.2) addItem(s.p.hp < 50 || Math.random() < 0.45 ? 'coffee' : 'ammo', f.x, f.y);
}

function explode(x, y) {
  spray(x, y, 0.4, 0xffffd27a, 45, 6); spray(x, y, 0.4, 0xffffffff, 12, 5); SFX.boom(); shake(0.6); s.flash = 0.12;
  for (const f of [...s.foes]) { const d = Math.hypot(f.x - x, f.y - y); if (d < 2.4 + FOES[f.type].r) hurtFoe(f, WEAPONS[2].damage * (1 - d / 4), (f.x - x) / (d || 1) * 6, (f.y - y) / (d || 1) * 6); }
}

function shoot() {
  const { p } = s, w = WEAPONS[s.weapon];
  if (s.ammo[s.weapon] <= 0) { SFX.empty(); say(L.msg.empty, 1); s.weapon = 0; s.wait = 0.25; return; }
  s.ammo[s.weapon]--; s.wait = w.wait / (s.over > 0 ? 1.7 : 1); s.recoil = w.kick; s.flash = 0.06; s.shots++;
  SFX['shot' + s.weapon](); shake(w.kick * 0.18);
  if (w.rocket) { s.shots3d.push({ mine: true, x: p.x + Math.cos(p.a) * 0.3, y: p.y + Math.sin(p.a) * 0.3, z: 0.36, vx: Math.cos(p.a) * 13, vy: Math.sin(p.a) * 13 }); return; }
  let touched = false;
  for (let i = 0; i < w.pellets; i++) {
    const a = p.a + rand(-w.spread, w.spread), cx = Math.cos(a), cy = Math.sin(a);
    let best = cast(p.x, p.y, cx, cy).d, target = null;
    for (const f of s.foes) {
      const rx = f.x - p.x, ry = f.y - p.y, along = rx * cx + ry * cy;
      if (f.hp > 0 && along > 0 && along < best && Math.abs(rx * cy - ry * cx) < FOES[f.type].r + 0.06) { best = along; target = f; }
    }
    if (target) { touched = true; hurtFoe(target, w.damage * rand(0.85, 1.15), cx * (w.push || 0.6), cy * (w.push || 0.6)); }
    else if (best < 16) spray(p.x + cx * (best - 0.05), p.y + cy * (best - 0.05), rand(0.42, 0.56), 0xff9fe8ff, 2, 1.4);
  }
  if (touched) { s.hits++; $('cross').classList.add('hit'); s.cross = 0.08; }
}

function selectWeapon(i) { if (s.owned[i] && i !== s.weapon) { s.weapon = i; s.wait = 0.18; s.recoil = 0.7; } }

function update(dt) {
  const { p } = s;
  if (s.freeze > 0) { s.freeze -= dt; return; }
  s.time += dt;
  for (const k of ['hurt', 'flash', 'over', 'comboTime', 'wait']) s[k] = Math.max(0, s[k] - dt);
  s.shake = Math.max(0, s.shake - dt * 2); s.recoil = Math.max(0, s.recoil - dt * 6);
  if (s.cross > 0 && (s.cross -= dt) <= 0) $('cross').classList.remove('hit');
  if (s.message > 0 && (s.message -= dt) <= 0) $('message').textContent = '';
  if (!s.comboTime) s.combo = 0;
  if (s.ending && (s.ending -= dt) <= 0) return finish('win');

  // Joueur
  p.a += look.x * 0.0023 * sensitivity; look.x = 0;
  p.a += ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 2.8 * dt;
  let fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, st = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x;
  const len = Math.hypot(fw, st);
  if (len > 1) { fw /= len; st /= len; }
  const c = Math.cos(p.a), n = Math.sin(p.a), speed = PLAYER.speed * (s.over > 0 ? 1.25 : 1);
  const wx = (c * fw - n * st) * speed, wy = (n * fw + c * st) * speed, grip = 1 - Math.exp(-14 * dt);
  p.dx += (wx - p.dx) * grip; p.dy += (wy - p.dy) * grip;
  p.dashWait = Math.max(0, p.dashWait - dt);
  if ((keys.ShiftLeft || keys.Space || keys.dash) && !p.dashWait) {
    const a = len > 0.1 ? Math.atan2(wy, wx) : p.a;
    p.dash = PLAYER.dashTime; p.dashWait = PLAYER.dashWait; p.da = a; SFX.dash();
  }
  keys.dash = false;
  if (p.dash > 0) { p.dash -= dt; move(p, Math.cos(p.da) * PLAYER.dash * dt, Math.sin(p.da) * PLAYER.dash * dt, PLAYER.radius); }
  else move(p, p.dx * dt, p.dy * dt, PLAYER.radius);
  s.walk += Math.hypot(p.dx, p.dy) * dt;

  // Au doigt, le tir part seul dès qu'un ennemi est dans le viseur
  let trigger = firing || keys.KeyF;
  if (touch && !trigger) trigger = s.foes.some((f) => { const dx = f.x - p.x, dy = f.y - p.y, al = dx * c + dy * n; return al > 0 && al < 12 && Math.abs(dx * n - dy * c) < 0.4 && sees(p, f); });
  if (trigger && !s.wait) shoot();

  // Portes
  for (const d of doors.values()) {
    const near = (b) => Math.hypot(b.x - d.x - 0.5, b.y - d.y - 0.5) < 1.5;
    const want = !d.locked && (near(p) || s.foes.some((f) => f.awake && near(f)));
    if (want && d.open === 0 && near(p)) SFX.door();
    d.open = clamp(d.open + (want ? 3.5 : -2.5) * dt, 0, 1);
  }

  s.fieldTime -= dt;
  if (s.fieldTime <= 0) { s.fieldTime = 0.2; s.field = distances(p.x, p.y); }
  updateConsoles(dt);
  for (const f of [...s.foes]) updateFoe(f, dt);
  s.foes = s.foes.filter((f) => f.hp > 0);

  for (const o of s.shots3d) {
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (o.mine) {
      spray(o.x, o.y, 0.36, 0xfff5c05c, 1, 0.5);
      if (solid(o.x, o.y) || s.foes.some((f) => Math.hypot(f.x - o.x, f.y - o.y) < FOES[f.type].r + 0.15)) { o.gone = true; s.hits++; explode(o.x - o.vx * dt, o.y - o.vy * dt); }
    } else if (solid(o.x, o.y)) { o.gone = true; spray(o.x - o.vx * dt, o.y - o.vy * dt, 0.4, 0xff2c47e2, 5, 1.5); }
    else if (Math.hypot(p.x - o.x, p.y - o.y) < 0.34) { o.gone = true; hurtPlayer(o.damage); if (mode !== 'play') return; }
  }
  s.shots3d = s.shots3d.filter((o) => !o.gone);

  for (const i of s.items) {
    i.t += dt;
    if (Math.hypot(p.x - i.x, p.y - i.y) > 0.6 || !take(i.type)) continue;
    i.gone = true; SFX.item();
  }
  s.items = s.items.filter((i) => !i.gone);
  for (const b of s.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 9 * dt; if (b.z < 0.01) { b.z = 0.01; b.vx = b.vy = b.vz = 0; } b.life -= dt; }
  s.bits = s.bits.filter((b) => b.life > 0).slice(-500);
}

function take(type) {
  const { p } = s;
  if (type === 'coffee') { if (p.hp >= 100) return false; p.hp = Math.min(100, p.hp + 30); say(L.msg.coffee, 1.2); return true; }
  if (type === 'ammo') {
    if (!s.owned[1] && !s.owned[2]) return false;
    for (const i of [1, 2]) if (s.owned[i]) s.ammo[i] = Math.min(WEAPONS[i].max, s.ammo[i] + WEAPONS[i].ammo);
    say(L.msg.ammo, 1.2); return true;
  }
  const i = type === 'blower' ? 1 : 2;
  s.owned[i] = true; s.ammo[i] = WEAPONS[i].ammo * 2; selectWeapon(i); say(L.msg[type], 3);
  return true;
}

// Relancer une baie : rester à côté pendant que les bugs attaquent
function updateConsoles(dt) {
  const { p } = s;
  let shown = 0;
  for (const c of consoles) {
    if (c.done || Math.hypot(p.x - c.px, p.y - c.py) > 2.3) continue;
    if (!c.progress) { say(L.msg.hold, 3); SFX.alarm(); }
    c.progress += dt / 11; shown = c.progress; c.spawn -= dt;
    if (c.spawn <= 0 && s.foes.length < 22) {
      c.spawn = 1.35; c.count++;
      const type = c.count % 6 === 0 ? 'loop' : c.count % 3 === 0 ? 'leak' : 'bug';
      for (let n = 0; n < 40; n++) {
        const a = rand(0, TAU), d = rand(3.5, 7), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        if (x < 1 || y < 1 || x > MW - 1 || y > MH - 1 || !free(x, y, 0.35) || !(s.field[Math.floor(y) * MW + Math.floor(x)] > 0)) continue;
        addFoe(type, x, y, true); spray(x, y, 0.3, 0xff4a48e2, 18, 2.5); break;
      }
    }
    if (c.progress >= 1) {
      c.done = true; map[c.y * MW + c.x] = CONSOLE_ON; s.score += 1000; SFX.done();
      addItem('coffee', c.px, c.py); addItem('ammo', c.px, c.py);
      const left = consoles.filter((k) => !k.done).length;
      if (left) say(L.msg.left.replace('{n}', left), 3);
      else { doors.get(LOCKED[1] * MW + LOCKED[0]).locked = false; say(L.msg.core, 5); }
    }
  }
  $('hold').hidden = !shown;
  if (shown) $('hold-bar').style.width = `${Math.min(100, shown * 100)}%`;
  if (!s.boss && !s.ending && consoles.every((c) => c.done) && p.y < ARENA.y + ARENA.h - 0.4 && p.x > ARENA.x && p.x < ARENA.x + ARENA.w) {
    doors.get(LOCKED[1] * MW + LOCKED[0]).locked = true;
    s.boss = addFoe('boss', ...BOSS_AT, true); SFX.alarm(); say(L.msg.boss, 3);
  }
}

function foeShot(f, a, speed, damage) { s.shots3d.push({ x: f.x, y: f.y, z: 0.4, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, damage }); }

function updateFoe(f, dt) {
  const { p } = s, k = FOES[f.type];
  if (f.hp <= 0) return;
  f.t += dt; f.hurt = Math.max(0, f.hurt - dt);
  const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 0.01, seen = d < 14 && sees(f, p);
  if (!f.awake) { if (seen && d < 9) f.awake = true; else return; }
  f.wait -= dt; f.clock -= dt;
  let ux = dx / d, uy = dy / d, go = 1;
  const aim = Math.atan2(dy, dx);
  if (!seen && s.field) { const [x, y] = nextStep(s.field, f.x, f.y), l = Math.hypot(x - f.x, y - f.y) || 1; ux = (x - f.x) / l; uy = (y - f.y) / l; }

  if (f.type === 'bug' || f.type === 'drip') {
    if (seen && d > 1) { const z = Math.sin(f.t * 4) * 0.5; [ux, uy] = [ux - uy * z, uy + ux * z]; } // zigzag
    if (d < 0.75) { go = 0; if (f.wait <= 0) { f.wait = 0.75; hurtPlayer(f.type === 'bug' ? 8 : 4); } }
  } else if (f.type === 'leak') {
    if (seen) { if (d < 3.5) go = -0.8; else if (d < 7) { go = 0.7; [ux, uy] = [-uy, ux]; } }
    if (seen && f.wait <= 0) { f.wait = rand(1.5, 2.3); foeShot(f, aim + rand(-0.06, 0.06), 6, 10); SFX.spit(); }
  } else if (f.type === 'loop') {
    if (f.state === 'aim') { go = 0; if (f.clock <= 0) { f.state = 'rush'; f.clock = 0.85; f.a = aim; f.struck = false; } }
    else if (f.state === 'rush') {
      go = 0;
      const bumped = move(f, Math.cos(f.a) * 9.5 * dt, Math.sin(f.a) * 9.5 * dt, k.r);
      if (d < 0.75 && !f.struck) { f.struck = true; hurtPlayer(18); }
      if (bumped || f.clock <= 0) { f.state = 'dizzy'; f.clock = bumped ? 1.4 : 0.7; }
    } else if (f.state === 'dizzy') { go = 0; if (f.clock <= 0) f.state = ''; }
    else if (seen && d < 7 && f.wait <= 0) { f.state = 'aim'; f.clock = 0.55; f.wait = 2.6; SFX.charge(); }
  } else {
    const rage = f.hp < k.hp / 2;
    if (d < 3) go = -0.4;
    if (f.wait <= 0) {
      const turn = f.turn = (f.turn || 0) + 1;
      f.wait = rage ? 1.05 : 1.5;
      if (turn % 4 === 0) for (let i = 0; i < (rage ? 4 : 2); i++) { const x = f.x + rand(-2, 2), y = f.y + rand(-2, 2); if (s.foes.length < 14 && x > ARENA.x && x < ARENA.x + ARENA.w && y > ARENA.y && y < ARENA.y + ARENA.h && free(x, y, 0.3)) { addFoe('bug', x, y, true); spray(x, y, 0.3, 0xff4a48e2, 15, 2.5); } }
      else if (turn % 4 === 2) for (let i = 0; i < 18; i++) foeShot(f, i / 18 * TAU + f.t, 4.2, 9);
      else for (let i = -3; i <= 3; i++) foeShot(f, aim + i * 0.13, 7, 9);
      SFX.spit();
    }
  }
  for (const o of s.foes) if (o !== f) { const ox = f.x - o.x, oy = f.y - o.y, q = Math.hypot(ox, oy), m = k.r + FOES[o.type].r; if (q < m && q > 0.001) { f.vx += ox / q * 6 * dt * 4; f.vy += oy / q * 6 * dt * 4; } }
  move(f, (ux * k.speed * go + f.vx) * dt, (uy * k.speed * go + f.vy) * dt, k.r * 0.8);
  const slow = Math.exp(-6 * dt); f.vx *= slow; f.vy *= slow;
}

// =====================================================================
// AFFICHAGE
// =====================================================================
const canvas = $('view'), ctx = canvas.getContext('2d', { alpha: false });
const VH = 270, PLANE = 0.8;
let VW, frame, buf, depth, focal;
function resize() {
  VW = clamp(Math.round(VH * innerWidth / innerHeight), 150, 620);
  canvas.width = VW; canvas.height = VH;
  frame = ctx.createImageData(VW, VH); buf = new Uint32Array(frame.data.buffer); depth = new Float32Array(VW);
  focal = VW / 2 / PLANE;
  if (VW < VH) focal = VH / 2 / PLANE; // écran vertical : on garde des murs lisibles
}
const dim = (c, k) => ((((c & 0xff00ff) * k >>> 8) & 0xff00ff) | (((c & 0xff00) * k >>> 8) & 0xff00) | 0xff000000) >>> 0;

function render() {
  const { p } = s, plane = VW / 2 / focal, c = Math.cos(p.a), n = Math.sin(p.a), px = -n * plane, py = c * plane;
  const bob = calm ? 0 : Math.sin(s.walk * 2.6) * 2.5, horizon = VH / 2 + bob + (s.shake ? rand(-1, 1) * s.shake * 14 : 0);
  const glow = s.flash > 0 ? 90 : 0;
  const light = (d) => clamp(400 / (1 + d * 0.16) - 30 + glow / (1 + d * 0.5), 14, 256) | 0;

  for (let y = 0; y < VH; y++) { // sol et plafond
    const below = y + 0.5 > horizon, gap = Math.abs(y + 0.5 - horizon) + 0.01, d = 0.5 * focal / gap, k = light(d), row = y * VW;
    if (d > 40) { buf.fill(0xff0f1512, row, row + VW); continue; }
    let fx = p.x + d * (c - px), fy = p.y + d * (n - py);
    const ix = d * 2 * px / VW, iy = d * 2 * py / VW;
    for (let x = 0; x < VW; x++, fx += ix, fy += iy) {
      const lamp = !below && (Math.floor(fx) & 3) === 1 && Math.floor(fy) % 3 === 1;
      const tex = below ? TEX.floor : lamp ? TEX.lamp : TEX.ceiling;
      buf[row + x] = dim(tex.px[((fy * 64) & 63) * 64 + ((fx * 64) & 63)], lamp ? Math.min(256, k + 110) : k);
    }
  }
  const tick = Math.floor(s.time * 4);
  for (let x = 0; x < VW; x++) { // murs
    const cam = 2 * x / VW - 1, h = cast(p.x, p.y, c + px * cam, n + py * cam);
    depth[x] = h.d;
    const size = focal / h.d, top = horizon - size / 2, k = light(h.d) * (h.side ? 0.78 : 1) | 0;
    const tex = h.cell === RACK ? TEX.racks[(h.i + (h.i * 7 % 5 + tick >> 1)) & 3] : h.cell === PIPES ? TEX.pipes : h.cell === PILLAR ? TEX.pillar : h.cell === CONSOLE ? TEX.off : h.cell === CONSOLE_ON ? TEX.on : h.cell === DOOR ? (doors.get(h.i).locked ? TEX.locked : TEX.door) : TEX.panel;
    const u = clamp(h.u * 64 | 0, 0, 63), step = 64 / size, from = Math.max(0, Math.ceil(top)), to = Math.min(VH, Math.ceil(top + size));
    let v = (from - top) * step;
    for (let y = from; y < to; y++, v += step) buf[y * VW + x] = dim(tex.px[Math.min(63, v | 0) * 64 + u], k);
  }

  // Créatures, objets et tirs, du plus loin au plus proche
  const list = [];
  const add = (o, art, size, z = 0, wide = 1, white = false, bright = false) => {
    const rx = o.x - p.x, ry = o.y - p.y, ty = rx * c + ry * n;
    if (ty > 0.12) list.push({ ty, sx: VW / 2 + (ry * c - rx * n) / ty * focal, art, size, z, wide, white, bright });
  };
  for (const i of s.items) add(i, ART[i.type][0], 0.36, 0.06 + Math.sin(i.t * 3) * 0.04, 1, false, true);
  for (const f of s.foes) {
    const k = FOES[f.type], set = ART[f.type === 'drip' ? 'leak' : f.type], rate = f.state === 'rush' ? 24 : f.state === 'aim' ? 14 : f.state === 'dizzy' ? 2 : 6;
    add(f, set[Math.floor(f.t * rate) % set.length], k.size, (k.z || 0) + (k.z ? Math.sin(f.t * 3) * 0.06 : 0), k.wide, f.hurt > 0 || (f.state === 'aim' && Math.floor(f.t * 12) % 2 === 0));
  }
  for (const o of s.shots3d) add(o, o.mine ? ART.rocket[0] : ART.orb[Math.floor(s.time * 12) % 2], 0.26, o.z - 0.13, 1, false, true);
  list.sort((a, b) => b.ty - a.ty);
  for (const o of list) {
    const unit = focal / o.ty, h = o.size * unit, w = h * o.wide, bottom = horizon + unit * (0.5 - o.z), top = bottom - h, left = o.sx - w / 2, k = o.bright ? 256 : light(o.ty), S = o.art.size;
    const x1 = Math.min(VW, Math.ceil(left + w)), y0 = Math.max(0, Math.ceil(top)), y1 = Math.min(VH, Math.ceil(bottom));
    for (let x = Math.max(0, Math.ceil(left)); x < x1; x++) {
      if (o.ty >= depth[x]) continue;
      const u = Math.min(S - 1, (x - left) / w * S | 0);
      for (let y = y0; y < y1; y++) { const q = o.art.px[Math.min(S - 1, (y - top) / h * S | 0) * S + u]; if (q >>> 24 > 127) buf[y * VW + x] = o.white ? 0xffffffff : dim(q, k); }
    }
  }
  for (const b of s.bits) {
    const rx = b.x - p.x, ry = b.y - p.y, ty = rx * c + ry * n;
    if (ty < 0.15) continue;
    const x = VW / 2 + (ry * c - rx * n) / ty * focal | 0, y = horizon + focal / ty * (0.5 - b.z) | 0, z = clamp(focal / ty * 0.03 | 0, 1, 7);
    if (x < 0 || x >= VW || ty > depth[x]) continue;
    for (let j = Math.max(0, y); j < Math.min(VH, y + z); j++) for (let i = x; i < Math.min(VW, x + z); i++) buf[j * VW + i] = b.color;
  }
  ctx.putImageData(frame, 0, 0);
  drawWeapon(bob);
  if (s.boss) box(ctx, `rgba(226,50,30,${0.07 + (calm ? 0 : Math.sin(s.time * 4) * 0.04)})`, 0, 0, VW, VH);
  if (s.over > 0) { ctx.strokeStyle = 'rgba(255,181,46,.75)'; ctx.lineWidth = 5; ctx.strokeRect(0, 0, VW, VH); }
  if (s.hurt) box(ctx, `rgba(226,50,30,${s.hurt * (calm ? 0.4 : 0.9)})`, 0, 0, VW, VH);
}

function drawWeapon(bob) {
  const swing = calm ? 0 : Math.sin(s.walk * 1.3) * 6;
  ctx.save();
  ctx.translate(VW / 2 + 26 + swing, VH + 4 + Math.abs(bob) + s.recoil * 15);
  const fire = s.flash > 0.02 && s.recoil > 0.2;
  if (s.weapon === 0) { // agrafeuse à correctifs
    if (fire) { path(ctx, '#ffdf7a', [[-26, -88], [-20, -116], [-13, -94], [-2, -110], [-4, -86]]); }
    path(ctx, '#22302b', [[-30, 0], [-25, -84], [-3, -84], [26, 0]]); path(ctx, '#3fbf7f', [[-22, 0], [-21, -78], [-8, -78], [10, 0]]);
    path(ctx, '#b6ffd4', [[-20, 0], [-19, -74], [-16, -74], [-12, 0]]); box(ctx, '#c9d4c8', -25, -90, 22, 8); box(ctx, '#e2472c', -18, -40, 10, 8);
    path(ctx, '#d9a07c', [[4, 0], [8, -34], [30, -38], [46, 0]]);
  } else if (s.weapon === 1) { // souffleur
    if (fire) { oval(ctx, 'rgba(255,255,255,.55)', -16, -104, 34, 20); oval(ctx, '#ffdf7a', -16, -100, 17, 11); }
    path(ctx, '#22302b', [[-48, 0], [-38, -90], [6, -90], [34, 0]]); path(ctx, '#c9a13a', [[-38, 0], [-31, -80], [-2, -80], [18, 0]]); oval(ctx, '#22302b', -16, -90, 22, 9); oval(ctx, '#0c1210', -16, -91, 15, 6);
    for (const y of [-60, -44, -28]) box(ctx, '#7a5e17', -30, y, 34, 4);
    path(ctx, '#d9a07c', [[14, 0], [10, -30], [34, -34], [54, 0]]);
  } else { // lance-rollback
    if (fire) oval(ctx, '#8fe0ff', -10, -96, 30, 22);
    path(ctx, '#15415f', [[-46, 0], [-36, -78], [16, -78], [40, 0]]); path(ctx, '#2a7fc4', [[-34, 0], [-28, -70], [6, -70], [20, 0]]); oval(ctx, '#15415f', -10, -80, 27, 12); oval(ctx, s.wait ? '#123047' : '#8fe0ff', -10, -81, 18, 7);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-10, -38, 11, 0.6, 5.2); ctx.stroke(); path(ctx, '#fff', [[-4, -52], [6, -44], [-6, -40]]);
    path(ctx, '#d9a07c', [[16, 0], [14, -28], [38, -32], [58, 0]]);
  }
  ctx.restore();
}

const mini = $('map'), mg = mini.getContext('2d');
function drawMap() {
  const k = mini.width / MW;
  mg.clearRect(0, 0, mini.width, mini.height);
  for (let i = 0; i < map.length; i++) if (!map[i] || map[i] === DOOR) box(mg, map[i] ? (doors.get(i).locked ? '#e2472c' : '#c9a13a') : 'rgba(200,220,205,.35)', i % MW * k, Math.floor(i / MW) * k, k + 0.5, k + 0.5);
  const beat = Math.sin(s.time * 6) + 1;
  for (const c of consoles) oval(mg, c.done ? '#3fbf7f' : '#ff6a3c', (c.x + 0.5) * k, (c.y + 0.5) * k, c.done ? 3 : 3.5 + beat);
  if (consoles.every((c) => c.done) && !s.boss) oval(mg, '#ff6a3c', 24 * k, 6.5 * k, 4 + beat);
  for (const f of s.foes) if (f.awake) oval(mg, '#ff9a8a', f.x * k, f.y * k, 1.8);
  const { p } = s;
  path(mg, '#fff', [0, 2.5, -2.5].map((a) => [p.x * k + Math.cos(p.a + a) * 6, p.y * k + Math.sin(p.a + a) * 6]));
}

function put(id, text) { const el = $(id); if (el.textContent !== text) el.textContent = text; }
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function hud() {
  put('hp', String(Math.ceil(s.p.hp))); $('hp').classList.toggle('low', s.p.hp < 35);
  put('gun', L.guns[s.weapon]); put('ammo', s.weapon ? String(s.ammo[s.weapon]) : '∞');
  put('score', s.score.toLocaleString(L.locale)); put('time', clock(s.time));
  put('combo', s.combo > 1 ? `x${Math.min(s.combo, 10)}` : '');
  const done = consoles.filter((c) => c.done).length;
  put('goal', s.boss ? L.goal.boss : done < 3 ? `${L.goal.racks} ${done}/3` : L.goal.core);
  $('boss').hidden = !s.boss || !!s.ending;
  if (s.boss) $('boss-bar').style.width = `${Math.max(0, s.boss.hp / FOES.boss.hp * 100)}%`;
  $('dash').style.transform = `scaleX(${1 - s.p.dashWait / PLAYER.dashWait})`;
}

// =====================================================================
// MENUS ET COMMANDES
// =====================================================================
function panel(title, text, button, report) {
  $('title').textContent = title; $('text').textContent = text; $('play').textContent = button;
  $('report').replaceChildren(...(report || []).flatMap(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; return [a, b]; }));
  $('report').hidden = !report; $('help').hidden = !!report;
  $('panel').hidden = false;
}
function finish(result) {
  mode = result; firing = false;
  document.exitPointerLock?.();
  if (result === 'over') return panel(L.over.title, L.over.text, L.over.button, null);
  SFX.done();
  let best = 0;
  try { best = Number(localStorage.getItem('astreinte-best')) || 0; if (s.score > best) localStorage.setItem('astreinte-best', s.score); } catch {}
  const rank = s.deaths === 0 && s.time < 300 ? 'S' : s.deaths === 0 ? 'A' : s.deaths < 3 ? 'B' : 'C';
  const r = L.report;
  panel(L.win.title, L.win.text, L.win.button, [[r.rank, rank], [r.time, clock(s.time)], [r.kills, String(s.kills)], [r.accuracy, `${Math.round(s.hits / Math.max(1, s.shots) * 100)} %`], [r.deaths, String(s.deaths)], [r.score, s.score.toLocaleString(L.locale)], [r.best, Math.max(best, s.score).toLocaleString(L.locale)]]);
}
function respawn() { // on reprend avec sa progression, les ennemis proches sont repoussés
  const { p } = s;
  [p.x, p.y] = s.boss ? [18.5, 9.5] : START; p.a = s.boss ? -0.4 : -Math.PI / 2;
  p.hp = 100; p.dx = p.dy = p.dash = p.dashWait = 0; s.hurt = 0; s.shots3d = []; s.combo = 0;
  s.foes = s.foes.filter((f) => f.type === 'boss' || Math.hypot(f.x - p.x, f.y - p.y) > 6);
  s.fieldTime = 0;
}
function lock() {
  if (touch) return;
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {}
}
function play() {
  initAudio();
  if (mode === 'over') respawn(); else if (mode === 'win') newGame();
  mode = 'play'; $('panel').hidden = true; $('play').blur(); look.x = 0;
  lock();
}
function pause() {
  if (mode !== 'play') return;
  mode = 'pause'; firing = false; for (const k in keys) keys[k] = false;
  panel(L.pause.title, L.pause.text, L.pause.button, null);
}

$('play').addEventListener('click', play);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', pause);
addEventListener('mousemove', (e) => { if (document.pointerLockElement) look.x += clamp(e.movementX, -250, 250); });
canvas.addEventListener('mousedown', (e) => { if (mode !== 'play' || touch) return; if (!document.pointerLockElement) lock(); if (e.button === 0) firing = true; });
addEventListener('mouseup', () => { firing = false; });
addEventListener('contextmenu', (e) => { if (mode === 'play') e.preventDefault(); });
addEventListener('wheel', (e) => { if (mode !== 'play') return; for (let i = 1; i < 3; i++) { const w = (s.weapon + (e.deltaY > 0 ? i : 3 - i)) % 3; if (s.owned[w]) return selectWeapon(w); } }, { passive: true });
addEventListener('keydown', (e) => {
  if (mode !== 'play') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (/^Digit[123]$/.test(e.code)) selectWeapon(Number(e.code[5]) - 1);
  if (e.code === 'KeyP' || e.code === 'Escape') { document.exitPointerLock?.(); pause(); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
$('sound').addEventListener('click', () => { audio.on = !audio.on; if (audio.master) audio.master.gain.value = audio.on ? 0.55 : 0; $('sound').setAttribute('aria-pressed', audio.on); });
$('sens').value = sensitivity;
$('sens').addEventListener('input', () => { sensitivity = Number($('sens').value); try { localStorage.setItem('astreinte-sens', sensitivity); } catch {} });

// Tactile : moitié gauche pour marcher, moitié droite pour viser
if (touch) {
  document.body.classList.add('touch');
  const fingers = new Map();
  canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, { left: e.clientX < innerWidth / 2, x: e.clientX, y: e.clientY }); });
  addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (f.left) { stick.x = clamp((e.clientX - f.x) / 50, -1, 1); stick.y = clamp((e.clientY - f.y) / 50, -1, 1); }
    else { look.x += (e.clientX - f.x) * 3; f.x = e.clientX; }
  });
  const up = (e) => { if (fingers.get(e.pointerId)?.left) stick.x = stick.y = 0; fingers.delete(e.pointerId); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('t-dash').addEventListener('pointerdown', () => { keys.dash = true; });
  $('t-gun').addEventListener('pointerdown', () => { for (let i = 1; i < 3; i++) { const w = (s.weapon + i) % 3; if (s.owned[w]) return selectWeapon(w); } });
  $('t-pause').addEventListener('click', pause);
}

let last = performance.now(), mapTime = 0;
function loop(now) {
  const dt = clamp((now - last) / 1000, 0.001, 0.04);
  last = now;
  if (mode === 'play') update(dt);
  else if (mode === 'menu') s.p.a += dt * 0.12; // visite lente derrière le menu
  render(); hud();
  if ((mapTime -= dt) <= 0) { mapTime = 0.08; drawMap(); }
  requestAnimationFrame(loop);
}
addEventListener('resize', resize);
resize(); newGame();
say(''); s.p.x = 18; s.p.y = 23.5; // vue du menu : le hall central
$('play').addEventListener('click', () => { [s.p.x, s.p.y] = START; s.p.a = -Math.PI / 2; say(L.msg.start, 5); }, { once: true });
requestAnimationFrame(loop);

// Accès réservé aux tests automatiques
if (location.hash === '#test') window.astreinte = { get s() { return s; }, get mode() { return mode; }, set mode(v) { mode = v; }, update, render, hud, drawMap, distances, nextStep, sees, play, respawn, keys, consoles: () => consoles, addFoe, fire: (v) => { firing = v; }, selectWeapon };
