// ينسخ ملفات البرنامج (نفس ملفات الموقع بالظبط) جوه فولدر web عشان تتحط في برنامج ويندوز
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..'), out = path.join(__dirname, 'web');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const f of ['index.html', 'lens.html', 'upd.js', 'version.json', 'manifest.json', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(path.join(src, f), path.join(out, f));
}
console.log('web files copied');

// على GitHub: رقم نسخة البرنامج = رقم النسخة اللي في الشارة (مثلاً ٢٠٧) + رقم البناء، عشان كل تحديث ياخد رقم أكبر
if (process.env.GITHUB_RUN_NUMBER) {
  const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  const m = html.match(/id="vbN"[^>]*>[^<]*?([0-9٠-٩]+)\s*</);
  if (!m) throw new Error('version badge not found');
  const n = parseInt(m[1].replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660), 10);
  const pj = path.join(__dirname, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pj, 'utf8'));
  pkg.version = n + '.0.' + process.env.GITHUB_RUN_NUMBER;
  fs.writeFileSync(pj, JSON.stringify(pkg, null, 2) + '\n');
  console.log('version', pkg.version);
}
