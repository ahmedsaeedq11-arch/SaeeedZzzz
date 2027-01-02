'use strict';
/* Shared helpers, sound, the switch between the two portfolios, sliders, certificate viewer.
   No innerHTML anywhere: the page's security policy refuses it. */
const $ = id => document.getElementById(id);
const all = (q, n = document) => [...n.querySelectorAll(q)];
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'data') Object.assign(n.dataset, v);
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const pic = name => (window.PICS && window.PICS[name]) || 'assets/img/' + name + '.webp';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
};
const mode = () => document.documentElement.dataset.mode;

/* ---------- Ahmed's original pixel character. The drawing is his; the sheet only adds the joints' movement. ---------- */
const Hero = (() => {
  const W = 207, H = 373, FOOT = 362, AX = 103.5, TALL = 339, GRID = 110;     // one frame on the sheet, and his height in pixel-art blocks
  const F = { idle: [0, 1, 2, 1], blink: 3, talk: [4, 5], walk: 6, steps: 12, jump: 18, fall: 19, land: 20 };
  const img = new Image(), ready = new Promise(z => { img.onload = z; });
  img.src = pic('hero');
  return {
    W, H, FOOT, AX, TALL, GRID, F, ready, img,
    /* n: frame, cx and foot: where he stands, tall: his height there, dir: 1 right or -1 left */
    draw(x, n, cx, foot, tall, dir = 1, squash = 0) {
      if (!img.width) return;
      const k = tall / TALL, kx = k * (1 + squash * .5), ky = k * (1 - squash);
      x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.translate(cx, foot); x.scale(dir, 1);
      x.drawImage(img, n * W, 0, W, H, -AX * kx, -FOOT * ky, W * kx, H * ky);
      x.restore();
    },
    /* walking: one full cycle covers about two thirds of his height */
    stride: (gone, tall) => F.walk + Math.floor(gone / (tall * .62) * F.steps) % F.steps,
    rest: t => t % 3600 < 130 ? F.blink : F.idle[(t / 420 | 0) % 4]
  };
})();

/* ---------- Sound: a small chip synth ----------
   Band-limited pulse waves, shaped noise, a short echo and a compressor, so nothing clicks or jumps in level. */
const Sound = (() => {
  const SONG = {                                                        // D Hijaz over a maqsum beat, eighth notes
    lead: '0.14 5410 4.57 541. 7.87 5754 5414 0... c.a8 7875 7.54 5410 1457 8754 541y 0...',
    bass: '0.7.0.7. 0.7.0.7. 5.5.0.0. 0.7.0... a.a.0.7. 0.7.0.7. 1.1.1.7. 0.7.0...',
    beat: 'dt.td.t.'
  };
  const STEP = { c: 12, a: 10, y: -2 };
  function kit(c) {
    const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    const press = c.createDynamicsCompressor();
    press.threshold.value = -16; press.ratio.value = 4; press.attack.value = .003; press.release.value = .2;
    const master = gain(.85), fx = gain(1.5), music = gain(.42), soft = c.createBiquadFilter(), echo = gain(.2), delay = c.createDelay(.5), back = gain(.3), dull = c.createBiquadFilter();
    soft.type = 'lowpass'; soft.frequency.value = 7200; dull.type = 'lowpass'; dull.frequency.value = 2400; delay.delayTime.value = .15;
    fx.connect(soft); music.connect(soft); soft.connect(master); master.connect(press); press.connect(c.destination);
    fx.connect(echo); echo.connect(delay); delay.connect(dull); dull.connect(master); dull.connect(back); back.connect(delay);
    const pulse = duty => {
      const n = 22, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) { re[k] = 2 / (k * Math.PI) * Math.sin(2 * Math.PI * k * duty); im[k] = 2 / (k * Math.PI) * (1 - Math.cos(2 * Math.PI * k * duty)); }
      return c.createPeriodicWave(re, im);
    };
    const waves = { thin: pulse(.125), pulse: pulse(.25), square: pulse(.5) };
    const hiss = c.createBuffer(1, c.sampleRate, c.sampleRate), d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const now = () => c.currentTime + .01;
    function shape(g, t, len, v, attack) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + attack);
      g.gain.exponentialRampToValueAtTime(Math.max(.0001, v * .0015), t + len);
      g.gain.linearRampToValueAtTime(0, t + len + .012);
    }
    function note(f, t, len, v, o = {}) {
      const s = c.createOscillator(), g = c.createGain();
      if (waves[o.wave || 'pulse']) s.setPeriodicWave(waves[o.wave || 'pulse']); else s.type = o.wave;
      s.frequency.setValueAtTime(f, t);
      if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len * (o.bend || .8));
      shape(g, t, len, v, o.attack || .004);
      let end = g;
      if (o.pan && c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = o.pan; g.connect(end); }
      s.connect(g); end.connect(o.bus || fx);
      s.start(t); s.stop(t + len + .03);
    }
    function noise(t, len, v, f, o = {}) {
      const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
      s.buffer = hiss; s.loop = true;
      q.type = o.type || 'bandpass'; q.Q.value = o.q || 1.2; q.frequency.setValueAtTime(f, t);
      if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + len);
      shape(g, t, len, v, o.attack || .002);
      s.connect(q); q.connect(g); g.connect(o.bus || fx);
      s.start(t, Math.random() * .8); s.stop(t + len + .03);
    }
    const line = (t, gap, list, len, v, o) => list.forEach((f, i) => f && note(f, t + i * gap, len, v, o));
    const PENTA = [587, 659, 784, 880, 988, 1175, 1319, 1568, 1760];
    const scatter = (t, span, up) => {                                     // one pluck per handful of flying pixels
      for (let i = 0; i < 30; i++) {
        const k = i / 30, n = (up ? k : 1 - k) * 5 + Math.random() * 3.4 | 0;
        note(PENTA[Math.min(8, n)], t + span * k ** 1.25 + Math.random() * .02, .09, .05 + .03 * Math.random(), { wave: 'thin', pan: Math.random() * 1.4 - .7 });
      }
    };
    let foot = 0;
    const tunes = {
      select: t => { note(659, t, .07, .13); note(988, t + .055, .13, .13); },
      nav: t => { note(784, t, .07, .11); note(523, t + .055, .13, .11); },
      step: t => noise(t, .05, .55, (foot ^= 1) ? 760 : 980, { q: 1.6 }),
      jump: t => note(220, t, .2, .15, { wave: 'square', to: 620 }),
      land: t => { note(150, t, .1, .26, { wave: 'triangle', to: 60 }); noise(t, .06, .1, 420, { type: 'lowpass' }); },
      coin: t => { note(988, t, .07, .12); note(1319, t + .065, .34, .13); },
      talk: t => note(330 + Math.random() * 110, t, .04, .07, { wave: 'square' }),
      meow: t => { note(620, t, .13, .1, { wave: 'triangle', to: 940, attack: .02 }); note(940, t + .12, .26, .12, { wave: 'triangle', to: 520, attack: .01 }); note(1880, t + .12, .2, .025, { wave: 'sine', to: 1040 }); },
      door: t => { noise(t, .26, .13, 500, { to: 2600 }); line(t, .06, [330, 392, 494, 659], .14, .12); },
      heart: t => line(t, .065, [784, 1047, 1319], .2, .11),
      item: t => { line(t, .07, [523, 659, 784], .12, .11); note(1047, t + .21, .4, .12); note(659, t + .21, .4, .07, { wave: 'triangle' }); },
      intro: t => { line(t, .085, [294, 370, 440, 587, 740], .16, .12); note(880, t + .43, .6, .13); note(587, t + .43, .6, .08); note(147, t + .43, .6, .2, { wave: 'triangle' }); },
      complete: t => {
        line(t, .1, [392, 523, 659, 784], .15, .12); line(t, .1, [330, 392, 523, 659], .15, .07, { wave: 'thin' });
        for (const [f, v] of [[1047, .12], [784, .08], [659, .07]]) note(f, t + .42, .7, v);
        note(131, t + .42, .7, .22, { wave: 'triangle' });
      },
      victory: t => {
        line(t, .13, [523, 523, 523, 659, 784, 0, 659, 784], .18, .12); line(t, .13, [392, 392, 392, 523, 659, 0, 523, 659], .18, .07, { wave: 'thin' });
        line(t, .26, [131, 131, 165, 196], .24, .22, { wave: 'triangle' });
        for (let i = 0; i < 8; i++) noise(t + i * .13, .04, .05, 5200, { type: 'highpass' });
        for (const [f, v] of [[1047, .13], [784, .08], [659, .07]]) note(f, t + 1.06, 1.1, v);
        note(131, t + 1.06, 1.1, .24, { wave: 'triangle' });
      },
      secret: t => { for (let i = 0; i < 14; i++) note(330 * 2 ** (i / 12), t + i * .045, .09, .1); note(740, t + .65, .6, .12); note(1109, t + .65, .6, .09); },
      toFormal: t => {
        note(196, t, .24, .14, { wave: 'square', to: 560 });                // he jumps up to the middle
        noise(t, .46, .07, 300, { to: 1800 });
        note(110, t + .72, .34, .3, { wave: 'triangle', to: 45 });          // he comes apart
        noise(t + .72, .22, .13, 2400, { to: 500 });
        scatter(t + .76, .86, true);
        [[147, .16], [220, .1], [294, .09], [370, .07], [440, .05]].forEach(([f, v], i) => note(f, t + 1.62 + i * .025, 1.7, v, { wave: 'sine', attack: .05 }));
      },
      toPlay: t => {
        noise(t, .4, .08, 1400, { to: 260 });
        note(110, t + .46, .3, .26, { wave: 'triangle', to: 50 });
        scatter(t + .48, .84, false);
        line(t + 1.38, .075, [440, 587, 740, 880], .15, .12);
        note(150, t + 1.98, .12, .28, { wave: 'triangle', to: 58 }); noise(t + 1.98, .08, .1, 420, { type: 'lowpass' });
      }
    };
    const LEAD = SONG.lead.replace(/ /g, ''), BASS = SONG.bass.replace(/ /g, '');
    const semi = ch => ch in STEP ? STEP[ch] : +ch;
    function beat(i, t, len) {
      const a = LEAD[i % 64], b = BASS[i % 64], r = SONG.beat[i % 8], o = { bus: music };
      if (a !== '.') note(587.33 * 2 ** (semi(a) / 12) / 2, t, len * 1.7, .15, { ...o, wave: 'thin' });
      if (b !== '.') note(73.42 * 2 ** (semi(b) / 12), t, len * 1.5, .34, { ...o, wave: 'triangle' });
      if (r === 'd') note(120, t, .13, .36, { ...o, wave: 'sine', to: 48 });
      if (r === 't') noise(t, .05, .12, 2300, { ...o, q: 2 });
    }
    return { play: n => tunes[n](now()), tunes, beat, now };
  }

  const MODES = ['fx', 'all', 'off'];
  let c, k, timer, step = 0, next = 0;
  let state = store.get('saeed_sound') || (store.get('saeed_audio') === 'off' ? 'off' : 'fx');
  const LEN = 60 / 112 / 2;
  function wake() {
    if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); k = kit(c); }
    if (c.state === 'suspended') c.resume();
  }
  function music() {
    const want = state === 'all' && mode() === 'play' && !document.hidden;
    if (!want) { clearInterval(timer); timer = 0; return; }
    if (timer) return;
    try { wake(); } catch (e) { return; }
    step = 0; next = c.currentTime + .12;
    timer = setInterval(() => { while (next < c.currentTime + .35) { k.beat(step++, next, LEN); next += LEN; } }, 90);
  }
  document.addEventListener('visibilitychange', music);
  document.addEventListener('mode', () => setTimeout(music, 60));
  return {
    kit,
    play(name) { if (state !== 'off') try { wake(); k.play(name); } catch (e) { /* no audio here */ } },
    start: music,
    cycle() { state = MODES[(MODES.indexOf(state) + 1) % 3]; store.set('saeed_sound', state); music(); return state; },
    get state() { return state; }
  };
})();

/* ---------- Pixel <-> formal ----------
   One person, two forms. His pixel avatar jumps out of the game, comes apart, and the same pixels fly
   together as the name at the top of the formal page. On the way back the name breaks up and becomes him. */
const Shift = (() => {
  const c = $('shift'), x = c.getContext('2d'), root = document.documentElement;
  const PLAY = [13, 8, 32], FORMAL = [13, 13, 14], RED = '#b3131f';
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  const low = el('canvas'), lx = low.getContext('2d');
  let W, H, K, body = [], busy = false;
  const inOut = p => p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const mix = (a, b, p) => a + (b - a) * p;
  const rgb = (a, b = a, p = 0) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], p))).join()})`;
  Hero.ready.then(() => {                                                   // read him off block by block
    const s = el('canvas', { width: Hero.W, height: Hero.H }), g = s.getContext('2d', { willReadFrequently: true });
    g.drawImage(Hero.img, 0, 0, Hero.W, Hero.H, 0, 0, Hero.W, Hero.H);
    try {
      const d = g.getImageData(0, 0, Hero.W, Hero.H).data, c = Hero.TALL / Hero.GRID;
      for (let gy = 0; gy < Hero.GRID; gy++) for (let gx = -33; gx < 33; gx++) {
        const a = Math.round(Hero.AX + (gx + .5) * c), b = Math.round(Hero.FOOT - Hero.TALL + (gy + .5) * c), i = (b * Hero.W + a) * 4;
        if (d[i + 3] > 150) body.push([gx, gy, [d[i], d[i + 1], d[i + 2]]]);
      }
    } catch (e) { body = []; }
  });
  const run = (ms, draw) => new Promise(done => {
    const t0 = performance.now();
    const step = now => { const p = clamp((now - t0) / ms); draw(p); if (p < 1) requestAnimationFrame(step); else done(); };
    requestAnimationFrame(step);
  });
  const ground = color => { x.fillStyle = color; x.fillRect(0, 0, W, H); };
  /* ordered dither, the way old consoles faded: amount 0 is clear, 1 is solid */
  function dither(amount, ox, oy, color) {
    const s = W < 700 ? 6 : 8, w = Math.ceil(W / s), h = Math.ceil(H / s);
    if (low.width !== w || low.height !== h) { low.width = w; low.height = h; }
    const im = lx.createImageData(w, h), d = im.data, far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy));
    for (let j = 0, i = 0; j < h; j++) for (let a = 0; a < w; a++, i += 4) {
      const edge = amount * 1.08 - (BAYER[(j & 7) * 8 + (a & 7)] / 64 * .42 + Math.hypot(a * s - ox, j * s - oy) / far * .58);
      if (edge <= 0) continue;
      const k = edge < .03 ? [244, 200, 66] : edge < .09 ? [149, 102, 240] : color;
      d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; d[i + 3] = 255;
    }
    lx.putImageData(im, 0, 0);
    x.imageSmoothingEnabled = false;
    x.drawImage(low, 0, 0, w * s, h * s);
  }
  const avatar = (cx, foot, tall, frame, squash = 0) => Hero.draw(x, frame, cx, foot, tall, 1, squash);
  const middle = () => [W / 2, H / 2 + Hero.GRID * K / 2];
  /* the formal name, read off as points exactly where the page sets it */
  function letters() {
    const h = document.querySelector('#formal h1'), r = h.getBoundingClientRect(), cs = getComputedStyle(h), size = parseFloat(cs.fontSize);
    const b = el('canvas', { width: Math.ceil(r.width) + 20, height: Math.ceil(r.height) + 40 }), g = b.getContext('2d', { willReadFrequently: true });
    const rtl = cs.direction === 'rtl';
    g.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    g.direction = cs.direction; g.textAlign = rtl ? 'right' : 'left'; g.textBaseline = 'alphabetic';
    const m = g.measureText(h.textContent), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
    g.fillStyle = '#fff';
    g.fillText(h.textContent, rtl ? r.width + 10 : 10, 20 + (r.height - up - down) / 2 + up);
    const d = g.getImageData(0, 0, b.width, b.height).data;
    for (let q = size > 60 ? 2.4 : 1.9; ; q += .3) {
      const list = [];
      for (let j = 0; j < b.height; j += q) for (let a = 0; a < b.width; a += q) if (d[((j | 0) * b.width + (a | 0)) * 4 + 3] > 110) list.push([r.left - 10 + a, r.top - 20 + j]);
      if (list.length < 3400) return { list, q };
    }
  }
  function swarm(name) {
    const [cx, foot] = middle(), n = Math.max(body.length, name.list.length), out = [];
    const order = body.map((_, i) => i).sort(() => Math.random() - .5);
    for (let i = 0; i < n; i++) {
      const b = body[order[i % body.length]], to = name.list[Math.floor(i * name.list.length / n)];
      const ax = cx + b[0] * K, ay = foot + (b[1] - Hero.GRID) * K;
      const turn = Math.atan2(ay - H / 2, ax - W / 2) + Math.random() * 1.6 - .5, reach = 90 + Math.random() * Math.min(W, H) * .42;
      out.push({ ax, ay, mx: ax + Math.cos(turn) * reach, my: ay + Math.sin(turn) * reach, to, c: b[2], late: .1 + Math.random() * .24 });
    }
    return out;
  }
  /* p = 0 is the avatar, p = 1 is the name */
  function fly(list, p, q) {
    for (const s of list) {
      const e = inOut(clamp((p - s.late) / .64)), i = 1 - e, size = mix(K, q + .35, e), snap = e > .92 || e < .03 ? 1 : 2;
      const a = i * i * s.ax + 2 * i * e * s.mx + e * e * s.to[0], b = i * i * s.ay + 2 * i * e * s.my + e * e * s.to[1];
      x.fillStyle = e < .02 ? rgb(s.c) : e < .5 ? rgb(s.c, [244, 200, 66], e * 2) : rgb([244, 200, 66], [255, 255, 255], e * 2 - 1);
      if (snap > 1) x.fillRect(Math.round(a / snap) * snap, Math.round(b / snap) * snap, size, size); else x.fillRect(a, b, size, size);
    }
  }
  function swap(to, target) {
    root.dataset.mode = to;
    $('play').hidden = to !== 'play';
    $('formal').hidden = to !== 'formal';
    document.querySelector('meta[name=theme-color]').content = to === 'play' ? '#0d0820' : '#0d0d0e';
    document.dispatchEvent(new CustomEvent('mode', { detail: to }));
    const at = target && document.getElementById(target);
    root.style.scrollBehavior = 'auto';
    if (at && target !== to) at.scrollIntoView(); else scrollTo(0, 0);
    root.style.scrollBehavior = '';
    const h = document.querySelector('#' + to + ' h1');
    if (h) h.focus({ preventScroll: true });
    try { history.replaceState(null, '', '#' + (target || to)); } catch (e) { /* preview frames refuse it */ }
  }
  const spot = r => {                                                       // where he stands in the game, or the button pressed
    const s = window.Game && window.Game.spot();
    return s && s.foot < H + 30 && s.foot > 120 ? s : { x: r ? r.left + r.width / 2 : W / 2, foot: r ? r.top + r.height : H * .7, tall: 90 };
  };
  async function toFormal(r) {
    const from = spot(r), [cx, foot] = middle();
    await run(520, p => {
      const e = inOut(p);
      x.clearRect(0, 0, W, H);
      dither(p, from.x, from.foot - 40, PLAY);
      avatar(mix(from.x, cx, e), mix(from.foot, foot, e) - Math.sin(p * Math.PI) * H * .1, mix(from.tall, K * Hero.GRID, e), p < .5 ? Hero.F.jump : p < .9 ? Hero.F.fall : 0);
    });
    swap('formal');
    const h = document.querySelector('#formal h1'), cs = getComputedStyle(h);
    await Promise.race([document.fonts ? document.fonts.load(`${cs.fontWeight} 40px ${cs.fontFamily}`, h.textContent).catch(() => 0) : 0, new Promise(z => setTimeout(z, 700))]);
    const name = letters(), list = swarm(name);
    await run(200, p => { ground(rgb(PLAY)); avatar(cx, foot, K * Hero.GRID, p < .6 ? Hero.F.land : 0, Math.sin(p * Math.PI) * .05); });
    await run(940, p => { ground(rgb(PLAY, FORMAL, clamp(p * 1.4))); fly(list, p, name.q); });
    const top = document.querySelector('.cv-top').getBoundingClientRect().bottom;
    await run(560, p => {                                                    // the black lifts and stays as the page header
      const y = mix(H + 6, top, inOut(p));
      x.clearRect(0, 0, W, H);
      x.fillStyle = rgb(FORMAL); x.fillRect(0, top - 1, W, Math.max(0, y - top + 1));
      x.fillStyle = RED; x.fillRect(0, y - 5, W, 5);
      x.globalAlpha = clamp(1 - p * 2.6); fly(list, 1, name.q); x.globalAlpha = 1;
    });
  }
  async function toPlay() {
    const bar = document.querySelector('.cv-top').getBoundingClientRect(), seen = bar.top > -20, from = seen ? bar.bottom : 0;
    await run(440, p => {
      const y = mix(from, H + 6, inOut(p));
      x.clearRect(0, 0, W, H);
      x.fillStyle = rgb(FORMAL); x.fillRect(0, from, W, y - from);
      x.fillStyle = RED; x.fillRect(0, y - 5, W, 5);
    });
    root.style.scrollBehavior = 'auto'; scrollTo(0, 0); root.style.scrollBehavior = '';
    const name = letters(), list = swarm(name), [cx, foot] = middle();
    await run(920, p => { ground(rgb(FORMAL, PLAY, clamp(p * 1.3 - .2))); fly(list, 1 - p, name.q); });
    swap('play');
    await new Promise(z => setTimeout(z, 30));
    const to = spot(null);
    await run(620, p => {
      const e = inOut(p);
      x.clearRect(0, 0, W, H);
      dither(1 - p, to.x, to.foot - 40, PLAY);
      avatar(mix(cx, to.x, e), mix(foot, to.foot, e) - Math.sin(p * Math.PI) * H * .12, mix(K * Hero.GRID, to.tall, e), p < .12 ? Hero.F.land : p < .55 ? Hero.F.jump : p < .94 ? Hero.F.fall : Hero.F.land);
    });
  }
  const hold = e => e.preventDefault();
  async function go(to, from, target) {
    if (busy || to === mode()) return;
    busy = true;
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    if (calm.matches || document.hidden || !body.length) { swap(to, target); busy = false; return; }
    Sound.play(to === 'formal' ? 'toFormal' : 'toPlay');
    W = root.clientWidth; H = innerHeight; K = clamp(H * .56 / Hero.GRID, 2.4, 5.4);
    const d = Math.min(2, devicePixelRatio || 1);
    c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px';
    x.setTransform(d, 0, 0, d, 0, 0);
    root.classList.add('busy');
    addEventListener('wheel', hold, { passive: false }); addEventListener('touchmove', hold, { passive: false });
    try { await (to === 'formal' ? toFormal(r) : toPlay()); } catch (e) { if (mode() !== to) swap(to, target); } finally {
      root.classList.remove('busy');
      removeEventListener('wheel', hold); removeEventListener('touchmove', hold);
      x.clearRect(0, 0, W, H);
      busy = false;
      if (target && target !== to) { const t = document.getElementById(target); if (t) t.scrollIntoView(); }
    }
  }
  return { go, swap };
})();

document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) Shift.go(b.dataset.go, b);
});
/* in-page links, handled here so they also work inside preview frames */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const to = document.getElementById(a.hash.slice(1));
  if (!to) return;
  e.preventDefault();
  const top = a.hash === '#formal' || a.hash === '#main-content';
  const behavior = calm.matches ? 'auto' : 'smooth';
  if (top) scrollTo({ top: 0, behavior }); else to.scrollIntoView({ behavior });
  to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true });
  try { history.replaceState(null, '', a.hash); } catch (err) { /* preview frames refuse it */ }
});
const wanted = () => { const h = location.hash.slice(1); return h === 'formal' || h.startsWith('cv-') ? 'formal' : h ? 'play' : ''; };
addEventListener('hashchange', () => {
  const w = wanted();
  if (w && w !== mode()) Shift.go(w, null, location.hash.slice(1));
});

/* ---------- Drawing <-> render sliders ---------- */
all('.cmp input').forEach(i => i.addEventListener('input', () => i.parentNode.style.setProperty('--p', i.value + '%')));

/* ---------- Viewer for certificates and whole boards ---------- */
function openView(src, title, board) {
  Sound.play('item');
  $('view').classList.toggle('board', !!board);
  $('view-img').src = src; $('view-img').alt = $('view-cap').textContent = title;
  $('view').showModal(); $('view').scrollTop = 0;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cert]');
  if (b) openView(pic('cert-' + b.dataset.cert), b.querySelector('b').textContent);
  const d = e.target.closest('[data-board]');
  if (d) openView(pic('board-' + d.dataset.board), d.dataset.title, true);
});
$('view-x').addEventListener('click', () => $('view').close());
$('view').addEventListener('click', e => { if (e.target === $('view')) $('view').close(); });
