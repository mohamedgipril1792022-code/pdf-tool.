// بيشتغل قبل البرنامج في كل نافذة وكل تبويب داخلي (iframe)
// ١) localStorage بيتحفظ في ملف على اللابتوب (مفيش حد ٥ ميجا ومش بيضيع لو المتصفح اتمسح)
// ٢) prompt() بيشتغل (إلكترون مفيهوش prompt)
'use strict';
const { ipcRenderer } = require('electron');

function makeHub() {
  const M = new Map(Object.entries(ipcRenderer.sendSync('ls:load') || {}));
  let keys = null;
  const allWins = (w, out) => {
    out.push(w);
    try { for (let i = 0; i < w.frames.length; i++) allWins(w.frames[i], out); } catch (e) {}
    return out;
  };
  // نفس سلوك المتصفح: أي تغيير بيوصل للتبويبات التانية كحدث storage
  const fire = (src, key, oldValue, newValue) => {
    let ws = [];
    try { allWins(window, ws); } catch (e) {}
    for (const w of ws) {
      if (w === src) continue;
      try {
        w.dispatchEvent(new w.StorageEvent('storage', { key, oldValue, newValue, url: String(src && src.location ? src.location.href : '') }));
      } catch (e) {}
    }
  };
  return {
    forWin(src) {
      const api = {
        getItem(k) { k = String(k); return M.has(k) ? M.get(k) : null; },
        setItem(k, v) {
          k = String(k); v = String(v);
          const o = M.has(k) ? M.get(k) : null;
          if (!M.has(k)) keys = null;
          M.set(k, v); ipcRenderer.send('ls:set', k, v);
          if (o !== v) fire(src, k, o, v);
        },
        removeItem(k) {
          k = String(k); if (!M.has(k)) return;
          const o = M.get(k); M.delete(k); keys = null; ipcRenderer.send('ls:del', k);
          fire(src, k, o, null);
        },
        clear() { M.clear(); keys = null; ipcRenderer.send('ls:clear'); fire(src, null, null, null); },
        key(i) { if (!keys) keys = Array.from(M.keys()); i = Math.floor(+i); return i >= 0 && i < keys.length ? keys[i] : null; },
        get length() { return M.size; }
      };
      return api;
    }
  };
}

function install(w) {
  let hub = null;
  if (w === w.top) {
    hub = makeHub();
    Object.defineProperty(w, '__lsHub', { value: hub });
  } else {
    try { hub = w.top.__lsHub; } catch (e) {}
    if (!hub) { try { if (w.opener && w.opener.top.__lsHub) hub = w.opener.top.__lsHub; } catch (e) {} }
  }
  if (!hub) return;
  const api = hub.forWin(w);
  try { Object.defineProperty(w, 'localStorage', { configurable: true, enumerable: true, get: () => api }); } catch (e) {}
  w.prompt = function (msg, def) {
    const r = ipcRenderer.sendSync('prompt', msg == null ? '' : String(msg), def == null ? '' : String(def));
    return r == null ? null : String(r);
  };
  w.addEventListener('pagehide', () => { if (w === w.top) { try { ipcRenderer.sendSync('ls:flush'); } catch (e) {} } });
}

install(window);

// أسماء الملفات اللي البرنامج بيحفظها (إكسيل، ورد، نسخة احتياطية…): بنبلّغ البرنامج بالاسم عشان ميتحفظش باسم download
(function () {
  const tell = a => { try { if (a && a.hasAttribute && a.hasAttribute('download') && a.href) ipcRenderer.sendSync('dl:name', a.href, a.getAttribute('download') || ''); } catch (e) {} };
  try {
    const P = window.HTMLAnchorElement.prototype, oc = P.click;
    P.click = function () { tell(this); return oc.apply(this, arguments); };
  } catch (e) {}
  try { window.addEventListener('click', e => { const a = e.target && e.target.closest && e.target.closest('a[download]'); if (a) tell(a); }, true); } catch (e) {}
})();
try { Object.defineProperty(window, '__desktop', { value: { ver: ipcRenderer.sendSync('app:ver') } }); } catch (e) {}
