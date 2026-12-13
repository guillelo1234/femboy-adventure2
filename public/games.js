// ===================== shared helpers =====================
let MUTE = false, AC, lastSnd = 0; try { MUTE = localStorage.getItem('fa_mute') === '1'; } catch (e) {}
function snd(f, d) { if (MUTE) return; const n = performance.now(); if (n - lastSnd < 35) return; lastSnd = n; try { AC = AC || new AudioContext(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.value = .05; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (e) {} }
const SPEEDS = { normal: 1, turbo: .3, instant: 0 };
let SPEED = 'normal'; try { SPEED = localStorage.getItem('fa_speed') || 'normal'; } catch (e) {} if (!(SPEED in SPEEDS)) SPEED = 'normal';
const sp = ms => ms * SPEEDS[SPEED];
const sleepSp = ms => SPEED === 'instant' ? Promise.resolve() : new Promise(r => setTimeout(r, sp(ms)));
const speedBar = () => `<div class="speed" role="group" aria-label="${esc(t('Speed'))}">${[['normal', 'Normal'], ['turbo', 'Turbo'], ['instant', 'Instant']].map(([k, l]) => `<button type="button" class="${k === SPEED ? 'on' : ''}" data-sp="${k}">${t(l)}</button>`).join('')}</div>`;
function bindSpeed() { app.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { SPEED = b.dataset.sp; try { localStorage.setItem('fa_speed', SPEED); } catch (e) {} app.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b)); }); }
const cents = v => { const n = Math.round(parseFloat(v) * 100); return Number.isFinite(n) ? n : 0; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, Math.floor(+v) || a));
const qbRow = () => `<div class="qb">${[['min', 'Min'], ['half', '½'], ['dbl', '2×'], ['max', 'Max']].map(([k, l]) => `<button type="button" data-q="${k}">${t(l)}</button>`).join('')}</div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (b) { const f = b.closest('form'), inp = f && f.querySelector('[name=wager]'); if (!inp) return;
    const cur = cents(inp.value) || 100, bk = (f.querySelector('[name=bucket]') || {}).value || 'cash', bal = me ? me.wallet[bk] : 0;
    let v = { min: 1, half: Math.floor(cur / 2), dbl: cur * 2, max: bal }[b.dataset.q]; v = Math.max(1, Math.min(v, Math.max(bal, 1)));
    inp.value = (v / 100).toFixed(2); inp.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const s = e.target.closest('.segc button'); if (s) { const box = s.parentElement, inp = box.parentElement.querySelector(`input[name="${box.dataset.seg}"]`); box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === s)); if (inp) { inp.value = s.dataset.v; inp.dispatchEvent(new Event('input', { bubbles: true })); } }
});
const wagerField = (label = 'Bet amount', val = '1.00') => `<div class="fld"><label>${t(label)}<span class="inp"><i>$</i><input name="wager" value="${val}" inputmode="decimal" autocomplete="off" required></span></label>${qbRow()}</div><input type="hidden" name="bucket" value="${MODE}">`;
const field = (name, label, val, attrs = '') => `<div class="fld"><label>${t(label)}<span class="inp"><input name="${name}" value="${val}" autocomplete="off" ${attrs}></span></label></div>`;
const segField = (name, label, opts, val) => `<div class="fld"><label>${t(label)}</label><div class="segc" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === val ? 'on' : ''}">${t(l)}</button>`).join('')}</div><input type="hidden" name="${name}" value="${val}"></div>`;
const stat = (l, id, v = '') => `<div class="stat"><span>${t(l)}</span><b id="${id}">${v}</b></div>`;
const gshell = (title, { stage, panel, note = '', head = '' }) => `<section class="game"><div class="ghead"><h2>${t(title)}</h2>${head}</div><div class="gbody"><div class="stage card">${stage}</div><form class="panel card" id="f" autocomplete="off">${panel}</form></div>${note ? `<p class="note">${note}</p>` : ''}</section>`;
const itemUrl = k => ITEMS[k] || `/items/${k}.svg`;
const item = (k, s = 56) => `<img class="item" src="${itemUrl(k)}" width="${s}" height="${s}" alt="" loading="lazy">`;
function burst(n = 14) { if (SPEED === 'instant' || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const host = document.createElement('div'), cols = ['#5ccf9f', '#d9b55f', '#6d8fb3', '#e4707b']; host.className = 'burst';
  for (let i = 0; i < n; i++) { const p = document.createElement('span'), a = Math.random() * 6.283, d = 90 + Math.random() * 170; p.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 60}px;background:${cols[i % cols.length]}`; host.appendChild(p); }
  document.body.appendChild(host); setTimeout(() => host.remove(), 1300); }
const flashEl = (el, win) => { if (!el) return; el.classList.remove('fw', 'fl'); void el.offsetWidth; el.classList.add(win ? 'fw' : 'fl'); };
const chips = (arr, f) => arr.map(x => `<span class="chip ${x.w ? 'w' : 'l'}">${f(x.v)}</span>`).join('');
const resultLine = r => `${r.payout ? t('Won {a}', { a: money(r.payout) }) : t('No win')} · ${t('bet {a}', { a: money(r.wager) })} · ${t('nonce')} ${r.nonce}`;

// ===================== simple games: limbo, crash, flip, wheel, slots, baccarat =====================
const RK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const WCOL = v => v === 0 ? '#202932' : v >= 5 ? '#e4707b' : v >= 3 ? '#d9b55f' : v >= 2 ? '#9cc97a' : v >= 1.6 ? '#7aa6a0' : '#6d8fb3';
const hand = (cards, total) => `<div class="hand">${cards.map(c => `<span class="pcard">${RK[c]}</span>`).join('')}${total != null ? `<em>${total}</em>` : ''}</div>`;
async function play(g) {
  const gi = g === 'wheel' ? await api('/api/game-info') : null;
  const lim = crash => ({ speed: true, auto: true,
    stage: `<div class="out" id="gout">1.00×</div><div class="sub" id="gsub">&nbsp;</div><div class="chips" id="rec"></div><div class="sub" id="atot"></div>`,
    fields: field('target', crash ? 'Auto cash out at' : 'Target multiplier', '2.00', 'inputmode="decimal"'),
    note: t(crash ? 'The server draws the crash point and you win if it passes your cash-out multiplier.' : 'You win if the result reaches your target.'),
    rec: [],
    pre: r => new Promise(res => { if (SPEED === 'instant') return res(); const o = $('#gout'), turbo = SPEED === 'turbo', end = r.detail.result; let x = 1; const iv = setInterval(() => { if (!o) { clearInterval(iv); return res(); } x = Math.min(end, turbo ? x * 1.4 + .3 : x * 1.08 + .02); o.textContent = x.toFixed(2) + '×'; if (x >= end) { clearInterval(iv); res(); } }, turbo ? 16 : 30); }),
    show(r, c) { const o = $('#gout'); o.textContent = r.detail.result.toFixed(2) + '×'; o.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(o, r.payout > 0); $('#gsub').textContent = t(crash ? 'Cash out target {x}×' : 'Target {x}×', { x: r.detail.target });
      c.rec.unshift({ v: r.detail.result, w: r.payout > 0 }); c.rec.length = Math.min(c.rec.length, 14); $('#rec').innerHTML = chips(c.rec, v => v.toFixed(2) + '×'); } });
  const CFG = {
    limbo: () => lim(false), crash: () => lim(true),
    wheel: () => { const R = 98, seg = gi.wheel.map((v, i) => { const a0 = (i * 18 - 90) * Math.PI / 180, a1 = ((i + 1) * 18 - 90) * Math.PI / 180, am = (i * 18 + 9 - 90) * Math.PI / 180;
        return `<path d="M0 0 L${(R * Math.cos(a0)).toFixed(2)} ${(R * Math.sin(a0)).toFixed(2)} A${R} ${R} 0 0 1 ${(R * Math.cos(a1)).toFixed(2)} ${(R * Math.sin(a1)).toFixed(2)}Z" fill="${WCOL(v)}" stroke="#12171d" stroke-width="1.5"/><text x="${(78 * Math.cos(am)).toFixed(1)}" y="${(78 * Math.sin(am)).toFixed(1)}" transform="rotate(${i * 18 + 9} ${(78 * Math.cos(am)).toFixed(1)} ${(78 * Math.sin(am)).toFixed(1)})" text-anchor="middle" dominant-baseline="middle" font-size="8.5" font-weight="700" fill="${v ? '#0c1116' : '#5f6d7b'}">${v ? v + '×' : '0'}</text>`; }).join('');
      return { speed: true, rot: 0, stage: `<div class="wheelwrap"><svg viewBox="-104 -112 208 216" class="wheelsvg"><g id="wh">${seg}</g><circle r="14" fill="#12171d" stroke="#2f3b47" stroke-width="2"/><path d="M-8 -108 L8 -108 L0 -94Z" fill="var(--accent)"/></svg></div><div class="out sm" id="gout">&nbsp;</div><div class="sub" id="gsub">&nbsp;</div>`, fields: '', note: t('20 equal segments.'),
        pre(r, c) { return new Promise(res => { const el = $('#wh'), s = r.detail.segment; const target = c.rot - (c.rot % 360) + (SPEED === 'instant' ? 0 : 1440) + (360 - (s * 18 + 9)); c.rot = target; el.style.transition = SPEED === 'instant' ? 'none' : `transform ${sp(2200)}ms cubic-bezier(.15,.7,.2,1)`; el.style.transform = `rotate(${target}deg)`; setTimeout(res, sp(2200)); }); },
        show(r) { const o = $('#gout'); o.textContent = r.detail.mult.toFixed(2) + '×'; o.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(o, r.payout > 0); } }; },
    slots: () => ({ speed: true, stage: `<div class="reels">${[0, 1, 2].map(i => `<div class="reel" id="rl${i}">${sym(3, 56)}</div>`).join('')}</div><div class="out sm" id="gout">&nbsp;</div><div class="sub" id="gsub">&nbsp;</div>`, fields: '', note: t('Three of a kind pays; two cherries pay too.'),
      pre(r) { return new Promise(res => { if (SPEED === 'instant') { r.detail.reels.forEach((s, i) => $('#rl' + i).innerHTML = sym(s, 56)); return res(); } let done = 0; [0, 1, 2].forEach(i => { const el = $('#rl' + i); el.classList.add('spin'); const iv = setInterval(() => { if (!document.body.contains(el)) { clearInterval(iv); return; } el.innerHTML = sym(Math.floor(Math.random() * 5), 56); }, 70); setTimeout(() => { clearInterval(iv); el.classList.remove('spin'); el.innerHTML = sym(r.detail.reels[i], 56); snd(300 + i * 90, .08); if (++done === 3) res(); }, sp(500 + i * 380)); }); }); },
      show(r) { const o = $('#gout'); o.textContent = r.detail.mult.toFixed(2) + '×'; o.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(o, r.payout > 0); } }),
    baccarat: () => ({ stage: `<div class="bacc"><div><small>${t('Player')}</small><div id="bp" class="hand"></div></div><div><small>${t('Banker')}</small><div id="bb" class="hand"></div></div></div><div class="out sm" id="gout">&nbsp;</div><div class="sub" id="gsub">&nbsp;</div>`,
      fields: segField('side', 'Bet on', [['player', 'Player'], ['banker', 'Banker'], ['tie', 'Tie']], 'player'), note: t('Ties push player and banker bets.'),
      show(r) { $('#bp').outerHTML = `<div id="bp">${hand(r.detail.player, r.detail.pt)}</div>`; $('#bb').outerHTML = `<div id="bb">${hand(r.detail.banker, r.detail.bt)}</div>`; const o = $('#gout'); o.textContent = t({ player: 'Player wins', banker: 'Banker wins', tie: 'Tie' }[r.detail.outcome]); o.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(o, r.payout > 0); } })
  };
  const c = (EXT[g] || CFG[g])(), title = NAME[g];
  $('#view').innerHTML = gshell(title, { stage: c.stage, panel: `${wagerField()}${c.fields}${c.auto ? field('rounds', 'Auto rounds (1 to 100)', '1', 'type="number" min="1" max="100"') : ''}<button class="go full" id="pgo">${t('Play')}</button><div class="sub" id="msg"></div>`, note: c.note, head: c.speed ? speedBar() : '' });
  if (c.speed) bindSpeed();
  let running = false, stop = false, T;
  bind('#f', async d => {
    if (running) { stop = true; return; }
    const { rounds, ...body } = d, n = c.auto ? clamp(rounds, 1, 100) : 1; running = true; stop = false; T = { n: 0, w: 0, p: 0 }; const btn = $('#pgo'); if (n > 1) btn.textContent = t('Stop');
    try {
      for (let i = 0; i < n && !stop; i++) {
        const r = await api('/api/games/' + g, 'POST', body); if (!$('#pgo')) return;
        if (c.pre) await c.pre(r, c); if (!$('#pgo')) return; c.show(r, c);
        $('#msg').textContent = resultLine(r); snd(r.payout ? 660 : 200, .2);
        if (c.auto) { T.n++; T.w += r.wager; T.p += r.payout; if (n > 1) $('#atot').textContent = t('Round {i}/{n} · bet {w} · won {p} · net {x}', { i: T.n, n, w: money(T.w), p: money(T.p), x: money(T.p - T.w) }); }
        if (r.payout && r.payout >= r.wager * 5) burst();
        if (i < n - 1) await sleepSp(400);
      }
    } finally { running = false; const b = $('#pgo'); b && (b.textContent = t('Play')); refresh(); }
  });
}

// ===================== dice =====================
async function dice() {
  const gi = await api('/api/game-info'), RB = gi.dice_rtp_bp; let running = false, stop = false, T = { n: 0, w: 0, p: 0 }; const recent = [];
  $('#view').innerHTML = gshell('Dice', { head: speedBar(),
    stage: `<div class="out" id="roll" style="color:var(--dim)">0.00</div>
    <div class="dbar"><div class="dtrack"><div class="dfill"><div class="dlose" id="dl"></div><div class="dwin" id="dw"></div></div><div class="dmark" id="dm"><span id="dmv"></span></div></div>
    <input type="range" id="tg" class="dslider" min="2" max="98" step="0.01" value="50" aria-label="${esc(t('Target'))}">
    <div class="dscale"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div></div>
    <div class="chips" id="rec"></div>
    <div class="stats">${stat('Multiplier', 'sm')}${stat('Win chance', 'sc')}${stat('Payout on win', 'sp')}</div>
    <div class="stats">${stat('Rolls', 'tr', '0')}${stat('Wagered', 'tw', '$0.00')}${stat('Net', 'tnn', '$0.00')}</div>`,
    panel: `${segField('dir', 'Direction', [['over', 'Roll over'], ['under', 'Roll under']], 'over')}${wagerField('Bet amount', '0.10')}${field('target', 'Target (2 to 98)', '50', 'type="number" min="2" max="98" step="0.01"')}${field('rolls', 'Auto rolls (1 to 100)', '1', 'type="number" min="1" max="100"')}<button class="go full" id="rollbtn">${t('Roll')}</button><div class="sub" id="res"></div>`,
    note: t('RTP is set by the server (currently {r}%). Each roll uses your server seed hash, client seed and a nonce.', { r: (RB / 100).toFixed(2) }) });
  bindSpeed();
  const f = $('#f'), tg = $('#tg'), tn = f.elements.target, dir = () => f.elements.dir.value === 'over';
  const upd = () => { const over = dir(), t0 = +tg.value, o = over ? 9999 - Math.round(t0 * 100) : Math.round(t0 * 100), w = cents(f.elements.wager.value);
    $('#sm').textContent = (RB / o).toFixed(4) + '×'; $('#sc').textContent = (o / 100).toFixed(2) + '%'; $('#sp').textContent = money(Math.floor(w * RB / o));
    const lose = $('#dl'), win = $('#dw'); if (over) { lose.style.cssText = `left:0;width:${t0}%`; win.style.cssText = `left:${t0}%;width:${100 - t0}%`; } else { win.style.cssText = `left:0;width:${t0}%`; lose.style.cssText = `left:${t0}%;width:${100 - t0}%`; } };
  tg.addEventListener('input', () => { tn.value = tg.value; upd(); });
  f.addEventListener('input', e => { if (e.target === tn) { const v = Math.min(98, Math.max(2, +tn.value || 50)); tg.value = v; } upd(); });
  upd();
  const spin = () => new Promise(res => { if (SPEED === 'instant') return res(); const el = $('#roll'), t0 = performance.now(), dur = sp(480); el.style.color = ''; const iv = setInterval(() => { if (!el.isConnected || performance.now() - t0 >= dur) { clearInterval(iv); res(); } else el.textContent = (Math.random() * 100).toFixed(2); }, 40); });
  const showTot = () => { $('#tr').textContent = T.n; $('#tw').textContent = money(T.w); const n = T.p - T.w; $('#tnn').textContent = money(n); $('#tnn').style.color = n >= 0 ? 'var(--win)' : 'var(--lose)'; };
  bind('#f', async d => {
    if (running) { stop = true; return; }
    const n = clamp(d.rolls, 1, 100), btn = $('#rollbtn'); running = true; stop = false; T = { n: 0, w: 0, p: 0 }; if (n > 1) btn.textContent = t('Stop');
    try {
      for (let i = 0; i < n && !stop; i++) {
        const r = await api('/api/games/dice', 'POST', { wager: d.wager, target: d.target, over: d.dir === 'over', bucket: d.bucket }); if (!$('#roll')) return;
        await spin(); if (!$('#roll')) return;
        const mk = $('#dm'); mk.style.transition = SPEED === 'instant' ? 'none' : SPEED === 'turbo' ? 'left .15s,opacity .1s' : ''; mk.style.left = r.roll + '%'; mk.className = 'dmark show ' + (r.win ? 'w' : 'l'); $('#dmv').textContent = r.roll.toFixed(2);
        const rl = $('#roll'); rl.textContent = r.roll.toFixed(2); rl.style.color = r.win ? 'var(--win)' : 'var(--lose)'; flashEl(rl, r.win);
        recent.unshift({ v: r.roll, w: r.win }); recent.length = Math.min(recent.length, 14); $('#rec').innerHTML = chips(recent, v => v.toFixed(2));
        $('#res').textContent = `${r.win ? t('Won {a}', { a: money(r.payout) }) : t('No win')} · ${t('nonce')} ${r.nonce}`;
        T.n++; T.w += cents(d.wager); T.p += r.payout; showTot(); snd(r.win ? 660 : 200, .2); if (r.win && r.payout >= cents(d.wager) * 5) burst();
        if (i < n - 1) await sleepSp(450);
      }
    } finally { running = false; const b = $('#rollbtn'); b && (b.textContent = t('Roll')); refresh(); }
  });
}

// ===================== keno =====================
async function keno() {
  const gi = await api('/api/game-info'); const sel = new Set(); let drawn = [], risk = 'med';
  $('#view').innerHTML = gshell('Keno', { head: speedBar(),
    stage: `<div class="out sm" id="gout">${t('Pick 1 to 10 numbers')}</div><div class="kgrid">${Array.from({ length: 40 }, (_, i) => `<button type="button" class="kn" data-k="${i + 1}">${i + 1}</button>`).join('')}</div>
    <div class="krow"><button type="button" class="alt" id="kr">${t('Random 5')}</button><button type="button" class="alt" id="kc">${t('Clear')}</button><span class="sub" id="kcount">0 / 10</span></div>
    <h3>${t('Multiplier per hit')}</h3><div class="kpay" id="kpay"></div>`,
    panel: `${segField('risk', 'Risk', [['low', 'Low'], ['med', 'Medium'], ['high', 'Hard']], 'med')}${wagerField()}<button class="go full" id="kgo" disabled>${t('Play')}</button><div class="sub" id="msg"></div>`,
    note: t('10 of 40 numbers are drawn. Low risk pays often but small, Hard pays rarely but big; every level returns the same RTP. The multipliers update with every number you pick. Turbo draws the numbers fast; Instant shows the whole draw at once.') });
  bindSpeed();
  const wg = () => cents($('[name=wager]').value);
  function pay(hl) { const n = sel.size, box = $('#kpay'); $('#kcount').textContent = `${n} / 10`; $('#kgo').disabled = n < 1;
    if (!n) { box.innerHTML = `<span class="sub">${t('Select a number to see what each hit pays.')}</span>`; return; }
    box.innerHTML = gi.keno[risk][n].map((m, h) => `<div class="kc ${m ? '' : 'zero'} ${h === hl ? 'hit' : ''}"><span>${t(h === 1 ? '{n} hit' : '{n} hits', { n: h })}</span><b>${m ? m.toLocaleString('en-US', { minimumFractionDigits: 2 }) + '×' : '0×'}</b><i>${m ? money(Math.floor(wg() * m)) : '-'}</i></div>`).join(''); }
  function paint(reveal) { app.querySelectorAll('.kn').forEach(b => { const k = +b.dataset.k, s = sel.has(k), d = reveal ? reveal.includes(k) : false; b.className = 'kn' + (s ? ' sel' : '') + (d ? (s ? ' hit' : ' miss') : ''); b.innerHTML = d && s ? icon('gem', 18) : k; }); }
  const toggle = k => { if (sel.has(k)) sel.delete(k); else if (sel.size < 10) sel.add(k); else return toast('Maximum 10 numbers', true); drawn = []; const o = $('#gout'); o.style.color = ''; o.textContent = sel.size ? t('{n} selected', { n: sel.size }) : t('Pick 1 to 10 numbers'); paint(); pay(); };
  app.querySelectorAll('.kn').forEach(b => b.onclick = () => toggle(+b.dataset.k));
  $('#kc').onclick = () => { sel.clear(); drawn = []; paint(); pay(); $('#gout').textContent = t('Pick 1 to 10 numbers'); };
  $('#kr').onclick = () => { sel.clear(); while (sel.size < 5) sel.add(1 + Math.floor(Math.random() * 40)); drawn = []; paint(); pay(); $('#gout').textContent = t('{n} selected', { n: 5 }); };
  $('[name=wager]').addEventListener('input', () => pay()); $('#f').addEventListener('input', e => { if (e.target.name === 'risk') { risk = e.target.value; pay(); } }); paint(); pay();
  bind('#f', async d => {
    if (!sel.size) return toast('Pick at least 1 number', true);
    const picks = [...sel].sort((a, b) => a - b).join(','), btn = $('#kgo'); btn.disabled = true;
    try {
      const r = await api('/api/games/keno', 'POST', { wager: d.wager, bucket: d.bucket, picks, risk }); drawn = r.detail.drawn;
      if (SPEED === 'instant') paint(drawn); else { const shown = []; for (const k of drawn) { shown.push(k); paint(shown); sel.has(k) ? sfx.gem() : sfx.tick(k); await sleepSp(110); if (!$('#kgo')) return; } }
      pay(r.detail.hits); const o = $('#gout'); o.textContent = `${t(r.detail.hits === 1 ? '{n} hit' : '{n} hits', { n: r.detail.hits })} · ${r.detail.mult.toFixed(2)}×`; o.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(o, r.payout > 0);
      $('#msg').textContent = resultLine(r); snd(r.payout ? 660 : 200, .2); if (r.detail.mult >= 5) burst(); refresh();
    } finally { const b = $('#kgo'); b && (b.disabled = sel.size < 1); }
  });
}

// ===================== mines =====================
async function mines() {
  let g = await api('/api/games/mines/current'), end = null, busy = false, last = -1, boom = false;
  const free = () => [...Array(25).keys()].filter(i => !g.open.includes(i));
  const reveal = async tile => { const r = await api('/api/games/mines/reveal', 'POST', { tile }); last = tile; if (r.done) { end = r; if (!r.payout) { boom = true; sfx.boom(); } else sfx.win(true); refresh(); } else { g = r; sfx.gem(); } return r; };
  const finishWin = () => { if (end && end.payout) { sfx.win(end.mult >= 3); if (end.mult >= 3) burst(); } };
  const draw = () => {
    const v = end || g;
    const board = `<div class="mgrid">${Array.from({ length: 25 }, (_, i) => { const o = v && v.open.includes(i), m = v && v.minePositions && v.minePositions.includes(i);
      return `<button type="button" class="mt${o ? ' gem' : ''}${m ? ' mine' : ''}${m && i === last && end && !end.payout ? ' boomhit' : ''}${i === last && !end && SPEED !== 'instant' ? ' pop' : ''}" data-i="${i}" ${!g || end || o || busy ? 'disabled' : ''}>${m ? icon('mines', 24) : o ? icon('gem', 24) : ''}</button>`; }).join('')}</div>`;
    const status = v ? `<div class="stats">${stat('Multiplier', 'mm', v.mult.toFixed(2) + '×')}${stat('Mines', 'mn', v.mines)}${stat('Gems', 'mg', v.open.length)}</div>${end ? `<div class="out sm" style="color:${end.payout ? 'var(--win)' : 'var(--lose)'}">${end.payout ? t('Won {a}', { a: money(end.payout) }) : t('Boom')}</div>` : ''}` : `<div class="out sm">${t('Choose your bet and start')}</div>`;
    const panel = !g ? `${wagerField()}${field('mines', 'Mines (1 to 24)', '3', 'type="number" min="1" max="24"')}${field('gems', 'Gems for Quick play', '3', 'type="number" min="1" max="24"')}<button class="go full">${t('Start')}</button><button type="button" class="alt full" id="qp">${t('Quick play')}</button>`
      : `<button type="button" class="go full" id="co" ${end || busy || !g.open.length ? 'disabled' : ''}>${t('Cash out')}</button>${end ? `<button type="button" class="alt full" id="again">${t('New game')}</button>` : `<button type="button" class="alt full" id="rnd" ${busy ? 'disabled' : ''}>${t('Random tile')}</button>`}`;
    $('#view').innerHTML = gshell('Mines', { head: speedBar(), stage: status + board, panel, note: t('Mine positions are fixed on the server when you start and only revealed when the game ends. Quick play starts a game, reveals the gems you choose at random and cashes out for you.') });
    bindSpeed(); if (boom) { boom = false; shake($('.stage')); }
    bind('#f', async d => { g = await api('/api/games/mines/start', 'POST', { wager: d.wager, bucket: d.bucket, mines: +d.mines }); end = null; last = -1; refresh(); draw(); });
    const qp = $('#qp'); qp && (qp.onclick = async () => { try {
      const d = form($('#f')), want = clamp(d.gems, 1, 25 - clamp(d.mines, 1, 24));
      g = await api('/api/games/mines/start', 'POST', { wager: d.wager, bucket: d.bucket, mines: +d.mines }); end = null; last = -1; busy = true; refresh(); draw();
      for (let k = 0; k < want && !end; k++) { const f = free(); await reveal(f[Math.floor(Math.random() * f.length)]); if (!end && SPEED !== 'instant') { draw(); await sleepSp(380); } }
      if (!end) { end = await api('/api/games/mines/cashout', 'POST'); refresh(); } finishWin();
    } catch (e) { toast(e.message, true); } busy = false; draw(); });
    app.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => { try { await reveal(+b.dataset.i); } catch (e) { toast(e.message, true); } draw(); });
    const rn = $('#rnd'); rn && (rn.onclick = async () => { try { const f = free(); await reveal(f[Math.floor(Math.random() * f.length)]); } catch (e) { toast(e.message, true); } draw(); });
    const co = $('#co'); co && (co.onclick = async () => { try { end = await api('/api/games/mines/cashout', 'POST'); finishWin(); refresh(); } catch (e) { toast(e.message, true); } draw(); });
    const ag = $('#again'); ag && (ag.onclick = () => { g = null; end = null; last = -1; draw(); });
  };
  draw();
}

