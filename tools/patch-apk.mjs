import fs from 'node:fs';
import path from 'node:path';

const BASE = 'C:/Users/RISHAV GARG/Projects/_hacks/pakbaazi-hack/base-decompiled';
const WORK = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack/apk-build';
const INJECT = 'C:/Users/RISHAV GARG/Projects/_hacks/gbgm-wingo-hack/dist/gbgm-wingo.js';

const PKG_SLASH = 'com/pakbaazi/wrapper';
const PKG_DOT = 'com.pakbaazi.wrapper';
const NEW_SLASH = 'com/gbgm/wingo';
const NEW_DOT = 'com.gbgm.wingo';
const VERSION_CODE = '3';
const VERSION_NAME = '1.1';

const TEXT_EXT = new Set(['.smali', '.xml', '.yml', '.yaml', '.txt', '.properties', '.json']);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

function replaceInTextFiles(dir, pairs) {
  let count = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== 'original') walk(p); continue; }
      if (!TEXT_EXT.has(path.extname(e.name))) continue;
      let s = fs.readFileSync(p, 'utf8');
      let out = s;
      for (const [a, b] of pairs) out = out.split(a).join(b);
      if (out !== s) { fs.writeFileSync(p, out, 'utf8'); count++; }
    }
  };
  walk(dir);
  return count;
}

// 1. fresh copy from the untouched decompiled base
fs.rmSync(WORK, { recursive: true, force: true });
copyDir(BASE, WORK);
console.log('copied base ->', WORK);

// 2. global text rewrites (package, bridge, host, UA, startup line)
const pairs = [
  [PKG_SLASH, NEW_SLASH],
  [PKG_DOT, NEW_DOT],
  ['"https://pakbaazi.com/login"', '"https://gbgm.live/login"'],
  ['"pakbaazi.com"', '"gbgm.live"'],
  ['".pakbaazi.com"', '".gbgm.live"'],
  [' PakbaaziApp/1.0', ' GBGMApp/1.0'],
  ['PakbaaziApp', 'GBGMApp'],
  ['"PakApp"', '"GBGMApp"'],
  ['PakApp', 'GBGMApp'],
  ['Is hack mode ko active karne ke liye, naye number se account register karein. Aap purane account par hack active nahi kar sakte.',
   'GBGM Pro module chalane ke liye naye number se account banayein. Kam se kam ₹2,000 deposit karke hack unlock karein.']
];
const changed = replaceInTextFiles(WORK, pairs);
console.log('text files rewritten:', changed);

// 3. rename smali package directory
const oldDir = path.join(WORK, 'smali', 'com', 'pakbaazi', 'wrapper');
const newDir = path.join(WORK, 'smali', 'com', 'gbgm', 'wingo');
if (!fs.existsSync(oldDir)) throw new Error('old smali dir missing: ' + oldDir);
fs.mkdirSync(path.dirname(newDir), { recursive: true });
fs.rmSync(newDir, { recursive: true, force: true });
fs.renameSync(oldDir, newDir);
const oldParent = path.join(WORK, 'smali', 'com', 'pakbaazi');
if (fs.existsSync(oldParent) && fs.readdirSync(oldParent).length === 0) fs.rmdirSync(oldParent);
console.log('smali package ->', NEW_SLASH);

// 4. manifest: package + version bump + brand
const manifest = path.join(WORK, 'AndroidManifest.xml');
let mf = fs.readFileSync(manifest, 'utf8');
mf = mf.replace(/android:versionCode="[^"]*"/g, '').replace(/android:versionName="[^"]*"/g, '');
mf = mf.replace(/package="[^"]*"/, 'package="' + NEW_DOT + '"');
mf = mf.replace('<manifest ', '<manifest android:versionCode="' + VERSION_CODE + '" android:versionName="' + VERSION_NAME + '" ');
mf = mf.replace(/android:label="[^"]*"/g, 'android:label="GBGM Wingo Pro"');
fs.writeFileSync(manifest, mf, 'utf8');

// 5. apktool.yml version info
const yml = path.join(WORK, 'apktool.yml');
let y = fs.readFileSync(yml, 'utf8');
y = y.replace(/^apkFileName:.*$/m, 'apkFileName: GBGM-Wingo-Pro-v' + VERSION_NAME + '.apk');
y = y.replace(/^  versionCode:.*$/m, '  versionCode: ' + VERSION_CODE);
y = y.replace(/^  versionName:.*$/m, '  versionName: ' + VERSION_NAME);
fs.writeFileSync(yml, y, 'utf8');
console.log('manifest/yml ->', NEW_DOT, VERSION_NAME, '(code ' + VERSION_CODE + ')');

// 6. strings.xml app name
const strp = path.join(WORK, 'res/values/strings.xml');
if (fs.existsSync(strp)) {
  let sx = fs.readFileSync(strp, 'utf8');
  sx = sx.replace(/(<string name="app_name">)[^<]*(<\/string>)/, '$1GBGM Wingo Pro$2');
  fs.writeFileSync(strp, sx, 'utf8');
}

// 7. inject asset
const dstAsset = path.join(WORK, 'assets/pb-inject.js');
fs.copyFileSync(INJECT, dstAsset);
console.log('inject replaced:', fs.statSync(dstAsset).size, 'bytes');

// 8. sanity: no stale identifiers
const allText = [];
const collect = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'original') collect(p); }
    else if (TEXT_EXT.has(path.extname(e.name))) allText.push([p, fs.readFileSync(p, 'utf8')]);
  }
};
collect(WORK);
const stale = allText.filter(([, s]) => /pakbaazi|PakApp|PakbaaziApp/i.test(s)).map(([p]) => p);
if (stale.length) throw new Error('stale identifiers remain: ' + stale.join(', '));
console.log('PATCH OK — no stale identifiers');
