// Chef Marina — the scooter ride: out of the driveway and all the way down Barrington Way.
// Self-contained; load after outdoor.js (it adds a scooter to the front yard and wraps drawProp / propActions, nothing else is changed).
//   Scooter.open()      the ride, full screen inside #panel          Scooter.close()          Scooter.active
// Side-on: she rolls by herself and never falls off or loses. Two big picture buttons (and the keyboard on a laptop):
//   💨 push  = a kick: faster (as often as she likes)            keys: → or D
//   ⬆️ jump  = hop (held a little longer = higher); again IN THE AIR = a trick (tailwhip, backflip, superman, spin, in turn)   keys: space or ↑
//            tapping the picture itself is the same as ⬆️
// Wooden ramps throw her high (jump on the ramp = higher still). A trick landed = stars and a burst of speed; landing in the middle of one = a wobble, nothing lost.
// Treasures (gems, stars, shells, hearts, and big rainbow gems up high) each sing a note when she gets them: a Japanese "in" scale with its
// narrow half steps, a neutral in-between note every few and a little bend up into every note, square-wave chiptune. Getting them in a row climbs the scale.
// Leaf piles (snow drifts in winter) burst and may hide a treasure; puddles splash. At the end of the street Daddy is waiting; then her treasure is counted.
// The street: her own house (the front-yard picture) at the cul-de-sac end, the street sign, the neighbours' houses among the trees, stone walls and
// mailboxes, and the stop sign at the corner. The season follows the front yard (🍂 / ❄️). Best ride kept in localStorage 'cm_scooter' (optional).
// The pictures are PixelLab sprites in assets/scooter/scooter.png (+ .json). The little pictures drawn in code below are only the
// stand-ins used until that sheet has loaded (or if it cannot be loaded): everything works the same with either.
(function () {
  'use strict';
  const LEN = 5400, BASEV = 58, MAXV = 235, GRAV = 480;
  const R = (a, b) => a + Math.random() * (b - a), CL = (v, a, b) => Math.max(a, Math.min(b, v)), PICK = a => a[(Math.random() * a.length) | 0];
  const hash = n => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const snow = () => { try { return WEATHER === 'snow'; } catch (e) { return false; } };
  let S = null;

  // ------------------------------------------------------------------ sound: the treasure notes
  const A2 = () => (typeof Audio2 !== 'undefined' && Audio2) || null;
  const CENTS = [0, 90, 498, 702, 792, 1200, 1290, 1698, 1902, 1992, 2400];      // miyako-bushi / "in" scale on D, half steps kept narrow
  const NEUTRAL = [350, 850, 1550];                                                 // the in-between notes (neither major nor minor)
  let muted = false;
  function note(cents, o) {
    const a = A2(), ac = a && a.ctx; if (!ac || muted) return; o = o || {};
    const t = ac.currentTime + (o.at || 0), f = 293.66 * Math.pow(2, cents / 1200) * (o.oct || 2), len = o.len || 0.2, vol = o.vol || 0.11;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(ac.destination);
    const o1 = ac.createOscillator(); o1.type = 'square'; o1.frequency.setValueAtTime(f * Math.pow(2, -(o.bend == null ? 60 : o.bend) / 1200), t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.045);
    o1.frequency.setValueAtTime(f, t + len * 0.55); o1.frequency.linearRampToValueAtTime(f * 1.006, t + len);      // a tiny lift at the end, like a plucked string let go
    const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 2.004, t); g2.gain.value = 0.5; o2.connect(g2); g2.connect(g);
    o1.connect(g); o1.start(t); o2.start(t); o1.stop(t + len + 0.02); o2.stop(t + len + 0.02);
  }
  function sing(big) {                                // the next note of the tune: up the scale while she keeps collecting, turning round at the top
    const now = performance.now(); if (now - S.lastNote > 1150) { S.deg = PICK([0, 2, 3]); S.dir = 1; S.run = 0; }
    S.lastNote = now; S.run++;
    let c = CENTS[S.deg]; if (S.run % 5 === 4) c = NEUTRAL[Math.min(2, (S.deg / 4) | 0)];
    note(c, { len: big ? 0.5 : 0.22, vol: big ? 0.14 : 0.1 });
    if (big) [2, 3, 5, 7].forEach((d, i) => note(CENTS[CL(S.deg + d, 0, 10)], { at: 0.07 * (i + 1), len: 0.3, vol: 0.08, bend: 30 }));
    S.deg += S.dir; if (S.deg >= CENTS.length - 1 || S.deg <= 0) S.dir = -S.dir; S.deg = CL(S.deg, 0, CENTS.length - 1);
  }
  const sfx = (k, o) => { try { A2().sfx(k, o); } catch (e) { } };
  const blip = (n, type, len, vol) => { try { A2().blip(n, type, len, vol); } catch (e) { } };
  const noise = (len, vol, hp) => { try { A2().noise(len, vol, hp); } catch (e) { } };
  const whoosh = up => { try { A2().whoosh(up); } catch (e) { } };

  // ------------------------------------------------------------------ little pictures (drawn once into small canvases)
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const px = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function pat(rows, map) { const c = cvs(rows[0].length, rows.length), g = c.getContext('2d'); rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (map[r[i]]) px(g, i, j, 1, 1, map[r[i]]); }); return c; }
  const GEM = ['..LLLLL..', '.LLBBBBD.', 'LLBBBBBDD', 'BBBBBBDDD', '.BBBBDDD.', '..BBDDD..', '...BDD...', '....D....'];
  const STAR = ['....L....', '....Y....', '...LYY...', 'LYYYYYYYD', '.LYYYYYD.', '..YYYYY..', '..YYDYY..', '.YYD.DYY.', '.YD...DD.'];
  const SHELL = ['..LLLLL..', '.LBDBDBL.', 'LBDBDBDBD', 'LBDBDBDBD', '.BDBDBDB.', '..BDBDB..', '...DBD...', '...DDD...'];
  const HEART = ['.LL...BB.', 'LBBB.BBBD', 'LBBBBBBBD', 'BBBBBBBBD', '.BBBBBBD.', '..BBBBD..', '...BBD...', '....D....'];
  const BIG = ['....LLLLL....', '...LLLBBBD...', '..LLLBBBBDD..', '.LLLBBBBBDDD.', 'RRRRRRRRRRRRR', 'OOOOOOOOOOOOO', '.YYYYYYYYYYY.', '..GGGGGGGGG..', '...CCCCCCC...', '....VVVVV....', '.....VVV.....', '......V......'];
  const TRE = {
    gem0: pat(GEM, { L: '#d6f4ff', B: '#4fc3ff', D: '#1f7fd6' }), gem1: pat(GEM, { L: '#ffe0f4', B: '#ff6fb7', D: '#c43a86' }), gem2: pat(GEM, { L: '#e6ffd9', B: '#63d86b', D: '#2c9a3c' }), gem3: pat(GEM, { L: '#efe0ff', B: '#a877f5', D: '#6a3fc0' }),
    star: pat(STAR, { L: '#fffbd0', Y: '#ffd32a', D: '#e09a12' }), shell: pat(SHELL, { L: '#fff6ee', B: '#ffd2c4', D: '#f09a9a' }), heart: pat(HEART, { L: '#ffc2d6', B: '#ff4d6d', D: '#c2264a' }),
    big: pat(BIG, { L: '#ffffff', B: '#d9f6ff', D: '#9fdcff', R: '#ff4d6d', O: '#ff9a2a', Y: '#ffd32a', G: '#4cd964', C: '#3d9bff', V: '#a877f5' })
  };
  const SMALL = ['gem0', 'gem1', 'gem2', 'gem3', 'star', 'shell', 'heart'];
  // ------------------------------------------------------------------ the sprite sheet (PixelLab art)
  const ART = { img: null, map: null, ok: false, cache: {}, req: false };
  function loadArt() {
    if (ART.req) return; ART.req = true;
    try { fetch('assets/scooter/scooter.json').then(r => r.json()).then(j => { const i = new Image(); i.onload = () => { ART.img = i; ART.map = j; ART.ok = true; if (S) { try { S.pic = pics(snow()); } catch (e) { } } }; i.src = 'assets/scooter/scooter.png'; }).catch(() => { }); } catch (e) { }
  }
  function spr(name, opt) {                           // one sprite as a small canvas (cached); opt = Marina's hair / glasses / dye, as in the rest of the game
    if (!ART.ok) return null; const key = opt ? name + JSON.stringify(opt) : name; if (ART.cache[key] !== undefined) return ART.cache[key];
    const r = ART.map[name]; if (!r) return (ART.cache[key] = null);
    const c = cvs(r[2], r[3]); c.getContext('2d').drawImage(ART.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    if (opt) { try { recolor(c, opt); } catch (e) { } }
    return (ART.cache[key] = c);
  }
  const frames = base => { let n = 0; if (ART.ok) while (ART.map[base + '_' + n]) n++; return n; };
  const tre = k => spr(k) || TRE[k] || TRE.star;      // a treasure's picture
  const FONT = { A: '010101111101101', B: '110101110101110', R: '110101110101101', I: '111010010010111', N: '101111111111101', G: '011100101101011', T: '111010010010010', O: '010101101101010', W: '101101111111101', Y: '101101010010010', S: '011100010001110', P: '110101110100100', ' ': '000000000000000' };
  function word(g, s, x, y, col) { g.fillStyle = col; for (const ch of s) { const f = FONT[ch] || FONT[' ']; for (let i = 0; i < 15; i++) if (f[i] === '1') g.fillRect(x + i % 3, y + ((i / 3) | 0), 1, 1); x += 4; } }
  const blob = (g, x, y, r, c) => { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - w, y + j, w * 2, 1); } };
  function treePic(seed, win) {                       // a big oak / maple: trunk and a crown of leaf blobs (bare with snow in winter)
    const c = cvs(90, 120), g = c.getContext('2d'), cols = win ? ['#6b5a52', '#7d6a60'] : [['#c8642a', '#e09030', '#b5482f'], ['#e3a02c', '#f0c040', '#c8642a'], ['#b5482f', '#d8603a', '#8a3a24'], ['#7a9a3c', '#a0b84a', '#c8a030']][seed % 4];
    px(g, 41, 62, 8, 58, '#5a4034'); px(g, 41, 62, 2, 58, '#70523f'); px(g, 47, 62, 2, 58, '#44302a');
    if (win) { for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.26 + hash(seed + i) * 0.2, l = 30 + hash(seed * 3 + i) * 22; g.strokeStyle = cols[i & 1]; g.lineWidth = i % 3 ? 1 : 2; g.beginPath(); g.moveTo(45, 66); g.lineTo(45 + Math.cos(a) * l, 66 + Math.sin(a) * l); g.stroke(); px(g, Math.round(45 + Math.cos(a) * l * 0.7) - 2, Math.round(66 + Math.sin(a) * l * 0.7) - 1, 5, 1, '#fff'); } return c; }
    for (let i = 0; i < 16; i++) blob(g, 45 + Math.round((hash(seed + i * 7) - 0.5) * 52), 40 + Math.round((hash(seed * 5 + i) - 0.5) * 44), 12 + ((hash(seed + i * 3) * 8) | 0), cols[i % 3]);
    for (let i = 0; i < 40; i++) px(g, 12 + ((hash(seed + i * 11) * 66) | 0), 10 + ((hash(seed + i * 13) * 60) | 0), 2, 1, i & 1 ? 'rgba(255,240,180,.55)' : 'rgba(90,30,10,.3)');
    return c;
  }
  function housePic(v, win) {                         // the neighbours: New England houses, each a little different
    const W = 150, H = 112, c = cvs(W, H), g = c.getContext('2d'), P = [['#f4f1ea', '#d9d4c8', '#2f3440', '#5a5f6b'], ['#b7b0a2', '#9d968a', '#f6f4ee', '#4b4f58'], ['#f0d98a', '#d6bf70', '#ffffff', '#6b4a3a'], ['#8fa8bd', '#7892a8', '#ffffff', '#3d4654']][v % 4];
    const wall = P[0], line = P[1], shut = P[2], roof = win ? '#f2f6fa' : P[3], two = v % 2 === 0, top = two ? 38 : 60, bw = two ? 96 : 112, bx = 8;
    px(g, bx, top, bw, H - top, wall); for (let y = top + 3; y < H; y += 4) px(g, bx, y, bw, 1, line);
    for (let j = 0; j < 22; j++) px(g, bx - 4 + j, top - 22 + j, 1, 1, roof); for (let j = 0; j < 22; j++) px(g, bx - 4, top - 22 + j, 0, 0, roof);
    for (let j = 0; j < 20; j++) px(g, bx - 4 + (two ? 0 : j * 0.9), top - 20 + j, bw + 8 - (two ? 0 : j * 1.8), 1, j < 2 && !win ? '#00000022' : roof);
    if (two) { px(g, bx - 4, top - 20, bw + 8, 20, roof); for (let y = top - 17; y < top; y += 4) px(g, bx - 4, y, bw + 8, 1, 'rgba(0,0,0,.12)'); }
    else { g.clearRect(0, 0, W, top - 20); for (let j = 0; j < 20; j++) { const w = bw + 8 - (19 - j) * 1.4; px(g, bx - 4 + (bw + 8 - w) / 2, top - 20 + j, w, 1, roof); if (j % 4 === 3) px(g, bx - 4 + (bw + 8 - w) / 2, top - 20 + j, w, 1, 'rgba(0,0,0,.12)'); } }
    px(g, bx + bw - 26, top - 30, 10, 14, '#a8523a'); px(g, bx + bw - 27, top - 32, 12, 3, '#8a3f2c'); if (win) px(g, bx + bw - 27, top - 34, 12, 2, '#fff');
    const winAt = (x, y) => { px(g, x - 4, y - 1, 3, 14, shut); px(g, x + 11, y - 1, 3, 14, shut); px(g, x - 1, y - 1, 12, 14, '#fff'); px(g, x, y, 10, 12, '#9fc8e6'); px(g, x + 4, y, 1, 12, '#fff'); px(g, x, y + 5, 10, 1, '#fff'); px(g, x, y, 4, 3, '#d9efff'); };
    const dx = bx + (bw >> 1) - 6; px(g, dx - 2, H - 30, 16, 30, '#fff'); px(g, dx, H - 28, 12, 28, v % 4 === 2 ? '#8a2f2a' : v % 4 === 3 ? '#b03a2e' : '#2f3440'); px(g, dx + 9, H - 14, 2, 2, '#e8c860'); px(g, dx - 4, H - 2, 20, 2, '#b9b9b9');
    winAt(bx + 14, H - 30); winAt(bx + bw - 24, H - 30); if (two) { winAt(bx + 14, top + 10); winAt(bx + bw - 24, top + 10); winAt(dx + 1, top + 10); }
    const gx = bx + bw; px(g, gx, H - 40, W - gx - 2, 40, wall); for (let y = H - 37; y < H; y += 4) px(g, gx, y, W - gx - 2, 1, line);      // the garage on the side
    for (let j = 0; j < 12; j++) px(g, gx - 2, H - 52 + j, W - gx, 1, j % 4 === 3 ? 'rgba(0,0,0,.12)' : roof); px(g, gx, H - 52, W - gx - 2, 12, roof); px(g, gx + 5, H - 28, W - gx - 12, 28, '#fff'); for (let y = H - 22; y < H; y += 7) px(g, gx + 5, y, W - gx - 12, 1, '#d8d8d2');
    if (win) { px(g, bx - 4, top - 21, bw + 8, 2, '#fff'); }
    return c;
  }
  function mailbox(v) { const c = cvs(12, 22), g = c.getContext('2d'); px(g, 5, 8, 2, 14, '#7a5a40'); px(g, 1, 2, 10, 7, ['#2f3440', '#f4f1ea', '#b03a2e', '#3d6a4a'][v % 4]); px(g, 1, 2, 10, 1, 'rgba(255,255,255,.35)'); px(g, 10, 0, 1, 5, '#d83a2e'); px(g, 9, 0, 3, 2, '#d83a2e'); return c; }
  function wallPic(seed, win) { const c = cvs(96, 14), g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const x = (i % 13) * 7.4 + hash(seed + i) * 3, y = i < 13 ? 7 : 1 + hash(seed + i * 3) * 2, w = 6 + hash(seed + i * 5) * 4, h = 6 + hash(seed + i * 7) * 2; px(g, x | 0, y | 0, w | 0, h | 0, ['#9a9a96', '#b3b1aa', '#84847f', '#a6a29a'][i % 4]); px(g, x | 0, y | 0, w | 0, 1, win ? '#fff' : 'rgba(255,255,255,.3)'); } return c; }
  function signPic() { const c = cvs(64, 46), g = c.getContext('2d'); px(g, 31, 8, 2, 38, '#8d949c'); px(g, 2, 1, 60, 9, '#1f7a4a'); px(g, 2, 1, 60, 1, '#3aa068'); px(g, 2, 9, 60, 1, '#155a36'); word(g, 'BARRINGTON WAY', 4, 3, '#ffffff'); return c; }
  function stopPic() { const c = cvs(24, 52), g = c.getContext('2d'); px(g, 11, 20, 2, 32, '#8d949c'); for (let j = 0; j < 20; j++) { const k = j < 6 ? 6 - j : j > 13 ? j - 13 : 0; px(g, 2 + k, j, 20 - k * 2, 1, '#d8262e'); } px(g, 8, 0, 8, 1, '#fff'); px(g, 8, 19, 8, 1, '#fff'); px(g, 2, 6, 1, 8, '#fff'); px(g, 21, 6, 1, 8, '#fff'); word(g, 'STOP', 5, 8, '#ffffff'); return c; }
  function hoopPic() { const c = cvs(30, 64), g = c.getContext('2d'); px(g, 5, 10, 3, 54, '#3a3f48'); px(g, 5, 10, 14, 2, '#3a3f48'); px(g, 15, 0, 14, 16, '#f4f4f0'); px(g, 15, 0, 14, 1, '#c8c8c0'); px(g, 19, 6, 6, 6, '#d83a2e'); px(g, 20, 7, 4, 4, '#f4f4f0'); px(g, 17, 15, 10, 1, '#e8662a'); for (let i = 0; i < 4; i++) px(g, 18 + i * 2 + (i > 1 ? 1 : 0), 16, 1, 6 - Math.abs(i - 1.5) * 1.5, '#ffffffcc'); px(g, 2, 62, 10, 2, '#22252b'); return c; }
  function rampPic(w, h) { const c = cvs(w, h + 1), g = c.getContext('2d'); for (let i = 0; i < w; i++) { const t = Math.round((i + 1) / w * h); px(g, i, h - t, 1, t + 1, i % 7 === 6 ? '#a8763f' : '#c99555'); px(g, i, h - t, 1, 1, '#e8c184'); } px(g, w - 2, 0, 2, h + 1, '#8a5f33'); return c; }
  function pilePic(win) { const c = cvs(34, 14), g = c.getContext('2d'), cols = win ? ['#ffffff', '#eef4fa', '#dfe9f2'] : ['#c8642a', '#e09030', '#b5482f', '#d8a040', '#8a4a20']; for (let i = 0; i < 90; i++) { const x = hash(i * 3.1) * 30, m = 13 - Math.abs(x - 15) * 0.8, y = 14 - hash(i * 7.7) * Math.max(2, m); px(g, x | 0, y | 0, 3, 2, cols[i % cols.length]); } return c; }

  // ------------------------------------------------------------------ the street
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const HILLS = [[1180, 300, 16], [1900, 260, -9], [2700, 360, 22], [3500, 280, -10], [4250, 320, 15]];      // rolling ground: [centre, half width, height]
  function terr(x) { let h = 14 * (1 - smooth((x + 40) / 220)); for (const q of HILLS) { const d = Math.abs(x - q[0]); if (d < q[1]) h += q[2] * 0.5 * (1 + Math.cos(Math.PI * d / q[1])); } return h; }
  function rampAt(x) { for (const r of S.ramps) if (x >= r.x && x <= r.x + r.w) return r; return null; }
  const ground = x => { const r = rampAt(x); return terr(x) + (r ? r.h * (x - r.x) / r.w : 0); };      // height of the riding surface (up = +)
  function buildCourse() {
    const win = snow(), T = S.treasure = [], RA = S.ramps = [], OB = S.things = [], SC = S.scene = [];
    const coin = (x, up, k) => T.push({ x, up, k: k || PICK(SMALL), ph: Math.random() * 6 });
    const line = (x, n) => { for (let i = 0; i < n; i++) coin(x + i * 19, 13); };
    const arc = (x, n, top) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); coin(x + i * 19, 12 + (top - 12) * 4 * t * (1 - t)); } };
    let x = 250, last = '', n = 0;
    while (x < LEN - 420) {
      let k = PICK(['line', 'arc', 'arc', 'ramp', 'pile', 'puddle', 'wave']); if (k === last || (n < 2 && k !== 'line' && k !== 'arc')) k = n === 0 ? 'line' : 'arc'; last = k; n++;
      if (k === 'line') { line(x, 6); x += 190; }
      else if (k === 'arc') { arc(x, 5, 40); x += 170; }
      else if (k === 'wave') { for (let i = 0; i < 9; i++) coin(x + i * 19, 22 + Math.sin(i * 0.8) * 12); x += 250; }
      else if (k === 'ramp') { const w = 40, h = 17; RA.push({ x, w, h }); for (let i = 0; i < 7; i++) { const t = i / 6; coin(x + w + 12 + i * 24, 30 + 190 * t * (1 - t) * 1.2); } T.push({ x: x + w + 12 + 3 * 24, up: 104, k: 'big', ph: 0 }); x += 330; }
      else if (k === 'pile') { OB.push({ k: 'pile', x: x + 30, hid: Math.random() < 0.6 }); arc(x, 5, 36); x += 180; }
      else { OB.push({ k: 'puddle', x: x + 20, w: 30 }); arc(x - 6, 5, 34); x += 170; }
      x += R(30, 90);
    }
    line(LEN - 330, 8);
    // scenery, back to front
    for (let i = 0, tx = 430; tx < LEN + 300; i++) { SC.push({ k: 'tree', x: tx, v: i, z: 0 }); tx += 70 + hash(i * 9.3) * 150; }
    [980, 1960, 2960, 3980].forEach((hx, i) => { SC.push({ k: 'house', x: hx, v: i, z: 1 }); SC.push({ k: 'mail', x: hx - 96, v: i, z: 2 }); SC.push({ k: 'wall', x: hx + 150, v: i, z: 2 }); if (!win) SC.push({ k: 'pumpkin', x: hx + 6, z: 2 }); });
    SC.push({ k: 'sign', x: 470, z: 2 }, { k: 'hoop', x: 610, z: 2 }, { k: 'wall', x: 700, v: 7, z: 2 }, { k: 'niko', x: 722, z: 2 }, { k: 'wall', x: 2380, v: 9, z: 2 }, { k: 'wall', x: 3420, v: 11, z: 2 }, { k: 'sign', x: LEN + 70, z: 2 }, { k: 'stop', x: LEN + 120, z: 2 });
    SC.sort((a, b) => a.z - b.z || a.x - b.x);
    S.pic = pics(win);
    S.total = T.reduce((n, t) => n + (t.k === 'big' ? 5 : 1), 0);
  }

  function pics(win) {                                // the street's pictures for this season: the sprites, or the stand-ins drawn above
    if (ART.ok) { const w = win ? '_snow' : '', all = (b, n) => { const a = []; for (let i = 0; i < n; i++) { const c = spr(b.replace('#', i)); if (c) a.push(c); } return a; };
      const P = { art: true, tree: all(win ? 'tree_bare#' : 'tree_fall#', 3), house: all('house#' + w, 4), mail: all('mail#', 4), wall: [spr('wall' + w)], sign: spr('sign'), stop: spr('stop'), hoop: spr('hoop'), ramp: spr('ramp'), pile: spr(win ? 'drift' : 'pile'),
        pumpkin: spr('pumpkin'), puddle: spr(win ? 'puddle_ice' : 'puddle'), road: spr('road' + (win ? '_snow' : '_fall')), woods: spr('treeline' + (win ? '_snow' : '_fall')), burst: win ? 'snowburst' : 'leafburst' };
      if (P.tree.length && P.house.length && P.mail.length && P.wall[0] && P.sign && P.stop && P.hoop && P.ramp && P.pile) return P; }
    return { tree: [0, 1, 2, 3].map(i => treePic(i * 17 + 3, win)), house: [0, 1, 2, 3].map(i => housePic(i, win)), mail: [0, 1, 2, 3].map(mailbox), wall: [0, 1, 2].map(i => wallPic(i * 31 + 5, win)), sign: signPic(), stop: stopPic(), hoop: hoopPic(), ramp: rampPic(40, 17), pile: pilePic(win) };
  }

  // ------------------------------------------------------------------ the scooter and its rider
  function drawScooter(g, x, y, o) {                  // standing on (x, y): wheels at the bottom; o.spin = the deck swinging round the steering post (tailwhip)
    o = o || {}; const c1 = o.col || '#ff5fa8', c2 = '#2bb8c8', sp = o.spin || 0, k = Math.cos(sp), wr = (o.t || 0) * 0.4;
    g.fillStyle = '#c9ced6'; g.fillRect(x + 9, y - 27, 2, 24);                                    // steering post
    g.fillStyle = c2; g.fillRect(x + 6, y - 28, 7, 2); g.fillStyle = '#22252b'; g.fillRect(x + 5, y - 29, 2, 4); g.fillRect(x + 12, y - 29, 2, 4);      // handlebar and grips
    g.fillStyle = '#ffd32a'; g.fillRect(x + 4, y - 26 + ((wr | 0) & 1), 1, 3); g.fillStyle = '#ff6fb7'; g.fillRect(x + 3, y - 25 - ((wr | 0) & 1), 1, 3);      // streamers
    const bx = x + 10, len = Math.round(19 * k);                                                // the deck, seen swinging: it gets shorter, passes the post and comes back
    g.fillStyle = c1; g.fillRect(Math.min(bx, bx - len) - (len >= 0 ? 0 : 0), y - 5 - Math.round(Math.sin(sp) * 3), Math.abs(len) + 1, 2);
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(Math.min(bx, bx - len), y - 5 - Math.round(Math.sin(sp) * 3), Math.abs(len) + 1, 1);
    const wheel = (wx, wy) => { g.fillStyle = '#22252b'; g.fillRect(wx - 2, wy - 3, 4, 6); g.fillRect(wx - 3, wy - 2, 6, 4); g.fillStyle = (wr | 0) & 1 ? '#ffd32a' : '#fff'; g.fillRect(wx - 1, wy - 1, 2, 2); };
    wheel(x + 10, y - 3); wheel(bx - len, y - 3 - Math.round(Math.sin(sp) * 3));
  }
  function riderSprite() {
    let key = 'marina', opt = null; try { key = mBase(); opt = mOpt(); } catch (e) { }
    if (S.kick > 0) { try { const w = mWalk() + '_' + (S.kick > 0.14 ? 3 : 5); if (has(w)) key = w; } catch (e) { } }
    try { return spriteCanvas(key, opt) || spriteCanvas('marina'); } catch (e) { return null; }
  }
  const TRICKS = ['whip', 'flip', 'super', 'spin'], TRICK_ICO = { whip: '🌀', flip: '🙃', super: '🦸', spin: '💫' };
  function riderFrame(opt) {                          // which picture of Marina-on-her-scooter fits this moment: [canvas, it has its own trick movement]
    const P = S.p, tr = P.trick, f = (b, i) => spr(b + '_' + i, opt), pickF = (b, k) => { const n = frames(b); return n ? f(b, Math.min(n - 1, Math.max(0, (k * n) | 0))) : null; };
    if (tr) { if (tr.k === 'flip' && opt) return [f('m_jump', 1), false];      // (the upside-down pictures cannot be re-coloured, so that look keeps the turning by hand)
      const c = pickF({ whip: 'm_whip', flip: 'm_flip', super: 'm_super', spin: 'm_spin' }[tr.k], CL(tr.t / tr.len, 0, 0.999)); return c ? [c, true] : [f('m_jump', 1), false]; }
    if (P.air) return [f('m_jump', Math.abs(P.vy) < 70 ? 2 : 1), false];
    if (P.wob > 0) return [pickF('m_wobble', CL(1 - P.wob, 0, 0.999)), false];
    if (S.done) return [f('m_cheer', ((S.t * 10) | 0) % Math.max(1, frames('m_cheer'))), false];
    if (S.kick > 0) return [pickF('m_push', CL(1 - S.kick / 0.26, 0, 0.999)), false];
    if (S.landT != null && S.t - S.landT < 0.11) return [f('m_jump', 0), false];
    return [f('m_ride', 1 + ((S.t * 9) | 0) % Math.max(1, frames('m_ride') - 1)), false];
  }
  function drawRider(g, sx, sy) {
    if (ART.ok) { let base = 'marina', opt = null; try { base = mBase(); opt = mOpt(); } catch (e) { }
      if (base === 'marina') { const fr = riderFrame(opt), c = fr && fr[0];      // her everyday clothes: the drawn animations
        if (c) { const P = S.p, tr = P.trick, k = tr ? CL(tr.t / tr.len, 0, 1) : 0, e = k * k * (3 - 2 * k);
          let rot = P.ang + (P.wob > 0 ? Math.sin(P.wob * 30) * 0.12 * P.wob : 0); if (Math.abs(rot) < 0.2) rot = 0;      // on the gentle hills she stays upright: a slightly turned pixel picture loses its outline
          if (tr && !fr[1] && tr.k === 'flip') rot -= e * Math.PI * 2;
          g.save(); g.translate(Math.round(sx), Math.round(sy)); g.translate(0, -14); g.rotate(rot); g.translate(0, 14);
          if (c.width > 64) g.drawImage(c, -50, -95); else g.drawImage(c, -34, -63);      // wheels on the ground line; the tall pictures have room above for the tricks
          g.restore(); return; } } }
    const P = S.p, ms = riderSprite(), tr = P.trick, k = tr ? CL(tr.t / tr.len, 0, 1) : 0, e = k * k * (3 - 2 * k);
    let rot = P.ang + (P.wob > 0 ? Math.sin(P.wob * 30) * 0.35 * P.wob : 0), flipX = 1, spin = 0, bodyRot = 0, lift = 0;
    if (tr) { if (tr.k === 'flip') rot -= e * Math.PI * 2; else if (tr.k === 'whip') { spin = e * Math.PI * 2; lift = Math.sin(k * Math.PI) * 5; } else if (tr.k === 'super') bodyRot = -Math.sin(k * Math.PI) * 1.25; else flipX = Math.cos(e * Math.PI * 2); }
    g.save(); g.translate(Math.round(sx), Math.round(sy)); g.translate(0, -14); g.rotate(rot); g.translate(0, 14); g.scale(flipX, 1);
    if (ms) { g.save(); g.translate(8, -27); g.rotate(bodyRot); g.translate(-8, 27); g.drawImage(ms, Math.round(-ms.width / 2 - 2), Math.round(-ms.height - 4 - lift + (S.kick > 0 ? 1 : 0))); g.restore(); }
    const sc = spr('scooter');      // another outfit: she stands on the same sprite scooter
    if (sc) { g.save(); g.translate(13, -lift); g.scale(Math.abs(Math.cos(spin)) < 0.08 ? 0.08 : Math.cos(spin), 1); g.translate(-13, 0); g.drawImage(sc, -34, -63); g.restore(); }
    else drawScooter(g, -8, 0, { spin, t: P.x });
    g.restore();
  }

  // ------------------------------------------------------------------ open / close
  function css() {
    if (document.getElementById('sc-css')) return; const s = mk('style'); s.id = 'sc-css';
    s.textContent = `
.sc-top .sc-bar{flex:1 1 auto;min-width:0;height:26px;border-radius:13px;background:rgba(255,255,255,.18);position:relative;margin:0 6px}
.sc-bar i{position:absolute;top:50%;font-style:normal;font-size:24px;line-height:1;transform:translate(-50%,-50%)}
.sc-bar .sc-fill{position:absolute;left:0;top:0;bottom:0;border-radius:13px;background:linear-gradient(90deg,#ff6fb7,#ffd32a)}
.sc-count{flex:0 0 auto;min-width:84px;height:60px;border-radius:18px;background:#fff;color:#3a2340;display:flex;align-items:center;justify-content:center;gap:6px;font:700 26px/1 'Lilita One',system-ui,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.3)}
.sc-count canvas{width:30px;height:auto;image-rendering:pixelated}
.sc-count.sc-pop{animation:sc-pop .18s}
@keyframes sc-pop{50%{transform:scale(1.14)}}
.sc-body{position:relative;flex:1 1 auto;min-height:0;min-width:0;display:flex;flex-direction:column;gap:10px;margin-top:6px}
.sc-stage{position:relative;flex:0 0 auto;border-radius:16px;overflow:hidden;box-shadow:0 0 0 3px #fff;background:#8fd0f5}
.sc-cv{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none}
.sc-pad{flex:1 1 auto;min-height:0;display:flex;gap:12px;align-items:center;justify-content:space-around}
.sc-btn{flex:1 1 0;max-width:210px;aspect-ratio:1;max-height:100%;border-radius:50%;margin:0;padding:0;border:6px solid #fff;font-size:min(22vw,84px);line-height:1;color:#000;box-shadow:0 8px 0 rgba(0,0,0,.3);touch-action:none;display:flex;align-items:center;justify-content:center}
.sc-btn.sc-go{background:#7be0c3}.sc-btn.sc-up{background:#ffcf4a}
.sc-btn.sc-down{transform:translateY(5px);box-shadow:0 3px 0 rgba(0,0,0,.3)}
.sc-btn.sc-hint{animation:sc-hint .5s ease-in-out infinite alternate}
@keyframes sc-hint{to{transform:scale(1.09);box-shadow:0 8px 0 rgba(0,0,0,.3),0 0 0 10px rgba(255,255,255,.35)}}
.sc-body.sc-land{gap:0}
.sc-body.sc-land .sc-stage{flex:1 1 auto}
.sc-body.sc-land .sc-pad{position:absolute;left:0;right:0;bottom:8px;padding:0 14px;justify-content:space-between;pointer-events:none;z-index:2}
.sc-body.sc-land .sc-btn{flex:0 0 auto;width:min(26vh,104px);height:min(26vh,104px);font-size:min(13vh,52px);opacity:.88;pointer-events:auto}
.sc-end{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(43,35,64,.78);animation:sc-in .25s both}
@keyframes sc-in{from{opacity:0}}
.sc-stars{font-size:44px;line-height:1;letter-spacing:6px;min-height:48px}
.sc-stars span{display:inline-block;animation:sc-star .35s both}
@keyframes sc-star{from{transform:scale(0) rotate(-90deg)}60%{transform:scale(1.3)}}
.sc-loot{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;align-content:center;max-width:86%;max-height:38%;overflow:hidden}
.sc-loot canvas{width:20px;height:auto;image-rendering:pixelated;animation:sc-star .2s both}
.sc-sum{display:flex;align-items:center;gap:10px;font:700 40px/1 'Lilita One',system-ui,sans-serif;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.35)}
.sc-sum canvas{width:44px;image-rendering:pixelated}
.sc-row{display:flex;gap:16px}
.sc-row button{width:76px;height:76px;border-radius:22px;background:#fff;font-size:40px;margin:0;padding:0;box-shadow:0 5px 0 rgba(0,0,0,.3)}
.sc-row button.go{background:#7bd36b}
#app:has(.sc-body) #wishBtn,#app:has(.sc-body) #reqBtn{display:none}
`;
    document.head.append(s);
  }
  function open() {
    const panel = document.getElementById('panel'); if (!panel) return false; if (S) teardown();
    try { UI.closeActions(); } catch (e) { }
    try { const a = A2(); muted = !a.toggleMute(); a.toggleMute(); } catch (e) { muted = false; }      // read the mute switch (flipped twice, so it is left as it was)
    loadArt(); css(); panel.innerHTML = ''; panel.classList.remove('hidden');
    S = { panel, LW: 240, LH: 160, px: 1, t: 0, last: 0, raf: 0, fx: [], pops: [], held: false, jumpBuf: 0, deg: 0, dir: 1, run: 0, lastNote: 0, got: 0, loot: [], tricks: 0, done: false, pushed: false, jumped: false, kick: 0, shake: 0,
      p: { x: 0, y: 0, v: 46, vy: 0, air: false, ang: 0, hold: 0, trick: null, landed: 0, nTrick: 0, wob: 0, combo: 0 }, cam: { x: -60, y: 0 } };
    const top = S.top = mk('div', 'ptop sc-top'), x = mk('button', 'pbtn', '❌'); x.type = 'button'; x.setAttribute('aria-label', 'close'); x.addEventListener('pointerup', e => { e.stopPropagation(); close(); });
    const bar = mk('div', 'sc-bar'); S.fill = mk('div', 'sc-fill'); S.me = mk('i', '', '🛴'); const home = mk('i', '', '🏠'), flag = mk('i', '', '🏁'); home.style.left = '0%'; flag.style.left = '100%'; bar.append(S.fill, home, flag, S.me);
    const cnt = S.cnt = mk('div', 'sc-count'), g0 = tre('gem0'), ic = cvs(g0.width, g0.height); ic.getContext('2d').drawImage(g0, 0, 0); S.num = mk('span', '', '0'); cnt.append(ic, S.num);
    top.append(x, bar, cnt);
    const body = S.body = mk('div', 'sc-body'), stage = S.stage = mk('div', 'sc-stage'), cv = S.cv = mk('canvas', 'sc-cv'), pad = S.pad = mk('div', 'sc-pad');
    S.g = cv.getContext('2d');
    const goB = S.goB = mk('button', 'sc-btn sc-go sc-hint', '💨'), upB = S.upB = mk('button', 'sc-btn sc-up', '⬆️'); goB.type = upB.type = 'button'; goB.setAttribute('aria-label', 'push'); upB.setAttribute('aria-label', 'jump');
    const press = (b, down, upFn) => { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (err) { } b.classList.add('sc-down'); down(); });
      const up = e => { b.classList.remove('sc-down'); upFn && upFn(); }; b.addEventListener('pointerup', e => { e.stopPropagation(); up(e); }); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault()); };
    press(goB, push); press(upB, jumpDown, jumpUp); press(cv, jumpDown, jumpUp);
    pad.append(goB, upB); stage.append(cv); body.append(stage, pad); panel.append(top, body);
    buildCourse(); S.p.y = -ground(0);
    S.onKey = e => { if (!S || e.repeat) return; const d = e.type === 'keydown'; if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); d ? jumpDown() : jumpUp(); } else if (d && (e.code === 'ArrowRight' || e.code === 'KeyD')) { e.preventDefault(); push(); } };
    addEventListener('keydown', S.onKey); addEventListener('keyup', S.onKey);
    S.onRz = () => { layout(); clearTimeout(S.rzT); const st = S; S.rzT = setTimeout(() => { if (S === st) layout(); }, 320); };
    addEventListener('resize', S.onRz); addEventListener('orientationchange', S.onRz);
    layout();
    try { A2().Music.set('gym'); } catch (e) { }
    try { say(PICK(['m_yay', 'm_cool', 'm_giggle'])); } catch (e) { }
    [0, 2, 3, 5].forEach((d, i) => note(CENTS[d], { at: i * 0.09, len: 0.25, vol: 0.09 }));
    S.raf = requestAnimationFrame(frame);
    return true;
  }
  function layout() {
    if (!S) return; const land = S.land = innerWidth > innerHeight; S.body.classList.toggle('sc-land', land);
    const W = S.body.clientWidth, H = S.body.clientHeight; let cw, ch;
    if (land) { S.stage.style.height = ''; cw = W; ch = H; S.LH = 150; S.px = ch / S.LH; S.LW = Math.round(cw / S.px); }
    else { cw = W; S.LW = 230; S.px = cw / S.LW; S.LH = Math.round(CL(H * 0.58 / S.px, 150, 180)); ch = Math.round(S.LH * S.px); S.stage.style.height = ch + 'px'; }      // no taller than the picture of home is
    S.cv.width = S.LW; S.cv.height = S.LH; S.g.imageSmoothingEnabled = false; S.gy = S.LH - 30;
  }
  function teardown() {
    if (!S) return; cancelAnimationFrame(S.raf); clearTimeout(S.rzT); (S.timers || []).forEach(clearTimeout);
    removeEventListener('keydown', S.onKey); removeEventListener('keyup', S.onKey); removeEventListener('resize', S.onRz); removeEventListener('orientationchange', S.onRz);
    S = null;
  }
  function close() {
    if (!S) return; const p = S.panel; teardown(); p.classList.add('hidden'); p.innerHTML = '';
    try { if (typeof setMusic === 'function') setMusic(); } catch (e) { }
  }

  // ------------------------------------------------------------------ riding
  function puff(x, y, n, col, up) { for (let i = 0; i < n; i++) S.fx.push({ x: x + R(-3, 3), y: y + R(-2, 1), vx: R(-50, -8), vy: R(-30, -4) * (up || 1), g: 60, c: col || 'rgba(235,225,205,.9)', r: R(1.5, 3.5), t0: S.t, life: R(0.3, 0.55) }); }
  function burst(x, y, n, cols, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = R(20, sp || 80); S.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 160, c: PICK(cols), r: R(1.5, 3), t0: S.t, life: R(0.4, 0.9) }); } }
  function twinkle(x, y, n) { for (let i = 0; i < n; i++) S.fx.push({ star: 1, x: x + R(-9, 9), y: y + R(-9, 9), vx: R(-10, 10), vy: R(-22, -4), g: 0, c: PICK(['#fff6a0', '#ffffff', '#ffd0f0', '#a0f0ff']), r: R(2, 4), t0: S.t + R(0, 0.15), life: 0.55 }); }
  function pop(txt, x, y) { S.pops.push({ txt, x, y, t0: S.t }); }
  function push() {
    if (!S || S.done) return; const P = S.p; if (!S.pushed) { S.pushed = true; S.goB.classList.remove('sc-hint'); }
    if (P.air) return;
    P.v = Math.min(MAXV, P.v + 30 + (MAXV - P.v) * 0.06); S.kick = 0.26; puff(P.x - 10, P.y, 4); noise(0.09, 0.1, 1800); blip(-17 + (P.v / MAXV) * 10, 'triangle', 0.06, 0.1);
  }
  function jumpDown() {
    if (!S || S.done) return; const P = S.p; S.held = true;
    if (!P.air) { S.jumpBuf = 0.13; return; }
    if (!P.trick) { const k = TRICKS[P.nTrick++ % TRICKS.length]; P.trick = { k, t: 0, len: k === 'super' ? 0.5 : 0.4 }; whoosh(true); pop(TRICK_ICO[k], P.x, P.y - 52); }
  }
  function jumpUp() { if (S) S.held = false; }
  function takeOff(vy) { const P = S.p; P.air = true; P.vy = vy; P.hold = 0; P.landed = 0; S.jumpBuf = 0; if (!S.jumped) { S.jumped = true; S.upB.classList.remove('sc-hint'); } try { chip('jump'); } catch (e) { } puff(P.x - 6, P.y, 3); }
  function land() {
    const P = S.p; P.air = false; P.vy = 0; S.landT = S.t; try { chip('land'); } catch (e) { } puff(P.x - 4, P.y, 4);
    if (P.trick && P.trick.t >= P.trick.len * 0.62) { P.trick = null; P.landed++; }      // near enough round: it counts
    if (P.trick) { P.trick = null; P.wob = 1; P.v = Math.max(BASEV, P.v * 0.72); P.landed = 0; sfx('boing', { vol: 0.5 }); pop('😵‍💫', P.x, P.y - 52); S.shake = 0.2; }      // landed half way through a trick: a wobble
    else if (P.landed) { const n = P.landed; P.landed = 0; S.tricks += n; P.v = Math.min(MAXV, P.v + 26 * n); twinkle(P.x, P.y - 20, 8 + n * 4); burst(P.x, P.y - 10, 10, ['#ffd32a', '#ff6fb7', '#7be0c3', '#ffffff']);
      [0, 2, 3, 5].slice(0, 2 + n).forEach((d, i) => note(CENTS[CL(5 + d, 0, 10)], { at: i * 0.06, len: 0.22, vol: 0.09, bend: 30 })); pop(n > 1 ? '🤩' : '⭐', P.x + 6, P.y - 58); for (let i = 0; i < n; i++) gain('star', 1, true); }
  }
  function gain(k, v, quiet) {
    S.got += v; S.loot.push(k); S.num.textContent = S.got; S.cnt.classList.remove('sc-pop'); void S.cnt.offsetWidth; S.cnt.classList.add('sc-pop'); if (!quiet) sing(k === 'big');
  }
  function step(dt) {
    const P = S.p; S.t += dt; if (S.kick > 0) S.kick -= dt; if (P.wob > 0) P.wob = Math.max(0, P.wob - dt * 2.2); if (S.shake > 0) S.shake -= dt; if (S.jumpBuf > 0) S.jumpBuf -= dt;
    if (S.done) { P.v = Math.max(0, P.v - 260 * dt); }
    const x0 = P.x, r0 = P.air ? null : rampAt(x0);
    if (!P.air) {
      const sl = (terr(P.x + 3) - terr(P.x - 3)) / 6;
      if (!S.done) { P.v += (-sl * 300 - 0.42 * (P.v - BASEV)) * dt; P.v = CL(P.v, 34, MAXV); }
      P.x += P.v * dt;
      const r1 = rampAt(P.x);
      if (r0 && !r1 && P.x > r0.x + r0.w) { P.x = Math.max(P.x, r0.x + r0.w + 0.5); P.y = -(terr(r0.x + r0.w) + r0.h); takeOff(-(P.v * (r0.h / r0.w) * 1.05 + 92) - (S.jumpBuf > 0 || S.held ? 62 : 0)); burst(P.x, P.y, 6, ['#e8c184', '#ffffff']); }      // off the lip
      else { P.y = -ground(P.x); if (S.jumpBuf > 0 && !S.done) takeOff(-182 - (r1 ? P.v * (r1.h / r1.w) * 0.8 : 0)); }
      const ga = Math.atan2(-(ground(P.x + 4) - ground(P.x - 4)), 8); P.ang += (ga - P.ang) * Math.min(1, dt * 14);
      if (P.v > 150 && Math.random() < dt * 30) S.fx.push({ x: P.x - 12, y: P.y - R(2, 30), vx: -P.v * 0.5, vy: 0, g: 0, c: PICK(['rgba(255,255,255,.7)', 'rgba(255,214,90,.8)', 'rgba(255,140,200,.8)']), r: 1.5, line: 1, t0: S.t, life: 0.25 });
    } else {
      P.hold += dt; P.vy += GRAV * (S.held && P.vy < 0 && P.hold < 0.24 ? 0.45 : 1) * dt; P.y += P.vy * dt; P.x += P.v * dt; P.ang += (-0.12 - P.ang) * Math.min(1, dt * 5);
      if (P.trick) { P.trick.t += dt; if (P.trick.t >= P.trick.len) { P.trick = null; P.landed++; twinkle(P.x, P.y - 24, 6); note(CENTS[CL(4 + P.landed * 2, 0, 10)], { len: 0.18, vol: 0.08 }); } }
      const gy = -ground(P.x); if (P.vy > 0 && P.y >= gy) { P.y = gy; land(); }
    }
    // treasures
    const cx = P.x, cy = P.y - 22;
    for (const t of S.treasure) { if (t.got || t.x < cx - 30 || t.x > cx + 30) continue; const ty = -terr(t.x) - t.up, rr = t.k === 'big' ? 17 : 14;
      if (Math.abs(t.x - cx) < rr && ty > P.y - 50 - (t.k === 'big' ? 6 : 0) && ty < P.y + 4) { t.got = true; gain(t.k, t.k === 'big' ? 5 : 1); twinkle(t.x, ty, t.k === 'big' ? 14 : 5); if (t.k === 'big') { burst(t.x, ty, 16, ['#ff4d6d', '#ff9a2a', '#ffd32a', '#4cd964', '#3d9bff', '#a877f5'], 110); pop('🌈', t.x, ty - 12); } } }
    // leaf piles and puddles
    for (const o of S.things) { if (o.hit || o.x < x0 - 40 || o.x > P.x + 40) continue;
      if (o.k === 'pile' && !P.air && P.x > o.x - 14 && P.x < o.x + 14) { o.hit = true; o.t0 = S.t; const w = snow(); burst(o.x, -terr(o.x) - 6, 26, w ? ['#ffffff', '#eef4fa', '#dfe9f2'] : ['#c8642a', '#e09030', '#b5482f', '#d8a040', '#8a4a20'], 120); sfx(w ? 'crunch_snow' : 'leaves', { vol: 0.7 }); if (o.hid) { gain(PICK(SMALL), 1); gain(PICK(SMALL), 1, true); gain(PICK(SMALL), 1, true); pop('🎁', o.x, -terr(o.x) - 30); } }
      if (o.k === 'puddle' && !P.air && P.x > o.x && P.x < o.x + o.w) { o.hit = true; o.t0 = S.t; burst(P.x, P.y, 16, ['#8fd3ff', '#5bb8f5', '#cdeeff'], 90); noise(0.22, 0.16, 1400); P.v = Math.max(BASEV, P.v * 0.86); } }
    if (!S.jumped && !S.upB.classList.contains('sc-hint') && S.pushed && P.x > 170) S.upB.classList.add('sc-hint');
    if (!S.meow && P.x > 690 && P.x < 760) { S.meow = true; sfx(PICK(['trill1', 'trill2', 'trill3']), { vol: 0.6 }); pop('💕', 722, -terr(722) - 44); }      // Niko on the wall says hello
    if (!S.done && P.x >= LEN) finish();
    // camera: she rides a third of the way across; it looks a little further ahead the faster she goes
    const tx = P.x - S.LW * (0.3 - CL((P.v - 80) / 600, 0, 0.1)); S.cam.x += (tx - S.cam.x) * Math.min(1, dt * 8);
    const tyc = -terr(P.x) + Math.min(0, (P.y + terr(P.x)) * 0.45 + 12); S.cam.y += (tyc - S.cam.y) * Math.min(1, dt * 5);
    for (let i = S.fx.length - 1; i >= 0; i--) if (S.t - S.fx[i].t0 > S.fx[i].life) S.fx.splice(i, 1);
    for (let i = S.pops.length - 1; i >= 0; i--) if (S.t - S.pops[i].t0 > 0.9) S.pops.splice(i, 1);
    const pr = CL(P.x / LEN, 0, 1) * 100; S.fill.style.width = pr + '%'; S.me.style.left = pr + '%';
  }
  function finish() {
    S.done = true; const st = S; S.goB.classList.remove('sc-hint'); S.upB.classList.remove('sc-hint');
    try { chip('cheer'); } catch (e) { } try { A2().jingle([0, 4, 7, 12, 16], 0.08); } catch (e) { }
    S.conf = S.t; let best = 0, rec = false;
    try { const o = JSON.parse(localStorage.getItem('cm_scooter') || '{}'); best = +o.best || 0; rec = S.got > best && best > 0; localStorage.setItem('cm_scooter', JSON.stringify({ best: Math.max(best, S.got), rides: (+o.rides || 0) + 1 })); } catch (e) { }
    try { window.did && did('scooter'); } catch (e) { }
    S.timers = [setTimeout(() => { if (S === st) results(rec); }, 1700)];
  }
  function results(rec) {
    const st = S, end = mk('div', 'sc-end'), stars = mk('div', 'sc-stars'), loot = mk('div', 'sc-loot'), sum = mk('div', 'sc-sum'), row = mk('div', 'sc-row');
    const n = S.got >= S.total * 0.7 ? 3 : S.got >= S.total * 0.4 ? 2 : 1, bg0 = tre('big'), big = cvs(bg0.width, bg0.height); big.getContext('2d').drawImage(bg0, 0, 0);
    const numEl = mk('span', '', '0'); sum.append(big, numEl); if (rec) sum.append(mk('span', '', '👑'));
    const again = mk('button', '', '🔁'), ok = mk('button', 'go', '✅'); again.type = ok.type = 'button'; again.setAttribute('aria-label', 'again'); ok.setAttribute('aria-label', 'done');
    again.addEventListener('pointerup', e => { e.stopPropagation(); open(); }); ok.addEventListener('pointerup', e => { e.stopPropagation(); close(); try { marina.state = 'cheer'; setTimeout(() => marina.state === 'cheer' && (marina.state = 'idle'), 1500); emit('confetti', marina.x, marina.y - 60, 20); } catch (err) { } });
    row.append(again, ok); end.append(stars, loot, sum, row); S.stage.append(end);
    // the treasure is counted out, each piece with its note
    const items = S.loot.slice(0, 60), gap = Math.max(22, Math.min(70, 1500 / Math.max(1, items.length))); let shown = 0; S.deg = 0; S.dir = 1; S.run = 0;
    items.forEach((k, i) => S.timers.push(setTimeout(() => { if (S !== st) return; const src = tre(k), c = cvs(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); loot.append(c); shown += k === 'big' ? 5 : 1; numEl.textContent = Math.min(S.got, shown); S.lastNote = performance.now(); sing(false); }, 300 + i * gap)));
    const after = 400 + items.length * gap;
    S.timers.push(setTimeout(() => { if (S === st) numEl.textContent = S.got; }, after));
    for (let i = 0; i < n; i++) S.timers.push(setTimeout(() => { if (S !== st) return; stars.append(mk('span', '', '⭐')); note(CENTS[5 + i * 2], { len: 0.4, vol: 0.13 }); }, after + 200 + i * 320));
  }

  // ------------------------------------------------------------------ drawing
  function draw() {
    const g = S.g, W = S.LW, H = S.LH, P = S.p, win = snow(), camX = Math.round(S.cam.x + (S.shake > 0 ? Math.sin(S.t * 90) * 2 : 0)), camY = S.cam.y, GY = S.gy;
    const sy = wy => GY + (wy - camY), sx = wx => wx - camX, gY = wx => Math.round(sy(-terr(wx)));
    // sky, sun, clouds
    const sk = g.createLinearGradient(0, 0, 0, H); if (win) { sk.addColorStop(0, '#b9cfe0'); sk.addColorStop(1, '#eef4f8'); } else { sk.addColorStop(0, '#6fc3f2'); sk.addColorStop(0.7, '#cfeeff'); sk.addColorStop(1, '#ffe9c2'); }
    g.fillStyle = sk; g.fillRect(0, 0, W, H);
    blob(g, W - 34, 22, 9, win ? '#fdfdf6' : '#fff3b0');
    for (let i = 0; i < 5; i++) { const cxx = ((i * 131 - camX * 0.06) % (W + 80) + W + 80) % (W + 80) - 40, cyy = 14 + (i * 37) % 30; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(cxx, cyy, 26, 5); g.fillRect(cxx + 5, cyy - 3, 14, 3); }
    // the woods far behind (they drift slowly)
    const far = win ? ['#93a3b0', '#a8b6c0', '#7f8f9c'] : ['#c7773a', '#dc9a3e', '#a8562f', '#8e8f3f', '#e0b04a'];
    for (let l = 0; l < 2; l++) { const pxf = l ? 0.36 : 0.2, by = GY - (l ? 12 : 24) - camY * 0 + (l ? 0 : -6), step = l ? 15 : 12, off = Math.floor(camX * pxf / step), wd = S.pic.woods;
      if (wd) { const o = ((Math.round(camX * pxf) + l * 263) % wd.width + wd.width) % wd.width; g.globalAlpha = l ? 1 : 0.55; for (let x = -o; x < W; x += wd.width) g.drawImage(wd, x, by - wd.height + 3); g.globalAlpha = 1; }
      else for (let i = -1; i < W / step + 2; i++) { const n = i + off, h = 16 + hash(n * 3.3 + l * 50) * (l ? 26 : 18); blob(g, Math.round(i * step - (camX * pxf) % step), Math.round(by - h * 0.5), Math.round(h * 0.55), far[(n * 7 + l) % far.length | 0] || far[0]); }
      g.fillStyle = l ? (win ? '#dfe7ee' : '#b98a4a') : (win ? '#cfd9e2' : '#c9964e'); g.fillRect(0, by, W, H - by); }
    // home: the front-yard picture, standing behind the road where the ride starts
    let yard = null; try { yard = bgFor('yard'); } catch (e) { }
    // lawn behind the road (follows the ground)
    const RD = S.pic.road, runs = [];                 // stretches of the picture where the ground is level: [from, to, y]
    if (RD) { let i = 0; while (i < W) { const y = gY(i + camX); let j = i + 1; while (j < W && gY(j + camX) === y && (j + camX) !== 410) j++; runs.push([i, j, y]); i = j; } }
    const tile = (sy0, h, dx, dy, w) => { let wx = ((dx + camX) % RD.width + RD.width) % RD.width; while (w > 0) { const n = Math.min(w, RD.width - wx); g.drawImage(RD, wx, sy0, n, h, dx, dy, n, h); dx += n; w -= n; wx = 0; } };
    if (RD) for (const r of runs) { g.fillStyle = win ? '#f4f8fb' : '#80a247'; g.fillRect(r[0], r[2] - 8, r[1] - r[0], H - r[2] + 8); tile(0, 11, r[0], r[2] - 18, r[1] - r[0]); }
    else for (let i = 0; i < W; i++) { const y = gY(i + camX); g.fillStyle = win ? '#f4f8fb' : (((i + camX) >> 3) & 1 ? '#7fae4a' : '#86b550'); g.fillRect(i, y - 9, 1, H - y + 9); }
    if (yard) { const x0 = Math.round(sx(-150)), y0 = Math.round(sy(-terr(40)) - 150); if (x0 < W && x0 + yard.width > 0) { if (y0 > 0) g.drawImage(yard, 0, 0, yard.width, 1, x0, 0, yard.width, y0); g.drawImage(yard, 0, 0, yard.width, 152, x0, y0, yard.width, 152); } }      // (its top row is pulled up to the edge when she jumps high)
    // scenery
    for (const s of S.scene) { const x = Math.round(sx(s.x)); if (x < -160 || x > W + 80) continue; const by = gY(s.x) - 7;
      const PC = S.pic, put = (c, sink) => g.drawImage(c, x - (c.width >> 1), by - c.height + sink);      // on its bottom centre, sunk a little into the verge
      if (s.k === 'tree') put(PC.tree[s.v % PC.tree.length], 2 + ((s.v * 7) % 9));
      else if (s.k === 'house') put(PC.house[s.v % PC.house.length], PC.art ? 3 : 1);
      else if (s.k === 'mail') put(PC.mail[s.v % PC.mail.length], 3);
      else if (s.k === 'wall') put(PC.wall[s.v % PC.wall.length], 3);
      else if (s.k === 'sign') put(PC.sign, 3);
      else if (s.k === 'stop') put(PC.stop, 2);
      else if (s.k === 'hoop') put(PC.hoop, 2);
      else if (s.k === 'pumpkin') { if (PC.pumpkin) { if (s.x !== 1966) put(PC.pumpkin, 4); } else { blob(g, x, by - 3, 4, '#e8762a'); g.fillStyle = '#3d7a3a'; g.fillRect(x - 1, by - 9, 2, 2); } }
      else if (s.k === 'niko') { try { const c = spriteCanvas(has('niko_sit') ? 'niko_sit' : 'niko'); if (c) { const k = 0.42; g.drawImage(c, x - c.width * k / 2, by - 10 - c.height * k, c.width * k, c.height * k); } } catch (e) { } } }
    // Daddy waiting at the corner, and the ribbon across the road
    { const fx = Math.round(sx(LEN + 46)), by = gY(LEN + 46); if (fx < W + 60) { try { const c = spriteCanvas('daddy'); if (c) { const hop = S.done ? -Math.abs(Math.sin(S.t * 9)) * 5 : 0; g.drawImage(c, fx - c.width / 2, Math.round(by - 4 - c.height + hop)); } } catch (e) { }
      const rx = Math.round(sx(LEN)), fl = spr('flag_' + (((S.t * 8) | 0) % Math.max(1, frames('flag'))));
      if (fl) g.drawImage(fl, rx - 1, by - fl.height + 1);
      else { g.fillStyle = '#fff'; g.fillRect(rx, by - 58, 2, 58); for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) { g.fillStyle = (i + j) & 1 ? '#22252b' : '#fff'; g.fillRect(rx + 2 + i * 5, by - 58 + j * 5, 5, 5); } } } }
    // the road
    const rc = win ? ['#e9eff4', '#d5dfe8', '#c4d0db'] : ['#6d6d76', '#4b4b54', '#3f3f47'];
    if (RD) for (const r of runs) { const w = r[1] - r[0], y = r[2]; g.fillStyle = win ? '#d3dde6' : '#4f5660'; g.fillRect(r[0], y + 19, w, H - y - 19); tile(18, 19, r[0], y, w); if (r[0] + camX >= 410) tile(11, 7, r[0], y - 7, w); }      // asphalt, and the kerb (not across her own driveway)
    for (let i = 0; i < W; i++) { const wx = i + camX, y = Math.round(sy(-terr(wx))); if (!RD) { g.fillStyle = rc[1]; g.fillRect(i, y, 1, H - y); g.fillStyle = rc[0]; g.fillRect(i, y, 1, 2);
      const h1 = hash(wx * 1.7); if (h1 > 0.72) { g.fillStyle = rc[2]; g.fillRect(i, y + 4 + ((h1 * 97) % 20 | 0), 1, 1); } }
      if (!win) { const h2 = hash(wx * 0.37 + 9); if (h2 > 0.9) { g.fillStyle = ['#c8642a', '#e09030', '#b5482f', '#d8a040'][(h2 * 400 | 0) % 4]; g.fillRect(i, y + 1 + ((h2 * 53) % 9 | 0), 2, 1); } } }
    // ramps, leaf piles, puddles
    for (const r of S.ramps) { const x = Math.round(sx(r.x)); if (x < -60 || x > W + 10) continue; g.save(); const y0 = sy(-terr(r.x)), y1 = sy(-terr(r.x + r.w)); g.translate(x, Math.round(y0)); g.transform(1, (y1 - y0) / r.w, 0, 1, 0, 0); g.drawImage(S.pic.ramp, 0, 1 - S.pic.ramp.height); g.restore(); }
    for (const o of S.things) { const x = Math.round(sx(o.x)); if (x < -60 || x > W + 40) continue; const y = gY(o.x);
      if (o.k === 'pile' && S.pic.art) { const pc = S.pic.pile, nb = frames(S.pic.burst), k = o.hit ? ((S.t - o.t0) * 14) | 0 : -1;      // whole; bursting (the drawn frames); then what is left lying there
        if (!o.hit) g.drawImage(pc, x - (pc.width >> 1), y - pc.height + 2);
        else { const c = spr(S.pic.burst + '_' + Math.min(nb - 1, k)); if (c) { if (k < nb) g.drawImage(c, x - 32, y - 60); else { g.globalAlpha = 0.85; g.drawImage(c, 0, 52, 64, 12, x - 32, y - 8, 64, 12); g.globalAlpha = 1; } } } }
      else if (o.k === 'pile') { if (!o.hit) g.drawImage(S.pic.pile, x - 17, y - 12); else { g.globalAlpha = 0.6; g.drawImage(S.pic.pile, 0, 9, 34, 5, x - 17, y - 3, 34, 5); g.globalAlpha = 1; } }
      else if (S.pic.puddle) { const pd = S.pic.puddle, cx = x + (o.w >> 1), k = o.hit ? ((S.t - o.t0) * 13) | 0 : -1, c = k >= 0 && k < frames('splash') ? spr('splash_' + k) : null;
        if (c) g.drawImage(c, cx - 32, y - 50); else g.drawImage(pd, cx - (pd.width >> 1), y - 2); }
      else { g.fillStyle = win ? '#bfe4f7' : '#6fb6e6'; g.fillRect(x, y, o.w, 2); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 4 + ((S.t * 6 | 0) % 6), y, 6, 1); } }
    // treasures: bobbing, each with a soft halo and a twinkle
    for (const t of S.treasure) { if (t.got) continue; const x = sx(t.x); if (x < -12 || x > W + 12) continue; const c = tre(t.k), bob = Math.sin(S.t * 4 + t.ph) * 2, y = sy(-terr(t.x) - t.up) + bob, big = t.k === 'big', A = ART.ok ? 1.35 : 1;
      g.fillStyle = `rgba(255,255,255,${(big ? 0.3 : 0.2) + 0.1 * Math.sin(S.t * 6 + t.ph)})`; blob(g, Math.round(x), Math.round(y), Math.round((big ? 11 : 7) * A), g.fillStyle);
      if (big) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(S.t * 0.8); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.fillRect(-Math.round(15 * A), 0, Math.round(30 * A), 1); } g.restore(); }
      g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
      const tw = (S.t * 3 + t.ph) % 2; if (tw < 0.5) { const r = Math.round(Math.sin(tw * 2 * Math.PI) * 2), tx2 = Math.round(x + (big ? 6 : 4) * A), ty2 = Math.round(y - (big ? 6 : 4) * A); g.fillStyle = '#fff'; g.fillRect(tx2 - r, ty2, r * 2 + 1, 1); g.fillRect(tx2, ty2 - r, 1, r * 2 + 1); } }
    // her shadow, then Marina on the scooter
    { const gyy = gY(P.x), h = Math.max(0, gyy - sy(P.y)), w = Math.max(5, 13 - h * 0.12); g.fillStyle = `rgba(0,0,0,${Math.max(0.08, 0.26 - h * 0.003)})`; g.fillRect(Math.round(sx(P.x) - w), gyy, Math.round(w * 2), 2); }
    drawRider(g, sx(P.x), sy(P.y));
    // dust, leaves, sparkles, speed lines
    for (const f of S.fx) { const t = S.t - f.t0; if (t < 0) continue; const k = t / f.life, x = Math.round(sx(f.x + f.vx * t)), y = Math.round(sy(f.y + f.vy * t + f.g * t * t)); g.globalAlpha = 1 - k * k; g.fillStyle = f.c;
      if (f.star) { const r = Math.round((k < 0.5 ? k : 1 - k) * 2 * f.r); g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); } else if (f.line) g.fillRect(x, y, 9, 1); else g.fillRect(x, y, Math.ceil(f.r), Math.ceil(f.r)); }
    g.globalAlpha = 1;
    if (win && Math.random() < 0.5) S.fx.push({ x: camX + R(0, W + 40), y: camY - GY - 4, vx: -14, vy: R(24, 44), g: 0, c: '#fff', r: R(1, 2), t0: S.t, life: 4 });
    // trick and treasure pictures floating up
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '15px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    for (const p of S.pops) { const k = (S.t - p.t0) / 0.9; g.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3; g.fillText(p.txt, sx(p.x), sy(p.y) - k * 16); } g.globalAlpha = 1;
    if (S.done && S.conf) { const k = S.t - S.conf; if (k < 3) for (let i = 0; i < 46; i++) { const x = (hash(i * 5.1) * W + Math.sin(k * 3 + i) * 6) | 0, y = ((hash(i * 9.7) * -60) + k * (50 + hash(i) * 60)) | 0; g.fillStyle = ['#ff5a8a', '#ffcf4a', '#5ad1ff', '#7bd36b', '#c48aff'][i % 5]; g.fillRect(x, y, 2, 3); } }
    // how fast: a little flame gauge in the corner
    { const k = CL((P.v - 40) / (MAXV - 40), 0, 1), n = 8; for (let i = 0; i < n; i++) { g.fillStyle = i / n < k ? ['#7be0c3', '#7be0c3', '#ffd32a', '#ffd32a', '#ff9a2a', '#ff9a2a', '#ff4d6d', '#ff4d6d'][i] : 'rgba(255,255,255,.35)'; g.fillRect(5 + i * 5, H - 9 - i, 4, 4 + i); } }
  }
  function frame(now) {
    if (!S) return;
    if (!S.body.isConnected || S.panel.classList.contains('hidden')) { teardown(); try { if (typeof setMusic === 'function') setMusic(); } catch (e) { } return; }      // something else took the panel
    let dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
    while (dt > 0.0001) { const d = Math.min(dt, 1 / 90); step(d); dt -= d; }
    draw(); if (S) S.raf = requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ the scooter parked in the front yard
  const PROP = { id: 'scooter', k: 'p:scooter', x: 150, y: 172, w: 30, h: 34, z: 1, a: 'scooter' };
  function install() {
    if (typeof PROPS === 'undefined' || !PROPS.yard || typeof drawProp !== 'function' || typeof propActions !== 'function') return false;
    if (!PROPS.yard.some(p => p.id === PROP.id)) PROPS.yard.push(PROP);
    loadArt();
    const _dp = drawProp;
    drawProp = function (p) { if (p !== PROP) return _dp(p);
      try { const g = E.ctx, x = Math.round(p.x - E.camX), y = Math.round(p.y); g.fillStyle = 'rgba(0,0,0,.2)'; const sc = spr('scooter'), tx = sc ? x + 14 : x + 7, ty = sc ? y - 29 : y - 31; if (sc) { g.fillRect(x - 19, y - 1, 38, 2); g.drawImage(sc, x - 32, y - 63); } else { g.fillRect(x - 12, y - 1, 24, 2); drawScooter(g, x - 9, y, { t: 0 }); }
        const k = (E.t * 1.4) % 2; if (k < 0.6) { const r = Math.round(Math.sin(k / 0.6 * Math.PI) * 3); g.fillStyle = '#fff'; g.fillRect(tx - r, ty, r * 2 + 1, 1); g.fillRect(tx, ty - r, 1, r * 2 + 1); } } catch (e) { } };
    const _pa = propActions;
    propActions = function (p) { if (p !== PROP) return _pa(p); return [A('🛴', () => { try { approach(p.x - 6, () => { UI.closeActions(); open(); }, 14); } catch (e) { open(); } })]; };
    return true;
  }
  window.Scooter = { open, close, get art() { return ART.ok; }, get active() { return !!S; }, state: () => S ? { x: S.p.x, v: S.p.v, air: S.p.air, got: S.got, total: S.total, done: S.done, tricks: S.tricks, len: LEN } : null };
  if (!install()) addEventListener('load', install);
})();
