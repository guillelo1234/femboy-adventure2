// ===================== games rebuilt for the Render edition: coin flip, crash rocket, plinko (spam), cases reel, blackjack, welcome boxes =====================

// ---------------------------------------------------------------- coin flip: a real 3D coin that is tossed and lands on the result
EXT.flip = () => {
  const face = k => `<svg viewBox="0 0 100 100" width="76" height="76" aria-hidden="true">${k === 'h'
    ? '<path d="M50 14 l9.5 20.5 22.5 2.6 -16.6 15.4 4.5 22.2 -19.9 -11.1 -19.9 11.1 4.5 -22.2 -16.6 -15.4 22.5 -2.6Z" fill="#fff3b0" stroke="#a97410" stroke-width="2.4" stroke-linejoin="round"/>'
    : '<circle cx="50" cy="50" r="32" fill="none" stroke="#fff3b0" stroke-width="5"/><path d="M50 26 C34 40 34 60 50 74 C66 60 66 40 50 26Z M50 26 V76" fill="#fff3b0" stroke="#a97410" stroke-width="2.4" stroke-linejoin="round"/>'}</svg>`;
  return { speed: true, auto: true, rot: 0,
    stage: `<div class="coin3wrap"><div class="tossbox" id="tbox"><div class="coin3" id="coin">${Array.from({ length: 9 }, (_, i) => `<i class="ed" style="transform:translateZ(${i - 4}px)"></i>`).join('')}<div class="cf front">${face('h')}</div><div class="cf back">${face('t')}</div></div></div><div class="coinshadow" id="cshadow"></div></div><div class="out sm" id="gout">&nbsp;</div><div class="sub" id="gsub">&nbsp;</div><div class="sub" id="atot"></div>`,
    fields: segField('pick', 'Your pick', [['heads', 'Heads'], ['tails', 'Tails']], 'heads'), note: t('Pays 1.96× at 98% RTP.'),
    pre(r, c) { return new Promise(res => { const el = $('#coin'), box = $('#tbox'), face = r.detail.outcome === 'heads' ? 0 : 180;
      if (SPEED === 'instant' || noMotion()) { c.rot = Math.floor(c.rot / 360) * 360 + face; el.style.transition = 'none'; el.style.transform = `rotateX(${c.rot}deg)`; return res(); }
      const ms = sp(1500), turns = SPEED === 'turbo' ? 3 : 6; c.rot = (Math.floor(c.rot / 360) + turns) * 360 + face;
      el.style.transition = `transform ${ms}ms cubic-bezier(.22,.6,.25,1)`; el.style.transform = `rotateX(${c.rot}deg)`;
      box.style.setProperty('--tms', ms + 'ms'); box.classList.remove('toss'); void box.offsetWidth; box.classList.add('toss'); $('#cshadow').style.setProperty('--tms', ms + 'ms'); $('#cshadow').classList.remove('toss'); void $('#cshadow').offsetWidth; $('#cshadow').classList.add('toss');
      sfx.flip(); setTimeout(() => { sfx.thud(); res(); }, ms); }); },
    show(r, c) { const o = $('#gout'); if (!o) return; o.textContent = t(r.detail.outcome === 'heads' ? 'Heads' : 'Tails'); o.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(o, r.payout > 0); r.payout ? sfx.win() : sfx.lose(); } };
};

// ---------------------------------------------------------------- crash: a lit and shaded rocket on a canvas, exhaust and smoke particles, explosion with shockwave
function drawRocket(c, s) {
  c.save(); c.scale(s, s);
  const fin = (k) => { c.fillStyle = '#c4123a'; c.beginPath(); c.moveTo(k * 13, 16); c.lineTo(k * 31, 42); c.lineTo(k * 12, 34); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(k * 13, 16); c.lineTo(k * 22, 30); c.lineTo(k * 13, 28); c.closePath(); c.fill(); };
  fin(-1); fin(1);
  c.fillStyle = '#2b2f3a'; c.beginPath(); c.moveTo(-9, 36); c.lineTo(9, 36); c.lineTo(13, 45); c.lineTo(-13, 45); c.closePath(); c.fill();
  const g = c.createLinearGradient(-17, 0, 17, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#e1e9f8'); g.addColorStop(1, '#7f90b4');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, -48); c.bezierCurveTo(19, -32, 19, 8, 16, 37); c.lineTo(-16, 37); c.bezierCurveTo(-19, 8, -19, -32, 0, -48); c.closePath(); c.fill();
  c.fillStyle = '#ff3d63'; c.beginPath(); c.moveTo(0, -48); c.bezierCurveTo(10, -40, 15, -30, 16.5, -22); c.lineTo(-16.5, -22); c.bezierCurveTo(-15, -30, -10, -40, 0, -48); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(-6, -40); c.bezierCurveTo(-12, -32, -13, -26, -13, -22); c.lineTo(-8, -22); c.bezierCurveTo(-8, -30, -7, -34, -6, -40); c.fill();
  c.fillStyle = '#c4123a'; c.fillRect(-16.5, 22, 33, 6);
  const w = c.createRadialGradient(-3, -9, 1, 0, -6, 11); w.addColorStop(0, '#9fd2ff'); w.addColorStop(1, '#10264d');
  c.fillStyle = '#c9d6ee'; c.beginPath(); c.arc(0, -6, 11, 0, 6.283); c.fill(); c.fillStyle = w; c.beginPath(); c.arc(0, -6, 8.2, 0, 6.283); c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-3, -9.5, 2.6, 1.6, -.6, 0, 6.283); c.fill();
  c.restore();
}
function rocketScene(cv, cb) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, S = { st: 'idle', x: 1, t0: 0, dur: 1000, end: 2, target: 2, cashed: 0, boom: 0, flash: 0, shake: 0, res: null, tail: 0 };
  const parts = [], stars = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: .25 + Math.random() * .75 }));
  const P0 = [W * .14, H * .84], P1 = [W * .27, H * .3], P2 = [W * .74, H * .27];
  const bz = u => [(1 - u) * (1 - u) * P0[0] + 2 * (1 - u) * u * P1[0] + u * u * P2[0], (1 - u) * (1 - u) * P0[1] + 2 * (1 - u) * u * P1[1] + u * u * P2[1]];
  const tg = u => [2 * (1 - u) * (P1[0] - P0[0]) + 2 * u * (P2[0] - P1[0]), 2 * (1 - u) * (P1[1] - P0[1]) + 2 * u * (P2[1] - P1[1])];
  let last = performance.now(), px = P0[0], py = P0[1], ang = -Math.PI / 2, pr = 0;
  const heat = x => x < 2 ? '#ffd85a' : x < 5 ? '#ff9a3a' : x < 20 ? '#ff5a4a' : '#ff4fd8';
  function emit(n, speed) { const dx = Math.cos(ang), dy = Math.sin(ang); for (let i = 0; i < n; i++) { const a = (Math.random() - .5) * .5, sp0 = 140 + Math.random() * 180 + speed;
    parts.push({ k: 'fire', x: px - dx * 40 + (Math.random() - .5) * 6, y: py - dy * 40 + (Math.random() - .5) * 6, vx: -dx * sp0 * Math.cos(a) + dy * sp0 * Math.sin(a), vy: -dy * sp0 * Math.cos(a) - dx * sp0 * Math.sin(a), l: 0, m: .35 + Math.random() * .45, r: 3 + Math.random() * 5 }); } }
  function smoke() { const dx = Math.cos(ang), dy = Math.sin(ang); parts.push({ k: 'smoke', x: px - dx * 50, y: py - dy * 50, vx: -dx * 40 + (Math.random() - .5) * 30, vy: -dy * 40 + (Math.random() - .5) * 30, l: 0, m: 1 + Math.random() * .8, r: 5 + Math.random() * 5 }); }
  function explode() { S.boom = performance.now(); S.flash = 1; S.shake = .5; for (let i = 0; i < 80; i++) { const a = Math.random() * 6.283, v = 80 + Math.random() * 420; parts.push({ k: 'spark', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, l: 0, m: .8 + Math.random() * 1, r: 1.4 + Math.random() * 2.4 }); }
    for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 260; parts.push({ k: 'deb', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, l: 0, m: 1.3 + Math.random(), r: 3 + Math.random() * 5, a: Math.random() * 6, w: (Math.random() - .5) * 14 }); } }
  function frame(now) {
    if (!cv.isConnected) { if (S.res) S.res(); return; } requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; let spd = 30;
    if (S.st === 'run') { const p = Math.min(1, (now - S.t0) / S.dur); pr = p; S.x = Math.max(1, Math.pow(S.end, Math.pow(p, 1.5))); const u = p < .72 ? (p / .72) * (2 - p / .72) : 1; [px, py] = bz(u);
      const [tx, ty] = tg(Math.min(.98, u)); ang = Math.atan2(ty, tx) + (u >= 1 ? Math.sin(now / 90) * .03 : 0); if (u >= 1) { px += Math.sin(now / 70) * 1.5; py += Math.cos(now / 83) * 1.5; } spd = 120 + 1100 * p * p;
      const o = $('#gout'); if (o) { o.textContent = S.x.toFixed(2) + '×'; o.style.color = heat(S.x); }
      emit(Math.ceil(120 * dt * (1 + p)), 120 * p); if (Math.random() < .5) smoke();
      if (!S.cashed && S.target <= S.end && S.x >= S.target) { S.cashed = now; cb && cb('cash'); }
      if (p >= 1) { S.st = 'boom'; S.x = S.end; explode(); cb && cb('boom'); setTimeout(() => { S.st = 'done'; if (S.res) S.res(); }, 950); } }
    else if (S.st === 'idle') { px = P0[0]; py = P0[1] - 6 + Math.sin(now / 420) * 2; ang = -Math.PI / 2; if (Math.random() < .3) emit(1, -80); }
    else spd = 0;
    // ---- draw ----
    c.save(); if (S.shake > 0) { S.shake -= dt; const m = Math.max(0, S.shake) * 26; c.translate((Math.random() - .5) * m, (Math.random() - .5) * m); }
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#070b1f'); bg.addColorStop(.6, '#1b1646'); bg.addColorStop(1, '#43205c'); c.fillStyle = bg; c.fillRect(-20, -20, W + 40, H + 40);
    const pl = c.createRadialGradient(W * .86, H * .9, 6, W * .86, H * .9, 130); pl.addColorStop(0, '#ff9d6a'); pl.addColorStop(.5, '#a5457a'); pl.addColorStop(1, 'rgba(60,20,90,0)'); c.fillStyle = pl; c.beginPath(); c.arc(W * .86, H * .9, 130, 0, 6.283); c.fill();
    for (const s of stars) { s.y += spd * s.z * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } c.strokeStyle = `rgba(255,255,255,${.35 + s.z * .5})`; c.lineWidth = s.z * 1.8; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y - Math.min(40, spd * s.z * .03) - .6); c.stroke(); }
    if (S.st === 'idle') { c.fillStyle = '#2a2f45'; c.fillRect(P0[0] - 34, P0[1] + 40, 68, 8); c.fillStyle = '#3a415e'; c.fillRect(P0[0] - 24, P0[1] + 34, 48, 6); }
    c.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l += dt; if (p.l >= p.m) { parts.splice(i, 1); continue; } const f = p.l / p.m; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'fire') { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4); g.addColorStop(0, `rgba(255,${Math.round(240 - 130 * f)},${Math.round(160 - 150 * f)},${.9 * (1 - f)})`); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r * 2.4, 0, 6.283); c.fill(); }
      else if (p.k === 'spark') { p.vy += 380 * dt; c.fillStyle = `rgba(255,${Math.round(220 - 120 * f)},80,${1 - f})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill(); } }
    c.globalCompositeOperation = 'source-over';
    for (const p of parts) { const f = p.l / p.m; if (p.k === 'smoke') { c.fillStyle = `rgba(170,170,190,${.22 * (1 - f)})`; c.beginPath(); c.arc(p.x, p.y, p.r + 16 * f, 0, 6.283); c.fill(); } else if (p.k === 'deb') { p.vy += 380 * dt; p.a += p.w * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = `rgba(210,215,230,${1 - f})`; c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); c.restore(); } }
    if (S.st === 'run' || S.st === 'idle') { const fl = S.st === 'idle' ? .5 : .9 + .25 * Math.sin(now / 40); c.save(); c.translate(px, py); c.rotate(ang + Math.PI / 2); c.globalCompositeOperation = 'lighter'; const L = (S.st === 'idle' ? 22 : 40 + 40 * pr) * fl, fg = c.createLinearGradient(0, 40, 0, 40 + L); fg.addColorStop(0, 'rgba(255,255,255,.95)'); fg.addColorStop(.35, 'rgba(255,200,70,.85)'); fg.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = fg; c.beginPath(); c.moveTo(-9, 40); c.quadraticCurveTo(0, 40 + L * 1.25, 9, 40); c.fill(); c.globalCompositeOperation = 'source-over'; drawRocket(c, 1.05); c.restore(); }
    if (S.boom) { const e = (performance.now() - S.boom) / 1000; if (e < 1.1) { const r = 24 + 120 * (1 - Math.pow(1 - Math.min(1, e / .55), 3)), a = Math.max(0, 1 - e / .95), g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,230,${a})`); g.addColorStop(.35, `rgba(255,190,60,${a * .9})`); g.addColorStop(.75, `rgba(255,70,30,${a * .6})`); g.addColorStop(1, 'rgba(120,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, 6.283); c.fill();
      c.strokeStyle = `rgba(255,255,255,${Math.max(0, .7 - e)})`; c.lineWidth = 4 * (1 - e / 1.1); c.beginPath(); c.arc(px, py, 150 * (1 - Math.pow(1 - Math.min(1, e / .8), 2)), 0, 6.283); c.stroke(); } }
    if (S.cashed && (now - S.cashed) < 1500) { const e = (now - S.cashed) / 1500, y = py - 70 - e * 36; c.globalAlpha = 1 - e * e; c.fillStyle = '#5ccf9f'; c.beginPath(); c.roundRect(px - 56, y - 15, 112, 30, 15); c.fill(); c.fillStyle = '#06261a'; c.font = '800 15px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('✓ ' + S.target.toFixed(2) + '×', px, y + 5.5); c.globalAlpha = 1; }
    if (S.flash > 0) { c.fillStyle = `rgba(255,255,255,${S.flash * .55})`; c.fillRect(-20, -20, W + 40, H + 40); S.flash = Math.max(0, S.flash - dt * 4.5); }
    c.restore();
  }
  requestAnimationFrame(frame);
  return { run(end, target, ms) { return new Promise(res => { parts.length = 0; S.boom = 0; S.cashed = 0; S.end = end; S.target = target; S.dur = Math.max(450, ms); S.t0 = performance.now(); S.st = 'run'; S.res = res; sfx.whoosh(Math.min(6, ms / 1000)); }); },
    skip(end, target) { parts.length = 0; S.end = end; S.x = end; S.st = 'done'; [px, py] = bz(1); ang = -.6; S.boom = 0; },
    reset() { S.st = 'idle'; S.boom = 0; parts.length = 0; } };
}
EXT.crash = () => {
  const o = { speed: true, auto: true, rec: [], scene: null,
    stage: `<div class="crashbox"><canvas id="cvs" width="720" height="380" class="crashcv"></canvas><div class="out cmult" id="gout">1.00×</div></div><div class="sub" id="gsub">&nbsp;</div><div class="chips" id="rec"></div><div class="sub" id="atot"></div>`,
    fields: field('target', 'Auto cash out at', '2.00', 'inputmode="decimal"'), note: t('The server draws the crash point and you win if it passes your cash-out multiplier.'),
    pre(r, c) { const cv = $('#cvs'); if (!cv) return Promise.resolve(); if (!c.scene || c.scene.cv !== cv) c.scene = Object.assign(rocketScene(cv, ev => { if (ev === 'cash') { sfx.win(); const s = $('#gsub'); s && (s.textContent = t('Cashed out at {x}×', { x: r.detail.target.toFixed(2) })); } else if (ev === 'boom') sfx.boom(); }), { cv });
      const end = r.detail.result; if (SPEED === 'instant' || noMotion()) { c.scene.skip(end, r.detail.target); return Promise.resolve(); }
      const o2 = $('#gsub'); o2 && (o2.innerHTML = '&nbsp;'); return c.scene.run(end, r.detail.target, sp(Math.min(9000, 1500 + 2600 * Math.log(Math.max(end, 1.0001))))); },
    show(r, c) { const g = $('#gout'); if (!g) return; g.textContent = r.detail.result.toFixed(2) + '×'; g.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(g, r.payout > 0);
      $('#gsub').textContent = r.payout ? t('Cashed out at {x}×', { x: r.detail.target.toFixed(2) }) : t('Crashed before {x}×', { x: r.detail.target.toFixed(2) });
      c.rec.unshift({ v: r.detail.result, w: r.payout > 0 }); c.rec.length = Math.min(c.rec.length, 14); $('#rec').innerHTML = chips(c.rec, v => v.toFixed(2) + '×'); } };
  return o;
};

// ---------------------------------------------------------------- plinko: spam as many balls as you like (up to 100 per click, hold the button to keep dropping)
async function plinko() {
  const gi = await api('/api/game-info'); const ROWS = 12, W = 760, H = 480, DX = 44, DY = 31, CX = W / 2, TOP = 36;
  let risk = 'med', pending = 0, pumping = false, auto = false, err = false, slot = 0, hold = null, lastRef = 0, tot = { req: 0, land: 0, w: 0, p: 0, best: 0 }; const balls = [], flash = {};
  $('#view').innerHTML = gshell('Plinko', { head: speedBar(),
    stage: `<canvas id="pc" width="${W}" height="${H}" class="pcanvas"></canvas><div class="stats five">${stat('Balls', 'tb', '0 / 0')}${stat('Wagered', 'tw', '$0.00')}${stat('Won', 'tp', '$0.00')}${stat('Net', 'tn2', '$0.00')}${stat('Best hit', 'tx', '-')}</div>`,
    panel: `${wagerField('Bet per ball')}${segField('risk', 'Risk', [['low', 'Low'], ['med', 'Medium'], ['high', 'High']], 'med')}
    ${field('balls', 'Balls per click (1 to 100)', '10', 'type="number" min="1" max="100"')}<div class="qb six">${[1, 5, 10, 25, 50, 100].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>
    <div class="sub" id="cost"></div><button type="button" class="go full" id="drop">${t('Drop balls')}</button><button type="button" class="alt full" id="auto">${t('Auto drop: off')}</button><div class="sub">${t('Hold the button or click as fast as you like: balls queue up.')}</div>`,
    note: t('12 rows. Every ball is its own provably fair round. One click sends up to 100 balls in a single request, and you can keep clicking while the earlier balls are still falling. Turbo drops them faster; Instant settles every ball immediately.') });
  bindSpeed();
  const f = $('#f'), cv = $('#pc'), cx = cv.getContext('2d');
  const colorOf = m => m >= 20 ? '#ff5470' : m >= 4 ? '#ff9a4a' : m >= 1.2 ? '#f2c84a' : m >= 1 ? '#9ad870' : '#5f8fd6';
  const px = (i, g) => CX + (g - i / 2) * DX, py = i => TOP + i * DY;
  const pts = path => { const a = [[CX, 6]]; let g = 0; for (let i = 0; i < ROWS; i++) { a.push([px(i, g), py(i)]); g += path[i]; } a.push([px(ROWS, g), py(ROWS) + 12]); return a; };
  const pegG = cx.createRadialGradient ? null : null;
  function draw(now) {
    if (!cv.isConnected) return; requestAnimationFrame(draw); cx.clearRect(0, 0, W, H);
    for (let i = 0; i < ROWS; i++) for (let k = 0; k <= i; k++) { const x = px(i, k), y = py(i), g = cx.createRadialGradient(x - 1, y - 1.5, .5, x, y, 4.6); g.addColorStop(0, '#fff'); g.addColorStop(1, '#6f82ad'); cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.arc(x + 1, y + 2.2, 3.8, 0, 6.283); cx.fill(); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, 3.8, 0, 6.283); cx.fill(); }
    gi.plinko[risk].forEach((v, g) => { const x = px(ROWS, g) - DX / 2 + 2, y = py(ROWS) + 4, fl = flash[g] && now - flash[g] < 450 ? Math.min(1, 1 - (now - flash[g]) / 450) : 0, col = colorOf(v), by = y + 4 * fl;
      cx.fillStyle = 'rgba(0,0,0,.4)'; cx.beginPath(); cx.roundRect(x, by + 4, DX - 4, 32, 7); cx.fill(); const bg = cx.createLinearGradient(0, by, 0, by + 32); bg.addColorStop(0, col); bg.addColorStop(1, 'rgba(0,0,0,.55)');
      cx.fillStyle = col; cx.beginPath(); cx.roundRect(x, by, DX - 4, 32, 7); cx.fill(); cx.fillStyle = bg; cx.globalAlpha = .55; cx.beginPath(); cx.roundRect(x, by, DX - 4, 32, 7); cx.fill(); cx.globalAlpha = 1;
      cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.roundRect(x + 2, by + 2, DX - 8, 6, 3); cx.fill();
      if (fl) { cx.globalAlpha = fl * .5; cx.fillStyle = '#fff'; cx.beginPath(); cx.roundRect(x, by, DX - 4, 32, 7); cx.fill(); cx.globalAlpha = 1; }
      cx.fillStyle = '#0b0f14'; cx.font = '800 11.5px system-ui'; cx.textAlign = 'center'; cx.fillText(v >= 100 ? Math.round(v) : v, x + (DX - 4) / 2, by + 21); });
    for (let k = balls.length - 1; k >= 0; k--) { const b = balls[k]; if (now < b.t0) continue; const tt = (now - b.t0) / b.rt, i = Math.floor(tt);
      if (i >= b.pts.length - 1) { balls.splice(k, 1); land(b, now); continue; }
      const fr = tt - i, A = b.pts[i], B = b.pts[i + 1], x = A[0] + (B[0] - A[0]) * fr, y = A[1] + (B[1] - A[1]) * (fr * fr * .6 + fr * .4) - Math.sin(Math.PI * fr) * 5;
      cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(x + 2, y + 5.5, 5.5, 2.6, 0, 0, 6.283); cx.fill();
      const g = cx.createRadialGradient(x - 2.2, y - 2.6, 1, x, y, 7.2); g.addColorStop(0, '#fff'); g.addColorStop(.35, b.c); g.addColorStop(1, 'rgba(0,0,0,.6)'); cx.fillStyle = b.c; cx.beginPath(); cx.arc(x, y, 6.4, 0, 6.283); cx.fill(); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, 6.4, 0, 6.283); cx.fill(); }
  }
  const showTot = () => { if (!$('#tb')) return; $('#tb').textContent = `${tot.land} / ${tot.req}`; $('#tw').textContent = money(tot.w); $('#tp').textContent = money(tot.p); const n = tot.p - tot.w; $('#tn2').textContent = money(n); $('#tn2').style.color = n >= 0 ? 'var(--win)' : 'var(--lose)'; $('#tx').textContent = tot.best ? tot.best.toFixed(2) + '×' : '-'; };
  function land(b, now) { flash[b.r.detail.bucket] = now; tot.land++; tot.w += b.r.wager; tot.p += b.r.payout; tot.best = Math.max(tot.best, b.r.detail.mult); sfx.tick(Math.round(b.r.detail.mult * 4)); if (b.r.detail.mult >= 10) { burst(); sfx.win(); } showTot(); if (now - lastRef > 500 || tot.land === tot.req) { lastRef = now; refresh(); } }
  const spawn = r => { const c = colorOf(r.detail.mult), now = performance.now(); if (SPEED === 'instant' || balls.length > 260) return land({ r, c }, now); slot = Math.max(slot, now); balls.push({ r, pts: pts(r.detail.path), t0: slot, rt: Math.max(30, sp(120)), c }); slot += Math.max(12, sp(95)); };
  async function pump() { if (pumping) return; pumping = true; const d = form(f);
    try { while (pending > 0 && !err) { pending--; const n = clamp(f.elements.balls.value, 1, 100); tot.req += n; showTot();
      let r; try { r = await api('/api/games/plinko/batch', 'POST', { wager: f.elements.wager.value, bucket: f.elements.bucket ? f.elements.bucket.value : MODE, risk, count: n }); } catch (e) { err = true; tot.req -= n; showTot(); toast(e.message, true); auto = false; setAuto(); break; }
      tot.req -= n - r.balls.length; showTot(); r.balls.forEach(spawn); if (r.stopped) { err = true; toast(r.stopped, true); auto = false; setAuto(); } }
    } finally { pumping = false; err = false; if (auto && pending === 0 && $('#drop')) { pending = 1; setTimeout(pump, Math.max(60, sp(300))); } } }
  const setAuto = () => { const b = $('#auto'); if (b) { b.textContent = t(auto ? 'Auto drop: on' : 'Auto drop: off'); b.classList.toggle('on', auto); } };
  const cost = () => { const n = clamp(f.elements.balls.value, 1, 100); $('#cost').textContent = t('Total for one click ({n} balls): {a}', { n, a: money(n * cents(f.elements.wager.value)) }); };
  const queue = () => { pending = Math.min(pending + 1, 12); pump(); };
  app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { f.elements.balls.value = b.dataset.n; cost(); });
  f.addEventListener('input', e => { if (e.target.name === 'risk') risk = e.target.value; cost(); }); cost();
  f.addEventListener('submit', e => e.preventDefault());
  const dr = $('#drop'); dr.onpointerdown = e => { if (e.button) return; queue(); clearInterval(hold); hold = setInterval(() => { if (!dr.isConnected) return clearInterval(hold); if (!pumping || pending < 2) queue(); }, 220); };
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => dr.addEventListener(ev, () => clearInterval(hold)));
  dr.onclick = e => { if (e.detail === 0) queue(); }; // keyboard (Enter / Space)
  $('#auto').onclick = () => { auto = !auto; setAuto(); if (auto) queue(); };
  requestAnimationFrame(draw);
}

// ---------------------------------------------------------------- cases: a spinning reel that slows down onto the item the server already picked
const tierOf = v => v >= 100000 ? 'god' : v >= 30000 ? 'leg' : v >= 10000 ? 'epic' : v >= 3000 ? 'rare' : v >= 1000 ? 'unc' : 'com';
async function cases() {
  const list = await api('/api/cases');
  $('#view').innerHTML = `<section class="game"><div class="ghead">${speedBar()}</div><div class="cgrid">${list.map(c => `<div class="ccard card tilt"><div class="chead"><h3>${esc(c.name)}</h3><b>${money(c.price)}</b></div>
    <div class="cfeat">${item(c.items[c.items.length - 1].k, 110)}</div>
    <div class="citems">${c.items.slice().reverse().map(r => `<div class="cit tr-${tierOf(r.v)}">${item(r.k, 54)}<span class="cn">${esc(r.n)}</span><span class="cv">${money(r.v)}</span><span class="co">${(r.p * 100).toFixed(1)}%</span></div>`).join('')}</div>
    <button class="go full" data-c="${c.i}">${t('Open for {a}', { a: money(c.price) })}</button></div>`).join('')}</div>
    <p class="note">${t('Case price = (sum of item value × odds) ÷ 0.98, so every case returns 98%. Item values are approximate retail or market prices.')}</p></section>`;
  bindSpeed();
  let busy = false;
  const open = async ci => {
    if (busy) return; busy = true; const c = list[ci];
    try {
      const r = await api('/api/games/cases', 'POST', { case: ci, bucket: MODE }), win = r.payout >= r.wager;
      const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="mbox cbox"><button type="button" class="icon mx" aria-label="${esc(t('Close'))}">${icon('x', 18)}</button><h3>${esc(c.name)}</h3>
        <div class="reelview" id="rv"><div class="rptr"></div><div class="rstrip" id="rs"></div></div><div class="rres" id="rr"></div></div>`; document.body.appendChild(m);
      const close = () => { m.remove(); document.removeEventListener('keydown', esc_); refresh(); }, esc_ = e => { if (e.key === 'Escape' && !busy) close(); };
      m.querySelector('.mx').onclick = () => { if (!busy) close(); }; m.onclick = e => { if (e.target === m && !busy) close(); }; document.addEventListener('keydown', esc_);
      const showRes = () => { busy = false; const it = r.detail; $('#rr').innerHTML = `<div class="rwin tr-${tierOf(it.value)}"><div class="rimg spin3d">${item(it.key, 120)}</div><div><div class="sub" style="text-align:left">${t('You got')}</div><h3 style="margin:0">${esc(it.item)}</h3><b class="rval" style="color:${win ? 'var(--win)' : 'var(--lose)'}">${money(r.payout)}</b><div class="sub" style="text-align:left">${t('bet {a}', { a: money(r.wager) })}</div></div></div>
        <div class="rbtn"><button type="button" class="go" id="again">${t('Open again for {a}', { a: money(c.price) })}</button><button type="button" class="alt" id="cl">${t('Close')}</button></div>`;
        const ag = $('#again'); ag.onclick = () => { m.remove(); document.removeEventListener('keydown', esc_); open(ci); }; $('#cl').onclick = close; win ? (sfx.win(r.payout >= r.wager * 5), r.payout >= r.wager * 3 && burst(r.payout >= r.wager * 10 ? 24 : 14)) : sfx.lose(); refresh(); };
      if (SPEED === 'instant' || noMotion()) { $('#rv').remove(); return showRes(); }
      // build the strip: ~50 cells, the winner sits at WIN; the others are picked so that rare items still show up now and then
      const CW = 132, N = 54, WIN = 44, pool = []; c.items.forEach(i => { const w = Math.max(1, Math.round(Math.sqrt(i.p * 400))); for (let k = 0; k < w; k++) pool.push(i); });
      const cells = Array.from({ length: N }, (_, i) => i === WIN ? c.items.find(x => x.k === r.detail.key) : pool[rint(pool.length)]);
      const strip = $('#rs'), vw = $('#rv').offsetWidth || 640; strip.innerHTML = cells.map((x, i) => `<div class="rc tr-${tierOf(x.v)}${i === WIN ? ' wincell' : ''}" style="width:${CW}px">${item(x.k, 78)}<span>${esc(x.n)}</span></div>`).join('');
      const jitter = (Math.random() - .5) * CW * .6, endX = -(WIN * CW + CW / 2 - vw / 2 + jitter), dur = Math.max(1400, sp(6200)); strip.style.transform = 'translateX(0)'; void strip.offsetWidth;
      strip.style.transition = `transform ${dur}ms cubic-bezier(.08,.55,.1,1)`; strip.style.transform = `translateX(${endX}px)`; sfx.whoosh(1.2);
      let lastI = -1; const t0 = performance.now(), tick = () => { if (!strip.isConnected) return; const el = performance.now() - t0; try { const mx = new DOMMatrix(getComputedStyle(strip).transform).m41, i = Math.floor((-mx + vw / 2) / CW); if (i !== lastI) { lastI = i; sfx.tick(i); } } catch (e) {} if (el < dur + 100) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      setTimeout(() => { if (!strip.isConnected) return; strip.querySelector('.wincell').classList.add('hit'); setTimeout(showRes, sp(500)); }, dur + 60);
    } catch (e) { busy = false; toast(e.message, true); }
  };
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => open(+b.dataset.c));
}

// ---------------------------------------------------------------- blackjack: dealt slowly, one card at a time, with the dealer's hidden card turned over on its own beat
const cardVal = c => c === 1 ? 11 : c >= 10 ? 10 : c;
const cardsTotal = cs => { let s = cs.reduce((a, c) => a + cardVal(c), 0), a = cs.filter(c => c === 1).length; while (s > 21 && a-- > 0) s -= 10; return s; };
const SUITS = ['♠', '♥', '♦', '♣'];
async function blackjack() {
  let h = await api('/api/games/blackjack/current'), busy = false; const BJ = ms => SPEED === 'instant' ? Promise.resolve() : wait(ms * (SPEED === 'turbo' ? .35 : 1));
  const pc = (c, i, cls = '') => `<span class="pcard${cls}${c === 0 ? ' back' : ''}" style="--i:${i}">${c === 0 ? '' : `<b class="${i % 2 ? 'red' : ''}">${RK[c]}</b><i class="${i % 2 ? 'red' : ''}">${SUITS[(c + i) % 4]}</i>`}</span>`;
  const handHtml = (cs, total, hidden, fresh = -1) => `<div class="hand">${cs.map((c, i) => pc(c, i, i === fresh ? ' deal' : '')).join('')}${hidden ? pc(0, cs.length) : ''}${total != null ? `<em>${total}</em>` : ''}</div>`;
  const paint = (P, D, hiddenD, msg = '', col = 'inherit', fresh = null) => { const s = $('.bj'); if (!s) return;
    s.innerHTML = `<small>${t('Dealer')}</small>${handHtml(D, D.length ? cardsTotal(D) : null, hiddenD, fresh && fresh.d)}<small>${t('You')}</small>${handHtml(P, P.length ? cardsTotal(P) : null, false, fresh && fresh.p)}`;
    const o = $('#bjmsg'); if (o) { o.innerHTML = msg || '&nbsp;'; o.style.color = col; } };
  const verdict = x => x.payout > x.bet ? [t('You win {a}', { a: money(x.payout - x.bet) }), 'var(--win)'] : x.payout === x.bet ? [t('Push'), 'var(--tx)'] : [t('You lose {a}', { a: money(x.bet) }), 'var(--lose)'];
  async function reveal(prev, x) { // dealer turns the hidden card, then draws, each on its own beat
    const D = prev.dealer.slice(); paint(x.player, D, true); await BJ(800); D.push(x.dealer[D.length]); sfx.card(); paint(x.player, D, false, '', 'inherit', { d: D.length - 1 }); await BJ(900);
    while (D.length < x.dealer.length) { D.push(x.dealer[D.length]); sfx.card(); paint(x.player, D, false, '', 'inherit', { d: D.length - 1 }); await BJ(1000); } }
  async function dealAnim(x) { const P = [], D = [], live = !x.done; busy = true; draw(true);
    for (const [who, i] of [['p', 0], ['d', 0], ['p', 1], ['d', 1]]) { if (who === 'p') P.push(x.player[i]); else if (i === 0 || !live) D.push(x.dealer[i]); sfx.card(); paint(P, D, live && who === 'd' && i === 1 || live && D.length >= 1 && P.length === 2 && who === 'd', '', 'inherit', who === 'p' ? { p: P.length - 1 } : { d: D.length - 1 }); await BJ(750); }
    busy = false; if (x.done) { const [m, c] = verdict(x); paint(x.player, x.dealer, false, m, c); sfx[x.payout > x.bet ? 'win' : 'lose'](); refresh(); } draw(); }
  const act = async a => { if (busy) return; busy = true; draw(true); const prev = h;
    try { const x = await api('/api/games/blackjack/' + a, 'POST'); const P = prev.player.slice(); const newP = x.player.slice(P.length);
      for (const c of newP) { P.push(c); sfx.card(); paint(P, prev.dealer, true, '', 'inherit', { p: P.length - 1 }); await BJ(800); }
      if (x.done) { if (x.dealer.length >= 1 && cardsTotal(x.player) <= 21) await reveal(prev, x); const [m, c] = verdict(x); h = x; paint(x.player, x.dealer, false, m, c); sfx[x.payout > x.bet ? 'win' : 'lose'](); if (x.payout > x.bet * 1.4) burst(); refresh(); } else h = x;
    } catch (e) { toast(e.message, true); } busy = false; draw(); };
  function draw(keep) {
    const live = h && !h.done;
    if (!keep || !$('#f')) {
      const [m, c] = h && h.done ? verdict(h) : ['', 'inherit'];
      const stage = `<div class="bj felt"></div><div class="out sm" id="bjmsg" style="color:${c}">${m || (h ? '&nbsp;' : t('Place your bet and deal'))}</div>`;
      const panel = live ? `<button type="button" class="go full" data-a="hit" ${busy ? 'disabled' : ''}>${t('Hit')}</button><button type="button" class="alt full" data-a="stand" ${busy ? 'disabled' : ''}>${t('Stand')}</button>${h.player.length === 2 ? `<button type="button" class="alt full" data-a="double" ${busy ? 'disabled' : ''}>${t('Double')}</button>` : ''}` : `${wagerField()}<button class="go full" ${busy ? 'disabled' : ''}>${t('Deal')}</button>`;
      $('#view').innerHTML = gshell('Blackjack', { head: speedBar(), stage, panel, note: t('6 decks, dealer stands on 17, blackjack pays 6:5, double on two cards. Split, insurance and side bets are not available yet. Cards are dealt slowly on purpose; use Turbo or Instant to speed up.') }); bindSpeed();
      if (h) paint(h.player, h.dealer, live, m, c); }
    else { app.querySelectorAll('[data-a]').forEach(b => b.disabled = busy); }
    if (!$('#f').dataset.b) { $('#f').dataset.b = 1; bind('#f', async d => { if (busy) return; const x = await api('/api/games/blackjack/deal', 'POST', d); h = x; refresh(); await dealAnim(x); }); }
    app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a)); }
  draw();
}

// ---------------------------------------------------------------- welcome boxes: the crate shakes, bursts open with rays, and the 3D reward spins out of it
async function boxes() {
  const list = await api('/api/boxes'), left = list.filter(b => b.opened == null).length, rk = r => r >= 400 ? 'gem-400' : r >= 20 ? 'coins-20' : 'coin-1', tier = r => r >= 400 ? 3 : r >= 20 ? 2 : 1;
  $('#view').innerHTML = `<section class="game"><div class="ghead">${speedBar()}</div><p class="lead">${t('Open your three free welcome boxes. Rewards are added straight to your real balance.')}</p>
  <div class="bxs">${list.map(b => `<div class="bxc card tilt${b.opened ? ' t' + tier(b.reward) : ''}" data-id="${b.id}"><small>${t('Box {n}', { n: b.slot })}</small><div class="bimg"><div class="rays"></div>${b.opened ? `<div class="prize">${item(rk(b.reward), 112)}</div>` : `<div class="crate">${item('box-closed', 112)}</div>`}</div><b class="rw">${b.opened ? money(b.reward) : t('Unopened')}</b><button class="go full" ${b.opened ? 'disabled' : ''}>${b.opened ? t('Opened') : t('Open')}</button></div>`).join('')}</div>
  <p class="note"><span id="left">${left}</span> ${t('unopened')} · ${t('Odds per box: $4.00 1%, $0.20 45%, $0.01 54%. Expected value $0.1354 per box. The server decides the result before the animation starts.')}</p></section>`; bindSpeed();
  app.querySelectorAll('.bxc button:not(:disabled)').forEach(btn => btn.onclick = async () => {
    const card = btn.closest('.bxc'); btn.disabled = true;
    try {
      const res = await api(`/api/boxes/${card.dataset.id}/open`, 'POST'), T = tier(res.reward), fast = SPEED === 'instant' || noMotion(), img = card.querySelector('.bimg');
      const reveal = () => { card.classList.add('t' + T); img.innerHTML = `<div class="rays on"></div><div class="prize pop3d">${item(rk(res.reward), 112)}</div>`; card.querySelector('.rw').textContent = money(res.reward); btn.textContent = t('Opened');
        res.reward >= 400 ? (sfx.win(true), burst(26)) : res.reward >= 20 ? (sfx.coin(), burst(12)) : sfx.coin(); toast(t('You won {a}', { a: money(res.reward) })); $('#left').textContent = Math.max(0, +$('#left').textContent - 1); refresh(); };
      if (fast) return reveal();
      const crate = card.querySelector('.crate'); crate.classList.add('wobble'); card.classList.add('charging'); sfx.thud(); setTimeout(sfx.thud, sp(300)); setTimeout(sfx.thud, sp(600));
      setTimeout(() => { card.classList.remove('charging'); crate.classList.remove('wobble'); crate.classList.add('blast'); sfx.boom && sfx.pop(2); }, sp(900)); setTimeout(reveal, sp(1150));
    } catch (e) { toast(e.message, true); btn.disabled = false; }
  });
}
