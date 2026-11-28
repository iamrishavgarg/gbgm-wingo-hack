import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
const ROOT = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack';
const code = fs.readFileSync(path.join(ROOT, 'dist/gbgm-wingo.js'), 'utf8');
const hashN = (iss, seed) => {
  let v = (2166136261 ^ ((seed || 0) * 0x9e3779b1)) >>> 0;
  for (let i = 0; i < String(iss).length; i++) { v ^= String(iss).charCodeAt(i); v = Math.imul(v, 16777619) >>> 0; }
  v ^= v >>> 16; v = Math.imul(v, 2246822507) >>> 0; v ^= v >>> 13;
  return (v >>> 0) % 10;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function runMode(mi) {
  const html = `<!doctype html><html><body><div class="balc"><b class="balv">0.00</b></div></body></html>`;
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://gbgm.live/' });
  const { window } = dom; const { document } = window;
  window.fetch = () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) });
  window.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
  window.HTMLMediaElement.prototype.pause = function () {};
  window.eval(code);
  await wait(200);
  const sh = () => document.querySelector('[data-gbgm-wingo]').shadowRoot;
  document.querySelector('[data-gbgm-wingo]').shadowRoot.getElementById('aDemo').click();
  await wait(700);
  document.querySelector('[data-gbgm-wingo]').shadowRoot.getElementById('dpStart').click();
  await wait(500);
  window.GBGMWingo.setMode(mi);
  await wait(3500);
  const issue = sh().getElementById('pPer').textContent.replace('#', '');
  const ball = sh().getElementById('pBall').textContent;
  const expected = hashN(issue, mi);
  const ok = issue !== '--' && String(ball) === String(expected);
  return { mode: mi, issue, ball, expected, ok };
}
let allOk = true;
for (let mi = 0; mi <= 3; mi++) {
  const r = await runMode(mi);
  allOk = allOk && r.ok;
  console.log(`mode ${mi}: #${r.issue} ball=${r.ball} expected=${r.expected} -> ${r.ok ? 'EXACT' : 'MISMATCH'}`);
}
console.log(allOk ? '\\nALL 4 MODES EXACT' : '\\nSOME MODES MISMATCH');
process.exit(allOk ? 0 : 1);