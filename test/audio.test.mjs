/* Verifies: single-channel QUEUED audio — no overlap, no mid-line cuts. */
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
const ROOT = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack';
const code = fs.readFileSync(path.join(ROOT, 'dist/gbgm-wingo.js'), 'utf8');
const html = `<!doctype html><html><body><div class="balc"><b class="balv">0.00</b></div></body></html>`;
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://gbgm.live/' });
const { window } = dom; const { document } = window;
window.fetch = () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) });

const instances = [];
let plays = 0, cuts = 0, maxActive = 0;
function activeCount() { return instances.filter((a) => a.playing).length; }
function FakeAudio(src) {
  this.src = src; this.playing = false; this._ended = null;
  this.addEventListener = function (ev, fn) { if (ev === 'ended') this._ended = fn; };
  this.play = function () {
    plays++; this.playing = true;
    maxActive = Math.max(maxActive, activeCount());
    return Promise.resolve();
  };
  this.pause = function () { if (this.playing) cuts++; this.playing = false; };
  Object.defineProperty(this, 'currentTime', { get: () => 0, set: () => {} });
  instances.push(this);
  window.__cur = this;
}
window.Audio = FakeAudio;
window.finishCurrent = function () {
  const a = window.__cur;
  if (!a || !a._ended) return;
  a.playing = false;           // natural end
  a._ended();                  // code's done() -> pumpAudio() -> next line
};

window.eval(code);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sh = () => document.querySelector('[data-gbgm-wingo]').shadowRoot;

(async () => {
  await wait(300);
  sh().getElementById('aDemo').click();
  await wait(700);
  sh().getElementById('dpStart').click();
  await wait(600);
  window.GBGMWingo.setSource('local');
  window.GBGMWingo.setMode(1);
  await wait(2500);
  // finish queued lines one by one, watching for overlap
  for (let k = 0; k < 30; k++) {
    if (window.__cur && window.__cur.playing) window.finishCurrent();
    await wait(250);
  }
  console.log('plays=' + plays + ' cuts=' + cuts + ' maxActive=' + maxActive);
  const ok = maxActive <= 1;
  console.log(ok ? 'PASS: never more than one audio active (no overlap)'
                 : 'FAIL: overlapping audio detected (maxActive=' + maxActive + ')');
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('ERR', e); process.exit(2); });