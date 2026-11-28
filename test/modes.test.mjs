import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
const ROOT = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack';
const code = fs.readFileSync(path.join(ROOT, 'dist/gbgm-wingo.js'), 'utf8');
const html = `<!doctype html><html><body><div class="balc"><b class="balv">0.00</b></div></body></html>`;
const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://gbgm.live/' });
const { window } = dom; const { document } = window;
window.fetch = () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) });
window.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
window.HTMLMediaElement.prototype.pause = function () {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sh = () => document.querySelector('[data-gbgm-wingo]').shadowRoot;
const st = () => window.GBGMWingo.state();
const hashN = (iss, seed) => {
  let v = (2166136261 ^ ((seed || 0) * 0x9e3779b1)) >>> 0;
  for (let i = 0; i < String(iss).length; i++) { v ^= String(iss).charCodeAt(i); v = Math.imul(v, 16777619) >>> 0; }
  v ^= v >>> 16; v = Math.imul(v, 2246822507) >>> 0; v ^= v >>> 13;
  return (v >>> 0) % 10;
};
window.eval(code);
(async () => {
  await wait(300);
  sh().getElementById('aDemo').click();
  await wait(700);
  sh().getElementById('dpStart').click();
  await wait(500);
  const results = [];
  for (let mi = 0; mi <= 3; mi++) {
    window.GBGMWingo.setMode(mi);
    await wait(3500);
    const issue = sh().getElementById('pPer').textContent.replace('#', '');
    const ball = sh().getElementById('pBall').textContent;
    const ok = issue !== '--' && String(ball) === String(hashN(issue, mi));
    results.push({ mode: mi, dur: st().modeDur, open: st().open, unlocked: st().unlocked, stage: st().stage, issue, ball, hash: hashN(issue, mi), exact: ok });
    console.log(`mode ${mi} (dur ${st().modeDur}s, open=${st().open}, unlocked=${st().unlocked}, stage=${st().stage}): #${issue} ball=${ball} hash=${hashN(issue, mi)} -> ${ok ? 'EXACT' : 'MISMATCH'}`);
    await wait(9000);
  }
  const failed = results.filter((r) => !r.exact);
  console.log('\\n' + (results.length - failed.length) + '/' + results.length + ' modes exact');
  if (failed.length) { console.log('FAILED modes: ' + failed.map((f) => f.mode).join(',')); console.log(JSON.stringify(failed, null, 2)); process.exit(1); }
  process.exit(0);
})().catch((e) => { console.error('ERR', e); process.exit(2); });