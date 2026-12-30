// Run after any change:  node tools/build-sw.mjs
// Lists every site file with a content hash so the app works offline and updates cleanly.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..'), out = [];
const skip = /^(\.git|\.nojekyll|tools|README|LICENSE|CREDITS|sw\.js|404\.html|\.nojekyll|icons\/(shot|card))/;
(function walk(dir) { for (const f of fs.readdirSync(path.join(root, dir)).sort()) { const p = path.posix.join(dir, f); if (skip.test(p)) continue; if (fs.statSync(path.join(root, p)).isDirectory()) walk(p); else out.push([p, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex').slice(0, 10)]); } })('');
const version = crypto.createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0, 8), sw = path.join(root, 'sw.js');
fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/^const VERSION = .*$/m, `const VERSION = '${version}';`).replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(out)};`));
console.log(version, out.length, 'files', (out.reduce((s, [p]) => s + fs.statSync(path.join(root, p)).size, 0) / 1e6).toFixed(2) + ' MB');
