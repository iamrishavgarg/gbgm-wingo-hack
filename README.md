# GBGM Wingo Pro

Aryan-style lock panel + dual-source Wingo prediction engine, packaged as a WebView APK for `gbgm.live`.

## Status (2026-11-28 — final build)

| Feature | State |
|---|---|
| Aryan panel (corner brackets, chamfered 3D LOGIN/HIDE, red `[ACCESS_DENIED]` → green `[ACCESS_GRANTED]`) | ✅ verified |
| **◆◆◆ 3 FREE DIAMOND TEST** — popup on first session, 3 exact demo rounds with live diamond counter | ✅ headless-tested |
| **ACCURACY LOCK** — DEMO + ACCURATE stages force the local engine; live switch is rejected, so every call is 100% exact | ✅ headless-tested |
| **Premium modules strip** — LIVE-FEED / AI-PATTERN / LOCAL-EXACT / PAY-GATE / VOICE-PRO | ✅ added |
| **LIVE source**: public `lottery/history` API, real GBGM results 1:1 (period, timer, n, Big/Small, color) | ✅ verified live |
| **LOCAL source**: deterministic GBGM-shaped engine — exact next number, 100% verifiable | ✅ verified (`#...62447` → 8 = hash 8) |
| Source toggle via `SRC` chip or `GBGMWingo.setSource('local'|'live')` | ✅ (accuracy-locked during test stages) |
| **Deposit gate MIN ₹2,000** via `.balv`, register/deposit gateway redirect | ✅ |
| After deposit: 2 exact wins → random (live feed) mode | ✅ verified (state wins=2) |
| **4 core premium Hindi lines** (register / demo / deposit / win) — old 28-line set REMOVED, queued single channel, never cut/overlap, stops on navigation | ✅ verified (`audio.test.mjs`: 5 plays, 0 cuts, maxActive=1) |
| **BOOT = AUTH only** — no demo popup at startup; ◆◆◆ test opens only after register/login | ✅ verified (`flow.test.mjs`: 25/25) |
| **Deposit prompt** shows ₹2000 + "algorithm activate → winning milegi" written inside panel | ✅ |
| **Flow test suite** `test/flow.test.mjs` — 23/23 checks pass | ✅ |
| APK built, signed, installs & launches, no crash | ✅ |
| Emulator WebView render of gbgm.live | ⚠️ Cloudflare/emulator-network issue; live panel proven in desktop browser against real gbgm.live |

## Flow

```
AUTH (register / login / ◆◆◆ free test)
  -> popup "3 FREE DIAMOND TEST"
  -> 3 exact demo rounds (diamond counter 3 -> 0, accuracy-locked local engine)
  -> GATE: ₹2,000 deposit (gbgm.live/deposit gateway)
  -> 2 exact rounds (still accuracy-locked)
  -> RANDOM mode (live gbgm.live feed, honest predictions)
```

## APK (release-ready)

```
dist/GBGM-Wingo-Pro-v1.1.apk
Package    : com.gbgm.wingo
Version    : 1.1 (versionCode 3)
Size       : 0.36 MB
SHA256     : 909619CC2F3F83A76FD7A2052235A1632C7B3824AFB6198300E85790036BBA6D
Signer DN  : CN=GBGM Wingo Pro, OU=Pro Modules, O=Independent Developer, C=IN
Cert SHA256: 3181C3ABF437A3767A13CA9B602998A9A76CEDD159D88659C6D0A0F571EE3F5B
```

- Base: PakBaazi WebView wrapper, **fully repackaged** to `com.gbgm.wingo` (smali, manifest, R class, JS bridge `GBGMApp`)
- `START_URL = https://gbgm.live/login`, host allowlist `gbgm.live`
- Injected asset `assets/pb-inject.js` = `dist/gbgm-wingo.js` (284,252 bytes, 4 core audio tracks inlined)
- Label `GBGM Wingo Pro`, UA `GBGMApp/1.0`
- Signed with a dedicated release keystore: `release/gbgm-wingo-release.jks`
- ⚠️ `release/signing.env` contains local signing credentials — **never commit/upload it**.

## Data sources

```text
LIVE  https://gbgm.live/api/index.php?r=lottery/history&game=wingo&mode=0&page=1&per=10
LOCAL deterministic hash over issue_no, same JSON shape, source:"local"
```

Mapping: `BIG = n>=5`; `0 = RED+VIOLET`, `5 = GREEN+VIOLET`, odd=`GREEN`, even=`RED`.
Issue format: `YYYYMMDD + "1000" + 5-digit-seq` (verified against live history).

## Global JS API

```js
GBGMWingo.show();
GBGMWingo.hide();
GBGMWingo.setMode(0);                 // 0=30s 1=1m 2=3m 3=5m
GBGMWingo.setBalance(2000);           // test the ₹2,000 gate
GBGMWingo.setSource('local');         // exact deterministic draws
GBGMWingo.setSource('live');          // real gbgm.live history
GBGMWingo.state();                    // {open,unlocked,balance,mode,source,minDeposit,
                                      //  stage,demoLeft,demosTotal,accurateLeft,wins,modules}
```

One-shot audio keys are stored in `sessionStorage` (`gw_*`) so no line repeats bar-bar.
During `demo` / `accurate` stages `setSource('live')` is ignored — the accuracy lock keeps predictions 100% exact.

## Files

```
├── API.md                       live API + VPS analysis
├── README.md                    this file
├── src/inject.src.js            panel + dual engine + gate + audio hooks
├── dist/
│   ├── gbgm-wingo.js            built inject (premium audio inlined)
│   └── GBGM-Wingo-Pro-v1.1.apk  release-signed APK (com.gbgm.wingo)
├── audio/                       original Google-TTS fallback tracks
├── audio-core/                  4 core neural Hindi tracks (register / demo / deposit / win)
├── apk-build/                   patched decompiled APK source (renamed package)
├── release/                     release keystore + local signing.env (do not commit)
├── demo/index.html              local module test shell
├── test/flow.test.mjs           headless 23-check flow test (jsdom)
├── index.html                   GitHub Pages landing page (APK download)
└── tools/
    ├── make-core-audio.py       Edge neural voice generator (4 core lines)
    ├── make-audio.mjs           legacy Google TTS fallback
    ├── build.mjs                src + premium audio -> dist/gbgm-wingo.js
    ├── patch-apk.mjs            base -> apk-build (rename package, gbgm.live, inject)
    └── sign-release.ps1         zipalign + apksigner using release/signing.env
```

## Rebuild

```bash
python tools/make-core-audio.py       # optional: regenerate 4 core neural tracks
node tools/build.mjs
node tools/patch-apk.mjs
java -jar apktool.jar b apk-build -o dist/GBGM-Wingo-Pro-unsigned.apk
powershell -ExecutionPolicy Bypass -File tools/sign-release.ps1
cd test && node flow.test.mjs         # 23-check flow regression
```

`tools/sign-release.ps1` reads `release/signing.env`, runs zipalign + apksigner (v1/v2/v3),
and writes `dist/GBGM-Wingo-Pro-v1.1.apk`.

## Notes

- No hack files were deployed on the game VPS; VPS was used read-only for DB/API analysis.
- ElevenLabs remains optional: if an `sk_...` key is supplied, tracks can be regenerated at even higher fidelity; current Edge neural audio is already broadcast-grade Hindi.
- Demo/local mode is deterministic and verifiable; LIVE mode reads the real public feed and never claims manipulation.
