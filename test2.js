process.env.DB_FILE = '/tmp/casa-t2-' + Date.now() + '.db';
const assert = require('assert'), crypto = require('crypto');
const { app, G, stream } = require('./server'), { db, tx, reconcile } = require('./db');
let ok = 0; const t = (n, c) => { assert(c, 'FAILED: ' + n); ok++; console.log('ok -', n); };
// 1) Monte Carlo RTP of every instant game against the published 98%, using the real provably-fair stream
const ITM = [], CS = []; // cases are checked analytically in test.js math; here the stat games
const trials = { limbo: [200000, { target: 2 }], crash: [200000, { target: 3 }], flip: [200000, { pick: 'heads' }], wheel: [200000, {}], slots: [400000, {}],
  plinko: [200000, { risk: 'med' }], keno: [200000, { picks: [1, 2, 3] }], sweet: [300000, {}], rush: [300000, {}], baccarat: [200000, { side: 'banker' }] };
const W = 100000; // $1000 wager so flooring to cents is negligible
for (const [g, [n, p]] of Object.entries(trials)) {
  let paid = 0; for (let i = 0; i < n; i++) paid += G[g](stream(crypto.randomBytes(16).toString('hex'), 'c', i), .98, p, W).payout;
  const rtp = paid / (n * W); t(`${g} RTP ${(rtp * 100).toFixed(2)}% (target 98%)`, Math.abs(rtp - .98) < (g === 'slots' || g === 'plinko' || g === 'sweet' || g === 'rush' ? .035 : g === 'keno' ? .03 : .02));
}
// keno: every risk level pays back EXACTLY the RTP for every pick count (analytic check), and high risk is spikier than low
const { kenoMult, C } = require('./server');
for (const risk of ['low', 'med', 'high']) { let worst = 0; for (let n = 1; n <= 10; n++) { let ev = 0; for (let h = 0; h <= n; h++) ev += C(n, h) * C(40 - n, 10 - h) / C(40, 10) * kenoMult(n, h, .98, risk); worst = Math.max(worst, Math.abs(ev - .98)); } t(`keno ${risk}: exact RTP for all 10 pick counts (worst error ${worst.toExponential(1)})`, worst < 1e-9); }
t('keno high risk pays far more at the top than low risk', kenoMult(5, 5, .98, 'high') > kenoMult(5, 5, .98, 'low') * 1.5 && kenoMult(5, 2, .98, 'low') > 0 && kenoMult(5, 2, .98, 'high') === 0);
const srv = app.listen(0), base = 'http://localhost:' + srv.address().port;
const client = () => { let ck = ''; return async (p, m = 'GET', b) => { const r = await fetch(base + p, { method: m, headers: { 'content-type': 'application/json', cookie: ck }, body: b ? JSON.stringify(b) : undefined }); const sc = r.headers.get('set-cookie'); if (sc) ck = sc.split(';')[0]; return { s: r.status, j: await r.json().catch(() => ({})) }; }; };
(async () => {
  const argon2 = require('argon2'); const U = client();
  db.prepare("INSERT INTO users(username,email,pass_hash,email_verified,created) VALUES('zed','zed@x.com',?,1,?)").run(await argon2.hash('Sup3rSecretPw'), Date.now());
  db.prepare("INSERT INTO wallets(user_id,wid) VALUES(1,'W-T')").run(); tx(1, 'cash', 5000000, 'admin_credit', { reason: 'test' });
  let r = await U('/api/auth/login', 'POST', { identifier: 'zed', password: 'Sup3rSecretPw' }); t('login', r.s === 200);
  const bal = async () => (await U('/api/me')).j.wallet.cash;
  for (const [g, p] of [['limbo', { target: 2 }], ['crash', { target: 1.5 }], ['flip', { pick: 'tails' }], ['wheel', {}], ['slots', {}], ['plinko', { risk: 'high' }], ['keno', { picks: '3,7,11' }], ['baccarat', { side: 'player' }]]) {
    const b0 = await bal(); r = await U('/api/games/' + g, 'POST', { wager: '1.00', ...p }); const b1 = await bal();
    t(`${g} plays and settles through the wallet`, r.s === 200 && b1 === b0 - 100 + r.j.payout);
  }
  const cases = (await U('/api/cases')).j; t('5 cases with derived prices', cases.length === 5 && cases[0].price > 0);
  const b0 = await bal(); r = await U('/api/games/cases', 'POST', { case: 0 }); t('case opens, pays item value', r.s === 200 && (await bal()) === b0 - cases[0].price + r.j.payout);
  r = await U('/api/games/keno', 'POST', { wager: '1.00', picks: '1,1' }); t('invalid keno picks rejected', r.s === 400);
  r = await U('/api/games/limbo', 'POST', { wager: '99999999', target: 2 }); t('cannot wager more than balance', r.s === 400);
  // mines
  r = await U('/api/games/mines/start', 'POST', { wager: '1.00', mines: 3 }); t('mines starts, positions hidden', r.s === 200 && !r.j.minePositions);
  r = await U('/api/games/mines/start', 'POST', { wager: '1.00', mines: 3 }); t('only one live mines game at a time', r.s === 409);
  const st = JSON.parse(db.prepare("SELECT state FROM live WHERE game='mines'").get().state), safe = [...Array(25).keys()].filter(i => !st.mines.includes(i));
  r = await U('/api/games/mines/cashout', 'POST'); t('cannot cash out before revealing', r.s === 400);
  r = await U('/api/games/mines/reveal', 'POST', { tile: safe[0] }); t('safe tile raises multiplier', r.j.mult > 1 && !r.j.done);
  r = await U('/api/games/mines/reveal', 'POST', { tile: safe[0] }); t('same tile cannot be revealed twice', r.s === 400);
  const b2 = await bal(); r = await U('/api/games/mines/cashout', 'POST'); t('cash out pays wager x multiplier', r.j.payout === Math.floor(100 * (.98 * 25 / 22)) && (await bal()) === b2 + r.j.payout);
  await U('/api/games/mines/start', 'POST', { wager: '1.00', mines: 5 }); const st2 = JSON.parse(db.prepare("SELECT state FROM live WHERE status='open' AND game='mines'").get().state);
  r = await U('/api/games/mines/reveal', 'POST', { tile: st2.mines[0] }); t('hitting a mine ends the game and reveals the board', r.j.done && r.j.payout === 0 && r.j.minePositions.length === 5);
  // blackjack
  let hands = 0, finished = 0; for (let i = 0; i < 25; i++) { r = await U('/api/games/blackjack/deal', 'POST', { wager: '1.00' }); hands++;
    while (r.j && !r.j.done) r = await U('/api/games/blackjack/' + (r.j.ptotal < 17 ? 'hit' : 'stand'), 'POST'); if (r.j.done) finished++; }
  t('25 blackjack hands play to completion', finished === 25);
  r = await U('/api/games/blackjack/deal', 'POST', { wager: '1.00' }); if (!r.j.done) { const d = await U('/api/games/blackjack/double', 'POST'); t('double takes one card and ends the hand', d.j.done && d.j.player.length === 3); }
  r = await U('/api/games/blackjack/deal', 'POST', { wager: '1.00' }); if (!r.j.done) { const x = await U('/api/games/blackjack/deal', 'POST', { wager: '1.00' }); t('cannot start a second hand while one is open', x.s === 409); await U('/api/games/blackjack/stand', 'POST'); }
  // ---- demo balance: separate from real money in every way that matters ----
  tx(1, 'demo', 100000, 'demo_grant', { ref: 'test' });
  r = await U('/api/rg', 'POST', { wager_limit: '2.00' }); t('daily wager limit set to $2.00 (real money)', r.s === 200);
  const rev = async () => { const A2 = client(); return null; }; // admin stats are checked directly in SQL below
  const realWag = () => db.prepare("SELECT COALESCE(SUM(-amount),0) s FROM ledger WHERE category='game_wager' AND bucket='cash'").get().s;
  const w0 = realWag(); let demoOk = 0; for (let i = 0; i < 6; i++) { r = await U('/api/games/limbo', 'POST', { wager: '5.00', target: 2, bucket: 'demo' }); if (r.s === 200) demoOk++; }
  t('wager limit does NOT apply to demo play (6 x $5 demo bets all accepted)', demoOk === 6);
  t('demo bets are bucket demo in ledger and rounds, real wager total unchanged', realWag() === w0 && db.prepare("SELECT COUNT(*) n FROM rounds WHERE bucket='demo' AND game='limbo'").get().n === 6 && db.prepare("SELECT COUNT(*) n FROM ledger WHERE category='game_wager' AND bucket='demo'").get().n >= 6);
  r = await U('/api/games/limbo', 'POST', { wager: '5.00', target: 2, bucket: 'cash' }); t('wager limit STILL applies to real money', r.s === 403);
  r = await U('/api/games/mines/start', 'POST', { wager: '5.00', mines: 3, bucket: 'demo' }); t('mines can be played with demo too', r.s === 200); await U('/api/games/mines/reveal', 'POST', { tile: 0 }); const lv = db.prepare("SELECT status FROM live WHERE game='mines' ORDER BY id DESC LIMIT 1").get(); if (lv.status === 'open') await U('/api/games/mines/cashout', 'POST');
  t('wallet cash column and demo column both reconcile with the ledger', reconcile().length === 0);
  t('ledger reconciles with wallets after all games', reconcile().length === 0);
  // ---- new in the Render edition (played with demo credits: the real-money daily limit set above is $2) ----
  const dbal = async () => (await U('/api/me')).j.wallet.demo; tx(1, 'demo', 900000, 'demo_grant', { ref: 'render-tests' }); const D = { bucket: 'demo' };
  r = await U('/api/games/sweet', 'POST', { wager: '1.00', ...D }); t('sweet slot plays, returns tumble events', r.s === 200 && r.j.events.main.steps.length >= 1 && r.j.events.main.steps[0].grid.length === 25);
  r = await U('/api/games/rush', 'POST', { wager: '1.00', ...D }); t('rush slot plays', r.s === 200 && Array.isArray(r.j.events.bonus));
  { const b0 = await dbal(); let sum = 0; for (let i = 0; i < 40; i++) { const x = await U('/api/games/' + (i % 2 ? 'sweet' : 'rush'), 'POST', { wager: '1.00', ...D }); sum += x.j.payout - 100; } t('sweet/rush settle through the ledger', (await dbal()) === b0 + sum); }
  { const b0 = await dbal(); r = await U('/api/games/plinko/batch', 'POST', { wager: '1.00', count: 25, risk: 'med', ...D }); const pay = r.j.balls.reduce((a, x) => a + x.payout, 0); t('plinko batch: 25 balls, one request, exact settlement', r.s === 200 && r.j.balls.length === 25 && (await dbal()) === b0 - 2500 + pay);
    t('every ball in a batch has its own nonce', new Set(r.j.balls.map(x => x.nonce)).size === 25); }
  { r = await U('/api/games/plinko/batch', 'POST', { wager: '1.00', count: 500, risk: 'low', ...D }); t('batch is capped at 100 balls', r.s === 200 && r.j.balls.length === 100); }
  { tx(1, 'demo', -(await dbal()), 'demo_reset', { ref: 'x' }); tx(1, 'demo', 100, 'demo_grant', { ref: 'y' }); r = await U('/api/games/plinko/batch', 'POST', { wager: '1.00', count: 100, risk: 'high', ...D });
    t('batch stops cleanly when the balance runs out (keeps the balls already played)', r.s === 200 && r.j.balls.length >= 1 && r.j.balls.length < 100 && !!r.j.stopped); }
  tx(1, 'demo', 100000, 'demo_grant', { ref: 'k' }); r = await U('/api/games/keno', 'POST', { wager: '1.00', picks: '1,2,3', risk: 'high', ...D }); t('keno accepts a risk level', r.s === 200 && r.j.detail.risk === 'high');
  r = await U('/api/games/keno', 'POST', { wager: '1.00', picks: '1,2,3', risk: 'nope', ...D }); t('keno rejects an unknown risk level', r.s === 400);
  r = await U('/api/chat', 'POST', { text: '  hello   world  ' }); t('chat accepts a message', r.s === 200);
  r = await U('/api/chat', 'POST', { text: 'again' }); t('chat is rate limited', r.s === 429);
  r = await U('/api/chat?after=0'); t('chat returns messages, whitespace collapsed', r.s === 200 && r.j.messages[0].text === 'hello world' && r.j.messages[0].user === 'zed');
  r = await fetch(base + '/healthz'); t('health check endpoint', r.status === 200);
  r = await U('/api/game-info'); t('game-info exposes keno risks and both slot paytables', r.j.keno.low[3].length === 4 && r.j.sweet.pay.length === 7 && r.j.rush.sticky === true);
  t('ledger still reconciles after everything', reconcile().length === 0);
  console.log(`\nALL ${ok} CHECKS PASSED`); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
