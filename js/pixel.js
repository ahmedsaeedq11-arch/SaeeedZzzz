'use strict';
/* PIXEL PORTFOLIO */
{
const play = $('play');
const active = () => mode() === 'play';
const svgNS = 'http://www.w3.org/2000/svg';
const heart = on => {
  const s = document.createElementNS(svgNS, 'svg'), u = document.createElementNS(svgNS, 'use');
  s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true');
  if (on) s.classList.add('on');
  u.setAttribute('href', '#heart'); s.append(u);
  return s;
};
const jump = id => $(id).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });

/* ---------- Score, coins, messages ---------- */
let score = 0;
function coins(n, at) {
  score += n;
  $('score').textContent = '+' + String(score).padStart(5, '0');
  const p = el('div', { className: 'coin', textContent: '+' + n });
  const r = at || $('score').getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - 70, r.left)) + 'px';
  p.style.top = Math.max(60, r.top) + 'px';
  play.append(p);
  setTimeout(() => p.remove(), 950);
}
let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3600);
}

/* ---------- Bars, skills, passions ---------- */
const fill = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) { e.target.style.setProperty('--w', e.target.dataset.w + '%'); fill.unobserve(e.target); }
}), { threshold: .2 });
all('[data-w]', play).forEach(i => fill.observe(i));

const row = (name, ...bits) => el('div', { className: 'slot' }, el('span', { textContent: name }), el('div', {}, ...bits));
[['3ds Max', 4], ['AutoCAD', 4], ['AI Learning', 4], ['Blender', 2], ['Revit', 2]].forEach(([n, v]) => {
  const r = row(n, ...[1, 2, 3, 4, 5].map(i => el('i', { className: i <= v ? 'on' : '' })));
  r.setAttribute('aria-label', n + ', level ' + v + ' of 5');
  $('pips').append(r);
});
[['Fast Learner', 5], ['Creative', 4], ['Social', 3.5], ['Spatial Vision', 5], ['Hustle', 5]].forEach(([n, v]) => {
  $('passions').append(row(n, ...[1, 2, 3, 4, 5].map(i => i - v === .5 ? el('span', { className: 'half' }, heart(false), heart(true)) : heart(i <= v))));
});

/* ---------- Quest hearts ---------- */
const quest = all('[data-quest]', play), seen = new Set();
quest.forEach(() => $('quest-hearts').append(heart(false)));
let started = false;
const look = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting || !started || !active() || seen.has(e.target)) return;
  seen.add(e.target);
  $('quest-hearts').children[seen.size - 1].classList.add('on');
  $('quest').setAttribute('aria-label', 'Quest progress: ' + seen.size + ' of 5 sections visited');
  coins(500, $('quest').getBoundingClientRect());
  Sound.play('heart');
  if (seen.size === quest.length) setTimeout(() => { $('banner').hidden = false; Sound.play('victory'); $('banner-ok').focus({ preventScroll: true }); }, 500);
}), { rootMargin: '-35% 0px -35% 0px' });
quest.forEach(s => look.observe(s));
$('banner-ok').addEventListener('click', () => { $('banner').hidden = true; });

/* menu highlight */
const links = all('.topnav a', play);
const where = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
}), { rootMargin: '-40% 0px -55% 0px' });
links.forEach(a => where.observe(document.querySelector(a.hash)));

/* ---------- RPG dialogue ---------- */
const lines = [
  $('talk').textContent,
  'My base is Innovation University, in the interior design and furniture department. My main weapons are 3ds Max and AutoCAD.',
  'I trained where things get made: the Cucina kitchen factory, the Knauf center for ceilings and partitions, and ITI for modeling and furniture.',
  'I am open to internships and selective freelance quests. Walk to the red door on the map if you want the formal version of me.'
];
let line = 0, typing = 0;
const face = $('face'), fc = face.getContext('2d'), close = new Image();
close.onload = () => {
  let was = -1;
  const look = t => {
    const n = typing ? 2 + (t / 120 | 0) % 2 : t % 3600 < 130 ? 1 : 0;
    if (active() && n !== was) { was = n; fc.clearRect(0, 0, 240, 240); fc.drawImage(close, n * 240, 0, 240, 240, 0, 0, 240, 240); }
    if (!calm.matches) setTimeout(() => requestAnimationFrame(look), 90);
  };
  look(0);
};
close.src = pic('portrait');
function say(text) {
  clearInterval(typing); typing = 0;
  $('talk').setAttribute('aria-label', text);
  if (calm.matches) { $('talk').textContent = text; return; }
  let n = 0;
  typing = setInterval(() => {
    n += 2;
    if (n % 6 === 0) Sound.play('talk');
    $('talk').textContent = text.slice(0, n);
    if (n >= text.length) { clearInterval(typing); typing = 0; }
  }, 28);
}
$('more').addEventListener('click', () => { line = (line + 1) % lines.length; Sound.play('select'); say(lines[line]); });

/* ---------- Mission screens: the picture stays as it is, pixel blocks clear away in front of it ---------- */
const SCREENS = {
  zara: [['zara-1', 'Perspective 1'], ['zara-2', 'Perspective 2'], ['zara-3', 'Perspective 3'], ['zara-a', 'Section A'], ['zara-c', 'Section C'], ['zara-plan', 'Floor plan'], ['zara-mood', 'Mood board']],
  kitchen: [['kitchen-1', 'Perspective 1'], ['kitchen-2', 'Perspective 2'], ['kitchen-3', 'Perspective 3'], ['kitchen-front', 'Section 1'], ['kitchen-window', 'Section 3'], ['kitchen-fridge', 'Section 4']],
  booth: [['booth-hall', 'Main render'], ['booth-terra', 'Section C'], ['booth-teal', 'Section A'], ['booth-counter', 'Section B'], ['booth-front', 'Shot 3'], ['booth-side', 'Shot 4'], ['booth-back', 'Shot 1'], ['plan-furniture', 'Furniture plan'], ['plan-zoning', 'Zoning plan'], ['plan-lighting', 'Lighting plan'], ['plan-circulation', 'Circulation plan'], ['booth-materials', 'Material board'], ['booth-sheet', 'Technical drawings']]
};
function screen(box) {
  const list = SCREENS[box.dataset.screen], im = el('img', { alt: '' }), cv = el('canvas'), cap = el('p'), view = el('div', { className: 'view' }, im, cv, cap);
  const slots = el('div', { className: 'slots' }), x = cv.getContext('2d');
  let token = 0;
  function wipe(mine) {
    const w = 26, h = 15, order = [...Array(w * h).keys()].map(i => [i, (i % w / w + (i / w | 0) / h) * .35 + Math.random() * .3]);
    cv.width = w; cv.height = h;
    const t0 = performance.now();
    const step = now => {
      if (mine !== token) return;
      const p = (now - t0) / 620;
      x.clearRect(0, 0, w, h);
      for (const [i, at] of order) { const q = (p - at) / .22; if (q < 1) { x.fillStyle = q < 0 ? '#150c30' : q < .5 ? '#9566f0' : '#f4c842'; x.fillRect(i % w, i / w | 0, 1, 1); } }
      if (p < 1.2) requestAnimationFrame(step); else x.clearRect(0, 0, w, h);
    };
    step(t0);
  }
  function show(i) {
    const mine = ++token;
    [...slots.children].forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    cap.textContent = im.alt = list[i][1];
    im.onload = () => { if (mine === token && !calm.matches) wipe(mine); };
    im.src = pic(list[i][0]);
  }
  list.forEach(([n, label], i) => {
    const b = el('button', { type: 'button', ariaLabel: label }, el('img', { src: pic(n), alt: '', loading: 'lazy' }));
    b.addEventListener('click', () => { Sound.play('select'); show(i); });
    slots.append(b);
  });
  box.append(view, slots);
  const first = new IntersectionObserver(l => { if (l[0].isIntersecting) { first.disconnect(); show(0); } }, { threshold: .3 });
  first.observe(view);
}
all('[data-screen]', play).forEach(screen);

/* ---------- Clearing missions ---------- */
const cleared = new Set();
function clear(slug) {
  if (!slug || cleared.has(slug)) return;
  cleared.add(slug);
  const node = document.querySelector('[data-node=' + slug + ']'), pct = Math.round(cleared.size / 3 * 100);
  node.classList.add('done');
  node.querySelector('em').textContent = '✓ MISSION COMPLETE';
  $('cleared').textContent = cleared.size + ' / 3';
  $('cleared-pct').textContent = pct + '%';
  $('cleared-bar').style.setProperty('--w', pct + '%');
  coins(300);
  if (cleared.size === 3) { toast('★ ALL MISSIONS COMPLETE! Rewards unlocked below.'); Sound.play('victory'); }
  else { toast('MISSION COMPLETE: ' + cleared.size + ' of 3'); Sound.play('complete'); }
}
all('.foot button', play).forEach(b => b.addEventListener('click', () => {
  if (b.dataset.clear && !cleared.has(b.dataset.clear)) clear(b.dataset.clear); else Sound.play('nav');
  jump(b.dataset.to);
}));

/* ---------- 360 tour: nothing loads from outside until it is asked for ---------- */
$('tour-go').addEventListener('click', () => {
  Sound.play('select');
  const f = el('iframe', { title: 'El Abd booth, 360 degree tour', loading: 'lazy', referrerPolicy: 'no-referrer', allow: 'fullscreen' });
  f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  f.src = 'https://momento360.com/e/u/990be923242b43f592c34ebd269a2125?heading=0&pitch=0&field-of-view=75&size=medium&display-plan=true';
  $('tour').append(f);
});

/* ---------- Sound button, click sparks, Konami ---------- */
const small = matchMedia('(max-width:700px)');
const LABEL = { fx: ['♪ FX', '♪ SOUND: FX'], all: ['♫ ALL', '♫ FX + MUSIC'], off: ['MUTE', 'SOUND OFF'] };
const sfx = () => { $('sfx').textContent = LABEL[Sound.state][small.matches ? 0 : 1]; };
$('sfx').addEventListener('click', () => { Sound.cycle(); sfx(); Sound.play('select'); });
sfx(); small.addEventListener('change', sfx);
if (matchMedia('(pointer:coarse)').matches) $('world-hint').textContent = 'TAP TO WALK OR ENTER';
play.addEventListener('click', e => {
  if (calm.matches || !e.clientX) return;
  for (let i = 0; i < 7; i++) {
    const b = el('div', { className: 'bit' }), a = i / 7 * 6.28;
    b.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;background:${['#f4c842', '#9566f0', '#4ade80'][i % 3]};--dx:${Math.cos(a) * 38}px;--dy:${Math.sin(a) * 38}px`;
    play.append(b);
    setTimeout(() => b.remove(), 560);
  }
});
const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let at = 0, rainbow = false;
addEventListener('keydown', e => {
  if (!active()) return;
  at = e.key === code[at] ? at + 1 : e.key === code[0] ? (at === 2 ? 2 : 1) : 0;
  if (at === code.length) {
    at = 0; rainbow = true;
    $('mp').style.setProperty('--w', '100%'); $('mp-val').textContent = '∞';
    toast('⚡ SECRET MODE ACTIVATED: infinite MP, rainbow trail');
    Sound.play('secret'); coins(1000);
  }
});

/* ---------- Scenery shared by the intro and the map ---------- */
const rect = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
function pyramid(x, cx, base, h, light, dark) {
  for (let i = 0; i < h; i += 2) { rect(x, cx - i, base - h + i, i, 2, light); rect(x, cx, base - h + i, i, 2, dark); }
}
const rnd = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
function sky(x, W, G, cam, t) {
  ['#0d0820', '#130b2e', '#1b1040', '#251655', '#311d6b'].forEach((c, i) => rect(x, 0, G * i / 5, W, G / 5 + 1, c));
  for (let i = 0; i < 70; i++) {
    const a = (rnd(i) * 900 - cam * .08) % W, on = Math.sin(t / 600 + i) > -.5;
    if (on) rect(x, a < 0 ? a + W : a, rnd(i + 99) * G * .68, i % 9 ? 1 : 2, i % 9 ? 1 : 2, i % 5 ? '#d4bfff' : '#f4c842');
  }
  const m = W * .78 - cam * .05;
  for (let i = -11; i <= 11; i++) { const k = Math.round(Math.sqrt(121 - i * i)); rect(x, m - k, 27 + i, k * 2, 1, '#f4c842'); rect(x, m + k * .35, 27 + i, k * .65, 1, '#ffe07a'); }
  rect(x, m - 6, 22, 4, 4, '#c9a42a'); rect(x, m - 2, 31, 3, 3, '#c9a42a'); rect(x, m + 3, 25, 2, 2, '#e0b532');
  for (let i = 0; i < 4; i++) {
    const a = ((i * 173 + t / (90 + i * 25) - cam * .12) % (W + 90) + W + 90) % (W + 90) - 60, b = 20 + i * 15 % 44;
    for (const [u, v, w, k] of [[10, 0, 22, 4], [0, 4, 46, 4], [6, 8, 34, 3]]) rect(x, a + u, b + v, w, k, i % 2 ? '#2c1b5c' : '#35216c');
  }
  for (let i = -1; i < 9; i++) { const a = i * 210 - cam * .22 % 210; pyramid(x, a + 60, G, 78, '#4a2d8c', '#341f66'); pyramid(x, a + 136, G, 50, '#432880', '#2d1b5a'); }
  for (let i = -1; i < W / 34 + 2; i++) {
    const n = i + Math.floor(cam * .45 / 34), a = i * 34 - cam * .45 % 34, h = 24 + rnd(n + 7) * 46;
    rect(x, a, G - h, 31, h, '#1f1340');
    for (let w = 0; w < 6; w++) if (rnd(n * 9 + w) > .45) rect(x, a + 5 + w % 3 * 9, G - h + 6 + (w / 3 | 0) * 11, 4, 5, rnd(n + w) > .6 ? '#f4c842' : '#6845b0');
  }
}
function ground(x, W, G, H, cam) {
  rect(x, 0, G, W, H - G, '#2d1b5a'); rect(x, 0, G, W, 3, '#9566f0'); rect(x, 0, G + 3, W, 2, '#6845b0');
  for (let r = 0; r < 3; r++) for (let i = -1; i < W / 32 + 1; i++) rect(x, i * 32 - cam % 32 + (r % 2) * 16, G + 9 + r * 10, 30, 8, r % 2 ? '#35206a' : '#3a2472');
}

/* ---------- Playable map ---------- */
const box = $('world'), cv = $('world-canvas'), sheet = el('canvas'), ctx = sheet.getContext('2d'), SIZE = 92, LEN = 1800, Z = 1.24;
const art = el('canvas', { width: LEN, height: 200 }), BASE = 172;
const DOORS = [
  { x: 360, r: 74, name: 'ZARA STORE', to: 'project-zara' },
  { x: 690, r: 80, name: 'KITCHEN', to: 'project-kitchen' },
  { x: 1045, r: 86, name: 'EL ABD BOOTH', to: 'project-booth' },
  { x: 1380, r: 70, name: 'CERTIFICATES', to: 'certs-sec' },
  { x: 1655, r: 52, name: 'FORMAL PORTFOLIO', to: 'formal' }
];
const COINS = [186, 212, 238, 498, 526, 554, 856, 884, 1204, 1232, 1510, 1538].map((x, i) => ({ x, y: i % 3 === 1 ? 112 : 72, got: false }));
function sign(x, cx, top, text, fg, bg) {
  x.font = '8px "Press Start 2P", monospace';
  const w = text.length * 8 + 10;
  rect(x, cx - w / 2 - 2, top - 2, w + 4, 18, fg); rect(x, cx - w / 2, top, w, 14, bg);
  x.fillStyle = fg; x.textBaseline = 'top'; x.fillText(text, Math.round(cx - w / 2 + 5), top + 3);
}
function build() {
  const x = art.getContext('2d'); x.clearRect(0, 0, LEN, 200); x.translate(0, BASE);
let c = 0;
  const R = (q, a, b, w, h, k) => {                                                       // building parts, drawn at Z and kept on whole pixels
    const l = Math.round(c + (a - c) * Z), t = Math.round(b * Z), e = Math.round(c + (a + w - c) * Z), m = Math.round((b + h) * Z);
    q.fillStyle = k; q.fillRect(l, t, Math.max(1, e - l), Math.max(1, m - t));
  };
  const arch = (cx, w, h, k) => { const r = w / 2; for (let i = 0; i < r; i++) { const n = Math.sqrt(r * r - (r - i) ** 2); R(x, cx - n, -h + i, n * 2, 1, k); } R(x, cx - r, -h + r, w, h - r, k); };
  rect(x, 126, -32, 4, 32, '#6b4a2e'); rect(x, 92, -48, 72, 20, '#f4c842'); rect(x, 94, -46, 68, 16, '#1e123a');  // signpost
  x.font = '8px "Press Start 2P", monospace'; x.textBaseline = 'top'; x.fillStyle = '#f4c842'; x.fillText('GO  >>', 104, -42);

  // Zara store: rough plaster, slatted ceiling line, arches, hanging lamps
  c = 360; R(x, c - 76, -98, 152, 98, '#3b2a1f'); R(x, c - 73, -95, 146, 95, '#8a6b50');
  for (let i = 0; i < 90; i++) R(x, c - 72 + rnd(i) * 142, -80 + rnd(i + 50) * 78, 3, 1, i % 2 ? '#7a5d45' : '#9a7a5d');
  for (let i = 0; i < 24; i++) R(x, c - 73 + i * 6.1, -95, 4, 13, '#c29466');
  arch(c - 48, 34, 58, '#2a1b12'); arch(c - 48, 28, 54, '#f2c078'); arch(c + 48, 34, 58, '#2a1b12'); arch(c + 48, 28, 54, '#f2c078'); arch(c, 40, 66, '#2a1b12'); arch(c, 32, 61, '#ffdca3');
  for (const s of [-48, 48]) { R(x, c + s - 9, -32, 18, 2, '#2a1b12'); for (let i = 0; i < 5; i++) R(x, c + s - 9 + i * 4, -30, 3, 15, ['#1c1c1c', '#5d4733', '#2f2f3a', '#8a6b50', '#1c1c1c'][i]); R(x, c + s - 8, -6, 16, 4, '#6b4a2e'); }
  for (const s of [-20, 0, 20]) { R(x, c + s, -82, 1, 9 + (s ? 0 : 4), '#111'); R(x, c + s - 3, -73 + (s ? 0 : 4), 7, 3, '#111'); }
  sign(x, c, -146, 'ZARA', '#f4c842', '#14100d');

  // Kitchen: two woods, big window, bar with three stools, three stone-like lamps
  c = 690; R(x, c - 80, -92, 160, 92, '#4a3b31'); R(x, c - 76, -88, 152, 88, '#c8a579');
  for (let i = 0; i < 26; i++) R(x, c - 76 + i * 6, -88, 1, 88, '#a98659');
  R(x, c - 86, -98, 172, 8, '#8b7a69');
  R(x, c - 66, -76, 88, 54, '#3c2e25'); R(x, c - 63, -73, 82, 48, '#fbe3b4'); R(x, c - 63, -40, 82, 15, '#efe9df'); R(x, c - 63, -40, 82, 3, '#fff');
  [['#5d7292', -50], ['#b77a7a', -24], ['#33313a', 0]].forEach(([k, s]) => { R(x, c + s, -73, 1, 7, '#333'); R(x, c + s - 5, -66, 11, 6, k); });
  for (let i = 0; i < 3; i++) { const a = c - 54 + i * 26; R(x, a, -38, 12, 3, '#7a5a38'); R(x, a + 1, -35, 2, 10, '#7a5a38'); R(x, a + 9, -35, 2, 10, '#7a5a38'); }
  arch(c + 50, 36, 66, '#3c2e25'); arch(c + 50, 28, 61, '#7b5b41'); for (let i = 0; i < 7; i++) R(x, c + 37 + i * 4, -48, 1, 48, '#5e442f'); R(x, c + 58, -28, 3, 5, '#f4c842');
  sign(x, c, -146, 'KITCHEN', '#4ade80', '#14231a');

  // El Abd booth: two lit triangle walls around a tiered tower
  c = 1045; R(x, c - 96, -4, 192, 4, '#cfc5b4');
  for (const s of [-1, 1]) {
    const o = c + s * 60; R(x, o - 34, -62, 68, 58, '#5b2a2e'); R(x, o - 34, -72, 68, 10, '#5d5240');
    for (let i = 0; i < 11; i++) R(x, o - 32 + i * 6, -70 + (i % 2) * 3, 4, 4, '#1f1512');
    for (const [h, k] of [[56, '#b9a88f'], [46, '#ff8a3d'], [38, '#5b2a2e'], [26, '#ffb36b'], [20, '#3a1a1c']]) for (let i = 0; i < h; i += 2) R(x, o - i * .55, -6 - (56 - h) * .3 - h + i, i * 1.1, 2, k);
  }
  R(x, c - 7, -96, 14, 74, '#d9ceb9');
  [[-62, 26], [-50, 32], [-38, 38]].forEach(([y, w]) => { R(x, c - w / 2, y, w, 3, '#5d4733'); for (let i = 0; i < w / 6; i++) R(x, c - w / 2 + 1 + i * 6, y - 5, 4, 5, ['#e0a050', '#c96a3a', '#f4d9a0'][i % 3]); });
  for (let i = 0; i < 22; i += 2) R(x, c - 4 - i * 1.5, -116 + i, 8 + i * 3, 2, i > 18 ? '#6b4a2e' : '#e9a9b4');
  R(x, c - 30, -24, 60, 20, '#e9a9b4'); R(x, c - 30, -28, 60, 4, '#3a2418'); for (let i = 0; i < 9; i++) R(x, c - 27 + i * 6, -31, 4, 3, i % 2 ? '#d0303a' : '#fff0d0');
  for (let i = 0; i < 4; i++) R(x, c - 25 + i * 14, -17, 8, 6, '#6a2a3a');

  // Certificates guild
  c = 1380; R(x, c - 62, -78, 124, 78, '#3a2472'); for (let r = 0; r < 9; r++) for (let i = 0; i < 8; i++) R(x, c - 61 + i * 16 + (r % 2) * 7, -76 + r * 9, 13, 7, r % 2 ? '#46308a' : '#4f369a');
  for (const s of [-62, 42]) { R(x, c + s, -100, 20, 100, '#553aa5'); for (let i = 0; i < 3; i++) R(x, c + s + i * 8 - 1, -107, 5, 8, '#553aa5'); R(x, c + s + 7, -84, 6, 12, '#f4c842'); R(x, c + s + 9, -122, 2, 16, '#d4bfff'); }
  arch(c, 38, 48, '#1e123a'); arch(c, 30, 43, '#f4c842'); arch(c, 22, 38, '#c9a42a'); R(x, c - 9, -66, 18, 9, '#f4c842'); R(x, c - 12, -65, 24, 4, '#f4c842'); R(x, c - 3, -57, 6, 4, '#c9a42a');
  sign(x, c, -119, 'CERTS', '#f4c842', '#1e123a');

  // Formal door: a black slab with a red cut line
  c = 1655; R(x, c - 32, -94, 64, 94, '#d0111f'); R(x, c - 29, -91, 58, 91, '#0a0a0b'); R(x, c - 40, -4, 80, 4, '#26242a');
  sign(x, c, -144, 'FORMAL', '#ff4754', '#0a0a0b');
  x.setTransform(1, 0, 0, 1, 0, 0);
}

const PALMS = [254, 524, 862, 1216, 1530];
function palm(x, p, G, t) {
  const sway = Math.sin(t / 900 + p) * 2;
  let tx = p;
  for (let i = 0; i < 66; i += 3) { tx = p + Math.sin(i / 27) * 6 + sway * (i / 66) ** 2; rect(x, tx - 2, G - i - 3, 5, 3, i % 6 ? '#6b4a2e' : '#8a6641'); }
  const top = G - 67;
  for (const [dx, lift, c] of [[-29, 4, '#1f7a45'], [29, 4, '#1f7a45'], [-24, 13, '#2f9e5b'], [24, 13, '#2f9e5b'], [-12, 19, '#3dbb6e'], [13, 19, '#3dbb6e']]) {
    for (let k = 0; k <= 10; k++) { const q = k / 10, a = tx + dx * q + sway * q, b = top - lift * Math.sin(q * 2.5) + q * q * 11; rect(x, a - 2, b, 4, 3 - q * 1.4 + 1, c); if (k > 2 && k % 2) rect(x, a - 1, b + 3, 2, 3, c); }
  }
  rect(x, tx - 4, top + 2, 4, 4, '#c9772a'); rect(x, tx + 1, top + 3, 4, 4, '#a85d1e');
}
const CAT = {
  sit: ['..........o..o..', '..........oooo..', '..........oKoK..', '..........owwo..', '.........oooo...', '........ooooo...', '........dooow...', 'o......doooow...', 'oo.....dodoow...', '.ooooooodoodow..'],
  a: ['............o..o', 'o...........oooo', 'oo..........oKoK', '.o..........owwo', '.oodoodoodoooo..', '..oooooooooow...', '..ooooooooooo...', '..oo.oo..oo.o...', '..o...o..o...o..', '..oo...o.oo...o.'],
  b: ['............o..o', '.o..........oooo', '.oo.........oKoK', '..o.........owwo', '..odoodoodoooo..', '..oooooooooow...', '..ooooooooooo...', '...ooo....ooo...', '....oo.....oo...', '....ooo....ooo..']
}, FUR = { o: '#e39a4a', d: '#b96f2b', w: '#fff1dc', K: '#1a1020' };
function cat(x, rows, cx, foot, dir) { rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') rect(x, cx + (i - 8) * dir, foot - rows.length + j, 1, 1, FUR[c]); })); }
const pet = { x: 30, dir: 1, walk: 0, love: 0 };
const hero = { x: 72, v: 0, still: 0, landed: -999, y: 0, vy: 0, dir: 1, walk: 0, goal: null, enter: false };
const keys = {};
let door = null, trail = [], moved = 0, visible = false, last = 0, frame = 0;
function enter() {
  if (!door) return;
  hero.goal = null;
  if (door.to === 'formal') { Shift.go('formal', $('enter')); return; }
  Sound.play('door');
  jump(door.to);
}
const hop = () => { if (hero.y === 0) { hero.vy = 4.9; Sound.play('jump'); } };
function tick(now) {
  frame = 0;
  if (!visible || !active() || document.hidden) return;
  const dt = Math.min(3, (now - (last || now)) / 16.7); last = now;
  let mv = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (mv) hero.goal = null;
  else if (hero.goal !== null) { mv = Math.sign(hero.goal - hero.x); if (Math.abs(hero.goal - hero.x) < 3) { mv = 0; hero.goal = null; if (hero.enter) { hero.enter = false; setTimeout(enter, 120); } } }
  hero.v += (mv * 1.8 - hero.v) * Math.min(1, .28 * dt);
  if (!mv && Math.abs(hero.v) < .12) hero.v = 0;
  if (mv) { hero.dir = mv; hero.still = now; if (!moved) $('world-hint').hidden = true; moved = now; }
  const before = hero.x;
  hero.x = Math.max(24, Math.min(LEN - 30, hero.x + hero.v * dt));
  const gone = Math.abs(hero.x - before);
  if (gone > .05) { const beat = Math.floor(hero.walk / (SIZE * .31)); hero.walk += gone; if (hero.y === 0 && Math.floor(hero.walk / (SIZE * .31)) !== beat) Sound.play('step'); } else hero.walk = 0;
  if (hero.y > 0 || hero.vy) { hero.y += hero.vy * dt; hero.vy -= .25 * dt; if (hero.y <= 0) { hero.y = 0; hero.vy = 0; hero.landed = now; hero.still = now; Sound.play('land'); } }

  const s = Math.max(1, Math.round(box.clientHeight / 240)), W = Math.ceil(box.clientWidth / s), H = Math.ceil(box.clientHeight / s), G = H - 34;
  if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; }
  const cam = Math.max(0, Math.min(Math.max(0, LEN - W), hero.x - W * .42)), x = ctx;
  x.imageSmoothingEnabled = false;
  sky(x, W, G, cam, now); ground(x, W, G, H, cam);
  PALMS.forEach(p => { if (p > cam - 40 && p < cam + W + 40) palm(x, p - cam, G, now); });
  x.drawImage(art, Math.round(-cam), G - BASE);
  for (const s of [-62, 42]) for (let i = 0; i < 16; i++) rect(x, DOORS[3].x + (s + 11) * Z + i - cam, G - 151 + Math.round(Math.sin(now / 160 + i / 2.4) * i / 7), 1, 10, '#f4c842');   // flags
  for (let i = 0; i < 4; i++) { const q = (now / 2600 + i / 4) % 1; x.globalAlpha = .5 * (1 - q); rect(x, DOORS[1].x + 76 - cam + Math.sin(q * 6 + i) * 3, G - 124 - q * 30, 4 + q * 4, 4 + q * 3, '#d4bfff'); } x.globalAlpha = 1;   // kitchen smoke
  if (now % 5200 < 90 || now % 5200 > 5080) { x.globalAlpha = .45; for (const s of [-48, 48]) rect(x, DOORS[0].x + s * Z - 17 - cam, G - 52, 34, 52, '#2a1b12'); x.globalAlpha = 1; }                                // a lamp flickers

  const near = DOORS.find(d => Math.abs(d.x - hero.x) < d.r) || null;
  if (near !== door) { door = near; $('enter').disabled = !door; $('enter').textContent = door ? '▲ ENTER ' + door.name : 'FIND A DOOR'; }
  const pulse = .5 + .5 * Math.sin(now / 260), px = DOORS[4].x - cam;
  x.globalAlpha = .25 + .35 * pulse; rect(x, px - 6, G - 111, 12, 111, '#d0111f'); x.globalAlpha = 1; rect(x, px - 1, G - 111, 2, 111, '#ff4754');
  x.globalAlpha = .10 + .10 * pulse; for (const o of [-74, 74]) rect(x, DOORS[2].x - cam + o - 40, G - 77, 80, 72, '#ff8a3d'); x.globalAlpha = 1;

  for (const k of COINS) {
    if (k.got) continue;
    const a = k.x - cam, b = G - k.y + Math.sin(now / 300 + k.x) * 2, w = [10, 7, 2, 7][(now / 130 | 0) % 4];
    rect(x, a - w / 2, b - 4, w, 8, '#f4c842'); rect(x, a - w / 2 + 1, b - 6, Math.max(1, w - 2), 12, '#f4c842');
    if (w > 4) { rect(x, a - 1, b - 3, 2, 6, '#c9a42a'); rect(x, a - w / 2 + 1, b - 4, 1, 5, '#fff0b0'); }
    if (Math.abs(k.x - hero.x) < 19 && k.y < hero.y + 94 && k.y > hero.y - 4) {
      k.got = true; const r = box.getBoundingClientRect();
      Sound.play('coin'); coins(50, { left: r.left + a * s, top: r.top + b * s });
      if (COINS.every(q => q.got)) { toast('★ ALL MAP COINS FOUND: bonus +500'); coins(500); }
    }
  }
  if (rainbow && mv) trail.push([hero.x, hero.y, now]);
  trail = trail.filter(t => now - t[2] < 500);
  trail.forEach(t => ['#f87171', '#f4c842', '#4ade80', '#60a5fa', '#9566f0'].forEach((c, i) => rect(x, t[0] - cam - 4, G - t[1] - 62 + i * 7, 8, 7, c)));

  const side = hero.x - hero.dir * 38, off = side - pet.x;                     // the street cat trots after him
  if (Math.abs(off) > 5 && (Math.abs(off) > 26 || pet.walk)) { const d = Math.sign(off) * Math.min(Math.abs(off), 2 * dt); pet.x += d; pet.dir = Math.sign(d); pet.walk += Math.abs(d); } else { pet.walk = 0; pet.dir = Math.sign(hero.x - pet.x) || 1; }
  cat(x, pet.walk ? CAT[(pet.walk / 7 | 0) % 2 ? 'a' : 'b'] : CAT.sit, pet.x - cam, G + 1, pet.dir);
  if (now < pet.love) { const u = pet.x - cam, v = G - 22 - (1 - (pet.love - now) / 1200) * 12; rect(x, u - 4, v, 3, 3, '#e83a3a'); rect(x, u + 1, v, 3, 3, '#e83a3a'); rect(x, u - 4, v + 2, 8, 3, '#e83a3a'); rect(x, u - 2, v + 5, 4, 2, '#e83a3a'); }

  const air = Math.min(1, hero.y / 60);
  x.globalAlpha = .5; rect(x, hero.x - cam - 20 + air * 7, G, 40 - air * 14, 2, '#0d0820'); x.globalAlpha = 1;
  if (door) { const a = door.x - cam, b = G - 162 - Math.round(pulse * 4); for (let i = 0; i < 6; i++) rect(x, a - i - 1, Math.max(3, b) + i, i * 2 + 2, 1, '#4ade80'); rect(x, a - 2, Math.max(3, b) + 6, 4, 5, '#4ade80'); }
  /* the map is painted small and blown up in hard pixels; he is drawn on top at full screen sharpness, so his original art stays exact */
  const fine = Math.min(2, devicePixelRatio || 1), cw = Math.round(box.clientWidth * fine), ch = Math.round(box.clientHeight * fine), u = s * fine, v = cv.getContext('2d');
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  v.imageSmoothingEnabled = false; v.drawImage(sheet, 0, 0, W * u, H * u);
  const n = hero.y > 0 ? (hero.vy > 0 ? Hero.F.jump : Hero.F.fall) : now - hero.landed < 120 ? Hero.F.land : hero.walk ? Hero.stride(hero.walk, SIZE) : Hero.rest(now);
  Hero.draw(v, n, (hero.x - cam) * u, (G - hero.y + 1) * u, SIZE * u, hero.dir);
  frame = requestAnimationFrame(tick);
}
const wake = () => { if (!frame && visible && active()) { last = 0; frame = requestAnimationFrame(tick); } };
const watch = new IntersectionObserver(l => { visible = l[0].isIntersecting; wake(); }, { threshold: .15 });
watch.observe(box);
document.addEventListener('visibilitychange', wake);
document.addEventListener('mode', () => { Object.keys(keys).forEach(k => keys[k] = false); setTimeout(wake, 60); });

const MAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
addEventListener('keydown', e => {
  if (!active() || !visible || !started || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('view').open) return;
  const k = MAP[e.key], own = document.activeElement === box || (moved && performance.now() - moved < 4000 && document.activeElement.tagName !== 'BUTTON');
  if (k) { keys[k] = true; if (own) e.preventDefault(); }
  else if (own && e.key === ' ') { e.preventDefault(); if (!e.repeat) hop(); }
  else if (own && (e.key === 'ArrowUp' || e.key === 'Enter') && door) { e.preventDefault(); enter(); }
});
addEventListener('keyup', e => { const k = MAP[e.key]; if (k) keys[k] = false; });
addEventListener('blur', () => { keys.left = keys.right = false; });
cv.addEventListener('click', e => {                                          // tap to walk, tap a building to go in
  const s = Math.max(1, Math.round(box.clientHeight / 240)), W = Math.ceil(box.clientWidth / s), cam = Math.max(0, Math.min(Math.max(0, LEN - W), hero.x - W * .42));
  const to = (e.clientX - box.getBoundingClientRect().left) / box.clientWidth * W + cam, d = DOORS.find(q => Math.abs(q.x - to) < q.r);
  const low = (e.clientY - box.getBoundingClientRect().top) / box.clientHeight;
  if (Math.abs(to - pet.x) < 14 && low > .6) { pet.love = performance.now() + 1200; Sound.play('meow'); return; }
  hero.goal = d ? d.x : Math.max(24, Math.min(LEN - 30, to)); hero.enter = !!d;
});
all('[data-pad]', play).forEach(b => {
  const k = b.dataset.pad;
  if (k === 'jump') b.addEventListener('click', hop);
  else if (k === 'enter') b.addEventListener('click', enter);
  else {
    b.addEventListener('pointerdown', () => { keys[k] = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => { keys[k] = false; }));
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => { if (!e.detail) { hero.goal = Math.max(24, Math.min(LEN - 30, hero.x + (k === 'left' ? -60 : 60))); hero.enter = false; } });
  }
});
window.Game = { spot() {                                                     // his place on screen, for the switch between portfolios
  if (!active() || !started) return null;
  const b = cv.getBoundingClientRect(), s = Math.max(1, Math.round(box.clientHeight / 240)), W = Math.ceil(box.clientWidth / s), G = Math.ceil(box.clientHeight / s) - 34;
  const cam = Math.max(0, Math.min(Math.max(0, LEN - W), hero.x - W * .42));
  return { x: b.left + (hero.x - cam) * s, foot: b.top + (G + 1 - hero.y) * s, tall: SIZE * s };
} };
build();
if (document.fonts) document.fonts.load('8px "Press Start 2P"').then(build).catch(() => {});

/* ---------- Living background: twinkling stars, rising dust, a shooting star ---------- */
{
  const c = $('stars'), x = c.getContext('2d'), P = ['#6845b0', '#3a2472', '#c9a42a', '#4b318c'];
  const size = () => { c.width = Math.ceil(innerWidth / 3); c.height = Math.ceil(innerHeight / 3); paint(0); };
  const paint = t => {
    const W = c.width, H = c.height; x.clearRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const k = Math.sin(t / 700 + i * 2.3); if (k > -.55) rect(x, rnd(i + 3) * W, rnd(i + 200) * H, k > .93 && i % 4 === 2 ? 2 : 1, 1, P[i % 4]); }
    for (let i = 0; i < 26; i++) { const q = (rnd(i + 60) + t / (24000 + i * 900)) % 1; rect(x, rnd(i + 400) * W + Math.sin(t / 1500 + i) * 5, H * (1 - q), i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 4 ? '#4b318c' : '#8f6fe0'); }
    const q = t % 7600 / 620; if (t && q < 1) { const n = Math.floor(t / 7600), a = rnd(n) * W * .7, b = rnd(n + 9) * H * .4; for (let k = 0; k < 9; k++) rect(x, a + (q * 90 - k * 2), b + (q * 34 - k * .8), 1, 1, k < 2 ? '#fff' : k < 5 ? '#f4c842' : '#6845b0'); }
  };
  size(); addEventListener('resize', size);
  let tick8 = 0;
  const loop = t => { if (active() && !document.hidden && t - tick8 > 110) { tick8 = t; paint(t); } requestAnimationFrame(loop); };
  if (!calm.matches) requestAnimationFrame(loop);
}

/* ---------- Living frames: lit corners and a small comet of pixels running round each window ---------- */
if (!calm.matches && 'animate' in Element.prototype) {
  const see = new IntersectionObserver(l => l.forEach(e => (e.target.runs || []).forEach(a => e.isIntersecting ? a.play() : a.pause())));
  all('.panel,.mission,.hud', play).forEach((f, n) => {
    const dots = [0, 1, 2, 3].map(() => el('b')), ring = el('div', { className: 'live' }, ...[0, 1, 2, 3].map(() => el('i')), ...dots);
    ring.setAttribute('aria-hidden', 'true'); f.append(ring);
    const lay = () => {
      (f.runs || []).forEach(a => a.cancel());
      const w = ring.clientWidth - 8, h = ring.clientHeight - 8, P = 2 * (w + h), at = [[0, 0], [w, 0], [w, h], [0, h], [0, 0]], off = [0, w, w + h, 2 * w + h, P];
      if (P < 50) return;
      f.runs = dots.map((d, k) => d.animate(at.map(([a, b], i) => ({ transform: `translate(${a}px,${b}px)`, offset: off[i] / P })), { duration: P / .2, iterations: Infinity, delay: k * 42 - n * 1900 - 9000 }));
    };
    new ResizeObserver(lay).observe(f); see.observe(f);
  });
}

/* ---------- Title screen ---------- */
const city = $('intro-city');
let pan = 0;
const small2 = el('canvas');
(function drift(now) {
  if (started) return;
  const W = Math.ceil(city.clientWidth / 2), H = Math.ceil(city.clientHeight / 2);
  if (W && active()) {
    if (small2.width !== W || small2.height !== H) { small2.width = W; small2.height = H; }
    const x = small2.getContext('2d'), G = H - 27; x.clearRect(0, 0, W, H); pan += .8;
    for (let i = -1; i < W / 210 + 1; i++) { const a = i * 210 - pan * .3 % 210; pyramid(x, a + 60, G, Math.min(112, G), '#35206a', '#241549'); pyramid(x, a + 150, G, 66, '#2f1c5f', '#20123f'); }
    for (let i = -1; i < W / 34 + 2; i++) {
      const n = i + Math.floor(pan / 34), a = i * 34 - pan % 34, h = 20 + rnd(n + 7) * 44; rect(x, a, G - h, 31, h, '#170e33');
      for (let w = 0; w < 3; w++) if (rnd(n * 9 + w) > .4) rect(x, a + 5 + w * 9, G - h + 5, 4, 5, rnd(n + w) > .6 ? '#f4c842' : '#6845b0');
    }
    ground(x, W, G, H, pan);
    const at = W < 300 ? W * .5 : W * .2, gone = pan * 1.9, fine = Math.min(2, devicePixelRatio || 1), v = city.getContext('2d');
    cat(x, CAT[(gone / 7 | 0) % 2 ? 'a' : 'b'], at - 46, G + 1, 1);
    const cw = Math.round(city.clientWidth * fine), ch = Math.round(city.clientHeight * fine);
    if (city.width !== cw || city.height !== ch) { city.width = cw; city.height = ch; }
    v.clearRect(0, 0, cw, ch); v.imageSmoothingEnabled = false; v.drawImage(small2, 0, 0, W * 2 * fine, H * 2 * fine);
    const tall = Math.min(100, H - 34);
    Hero.draw(v, calm.matches ? 0 : Hero.stride(gone, tall), at * 2 * fine, (G + 1) * 2 * fine, tall * 2 * fine);
  }
  if (calm.matches) return;
  requestAnimationFrame(drift);
})(0);
function begin() {
  started = true;
  $('intro').classList.add('out');
  setTimeout(() => { $('intro').hidden = true; }, 520);
}
$('start').addEventListener('click', () => { Sound.play('intro'); setTimeout(Sound.start, 900); begin(); box.focus({ preventScroll: true }); });
$('start-formal').addEventListener('click', e => { Shift.go('formal', e.currentTarget); });
document.addEventListener('mode', e => { if (e.detail === 'formal' && !started) begin(); });

const w = wanted();
if (w === 'formal') { begin(); $('intro').hidden = true; Shift.swap('formal', location.hash.slice(1)); }
else if (w === 'play' && location.hash !== '#play') { begin(); $('intro').hidden = true; }
}
