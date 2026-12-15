// Chef Marina — fort builder (pieces that fall, stack and drape) + magical fort interior (arrange toys, invite family)

const FORT_FALLBACK_PIECES = ['chair_wood', 'cardboard_box', 'laundry_basket', 'foam_mat', 'cushion', 'blanket', 'blanket2', 'fairy_lights', 'purple_mat', 'storage_bin'];
const TOY_FALLBACK = ['🧸', '🦄', '🦖', '🪀', '🧩', '📚', '🫖', '🔦', '🖍️', '🍿', '🎈', '🚀', '🏰', '⚽'];
const FORT_THEMES = ['cozy', 'space', 'castle'];
function fortPieceKeys() { const k = Object.keys(E.A).filter(k => /^fort_[a-z]+$/.test(k)); return k.concat(FORT_FALLBACK_PIECES.filter(has)); }
function toyKeys() { return Object.keys(E.A).filter(k => /^toy_[a-z]+$/.test(k)); }

// ------------------------------------------------------------------ builder screen
// The pieces behave like real things, so nothing has to be explained:
//   - tap a piece in the tray and it drops in from above; or drag it out of the tray to where it should go
//   - everything falls and lands: on the floor, or on top of what is under it (a tower of boxes, a pillow on the bin, a flag on the tent)
//   - sheets and the tent drape over whatever stands under them; the bunting and the fairy lights are pinned up wherever she lets go
//   - touch a piece to pick it up again (the things resting on it fall); the little buttons that follow it are 🔄 turn round, ➕ ➖ size, 🗑️ away;
//     dragging it off the room into the tray also puts it away
//   - 🎲 builds a surprise fort piece by piece; ↩️ takes back the last thing she did (a whole 🗑️ or 🎲 too)
// The room fills the screen whichever way the phone is held: the tray is under it when upright and beside it when sideways.
const fortKind = k => /sheet|tent/.test(k) ? 'cover' : /bunting|fairy_lights/.test(k) ? 'pin' : 'solid';
const FORT_RECIPES = [
  [['fort_chairs', -36], ['fort_chairs', 36], ['fort_sheet_stars', 0], ['fort_pillow_big', 0], ['fort_flag', 4], ['fairy_lights', 0]],
  [['cardboard_box', -34], ['cardboard_box', 10], ['storage_bin', -12], ['fort_sheet_pink', 46], ['fort_beanbag', 46], ['fort_lantern', -12], ['fort_bunting', 20]],
  [['fort_tent', 0], ['fort_beanbag', -52], ['fort_couchcushion', 52], ['fort_pillow_big', 52], ['fort_lantern', -52], ['fort_bunting', 0]],
  [['chair_wood', -40], ['chair_wood', 40], ['fort_sheet_blue', 0], ['laundry_basket', -78], ['fort_pillow_big', 0], ['fort_flag', 80], ['fairy_lights', 0]],
];
// everything she can build with, in tray order: things to stand up, things to drape, soft things, decorations (plus any fort_ picture added later)
const FORT_TRAY = ['chair_wood', 'fort_chairs', 'cardboard_box', 'storage_bin', 'laundry_basket', 'foam_mat', 'purple_mat', 'fort_sheet_blue', 'fort_sheet_stars', 'fort_sheet_pink', 'fort_tent',
  'cushion', 'fort_couchcushion', 'fort_pillow_big', 'fort_beanbag', 'blanket', 'blanket2', 'fort_flag', 'fort_lantern', 'fort_bunting', 'fairy_lights'];
function fortTrayKeys() { const k = FORT_TRAY.filter(has); for (const n of Object.keys(E.A)) if (/^fort_[a-z_]+$/.test(n) && k.indexOf(n) < 0) k.push(n); return k; }
// the top edge of a piece, column by column (so a pillow sits on the slope of a sheet where it really is, and a lantern falls between two chairs)
const _fortProf = {};
function fortProfile(key) {
  if (_fortProf[key]) return _fortProf[key];
  const c = spriteCanvas(key); if (!c) return (_fortProf[key] = []);
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, out = new Array(c.width).fill(null);
  for (let i = 0; i < c.width; i++) for (let j = 0; j < c.height; j++) if (d[(j * c.width + i) * 4 + 3] > 40) { out[i] = j - c.height; break; }
  return (_fortProf[key] = out);
}
// the highest point of piece o between x0 and x1 (room coordinates); Infinity when it is not there at all
function fortTopUnder(o, x0, x1) {
  const pr = fortProfile(o.key), n = pr.length; let top = Infinity;
  for (let xx = Math.ceil(x0); xx <= Math.floor(x1); xx++) { let i = Math.round((xx - o.x) / o.s + n / 2); if (o.flip) i = n - 1 - i; const v = i >= 0 && i < n ? pr[i] : null; if (v != null) top = Math.min(top, o.y + v * o.s); }
  return top;
}
let FB = null;
function fortCss() {
  if (document.getElementById('fb-css')) return; const s = document.createElement('style'); s.id = 'fb-css';
  s.textContent = `
.fb-body{flex:1 1 auto;min-height:0;min-width:0;display:flex;flex-direction:column;gap:8px;margin-top:6px}
.fb-body.fb-land{flex-direction:row}
.fb-stage{position:relative;flex:1 1 0;min-height:0;min-width:0;border-radius:16px;overflow:hidden;box-shadow:0 0 0 3px #fff}
.fb-cv{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none}
.fb-tray{flex:0 0 auto;display:grid;grid-template-columns:repeat(var(--fbn),var(--fbt));grid-auto-rows:var(--fbt);gap:6px;justify-content:center;align-content:start;background:#5b4a86;border-radius:18px;padding:8px;overflow:auto;scrollbar-width:none;transition:background .15s}
.fb-tray::-webkit-scrollbar{display:none}
.fb-tray.fb-bin{background:#e8638c}
.fb-pc{border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.25);touch-action:none;transition:transform .1s}
.fb-pc:active{transform:scale(.92)}
.fb-pc img{width:82%;height:82%;object-fit:contain;image-rendering:pixelated;pointer-events:none}
.fb-ghost{position:fixed;z-index:60;pointer-events:none;image-rendering:pixelated;filter:drop-shadow(0 8px 0 rgba(0,0,0,.25))}
.fb-tools{position:absolute;z-index:2;display:flex;gap:6px;padding:4px;border-radius:16px;background:rgba(43,35,64,.72);animation:fb-in .14s both}
.fb-tools.fb-off{display:none}
.fb-tools button{width:46px;height:46px;min-width:0;margin:0;padding:0;border-radius:13px;background:#fff;font-size:25px;line-height:1;box-shadow:0 3px 0 rgba(0,0,0,.3);touch-action:manipulation}
.fb-tools button:active{transform:translateY(2px)}
@keyframes fb-in{from{opacity:0;transform:scale(.8)}}
#app:has(.fb-body) #wishBtn,#app:has(.fb-body) #reqBtn{display:none}
`;
  document.head.append(s);
}
function openFortBuilder(existing) {
  UI.closeActions(); say(existing ? 'm_fort' : 'm_fort_build');
  if (FB) FB.stop();
  const panel = document.getElementById('panel'); panel.innerHTML = ''; panel.classList.remove('hidden'); Audio2.Music.set('fort'); fortCss();
  const S = FB = { pieces: [], sel: null, drag: null, tp: null, undo: [], LW: 240, LH: 170, floor: 156, px: 1, raf: 0, last: 0, t: 0, fx: [], auto: [], cheered: false, hop: 0, slot: 0 };
  const sfx = n => { try { chip(n); } catch (e) { } };
  const kindOf = q => fortKind(q.key);
  const snap = () => JSON.stringify(S.pieces.map(q => [q.key, Math.round(q.x - S.LW / 2), Math.round(S.floor - q.y), q.s, q.flip ? 1 : 0]));
  const thaw = j => { let a = []; try { a = JSON.parse(j); } catch (e) { } return a.filter(r => has(r[0])).map(r => ({ key: r[0], x: S.LW / 2 + r[1], y: S.floor - r[2], s: r[3] || 1, flip: !!r[4], vy: 0 })); };
  const pushUndo = () => { S.undo.push(snap()); if (S.undo.length > 30) S.undo.shift(); };
  const stopAuto = () => { S.auto.forEach(clearTimeout); S.auto = []; };

  // top row: ❌ leave, ↩️ undo, 🗑️ everything away, 🎲 a surprise fort, ✅ this is my fort
  const top = el2('div', 'ptop');
  const close = btn('❌', () => { stop(); panel.classList.add('hidden'); panel.innerHTML = ''; setMusic(); });
  const undo = btn('↩️', () => { stopAuto(); if (!S.undo.length) return; S.pieces = thaw(S.undo.pop()); S.sel = null; Audio2.blip(-5); sync(); });
  const clear = btn('🗑️', () => { stopAuto(); if (!S.pieces.length) return; pushUndo(); for (const q of S.pieces) poof(q); S.pieces = []; S.sel = null; S.cheered = false; Audio2.whoosh(false); sync(); });
  const dice = btn('🎲', () => surprise());
  const done = btn('✅', () => { if (!S.pieces.length) return; stopAuto(); for (let i = 0; i < 240 && step(1 / 60, true); i++); const out = S.pieces.map(q => ({ key: q.key, x: q.x, y: q.y, s: q.s, flip: q.flip })); stop(); panel.classList.add('hidden'); panel.innerHTML = ''; placeFort(out, existing); }, 'pbtn go');
  top.append(close, undo, clear, el2('div', 'ttl', '🏰'), dice, done);

  const body = el2('div', 'fb-body'), stage = el2('div', 'fb-stage'), cv = document.createElement('canvas'); cv.className = 'fb-cv';
  const tools = el2('div', 'fb-tools fb-off'), tray = el2('div', 'fb-tray');
  const tool = (ico, fn) => tools.append(btn(ico, () => { const q = S.sel; if (!q || S.pieces.indexOf(q) < 0) return; pushUndo(); fn(q); sync(); }, ''));
  tool('🔄', q => { q.flip = !q.flip; q.sq = S.t; Audio2.blip(9); });
  tool('➕', q => { q.s = Math.min(1.8, +(q.s + 0.2).toFixed(2)); q.sq = S.t; Audio2.blip(12); });
  tool('➖', q => { q.s = Math.max(0.6, +(q.s - 0.2).toFixed(2)); q.sq = S.t; Audio2.blip(5); });
  tool('🗑️', q => { away(q); });
  stage.append(cv, tools); body.append(stage, tray); panel.append(top, body);
  const x = cv.getContext('2d');

  // ---- the tray: tap = it drops in, drag = carry it to where it should go
  const keys = fortTrayKeys();
  for (const k of keys) {
    const t = el2('div', 'fb-pc'); t.setAttribute('role', 'button'); t.setAttribute('aria-label', 'fort piece ' + k); t.append(sprImg(k));
    t.addEventListener('pointerdown', e => { if (e.isPrimary === false || e.button > 0) return; e.preventDefault(); try { t.setPointerCapture(e.pointerId); } catch (err) { } dropGhost(); S.tp = { id: e.pointerId, k, x0: e.clientX, y0: e.clientY, g: null }; });
    t.addEventListener('pointermove', e => {
      const T = S.tp; if (!T || T.id !== e.pointerId) return;
      if (!T.g) { if (Math.hypot(e.clientX - T.x0, e.clientY - T.y0) < 10) return; const sz = spriteSize(k), g = T.g = sprImg(k); g.className = 'fb-ghost'; g.style.width = sz[0] * S.px + 'px'; g.style.height = sz[1] * S.px + 'px'; document.body.append(g); sfx('pickup'); }
      T.g.style.left = e.clientX - T.g.offsetWidth / 2 + 'px'; T.g.style.top = e.clientY - T.g.offsetHeight - 14 + 'px';
    });
    t.addEventListener('pointerup', e => {
      const T = S.tp; if (!T || T.id !== e.pointerId) return; S.tp = null;
      if (!T.g) { add(k); return; }
      T.g.remove(); const r = cv.getBoundingClientRect();
      if (e.clientX > r.left - 10 && e.clientX < r.right + 10 && e.clientY - 14 > r.top && e.clientY - 14 < r.bottom + 30) add(k, (e.clientX - r.left) / S.px, (e.clientY - 14 - r.top) / S.px);
      else Audio2.blip(-7, 'triangle', 0.08, 0.1);
    });
    t.addEventListener('pointercancel', () => dropGhost());
    tray.append(t);
  }
  function dropGhost() { if (S.tp && S.tp.g) S.tp.g.remove(); S.tp = null; }

  // ---- pieces
  const vb = q => visBox(q.key);
  const bottom = q => q.y + vb(q)[3] * q.s;
  const hgt = q => (vb(q)[3] - vb(q)[1]) * q.s;
  function add(k, px, py, quiet) {
    if (!quiet) { stopAuto(); pushUndo(); }
    const q = { key: k, x: 0, y: 0, s: 1, flip: false, vy: 0 }, h = hgt(q), kind = fortKind(k);
    if (px == null) { const f = [0.5, 0.3, 0.7, 0.4, 0.6, 0.22, 0.78][S.slot++ % 7]; px = S.LW * f + rnd(-4, 4); py = null; }
    q.x = clamp(px, 14, S.LW - 14);
    if (kind === 'pin') q.y = py != null ? clamp(py, h + 2, S.floor) : pinY(q);
    else q.y = py != null ? clamp(py, h * 0.6, S.floor + 4) : -6;      // no place given: it comes in over the top edge
    S.pieces.push(q); S.sel = q; q.born = S.t; if (kind === 'pin') { sfx('drop'); spark(q.x, q.y - h / 2, 5); } else Audio2.blip(pick([0, 4, 7, 9]), 'triangle', 0.06, 0.12);
    sync(); return q;
  }
  function pinY(q) {                                  // a garland with no place given hangs across the top of what is under it (or on the wall)
    const b = pieceBox(q); let top = S.floor - 86;
    for (const o of S.pieces) { if (o === q || kindOf(o) === 'pin') continue; const ob = pieceBox(o); if (Math.min(b[2], ob[2]) - Math.max(b[0], ob[0]) > 6) top = Math.min(top, ob[1] - 2); }
    return clamp(top + hgt(q) * 0.8, hgt(q) + 2, S.floor);
  }
  function poof(q) { const b = pieceBox(q); for (let i = 0; i < 7; i++) S.fx.push({ x: rnd(b[0], b[2]), y: rnd(b[1], b[3]), vx: rnd(-40, 40), vy: rnd(-50, -5), g: 60, c: 'rgba(255,255,255,.85)', r: rnd(2, 4), t0: S.t, life: 0.45 }); }
  function away(q) { const i = S.pieces.indexOf(q); if (i < 0) return; S.pieces.splice(i, 1); if (S.sel === q) S.sel = null; poof(q); sfx('pop'); }
  function dust(xx, yy, n) { for (let i = 0; i < n; i++) S.fx.push({ x: xx + rnd(-10, 10), y: yy, vx: rnd(-45, 45), vy: rnd(-26, -4), g: 50, c: 'rgba(226,206,176,.9)', r: rnd(1.5, 3.5), t0: S.t, life: 0.5 }); }
  function spark(xx, yy, n) { for (let i = 0; i < n; i++) S.fx.push({ star: 1, x: xx + rnd(-16, 16), y: yy + rnd(-12, 12), vx: rnd(-14, 14), vy: rnd(-26, -6), g: 0, c: pick(['#fff6a0', '#ffffff', '#ffd0f0', '#a0f0ff']), r: rnd(2, 4), t0: S.t + rnd(0, 0.25), life: 0.7 }); }

  // where a piece comes to rest (its y), given where it is now
  function restY(q) {
    const kind = kindOf(q), v = vb(q), b = pieceBox(q), w = b[2] - b[0], h = b[3] - b[1], mid = (b[1] + b[3]) / 2;
    let best = S.floor;                                // y of its visible bottom edge
    if (kind === 'cover') {                           // a sheet hangs to the floor, unless what stands under it is taller than the sheet: then it drapes over the top
      const cx = (b[0] + b[2]) / 2; let tall = 1e9;
      for (const o of S.pieces) { if (o === q || o.held || kindOf(o) !== 'solid') continue; const ob = pieceBox(o);
        if (Math.min(cx + w * 0.3, ob[2]) - Math.max(cx - w * 0.3, ob[0]) < 4 || ob[3] <= mid) continue;      // not under its middle, or sitting on top of it
        tall = Math.min(tall, ob[1]); }
      if (tall < S.floor - h + 6) best = tall - 5 + h;
    } else {                                          // anything else lands on the highest thing under it, when it is above that thing's middle
      const in0 = b[0] + w * 0.15, in1 = b[2] - w * 0.15;      // it has to be properly over something, not hanging on by a corner
      for (const o of S.pieces) { if (o === q || o.held || kindOf(o) === 'pin') continue; const ob = pieceBox(o);
        if (ob[2] < in0 || ob[0] > in1) continue; const t = fortTopUnder(o, in0, in1); if (t === Infinity) continue;
        const top = t + (kindOf(o) === 'cover' ? 3 : 2);
        if (b[3] <= (t + ob[3]) / 2 + 1 && top < best) best = top; }
    }
    return best - v[3] * q.s;
  }
  // one tick of falling; returns true while something is still moving
  function step(dt, quiet) {
    let moving = false;
    for (const q of S.pieces) {
      if (q.held || kindOf(q) === 'pin') continue;
      const rest = restY(q);
      if (q.y < rest - 0.5) { q.vy = (q.vy || 0) + 900 * dt; q.y += q.vy * dt; moving = true;
        if (q.y >= rest) { q.y = rest; if (!quiet) landed(q, q.vy); q.vy = 0; } }
      else if (q.y > rest + 0.5) { q.y += (rest - q.y) * Math.min(1, dt * 16); q.vy = 0; moving = true; }
      else { q.y = rest; q.vy = 0; }
    }
    return moving;
  }
  function landed(q, v) {
    if (v < 70) return; const big = hgt(q) * (vb(q)[2] - vb(q)[0]) * q.s > 1500;
    q.sq = S.t; dust(q.x, bottom(q), big ? 7 : 4);
    if (kindOf(q) === 'cover') Audio2.whoosh(false); else { Audio2.blip(big ? -19 : -12, 'sine', 0.12, Math.min(0.3, 0.1 + v / 2500)); if (big && v > 260) try { Audio2.sfx('thud', { vol: 0.35 }); } catch (e) { } }
    isFort();
  }
  function isFort() {                                 // a sheet or the tent with something under or beside it: that is a fort! (once per build)
    if (S.cheered) return;
    for (const c of S.pieces) { if (kindOf(c) !== 'cover') continue; const cb = pieceBox(c); let n = 0;
      for (const o of S.pieces) { if (o === c || kindOf(o) === 'pin') continue; const ob = pieceBox(o); if (Math.min(cb[2] + 10, ob[2]) - Math.max(cb[0] - 10, ob[0]) > 6) n++; }
      if (n >= 2) { S.cheered = true; S.hop = S.t; spark((cb[0] + cb[2]) / 2, cb[1] + 8, 16); Audio2.jingle([0, 4, 7, 12, 16], 0.07); return; } }
  }
  function surprise() {                               // 🎲: a fort built in front of her, piece by piece; she can carry on from there
    stopAuto(); pushUndo(); for (const q of S.pieces) poof(q); S.pieces = []; S.sel = null; S.cheered = false; Audio2.whoosh(true);
    const rec = pick(FORT_RECIPES).filter(r => has(r[0])), cx = S.LW / 2; let d = 250;
    rec.forEach(r => { const pin = fortKind(r[0]) === 'pin', cover = fortKind(r[0]) === 'cover';
      S.auto.push(setTimeout(() => { if (FB !== S) return; const q = add(r[0], cx + r[1], pin ? null : 8, true); if (pin) q.y = pinY(q); S.sel = null; sync(); }, d)); d += cover ? 620 : 420; });
    S.auto.push(setTimeout(() => { if (FB === S) { S.auto = []; sync(); } }, d + 300));
    sync();
  }

  // ---- fingers on the room
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / S.px, (e.clientY - r.top) / S.px]; };
  const outside = e => { const r = cv.getBoundingClientRect(); return S.land ? e.clientX > r.right + 6 : e.clientY > r.bottom + 6; };
  cv.addEventListener('pointerdown', e => {
    if (e.isPrimary === false || e.button > 0) return; e.preventDefault(); const [mx, my] = pos(e); let hit = null;
    for (let i = S.pieces.length - 1; i >= 0 && !hit; i--) { const b = pieceBox(S.pieces[i]), pad = 5; if (mx > b[0] - pad && mx < b[2] + pad && my > b[1] - pad && my < b[3] + pad) hit = S.pieces[i]; }
    S.sel = hit; if (!hit) { sync(); return; }
    stopAuto(); try { cv.setPointerCapture(e.pointerId); } catch (err) { }
    pushUndo(); S.pieces.splice(S.pieces.indexOf(hit), 1); S.pieces.push(hit);      // the one she touches comes to the front
    S.drag = { id: e.pointerId, q: hit, ox: mx - hit.x, oy: my - hit.y, x0: mx, y0: my, moved: false, out: false };
    sync();
  });
  cv.addEventListener('pointermove', e => {
    const D = S.drag; if (!D || D.id !== e.pointerId) return; const [mx, my] = pos(e), q = D.q;
    if (!D.moved) { if (Math.hypot(mx - D.x0, my - D.y0) < 4) return; D.moved = true; q.held = true; q.vy = 0; sfx('pickup'); sync(); }
    q.x = clamp(mx - D.ox, 6, S.LW - 6); q.y = clamp(my - D.oy, hgt(q) * 0.5, S.LH + hgt(q) * 0.6);
    const out = outside(e); if (out !== D.out) { D.out = out; tray.classList.toggle('fb-bin', out); }
  });
  const up = e => {
    const D = S.drag; if (!D || D.id !== e.pointerId) return; S.drag = null; const q = D.q; q.held = false; tray.classList.remove('fb-bin');
    if (!D.moved) { S.undo.pop(); sync(); return; }                                 // only a tap: it is chosen, nothing moved
    if (D.out) away(q); else { q.y = Math.min(q.y, S.floor + 4); if (kindOf(q) === 'pin') { sfx('drop'); spark(q.x, q.y - hgt(q) / 2, 4); } }
    sync();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);

  // ---- layout: the room as large as it can be, the tray under it (upright) or beside it (sideways)
  function layout() {
    const land = S.land = innerWidth > innerHeight, n = keys.length; body.classList.toggle('fb-land', land);
    const W = body.clientWidth, H = body.clientHeight; let cols, tile;
    if (!land) { cols = Math.min(n, 7); tile = clamp(Math.floor((W - 16 - (cols - 1) * 6) / cols), 36, 62); tray.style.width = ''; tray.style.maxHeight = Math.round(H * 0.42) + 'px'; }
    else { const rows = Math.max(1, Math.floor((H - 16 + 6) / (42 + 6))); cols = clamp(Math.ceil(n / rows), 2, 5); tile = clamp(Math.floor((H - 16 - (Math.ceil(n / cols) - 1) * 6) / Math.ceil(n / cols)), 40, 62); tray.style.maxHeight = ''; tray.style.width = cols * tile + (cols - 1) * 6 + 16 + 'px'; }
    tray.style.setProperty('--fbn', cols); tray.style.setProperty('--fbt', tile + 'px');
    const aw = Math.max(60, stage.clientWidth), ah = Math.max(60, stage.clientHeight), px = Math.min(aw / 184, ah / 150);
    const LW = Math.round(aw / px), LH = Math.round(ah / px), floor = LH - 14, dx = (LW - S.LW) / 2, dy = floor - S.floor;
    for (const q of S.pieces) { q.x += dx; q.y += dy; }
    S.LW = LW; S.LH = LH; S.floor = floor; S.px = aw / LW; cv.width = LW; cv.height = LH; x.imageSmoothingEnabled = false;
  }
  function sync() {
    undo.disabled = !S.undo.length; clear.disabled = !S.pieces.length; done.disabled = !S.pieces.length; done.classList.toggle('pulse', S.cheered || S.pieces.length >= 3);
    dice.classList.toggle('on', S.auto.length > 0);
  }

  // ---- drawing
  function drawRoom() {
    const W = S.LW, H = S.LH, F = S.floor - 4;
    x.fillStyle = '#efe7d6'; x.fillRect(0, 0, W, F);                                              // cream panelled wall, like home
    x.fillStyle = '#e0d6c1'; for (let i = 8; i < W; i += 16) x.fillRect(i, 12, 1, F - 12);
    x.fillStyle = '#4a2f22'; x.fillRect(0, 0, W, 9); x.fillStyle = '#3a241a'; x.fillRect(0, 9, W, 3);      // the dark beam along the ceiling
    for (let i = 20; i < W; i += 56) { x.fillStyle = '#5a3a2a'; x.fillRect(i, 0, 7, 9); }
    const wx = Math.round(W / 2 - 22), wy = 26; x.fillStyle = '#fff'; x.fillRect(wx - 3, wy - 3, 50, 56);     // a window onto the trees
    x.fillStyle = '#9fd6f2'; x.fillRect(wx, wy, 44, 50); x.fillStyle = '#e39a3c'; x.fillRect(wx, wy + 26, 44, 24); x.fillStyle = '#c8642a'; x.fillRect(wx + 6, wy + 20, 12, 12); x.fillRect(wx + 26, wy + 16, 14, 14);
    x.fillStyle = '#fff'; x.fillRect(wx + 21, wy, 2, 50); x.fillRect(wx, wy + 24, 44, 2);
    x.fillStyle = '#fff'; x.fillRect(0, F - 5, W, 5); x.fillStyle = '#d8cfbd'; x.fillRect(0, F - 6, W, 1);       // skirting board
    x.fillStyle = '#a8683a'; x.fillRect(0, F, W, H - F); x.fillStyle = '#8f5530'; for (let j = F + 5; j < H; j += 6) x.fillRect(0, j, W, 1);      // the wooden floor
    x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < W; i += 28) x.fillRect(i + ((i / 28) & 1) * 9, F, 1, H - F);
    x.fillStyle = '#d9d2e6'; x.beginPath(); x.ellipse(W / 2, S.floor + 3, Math.min(96, W * 0.4), 7, 0, 0, 6.3); x.fill();                            // the rug she builds on
    x.fillStyle = '#c4bad6'; x.beginPath(); x.ellipse(W / 2, S.floor + 3, Math.min(84, W * 0.35), 5, 0, 0, 6.3); x.fill();
  }
  function draw() {
    drawRoom();
    // Marina watches from the side (she shows how big the fort is) and hops when it becomes a fort
    try { const c = spriteCanvas(mBase(), mOpt()); if (c) { const k = (S.t - S.hop) / 1.4, hop = S.hop && k < 1 ? -Math.abs(Math.sin(k * Math.PI * 4)) * 9 * (1 - k) : 0; x.drawImage(c, Math.round(18 - c.width / 2), Math.round(S.floor + 2 - c.height + hop)); } } catch (e) { }
    const D = S.drag;
    if (D && D.moved && !D.out && kindOf(D.q) !== 'pin') {            // a soft shadow where the piece in her hand will land
      const q = D.q, y0 = q.y; q.y = Math.min(q.y, S.floor + 4); const ry = restY(q) + vb(q)[3] * q.s, w = (vb(q)[2] - vb(q)[0]) * q.s; q.y = y0;
      x.fillStyle = 'rgba(40,20,60,.22)'; x.beginPath(); x.ellipse(q.x, ry, w * 0.5, 3.5, 0, 0, 6.3); x.fill();
    }
    for (const q of S.pieces) {
      const c = spriteCanvas(q.key); if (!c) continue; const held = q === (D && D.q) && D.moved; let sx = 1, sy = 1;
      if (q.sq != null) { const k = (S.t - q.sq) / 0.22; if (k < 1) { const a = Math.sin(k * Math.PI) * 0.14; sx = 1 + a; sy = 1 - a; } else q.sq = null; }
      if (q.born != null) { const k = (S.t - q.born) / 0.16; if (k < 1) sx = sy = 0.6 + 0.4 * k; else q.born = null; }
      x.save(); x.globalAlpha = held && D.out ? 0.45 : 1; x.translate(Math.round(q.x), Math.round(q.y) - (held ? 2 : 0)); x.scale((q.flip ? -q.s : q.s) * sx * (held ? 1.06 : 1), q.s * sy * (held ? 1.06 : 1)); x.drawImage(c, -c.width / 2, -c.height); x.restore();
    }
    const q = S.sel;
    if (q && S.pieces.indexOf(q) >= 0 && !(D && D.moved)) { const b = pieceBox(q); x.strokeStyle = '#ffcf4a'; x.lineWidth = 1.5; x.setLineDash([4, 3]); x.lineDashOffset = -S.t * 10; x.strokeRect(Math.round(b[0]) - 2.5, Math.round(b[1]) - 2.5, Math.round(b[2] - b[0]) + 5, Math.round(b[3] - b[1]) + 5); x.setLineDash([]); }
    for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i], t = S.t - f.t0; if (t < 0) continue; if (t > f.life) { S.fx.splice(i, 1); continue; }
      const k = t / f.life, fx = f.x + f.vx * t, fy = f.y + f.vy * t + f.g * t * t; x.fillStyle = f.c; x.globalAlpha = 1 - k * k;
      if (f.star) { const r = Math.round((k < 0.5 ? k : 1 - k) * 2 * f.r); x.fillRect(Math.round(fx) - r, Math.round(fy), r * 2 + 1, 1); x.fillRect(Math.round(fx), Math.round(fy) - r, 1, r * 2 + 1); }
      else { const r = f.r * (1 + k); x.fillRect(Math.round(fx - r / 2), Math.round(fy - r / 2), Math.ceil(r), Math.ceil(r)); }
      x.globalAlpha = 1; }
    if (!S.pieces.length && !S.auto.length && !S.tp) {            // nothing yet: an arrow bounces towards the tray
      x.font = '26px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const o = Math.abs(Math.sin(S.t * 4)) * 8;
      if (S.land) x.fillText('👉', S.LW - 26 + o, S.LH / 2 + 10); else x.fillText('👇', S.LW / 2, S.LH - 36 + o);
    }
    // the little buttons follow the chosen piece (above it; under it when it is right at the top)
    const show = q && S.pieces.indexOf(q) >= 0 && !D && !S.auto.length && !q.vy; tools.classList.toggle('fb-off', !show);
    if (show) { const b = pieceBox(q), tw = tools.offsetWidth || 220, th = tools.offsetHeight || 54, sw = stage.clientWidth, sh = stage.clientHeight;
      let ty = b[1] * S.px - th - 8; if (ty < 4) ty = Math.min(sh - th - 4, b[3] * S.px + 8);
      tools.style.left = Math.round(clamp((b[0] + b[2]) / 2 * S.px - tw / 2, 4, sw - tw - 4)) + 'px'; tools.style.top = Math.round(ty) + 'px'; }
  }
  function frame(now) {
    if (FB !== S) return;
    if (!body.isConnected || panel.classList.contains('hidden')) { stop(); return; }      // something else took the panel
    const dt = Math.min(0.034, (now - (S.last || now)) / 1000); S.last = now; S.t += dt;
    step(dt); draw(); S.raf = requestAnimationFrame(frame);
  }
  function stop() { if (FB !== S) return; FB = null; cancelAnimationFrame(S.raf); stopAuto(); dropGhost(); removeEventListener('resize', onRz); removeEventListener('orientationchange', onRz); clearTimeout(S.rzT); }
  S.stop = stop;
  const onRz = () => { layout(); clearTimeout(S.rzT); S.rzT = setTimeout(() => { if (FB === S) layout(); }, 320); };
  addEventListener('resize', onRz); addEventListener('orientationchange', onRz);

  layout();
  if (existing && existing.pieces && existing.pieces.length) {      // changing a fort that stands in the room: the same pieces, standing on this floor
    const cx = existing.ox + existing.bw / 2, by = existing.oy + existing.bh;
    S.pieces = existing.pieces.filter(q => has(q.key)).map(q => ({ key: q.key, x: clamp(S.LW / 2 + (q.x - cx), 6, S.LW - 6), y: S.floor + (q.y - by), s: q.s || 1, flip: !!q.flip, vy: 0 }));
    S.cheered = true;
  }
  sync(); S.raf = requestAnimationFrame(frame);
}
function pieceBox(q) { const v = visBox(q.key); const s = q.s; const xs = q.flip ? [-v[2], -v[0]] : [v[0], v[2]]; return [q.x + xs[0] * s, q.y + v[1] * s, q.x + xs[1] * s, q.y + v[3] * s]; }
function el2(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
function btn(txt, fn, cls = 'pbtn') { const b = el2('button', cls, txt); b.addEventListener('pointerup', e => { e.stopPropagation(); fn(); }); return b; }
function sprImg(k) { const c = spriteCanvas(k); const i = document.createElement('img'); i.className = 'pix'; if (c) i.src = c.toDataURL(); return i; }

function placeFort(pieces, existing) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const q of pieces) { const b = pieceBox(q); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
  const w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0), c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h);
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  for (const q of pieces) { const s = spriteCanvas(q.key); if (!s) continue; x.save(); x.translate(q.x - x0, q.y - y0); x.scale(q.flip ? -q.s : q.s, q.s); x.drawImage(s, -s.width / 2, -s.height); x.restore(); }
  const room = existing ? existing.room : G.room, fx = existing ? existing.x : clamp(FORT_SPOTS[room] || marina.x, w / 2 + 10, ROOMS[room].w - w / 2 - 10);
  const scale = Math.min(1, 150 / w, 100 / h);
  G.fort = { room, x: fx, pieces, ox: x0, oy: y0, bw: w, bh: h, img: c, scale, toys: existing ? existing.toys : [], theme: existing ? existing.theme : pick(FORT_THEMES),
    guests: [], inside: false, complete: true, collapsed: false, built: E.t };
  const f = G.fort; f.L = f.x - w * scale / 2; f.R = f.x + w * scale / 2; f.roofY = FLOOR + 6 - h * scale;
  say('m_fort_done'); Audio2.jingle([0, 4, 7, 12, 16], 0.07); emit('confetti', f.x, f.roofY, 30); setMusic();
  clearTimeout(f.bedT); f.bedT = setTimeout(() => fortBedtime(), rnd(150, 220) * 1000);
}

// ------------------------------------------------------------------ fort in the room
startFort = function () { openFortBuilder(null); };
drawFort = function (front) {
  const f = G.fort; if (!f || f.room !== G.room || front) return;
  if (f.collapsed) { for (const q of f.fall || []) drawSprite(q.key, q.x, q.y, { rot: q.rot, scale: q.s * f.scale }); return; }
  const ctx = E.ctx, w = f.bw * f.scale, h = f.bh * f.scale, wob = f.wob > E.t ? Math.sin(E.t * 40) * 1.5 : 0;
  ctx.drawImage(f.img, Math.round(f.x - w / 2 - E.camX + wob), Math.round(FLOOR + 6 - h), w, h);
  if (chance(0.06)) emit('sparkle', f.x + rnd(-w / 2, w / 2), FLOOR - rnd(0, h));
  if (f.inside || f.guests.length) emoji('✨', f.x, FLOOR - h - 6 + Math.sin(E.t * 3) * 2, 10);
};
updateFort = function (dt) {
  const f = G.fort; if (!f || !f.collapsed) return;
  for (const q of f.fall) { q.vy += 380 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; if (q.y > FLOOR + 6) { q.y = FLOOR + 6; q.vy *= -0.3; q.vx *= 0.6; q.vr *= 0.5; } }
  f.collapseT -= dt;
  if (f.collapseT <= 0) { for (const q of f.fall) G.mess.push({ room: f.room, x: clamp(q.x, 20, ROOMS[f.room].w - 20), y: FLOOR + 8, key: q.key, s: 0.5, rot: q.rot % 1 }); G.fort = null; }
};
collapseFort = function (why) {
  const f = G.fort; if (!f || f.collapsed) return; closeFortInside(true); UI.closeActions();
  f.collapsed = true; f.collapseT = 2.2; clearTimeout(f.bedT);
  f.fall = f.pieces.map(q => ({ key: q.key, s: q.s, x: f.x + (q.x - f.ox - f.bw / 2) * f.scale, y: FLOOR + 6 - (f.oy + f.bh - q.y) * f.scale, vx: rnd(-90, 90), vy: rnd(-180, -60), vr: rnd(-8, 8), rot: 0 }));
  if (why === 'niko') { Audio2.sfx('meow1', { rate: 1.4 }); UI.face('niko', 'surprised', 1500); niko.room = f.room; niko.x = f.x; niko.state = 'flee'; niko.walkTo(f.x + 140, () => { niko.state = 'wander'; }, 130); }
  Audio2.sfx('thud'); emit('dust', f.x, FLOOR - 10, 30);
  for (const g of f.guests) if (g !== niko && g !== miles) { g.state = 'idle'; g.hidden = false; g.room = f.room; g.x = f.x + rnd(-40, 40); AI.hold(g, false); }
  f.guests = []; marina.state = 'idle'; marina.offY = 0; marina.hidden = false; f.inside = false;
  setTimeout(() => { say('m_fort_fall').then(() => { G.moodCtx = { type: 'fortFell' }; UI.pulseMoods(); }); setMusic(); }, 600);
};
fortActions = function () {
  const f = G.fort; if (!f || f.collapsed) return [];
  return [A('🚪', () => openFortInside()), A('🛠️', () => openFortBuilder(f)), A('💥', () => { f.wob = E.t + 0.5; Audio2.sfx('boing'); setTimeout(() => collapseFort('jump'), 400); })];
};
enterFort = function () { openFortInside(); };
exitFort = function () { closeFortInside(); };
inviteToFort = function (e) { openFortInside(e); };
fortBedtime = function () {
  const f = G.fort; if (!f || f.collapsed) return;
  const p = [daddy, mommy].find(e => !e.hidden && e.state !== 'toilet'); if (!p) return;
  if (G.room !== f.room) { G.fort = null; return; }
  closeFortInside(true);
  AI.hold(p, true); p.room = G.room; if (Math.abs(p.x - f.x) > 200) p.x = clamp(f.x + 120, 10, ROOMS[G.room].w - 10);
  p.walkTo(f.x + 40, () => { say(p === daddy ? 'd_fort_down' : 'mo_fort_down', p).then(() => { collapseFort('bedtime'); AI.hold(p, false); }); });
};

// ------------------------------------------------------------------ magical fort interior
let FI = null;
const fortBG = {};
function openFortInside(invite) {
  const f = G.fort; if (!f || f.collapsed) return;
  UI.closeActions(); f.inside = true; marina.hidden = true;
  const p = document.getElementById('panel'); p.innerHTML = ''; p.classList.remove('hidden'); Audio2.Music.set('fort'); Audio2.sfx('magic'); say('m_fort_magic');
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; cv.className = 'fortin';
  const top = el2('div', 'ptop');
  const exit = btn('🚪', () => closeFortInside());
  const theme = btn('⭐', () => { f.theme = FORT_THEMES[(FORT_THEMES.indexOf(f.theme) + 1) % FORT_THEMES.length]; Audio2.sfx('magic'); });
  const lights = btn('💡', () => { FI.lights = !FI.lights; Audio2.blip(FI.lights ? 12 : 0); });
  top.append(exit, theme, lights, el2('div', 'ttl', '✨🏰✨'));
  const inv = el2('div', 'row invite');
  for (const [who, ico] of [[daddy, '👨'], [mommy, '👩'], [rory, '🧔'], [niko, '🐱'], [miles, '👶']]) inv.append(btn(ico, () => fortInvite(who), 'pbtn'));
  const tray = el2('div', 'tray scrollx');
  const toys = toyKeys(); const list = toys.length ? toys : TOY_FALLBACK;
  for (const t of list) { const b = btn(toys.length ? '' : t, () => { f.toys.push({ k: t, x: rnd(70, 250), y: rnd(150, 172) }); Audio2.blip(pick([0, 4, 7, 12])); }, 'tile'); if (toys.length) b.append(sprImg(t)); tray.append(b); }
  p.append(top, cv, inv, tray);
  FI = { cv, x: cv.getContext('2d'), stars: Array.from({ length: 40 }, () => [Math.random() * 320, Math.random() * 120, Math.random() * 6]), drag: null, lights: true, raf: 0, sel: null };
  FI.x.imageSmoothingEnabled = false;
  for (const t of FORT_THEMES) if (!fortBG[t]) { const i = new Image(); i.src = 'assets/bg/fort_' + t + '.png'; fortBG[t] = i; }
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 320 / r.width, (e.clientY - r.top) * 180 / r.height]; };
  cv.addEventListener('pointerdown', e => { const [mx, my] = pos(e); const hit = fortHit(mx, my); if (hit) { FI.drag = { ...hit, dx: mx - hit.o.x, dy: my - hit.o.y, t: performance.now(), mx, my }; cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', e => { if (!FI.drag) return; const [mx, my] = pos(e); FI.drag.o.x = clamp(mx - FI.drag.dx, 10, 310); FI.drag.o.y = clamp(my - FI.drag.dy, 120, 178); });
  cv.addEventListener('pointerup', e => { const d = FI.drag; FI.drag = null; if (!d) return; const [mx, my] = pos(e);
    if (performance.now() - d.t < 250 && Math.hypot(mx - d.mx, my - d.my) < 6) fortTapThing(d); else Audio2.blip(4, 'triangle', 0.05); });
  f.me = f.me || { x: 160, y: 172 };
  if (invite) setTimeout(() => fortInvite(invite), 600);
  const loop = () => { if (!FI) return; drawFortInside(); FI.raf = requestAnimationFrame(loop); }; loop();
}
function closeFortInside(silent) {
  const f = G.fort; if (FI) { cancelAnimationFrame(FI.raf); FI = null; }
  const p = document.getElementById('panel'); if (f && f.inside) { p.classList.add('hidden'); p.innerHTML = ''; }
  if (f) { f.inside = false; for (const g of f.guests) if (g !== niko && g !== miles) { g.hidden = false; g.state = 'idle'; g.room = f.room; g.x = clamp(f.x + rnd(-50, 50), 10, ROOMS[f.room].w - 10); AI.hold(g, false); } f.guests = []; }
  marina.hidden = false; marina.state = 'idle'; marina.offY = 0; if (f) marina.x = clamp(f.R + 12, 10, ROOMS[G.room].w - 10);
  if (!silent) setMusic();
}
function fortInvite(e) {
  const f = G.fort; if (!f || f.guests.includes(e)) return;
  if (e === rory && !G.rory) { G.rory = true; rory.hidden = false; }
  const key = e === daddy ? 'm_play_daddy' : e === mommy ? 'm_play_mommy' : e === rory ? 'm_play_rory' : e === niko ? 'm_play_niko' : 'm_wuv_miles';
  say(key).then(() => {
    if (!FI) return;
    f.guests.push(e); e.fortPos = { x: rnd(60, 260), y: rnd(160, 176) }; Audio2.sfx('magic');
    if (e !== niko && e !== miles) { AI.hold(e, true); e.hidden = true; e.stop(); }
    if (e === niko) { Audio2.sfx('meow2'); UI.face('niko', 'happy', 1400); if (chance(0.4)) setTimeout(() => { if (FI) collapseFort('niko'); }, 3500); return; }
    if (e === miles) { Audio2.sfx('baby_coo'); return; }
    const keen = e === daddy ? !AI.daddyTired && chance(0.6) : e === rory ? true : chance(0.75);
    e.fortTired = !keen;
    say(e === daddy ? (keen ? pick(['d_play_yes', 'd_play_yes2']) : pick(['d_play_tired', 'd_play_tired2'])) : e === mommy ? (keen ? 'mo_play_yes' : 'mo_play_tired') : pick(['r_play_yes', 'r_play_yes2']), e)
      .then(() => { if (keen) say('m_yay'); });
  });
}
function fortThings() {
  const f = G.fort; const out = [{ type: 'me', o: f.me }];
  f.guests.forEach(g => out.push({ type: 'guest', g, o: g.fortPos })); f.toys.forEach(t => out.push({ type: 'toy', o: t }));
  return out;
}
function thingKey(t) {
  if (t.type === 'me') return mBase();
  if (t.type === 'toy') return t.o.k;
  const g = t.g; if (g === niko) return has('niko_sit') ? 'niko_sit' : 'niko'; if (g === mommy) return 'mommy'; if (g === miles) return 'miles';
  return g.fortTired ? g.id + '_lie' : g.id;
}
function fortHit(mx, my) {
  const th = fortThings().sort((a, b) => b.o.y - a.o.y);
  for (const t of th) { const k = thingKey(t); if (!E.A[k]) { if (Math.abs(mx - t.o.x) < 12 && my > t.o.y - 24 && my < t.o.y) return t; continue; }
    const v = visBox(k), s = thingScale(t); if (mx > t.o.x + v[0] * s && mx < t.o.x + v[2] * s && my > t.o.y + v[1] * s && my < t.o.y + v[3] * s) return t; }
  return null;
}
function thingScale(t) { return t.type === 'toy' ? 0.9 : t.g === niko ? 0.6 : t.g === miles ? 0.8 : 1; }
function fortTapThing(t) {
  if (t.type === 'me') { say(pick(['m_giggle', 'm_yay', 'm_fort'])); FI.jumpMe = performance.now(); return; }
  if (t.type === 'toy') { Audio2.blip(pick([7, 9, 12, 14]), 'square', 0.1); t.o.spin = performance.now(); return; }
  const g = t.g; t.o.heart = performance.now();
  if (g === niko) { Audio2.sfx('purr'); return; } if (g === miles) { Audio2.sfx('baby_coo'); return; }
  if (g.fortTired && g === daddy) { g.fortTired = false; say('d_play_yes', g); return; }
  say(g === daddy ? pick(['d_love', 'd_cuddle', 'd_play_yes']) : g === mommy ? pick(['mo_love', 'mo_play_yes']) : pick(['r_love', 'r_giggle', 'r_wow']), g);
}
function drawFortInside() {
  const f = G.fort; if (!f || !FI) return; const x = FI.x, t = performance.now() / 1000;
  const bg = fortBG[f.theme];
  if (bg && bg.complete && bg.naturalWidth) x.drawImage(bg, 0, 0, 320, 180);
  else { const g = x.createLinearGradient(0, 0, 0, 180); const C = { cozy: ['#3b1f4f', '#a05a8a'], space: ['#0b0b2a', '#2a1a5a'], castle: ['#5a3a8a', '#ffb3d9'] }[f.theme]; g.addColorStop(0, C[0]); g.addColorStop(1, C[1]); x.fillStyle = g; x.fillRect(0, 0, 320, 180);
    x.fillStyle = 'rgba(255,240,255,.15)'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(160, 70, 320, 0); x.fill(); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 150, 320, 30); }
  for (const s of FI.stars) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + s[2])); x.fillStyle = `rgba(255,250,200,${a})`; x.fillRect(s[0], s[1], 2, 2); }
  if (FI.lights) for (let i = 0; i < 14; i++) { const lx = 12 + i * 22, ly = 14 + Math.sin(i * 0.9) * 8; x.fillStyle = `hsla(${(i * 40 + t * 40) % 360},90%,70%,${0.6 + 0.4 * Math.sin(t * 4 + i)})`; x.beginPath(); x.arc(lx, ly, 3, 0, 6.3); x.fill(); }
  const th = fortThings().sort((a, b) => a.o.y - b.o.y);
  for (const it of th) {
    const k = thingKey(it), s = thingScale(it), o = it.o;
    let dy = 0; if (it.type === 'me' && FI.jumpMe && t * 1000 - FI.jumpMe < 600) dy = -Math.sin((t * 1000 - FI.jumpMe) / 600 * Math.PI) * 16;
    let rot = 0; if (o.spin && t * 1000 - o.spin < 600) rot = (t * 1000 - o.spin) / 600 * Math.PI * 2;
    const c = E.A[k] ? spriteCanvas(k, it.type === 'me' ? mOpt() : null) : null;
    x.save(); x.translate(o.x, o.y + dy); x.rotate(rot);
    if (c) { x.scale(s, s); x.drawImage(c, -c.width / 2, -c.height); } else { x.font = '22px sans-serif'; x.textAlign = 'center'; x.fillText(k, 0, -4); }
    x.restore();
    if (o.heart && t * 1000 - o.heart < 1200) { x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText('💖', o.x, o.y - 70 - (t * 1000 - o.heart) / 40); }
    if (it.type === 'guest' && it.g.fortTired && Math.sin(t * 2) > 0) { x.font = '10px sans-serif'; x.fillText('💤', o.x + 14, o.y - 30); }
  }
}
