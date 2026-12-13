# Femboy Adventure (Render free edition)

Play-money / admin-credit casino. Node 20+, Express 5, SQLite (better-sqlite3), Argon2id. No framework on the front end, no WebGL, no audio files: all the 2.5D art is CSS/SVG/canvas and every sound is synthesized, so the whole site stays tiny on a free host.

## Run locally
    npm install
    node scripts/create-admin.js you@example.com 'A-long-password-12+'   # prints the TOTP secret for your authenticator app
    npm start                                                             # http://localhost:3000
    npm test                                                              # test.js (48 checks) + test2.js (59 checks, 200k-300k-round RTP simulations)
    npm run sim                                                           # re-measures the raw RTP of the two 5x5 slots (see "Slots")

Player site `/`, admin `/admin.html` (password + authenticator code).

## Deploy on Render FREE
1. Push the folder to a GitHub repo. Render > New > **Blueprint** (uses `render.yaml`) or New > Web Service: build `npm install`, start `npm start`, health check `/healthz`, plan Free.
2. Environment: `NODE_ENV=production`, `BASE_URL=https://<your-service>.onrender.com`, optionally `SMTP_URL` and `MAIL_FROM` (without SMTP the verification/reset links are printed in the Render log).
3. Create the admin once from the Render **Shell** tab (not available on free) or locally: `node scripts/create-admin.js ...` against the same database. On free, run it locally, then see "Persistence" below.

### What the free plan changes (read this)
- **The disk is wiped on every deploy, restart and after the instance spins down and comes back.** All users, balances and history would be lost. This build mitigates it, it cannot fix it:
  - Admin > **Backup DB** downloads a consistent copy of the database at any time (`GET /api/admin/backup`).
  - For real persistence use a paid Render disk (set `DB_FILE=/var/data/femboy-adventure.db`) or move the database to an external service.
- **The instance sleeps after ~15 min without traffic** and takes ~30-60 s to wake. `/healthz` is there for an external pinger (UptimeRobot / cron-job.org every 5 min keeps it awake; one always-on free service fits in the monthly free hours).
- **Very little CPU (0.1 vCPU) and 512 MB RAM**, so: gzip is on, artwork is vector, Plinko sends up to 100 balls in ONE request/transaction (`POST /api/games/plinko/batch`) instead of 100 requests, the chat is in memory (nothing to write to disk, resets on restart), and the 5x5 slots are calculated by a ~4 microsecond-per-spin engine on the server.
- Rate limits live in memory (reset on restart; fine for one instance).

## What exists
- Register (Argon2id), email verification, login, logout, password reset, Google OAuth route, server-side sessions (HttpOnly, SameSite=Strict, rotated per login), session list and revoke
- Wallet + append-only ledger in integer cents; the ONLY ways to add withdrawable cash are admin credits (and crypto later). Registration gives $0.00
- Caja de Inicio: 3 boxes per verified account, server-side CSPRNG, odds 1% / 45% / 54%, atomic and single-open
- Admin: MFA login, dashboard, user search + profile + notes, wallet credit/deduct with confirmation + idempotency, bans (24h/7d/30d/90d/permanent), starter box stats and rule, RTP config, audit log
- Games, all server-side and settled through the same wallet/ledger: slots, blackjack, baccarat, dice, limbo, mines, crash (auto cash-out), plinko, keno, flip, wheel, cases. Outcomes come from HMAC-SHA256(serverSeed, clientSeed:nonce:block); mines and blackjack hold their state on the server
- Provably fair: committed server-seed hash, client seed, nonce, seed rotation with reveal, verifier. Dice is the server-side game
- Responsible gaming: breaks and daily wager limit

## Balances: real and demo (the promo balance no longer exists)
- **Real balance** (`cash`): starts at $0.00. Welcome box rewards go **straight to the real balance**.
- **Demo balance** (`demo`): play money. Every new account gets one at registration (default $1,000.00, setting `demo_amount` in the `settings` table, in cents). The player can **refill it whenever they want** (`POST /api/demo/refill` tops it up to the demo amount; nothing is added when it is already full). Demo play never counts as revenue, liability or toward the daily wager limit (which only protects real money). Admin statistics and `wallet_liabilities` are cash only.
- The player picks the balance with the Real / Demo switch in the top bar; the accent colour changes (green real, violet demo) so it is always clear which money is in play. Every game uses the selected balance.
- **Migration**: on first start with an older database, the old `promo` wallet column is renamed to `demo` (old restricted promo money becomes play money, real cash is untouched). The ledger is append-only, so old rows keep `bucket='promo'` and `reconcile()` counts them as demo.
- The admin "starter bucket" rule was removed (rewards are always cash).

## Interface
- Games list on the **left** (Games, Casino, Rewards); top bar with the Real / Demo switch, refill, language, sound and the user menu (Account, History, Provably fair, Log out). On phones the list becomes a slide-in drawer.
- Minimal, calm palette (one accent, thin borders, no glow). No emojis in the UI: line icons and item artwork instead.
- **Languages**: English, Spanish and Portuguese (`public/i18n.js`; the text in the code is the key, add a language by adding an entry to `LANGS` and `DICT`). The language is detected from the browser and can be changed from the globe button, also before logging in. Server error messages are translated too.
- **Speed**: Normal / Turbo / Instant on Dice, Limbo, Crash, Plinko, Keno, Mines, Coin flip, Wheel and Slots; auto rounds on Dice, Limbo and Crash; 1 to 100 balls in Plinko; Quick play in Mines. Every round is still a normal server round (own nonce, own ledger entries).
- Keno shows the multiplier and payout for every possible hit count and updates it with each number picked.
- Item artwork lives in `public/items/` (see the README there): the welcome box rewards and every Cases item. Drop your own `<key>.webp` / `.png` to replace any of them, no code change needed (`GET /api/items` builds the list).

## Render edition: what was added
- **Home page** (`public/home.js`, `art.js`): every game as an animated 2.5D card (tilt toward the cursor, per-game hover animation), search box, collapsible **chat** drawer (button in the top bar, polls every 4 s, 200 chars, 1 message / 1.5 s, escaped).
- **Keno**: Low / Medium / Hard. All three return exactly the RTP (checked analytically in `test2.js`); Low pays small wins often, Hard only pays the top hits.
- **Cases**: CS-style spinning reel that slows onto the item the server already drew (sound ticks, Turbo shortens it, Instant skips it). Items are new 2.5D vector artwork (`tools/make-items.js`).
- **Blackjack**: dealt card by card (0.75 s), dealer's hidden card turned on its own beat. Turbo / Instant speed it up.
- **Coin flip**: a real CSS-3D coin (thickness, two faces) tossed in an arc with a shadow.
- **Crash**: canvas rocket with shaded body, additive-blend exhaust, smoke, stars streaking past, cash-out flag and an explosion with shockwave and screen shake.
- **Slots**: classic 3-reel plus two new 5x5 pay-anywhere tumble slots, **Sweet Cascade** and **Sweet Rush** (see below).
- **Mines**: synthesized explosion sound + screen shake on a bomb, gem chime on a safe tile.
- **Plinko**: spam it. Click as fast as you want or hold the button; balls queue up; up to 100 per click, one request each; Auto drop loop; 3D-lit balls and pegs.
- **Welcome boxes**: the crate charges, shakes, bursts, rays spin and the 3D reward flies out.
- Cleanup: database defaults to `femboy-adventure.db` (an existing `casa.db` is still used), local-storage keys renamed `cv_*` -> `fa_*` with automatic migration.

## Slots: Sweet Cascade and Sweet Rush (`sweet.js`)
5x5 grid, 7 candy symbols pay for **8 or more anywhere** (tiers 8-9, 10-11, 12-14, 15+), winners vanish and new candies tumble in until nothing wins. 3 lollipop scatters on the first grid start free spins (retrigger with 3 more). Multiplier bombs x2...x100 (value = chance weighted). Max win 5,000x the bet.
- **Sweet Cascade**: bombs only appear in free spins (8 spins) and their values are added and applied to each winning spin.
- **Sweet Rush**: bombs also fall in the base game; in free spins (10 spins) the bomb values **stay** and the multiplier keeps growing.
- Every draw comes from the same provably-fair stream as the other games. The server plays the whole round, including the free spins, and sends every grid; the browser only replays it.
- RTP: the paytable's raw RTP was measured by simulating 8,000,000 rounds per slot (Sweet Cascade 97.64%, Sweet Rush 102.03% before scaling; hit rate 31% / 39%, free spins about 1 in 182 / 1 in 266). Payouts are scaled by `rtp / raw` so the admin RTP setting (default 98%) works like in every other game. `npm run sim` re-measures it; if you edit a paytable or weight, re-run it and paste the new `raw` into `sweet.js`. These are simulated values, not closed-form ones, so expect +-0.3% around the configured RTP.
- The names are original (there is no connection with any commercial slot).

## Files
`public/app.js` shell, login, account, history, provably fair; `public/home.js` home + chat; `public/art.js` home artwork; `public/fx.js` sounds/tilt helpers; `public/games.js` dice, limbo, wheel, slots, baccarat, keno, mines; `public/games2.js` flip, crash, plinko, cases, blackjack, boxes; `public/slots5.js` the two 5x5 slots; `public/fx.css` the 2.5D layer; `sweet.js` slot engine; `tools/make-items.js` item artwork generator; `public/i18n.js` + `i18n2.js` translations; `public/icons.js` icons; `public/style.css` design; `public/items/` artwork.

## Not built yet
Crypto deposits/withdrawals and price feeds (waiting for your addresses and provider), case battles, blackjack split/insurance/side bets, live multi-player crash (the rocket animation is cosmetic: the server still draws the crash point at bet time), email-change flow, IP allowlist and login alerts for admins, promotion versioning UI, charts.
