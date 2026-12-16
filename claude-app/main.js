{
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const toLat = s => String(s).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
const UPD = 'https://raw.githubusercontent.com/mohamedgipril1792022-code/pdf-tool./main/';
let D = null, SEP = '\\', HOME = '', DATA = '', TMP = '', F = null, RUNV = 0, LENS = '', CUR = null;

$('ver').onclick = () => { $('vers').hidden = !$('vers').hidden; };

// ---------- رسايل صغيرة ونوافذ سؤال ----------
function toast(msg, actions, ms) {
  const t = document.createElement('div'); t.className = 'toast';
  const m = document.createElement('div'); m.textContent = msg; t.appendChild(m);
  if (actions && actions.length) {
    const r = document.createElement('div'); r.className = 'row';
    for (const [label, fn] of actions) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { fn(); t.remove(); }; r.appendChild(b); }
    const x = document.createElement('button'); x.type = 'button'; x.textContent = 'تمام'; x.onclick = () => t.remove(); r.appendChild(x);
    t.appendChild(r);
  }
  $('toasts').appendChild(t);
  if (ms !== 0) setTimeout(() => t.remove(), ms || (actions && actions.length ? 20000 : 7000));
}
let dlgBusy = Promise.resolve();
function dialog(msg, kind, def) { // kind: 'c' سؤال نعم/لا، 'p' اكتب، 'a' رسالة
  const run = () => new Promise(res => {
    $('dlgM').textContent = msg; const inp = $('dlgI'); inp.hidden = kind !== 'p'; inp.value = def == null ? '' : def;
    const B = $('dlgB'); B.textContent = '';
    const close = v => { $('dlg').hidden = true; document.removeEventListener('keydown', key, true); res(v); };
    const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = kind === 'c' ? 'نعم' : 'تمام';
    ok.onclick = () => close(kind === 'p' ? inp.value : true);
    B.appendChild(ok);
    if (kind !== 'a') { const no = document.createElement('button'); no.type = 'button'; no.className = 'sec'; no.textContent = kind === 'c' ? 'لا' : 'إلغاء'; no.onclick = () => close(kind === 'c' ? false : null); B.appendChild(no); }
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(kind === 'c' ? false : kind === 'a' ? true : null); } else if (e.key === 'Enter') { e.preventDefault(); ok.click(); } };
    document.addEventListener('keydown', key, true);
    $('dlg').hidden = false; (inp.hidden ? ok : inp).focus();
  });
  const p = dlgBusy.then(run); dlgBusy = p.catch(() => {}); return p;
}

// ---------- مسارات ----------
const join = (...a) => a.filter(x => x != null && x !== '').map((p, i) => i ? String(p).replace(/^[\\/]+|[\\/]+$/g, '') : String(p).replace(/[\\/]+$/, '')).join(SEP).replace(/[\\/]/g, SEP);
const baseName = p => String(p).replace(/[\\/]+$/, '').split(/[\\/]/).pop();
const safeName = n => String(n || 'ملف').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim() || 'ملف';
const q1 = s => "'" + String(s).replace(/'/g, "''") + "'";
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- البيانات: ملف على الكمبيوتر بدل ذاكرة المتصفح ----------
const LS = {
  M: new Map(), wins: new Set(), ks: null, dirty: false, timer: 0, saving: null, again: false, warned: false,
  get(k) { k = String(k); return LS.M.has(k) ? LS.M.get(k) : null; },
  set(k, v, src) { k = String(k); v = String(v); const o = LS.get(k); if (o === null) LS.ks = null; LS.M.set(k, v); LS.save(); if (o !== v) LS.fire(src, k, o, v); },
  del(k, src) { k = String(k); if (!LS.M.has(k)) return; const o = LS.M.get(k); LS.M.delete(k); LS.ks = null; LS.save(); LS.fire(src, k, o, null); },
  clear(src) { LS.M.clear(); LS.ks = null; LS.save(); LS.fire(src, null, null, null); },
  key(i) { if (!LS.ks) LS.ks = [...LS.M.keys()]; i = Math.floor(+i); return i >= 0 && i < LS.ks.length ? LS.ks[i] : null; },
  keys() { return [...LS.M.keys()]; },
  size() { return LS.M.size; },
  fire(src, key, oldValue, newValue) {
    for (const w of LS.wins) {
      if (w === src) continue;
      try { if (w.closed) { LS.wins.delete(w); continue; } w.dispatchEvent(new w.StorageEvent('storage', { key, oldValue, newValue, url: '' })); } catch (e) { LS.wins.delete(w); }
    }
  },
  save() { LS.dirty = true; clearTimeout(LS.timer); LS.timer = setTimeout(() => LS.flush(), 600); },
  flush() {
    if (!F) return Promise.resolve();
    if (LS.saving) { LS.again = true; return LS.saving; }
    if (!LS.dirty) return Promise.resolve();
    LS.dirty = false;
    const txt = JSON.stringify(Object.fromEntries(LS.M));
    LS.saving = (async () => {
      await D.fs.writeFile(F.tmp, txt, 'utf8');
      if (await D.fs.exists(F.main)) await D.fs.copyFile(F.main, F.bak).catch(() => {});
      try { await D.fs.rename(F.tmp, F.main); } catch (e) { await D.fs.writeFile(F.main, txt, 'utf8'); D.fs.rm(F.tmp, { force: true }).catch(() => {}); }
      daily();
    })().catch(e => { LS.dirty = true; if (!LS.warned) { LS.warned = true; toast('⚠ ماقدرتش أحفظ البيانات في الملف: ' + (e.message || e) + ' — هحاول تاني.', null, 15000); } setTimeout(() => LS.save(), 5000); })
      .finally(() => { LS.saving = null; if (LS.again) { LS.again = false; LS.flush(); } });
    return LS.saving;
  }
};
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
let lastDaily = '';
async function daily() {
  const t = today(); if (lastDaily === t) return; lastDaily = t;
  try {
    const dir = join(DATA, 'نسخ يومية'); await D.fs.mkdir(dir, { recursive: true });
    const p = join(dir, 'بيانات ' + t + '.json');
    if (!(await D.fs.exists(p))) await D.fs.copyFile(F.main, p);
    const old = (await D.fs.readdir(dir)).filter(e => e.isFile && /^بيانات \d{4}-\d\d-\d\d\.json$/.test(e.name)).map(e => e.name).sort();
    for (const n of old.slice(0, Math.max(0, old.length - 14))) D.fs.rm(join(dir, n), { force: true }).catch(() => {});
  } catch (e) { lastDaily = ''; }
}
async function loadData() {
  for (const p of [F.main, F.tmp, F.bak]) {
    try { const o = JSON.parse(await D.fs.readFile(p, 'utf8')); if (o && typeof o === 'object') { LS.M = new Map(Object.entries(o).map(([k, v]) => [k, String(v)])); return p; } } catch (e) {}
  }
  return null;
}

// ---------- نوافذ ويندوز لاختيار مجلد/ملف ----------
function b64u16(s) { let bin = ''; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); bin += String.fromCharCode(c & 255, c >> 8); } return btoa(bin); }
async function ps(script, timeout) {
  const enc = b64u16('[Console]::OutputEncoding=[Text.Encoding]::UTF8;' + script);
  const r = await D.childProcess.exec('powershell -NoProfile -STA -ExecutionPolicy Bypass -EncodedCommand ' + enc, { timeout: timeout || 900000 });
  if (r.code !== 0 && !(r.stdout || '').trim()) throw new Error((r.stderr || 'powershell').trim().slice(0, 200));
  return (r.stdout || '').trim();
}
const OWNER = "Add-Type -AssemblyName System.Windows.Forms;$o=New-Object System.Windows.Forms.Form;$o.TopMost=$true;$o.ShowInTaskbar=$false;";
async function typedPath(msg, def) { const p = await dialog(msg + '\n(افتح الفولدر، دوس على شريط العنوان فوق، انسخ المسار والصقه هنا)', 'p', def); return p && p.trim() ? p.trim().replace(/^"|"$/g, '') : null; }
async function pickFolder() {
  const start = LS.get('pt:lastfolder') || '';
  let p = null;
  if (SEP === '\\') {
    toast('اختار المجلد من الشباك اللي فتح (ممكن يكون ورا البرنامج).');
    try { p = await ps(OWNER + "$f=New-Object System.Windows.Forms.FolderBrowserDialog;$f.Description='اختار المجلد';$f.ShowNewFolderButton=$true;" + (start ? '$f.SelectedPath=' + q1(start) + ';' : '') + "if($f.ShowDialog($o) -eq 'OK'){$f.SelectedPath}"); }
    catch (e) { p = await typedPath('ماقدرتش أفتح شباك اختيار المجلد. اكتب مسار المجلد:', start); }
  } else p = await typedPath('اكتب مسار المجلد:', start);
  if (p) { if (!(await D.fs.exists(p))) { toast('المجلد ده مش موجود: ' + p); return null; } LS.set('pt:lastfolder', p); }
  return p || null;
}
async function pickFiles(multi) {
  if (SEP !== '\\') { const p = await typedPath('اكتب مسار الملف:', ''); return p ? [p] : []; }
  try {
    const out = await ps(OWNER + "$f=New-Object System.Windows.Forms.OpenFileDialog;$f.Multiselect=$" + (multi ? 'true' : 'false') + ";if($f.ShowDialog($o) -eq 'OK'){$f.FileNames -join \"`n\"}");
    return out ? out.split(/\r?\n/).map(s => s.trim()).filter(Boolean) : [];
  } catch (e) { const p = await typedPath('اكتب مسار الملف:', ''); return p ? [p] : []; }
}
async function pickSave(name) {
  if (SEP !== '\\') return typedPath('اكتب مسار الملف اللي هيتحفظ:', join(HOME, 'Downloads', safeName(name)));
  try {
    const out = await ps(OWNER + "$f=New-Object System.Windows.Forms.SaveFileDialog;$f.FileName=" + q1(safeName(name || 'ملف')) + ";if($f.ShowDialog($o) -eq 'OK'){$f.FileName}");
    return out || null;
  } catch (e) { return typedPath('اكتب مسار الملف اللي هيتحفظ:', join(HOME, 'Downloads', safeName(name))); }
}

// ---------- الملفات اللي البرنامج بينزّلها ----------
async function uniquePath(dir, name) {
  const m = name.match(/^(.*?)(\.[^.]+)?$/); let p = join(dir, name), i = 1;
  while (await D.fs.exists(p)) p = join(dir, m[1] + ' (' + (i++) + ')' + (m[2] || ''));
  return p;
}
async function saveFile(name, blob) {
  name = safeName(name);
  try {
    const dir = join(HOME, 'Downloads');
    await D.fs.mkdir(dir, { recursive: true }).catch(() => {});
    const p = await uniquePath(dir, name);
    await D.fs.writeFile(p, new Uint8Array(await blob.arrayBuffer()));
    toast('✓ اتحفظ «' + baseName(p) + '» في التنزيلات (Downloads)',
      [['افتحه', () => D.shell.openPath(p).catch(e => toast('ماقدرتش أفتحه: ' + e.message))], ['وريني مكانه', () => D.shell.showItemInFolder(p).catch(() => {})]]);
    return true;
  } catch (e) { toast('✗ ماقدرتش أحفظ «' + name + '»: ' + (e.message || e)); return false; }
}

// ---------- الطباعة: بتفتح الصفحة في المتصفح بشباك الطباعة ----------
function serialize(w) {
  const d = w.document, live = d.documentElement, clone = live.cloneNode(true);
  const both = sel => [[...live.querySelectorAll(sel)], [...clone.querySelectorAll(sel)]];
  let [a, b] = both('canvas');
  a.forEach((c, i) => { if (!b[i]) return; const img = d.createElement('img'); try { img.src = c.toDataURL('image/png'); } catch (e) {} img.className = c.className; img.style.cssText = c.style.cssText; if (!c.style.width) img.style.width = c.getBoundingClientRect().width + 'px'; b[i].replaceWith(img); });
  [a, b] = both('img');
  a.forEach((im, i) => {
    if (!b[i] || !/^blob:/i.test(im.getAttribute('src') || '')) return;
    try { const c = d.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); b[i].setAttribute('src', c.toDataURL('image/png')); } catch (e) {}
  });
  [a, b] = both('input');
  a.forEach((x, i) => { if (!b[i]) return; if (/^(checkbox|radio)$/i.test(x.type)) { if (x.checked) b[i].setAttribute('checked', ''); else b[i].removeAttribute('checked'); } else if (!/^(file|password)$/i.test(x.type)) b[i].setAttribute('value', x.value); });
  [a, b] = both('textarea'); a.forEach((x, i) => { if (b[i]) b[i].textContent = x.value; });
  [a, b] = both('select'); a.forEach((x, i) => { if (!b[i]) return; [...x.options].forEach((o, j) => { const ob = b[i].options[j]; if (ob) { if (o.selected) ob.setAttribute('selected', ''); else ob.removeAttribute('selected'); } }); });
  clone.querySelectorAll('script,iframe').forEach(s => s.remove());
  const head = clone.querySelector('head');
  if (head) { const m = d.createElement('meta'); m.setAttribute('charset', 'utf-8'); head.insertBefore(m, head.firstChild); }
  const body = clone.querySelector('body') || clone;
  const sc = d.createElement('script'); sc.textContent = 'addEventListener("load",function(){setTimeout(function(){print()},400)})'; body.appendChild(sc);
  return '<!DOCTYPE html>\n' + clone.outerHTML;
}
let printing = false;
function printFrame(w) {
  if (printing) return; printing = true; setTimeout(() => { printing = false; }, 1500);
  let html = null;
  try { w.dispatchEvent(new w.Event('beforeprint')); } catch (e) {}
  try { html = serialize(w); } catch (e) { toast('✗ ماقدرتش أجهّز الطباعة: ' + (e.message || e)); }
  setTimeout(() => { try { w.dispatchEvent(new w.Event('afterprint')); } catch (e) {} }, 0);
  if (!html) return;
  (async () => {
    const dir = join(TMP, 'pdf-tools-print'); await D.fs.mkdir(dir, { recursive: true });
    const p = join(dir, 'print-' + Date.now() + '.html');
    await D.fs.writeFile(p, html, 'utf8');
    await D.shell.openPath(p);
    toast('🖨 فتحت الصفحة في المتصفح وشباك الطباعة جاي لوحده. تقدر تختار الطابعة أو «Save as PDF».');
  })().catch(e => toast('✗ ماقدرتش أفتح الطباعة: ' + (e.message || e)));
}
async function cleanPrints() {
  try { const dir = join(TMP, 'pdf-tools-print'); for (const e of await D.fs.readdir(dir)) { const m = e.name.match(/^print-(\d+)\.html$/); if (m && Date.now() - +m[1] > 864e5) D.fs.rm(join(dir, e.name), { force: true }).catch(() => {}); } } catch (e) {}
}

// ---------- الطلبات: تليجرام وجوجل والقارئ اللي على الكمبيوتر ----------
const VIA = /^(api\.telegram\.org|vision\.googleapis\.com|127\.0\.0\.1|localhost|\[::1\])$/i;
const viaCurl = u => /^https?:$/.test(u.protocol) && VIA.test(u.hostname);
let cid = 0, helperTried = false, NET = '';
async function curlOnce(method, url, headers, body) {
  const id = 'r' + Date.now().toString(36) + (cid++) + Math.random().toString(36).slice(2, 6);
  const local = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])[:/]/i.test(url);
  let cmd = (SEP === '\\' ? 'curl.exe' : 'curl') + ' -s -S -X ' + method + ' --connect-timeout ' + (local ? 3 : 20) + ' -m 900 -D ' + id + '.h -o ' + id + '.o';
  for (const [k, v] of headers) if (!/["\r\n%]/.test(k + v) && !/^(host|content-length|connection|accept-encoding)$/i.test(k)) cmd += ' -H "' + k + ': ' + v + '"';
  if (body && body.length) { await D.fs.writeFile(join(NET, id + '.b'), body); cmd += ' --data-binary @' + id + '.b'; }
  cmd += ' "' + url.replace(/"/g, '%22') + '"';
  try {
    await D.childProcess.exec(cmd, { cwd: NET, timeout: 920000 });
    const head = await D.fs.readFile(join(NET, id + '.h'), 'utf8').catch(() => '');
    const blocks = head.split(/\r?\n\r?\n/).filter(b => /^HTTP\//.test(b)); const last = blocks[blocks.length - 1] || '';
    const status = +((last.match(/^HTTP\/\S+\s+(\d{3})/) || [])[1] || 0);
    if (!status) return null;
    const hs = []; for (const line of last.split(/\r?\n/).slice(1)) { const i = line.indexOf(':'); if (i > 0) hs.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]); }
    const out = await D.fs.readFile(join(NET, id + '.o')).catch(() => new Uint8Array(0));
    return { status, headers: hs.filter(([k]) => /^[\w!#$%&'*+.^`|~-]+$/.test(k) && !/^(content-encoding|transfer-encoding|content-length)$/i.test(k)), body: status === 204 || status === 304 ? null : out };
  } finally { for (const x of ['.h', '.o', '.b']) D.fs.rm(join(NET, id + x), { force: true }).catch(() => {}); }
}
async function curl(method, url, headers, body) {
  let r = await curlOnce(method, url, headers, body);
  if (!r && /^http:\/\/(127\.0\.0\.1|localhost):8765\//i.test(url) && !helperTried && SEP === '\\') {
    helperTried = true;
    const p = join(HOME, 'AppData', 'Local', 'LensOCR', 'lens-ocr.ps1');
    if (await D.fs.exists(p).catch(() => false)) {
      try { await ps("Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $env:LOCALAPPDATA 'LensOCR\\lens-ocr.ps1')", 30000); } catch (e) {}
      for (let i = 0; i < 6 && !r; i++) { await sleep(1500); r = await curlOnce(method, url, headers, body); }
      if (r) toast('✓ شغّلت قارئ ويندوز (OCR) اللي على الجهاز.');
    }
  }
  if (!r) throw new TypeError('Failed to fetch');
  return r;
}

// ---------- تشغيل البرنامج ----------
const SHIMTAG = '<script>(' + PT_SHIM.toString() + ')();<\/script>';
function prep(html) { const m = html.match(/<head[^>]*>/i); return m ? html.replace(m[0], () => m[0] + SHIMTAG) : SHIMTAG + html; }
function verOf(html) { const m = (html || '').match(/id=["']vbN["'][^>]*>([^<]{0,40})</); const d = m ? toLat(m[1]).match(/\d+/) : null; return d ? +d[0] : 0; }
function relOf(html) { const m = (html || '').match(/id=["']vbN["'][^>]*data-rel=["']([^"']+)["']/) || (html || '').match(/data-rel=["']([^"']+)["'][^>]*id=["']vbN["']/); return m ? m[1] : ''; }
function tidy(html) {
  return PT_asyncify(html).html
    .replace(/<script[^>]*\ssrc=["']upd\.js["'][^>]*><\/script>/i, '')
    .replace(/<link[^>]*rel=["'](manifest|icon|apple-touch-icon)["'][^>]*>/gi, '');
}
async function readCached(n) { try { return await D.fs.readFile(join(DATA, 'البرنامج', n), 'utf8'); } catch (e) { return ''; } }
async function pickSources() {
  const emb = { index: JSON.parse($('srcIndex').textContent), lens: JSON.parse($('srcLens').textContent) };
  const c = { index: await readCached('index.html'), lens: await readCached('lens.html') };
  if (c.index && c.lens && verOf(c.index) > verOf(emb.index)) return c;
  return emb;
}
function runApp(src) {
  RUNV = verOf(src.index);
  LENS = prep(tidy(src.lens));
  const fr = $('fr'); fr.hidden = false; $('start').hidden = true;
  fr.srcdoc = prep(tidy(src.index));
  $('prog').textContent = 'البرنامج: النسخة ' + AR(RUNV) + (relOf(src.index) ? ' (' + relOf(src.index) + ')' : '');
  CUR = src;
}
// بيجيب آخر نسخة من GitHub ويحفظها في مجلد البيانات. بيرجّع {s:'new'|'same', v, idx, lens}
async function fetchNewer() {
  const get = async n => { const r = await curl('GET', UPD + n + '?t=' + Date.now(), [], null); if (r.status !== 200) throw new Error('HTTP ' + r.status); return new TextDecoder().decode(r.body); };
  const idx = await get('index.html');
  const v = verOf(idx);
  if (!(v > RUNV) || idx.length < 500000 || !/id=["']tpl-gs["']/.test(idx)) return { s: 'same', v: RUNV };
  const lens = await get('lens.html');
  if (lens.length < 100000) throw new Error('lens');
  const dir = join(DATA, 'البرنامج'); await D.fs.mkdir(dir, { recursive: true });
  await D.fs.writeFile(join(dir, 'lens.html.new'), lens, 'utf8'); await D.fs.writeFile(join(dir, 'index.html.new'), idx, 'utf8');
  await D.fs.rename(join(dir, 'lens.html.new'), join(dir, 'lens.html')); await D.fs.rename(join(dir, 'index.html.new'), join(dir, 'index.html'));
  return { s: 'new', v, idx, lens };
}
async function checkUpdate(manual) {
  try {
    const r = await fetchNewer();
    if (r.s !== 'new') { if (manual) toast('✓ ده آخر نسخة (النسخة ' + AR(RUNV) + ').'); return; }
    toast('⬇ نزلت نسخة جديدة من البرنامج: النسخة ' + AR(r.v) + (relOf(r.idx) ? ' (' + relOf(r.idx) + ')' : '') + '.', [['افتحها دلوقتي', async () => { await LS.flush(); runApp({ index: r.idx, lens: r.lens }); }]], 0);
  } catch (e) { if (manual) toast('✗ ماقدرتش أدوّر على نسخة جديدة دلوقتي (محتاج نت): ' + (e.message || e)); }
}
// زرار الأسهم اللي جنب رقم النسخة جوه البرنامج: يدوّر ولو فيه أحدث يفتحها على طول
async function appUpdate() {
  try {
    const r = await fetchNewer();
    if (r.s !== 'new') return { s: 'same' };
    return { s: 'new', v: r.v, go: () => { LS.flush().then(() => runApp({ index: r.idx, lens: r.lens }), () => runApp({ index: r.idx, lens: r.lens })); } };
  } catch (e) { return { s: 'err', m: 'محتاج نت' + (e && e.message ? ' (' + e.message + ')' : '') }; }
}

window.__PT = {
  ls: LS, reg: w => LS.wins.add(w), prep, lensDoc: () => LENS,
  ask: (k, m, d) => dialog(m, k, d), notice: m => { if (m) dialog(m, 'a'); },
  print: printFrame, save: saveFile,
  openUrl: u => { if (!/^https:\/\//i.test(u)) return; const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); },
  viaCurl, curl, get fs() { return D.fs; }, get sep() { return SEP; }, get dataDir() { return DATA; }, join,
  del: async (p, rec) => { try { await D.shell.trashItem(p); } catch (e) { await D.fs.rm(p, { recursive: !!rec, force: true }); } },
  pickFolder, pickFiles, pickSave, appUpdate
};

// ---------- شاشات البداية ----------
function panel(html) { $('panel').innerHTML = html; $('start').hidden = false; $('fr').hidden = true; }
async function begin() {
  panel('<p><span class="spin"></span>بفتح البرنامج...</p>');
  const os = await D.os.info().catch(() => null);
  HOME = os ? os.homedir : await D.os.homedir();
  TMP = os ? os.tmpdir : await D.os.tmpdir();
  DATA = SEP === '\\' ? join(HOME, 'AppData', 'Roaming', 'pdf tools') : join(HOME, '.pdf-tools');
  NET = join(TMP, 'pdf-tools-net');
  await D.fs.mkdir(DATA, { recursive: true }); await D.fs.mkdir(NET, { recursive: true });
  F = { main: join(DATA, 'بيانات البرنامج.json'), tmp: join(DATA, 'بيانات البرنامج.json.tmp'), bak: join(DATA, 'بيانات البرنامج - السابق.json') };
  const from = await loadData();
  $('acts').hidden = false;
  runApp(await pickSources());
  addEventListener('pagehide', () => { LS.flush(); });
  cleanPrints();
  if (!from) {
    LS.dirty = true; LS.flush();
    toast('أهلاً! بياناتك هنا بتتحفظ في ملف على الكمبيوتر. عشان تنقل بياناتك من الموقع: افتح الموقع واعمل «💾 نسخة احتياطية»، وبعدين هنا من «النسخة الاحتياطية» اضغط «♻️ استرجاع» واختار الملف.', null, 0);
  }
  setTimeout(() => checkUpdate(false), 15000);
}
$('upd').onclick = () => checkUpdate(true);
$('where').onclick = () => { if (F) D.shell.showItemInFolder(F.main).catch(e => toast('ماقدرتش أفتح المكان: ' + e.message)); };
function gate(st) {
  panel('<h2>أهلاً بيك في pdf tools</h2><p>' + (st === 'denied'
    ? 'صلاحية «الوصول الكامل» مقفولة. البرنامج محتاجها عشان يحفظ بياناتك في ملف على الكمبيوتر، ويحفظ ملفات الإكسل والورد، ويكلّم قارئ ويندوز وتليجرام.</p><div class="row"><button type="button" id="g1">افتح الصلاحيات</button></div>'
    : 'البرنامج محتاج صلاحية «الوصول الكامل» عشان يحفظ بياناتك في ملف على الكمبيوتر (مش في ذاكرة المتصفح)، ويحفظ ملفات الإكسل والورد في التنزيلات، ويكلّم قارئ ويندوز وتليجرام. دوس ووافق في الشباك اللي هيظهر.</p><div class="row"><button type="button" id="g1">وافق وابدأ</button></div>'));
  $('g1').onclick = async () => {
    if (st === 'denied') await D.permissions.manage().catch(() => {});
    else await D.permissions.request(['full-access']).catch(() => {});
    const now = await D.permissions.state('full-access').catch(() => '');
    if (now === 'granted') begin(); else gate(now);
  };
}
async function web() {
  const st = D && D.install ? await D.install.state().catch(() => 'unavailable') : 'unavailable';
  const open = st === 'installed' && D.install.open;
  panel('<h2>pdf tools على الكمبيوتر</h2><p>' + (st === 'available' || open
    ? 'ده برنامج pdf tools كبرنامج على الكمبيوتر: بياناتك في ملف على الجهاز، والإكسل والورد بيتحفظوا في التنزيلات، وقارئ ويندوز شغال. ' + (open ? 'البرنامج متسطّب عندك، افتحه من هنا.' : 'سطّبه مرة واحدة من هنا.') + '</p><div class="row"><button type="button" id="w1">' + (open ? 'افتح البرنامج' : 'سطّب كبرنامج (Install as app)') + '</button></div>'
    : 'ده برنامج pdf tools للكمبيوتر. افتح الصفحة دي من تطبيق Claude على الكمبيوتر، ومن قايمة الصفحة اختار «Install as app». وعلى الموبايل استخدم الموقع زي ما انت متعوّد.</p>')
    + '<p class="note">النسخة دي بتشتغل في شباك لوحدها على الكمبيوتر بس.</p>');
  if ($('w1')) $('w1').onclick = async () => { const r = await D.install[open ? 'open' : 'request']().catch(() => 'failed'); if (r === 'failed' || r === 'unavailable') toast('ماقدرش. جرّب من قايمة الصفحة ← Install as app.'); };
}
function icon() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const im = $('ico'); g.drawImage(im, 0, 0, 256, 256);
  return c.toDataURL('image/png');
}

(async () => {
  D = window.claude ? await claude.use('desktop').catch(() => null) : null;
  if (D && D.fs) {
    const im = $('ico'); if (!im.complete) await new Promise(r => { im.onload = r; im.onerror = r; });
    try { D.app.dock.setIcon(icon()).catch(() => {}); } catch (e) {}
    SEP = (await D.os.platform().catch(() => 'win32')) === 'win32' ? '\\' : '/';
    const st = await D.permissions.state('full-access').catch(() => 'prompt');
    if (st === 'granted') return begin().catch(e => panel('<h2>حصلت مشكلة</h2><p>' + String(e.message || e).replace(/[&<>]/g, '') + '</p>'));
    return gate(st);
  }
  web();
})();
}
