{
const $ = id => document.getElementById(id), cv = $('cv'), c = cv.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PPM = 600;                       // rope pixels per metre
const keys = Object.keys(PRIZES);

/* ---------- places ---------- */
const PLACES = [
  { name: 'Grandma’s bath', wall: '#f5a3b7', grout: '#fcd5dd', tub: '#fff3e6', shade: '#e9c3b4', water: '#8a9440', slime: '#b9cf3a', hair: ['#4a2c22', '#6b4130', '#2e1a16', '#8a5a3c'], decor: 'bottles' },
  { name: 'Gym shower', wall: '#3fa7c9', grout: '#8fd0e4', tub: '#e8f3f4', shade: '#a9c8cf', water: '#6f7f5a', slime: '#e0cf6a', hair: ['#1f1c22', '#3a3440', '#121016', '#5a5060'], decor: 'towel' },
  { name: 'Haunted hotel', wall: '#5b3b73', grout: '#7d589a', tub: '#cfc3b4', shade: '#93837c', water: '#6a2030', slime: '#d8485c', hair: ['#d9d3c8', '#a8a095', '#f3efe6', '#7f776e'], decor: 'moon' },
  { name: 'Kebab shop sink', wall: '#f0c22e', grout: '#fbe28a', tub: '#cfd6dc', shade: '#8d98a3', water: '#a8662a', slime: '#f0a53a', hair: ['#7a3512', '#a5521f', '#4f200a', '#c9803a'], decor: 'bottles' },
  { name: 'Old submarine', wall: '#d5542e', grout: '#e88058', tub: '#5f8f8c', shade: '#38625f', water: '#1f5a50', slime: '#59d9b0', hair: ['#24573c', '#3b7d4f', '#163a2b', '#6aa85c'], decor: 'porthole' },
  { name: 'Moon base', wall: '#26234d', grout: '#46417e', tub: '#d7d9ee', shade: '#8f93bd', water: '#3f2f8f', slime: '#ff5fc8', hair: ['#3fd0e8', '#2a8fc0', '#1b4f86', '#a8f2ff'], decor: 'moon' },
];

/* ---------- state ---------- */
let W = 390, H = 844, K = 1, HY = 520, HX = 195, RX = 62, RY = 24, bg;
const saved = (() => { try { return JSON.parse(localStorage.getItem('dsi') || '{}'); } catch { return {}; } })();
const S = Object.assign({ me: 0, chat: 0, best: 0, found: [], soapT: '1,000 likes', wakeT: 'Chat dares me', sound: true, safe: false }, saved);
const save = () => { try { localStorage.setItem('dsi', JSON.stringify(S)); } catch { } };
let level = 0, total = 0, mode = 'title', T = 0, mt = 0, D, last = [];
let s = 0, strands = 5, dmg = 0, down = false, px = 0, py = 0, handX = 195, handY = 330, shake = 0, zoom = 1, heat = 0, vib = 0, moved = 0;
let soap = 0, yank = null, swirl = 0, water = 1, eye = null, beat = 0, flash = 0, idle = 0, slipV = 0, cut = 0, kx = 0;
let parts = [], lens = [], rings = [];
const held = new Set();

function build() {
  const pool = keys.filter(k => !last.includes(k)), fresh = pool.filter(k => !S.found.includes(k));
  const prize = fresh.length && Math.random() < .75 ? pick(fresh) : pick(pool), P = PRIZES[prize];
  last = [...last, prize].slice(-3);
  const near = keys.filter(k => k !== prize && PRIZES[k].clues.some(q => P.clues.includes(q)));
  const opts = shuffle([prize, ...shuffle(near).slice(0, 2)]);
  // Clues that fit most of the options come first, the giveaway comes last.
  const clues = shuffle(P.clues).sort((a, b) => fits(b) - fits(a));
  function fits(q) { return opts.filter(o => PRIZES[o].clues.includes(q)).length; }
  const len = Math.min(6000 + level * 700, 11000), zones = [], things = [];
  let y = 420, turn = 0;
  while (y < len - 420) {
    const kind = turn % 2 ? 'thin' : 'clump', n = kind === 'thin' ? rnd(200, 330) + level * 15 : 92;
    zones.push({ kind, a: y, b: y + n, grip: 1 }); y += n + rnd(260, 430); turn++;
  }
  [.24, .5, .77].forEach((f, i) => things.push({ y: len * f, clue: clues[i], n: i }));
  for (let v = 130; v < len - 60; v += rnd(55, 135)) if (!things.some(t => t.clue && Math.abs(t.y - v) < 75)) things.push({ y: v, sac: rnd(11, 25), side: Math.random() < .5 ? -1 : 1 });
  const yanks = [len * rnd(.36, .44), len * rnd(.6, .7), len * rnd(.84, .9)].slice(0, Math.min(3, 1 + (level + 1) / 2 | 0));
  D = { prize, opts, clues, len, zones, things, yanks, pulled: 40, seen: 0, me: null, chat: null, meW: 0, chatW: 0, stuck: 1 };
  s = 0; strands = 5; dmg = 0; yank = null; swirl = 0; water = 1; soap = 0; eye = null; parts = []; cut = 0;
}

/* ---------- HUD ---------- */
const metres = v => (v / PPM).toFixed(1);
let callT = 0, callTxt = '';
function call(t, cls = '', hold = 1.1) { callT = hold; if (t === callTxt) return; callTxt = t; const e = $('call'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on ' + cls; }
function cards() {
  $('cards').innerHTML = D.opts.map((o, i) => `<button data-i="${i}" class="${D.me === o ? 'me' : ''} ${D.chat === o ? 'chat' : ''}" aria-label="${i + 1}: ${PRIZES[o].name}"><b>${i + 1}</b>${svgArt(PRIZES[o].art)}<span>${PRIZES[o].name}</span><em>${D.me === o ? '<i>Me</i>' : ''}${D.chat === o ? '<i class="c">Chat</i>' : ''}</em></button>`).join('');
  $('q').textContent = !D.me ? 'Chat, what’s on the end? Type 1, 2 or 3' : !D.chat ? 'I’m locked in. Chat, type 1, 2 or 3' : 'Locked in. Who’s right?';
}
function clueRow() { $('clues').innerHTML = D.clues.slice(0, D.seen).map(q => `<span>${svgArt(CLUES[q][1])}${CLUES[q][0]}</span>`).join(''); }
function hud() { $('hs').textContent = S.me; $('cs').textContent = S.chat; $('soapL').textContent = S.soapT; $('wakeL').textContent = S.wakeT; $('best').textContent = metres(S.best) + ' m'; $('mock').hidden = !S.safe; }
function shelf() { $('shelf').innerHTML = keys.map(k => S.found.includes(k) ? `<span class="got">${svgArt(PRIZES[k].art, PRIZES[k].name)}</span>` : '<span>?</span>').join(''); }
$('cards').onclick = e => {
  const b = e.target.closest('button'); if (!b || (mode !== 'pull' && mode !== 'stuck')) return;
  const o = D.opts[b.dataset.i], worth = 3 - Math.min(2, D.seen);
  if (!D.me) { D.me = o; D.meW = worth; } else if (!D.chat) { D.chat = o; D.chatW = worth; } else return;
  Snd.lock(); cards();
};

/* ---------- flow ---------- */
function screen(m) {
  mode = m; mt = 0; const play = m === 'pull' || m === 'stuck' || m === 'pop' || m === 'snap';
  $('title').hidden = m !== 'title'; $('ask').hidden = !play || m === 'pop'; $('end').hidden = m !== 'won' && m !== 'lost'; $('go').hidden = $('end').hidden; $('host').hidden = m === 'won' || m === 'lost';
}
function newDrain(m = 'pull') { build(); paint(); cards(); clueRow(); hud(); screen(m); if (m === 'pull') call(PLACES[level % 6].name, '', 1.6); }
function win() {
  screen('pop'); mt = 0; flash = 1; shake = 26; total += D.len - 40; $('metres').textContent = metres(total); swirl = 1; Snd.pop(); buzz([60, 40, 160]);
  splat(HX, HY, 60, 1.6); for (let i = 0; i < 9; i++) lensSplat(); call('');
  if (!S.found.includes(D.prize)) S.found.push(D.prize);
  D.meOk = D.me === D.prize; D.chatOk = D.chat === D.prize;
  if (D.meOk) S.me += D.meW; if (D.chatOk) S.chat += D.chatW;
  S.best = Math.max(S.best, total); save();
}
function wonPanel() {
  screen('won'); const P = PRIZES[D.prize]; $('endT').textContent = `It’s ${P.it}!`;
  const m = [!D.me ? '' : D.meOk ? `I got it, +${D.meW}` : 'I was wrong', !D.chat ? '' : D.chatOk ? `chat got it, +${D.chatW}` : 'chat was wrong'].filter(Boolean).join('. ').replace(/\. chat/, '. Chat').replace(/^chat/, 'Chat');
  $('endP').textContent = m || `${S.found.length} of ${keys.length} things found`;
  $('shelf').innerHTML = ''; $('reveal').hidden = true; $('next').textContent = `Next: ${PLACES[(level + 1) % 6].name}`; $('next').onclick = () => { level++; newDrain(); }; hud();
  if (D.me || D.chat) (D.chatOk || D.meOk ? Snd.good : Snd.bad)();
}
function lose() { cut = clamp((HY - handY) * .45, 40, 200); D.left = D.len - D.pulled; total += D.pulled - 40; S.best = Math.max(S.best, total); save(); screen('snap'); Snd.snap(); buzz(300); shake = 30; flash = .7; splat(HX, HY - cut, 30, 1.3); call('SNAP!', 'bad', 1.5); }
function lostPanel() {
  screen('lost'); shelf(); $('endT').textContent = 'You snapped it';
  $('endP').textContent = D.left < 5 ? 'It was right there in the hole.' : `It was ${D.left < 900 ? 'only ' : ''}${D.left / 6 < 100 ? Math.ceil(D.left / 6) + ' cm' : metres(D.left) + ' m'} away. You pulled ${metres(total)} m.`;
  $('reveal').hidden = false; $('next').textContent = 'Go again';
  $('reveal').onclick = () => { D.shown = true; mt = 0; Snd.good(); $('reveal').hidden = true; $('shelf').innerHTML = ''; $('endT').textContent = `It was ${PRIZES[D.prize].it}`; };
  $('next').onclick = () => { level = 0; total = 0; newDrain(); }; hud();
}
const buzz = p => { try { navigator.vibrate?.(p); } catch { } };
function startYank() { if (!yank && mode === 'pull') { yank = { t: 0, hit: false }; Snd.growl(); } }

/* ---------- input ---------- */
const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / K, (e.clientY - r.top) / K]; };
cv.addEventListener('pointerdown', e => {
  Snd.boot(); if (mode === 'title') newDrain(); if (mode !== 'pull' && mode !== 'stuck') return;
  try { cv.setPointerCapture(e.pointerId); } catch { } down = true; [px, py] = pt(e); handX = clamp(px, HX - 80, HX + 80); handY = clamp(py, H * .42, HY - 45);
});
cv.addEventListener('pointermove', e => { if (!down) return; for (const q of (e.getCoalescedEvents?.() || []).concat(e)) { const [x, y] = pt(q); drag(x - px, py - y); px = x; py = y; } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, () => { down = false; });
addEventListener('keydown', e => { if (e.target.matches('input') || $('set').open || !e.key.startsWith('Arrow')) return; e.preventDefault(); Snd.boot(); if (mode === 'title') newDrain(); if (!e.repeat && e.key !== 'ArrowUp') kx = (e.key === 'ArrowLeft' ? -1 : 1) * 60; held.add(e.key); });
addEventListener('keyup', e => { if (held.delete(e.key) && e.key === 'ArrowUp') down = false; });
addEventListener('blur', () => { held.clear(); down = false; });
function drag(dx, dy) {
  if (mode !== 'pull' && mode !== 'stuck') return;
  s = Math.max(0, s + dy * (dy > 0 ? 1 : .7)); handX = clamp(handX + dx, HX - 95, HX + 95); handY = clamp(handY - dy, H * .4, HY - 40); wiggle(Math.abs(dx));
}
function wiggle(d) {
  if (s < 14 || !d) return; const k = soap > 0 ? 2.6 : 1;
  if (mode === 'stuck') { D.stuck = Math.max(0, D.stuck - d * k / (2600 + level * 200)); if (Math.random() < d / 70) { Snd.squelch(1.3); splat(HX + rnd(-40, 40), HY, 2, .6); } return; }
  const z = zoneAt(); if (z?.kind === 'clump') { z.grip = Math.max(0, z.grip - d * k / (800 + level * 80)); if (Math.random() < d / 60) { Snd.squelch(1.2); splat(HX + rnd(-30, 30), HY, 2, .5); } }
}
const zoneAt = () => D.zones.find(z => D.pulled > z.a - 26 && D.pulled < z.b);

/* ---------- step ---------- */
function step(dt) {
  T += dt; mt += dt; const live = mode === 'pull' || mode === 'stuck';
  if (live) {
    if (held.has('ArrowUp')) { down = true; drag(0, 330 * dt); if (handY <= H * .41) handY = HY - 50; }
    if (kx) { drag(kx, 0); kx = 0; }
    const z = zoneAt(), lv = Math.pow(.955, Math.min(level, 9)); let hold = 11, S0 = 92 * lv;
    if (mode === 'stuck') { hold = 26 + 90 * D.stuck; S0 = 84 * lv; }
    else if (z?.kind === 'thin') { hold = 8; S0 = 38 * lv; }
    else if (z?.kind === 'clump') { hold = 15 + 95 * z.grip; S0 = 82 * lv; }
    if (soap > 0) { soap -= dt; hold *= .6; if (Math.random() < .3) bubble(); if (soap <= 0) $('soap').classList.remove('on'); }
    if (!down) s *= Math.exp(-14 * dt);
    // pull
    if (!yank?.on) {
      let v = Math.max(0, s - hold) * 13 * dt; v = Math.min(v, s);
      const cap = mode === 'stuck' ? D.len : D.len + 1; v = Math.min(v, cap - D.pulled);
      if (v > 0) { if (mode !== 'stuck') s -= v; D.pulled += v; moved += v; idle = 0; if (moved > 17) { moved = 0; Snd.squelch(z?.kind === 'clump' ? 1.4 : .8); if (Math.random() < .4) splat(HX + rnd(-20, 20), HY, 1, .4); if (!rings.length || rings[rings.length - 1].r > .5) rings.push({ r: .2 }); } }
    }
    idle += dt;
    heat = lerp(heat, clamp(s / S0, 0, 1.4), 1 - Math.exp(-18 * dt));
    if (s > S0) { dmg += dt * (1 + (s / S0 - 1) * 4); if (dmg > .3) { hurt(); if (mode === 'snap') return; } } else dmg = Math.max(0, dmg - dt * .5);
    s = Math.min(s, 150);
    // things leaving the hole
    for (const t of D.things) if (!t.out && D.pulled > t.y) {
      t.out = true;
      if (t.sac) { t.pop = 0; } else { D.seen = Math.max(D.seen, t.n + 1); clueRow(); Snd.clue(); buzz(40); call(CLUES[t.clue][0] + '!', 'hot', 1.2); splat(HX, HY, 16, 1); }
    } else if (t.sac && t.out && t.pop === 0 && D.pulled - t.y > 26 + t.sac) { t.pop = .001; Snd.burst(); splat(HX + t.side * 22, HY - 40, 8 + t.sac / 2, .9); if (Math.random() < .25) lensSplat(); shake = Math.max(shake, 4); }
    else if (t.pop > 0) t.pop += dt;
    for (const q of D.zones) if (q.kind === 'clump' && !q.done && D.pulled >= q.b) { q.done = true; Snd.schlop(); buzz(70); shake = 14; splat(HX, HY, 34, 1.2); lensSplat(); lensSplat(); call('SCHLOP!', 'hot', .8); }
    // it pulls back
    if (D.yanks.length && D.pulled > D.yanks[0] && mode === 'pull') { D.yanks.shift(); startYank(); }
    if (yank) {
      yank.t += dt; shake = Math.max(shake, 5);
      if (yank.t < 1.15) call('It’s moving…', 'bad', .3);
      else if (yank.t < 2.5) {
        if (!yank.on) { yank.on = true; Snd.growl(); shake = 18; splat(HX, HY, 20, 1); }
        call('LET GO!', 'bad', .3);
        if (down && yank.t > 1.6) { s = Math.max(s, S0 * 1.15); } else if (!down) D.pulled = Math.max(40, D.pulled - 60 * dt);
      } else { yank = null; if (mode === 'pull') call(down ? 'Still holding on' : 'It let go', '', 1); }
    } else if (mode === 'stuck') { if (callT < .1) call(D.stuck > .5 ? 'IT’S STUCK. WIGGLE!' : 'IT’S COMING!', 'hot', .4); }
    else if (heat > .95 && !/strand/i.test(callTxt)) call('TOO HARD!', 'bad', .35);
    else if (callT <= .05) { if (z?.kind === 'clump' && z.grip > .3 && D.pulled > z.a - 26) call('STUCK. WIGGLE!', 'hot', .3); else if (z?.kind === 'thin') call('THIN. GO SLOW', 'hot', .3); else if (idle > 2.5) call('SWIPE UP', '', .3); }
    if (mode === 'pull' && D.pulled >= D.len) { mode = 'stuck'; mt = 0; yank = null; Snd.growl(); call('SOMETHING BIG', 'bad', 1.2); }
    if (mode === 'stuck') { beat -= dt; if (beat < 0) { Snd.beat(); beat = .55 + D.stuck * .5; zoom += .012; } if (D.stuck <= 0) win(); }
    // something looks back
    if (!eye && !down && mode === 'pull' && level > 0 | D.pulled > 1500 && Math.random() < dt * .25) eye = { t: 0 };
    if (eye) { eye.t += dt; if (eye.t > 2.2) eye = null; }
    if (mode === 'pull' || mode === 'stuck') $('metres').textContent = metres(total + D.pulled - 40);
  } else {
    heat *= Math.exp(-6 * dt); s *= Math.exp(-8 * dt);
    if (mode === 'pop' && mt > 1.5) wonPanel();
    if (mode === 'snap' && mt > 1.5) lostPanel();
    if (mode === 'pop' || mode === 'won') { const t = mode === 'pop' ? mt : mt + 1.5; swirl = clamp(1.2 - t / 4.5, 0, 1); water = clamp(1 - (t - .4) / 3.2, 0, 1); }
  }
  if (callT > 0 && (callT -= dt) <= 0) { $('call').className = ''; callTxt = ''; }
  if (!down) { handX = lerp(handX, HX, 1 - Math.exp(-7 * dt)); if (mode === 'title') handY = HY - 60 - ((T * .55) % 1) * 130; }
  zoom = lerp(zoom, 1.015 + (calm ? 0 : heat * .05 + (mode === 'stuck' ? .07 * (1 - D.stuck) : 0)), 1 - Math.exp(-6 * dt));
  shake *= Math.exp(-7 * dt); flash *= Math.exp(-5 * dt); vib = heat > .6 ? (heat - .6) * 9 : 0;
  for (const p of parts) { p.vy += (p.g ?? 900) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.t += dt; }
  parts = parts.filter(p => p.t < p.life && p.y < H + 40); for (const l of lens) { l.t += dt; l.y += l.v * dt; } lens = lens.filter(l => l.t < l.life);
  for (const r of rings) r.r += dt * 1.1; rings = rings.filter(r => r.r < 1.4);
  Snd.live(live ? heat : 0, swirl);
}
function hurt() { dmg = 0; strands--; Snd.ping(); buzz(60); shake = 16; flash = .25; for (let i = 0; i < 10; i++) parts.push({ x: lerp(HX, handX, .5), y: (HY + handY) / 2, vx: rnd(-260, 260), vy: rnd(-300, 60), t: 0, life: .8, hair: pick(PLACES[level % 6].hair), a: rnd(0, 6) }); if (strands <= 0) lose(); else { s *= .55; call(strands === 1 ? 'LAST STRAND!' : `${strands} strands left`, 'bad', .9); } }
function splat(x, y, n, k) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-230, 230) * k, vy: rnd(-430, -60) * k, t: 0, life: rnd(.5, 1.2), r: rnd(2, 8) * Math.min(1.3, k + .3) }); }
function bubble() { parts.push({ x: HX + rnd(-70, 70), y: HY + rnd(-8, 20), vx: rnd(-20, 20), vy: rnd(-60, -20), g: -40, t: 0, life: rnd(.8, 1.8), bub: rnd(4, 13) }); }
function lensSplat() { if (!calm) lens.push({ x: rnd(20, W - 20), y: rnd(H * .42, H * .9), r: rnd(9, 26), v: rnd(4, 26), t: 0, life: rnd(1.6, 3.4), k: rnd(.8, 1.5) }); }

/* ---------- drawing ---------- */
function resize() {
  const r = $('stage').getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); if (!r.width) return;
  K = r.width / 390; W = 390; H = r.height / K; cv.width = r.width * dpr; cv.height = r.height * dpr; cv.k = K * dpr; HX = W / 2; HY = H * .6; handY = HY - 120; paint();
}
function paint() { // the room is drawn once per drain
  const P = PLACES[level % 6]; document.body.style.background = P.wall; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(cv.k, cv.k);
  b.fillStyle = P.wall; b.fillRect(0, 0, W, H); const q = 65, top = H * .47;
  b.fillStyle = P.grout; for (let x = 0; x <= W; x += q) b.fillRect(x - 1.5, 0, 3, top); for (let y = top % q; y < top; y += q) b.fillRect(0, y - 1.5, W, 3);
  b.fillStyle = '#ffffff30'; for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) if ((i * 7 + j * 5) % 4 === 0) { b.beginPath(); b.moveTo(i * q + 9, top % q + j * q - q + 9); b.lineTo(i * q + 30, top % q + j * q - q + 9); b.lineTo(i * q + 9, top % q + j * q - q + 30); b.fill(); }
  let g = b.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#0000'); g.addColorStop(1, '#2b142038'); b.fillStyle = g; b.fillRect(0, 0, W, top);
  decor(b, P, top);
  g = b.createLinearGradient(0, top, 0, H * .56); g.addColorStop(0, P.shade); g.addColorStop(1, P.tub); b.fillStyle = g; b.fillRect(0, top, W, H - top);
  b.fillStyle = P.tub; b.beginPath(); b.roundRect(-20, top - 13, W + 40, 24, 12); b.fill(); b.fillStyle = '#ffffffb0'; b.fillRect(0, top - 9, W, 4); b.fillStyle = '#2b142030'; b.fillRect(0, top + 11, W, 6);
  g = b.createRadialGradient(HX, HY, 40, HX, HY, W); g.addColorStop(0, '#2b142044'); g.addColorStop(.5, '#2b142000'); b.fillStyle = g; b.fillRect(0, H * .52, W, H);
}
function decor(b, P, top) {
  const o = (f, d) => { const p = new Path2D(d); b.strokeStyle = INK; b.lineWidth = 4; b.lineJoin = 'round'; b.fillStyle = f; b.stroke(p); b.fill(p); };
  b.save(); b.translate(0, top - 12);
  if (P.decor === 'bottles') {
    o('#2fb6c9', 'M18 0V-62Q18-72 28-72H50Q60-72 60-62V0Z'); o(P.wall === '#f0c22e' ? '#e8202a' : '#fffaf4', 'M30-72V-88H48V-72Z'); o('#fffaf4', 'M18-46H60V-20H18Z'); o('#d2306b', 'M66 0V-40Q66-52 78-52H90Q100-52 100-40V0Z'); o('#ffd21f', 'M76-52V-64H90V-52Z');
    o('#fffaf4', 'M318 0Q306-26 330-34Q344-52 358-36Q384-34 372 0Z'); b.fillStyle = '#2b142030'; b.beginPath(); b.arc(336, -16, 4, 0, 7); b.arc(354, -22, 5, 0, 7); b.arc(360, -9, 3, 0, 7); b.fill();
  } else if (P.decor === 'towel') { o('#e8202a', 'M300-6V-120H374V-6Q337 6 300-6Z'); o('#fffaf4', 'M300-40H374V-26H300Z'); o('#cfd6dc', 'M290-126H384V-116H290Z'); o('#ffd21f', 'M16 0V-44Q16-56 28-56H46Q58-56 58-44V0Z'); o('#33323f', 'M26-56V-70H48V-56Z'); }
  else if (P.decor === 'moon') { b.beginPath(); b.fillStyle = '#17122e'; b.strokeStyle = INK; b.lineWidth = 12; b.roundRect(292, -128, 84, 104, 40); b.stroke(); b.fill(); b.fillStyle = '#fff3c4'; b.beginPath(); b.arc(340, -86, 20, 0, 7); b.fill(); b.fillStyle = '#17122e'; b.beginPath(); b.arc(331, -91, 17, 0, 7); b.fill(); b.fillStyle = '#fff'; for (const [x, y] of [[312, -58], [322, -112], [350, -46], [360, -108]]) b.fillRect(x, y, 3, 3); o('#fffaf4', 'M24 0V-46H44V0Z'); o('#ffd21f', 'M34-50Q22-62 34-82Q46-62 34-50Z'); o('#c98a00', 'M14 0V-9H54V0Z'); }
  else { o('#c98a00', el(336, -76, 50)); b.fillStyle = '#0f4f6e'; b.beginPath(); b.arc(336, -76, 36, 0, 7); b.fill(); drawArt(b, PRIZES.goldfish.art, 334, -72, 44); b.fillStyle = '#ffffff40'; b.beginPath(); b.ellipse(322, -94, 14, 7, -.7, 0, 7); b.fill(); o('#8d95a8', 'M20 0V-130H38V0Z'); o('#c4cbd8', 'M12-60H46V-42H12Z'); }
  b.restore();
}
const widthAt = L => { // how fat the rope is at this point
  if (L < 0) return 13; let w = 13 + 3 * Math.sin(L * .021) + 2 * Math.sin(L * .057);
  for (const z of D.zones) { const m = 34; if (L > z.a - m && L < z.b + m) { const k = Math.min(1, (L - z.a + m) / m, (z.b + m - L) / m), e = k * k * (3 - 2 * k); w = lerp(w, z.kind === 'thin' ? 3.4 : 36 + 5 * Math.sin(L * .13), e); } }
  const e = D.len - L; if (e < 130) w = lerp(w, 27, clamp(1 - e / 130, 0, 1)); return w;
};
// d = height above the hole. Returns the point on the rope and how far along the clog it is.
const ropeX = d => { const h = HY - handY, y = d / h; let x = d < h ? lerp(HX, handX, y) : lerp(handX, HX + 8, clamp((d - h) / 190, 0, 1)); const slack = clamp(1 - s / 22, 0, 1); x += Math.sin(d * .024 + T * 2.1) * 7 * slack * Math.min(1, d / 70); if (vib) x += Math.sin(d * .3 + T * 90) * vib * Math.sin(Math.min(1, y) * Math.PI); return x; };
const ropeL = d => D.pulled - (d - s * .8 * Math.min(1, d / Math.max(60, HY - handY)));

function rope(d0, d1, lift = 0) {
  const P = PLACES[level % 6], n = 13, dd = 7, pts = [];
  for (let d = d0; d <= d1; d += dd) { let L = ropeL(d); if (L > D.len) { if (mode !== 'stuck') continue; L = D.len; } pts.push([ropeX(d), HY - d - lift, L, widthAt(L) * (1 - heat * .16)]); }
  if (pts.length < 2) return; c.lineCap = c.lineJoin = 'round';
  const band = (k, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y, , w], i) => i ? c.lineTo(x - w * k, y) : c.moveTo(x - w * k, y)); for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0] + pts[i][3] * k, pts[i][1]); c.fill(); };
  band(1.3, INK); band(1.12, P.hair[2]);
  const nn = Math.max(4, Math.round(n * (.4 + strands * .12)));
  for (let k = 0; k < nn; k++) {
    c.strokeStyle = heat > .75 && k % 3 === 0 ? '#e8202a' : P.hair[k % 4]; c.lineWidth = 2.6; c.beginPath();
    pts.forEach(([x, y, L, w], i) => { const o = Math.sin(L * .035 + k * 1.7) * .62 + Math.sin(L * .011 + k * 2.9) * .42; const q = x + o * w; i ? c.lineTo(q, y) : c.moveTo(q, y); }); c.stroke();
  }
  // loose hairs and slime
  c.lineWidth = 1.8; c.strokeStyle = P.hair[1]; c.beginPath();
  for (const [x, y, L, w] of pts) { const h = Math.floor(L / 7); if (((h * 7919) % 11 + 11) % 11 < 2 && w > 6) { const sd = h % 2 ? 1 : -1; c.moveTo(x + sd * w, y); c.quadraticCurveTo(x + sd * (w + 16), y - 4, x + sd * (w + 15 + (h % 5) * 3), y + 13); } } c.stroke();
  c.fillStyle = P.slime + 'c0'; for (const [x, y, L, w] of pts) { const h = Math.floor(L / 7); if (((h * 503) % 13 + 13) % 13 < 4) { c.beginPath(); c.ellipse(x + Math.sin(h) * w * .7, y, 3 + w * .28, 7, 0, 0, 7); c.fill(); } }
  c.fillStyle = '#ffffffa0'; for (const [x, y, L, w] of pts) { const h = Math.floor(L / 7); if ((h * 503) % 13 === 1 && w > 5) c.fillRect(x + Math.sin(h) * w * .7 - 3, y - 4, 3, 5); }
}
function things(max) {
  const P = PLACES[level % 6], h = Math.max(60, HY - handY);
  for (const t of D.things) {
    let d = D.pulled - t.y; if (d < -45) continue; d = d < h ? d / (1 - s * .8 / h || 1) : d + s * .8; if (d > max + 60) continue; const x = ropeX(Math.max(0, d)), y = HY - d;
    if (t.clue) { const w = Math.sin(T * 3 + t.y) * .12; c.fillStyle = P.slime; c.beginPath(); c.ellipse(x, y, 37, 34, w, 0, 7); c.fill(); drawArt(c, CLUES[t.clue][1], x, y, 66, .25 + w); c.fillStyle = P.slime; c.beginPath(); c.ellipse(x - 20, y + 24, 9, 15, .3, 0, 7); c.fill(); continue; }
    const r = t.sac, sx = x + t.side * 15;
    if (!t.pop) { const sw = d > 0 ? 1 + clamp(d / 45, 0, 1) * .35 : 1; c.fillStyle = INK; c.beginPath(); c.arc(sx, y, r * sw + 3, 0, 7); c.fill(); c.fillStyle = P.slime; c.beginPath(); c.arc(sx, y, r * sw, 0, 7); c.fill(); c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(sx + 2, y + 1, r * sw * .45, 0, 7); c.fill(); c.fillStyle = '#ffffffd0'; c.beginPath(); c.ellipse(sx - r * .4, y - r * .45, r * .28, r * .18, -.6, 0, 7); c.fill(); }
    else { const L = Math.min(46, t.pop * 40 + 8); c.fillStyle = P.slime; c.beginPath(); c.ellipse(sx, y, r * .9, r * .6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(sx - 5, y); c.quadraticCurveTo(sx - 1, y + L * .5, sx - 4, y + L); c.arc(sx, y + L, 4.5, Math.PI, 0, true); c.quadraticCurveTo(sx + 1, y + L * .5, sx + 5, y); c.fill(); }
  }
}
function glove() {
  const x = ropeX(HY - handY), y = handY, g = '#ffd21f', d = '#e09c00', o = down || mode === 'title' ? 1 : .96; c.save(); c.translate(x, y); c.scale(o * 1.12, o * 1.12); c.rotate(clamp((handX - HX) / 400, -.2, .2)); c.lineCap = c.lineJoin = 'round';
  const sh = (f, p, w = 4) => { const q = p2d(p); c.strokeStyle = INK; c.lineWidth = w * 2; c.stroke(q); c.fillStyle = f; c.fill(q); };
  sh(g, 'M20-24C60-34 96-46 260-96V-14C140 10 84 30 28 30Z'); c.fillStyle = d; c.fill(p2d('M24 14C80 8 140-8 260-36V-14C140 10 84 30 28 30Z')); sh(g, 'M92-46L112-52C118-30 118 0 112 20L94 24C102 0 102-24 92-46Z', 3);
  sh(g, 'M34-32C44-14 44 20 32 34L-6 32V-30Z');
  for (let i = 0; i < 4; i++) { const yy = -30 + i * 17; sh(g, `M-14 ${yy}H16A8.5 8.5 0 0 1 16 ${yy + 17}H-14A8.5 8.5 0 0 1-14 ${yy}Z`, 3); c.fillStyle = d; c.fill(p2d(`M-20 ${yy + 13}Q0 ${yy + 15} 22 ${yy + 12}Q20 ${yy + 17} 14 ${yy + 17}H-14Q-19 ${yy + 17}-20 ${yy + 13}Z`)); c.fillStyle = '#fff6c0'; c.fillRect(-12, yy + 3.5, 14, 3); }
  sh(g, 'M30-34C18-46-2-46-10-40C-16-34-10-27-2-28C8-29 14-24 20-16Z', 3); c.restore();
}
function hole(front) {
  const P = PLACES[level % 6];
  if (!front) {
    c.fillStyle = INK; c.beginPath(); c.ellipse(HX, HY + 3, RX + 19, RY + 13, 0, 0, 7); c.fill();
    const g = c.createLinearGradient(HX - RX, 0, HX + RX, 0); g.addColorStop(0, '#8d95a8'); g.addColorStop(.3, '#fff'); g.addColorStop(.55, '#a9b0c0'); g.addColorStop(.8, '#eef1f6'); g.addColorStop(1, '#747c90'); c.fillStyle = g; c.beginPath(); c.ellipse(HX, HY, RX + 15, RY + 10, 0, 0, 7); c.fill();
    c.fillStyle = INK; c.beginPath(); c.ellipse(HX, HY, RX + 3, RY + 2, 0, 0, 7); c.fill(); c.fillStyle = '#0c0409'; c.beginPath(); c.ellipse(HX, HY + 2, RX, RY - 1, 0, 0, 7); c.fill();
    if (eye) { const o = clamp(Math.sin(eye.t / 2.2 * Math.PI) * 3, 0, 1) * (Math.abs(eye.t - 1.1) < .09 ? .1 : 1); for (const sx of [-34, 34]) { c.fillStyle = '#ffe14a'; c.beginPath(); c.ellipse(HX + sx, HY + 2, 11, 8 * o, 0, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.ellipse(HX + sx + Math.sin(T * 3) * 4, HY + 2, 2.6, 7 * o, 0, 0, 7); c.fill(); } }
  } else { // front lip doubles as the strain gauge
    c.lineCap = 'round'; const arc = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(HX, HY, RX + 22, RY + 17, 0, a, b, true); c.stroke(); };
    if (mode === 'pull' || mode === 'stuck') { arc(Math.PI * .97, Math.PI * .03, INK, 17); arc(Math.PI * .97, Math.PI * .03, '#fffaf4', 10); const h = clamp(heat, 0, 1); if (h > .02) arc(Math.PI * .97, Math.PI * (.97 - .94 * h), h > .85 ? '#e8202a' : h > .6 ? '#ff7a1a' : '#ffd21f', 10);
      const hot = strands <= 2 && Math.sin(T * 12) > 0; for (let i = 0; i < 5; i++) { const x = HX + (i - 2) * 22, y = HY + RY + 36; c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); if (i < strands) { c.moveTo(x, y); c.bezierCurveTo(x + 7, y + 9, x - 7, y + 18, x, y + 27); } else { c.moveTo(x, y + 27); c.quadraticCurveTo(x - 2, y + 20, x + 4, y + 17); } c.stroke(); c.strokeStyle = i < strands ? (hot ? '#e8202a' : '#ffd21f') : '#6b4a5c'; c.lineWidth = 8; c.stroke(); } }
  }
}
function pool() {
  if (water <= 0) return; const P = PLACES[level % 6]; c.save(); c.globalAlpha = .84 * Math.min(1, water * 1.4); c.fillStyle = P.water; const k = lerp(.25, 1, water), top = HY - 52 * k; c.beginPath(); c.moveTo(-20, H + 20); c.lineTo(-20, lerp(H, top + 14, k)); 
  for (let x = -20; x <= W + 20; x += 20) c.lineTo(x, lerp(HY + 90, top, k) + Math.sin(x * .03 + T * 1.4) * 3 + Math.pow((x - HX) / HX, 2) * 9); c.lineTo(W + 20, H + 20); c.fill();
  c.globalAlpha = .5 * water; c.strokeStyle = P.slime; c.lineWidth = 3; for (const r of rings) { c.globalAlpha = Math.max(0, .55 * (1 - r.r / 1.4)) * water; c.beginPath(); c.ellipse(HX, HY, RX + 24 + r.r * 150, RY + 18 + r.r * 60, 0, 0, 7); c.stroke(); }
  c.globalAlpha = .55 * water; c.fillStyle = P.slime; for (let i = 0; i < 16; i++) { const x = ((i * 97 + T * 5) % 430) - 20, y = HY + 78 + (i * 53) % Math.max(60, H - HY - 90); c.beginPath(); c.ellipse(x, y, 9 + i % 4 * 8, 3 + i % 3 * 2, 0, 0, 7); c.fill(); }
  c.fillStyle = '#ffffff50'; c.globalAlpha = water; for (let i = 0; i < 7; i++) c.fillRect((i * 131) % 380, HY + 70 + (i * 71) % Math.max(60, H - HY - 90), 26 + i * 4, 2.5);
  if (swirl > 0) { c.lineCap = 'round'; for (let a = 0; a < 5; a++) { c.globalAlpha = swirl * .8; c.strokeStyle = a % 2 ? '#fffaf4' : P.slime; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 34; i++) { const r = i / 34, q = a * 1.257 + r * 5 - T * 9; const x = HX + Math.cos(q) * (RX + r * 170), y = HY + Math.sin(q) * (RY + r * 88); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }
  c.restore();
}
function mouth(fn) { c.save(); c.beginPath(); c.rect(-40, -100, W + 80, HY + 100); c.ellipse(HX, HY, RX, RY, 0, 0, Math.PI); c.clip(); fn(); c.restore(); }
function hero(x, y, size, rot) { // finished prize with rays behind
  const n = 14, a = clamp(mt * 2, 0, 1) || 1; c.save(); c.translate(x, y); c.rotate(T * .25); c.fillStyle = '#fffaf4'; c.globalAlpha = .55; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i / n * 6.283) * 420, Math.sin(i / n * 6.283) * 420); c.lineTo(Math.cos((i + .5) / n * 6.283) * 420, Math.sin((i + .5) / n * 6.283) * 420); c.fill(); } c.restore();
  drawArt(c, PRIZES[D.prize].art, x, y + 9, size, rot, '#2b142060'); drawArt(c, PRIZES[D.prize].art, x, y, size, rot);
}
function draw() {
  const P = PLACES[level % 6]; c.setTransform(cv.k, 0, 0, cv.k, 0, 0); const sh = calm ? 0 : shake;
  c.save(); c.translate(HX + rnd(-1, 1) * sh * .4, HY + rnd(-1, 1) * sh * .4); c.scale(zoom, zoom); c.translate(-HX, -HY);
  c.drawImage(bg, 0, 0, W, H); pool(); hole(false);
  const top = HY + 60;
  if (mode === 'snap') { mouth(() => { rope(-20, cut - mt * 700); }); rope(cut + mt * 20, top, mt * mt * 2600 + mt * 200); }
  else if (mode === 'title' || mode === 'pull' || mode === 'stuck') mouth(() => {
    if (mode === 'stuck') {
      const q = 1 - D.stuck, a = PRIZES[D.prize].art, x = HX + Math.sin(T * 31) * heat * 3, y = HY + 46 - q * 58, z = 122 + q * 14, r = Math.sin(T * 26) * .05 * (heat + .2);
      c.save(); c.translate(0, -q * 60); rope(-14, top); c.restore(); for (const [ox, oy] of [[-4, 0], [4, 0], [0, -4], [-3, -3], [3, -3]]) drawArt(c, a, x + ox, y + oy, z, r, P.slime); drawArt(c, a, x, y, z, r, '#190a12');
    } else rope(-26, top);
    things(top);
  });
  hole(true);
  if (mode === 'title' || mode === 'pull' || mode === 'stuck') glove();
  if (mode === 'won' || D.shown || (mode === 'pop' && mt > 0)) { const t = mode === 'pop' ? mt : D.shown ? mt : mt + 1.5, u = clamp(t / .75, 0, 1), e = 1 - Math.pow(1 - u, 3), sz = lerp(100, 215, e) * (1 + Math.sin(clamp((t - .75) * 9, 0, 9)) * .05 * Math.exp(-t)); hero(HX, lerp(HY - 10, H * .5, e) - Math.sin(u * Math.PI) * 60, sz, Math.sin(T * 3) * .09 + (1 - e) * 5); }
  if (water < .15) { c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const k = Math.max(0, Math.sin(T * 3 + i * 2.2)) * 12, x = 30 + (i * 83) % 340, y = HY + 40 + (i * 47) % Math.max(50, H - HY - 70); c.beginPath(); c.moveTo(x, y - k); c.quadraticCurveTo(x, y, x + k, y); c.quadraticCurveTo(x, y, x, y + k); c.quadraticCurveTo(x, y, x - k, y); c.quadraticCurveTo(x, y, x, y - k); c.fill(); } }
  for (const p of parts) {
    if (p.hair) { c.strokeStyle = p.hair; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 13, p.a + p.t * 9, p.a + p.t * 9 + 1.6); c.stroke(); }
    else if (p.bub) { c.strokeStyle = '#fff'; c.fillStyle = '#c8f2ff70'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, p.bub, 0, 7); c.fill(); c.stroke(); }
    else { c.fillStyle = INK; c.beginPath(); c.arc(p.x, p.y, p.r + 1.6, 0, 7); c.fill(); c.fillStyle = P.slime; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
  }
  c.restore();
  for (const l of lens) { const a = clamp((l.life - l.t) * 1.6, 0, 1), r = l.r * clamp(l.t * 14, .2, 1); c.globalAlpha = a * .88; c.fillStyle = P.slime; c.beginPath(); c.ellipse(l.x, l.y, r * l.k, r, 0, 0, 7); c.fill(); c.beginPath(); c.arc(l.x + r * l.k, l.y + r * .7, r * .3, 0, 7); c.arc(l.x - r * l.k * 1.1, l.y - r * .4, r * .22, 0, 7); c.fill(); c.fillRect(l.x - 3, l.y, 6, r + l.t * 24); c.beginPath(); c.arc(l.x, l.y + r + l.t * 24, 4.5, 0, 7); c.fill(); c.fillStyle = '#ffffffa0'; c.beginPath(); c.ellipse(l.x - r * .4, l.y - r * .4, r * .28, r * .16, -.5, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (heat > .8 && (mode === 'pull' || mode === 'stuck')) { c.strokeStyle = `rgba(232,32,42,${clamp((heat - .8) * 3, 0, .8)})`; c.lineWidth = 22; c.strokeRect(0, 0, W, H); }
  if (flash > .02 && !calm) { c.fillStyle = `rgba(255,250,244,${flash * .8})`; c.fillRect(0, 0, W, H); }
}

/* ---------- controls and boot ---------- */
$('soap').onclick = () => { if (mode !== 'pull' && mode !== 'stuck') return; soap = 8; $('soap').classList.add('on'); Snd.good(); call('SLIPPERY!', 'hot', 1); for (let i = 0; i < 24; i++) bubble(); };
$('wake').onclick = startYank;
$('cog').onclick = () => { $('sound').checked = S.sound; $('safe').checked = S.safe; $('soapT').value = S.soapT; $('wakeT').value = S.wakeT; hud(); $('set').showModal(); };
$('sound').onchange = e => { S.sound = e.target.checked; Snd.set(S.sound); save(); };
$('safe').onchange = e => { S.safe = e.target.checked; save(); hud(); };
$('soapT').oninput = e => { S.soapT = e.target.value; save(); hud(); };
$('wakeT').oninput = e => { S.wakeT = e.target.value; save(); hud(); };
$('zero').onclick = () => { S.me = S.chat = 0; save(); hud(); };
let was = 0; const ro = new ResizeObserver(resize);
function frame(now) { const dt = Math.min(.033, (now - was) / 1000 || .016); was = now; if (!$('set').open) step(dt); draw(); requestAnimationFrame(frame); }
function start(d = {}) { if (d.level) level = d.level; if (d.total) total = d.total; Snd.set(S.sound); newDrain('title'); $('metres').textContent = metres(total); ro.observe($('stage')); resize(); requestAnimationFrame(frame); }
window.claude?.hot?.snapshot?.(() => ({ level: mode === 'lost' ? 0 : level, total: mode === 'lost' ? 0 : total }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
window.__dsi = () => ({ mode, D, s, strands, level, total, heat, yank, HY, zone: mode === 'title' ? null : zoneAt() });
}
