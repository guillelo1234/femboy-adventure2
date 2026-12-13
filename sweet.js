'use strict';
// Two 5x5 "pay anywhere" candy slots with tumbling wins, multiplier bombs and free spins.
//   sweet: classic tumble slot. Bombs only appear in free spins and are added up on a winning spin.
//   rush : faster and wilder. Bombs also fall in the base game; in free spins their value STAYS and keeps growing.
// Symbols 0-6 pay for 8+ of a kind anywhere on the grid (5x5 = 25 cells), 7 = scatter, >= 100 = bomb (value = cell - 100).
// Every random draw comes from the provably-fair stream passed in as `rf`.
// RAW (the unscaled RTP of the paytable) is measured by simulation: `node sweet.js` prints it. payouts are then scaled by rtp / RAW
// so the admin RTP setting works exactly like in every other game.

const CAP = 5000; // maximum total win, in multiples of the wager
const TIER = c => c >= 15 ? 3 : c >= 12 ? 2 : c >= 10 ? 1 : 0; // 8-9, 10-11, 12-14, 15+
const BOMBS = [[2, 40], [3, 26], [4, 16], [5, 10], [6, 6], [8, 4], [10, 3], [12, 2], [15, 1.5], [20, 1], [25, .6], [50, .2], [100, .05]];
const BTW = BOMBS.reduce((a, b) => a + b[1], 0);

const CFG = {
  sweet: {
    w: [22, 20, 18, 15, 12, 9, 6], scatter: 1.5, bomb: 0, bombFs: 1.7, scNeed: 3, fsStart: 8, fsExtra: 2, retrig: 5, sticky: false,
    pay: [[.9, 2.2, 5.5, 22], [1.1, 2.8, 7.5, 28], [1.8, 4.4, 11, 44], [2.8, 6.6, 16, 66], [4.4, 11, 27, 110], [8, 22, 55, 220], [16, 44, 135, 550]],
    raw: .9764
  },
  rush: {
    w: [24, 21, 18, 14, 11, 8, 5], scatter: 1.3, bomb: .8, bombFs: 2.2, scNeed: 3, fsStart: 10, fsExtra: 2, retrig: 5, sticky: true,
    pay: [[.3, .8, 2, 8], [.4, 1, 3, 11], [.65, 1.6, 4.2, 17], [1, 2.5, 6.5, 26], [1.8, 4.6, 12, 46], [3.6, 9, 23, 92], [8, 20, 65, 260]],
    raw: 1.0203
  }
};

const drawBomb = rf => { let r = rf() * BTW, s = 0; for (const [v, w] of BOMBS) { s += w; if (r < s) return 100 + v; } return 102; };
function draw(rf, cfg, fs) {
  const bw = fs ? cfg.bombFs : cfg.bomb, tw = cfg.w.reduce((a, b) => a + b, 0) + cfg.scatter + bw; let r = rf() * tw, s = 0;
  for (let i = 0; i < 7; i++) { s += cfg.w[i]; if (r < s) return i; }
  s += cfg.scatter; if (r < s) return 7;
  return drawBomb(rf);
}

// One spin: fill the grid, then keep removing winning symbols and dropping new ones until nothing wins.
// `scale` converts raw paytable values into the live RTP. `carry` is the sticky multiplier (rush free spins).
function spin(rf, cfg, fs, scale, carry) {
  let grid = Array.from({ length: 25 }, () => draw(rf, cfg, fs)); const scat = grid.filter(c => c === 7).length, steps = []; let base = 0;
  for (let it = 0; it < 40; it++) {
    const cnt = new Array(7).fill(0); grid.forEach(c => { if (c < 7) cnt[c]++; });
    const wins = []; for (let s = 0; s < 7; s++) if (cnt[s] >= 8) wins.push({ sym: s, count: cnt[s], pay: cfg.pay[s][TIER(cnt[s])] * scale });
    steps.push({ grid: grid.slice(), wins });
    if (!wins.length) break;
    base += wins.reduce((a, x) => a + x.pay, 0);
    const gone = new Set(wins.map(x => x.sym)), next = new Array(25), fresh = [];
    for (let c = 0; c < 5; c++) { // gravity, column by column; new symbols are drawn top to bottom
      const keep = []; for (let r = 0; r < 5; r++) { const v = grid[r * 5 + c]; if (!(v < 7 && gone.has(v))) keep.push(v); }
      const miss = 5 - keep.length; for (let r = 0; r < 5; r++) { next[r * 5 + c] = r < miss ? draw(rf, cfg, fs) : keep[r - miss]; if (r < miss) fresh.push(r * 5 + c); }
      if (miss) for (let r = miss; r < 5; r++) if (next[r * 5 + c] !== grid[r * 5 + c]) fresh.push(r * 5 + c);
    }
    steps[steps.length - 1].fresh = fresh; grid = next;
  }
  const bsum = grid.reduce((a, c) => a + (c >= 100 ? c - 100 : 0), 0);
  let mult = 1, sticky = carry;
  if (cfg.sticky && fs) { sticky = carry + bsum; mult = Math.max(1, sticky); } else mult = bsum || 1;
  const win = base > 0 ? base * mult : 0;
  return { win, base, bsum, mult, sticky, scat, steps };
}

// A whole round: the base spin plus any free spins it triggers. The caller sets rtp (e.g. .98).
function play(rf, name, rtp) {
  const cfg = CFG[name], scale = rtp / cfg.raw; let total = 0;
  const main = spin(rf, cfg, false, scale, 0); total += main.win;
  let left = main.scat >= cfg.scNeed ? cfg.fsStart + cfg.fsExtra * (main.scat - cfg.scNeed) : 0, count = 0, sticky = 0; const bonus = [];
  while (left > 0 && count < 60 && total < CAP) {
    left--; count++; const r = spin(rf, cfg, true, scale, sticky); sticky = r.sticky; total += r.win; if (r.scat >= cfg.scNeed) left += cfg.retrig; bonus.push(r);
  }
  total = Math.min(total, CAP);
  return { mult: total, main, bonus, fsCount: count, capped: total >= CAP };
}
const info = (name, rtp) => { const c = CFG[name], k = rtp / c.raw; return { pay: c.pay.map(r => r.map(v => +(v * k).toFixed(2))), scNeed: c.scNeed, fsStart: c.fsStart, retrig: c.retrig, sticky: c.sticky, cap: CAP }; };
module.exports = { play, info, CFG, CAP };

if (require.main === module) { // node sweet.js [spins]  -> prints raw RTP, hit rate, free-spin frequency, biggest win
  const N = +process.argv[2] || 400000;
  for (const name of Object.keys(CFG)) {
    let paid = 0, sq = 0, hit = 0, fs = 0, max = 0, capd = 0, t0 = Date.now(); const rf = Math.random;
    for (let i = 0; i < N; i++) { const r = play(rf, name, 1); paid += r.mult; sq += r.mult * r.mult; if (r.mult > 0) hit++; if (r.fsCount) fs++; if (r.mult > max) max = r.mult; if (r.capped) capd++; }
    const mean = paid / N, sd = Math.sqrt(sq / N - mean * mean);
    console.log(`${name}: rawRTP=${mean.toFixed(4)} (+-${(sd / Math.sqrt(N)).toFixed(4)}) hit=${(hit / N * 100).toFixed(1)}% bonus=1/${fs ? Math.round(N / fs) : '-'} sd=${sd.toFixed(1)} max=${max.toFixed(0)}x capped=${capd} ${((Date.now() - t0) / N * 1000).toFixed(0)}us/spin`);
  }
}
