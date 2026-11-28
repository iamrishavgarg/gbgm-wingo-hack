/* Headless end-to-end test of the GBGM Wingo Pro inject flow.
 * Covers: AUTH -> 3 DIAMOND popup -> 3 exact demos -> ₹2000 gate
 *         -> 2 exact rounds -> RANDOM, plus the accuracy source-lock.
 */
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const ROOT = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack';
const code = fs.readFileSync(path.join(ROOT, 'dist/gbgm-wingo.js'), 'utf8');

const html = `<!doctype html><html><body>
  <div class="balc"><span>Balance ₹</span><b class="balv">0.00</b></div>
</body></html>`;

const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://gbgm.live/' });
const { window } = dom;
const { document } = window;

// stubs: no network, no real audio playback
window.fetch = () => Promise.resolve({ ok: false, json: () => Promise.resolve({ ok: false }) });
window.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
window.HTMLMediaElement.prototype.pause = function () {};

const results = [];
function check(name, cond, detail) {
  results.push({ name, pass: !!cond, detail });
  console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sh = () => document.querySelector('[data-gbgm-wingo]').shadowRoot;
const state = () => window.GBGMWingo.state();

// run the inject
window.eval(code);

(async () => {
  await wait(400);

  // 1. AUTH screen with the 3-diamond CTA — and NO auto demo popup at startup
  check('auth screen visible', sh().getElementById('auth').classList.contains('show'));
  check('NO demo popup at boot', !sh().getElementById('dp').classList.contains('show'));
  check('stage stays auth at boot', state().stage === 'auth', 'stage=' + state().stage);
  check('DEMO button says 3 FREE DIAMOND TEST',
    /3 FREE DIAMOND TEST/.test(sh().getElementById('aDemo').textContent));

  // 2. clicking DEMO announces the popup
  sh().getElementById('aDemo').click();
  await wait(800);
  check('3 DIAMOND popup shown', sh().getElementById('dp').classList.contains('show'));
  check('popup title', sh().querySelector('.dptitle').textContent === '3 FREE DIAMOND TEST');
  check('popup mentions 100% accurate', /100% accurate/.test(sh().querySelector('.dpnote').textContent));

  // 3. start the free test
  sh().getElementById('dpStart').click();
  await wait(500);
  let s = state();
  check('stage = demo', s.stage === 'demo', 'stage=' + s.stage);
  check('3 diamonds left', s.demoLeft === 3, 'demoLeft=' + s.demoLeft);
  check('source = local (exact)', s.source === 'local', 'source=' + s.source);
  check('panel open', s.open === true);
  check('demonstrations locked at 3 total', s.demosTotal === 3, 'total=' + s.demosTotal);

  // 4. accuracy lock: cannot escape local during demo
  window.GBGMWingo.setSource('live');
  await wait(200);
  check('ACCURACY LOCK (demo): live switch rejected',
    state().source === 'local', 'source=' + state().source);

  // 5. first exact round: ball must equal deterministic hash of the period
  await wait(2200);
  const h = sh();
  const issue = h.getElementById('pPer').textContent.replace('#', '');
  const ball = h.getElementById('pBall').textContent;
  const hashN = (iss, seed) => {
    let v = (2166136261 ^ ((seed || 0) * 0x9e3779b1)) >>> 0;
    for (let i = 0; i < String(iss).length; i++) {
      v ^= String(iss).charCodeAt(i);
      v = Math.imul(v, 16777619) >>> 0;
    }
    v ^= v >>> 16; v = Math.imul(v, 2246822507) >>> 0; v ^= v >>> 13;
    return (v >>> 0) % 10;
  };
  check('EXACT: shown number == local engine hash',
    issue !== '--' && String(ball) === String(hashN(issue, 0)),
    '#' + issue + ' ball=' + ball + ' hash=' + hashN(issue, 0));
  check('diamonds counter in UI', /LEFT: [0-9]\/3/.test(h.getElementById('diasT').textContent),
    h.getElementById('diasT').textContent);

  // 6. let all 3 demos finish -> gate
  await wait(9500);
  s = state();
  check('after 3 demos -> gate stage', s.stage === 'gate', 'stage=' + s.stage);
  check('demos exhausted', s.demoLeft === 0, 'demoLeft=' + s.demoLeft);
  check('gate shows MIN ₹2000', /MIN ₹2000/.test(sh().getElementById('gate').textContent),
    sh().getElementById('gate').textContent);
  check('diamond test marked complete', /TEST COMPLETE/.test(sh().getElementById('diasT').textContent),
    sh().getElementById('diasT').textContent);

  // 7. deposit ₹2000 -> accurate stage (2 exact rounds)
  window.GBGMWingo.setBalance(2000);
  await wait(400);
  s = state();
  check('₹2000 unlock -> accurate stage', s.stage === 'accurate', 'stage=' + s.stage);
  check('accurate rounds = 2', s.accurateLeft === 2, 'accurateLeft=' + s.accurateLeft);
  window.GBGMWingo.setSource('live');
  await wait(200);
  check('ACCURACY LOCK (accurate): live switch rejected',
    state().source === 'local', 'source=' + state().source);

  // 8. 2 exact rounds then RANDOM (live feed)
  await wait(7000);
  s = state();
  check('after 2 exact -> random stage', s.stage === 'random', 'stage=' + s.stage);
  check('random stage uses live feed', s.source === 'live', 'source=' + s.source);
  check('wins counter advanced', s.wins >= 2, 'wins=' + s.wins);

  const failed = results.filter((r) => !r.pass);
  console.log('\n=== ' + (results.length - failed.length) + '/' + results.length + ' checks passed ===');
  if (failed.length) {
    console.log('FAILED: ' + failed.map((f) => f.name).join(' | '));
    process.exit(1);
  }
  process.exit(0);
})().catch((e) => { console.error('TEST ERROR', e); process.exit(2); });
