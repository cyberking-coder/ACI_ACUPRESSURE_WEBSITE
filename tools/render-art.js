// Re-renders assets/img/*.webp from tools/art.html (needs Playwright + Chromium).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on('pageerror', e => { console.error(e); process.exitCode = 1; });
  await p.goto('file://' + path.join(__dirname, 'art.html'));
  const all = await p.$$eval('canvas', cs => cs.map(c => [c.id, c.toDataURL('image/webp', .84)]));
  for (const [id, d] of all) {
    const f = path.join(__dirname, '../assets/img', id + '.webp');
    fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(id, fs.statSync(f).size);
  }
  await b.close();
})();
