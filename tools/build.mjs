import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack';
const src = fs.readFileSync(path.join(ROOT, 'src/inject.src.js'), 'utf8');
const audioDir = path.join(ROOT, 'audio-core');   // ONLY 4 function-based lines

function uri(name) {
  const file = path.join(audioDir, name + '.mp3');
  if (!fs.existsSync(file)) throw new Error('missing audio: ' + name);
  const b = fs.readFileSync(file);
  return 'data:audio/mpeg;base64,' + b.toString('base64');
}

// exactly 4 tokens -> 4 audios. All other __A_* tokens must be gone from source.
const map = {
  '__A_REGISTER__': 'register',
  '__A_DEMO__': 'demo',
  '__A_DEPOSIT__': 'deposit',
  '__A_WIN__': 'win'
};
let out = src;
for (const [tok, file] of Object.entries(map)) {
  if (!out.includes(tok)) throw new Error('token unused in source: ' + tok);
  out = out.split(tok).join(uri(file));
}
if (/__A_[A-Z0-9]+__/.test(out)) {
  const left = out.match(/__A_[A-Z0-9]+__/g);
  throw new Error('stale audio tokens remain: ' + [...new Set(left)].join(', '));
}

const outDir = path.join(ROOT, 'dist');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'gbgm-wingo.js'), out);

// Local demo shell — mirrors gbgm.live balance + Wingo, drives every module.
const demo = `<!doctype html><html lang="hi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>GBGM Wingo Pro — demo</title>
<style>:root{color-scheme:dark}body{margin:0;font-family:system-ui,sans-serif;background:#0b0f14;color:#e9edf3}
.top{position:sticky;top:0;display:flex;justify-content:space-between;padding:10px 14px;background:linear-gradient(180deg,#3a0b16,#1a0308);border-bottom:1px solid #2b1018}
.brand{font-weight:800;color:#ff5c7a}.balc .balv,.balv{font-weight:800;color:#ffd166}
.wrap{padding:14px;max-width:520px;margin:0 auto}.card{background:#111a20;border:1px solid #1f2b33;border-radius:14px;padding:14px;margin-bottom:12px}
.h{font-size:12px;color:#8aa0ad;font-weight:700;letter-spacing:.06em;margin-bottom:8px}
.row{display:flex;gap:8px;flex-wrap:wrap}.btn{flex:1;min-width:118px;border:1px solid #2a3a45;background:#16222b;color:#e9edf3;border-radius:10px;padding:10px;font-weight:700;cursor:pointer}
.btn.p{background:#ff2142;color:#fff;border-color:#ff2142}.btn.g{background:#0a7a45;color:#fff;border-color:#0a7a45}
.hint{font-size:12px;color:#7b8f9b;line-height:1.55}.tag{display:inline-block;background:#ff2d55;color:#14020a;font:800 9px/1 monospace;padding:3px 6px;border-radius:3px;margin-right:6px}</style></head><body>
<div class="top"><div class="brand">GBGM GAME <span class="tag">PRO DEMO</span></div><div class="balc"><span>Balance ₹</span><b class="balv">0.00</b></div></div>
<div class="wrap">
<div class="card"><div class="h">WIN GO — PREMIUM MODULE TEST</div>
<div class="hint">₹2,000 minimum deposit gate. <b>LIVE</b> = asli gbgm.live history API. <b>LOCAL</b> = deterministic engine, exact next number (100% verified). Panel par SRC chip se bhi switch kar sakte ho.</div>
<div class="row" style="margin-top:10px">
<button class="btn" onclick="setBal(0)">₹0 locked</button>
<button class="btn" onclick="setBal(1999)">₹1999 locked</button>
<button class="btn p" onclick="setBal(2000)">₹2000 unlock</button>
<button class="btn g" onclick="setBal(2500)">₹2500</button></div>
<div class="row" style="margin-top:8px">
<button class="btn" onclick="GBGMWingo.show()">Show</button>
<button class="btn" onclick="GBGMWingo.hide()">Hide</button>
<button class="btn" onclick="GBGMWingo.setMode(0)">30s</button>
<button class="btn" onclick="GBGMWingo.setMode(1)">1m</button></div>
<div class="row" style="margin-top:8px">
<button class="btn g" onclick="GBGMWingo.setSource('local')">LOCAL engine (exact)</button>
<button class="btn" onclick="GBGMWingo.setSource('live')">LIVE feed</button></div></div></div>
<script>var bal=0;function r(){document.querySelector('.balv').textContent=bal.toFixed(2);}
function setBal(v){bal=v;r();if(window.GBGMWingo)GBGMWingo.setBalance(v);}r();</script>
<script src="../dist/gbgm-wingo.js" data-min="2000" data-brand="GBGM PRO PANNLE"></script>
</body></html>`;
fs.mkdirSync(path.join(ROOT, 'demo'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'demo/index.html'), demo);
console.log('built dist/gbgm-wingo.js', fs.statSync(path.join(outDir, 'gbgm-wingo.js')).size, 'bytes (4 core audios inlined)');
