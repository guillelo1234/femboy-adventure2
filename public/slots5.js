// ===================== Sweet Cascade and Sweet Rush: 5x5 pay-anywhere candy slots with tumbling wins, multiplier bombs and free spins =====================
// The server plays the whole round (base spin + all free spins) and sends every grid; this file only replays it as an animation.
const SWC = [['#c6f56a', '#3f9e1c'], ['#8fd3ff', '#1f6fd0'], ['#d9a6ff', '#7a2fc9'], ['#ffc46a', '#e8780c'], ['#ff8aa0', '#d01e4a'], ['#ffe27a', '#f0a010'], ['#ff9bd6', '#7a1fd0']];
function swDefs() {
  if ($('#swdefs')) return; const d = document.createElement('div'); d.id = 'swdefs'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0"><defs>${SWC.map(([a, b], i) => `<radialGradient id="swg${i}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('')}
    <radialGradient id="swgs" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff6b8"/><stop offset=".6" stop-color="#ffc83a"/><stop offset="1" stop-color="#c47a08"/></radialGradient>
    <radialGradient id="swgb" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ff7ad0"/><stop offset="1" stop-color="#8a1fd6"/></radialGradient></defs></svg>`; document.body.appendChild(d);
}
const GL = '<ellipse cx="22" cy="19" rx="9" ry="5" fill="#fff" opacity=".6" transform="rotate(-35 22 19)"/>';
function swSym(c, s = 56) {
  const sv = b => `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true"><ellipse cx="32" cy="58" rx="18" ry="3.2" fill="#000" opacity=".25"/>${b}</svg>`;
  if (c >= 100) return sv(`<circle cx="32" cy="30" r="25" fill="url(#swgb)"/><circle cx="32" cy="30" r="25" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>${GL}<text x="32" y="38" text-anchor="middle" font-size="${c - 100 >= 100 ? 17 : 21}" font-weight="900" fill="#fff" stroke="#6a0fa8" stroke-width="3" paint-order="stroke" font-family="system-ui,sans-serif">×${c - 100}</text>`);
  if (c === 7) return sv(`<circle cx="32" cy="30" r="25" fill="url(#swgs)"/><circle cx="32" cy="30" r="25" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.5"/><path d="M32 12 C48 14 50 34 36 38 C26 40 22 30 30 26 C36 24 38 30 33 31" stroke="#e0187a" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M32 12 C16 14 14 34 28 38" stroke="#7a1fd0" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".85"/>${GL}`);
  const f = `url(#swg${c})`;
  return sv([
    `<rect x="9" y="8" width="46" height="46" rx="13" fill="${f}"/><rect x="9" y="8" width="46" height="46" rx="13" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>${GL}`,
    `<path d="M32 6 C44 18 54 30 54 40 C54 50 44 56 32 56 C20 56 10 50 10 40 C10 30 20 18 32 6Z" fill="${f}"/><path d="M32 6 C44 18 54 30 54 40 C54 50 44 56 32 56 C20 56 10 50 10 40 C10 30 20 18 32 6Z" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>${GL}`,
    `<ellipse cx="32" cy="32" rx="24" ry="20" fill="${f}"/><ellipse cx="32" cy="32" rx="24" ry="20" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/><path d="M16 22 Q32 34 48 22 M14 34 Q32 46 50 34" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>${GL}`,
    `<circle cx="32" cy="32" r="25" fill="${f}"/><circle cx="32" cy="32" r="25" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><path d="M32 8 V56 M8 32 H56 M15 15 L49 49 M49 15 L15 49" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>${GL}`,
    `<path d="M32 56 C8 40 6 22 18 14 C25 10 30 14 32 19 C34 14 39 10 46 14 C58 22 56 40 32 56Z" fill="${f}"/><path d="M32 56 C8 40 6 22 18 14 C25 10 30 14 32 19 C34 14 39 10 46 14 C58 22 56 40 32 56Z" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>${GL}`,
    `<path d="M32 5 L39 22 L58 24 L44 37 L48 56 L32 46 L16 56 L20 37 L6 24 L25 22Z" fill="${f}" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linejoin="round"/>${GL}`,
    `<circle cx="32" cy="30" r="25" fill="${f}"/><path d="M32 30 m0 -21 a21 21 0 0 1 0 42 a15 15 0 0 1 0 -30 a9 9 0 0 1 0 18 a3 3 0 0 1 0 -6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/><circle cx="32" cy="30" r="25" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>${GL}`
  ][c]);
}
const SWNAME = { sweet: 'Sweet Cascade', rush: 'Sweet Rush' };

async function sweetGame(name) {
  swDefs(); const gi = await api('/api/game-info'), info = gi[name]; let running = false, stop = false, tot = { n: 0, w: 0, p: 0 };
  const cell = i => `<div class="sc" id="c${i}"></div>`;
  $('#view').innerHTML = gshell(SWNAME[name], { head: speedBar(),
    stage: `<div class="sw sw-${name}"><div class="swbar"><div class="swi"><small>${t('Free spins')}</small><b id="swfs">-</b></div><div class="swi"><small>${t('Multiplier')}</small><b id="swmu">-</b></div><div class="swi"><small>${t('Win')}</small><b id="swwin">$0.00</b></div></div>
      <div class="swgrid" id="swg">${Array.from({ length: 25 }, (_, i) => cell(i)).join('')}<div class="swban" id="swban" hidden></div></div><div class="out sm" id="gout">&nbsp;</div><div class="sub" id="gsub">&nbsp;</div><div class="sub" id="atot"></div></div>`,
    panel: `${wagerField()}${field('rounds', 'Auto spins (1 to 100)', '1', 'type="number" min="1" max="100"')}<button class="go full" id="pgo">${t('Spin')}</button><div class="sub" id="msg"></div>`,
    note: t(name === 'sweet' ? '8 or more matching candies anywhere pay, then they vanish and new ones tumble in. 3 lollipops start 8 free spins, where multiplier bombs appear and add up on every winning spin. Max win {x}×.' : '8 or more matching candies anywhere pay, then they vanish and new ones tumble in. Multiplier bombs can land in every spin; in free spins (3 lollipops = 10 spins) they STAY and the multiplier keeps growing. Max win {x}×.', { x: info.cap.toLocaleString('en-US') }) });
  bindSpeed();
  const tiers = ['8-9', '10-11', '12-14', '15+'];
  $('#view').querySelector('.game').insertAdjacentHTML('beforeend', `<div class="card swpay"><h3>${t('Paytable')}</h3><p class="sub">${t('Prize for matching symbols anywhere, as a multiple of your bet')}</p><div class="swrows">${info.pay.map((row, s) => `<div class="swrow"><span>${swSym(s, 34)}</span>${row.map((v, k) => `<i><small>${tiers[k]}</small>${v}×</i>`).join('')}</div>`).reverse().join('')}</div></div>`);
  const grid = i => $('#c' + i); let shownGrid = Array(25).fill(-1);
  const setCell = (i, c, drop, delay) => { const el = grid(i); if (!el) return; el.className = 'sc'; el.innerHTML = c < 0 ? '' : swSym(c, 54); if (c >= 100) el.classList.add('bomb'); if (c === 7) el.classList.add('scat'); if (drop && SPEED !== 'instant' && !noMotion()) { el.style.animationDelay = delay + 'ms'; el.classList.add('fall'); } else el.style.animationDelay = ''; };
  const paintGrid = (g, fresh) => { for (let i = 0; i < 25; i++) { const isFresh = !fresh || fresh.includes(i); if (isFresh || shownGrid[i] !== g[i]) setCell(i, g[i], isFresh, (i % 5) * 45 + Math.floor(i / 5) * 25 * (fresh ? 0 : 1)); } shownGrid = g.slice(); };
  const ban = async (txt, ms = 1300) => { const b = $('#swban'); if (!b) return; if (SPEED === 'instant') return; b.textContent = txt; b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); await sleepSp(ms); if (b) b.hidden = true; };
  const setV = (id, v) => { const e = $(id); e && (e.textContent = v); };
  async function replay(sp, run, label) { // one spin (a base spin or one free spin): show each step, pop the winners, drop new candies, then apply bombs
    let running$ = run.total;
    for (let i = 0; i < sp.steps.length; i++) { const st = sp.steps[i]; if (!$('#swg')) return run; paintGrid(st.grid, i ? sp.steps[i - 1].fresh : null); await sleepSp(i ? 520 : 650);
      if (!st.wins.length) break; const syms = new Set(st.wins.map(w => w.sym)), pay = st.wins.reduce((a, w) => a + w.pay, 0);
      st.grid.forEach((c, k) => { if (c < 7 && syms.has(c)) grid(k) && grid(k).classList.add('hit'); }); sfx.cascade(i); running$ += pay; setV('#swwin', money(running$)); await sleepSp(750);
      st.grid.forEach((c, k) => { if (c < 7 && syms.has(c)) grid(k) && (grid(k).classList.remove('hit'), grid(k).classList.add('pop')); }); await sleepSp(300); }
    const mult = name === 'rush' && run.fs ? run.mult : sp.bsum;
    if (sp.bsum > 0 && sp.base > 0) { shownGrid.forEach((c, k) => { c >= 100 && grid(k) && grid(k).classList.add('hit'); }); sfx.bomb(); await ban(`×${sp.mult}`, 1000); running$ = run.total + sp.win; setV('#swwin', money(running$)); shownGrid.forEach((c, k) => { c >= 100 && grid(k) && grid(k).classList.remove('hit'); }); }
    else if (sp.win) running$ = run.total + sp.win;
    run.total = running$; return run; }
  async function round(body) {
    const r = await api('/api/games/' + name, 'POST', body); if (!$('#swg')) return r; const ev = r.events; let run = { total: 0, fs: false, mult: 0 }; setV('#swwin', '$0.00'); setV('#swfs', '-'); setV('#swmu', '-'); shownGrid = Array(25).fill(-1);
    if (SPEED === 'instant') { const last = ev.bonus.length ? ev.bonus[ev.bonus.length - 1] : ev.main, sts = last.steps; paintGrid(sts[sts.length - 1].grid, null); setV('#swfs', ev.fs ? `${ev.fs}` : '-'); }
    else { run = await replay(ev.main, run);
      if (ev.bonus.length) { await ban(t('FREE SPINS!'), 1500); run.fs = true; let sticky = 0;
        for (let i = 0; i < ev.bonus.length; i++) { const b = ev.bonus[i]; setV('#swfs', `${i + 1} / ${ev.bonus.length}`); if (name === 'rush') { sticky += b.bsum; setV('#swmu', '×' + Math.max(1, sticky)); run.mult = Math.max(1, sticky); } else setV('#swmu', b.bsum ? '×' + b.bsum : '-'); run = await replay(b, run); await sleepSp(450); if (!$('#swg')) return r; } setV('#swfs', t('Done')); } }
    setV('#swwin', money(r.payout)); const o = $('#gout'); if (o) { o.textContent = r.payout ? money(r.payout) : t('No win'); o.style.color = r.payout ? 'var(--win)' : 'var(--lose)'; flashEl(o, r.payout > 0); }
    const g = $('#gsub'); g && (g.textContent = ev.capped ? t('Max win reached!') : ev.fs ? t('{n} free spins played', { n: ev.fs }) : '\u00a0'); return r; }
  paintGrid(Array.from({ length: 25 }, (_, i) => (i * 3 + 1) % 7), null);
  bind('#f', async d => {
    if (running) { stop = true; return; }
    const { rounds, ...body } = d, n = clamp(rounds, 1, 100); running = true; stop = false; tot = { n: 0, w: 0, p: 0 }; const btn = $('#pgo'); if (n > 1) btn.textContent = t('Stop'); else btn.disabled = true;
    try { for (let i = 0; i < n && !stop; i++) { const r = await round(body); if (!$('#pgo')) return; $('#msg').textContent = resultLine(r); r.payout ? sfx.win(r.payout >= r.wager * 10) : sfx.lose(); if (r.payout >= r.wager * 10) burst(r.payout >= r.wager * 50 ? 28 : 16);
      tot.n++; tot.w += r.wager; tot.p += r.payout; if (n > 1) $('#atot').textContent = t('Round {i}/{n} · bet {w} · won {p} · net {x}', { i: tot.n, n, w: money(tot.w), p: money(tot.p), x: money(tot.p - tot.w) }); refresh(); if (i < n - 1) await sleepSp(500); } }
    finally { running = false; const b = $('#pgo'); b && (b.textContent = t('Spin'), b.disabled = false); refresh(); }
  });
}
const sweet = () => sweetGame('sweet'), rush = () => sweetGame('rush');
