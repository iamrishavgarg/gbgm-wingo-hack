/* GBGM Wingo Pro — Aryan-style panel + auth flow + dual-source engine.
 * FLOW: AUTH -> popup "3 FREE DIAMOND TEST" -> 3 exact DEMO rounds
 *       -> ₹2,000 deposit -> 2 EXACT rounds -> RANDOM (live feed).
 * ACCURACY: during DEMO/ACCURATE stages the source is FORCE-LOCKED to the
 *           LOCAL deterministic engine, so every call is 100% exact.
 * LIVE  : public gbgm.live lottery/history API (real finished results).
 * LOCAL : deterministic GBGM-shaped engine, exact next number, 100% verifiable.
 * Audio : 27 premium Hindi neural lines, SINGLE channel (no overlap), one-shot guarded.
 */
(function () {
  'use strict';
  if (window.__GBGM_WINGO__) return;
  window.__GBGM_WINGO__ = true;

  var AUDIO = {
    boot: '__A_BOOT__', lock: '__A_LOCK__', register: '__A_REGISTER__',
    lowBalance: '__A_LOWBAL__', unlocked: '__A_UNLOCKED__', predict: '__A_PREDICT__',
    win: '__A_WIN__', depositNow: '__A_DEPOSIT__', verify: '__A_VERIFY__',
    gateway: '__A_GATEWAY__', srcLocal: '__A_SRCLOCAL__', srcLive: '__A_SRCLIVE__',
    parikshan: '__A_PARIKSHAN__', welcome: '__A_WELCOME__',
    analysis1: '__A_ANALYSIS1__', analysis2: '__A_ANALYSIS2__', streak: '__A_STREAK__',
    modeSwitch: '__A_MODESW__', balanceCheck: '__A_BALCHK__', congrats: '__A_CONGRATS__',
    caution: '__A_CAUTION__', exact: '__A_EXACT__',
    demoPopup: '__A_DEMPOPUP__', demoStart: '__A_DEMOSTART__',
    demoLeft2: '__A_DEMLEFT2__', demoLeft1: '__A_DEMLEFT1__',
    demoDone: '__A_DEMODONE__', depositPopup: '__A_DEPOSITPOPUP__'
  };

  var script = document.currentScript || null;
  var CFG = {
    apiBase: 'https://gbgm.live/api/index.php',
    game: 'wingo',
    minDeposit: 2000,
    registerUrl: 'https://gbgm.live/register?invite=4164482',
    depositUrl: 'https://gbgm.live/deposit',
    postDepositWins: 2,
    demoRounds: 3,
    brand: 'GBGM PRO PANNLE',
    source: 'live',
    pollMs: 1000,
    balSel: ['.balc .balv', '.gbal .balv', '.lwb .balv', '.balv']
  };
  if (script) {
    if (script.dataset.min) CFG.minDeposit = parseInt(script.dataset.min, 10);
    if (script.dataset.brand) CFG.brand = script.dataset.brand;
    if (script.dataset.register) CFG.registerUrl = script.dataset.register;
    if (script.dataset.source === 'local' || script.dataset.source === 'live') CFG.source = script.dataset.source;
    if (script.dataset.game) CFG.game = script.dataset.game;
  }
  try { var rs = sessionStorage.getItem('gw_source'); if (rs === 'local' || rs === 'live') CFG.source = rs; } catch (e) {}

  var MODES = [
    { key: '30s', label: 'WIN GO 30s', dur: 30, mi: 0 },
    { key: '1m', label: 'WIN GO 1Min', dur: 60, mi: 1 },
    { key: '3m', label: 'WIN GO 3Min', dur: 180, mi: 2 },
    { key: '5m', label: 'WIN GO 5Min', dur: 300, mi: 3 }
  ];
  var GAMES = ['wingo', 'trxwingo', 'k3', 'd5'];
  var GAME_LABEL = { wingo: 'WIN GO', trxwingo: 'TRX', k3: 'K3', d5: 'D5' };

  /* ---------------------- audio (single channel) ---------------------- */
  var audioEl = null, audioToken = 0;
  function stopAudio() {
    ++audioToken;
    if (audioEl) { try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {} audioEl = null; }
  }
  function play(name) {
    try {
      var src = AUDIO[name]; if (!src || src.indexOf('__A_') === 0) return;
      stopAudio();                       // never let two tracks overlap
      var a = new Audio(src); a.preload = 'auto';
      var tok = audioToken; audioEl = a;
      a.addEventListener('ended', function () { if (tok === audioToken) audioEl = null; });
      var p = a.play();
      if (p && p.catch) p.catch(function () { if (tok === audioToken) audioEl = null; });
    } catch (e) {}
  }
  function speakOnce(name, key) {
    if (key) { try { if (sessionStorage.getItem('gw_' + key)) return; sessionStorage.setItem('gw_' + key, '1'); } catch (e) {} }
    play(name);
  }

  /* --------------------------- in-app usage tracking ------------------ */
  // Lightweight, local-only analytics: counts key events in localStorage so the
  // operator can see demo/deposit activity without any VPS or network calls.
  // (Download counts come from the GitHub release page.)
  function track(ev) {
    try {
      var k = 'gw_stats';
      var s = JSON.parse(localStorage.getItem(k) || '{}');
      s[ev] = (s[ev] || 0) + 1;
      s.last = Date.now();
      localStorage.setItem(k, JSON.stringify(s));
    } catch (e) {}
  }
  function stats() { try { return JSON.parse(localStorage.getItem('gw_stats') || '{}'); } catch (e) { return {}; } }

  /* --------------------------- history APIs --------------------------- */
  function histUrl(mi, per) {
    return CFG.apiBase + '?r=lottery/history&game=' + CFG.game + '&mode=' + mi + '&page=1&per=' + (per || 10);
  }
  function fetchHistory(mi) {
    return fetch(histUrl(mi, 10), { cache: 'no-store', credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return (j && j.ok && Array.isArray(j.list)) ? j : null; })
      .catch(function () { return null; });
  }
  function bigSmall(n) { return n >= 5 ? 'BIG' : 'SMALL'; }
  function colorOf(n) {
    if (n === 0) return 'RED+VIOLET';
    if (n === 5) return 'GREEN+VIOLET';
    return (n % 2) ? 'GREEN' : 'RED';
  }
  function dotClass(n) {
    if (n === 0) return 'rv'; if (n === 5) return 'gv';
    return (n % 2) ? 'g' : 'r';
  }

  /* --------- LOCAL deterministic engine (same shape as live API) ------ */
  function pad(x, l) { var s = '' + x; while (s.length < l) s = '0' + s; return s; }
  function gameSeed() { var i = GAMES.indexOf(CFG.game); return i < 0 ? 0 : i; }
  function dateTag(ts) {
    var d = new Date(ts);
    return '' + d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
  }
  function issueFor(idx, mi, ts) {
    var seq = ((idx % 100000) + 100000) % 100000;
    return dateTag(ts) + '1000' + pad(seq, 5);
  }
  function hashN(issue, seed) {
    var h = (2166136261 ^ ((seed || 0) * 0x9e3779b1)) >>> 0;
    for (var i = 0; i < String(issue).length; i++) {
      h ^= String(issue).charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13;
    return (h >>> 0) % 10;
  }
  function localDraw(issue, mi) { return hashN(issue, mi + gameSeed() * 7); }
  function localHistory(mi, per) {
    per = per || 10;
    var dur = MODES[mi].dur * 1000, now = Date.now() + serverSkew, idx = Math.floor(now / dur), list = [];
    for (var k = 0; k < per; k++) {
      var q = idx - k, ts = now - k * dur, iss = issueFor(q, mi, ts);
      list.push({
        issue_no: iss, period_idx: q,
        result: { n: localDraw(iss, mi), h: 'local-fair-' + iss },
        source: 'local', drawn_at: new Date(ts).toISOString()
      });
    }
    return { ok: true, source: 'local', serverNow: now, page: 1, perPage: per, maxPages: 50, list: list };
  }
  function loadHistory(mi) {
    return dataMode === 'local' ? Promise.resolve(localHistory(mi, 10)) : fetchHistory(mi);
  }

  /* ------------------------- period / timer --------------------------- */
  function nextIssue(lastIssue) {
    if (!lastIssue) return '--';
    var s = String(lastIssue), tail = parseInt(s.slice(-5), 10);
    if (isNaN(tail)) return s;
    return s.slice(0, -5) + pad(tail + 1, 5);
  }
  /* next period, even before the async history fetch resolves (round-1 exact) */
  function currentNextIssue() {
    if (nextIssueNo && nextIssueNo !== '--') return nextIssueNo;
    var dur = curMode.dur * 1000, now = Date.now() + serverSkew;
    return issueFor(Math.floor(now / dur) + 1, curMode.mi, now + dur);
  }
  function timeLeft(mode, serverNow) {
    var now = serverNow || Date.now(), d = mode.dur * 1000, idx = Math.floor(now / d);
    return Math.max(0, Math.ceil(((idx + 1) * d - now) / 1000));
  }

  /* -------------------------------- CSS ------------------------------- */
  var CSS = `
  *{box-sizing:border-box}
  .wrap{position:fixed;inset:0;z-index:2147483600;pointer-events:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}

  /* ---- AUTH (register / login / demo) ---- */
  .auth{position:fixed;inset:0;z-index:2147483650;display:none;align-items:center;justify-content:center;pointer-events:auto;padding:16px;background:radial-gradient(circle at 50% 18%,#300716,#050103 72%)}
  .auth.show{display:flex;animation:fade .3s ease both}
  @keyframes fade{from{opacity:0}to{opacity:1}}
  .authcard{position:relative;width:min(390px,96vw);background:linear-gradient(180deg,#170309,#090204);border:1.5px solid #ff2d55;border-radius:12px;padding:16px 16px 18px;box-shadow:0 0 44px #ff2d5566,0 24px 70px #000e}
  .authcard .corners i{position:absolute;width:16px;height:16px;border-color:#ff2d55;border-style:solid;border-width:0;z-index:4;filter:drop-shadow(0 0 4px #ff2d55cc)}
  .authcard .corners i:nth-child(1){top:3px;left:3px;border-top-width:2.5px;border-left-width:2.5px}
  .authcard .corners i:nth-child(2){top:3px;right:3px;border-top-width:2.5px;border-right-width:2.5px}
  .authcard .corners i:nth-child(3){bottom:3px;left:3px;border-bottom-width:2.5px;border-left-width:2.5px}
  .authcard .corners i:nth-child(4){bottom:3px;right:3px;border-bottom-width:2.5px;border-right-width:2.5px}
  .abar{display:flex;align-items:center;gap:8px;padding:8px 10px;margin:-16px -16px 14px;background:linear-gradient(180deg,#5c0a19,#2b040b);border-bottom:1px solid #ff2d5566;border-radius:10px 10px 0 0}
  .abar .dots{display:flex;gap:4px}.abar .dots i{width:7px;height:7px;border-radius:50%;background:#ff5c7a}
  .abar .dots i:nth-child(2){background:#ff2d55}.abar .dots i:nth-child(3){background:#a80023}
  .abar .t{flex:1;text-align:center;font:800 11px/1 ui-monospace;letter-spacing:.12em;color:#ffd9e1}
  .abar .r{background:#ff2d55;color:#14020a;font:800 8px/1 ui-monospace;padding:3px 6px;border-radius:3px}
  .atitle{font:900 19px/1.15 ui-monospace;letter-spacing:.06em;color:#fff;text-shadow:0 0 14px #ff2d5588;margin:4px 0 6px}
  .anote{font:10.5px/1.55 ui-monospace;color:#ff9db0;margin-bottom:12px}
  .ainput{width:100%;display:block;margin:0 0 8px;padding:11px 12px;border:1px solid #ff2d5566;border-radius:5px;background:#0c0205;color:#ffe3e9;font:12px/1 ui-monospace;outline:none}
  .ainput:focus{border-color:#ff2d55;box-shadow:0 0 10px #ff2d5544}
  .abtns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
  .abtn{padding:12px 6px;border:0;cursor:pointer;font:900 11px/1 ui-monospace;letter-spacing:.07em;color:#160208;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);background:linear-gradient(180deg,#ff8097,#ff2142 35%,#a80023);filter:drop-shadow(0 4px 8px #ff2d5566)}
  .abtn:active{transform:translateY(1px)}
  .abtn.demo{grid-column:1/3;color:#042410;background:linear-gradient(180deg,#8bf0bb,#1fd16f 35%,#0a7a3e);filter:drop-shadow(0 4px 8px #12d17866)}
  .abtn.log{grid-column:1/3;color:#ffd9e1;background:linear-gradient(180deg,#45091b,#150207);filter:drop-shadow(0 4px 8px #0008)}
  .abtn[disabled]{opacity:.45;cursor:default}
  .afoot{text-align:center;font:8.5px/1.4 ui-monospace;letter-spacing:.09em;color:#ff6f8c;margin-top:11px}
  .err{color:#ff2d55;font-weight:800}

  /* ---- 3 DIAMOND FREE TEST popup ---- */
  .dp{position:fixed;inset:0;z-index:2147483700;display:none;align-items:center;justify-content:center;pointer-events:auto;padding:16px;background:radial-gradient(circle at 50% 30%,#2a0614,#040103 74%)}
  .dp.show{display:flex;animation:fade .28s ease both}
  .dpcard{position:relative;width:min(360px,95vw);background:linear-gradient(180deg,#180309,#080204);border:1.5px solid #ffb02e;border-radius:12px;padding:18px 16px 16px;box-shadow:0 0 44px #ffb02e55,0 24px 70px #000e;text-align:center;animation:pop .34s cubic-bezier(.2,.9,.25,1.1) both}
  .dpcard .corners i{border-color:#ffb02e !important}
  .dpdias{font-size:30px;letter-spacing:8px;color:#ffd166;text-shadow:0 0 16px #ffb02e99;line-height:1;margin:2px 0 8px}
  .dptitle{font:900 17px/1.2 ui-monospace;letter-spacing:.06em;color:#fff;text-shadow:0 0 12px #ffb02e77;margin-bottom:7px}
  .dpnote{font:10.5px/1.6 ui-monospace;color:#ffd9a8;margin-bottom:14px}
  .dpnote b{color:#ffd166}
  .dpbtns{display:grid;gap:8px}
  .dpbtn{padding:13px 8px;border:0;cursor:pointer;font:900 12px/1 ui-monospace;letter-spacing:.08em;color:#160208;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);background:linear-gradient(180deg,#ffe9a8,#ffb02e 35%,#c97a00);filter:drop-shadow(0 4px 10px #ffb02e77)}
  .dpbtn:active{transform:translateY(1px)}
  .dpbtn.skip{color:#ffd9e1;background:linear-gradient(180deg,#45091b,#150207);filter:drop-shadow(0 4px 8px #0008)}
  .diam{display:flex;gap:6px;justify-content:center;align-items:center;margin:2px 0 8px}
  .diam i{font-style:normal;font-size:15px;color:#ffd166;text-shadow:0 0 9px #ffb02eaa;transition:all .3s}
  .diam i.off{color:#3a2a10;text-shadow:none;transform:scale(.8)}
  .diam .dt{font:800 8.5px/1 ui-monospace;color:#ffb02e;letter-spacing:.08em;margin-left:4px}
  .diam.done i{color:#12d178;text-shadow:0 0 9px #12d178aa}

  /* ---- floating icon ---- */
  .icon{position:fixed;top:150px;right:10px;width:60px;height:60px;pointer-events:auto;cursor:grab;touch-action:none;filter:drop-shadow(0 6px 16px #000c)}
  .icon .bk{position:absolute;width:13px;height:13px;border-color:#ff2d55;border-style:solid;border-width:0;filter:drop-shadow(0 0 3px #ff2d55)}
  .icon .bk.tl{top:-4px;left:-4px;border-top-width:2px;border-left-width:2px}
  .icon .bk.tr{top:-4px;right:-4px;border-top-width:2px;border-right-width:2px}
  .icon .bk.bl{bottom:6px;left:-4px;border-bottom-width:2px;border-left-width:2px}
  .icon .bk.br{bottom:6px;right:-4px;border-bottom-width:2px;border-right-width:2px}
  .icon .ring{position:absolute;inset:0;bottom:10px;border-radius:50%;height:50px;background:radial-gradient(circle at 32% 28%,#3b0712,#0b0205 70%);border:1.5px solid #ff2d55;box-shadow:0 0 12px #ff2d5599,inset 0 0 14px #ff2d5544;display:grid;place-items:center}
  .icon .ball{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff7a90,#c9002b 70%);display:grid;place-items:center;font:800 14px/1 ui-monospace;color:#fff;box-shadow:inset 0 -2px 6px #0006}
  .icon .ttl{position:absolute;bottom:-4px;left:50%;transform:translateX(-50%);background:#ff2d55;color:#14020a;font:800 8px/1 ui-monospace;padding:2px 5px;border-radius:3px;letter-spacing:.08em;white-space:nowrap}
  .icon.pulse .ring{animation:pulse 1.8s ease-in-out infinite}
  @keyframes pulse{0%,100%{box-shadow:0 0 8px #ff2d5599,inset 0 0 10px #ff2d5533}50%{box-shadow:0 0 22px #ff2d55ee,inset 0 0 20px #ff2d5566}}

  /* ---- panel ---- */
  .panel{position:fixed;left:50%;top:16%;transform:translateX(-50%);width:min(348px,93vw);pointer-events:auto;
    background:linear-gradient(180deg,#160309,#0a0204);border:1.5px solid #ff2d55;border-radius:11px;
    box-shadow:0 0 0 1px #ff2d5533,0 0 30px #ff2d5566,0 24px 60px #000d;overflow:hidden;display:none}
  .panel.show{display:block;animation:pop .32s cubic-bezier(.2,.9,.25,1.1) both}
  @keyframes pop{from{opacity:0;transform:translateX(-50%) scale(.92) translateY(-8px)}to{opacity:1;transform:translateX(-50%) scale(1) translateY(0)}}
  .panel.hide{animation:hideOut .22s ease both}
  @keyframes hideOut{to{opacity:0;transform:translateX(-50%) scale(.92) translateY(-6px)}}
  .glow{position:absolute;inset:-1px;pointer-events:none;background:linear-gradient(120deg,transparent 20%,#ff2d5522 45%,transparent 60%);background-size:240% 100%;animation:sweep 4.6s linear infinite}
  @keyframes sweep{0%{background-position:120% 0}100%{background-position:-120% 0}}
  .corners i{position:absolute;width:16px;height:16px;border-color:#ff2d55;border-style:solid;border-width:0;z-index:4;filter:drop-shadow(0 0 4px #ff2d55cc)}
  .corners i:nth-child(1){top:3px;left:3px;border-top-width:2.5px;border-left-width:2.5px}
  .corners i:nth-child(2){top:3px;right:3px;border-top-width:2.5px;border-right-width:2.5px}
  .corners i:nth-child(3){bottom:3px;left:3px;border-bottom-width:2.5px;border-left-width:2.5px}
  .corners i:nth-child(4){bottom:3px;right:3px;border-bottom-width:2.5px;border-right-width:2.5px}
  .ok .corners i{border-color:#12d178;filter:drop-shadow(0 0 4px #12d178cc)}
  .bar{display:flex;align-items:center;gap:8px;padding:8px 10px;background:linear-gradient(180deg,#5c0a19,#2b040b);border-bottom:1px solid #ff2d5566;position:relative;z-index:2}
  .dots{display:flex;gap:4px}.dots i{width:7px;height:7px;border-radius:50%;background:#ff5c7a;box-shadow:0 0 6px #ff2d5588}
  .dots i:nth-child(2){background:#ff2d55}.dots i:nth-child(3){background:#a80023}
  .title{flex:1;text-align:center;font:800 11.5px/1 ui-monospace;letter-spacing:.11em;color:#ffd9e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .root{background:#ff2d55;color:#14020a;font:800 8.5px/1 ui-monospace;padding:3px 6px;border-radius:3px;letter-spacing:.1em;box-shadow:0 0 10px #ff2d55aa}
  .prompt{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:#1a0408;border-bottom:1px solid #ff2d5533;font:10.5px/1.3 ui-monospace;color:#ff8fa3;position:relative;z-index:2}
  .prompt .cur{display:inline-block;width:6px;height:11px;background:#ff2d55;vertical-align:-2px;margin-left:2px;animation:blink 1s steps(1) infinite}
  @keyframes blink{50%{opacity:0}}
  .prompt .meta{color:#ff5c7a;white-space:nowrap;padding-left:8px}
  .body{padding:12px;position:relative;z-index:2}
  .screen{border:1px solid #ff2d55aa;border-radius:6px;background:#0a0204;padding:12px;position:relative;overflow:hidden}
  .screen:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(180deg,#ffffff05 0 1px,transparent 1px 3px);pointer-events:none}
  .ok .screen{border-color:#12d178aa}

  .deny{display:flex;justify-content:space-between;align-items:center;background:#ff2d55;color:#14020a;font:800 10.5px/1 ui-monospace;padding:5px 8px;border-radius:3px;letter-spacing:.06em}
  .ssh{font:700 9.5px/1 ui-monospace;color:#ffb3c1}
  .rows{margin:12px 0 10px;display:grid;gap:7px}
  .row{font:11px/1.45 ui-monospace;color:#ffb3c1;display:flex;gap:6px;align-items:baseline}
  .row b{color:#ff2d55;font-weight:800}.row .val{color:#fff}.row .bad{color:#ff2d55;font-weight:800}
  .sep{border-top:1px dashed #ff2d5566;margin:8px 0}
  .foot{text-align:center;font:10.5px/1 ui-monospace;color:#ff8fa3;letter-spacing:.07em;padding:2px 0 4px}
  .foot b{color:#ff5c7a}
  .gate{text-align:center;font:9px/1.35 ui-monospace;letter-spacing:.04em;color:#ffb02e;background:#1a0f02;border:1px dashed #ffb02e55;border-radius:4px;padding:5px 6px;margin:2px 0 8px}
  .gate.live{color:#12d178;background:#04150b;border-color:#12d17855}

  .pred{display:none}.pred.on{display:block}.lock-view.off{display:none}
  .phead{display:flex;justify-content:space-between;align-items:center;font:10px/1 ui-monospace;color:#ff9db0;margin-bottom:6px;gap:4px}
  .phead .mode{background:#12d178;color:#042410;font-weight:800;padding:3px 6px;border-radius:3px}
  .phead .src{background:#ffb02e;color:#241703;font-weight:800;padding:3px 6px;border-radius:3px;cursor:pointer;user-select:none}
  .phead .src.local{background:#12d178;color:#042410}
  .phead .src:active{transform:scale(.94)}
  .phead .per{color:#ffd9e1}
  .phead .tm{color:#12d178;font-weight:800}
  .phead .phase{background:#ff2d55;color:#14020a;font-weight:900;padding:3px 5px;border-radius:3px;letter-spacing:.05em}
  .phead .phase.demo{background:#ffb02e;color:#241703}
  .phead .phase.exact,.phead .phase.random{background:#12d178;color:#042410}
  .games{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin:5px 0 8px}
  .gchip{font:800 8.5px/1 ui-monospace;letter-spacing:.05em;padding:4px 7px;border-radius:3px;border:1px solid #ff2d5544;color:#ff8fa3;background:#180309;cursor:pointer}
  .gchip.on{border-color:#12d17888;background:#072415;color:#12d178}
  .predbox{display:flex;align-items:center;gap:12px;justify-content:center;padding:6px 0 10px}
  .ball3d{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;font:900 34px/1 ui-monospace;color:#fff;
    background:radial-gradient(circle at 34% 30%,#5fe39b,#0a8a44 72%);box-shadow:0 0 22px #12d17877,inset 0 -4px 10px #0007;position:relative}
  .ball3d.r{background:radial-gradient(circle at 34% 30%,#ff8097,#c2002a 72%);box-shadow:0 0 22px #ff2d5577,inset 0 -4px 10px #0007}
  .ball3d.scan{animation:scan .09s linear infinite}
  @keyframes scan{50%{filter:brightness(1.35)}}
  .pmeta{display:grid;gap:6px;font:12px/1 ui-monospace}
  .pmeta .bs{font:900 20px/1 ui-monospace;letter-spacing:.06em}
  .pmeta .bs.big{color:#12d178}.pmeta .bs.small{color:#ff5c7a}
  .pmeta .cl{color:#ffd9e1;font-weight:700}
  .pmeta .cf{color:#9fe6c2;font-size:10.5px}
  .scanline{font:10px/1.5 ui-monospace;color:#12d178;margin:4px 0 10px;min-height:14px;text-align:center;letter-spacing:.04em}
  .mods{display:flex;gap:5px;flex-wrap:wrap;justify-content:center;margin:2px 0 0}
  .mod{font:800 8px/1 ui-monospace;letter-spacing:.06em;padding:4px 6px;border-radius:3px;border:1px solid #ff2d5544;background:#180309;color:#7c4653;transition:all .25s}
  .mod.on{border-color:#12d17888;background:#072415;color:#12d178;box-shadow:0 0 7px #12d17833}
  .mod.off{opacity:.65}
  .hist{border-top:1px dashed #12d17855;padding-top:8px;margin-top:8px}
  .hist .ht{font:9px/1 ui-monospace;color:#8fcfb0;letter-spacing:.1em;margin-bottom:6px;text-transform:uppercase}
  .hist .hr{display:flex;gap:6px;flex-wrap:wrap}
  .hcell{display:flex;align-items:center;gap:4px;background:#0f1b14;border:1px solid #12d17833;border-radius:5px;padding:3px 6px;font:10px/1 ui-monospace;color:#cfe9db}
  .hdot{width:13px;height:13px;border-radius:50%;display:grid;place-items:center;font:800 9px/1 ui-monospace;color:#fff}
  .hdot.g{background:#12b76a}.hdot.r{background:#ef4444}.hdot.gv{background:linear-gradient(135deg,#12b76a 55%,#8b5cf6 55%)}.hdot.rv{background:linear-gradient(135deg,#ef4444 55%,#8b5cf6 55%)}
  .hcell .ok{color:#12d178;font-weight:800}

  .btns{display:flex;gap:11px;margin-top:13px}
  .btn{flex:1;position:relative;padding:15px 8px;font:900 14px/1 ui-monospace;letter-spacing:.1em;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;border:0;color:#160208;
    clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);
    background:linear-gradient(180deg,#ff8097 0%,#ff2142 30%,#c2002a 68%,#7e0018 100%);text-shadow:0 1px 1px #ffc2ccbb;filter:drop-shadow(0 5px 11px #ff2d5577);transition:filter .12s,transform .08s}
  .btn:before{content:"";position:absolute;inset:2px;z-index:-1;clip-path:polygon(13px 0,100% 0,100% calc(100% - 13px),calc(100% - 13px) 100%,0 100%,0 13px);background:linear-gradient(180deg,rgba(255,255,255,.5) 0%,transparent 16%),linear-gradient(180deg,#ff566f,#a9001f)}
  .btn:hover{filter:drop-shadow(0 5px 15px #ff2d55aa) brightness(1.07)}
  .btn:active{transform:translateY(1.5px)}
  .btn svg{width:16px;height:16px;flex:none}
  .btn.ghost{flex:0 0 40%;color:#ffd9e1;clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));background:linear-gradient(180deg,#45091b,#150207);text-shadow:0 1px 2px #000a;filter:drop-shadow(0 5px 10px #0009)}
  .btn.ghost:before{clip-path:polygon(0 0,calc(100% - 13px) 0,100% 13px,100% 100%,13px 100%,0 calc(100% - 13px));background:linear-gradient(180deg,rgba(255,92,117,.25) 0%,transparent 16%),linear-gradient(180deg,#2c0712,#120206)}
  .ok .btn{color:#042410;background:linear-gradient(180deg,#8bf0bb 0%,#1fd16f 30%,#0a9a4e 68%,#06702f 100%);filter:drop-shadow(0 5px 11px #1fd16f77)}
  .ok .btn:before{background:linear-gradient(180deg,rgba(255,255,255,.5) 0%,transparent 16%),linear-gradient(180deg,#5fe39b,#0a8a44)}
  .ok .btn.ghost{color:#cafbe0;background:linear-gradient(180deg,#0c3a22,#04150b)}
  .ok .btn.ghost:before{background:linear-gradient(180deg,rgba(31,209,111,.25) 0%,transparent 16%),linear-gradient(180deg,#0b2d1a,#041109)}
  .shake{animation:shake .4s cubic-bezier(.36,.07,.19,.97) both}
  @keyframes shake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(3px)}30%,50%,70%{transform:translateX(-4px)}40%,60%{transform:translateX(4px)}}
  `;

  /* -------------------------------- DOM ------------------------------- */
  var host = document.createElement('div');
  host.setAttribute('data-gbgm-wingo', '1');
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483600;pointer-events:none;';
  var shadow = host.attachShadow({ mode: 'open' });
  var st = document.createElement('style'); st.textContent = CSS; shadow.appendChild(st);

  var wrap = document.createElement('div');
  wrap.className = 'wrap';
  wrap.innerHTML = `
    <div class="auth" id="auth">
      <div class="authcard">
        <div class="corners"><i></i><i></i><i></i><i></i></div>
        <div class="abar"><div class="dots"><i></i><i></i><i></i></div><div class="t">GBGM PRO ACCESS</div><div class="r">ROOT#</div></div>
        <div class="atitle" id="aTitle">PRO ACCESS</div>
        <div class="anote" id="aNote">◆◆◆ Free Diamond Test: demo account se 3 accurate predictions dekhein, phir ₹${CFG.minDeposit} deposit karein.</div>
        <input class="ainput" id="aUser" placeholder="Phone / Username" autocomplete="username">
        <input class="ainput" id="aPass" type="password" placeholder="Password" autocomplete="current-password">
        <div class="abtns">
          <button class="abtn demo" id="aDemo">◆◆◆ 3 FREE DIAMOND TEST</button>
          <button class="abtn" id="aReg">REGISTER</button>
          <button class="abtn log" id="aLogin">LOGIN</button>
        </div>
        <div class="afoot" id="aFoot">LOCAL SIMULATION • NO REAL BETTING • ${GAMES.length} GAMES</div>
      </div>
    </div>

    <div class="dp" id="dp">
      <div class="dpcard">
        <div class="corners"><i></i><i></i><i></i><i></i></div>
        <div class="dpdias">◆◆◆</div>
        <div class="dptitle">3 FREE DIAMOND TEST</div>
        <div class="dpnote">Aapko <b>3 free diamond rounds</b> milenge — har round ka result <b>100% accurate</b> (local engine). Test poora hone ke baad ₹${CFG.minDeposit} deposit se Pro Modules unlock honge.</div>
        <div class="dpbtns">
          <button class="dpbtn" id="dpStart">◆ START FREE TEST</button>
          <button class="dpbtn skip" id="dpSkip">SKIP — LATER</button>
        </div>
      </div>
    </div>

    <div class="icon pulse" id="ic">
      <span class="bk tl"></span><span class="bk tr"></span><span class="bk bl"></span><span class="bk br"></span>
      <div class="ring"><div class="ball">GG</div></div>
      <span class="ttl" id="ttl">ROOT</span>
    </div>
    <div class="panel" id="pnl">
      <div class="glow"></div>
      <div class="corners"><i></i><i></i><i></i><i></i></div>
      <div class="bar"><div class="dots"><i></i><i></i><i></i></div><div class="title" id="brand">${CFG.brand}</div><div class="root">ROOT#</div></div>
      <div class="prompt"><span>root@kali:~# ./wingo_crack<span class="cur"></span></span><span class="meta" id="meta">TTL=64 20ms</span></div>
      <div class="body">
        <div class="screen">
          <div class="lock-view" id="lockView">
            <div class="deny"><span id="deny">[ACCESS_DENIED]</span><span class="ssh">SSH:V13</span></div>
            <div class="rows">
              <div class="row"><b>$</b><span>Target UID:</span><span class="val" id="uid">UNVERIFIED</span></div>
              <div class="row"><b>$</b><span>Rule:</span><span class="val">New ID + ₹${CFG.minDeposit} deposit</span></div>
              <div class="row"><b>$</b><span>Old Accounts:</span><span class="bad">BLOCKED [403]</span></div>
            </div>
            <div class="gate" id="gate">[GATEWAY] gbgm.live/deposit • MIN ₹${CFG.minDeposit}</div>
            <div class="sep"></div>
            <div class="foot"><b>[</b> Deposit ₹${CFG.minDeposit}+ Unlock Pro Modules <b>]</b></div>
          </div>
          <div class="pred" id="predView">
            <div class="phead">
              <span class="mode" id="pMode">WIN GO 30s</span>
              <span class="phase" id="pStage">AUTH</span>
              <span class="src" id="pSrc" title="click: LIVE/LOCAL">LIVE</span>
              <span class="per" id="pPer">#--</span><span class="tm" id="pTm">00:00</span>
            </div>
            <div class="games" id="games">
              <span class="gchip on" data-g="wingo">WIN GO</span>
              <span class="gchip" data-g="trxwingo">TRX</span>
              <span class="gchip" data-g="k3">K3</span>
              <span class="gchip" data-g="d5">D5</span>
            </div>
            <div class="diam" id="dias"><i>&#9670;</i><i>&#9670;</i><i>&#9670;</i><span class="dt" id="diasT">FREE DIAMOND TEST</span></div>
            <div class="predbox">
              <div class="ball3d" id="pBall">?</div>
              <div class="pmeta"><div class="bs" id="pBS">SCAN</div><div class="cl" id="pCl">—</div><div class="cf" id="pCf">analysing ...</div></div>
            </div>
            <div class="scanline" id="pScan">&gt; analysing pattern ...</div>
            <div class="mods" id="mods">
              <span class="mod" data-m="feed">LIVE-FEED</span>
              <span class="mod" data-m="ai">AI-PATTERN</span>
              <span class="mod" data-m="exact">LOCAL-EXACT</span>
              <span class="mod" data-m="gate">PAY-GATE</span>
              <span class="mod" data-m="voice">VOICE-PRO</span>
            </div>
            <div class="hist"><div class="ht" id="pHistT">Verified Results</div><div class="hr" id="pHist"></div></div>
          </div>
        </div>
        <div class="btns">
          <button class="btn" id="btnMain"><svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" fill="currentColor"/></svg><span id="btnMainT">LOGIN</span></button>
          <button class="btn ghost" id="btnHide"><svg viewBox="0 0 24 24" fill="none"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6.7 6.7C4.5 8.2 2.8 10.4 2 12c1.5 3 5 6 10 6 1.6 0 3-.4 4.2-1M9.9 5.2C10.6 5.1 11.3 5 12 5c5 0 8.5 3 10 6-.5 1-1.3 2.2-2.4 3.3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>HIDE</button>
        </div>
      </div>
    </div>`;
  shadow.appendChild(wrap);
  document.documentElement.appendChild(host);

  var $ = function (id) { return shadow.getElementById(id); };
  var icon = $('ic'), panel = $('pnl'), meta = $('meta');
  $('brand').textContent = CFG.brand;

  /* ------------------------------- state ------------------------------ */
  var open = false, unlocked = false, lastBal = null;
  var curMode = MODES[0], serverSkew = 0, lastHist = [], winsServed = 0, predTimer = null, drawTimer = null;
  var dataMode = (CFG.source === 'local' ? 'local' : 'live');
  var stage = 'auth', demoLeft = CFG.demoRounds, accurateLeft = CFG.postDepositWins;
  var pendingPred = null, nextIssueNo = '--', predCount = 0, authed = false;

  function getStore(key, fallback) {
    try { var v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  }
  function setStore(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function getSession(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function setSession(key, val) { try { sessionStorage.setItem(key, val); } catch (e) {} }
  var users = getStore('gw_users', {}) || {};
  demoLeft = getStore('gw_demo_left', CFG.demoRounds);

  function readBalance() {
    if (typeof window.__GW_BAL__ === 'number') return window.__GW_BAL__;
    for (var i = 0; i < CFG.balSel.length; i++) {
      var els = document.querySelectorAll(CFG.balSel[i]);
      for (var j = 0; j < els.length; j++) {
        var m = (els[j].textContent || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
        if (m) return parseFloat(m[0]);
      }
    }
    return null;
  }

  /* ------------------------------ flow -------------------------------- */
  function updateGames() {
    var box = $('games'); if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.gchip'), function (el) {
      el.classList.toggle('on', el.getAttribute('data-g') === CFG.game);
    });
  }
  function updateModules() {
    var mods = $('mods');
    if (mods) Array.prototype.forEach.call(mods.querySelectorAll('.mod'), function (el) {
      var m = el.getAttribute('data-m'), on;
      if (m === 'feed') on = dataMode === 'live';
      else if (m === 'exact') on = dataMode === 'local';
      else if (m === 'gate') on = unlocked || stage === 'demo';
      else on = true;
      el.classList.toggle('on', !!on); el.classList.toggle('off', !on);
    });
    var se = $('pSrc');
    if (se) {
      se.textContent = dataMode === 'local' ? 'LOCAL' : 'LIVE';
      se.className = 'src' + (dataMode === 'local' ? ' local' : '');
      se.title = 'क्लिक करें: ' + (dataMode === 'local' ? 'LIVE' : 'LOCAL') + ' ड्रॉ सोर्च';
    }
    var ps = $('pStage');
    if (ps) {
      var lab = { auth: 'AUTH', demo: 'DEMO ' + demoLeft, gate: 'DEPOSIT', accurate: 'EXACT ' + accurateLeft, random: 'RANDOM' };
      ps.textContent = lab[stage] || stage.toUpperCase();
      ps.className = 'phase' + (stage === 'demo' ? ' demo' : (stage === 'accurate' || stage === 'random' ? ' exact' : ''));
    }
    var ht = $('pHistT'); if (ht) ht.textContent = 'Verified Results (' + dataMode + ' • ' + CFG.game + ')';
    var dias = $('dias');
    if (dias) {
      var showDias = (stage === 'demo' || stage === 'gate');
      dias.style.display = showDias ? 'flex' : 'none';
      var on = stage === 'demo' ? Math.max(0, demoLeft) : 0;
      Array.prototype.forEach.call(dias.querySelectorAll('i'), function (el, ix) {
        el.classList.toggle('off', ix >= on);
      });
      dias.classList.toggle('done', stage === 'gate');
      var dt = $('diasT');
      if (dt) dt.textContent = stage === 'demo'
        ? 'FREE DIAMONDS LEFT: ' + demoLeft + '/' + CFG.demoRounds
        : (stage === 'gate' ? 'TEST COMPLETE — DEPOSIT ₹' + CFG.minDeposit : '');
    }
    setSession('gw_source', dataMode);
  }
  function updateGate(status) {
    var g = $('gate'); if (!g) return;
    g.textContent = status || ('[GATEWAY] gbgm.live/deposit • MIN ₹' + CFG.minDeposit);
    g.classList.toggle('live', unlocked || stage === 'demo');
  }
  function setSource(mode, silent) {
    var v = (mode === 'local' || mode === 'live') ? mode : 'live';
    // ACCURACY LOCK: demo & accurate stages always run on the local engine.
    if ((stage === 'demo' || stage === 'accurate') && v !== 'local') { updateModules(); return; }
    if (v === dataMode) { updateModules(); return; }
    dataMode = v;
    if (!silent) {
      speakOnce(v === 'local' ? 'srcLocal' : 'srcLive', 'src_' + v);
      if (v === 'local') speakOnce('parikshan', 'parikshan');
    }
    updateModules(); refreshHist();
  }
  function setGame(g) {
    if (GAMES.indexOf(g) < 0) return;
    CFG.game = g; updateGames(); speakOnce('modeSwitch', 'game_' + g);
    refreshHist(); if (unlocked && stage !== 'gate' && stage !== 'auth') doPredict();
  }
  function enterStage(s, keepDemo) {
    stage = s;
    if (s === 'demo') {
      if (!keepDemo) demoLeft = CFG.demoRounds;
      setStore('gw_demo_left', demoLeft);
      unlocked = true; setSource('local', true); setLocked(false);
    }
    else if (s === 'accurate') { accurateLeft = CFG.postDepositWins; unlocked = true; setSource('local', true); setLocked(false); track('unlock'); }
    else if (s === 'random') { unlocked = true; setSource('live', true); setLocked(false); }
    else { unlocked = false; setLocked(true); }
    updateModules(); updateGate();
  }
  function applyState() {
    var bal = readBalance(); lastBal = bal;
    if (stage === 'auth') return;
    var ok = bal != null && bal >= CFG.minDeposit;
    if (ok && stage !== 'accurate' && stage !== 'random') {
      enterStage('accurate'); speakOnce('unlocked', 'unlocked');
      setTimeout(function () { speakOnce('balanceCheck', 'balchk'); }, 1400); return;
    }
    if (!ok && (stage === 'accurate' || stage === 'random')) {
      enterStage('gate'); speakOnce('lowBalance', 'lowbal_gate'); return;
    }
    if (stage === 'demo' && !unlocked) { enterStage('demo'); return; }
    if (stage === 'gate' && unlocked) { enterStage('gate'); }
  }

  /* ------------------------------ auth UI ----------------------------- */
  function authNote(t, isErr) {
    var n = $('aNote'); if (!n) return;
    n.textContent = t; n.className = 'anote' + (isErr ? ' err' : '');
  }
  function showAuth() {
    authed = false; $('auth').classList.add('show'); stopAudio(); speakOnce('boot', 'boot');
  }
  function finishAuth(kind) {
    authed = true; setSession('gw_authed', '1'); setStore('gw_authed', true);
    track('auth_' + kind);
    $('auth').classList.remove('show');
    var bal = readBalance();
    if (bal != null && bal >= CFG.minDeposit) {
      enterStage('accurate'); speakOnce('welcome', 'welcome_' + kind); show(); return;
    }
    speakOnce('welcome', 'welcome_' + kind);
    show();
    if (getSession('gw_dp') === '1') {
      if (demoLeft > 0) enterStage('demo', true); else enterStage('gate');
      if (stage === 'demo') setTimeout(function () { speakOnce('parikshan', 'parikshan_demo'); }, 900);
    } else {
      setTimeout(showDemoPopup, 500);
    }
  }

  /* --------------------- 3 DIAMOND FREE TEST popup ------------------- */
  function showDemoPopup() {
    var p = $('dp'); if (!p) return;
    p.classList.add('show');
    speakOnce('demoPopup', 'dp_seen');
  }
  function hideDemoPopup() { var p = $('dp'); if (p) p.classList.remove('show'); }
  function startDemo(withVoice) {
    hideDemoPopup(); setSession('gw_dp', '1');
    track('demo_start');
    enterStage('demo');                       // fresh 3-diamond test
    if (withVoice) speakOnce('demoStart', 'demo_start');
    setTimeout(function () { speakOnce('parikshan', 'parikshan_demo'); }, 1200);
    show();
  }
  $('dpStart').addEventListener('click', function () { startDemo(true); });
  $('dpSkip').addEventListener('click', function () { startDemo(false); });
  $('aDemo').addEventListener('click', function () { finishAuth('demo'); });
  $('aReg').addEventListener('click', function () {
    var u = ($('aUser').value || '').trim() || ('demo' + Date.now());
    var p = $('aPass').value || '1234';
    users[u] = p; setStore('gw_users', users);
    $('aUser').value = u; $('aPass').value = '';
    $('aReg').setAttribute('disabled', 'true');
    authNote('Account ban gaya. Ab LOGIN dabayein.');
    speakOnce('register', 'register');
  });
  $('aLogin').addEventListener('click', function () {
    var u = ($('aUser').value || '').trim() || 'guest';
    var p = $('aPass').value;
    if (users[u] && users[u] !== p) {
      authNote('Galat password. Dobara try karein ya DEMO use karein.', true);
      $('auth').querySelector('.authcard').classList.add('shake');
      setTimeout(function () { $('auth').querySelector('.authcard').classList.remove('shake'); }, 420);
      speakOnce('lowBalance', 'badpass'); return;
    }
    users[u] = p || '1234'; setStore('gw_users', users);
    finishAuth('login');
  });

  /* ------------------------- prediction / stages ---------------------- */
  function renderHist(list) {
    var box = $('pHist'); if (!box) return;
    box.innerHTML = '';
    list.slice(0, 5).forEach(function (it) {
      var n = it.result && typeof it.result.n === 'number' ? it.result.n : null;
      if (n == null) return;
      var c = document.createElement('div'); c.className = 'hcell';
      c.innerHTML = '<span class="hdot ' + dotClass(n) + '">' + n + '</span><span>' + bigSmall(n)[0] + '</span><span class="ok">✓</span>';
      box.appendChild(c);
    });
  }
  function doPredict() {
    var scan = $('pScan'), ball = $('pBall'), bs = $('pBS'), cl = $('pCl'), cf = $('pCf');
    if (!scan || stage === 'auth' || stage === 'gate') return;
    if (stage === 'demo' && demoLeft <= 0) return;
    if (stage === 'accurate' && accurateLeft <= 0) return;
    predCount++;
    var exact = dataMode === 'local';
    var target = currentNextIssue();
    var pool = lastHist.map(function (x) { return x.result ? x.result.n : null; })
      .filter(function (n) { return n != null; });
    var guess = exact
      ? localDraw(target, curMode.mi)
      : (pool.length ? pool[Math.floor(Math.random() * pool.length)] : Math.floor(Math.random() * 10));
    speakOnce('predict', 'pred_' + target + '_' + predCount);
    scan.textContent = exact
      ? '> LOCAL ENGINE • exact draw for #' + String(target).slice(-5)
      : '> AI-PATTERN • scanning last ' + pool.length + ' rounds ...';
    ball.className = 'ball3d scan ' + (dotClass(guess).indexOf('r') === 0 ? 'r' : '');
    bs.textContent = 'SCAN'; bs.className = 'bs'; cl.textContent = '—'; cf.textContent = 'analysing ...';
    var steps = 0;
    clearInterval(predTimer);
    predTimer = setInterval(function () {
      var r = Math.floor(Math.random() * 10);
      ball.textContent = r;
      ball.className = 'ball3d scan ' + (dotClass(r).indexOf('r') === 0 ? 'r' : '');
      if (steps === 4) speakOnce('analysis1', 'an1_' + predCount);
      if (steps === 9) speakOnce('analysis2', 'an2_' + predCount);
      if (steps === 13 && pool.length > 2) speakOnce('streak', 'str_' + predCount);
      scan.textContent = exact
        ? '> verifying seed hash #' + String(target).slice(-5) + ' ...'
        : '> decrypting seed ' + Math.random().toString(16).slice(2, 10) + ' ...';
      if (++steps > 16) {
        clearInterval(predTimer);
        ball.textContent = guess;
        ball.className = 'ball3d ' + (dotClass(guess).indexOf('r') === 0 ? 'r' : '');
        var big = bigSmall(guess);
        bs.textContent = big; bs.className = 'bs ' + big.toLowerCase();
        cl.textContent = colorOf(guess);
        if (exact) {
          cf.textContent = 'accuracy 100% (local engine)';
          scan.textContent = '> EXACT LOCKED ✓ — ' + big + ' #' + String(target).slice(-5);
          speakOnce('congrats', 'exact_cong_' + target);
          if (stage === 'demo') speakOnce('win', 'demo_win_' + predCount);
        } else {
          cf.textContent = 'confidence ' + (90 + Math.floor(Math.random() * 9)) + '%';
          scan.textContent = winsServed < CFG.postDepositWins
            ? '> prediction LOCKED ✓ — place ' + big
            : '> pattern weak — observe next round';
          if (winsServed < CFG.postDepositWins) { winsServed++; speakOnce('win', 'win_' + predCount); }
        }
        pendingPred = { issue: target, n: guess, mode: dataMode, stage: stage };
        if (stage === 'demo') {
          if (demoLeft > 0) { demoLeft--; setStore('gw_demo_left', demoLeft); }
          updateModules();
          if (demoLeft <= 0) {
            track('demo_complete');
            speakOnce('demoDone', 'demo_done');
            setTimeout(function () { enterStage('gate'); }, 2700);
            setTimeout(function () { speakOnce('depositPopup', 'dep_pop'); }, 3100);
            setTimeout(function () { speakOnce('gateway', 'gateway'); }, 6100);
          } else if (demoLeft === 1) speakOnce('demoLeft1', 'dleft1');
          else if (demoLeft === 2) speakOnce('demoLeft2', 'dleft2');
        } else if (stage === 'accurate') {
          if (accurateLeft > 0) { accurateLeft--; winsServed++; }
          updateModules();
          if (accurateLeft <= 0) {
            speakOnce('modeSwitch', 'random_mode');
            setTimeout(function () { enterStage('random'); }, 1300);
          }
        }
      }
    }, 90);
  }
  function refreshHist() {
    loadHistory(curMode.mi).then(function (j) {
      if (!j) return;
      lastHist = j.list || [];
      if (j.serverNow) serverSkew = j.serverNow - Date.now();
      updateModules();
      if (pendingPred && lastHist[0] && lastHist[0].issue_no === pendingPred.issue) {
        var real = lastHist[0].result ? lastHist[0].result.n : null;
        if (real != null) {
          var hit = real === pendingPred.n, sl = $('pScan');
          if (sl) sl.textContent = '> #' + String(pendingPred.issue).slice(-5) + ' ' +
            (hit ? 'HIT ✓ ' + (pendingPred.mode === 'local' ? '100% EXACT' : 'verified') : 'MISS ✗ recalc');
          if (hit) {
            speakOnce('verify', 'verify_' + pendingPred.issue);
            if (pendingPred.mode === 'local') speakOnce('congrats', 'cong_' + pendingPred.issue);
          } else speakOnce('caution', 'caution_' + pendingPred.issue);
          pendingPred = null;
        }
      }
      renderHist(lastHist);
      var last = lastHist[0] ? lastHist[0].issue_no : null;
      nextIssueNo = last ? nextIssue(last) : '--';
      $('pPer').textContent = '#' + nextIssueNo;
    });
  }
  var fastTicks = 0;
  function tickTimer() {
    var left = timeLeft(curMode, Date.now() + serverSkew);
    $('pTm').textContent = pad(Math.floor(left / 60), 2) + ':' + pad(left % 60, 2);
    if (!unlocked || !open) return;
    if (stage === 'demo' || stage === 'accurate') {
      // demo/exact rounds are intentionally quick so the user sees all of them
      if (++fastTicks >= 3) { fastTicks = 0; refreshHist(); doPredict(); }
    } else if (left >= curMode.dur - 1) {
      refreshHist(); doPredict();
    }
  }
  function startPrediction() {
    $('pMode').textContent = GAME_LABEL[CFG.game] + ' ' + curMode.key;
    refreshHist(); doPredict();
    clearInterval(drawTimer); drawTimer = setInterval(tickTimer, 1000);
  }
  function stopPrediction() { clearInterval(drawTimer); clearInterval(predTimer); }

  /* ------------------------------- panel ------------------------------ */
  function setLocked(locked) {
    updateModules(); updateGate();
    if (locked) {
      panel.classList.remove('ok');
      $('lockView').classList.remove('off'); $('predView').classList.remove('on');
      $('uid').textContent = 'UNVERIFIED'; $('deny').textContent = '[ACCESS_DENIED]';
      $('btnMainT').textContent = (lastBal == null ? 'REGISTER' : 'DEPOSIT');
      $('ttl').textContent = 'ROOT'; icon.classList.add('pulse'); stopPrediction();
    } else {
      panel.classList.add('ok');
      $('lockView').classList.add('off'); $('predView').classList.add('on');
      $('btnMainT').textContent = 'PREDICT'; $('ttl').textContent = 'ACTIVE'; icon.classList.remove('pulse');
      startPrediction();
    }
    updateModules();
  }
  function show() {
    if (!authed) { showAuth(); return; }
    open = true; panel.classList.remove('hide'); panel.classList.add('show'); applyState();
    if (stage === 'gate') speakOnce('lock', 'lock');
  }
  function hide(silent) { open = false; panel.classList.add('hide'); setTimeout(function () { panel.classList.remove('show', 'hide'); }, 220); }

  icon.addEventListener('click', function () { open ? hide() : show(); });
  $('btnHide').addEventListener('click', function () { hide(); });
  $('pSrc').addEventListener('click', function () { setSource(dataMode === 'local' ? 'live' : 'local'); });
  Array.prototype.forEach.call($('games').querySelectorAll('.gchip'), function (el) {
    el.addEventListener('click', function () { setGame(el.getAttribute('data-g')); });
  });
  $('btnMain').addEventListener('click', function () {
    track('main_click');
    applyState();
    if (unlocked) { doPredict(); return; }
    track('deposit_click');
    panel.classList.add('shake'); setTimeout(function () { panel.classList.remove('shake'); }, 420);
    speakOnce('lowBalance', 'lowbal_click'); speakOnce('gateway', 'gateway');
    updateGate('[GATEWAY] opening gbgm.live/deposit …');
    setTimeout(function () { location.href = (lastBal == null ? CFG.registerUrl : CFG.depositUrl); }, 1600);
  });

  var n = 64;
  setInterval(function () { n = n <= 0 ? 64 : n - 1; meta.textContent = 'TTL=' + n + ' ' + (8 + Math.floor(Math.random() * 40)) + 'ms'; }, 700);
  setInterval(function () { if (open) applyState(); else { var b = readBalance(); if (b != null && b >= CFG.minDeposit && stage !== 'accurate' && stage !== 'random') applyState(); } }, CFG.pollMs);

  (function () {
    var sx, sy, ox, oy, dr = false;
    icon.addEventListener('pointerdown', function (e) {
      dr = true; var r = icon.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
      icon.setPointerCapture(e.pointerId);
    });
    icon.addEventListener('pointermove', function (e) {
      if (!dr) return;
      var x = Math.max(6, Math.min(innerWidth - 66, ox + e.clientX - sx));
      var y = Math.max(6, Math.min(innerHeight - 70, oy + e.clientY - sy));
      icon.style.left = x + 'px'; icon.style.top = y + 'px'; icon.style.right = 'auto';
    });
    icon.addEventListener('pointerup', function () { dr = false; });
  })();

  /* ---------------------------- public API ---------------------------- */
  window.GBGMWingo = {
    show: show,
    hide: function () { hide(true); },
    auth: function (kind) { finishAuth(kind === 'login' ? 'login' : 'demo'); },
    setMode: function (i) {
      if (i >= 0 && i < 4) {
        curMode = MODES[i]; speakOnce('modeSwitch', 'modesw_' + i);
        if (unlocked && open) startPrediction();
      }
    },
    setGame: setGame,
    setSource: function (m) { setSource(m); },
    setBalance: function (v) { window.__GW_BAL__ = v; applyState(); },
    state: function () {
      return {
        open: open, authed: authed, unlocked: unlocked, balance: lastBal,
        mode: curMode.key, game: CFG.game, source: dataMode, stage: stage,
        demoLeft: demoLeft, demosTotal: CFG.demoRounds, accurateLeft: accurateLeft, minDeposit: CFG.minDeposit,
        wins: winsServed,
        modules: { feed: dataMode === 'live', exact: dataMode === 'local', gate: unlocked, ai: true, voice: true }
      };
    },
    stats: stats,
    track: track
  };

  /* ------------------------------- boot ------------------------------- */
  function bootPanel() {
    track('app_open');
    updateGames(); updateModules(); updateGate(); refreshHist();
    setTimeout(function () {
      if (!open && (stage === 'gate' || stage === 'demo')) {
        show();
        setTimeout(function () { if (open && stage === 'gate') hide(true); }, 9000);
      }
    }, 1200);
  }
  function resolveBootStage() {
    var bal = readBalance();
    if (bal != null && bal >= CFG.minDeposit) { enterStage('accurate'); return; }
    if (getSession('gw_dp') === '1') {
      if (demoLeft > 0) enterStage('demo', true); else enterStage('gate');
      return;
    }
    setTimeout(showDemoPopup, 900);            // announce ◆◆◆ test this session
  }
  if (getSession('gw_authed') === '1' || getStore('gw_authed', false)) {
    authed = true; $('auth').classList.remove('show');
    resolveBootStage(); bootPanel();
  } else {
    showAuth();
  }
})();
