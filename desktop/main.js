// pdf tools — برنامج ويندوز
// بيشغّل نفس ملفات الموقع من جوه البرنامج، والبيانات بتتحفظ في ملف على اللابتوب بدل ذاكرة المتصفح
'use strict';
const { app, BrowserWindow, protocol, net, ipcMain, dialog, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const SCHEME = 'app', HOST = 'pdf-tools';
const WEB = path.join(__dirname, 'web');

protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, allowServiceWorkers: false }
}]);

if (!app.requestSingleInstanceLock()) { app.quit(); }

// ===== التخزين في ملف =====
// كل اللي البرنامج كان بيحفظه في localStorage بيتحفظ هنا: %APPDATA%\pdf tools\data\storage.json
const DATA_DIR = path.join(app.getPath('userData'), 'data');
const STORE = path.join(DATA_DIR, 'storage.json');
let store = {};
let dirty = false, timer = null;

function loadStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const f of [STORE, STORE + '.bak']) {
    try {
      const o = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (o && typeof o === 'object') { store = o; return; }
    } catch (e) { /* الملف مش موجود أو بايظ: نجرب النسخة اللي قبله */ }
  }
  store = {};
}
function flush() {
  clearTimeout(timer); timer = null;
  if (!dirty) return true;
  try {
    const tmp = STORE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store));
    if (fs.existsSync(STORE)) { try { fs.copyFileSync(STORE, STORE + '.bak'); } catch (e) {} }
    fs.renameSync(tmp, STORE);
    dirty = false;
    return true;
  } catch (e) {
    console.error('save failed', e);
    for (const w of BrowserWindow.getAllWindows()) {
      try { w.webContents.executeJavaScript('window.__quotaWarn&&window.__quotaWarn("file")'); } catch (x) {}
    }
    return false;
  }
}
function later() { dirty = true; if (!timer) timer = setTimeout(flush, 400); }

ipcMain.on('ls:load', e => { e.returnValue = store; });
ipcMain.on('ls:set', (e, k, v) => { store[k] = v; later(); });
ipcMain.on('ls:del', (e, k) => { delete store[k]; later(); });
ipcMain.on('ls:clear', () => { store = {}; later(); });
ipcMain.on('ls:flush', e => { e.returnValue = flush(); });
ipcMain.on('app:ver', e => { e.returnValue = app.getVersion(); });

// ===== prompt() — إلكترون مفيهوش prompt، فبنعمل شاشة صغيرة بداله =====
ipcMain.on('prompt', (e, msg, def) => {
  const parent = BrowserWindow.fromWebContents(e.sender) || undefined;
  const w = new BrowserWindow({
    parent, modal: !!parent, width: 460, height: 230, resizable: false, minimizable: false, maximizable: false,
    title: 'pdf tools', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'prompt-preload.js'), contextIsolation: true, sandbox: true }
  });
  let done = false;
  const finish = v => { if (done) return; done = true; e.returnValue = v; try { w.destroy(); } catch (x) {} };
  const onAns = (ev, id, v) => { if (ev.sender === w.webContents) { ipcMain.removeListener('prompt:ans', onAns); finish(v); } };
  ipcMain.on('prompt:ans', onAns);
  w.on('closed', () => { ipcMain.removeListener('prompt:ans', onAns); finish(null); });
  w.loadFile(path.join(__dirname, 'prompt.html'), { query: { m: String(msg), d: String(def) } });
  w.once('ready-to-show', () => w.show());
});

// ===== حفظ الملفات: شاشة «حفظ باسم» مفتوحة على فولدر التنزيلات وبالاسم الصح =====
const dlNames = new Map();
ipcMain.on('dl:name', (e, url, name) => { if (url && name) { dlNames.set(url, name); setTimeout(() => dlNames.delete(url), 60000); } e.returnValue = 1; });
function onDownload(e, item) {
  let name = dlNames.get(item.getURL()) || item.getFilename() || 'ملف';
  name = name.replace(/[\\/:*?"<>|]+/g, '_');
  item.setSaveDialogOptions({ title: 'حفظ الملف', defaultPath: path.join(app.getPath('downloads'), name) });
}

// ===== التحديث التلقائي من GitHub =====
function checkUpdates(win) {
  if (!app.isPackaged) return;
  let au;
  try { au = require('electron-updater').autoUpdater; } catch (e) { return; }
  au.autoDownload = true;
  au.on('update-downloaded', info => {
    dialog.showMessageBox(win, {
      type: 'info', buttons: ['حدّث دلوقتي', 'بعدين'], defaultId: 0, cancelId: 1,
      title: 'pdf tools', message: 'نزلت نسخة جديدة (' + info.version + ')',
      detail: 'البرنامج هيتقفل ويفتح تاني بالنسخة الجديدة. بياناتك مش هتتأثر.'
    }).then(r => { if (r.response === 0) { flush(); au.quitAndInstall(); } });
  });
  au.on('error', e => console.error('update', e && e.message));
  au.checkForUpdates().catch(() => {});
  setInterval(() => au.checkForUpdates().catch(() => {}), 6 * 3600 * 1000);
}

let win = null;
function createWindow() {
  win = new BrowserWindow({
    width: 1300, height: 860, show: false, title: 'pdf tools', autoHideMenuBar: true,
    backgroundColor: '#12263F',
    icon: path.join(WEB, 'icon-512.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: false,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: true,
      sandbox: false,
      spellcheck: false
    }
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // اللينكات الخارجية تفتح في المتصفح العادي
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: false, nodeIntegrationInSubFrames: true, sandbox: false } } };
  });
  win.webContents.on('will-navigate', (ev, url) => {
    if (!url.startsWith(SCHEME + '://' + HOST + '/')) { ev.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });
  win.loadURL(SCHEME + '://' + HOST + '/index.html');
  checkUpdates(win);
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  loadStore();
  // ملفات البرنامج من جوه البرنامج نفسه (مش من النت)
  protocol.handle(SCHEME, req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (p === '/' || p === '') p = '/index.html';
    const f = path.normalize(path.join(WEB, p));
    if (!f.startsWith(WEB + path.sep)) return new Response('not found', { status: 404 });
    return net.fetch(pathToFileURL(f).toString());
  });
  // الكاميرا (لينس) والقارئ المحلي على اللابتوب
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(true));
  session.defaultSession.setPermissionCheckHandler(() => true);
  session.defaultSession.on('will-download', onDownload);
  createWindow();
});

app.on('before-quit', flush);
app.on('window-all-closed', () => { flush(); app.quit(); });
