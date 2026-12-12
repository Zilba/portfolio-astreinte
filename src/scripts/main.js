const $ = (id) => document.getElementById(id);
const L = JSON.parse($('strings').textContent);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fill = (s, v) => s.replace(/\{(\w)\}/g, (_, k) => v[k]);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const num = (n, d = 0) => n.toLocaleString(L.locale, { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- Sons de relais, coupés par défaut ----------
let audio = null, soundOn = false;
function click(freq = 1800, length = 0.03, volume = 0.12) {
  if (!soundOn || !audio) return;
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq / 4, t + length);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + length);
}
$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  audio ??= new AudioContext();
  audio.resume();
  $('sound').setAttribute('aria-checked', soundOn);
  click();
});

// ---------- Synoptique ----------
const svg = $('diagram');
const make = (tag, attrs, parent = svg) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  parent.append(el);
  return el;
};
// [x, y] en écran large, puis en écran étroit
const nodes = [
  ['users', L.nodes.users, 0, [110, 180], [200, 45]],
  ['p1', L.nodes.p + ' 1', 1, [400, 110], [105, 165]], ['p2', L.nodes.p + ' 2', 1, [400, 250], [295, 165]],
  ['k1', L.nodes.k + ' 1', 2, [740, 70], [70, 305]], ['k2', L.nodes.k + ' 2', 2, [740, 180], [200, 305]], ['k3', L.nodes.k + ' 3', 2, [740, 290], [330, 305]],
  ['d1', L.nodes.d + ' 1', 3, [1080, 110], [105, 445]], ['d2', L.nodes.d + ' 2', 3, [1080, 250], [295, 445]],
  ['zabbix', 'Zabbix', 9, [400, 390], [105, 605]], ['ansible', 'Ansible', 9, [1080, 390], [295, 605]],
].map(([id, label, layer, wide, tall]) => ({ id, label, layer, wide, tall, state: 'up', t: 0, since: 0 }));
const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
const layers = [0, 1, 2, 3].map((l) => nodes.filter((n) => n.layer === l));
const breakable = nodes.filter((n) => n.layer > 0 && n.layer < 4);
const narrow = matchMedia('(max-width: 640px)');
let packetLayer, signalLayer;

function build() {
  const tall = narrow.matches, w = tall ? 114 : 176, h = 60;
  svg.replaceChildren();
  svg.setAttribute('viewBox', tall ? '0 0 400 670' : '0 0 1200 440');
  for (const n of nodes) [n.x, n.y] = tall ? n.tall : n.wide;
  for (let l = 0; l < 3; l++) for (const a of layers[l]) for (const b of layers[l + 1]) make('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'wire' });
  signalLayer = make('g', {});
  packetLayer = make('g', {});
  for (const p of packets) p.el = null;
  for (const n of nodes) {
    n.el = make('g', { transform: `translate(${n.x} ${n.y})` });
    make('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 4 }, n.el);
    make('circle', { cx: -w / 2 + 16, cy: -10, r: 6, class: 'led' }, n.el);
    make('text', { x: -w / 2 + 30, y: -2 }, n.el).textContent = n.label;
    n.text = make('text', { x: -w / 2 + 30, y: 18, class: 'state' }, n.el);
    if (breakable.includes(n)) {
      n.el.setAttribute('role', 'button');
      n.el.setAttribute('tabindex', '0');
      n.el.addEventListener('click', () => toggle(n));
      n.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(n); } });
    }
    paint(n);
  }
  drawSignals();
}

function paint(n) {
  const fixed = !breakable.includes(n);
  n.el.setAttribute('class', `node ${fixed ? 'fixed' : n.state}`);
  n.text.textContent = n.id === 'zabbix' ? L.watch : n.id === 'ansible' ? L.fix : n.id === 'users' ? '' : L.states[n.state];
  if (!fixed) n.el.setAttribute('aria-label', `${n.label}, ${L.states[n.state]}`);
}

function drawSignals() {
  signalLayer.replaceChildren();
  for (const n of breakable) {
    const from = n.state === 'detect' ? byId.zabbix : n.state === 'repair' && !n.manual ? byId.ansible : null;
    if (from) make('line', { x1: from.x, y1: from.y, x2: n.x, y2: n.y, class: `signal ${n.state}` }, signalLayer);
  }
}

function log(text) {
  const li = document.createElement('li');
  li.textContent = text;
  $('log').prepend(li);
  while ($('log').children.length > 3) $('log').lastChild.remove();
}

let auto = true, resolved = 0, clock = 0, spawn = 0;
let packets = [];
let outcomes = [];

function setState(n, state) {
  n.state = state; n.t = 0;
  if (state === 'down') { n.since = clock; n.manual = false; click(500, 0.12); }
  if (state === 'up') {
    const seconds = num(clock - n.since, 1);
    $('r-fixed').textContent = ++resolved;
    $('r-mttr').textContent = `${seconds} ${L.s}`;
    log(fill(L.up, { n: n.label, t: seconds }));
    click(2400);
  } else log(fill(state === 'down' && !auto ? L.manual : L[state], { n: n.label }));
  paint(n); drawSignals();
}

function toggle(n) {
  if (n.state === 'up') setState(n, 'down');
  else if (n.state === 'down' && !auto) { n.manual = true; setState(n, 'repair'); }
}

$('auto').addEventListener('click', () => {
  auto = !auto;
  $('auto').setAttribute('aria-checked', auto);
  log(auto ? L.autoOn : L.autoOff);
  click();
});

let coverTimer;
$('chaos').addEventListener('click', () => {
  const guard = $('guard'), button = $('chaos');
  const setOpen = (open) => {
    guard.classList.toggle('open', open);
    button.setAttribute('aria-label', open ? button.dataset.open : button.dataset.closed);
    $('chaos-label').textContent = open ? button.dataset.open : hint;
  };
  clearTimeout(coverTimer);
  if (!guard.classList.contains('open')) { click(); setOpen(true); coverTimer = setTimeout(setOpen, 6000, false); return; }
  for (const n of breakable) if (n.state === 'up' && (n.layer === 1 || Math.random() < 0.6)) setState(n, 'down');
  log(L.chaos);
  coverTimer = setTimeout(setOpen, 1200, false);
});
const hint = $('chaos-label').textContent;

function finish(p, ok) {
  p.done = true; p.el?.remove();
  outcomes.push([clock, ok]);
}

function step(dt) {
  clock += dt;
  for (const n of breakable) {
    n.t += dt;
    if (n.state === 'down' && auto && n.t > 1.3) setState(n, 'detect');
    else if (n.state === 'detect' && n.t > 1.1) setState(n, 'repair');
    else if (n.state === 'repair' && n.t > (n.manual ? 3 : 1.9)) setState(n, 'up');
  }
  spawn -= dt;
  if (spawn <= 0) { spawn = 0.07; packets.push({ at: byId.users, to: null, leg: 0, t: 0, v: 1.5 + Math.random() * 0.7 }); }
  for (const p of packets) {
    if (!p.to) {
      const alive = layers[p.leg + 1].filter((n) => n.state === 'up');
      if (!alive.length) { finish(p, false); continue; }
      p.to = pick(alive);
    }
    p.t += dt * p.v;
    if (p.t < 1) continue;
    if (p.to.state !== 'up') { finish(p, false); continue; }
    p.at = p.to; p.to = null; p.t = 0;
    if (++p.leg === 3) finish(p, true);
  }
  packets = packets.filter((p) => !p.done);
  outcomes = outcomes.filter(([t]) => clock - t < 4);
}

function render() {
  if (!calm) for (const p of packets) {
    if (!p.to) continue;
    p.el ??= make('circle', { r: 5, fill: '#ffd778' }, packetLayer);
    p.el.setAttribute('cx', p.at.x + (p.to.x - p.at.x) * p.t);
    p.el.setAttribute('cy', p.at.y + (p.to.y - p.at.y) * p.t);
  }
  if (outcomes.length) {
    const rate = outcomes.filter(([, ok]) => ok).length / outcomes.length * 100;
    $('r-ok').textContent = `${num(Math.floor(rate))} %`;
    $('r-ok').classList.toggle('bad', rate < 95);
  }
}

let visible = true, last = performance.now();
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(svg);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (visible) { step(dt); render(); }
  requestAnimationFrame(frame);
}
build();
narrow.addEventListener('change', build);
log(L.boot);
requestAnimationFrame(frame);
svg.parentElement.addEventListener('pointermove', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
});

// ---------- Cadran et équipe : animation à la première apparition ----------
const crew = document.querySelector('.crew');
if (!calm) {
  const box = $('dial').parentElement;
  box.classList.add('armed'); crew.classList.add('armed');
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      if (e.target === crew) [...crew.children].forEach((l, i) => setTimeout(() => { l.classList.add('on'); click(1500 + i * 120); }, i * 130));
      else { box.classList.add('swing'); box.classList.remove('armed'); }
    }
  }, { threshold: 0.6 });
  seen.observe($('dial')); seen.observe(crew);
  // Les voyants allumés restent verts même si la classe « armed » demeure
}

// ---------- Mesures réelles de la visite ----------
addEventListener('load', () => setTimeout(() => {
  const nav = performance.getEntriesByType('navigation')[0], res = performance.getEntriesByType('resource');
  const bytes = [nav, ...res].reduce((sum, r) => sum + (r.encodedBodySize || 0), 0);
  $('m-load').textContent = `${num(nav.loadEventEnd / 1000, 2)} ${L.s}`;
  $('m-weight').textContent = `${num(bytes / 1024)} ${L.kb}`;
  $('m-files').textContent = num(res.length + 1);
}, 50));

// ---------- Tracé du parcours, dessiné au défilement ----------
const trace = $('trace'), path = trace.querySelector('path'), pen = trace.querySelector('circle');
let length = 0;
function plot() {
  const width = trace.clientWidth, top = trace.getBoundingClientRect().top;
  let d = '';
  document.querySelectorAll('.jobs > li').forEach((li) => {
    const r = li.getBoundingClientRect(), x = (li.dataset.level - 0.5) * width / 4;
    d += `${d ? 'L' : 'M'}${x} ${r.top - top} L${x} ${r.bottom - top} `;
  });
  path.setAttribute('d', d);
  length = path.getTotalLength();
  path.style.strokeDasharray = length;
  advance();
}
function advance() {
  const r = trace.getBoundingClientRect();
  const done = calm ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / r.height));
  path.style.strokeDashoffset = length * (1 - done);
  const p = path.getPointAtLength(length * done);
  pen.setAttribute('cx', p.x); pen.setAttribute('cy', p.y);
}
new ResizeObserver(plot).observe(trace);
addEventListener('scroll', advance, { passive: true });

// ---------- Tableau des compétences ----------
const tiles = [...document.querySelectorAll('.tile')], filters = [...document.querySelectorAll('[data-job]')];
let job = '';
const light = () => tiles.forEach((t) => t.classList.toggle('on', !job || t.dataset.jobs.split(' ').includes(job)));
for (const b of filters) b.addEventListener('click', () => {
  job = b.dataset.job;
  filters.forEach((f) => f.setAttribute('aria-pressed', f === b));
  light(); click();
});
$('lamp-test').addEventListener('click', () => {
  tiles.forEach((t) => t.classList.remove('on'));
  tiles.forEach((t, i) => setTimeout(() => { t.classList.add('on'); click(900 + i * 45, 0.02, 0.07); }, calm ? 0 : 150 + i * 32));
  setTimeout(light, 2000);
});

// ---------- Pipeline : change réellement le thème ----------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
$('deploy').addEventListener('click', async () => {
  const button = $('deploy'), stages = [...document.querySelectorAll('.stages li')];
  button.disabled = true; button.textContent = button.dataset.running;
  for (const li of stages) { li.className = ''; li.firstElementChild.className = 'lamp'; }
  for (const li of stages) {
    li.firstElementChild.className = 'lamp run';
    $('deploy-state').textContent = li.textContent.trim();
    click(1200);
    await wait(450 + Math.random() * 350);
    li.firstElementChild.className = 'lamp on'; li.className = 'done';
  }
  const root = document.documentElement, shift = root.dataset.shift === 'night' ? 'day' : 'night';
  const swap = () => { root.dataset.shift = shift; try { localStorage.setItem('shift', shift); } catch {} };
  if (document.startViewTransition && !calm) {
    const move = document.startViewTransition(swap);
    move.ready.catch(() => {}); // animation interrompue : le theme change quand meme
    await move.updateCallbackDone;
  } else swap();
  $('deploy-state').textContent = $('deploy-state').dataset.done;
  button.disabled = false; button.textContent = button.dataset.run;
  click(2600, 0.1);
});

// ---------- Message chiffré (code de César) ----------
const KEY = 9;
const rotate = (s, k) => s.replace(/[A-Z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 65 + k + 26) % 26 + 65));
const secret = rotate(L.cipher, KEY);
function decrypt() {
  const k = Number($('shift').value), open = k === KEY;
  $('shift-value').textContent = k;
  $('cipher').textContent = rotate(secret, -k);
  $('cipher').classList.toggle('open', open);
  $('ctf-lamp').classList.toggle('on', open);
  const label = open ? $('ctf-state').dataset.open : $('ctf-state').dataset.locked;
  if ($('ctf-state').textContent !== label) $('ctf-state').textContent = label;
}
$('shift').addEventListener('input', () => { decrypt(); click(Number($('shift').value) === KEY ? 2600 : 1400, 0.015, 0.08); });
decrypt();
