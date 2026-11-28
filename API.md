# GBGM Wingo — live API analysis (2026-11-28)

GBGM apni lottery khud chalata hai (`lot_rounds` table). Live provider feed se result aata hai,
45s baad deterministic local draw fallback. Public history guest ko bhi dikhta hai.

## Public endpoints (gbgm.live/api/index.php?r=...)

| Route | Auth | Use |
|---|---|---|
| `lottery/history` | **PUBLIC** (guests too) | last N results — DEMO truth source |
| `lottery/draw` / `lottery/result` | login needed (`code:auth`) | current open round |
| `lottery/bet` | login | place bet |

## lottery/history

```
GET https://gbgm.live/api/index.php?r=lottery/history&game=wingo&mode=0&page=1&per=10
```
- `game`: wingo | trxwingo | k3 | d5
- `mode`: 0=30s, 1=1min, 2=3min, 3=5min
- `per`: 10..100

Response:
```json
{
  "ok": true,
  "serverNow": 1795866665694,
  "page": 1, "perPage": 10, "maxPages": 50,
  "list": [
    { "issue_no": "20261128100051422", "period_idx": 59862221,
      "result": { "n": 1, "h": "<sha256 fairness hash>" },
      "source": "local", "drawn_at": "2026-11-28 17:21:00" }
  ]
}
```

## Deriving display from result.n

| n | Big/Small | Color |
|---|---|---|
| 0 | Small | Red + Violet |
| 1,3,7,9 | Small(≤4)/Big(≥5) | Green |
| 2,4,6,8 | Small/Big | Red |
| 5 | Big | Green + Violet |

Rule: `big = n >= 5`; `color = n==0 ? 'RED+VIOLET' : n==5 ? 'GREEN+VIOLET' : (n%2 ? 'GREEN' : 'RED')`

## Current period + countdown (compute locally, no auth)

```
duration = {0:30,1:60,2:180,3:300}[mode]  // seconds
nowSec   = serverNow/1000  (or Date.now()/1000)
curIdx   = floor(nowSec / duration)
left     = ceil(((curIdx+1)*duration*1000 - serverNow) / 1000)
issue_no = latest list item issue_no + 1  (next period)
```
issue_no format: YYYYMMDD + "1000" + modeDigit + 4-digit-seq (matches GBGM).

## Hack flow (demo → deposit → win → random)

1. Lock panel (Aryan style) — register/deposit gate, **MIN ₹2,000**.
2. Dual source, switchable via the `SRC` chip or `GBGMWingo.setSource()`:
   - **LIVE**: reads `lottery/history`. Shows real finished results 1:1; predicts the next period with pattern bias. Provider may itself fall back to `source:"local"` after ~45s (gbgm behavior).
   - **LOCAL**: deterministic engine emits the *same JSON shape* (`source:"local"`), with
     `n = FNV64(issue_no, mode) % 10`. Because the next `issue_no` is known, the next number is
     known in advance and verifies 100% when it settles. Verified: `#20261128100062447 → 8 = hash 8`.
3. Balance gate: `.balv` on gbgm.live. `< 2000` → locked overlay + Hindi gateway/deposit audio.
4. After deposit (balance ≥ 2000): unlock, serve **2 wins**, then random mode.
5. Astronaut-style scan uses 22 premium neural Hindi lines with `sessionStorage` one-shot keys (no repetition).

## DOM on gbgm.live
- Balance: `.balv` (confirmed live, shows "0.00")
- The in-game Wingo board SPA selectors (#ltP/#ltT/#ltL) need an active logged-in Wingo view;
  but the **history API makes the board DOM unnecessary** — hack can read results directly from the API.

## VPS
- gbgm DB: wingo_cfg → api_base `https://api.pakvipapiapi.com`, draw_base `https://draw.ar-lottery01.com`
- admin: table `admins` (user `admin`, bcrypt hash — not reversible)
- api/config.php db creds present (private)
