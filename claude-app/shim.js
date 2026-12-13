// بيشتغل جوه كل شاشة من شاشات البرنامج قبل كودها: الحفظ في ملف، الرسايل، الطباعة، التنزيلات، المجلدات، وطلبات تليجرام وجوجل والقارئ
function PT_SHIM() {
  const W = window;
  if (W.__PTS) return;
  let H = null;
  try { let w = W.parent; for (let i = 0; i < 12 && w; i++) { if (w.__PT) { H = w.__PT; break; } if (w === w.parent) break; w = w.parent; } } catch (e) {}
  if (!H) return;
  W.__PTS = 1;
  if (H.appUpdate) W.__ptAppUpdate = H.appUpdate;

  // ---------- localStorage: بيتحفظ في ملف على الكمبيوتر ----------
  const api = {
    getItem(k) { return H.ls.get(k); },
    setItem(k, v) { H.ls.set(k, v, W); },
    removeItem(k) { H.ls.del(k, W); },
    clear() { H.ls.clear(W); },
    key(i) { return H.ls.key(i); },
    get length() { return H.ls.size(); }
  };
  const own = p => typeof p === 'string' && !(p in api);
  const LSP = new Proxy(api, {
    get(t, p) { if (p in t || typeof p !== 'string') return t[p]; const v = H.ls.get(p); return v === null ? undefined : v; },
    set(t, p, v) { if (own(p)) H.ls.set(p, v, W); return true; },
    has(t, p) { return p in t || (typeof p === 'string' && H.ls.get(p) !== null); },
    deleteProperty(t, p) { if (own(p)) H.ls.del(p, W); return true; },
    ownKeys() { return H.ls.keys(); },
    getOwnPropertyDescriptor(t, p) { if (own(p) && H.ls.get(p) !== null) return { value: H.ls.get(p), enumerable: true, configurable: true, writable: true }; return undefined; }
  });
  try { Object.defineProperty(W, 'localStorage', { configurable: true, enumerable: true, get: () => LSP }); } catch (e) {}
  H.reg(W);

  // ---------- الرسايل ----------
  W.__ask = { c: m => H.ask('c', String(m == null ? '' : m)).then(v => !!v), p: (m, d) => H.ask('p', String(m == null ? '' : m), d == null ? '' : String(d)) };
  W.alert = m => { H.notice(String(m == null ? '' : m)); };
  // احتياطي لو فيه confirm/prompt ماتحوّلتش: يسأل ولو قال «نعم» يعيد نفس الضغطة
  let lastEv = null, pending = null;
  for (const t of ['click', 'change', 'submit']) W.addEventListener(t, e => { if (e.isTrusted) lastEv = { type: e.type, target: e.target }; }, true);
  const asker = kind => (m, d) => {
    m = String(m == null ? '' : m);
    if (pending && pending.kind === kind && pending.msg === m) { const v = pending.value; pending = null; return v; }
    const ev = lastEv;
    H.ask(kind, m, d).then(v => {
      if (kind === 'c' ? !v : v == null) return;
      pending = { kind, msg: m, value: kind === 'c' ? true : String(v) };
      if (ev && ev.target && ev.target.isConnected && ev.type === 'click') { ev.target.click(); setTimeout(() => { pending = null; }, 3000); }
      else { pending = null; H.notice('اضغط نفس الزرار تاني عشان يتنفذ.'); }
    });
    return kind === 'c' ? false : null;
  };
  W.confirm = asker('c'); W.prompt = asker('p');
  W.print = () => { H.print(W); };

  // ---------- الشاشات الداخلية ----------
  const IP = W.HTMLIFrameElement.prototype;
  const dsd = Object.getOwnPropertyDescriptor(IP, 'srcdoc'), dsrc = Object.getOwnPropertyDescriptor(IP, 'src');
  Object.defineProperty(IP, 'srcdoc', { configurable: true, enumerable: dsd.enumerable, get: dsd.get, set(v) { dsd.set.call(this, H.prep(String(v))); } });
  Object.defineProperty(IP, 'src', { configurable: true, enumerable: dsrc.enumerable, get: dsrc.get, set(v) {
    const s = String(v);
    if (/^(\.\/)?lens\.html(\?|#|$)/i.test(s)) { dsd.set.call(this, H.lensDoc()); return; }
    dsrc.set.call(this, v);
  } });

  // ---------- التنزيلات (إكسيل، ورد، نسخ احتياطية) ----------
  const blobs = new Map(), oURL = W.URL.createObjectURL;
  W.URL.createObjectURL = function (o) { const u = oURL.call(W.URL, o); try { if (o && typeof o.arrayBuffer === 'function') blobs.set(u, o); } catch (e) {} return u; };
  const oRev = W.URL.revokeObjectURL;
  W.URL.revokeObjectURL = function (u) { setTimeout(() => blobs.delete(u), 60000); return oRev.call(W.URL, u); };
  const dataBlob = href => {
    const i = href.indexOf(','); const meta = href.slice(5, i), data = href.slice(i + 1);
    if (/;base64/i.test(meta)) { const bin = atob(data); const u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return new W.Blob([u], { type: meta.split(';')[0] }); }
    return new W.Blob([decodeURIComponent(data)], { type: meta.split(';')[0] });
  };
  const handleA = a => {
    if (!a || !a.hasAttribute || !a.hasAttribute('download')) return false;
    const href = a.getAttribute('href') || '';
    if (!/^(blob:|data:)/i.test(href)) return false;
    const b = blobs.get(href) || (/^data:/i.test(href) ? dataBlob(href) : null);
    if (!b) { H.notice('الملف ده ماقدرتش أحفظه.'); return true; }
    H.save(a.getAttribute('download') || 'ملف', b);
    return true;
  };
  const oClick = W.HTMLAnchorElement.prototype.click;
  W.HTMLAnchorElement.prototype.click = function () { if (handleA(this)) return; return oClick.call(this); };
  W.addEventListener('click', e => {
    const a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    if (handleA(a)) { e.preventDefault(); return; }
    const href = a.getAttribute('href') || '';
    if (/^https:\/\//i.test(href)) { e.preventDefault(); H.openUrl(a.href); }
  }, true);

  // ---------- طلبات تليجرام وجوجل والقارئ اللي على الكمبيوتر ----------
  const oFetch = W.fetch;
  W.fetch = async function (input, init) {
    let url;
    try { url = new URL(typeof input === 'string' || input instanceof W.URL ? String(input) : input.url, W.location.href); } catch (e) { return oFetch.call(W, input, init); }
    if (!H.viaCurl(url)) return oFetch.call(W, input, init);
    const req = new W.Request(url.href, input instanceof W.Request ? input : init);
    const method = ((init && init.method) || req.method || 'GET').toUpperCase();
    const body = /^(GET|HEAD)$/.test(method) ? null : new Uint8Array(await req.arrayBuffer());
    const hs = []; req.headers.forEach((v, k) => hs.push([k, v]));
    const sig = init && init.signal;
    if (sig && sig.aborted) throw new W.DOMException('The operation was aborted.', 'AbortError');
    const r = await H.curl(method, url.href, hs, body);
    return new W.Response(r.body, { status: r.status, headers: r.headers });
  };

  // ---------- المجلدات (النسخة اليومية في مجلد) ----------
  const FS = H.fs;
  const dex = (n, m) => new W.DOMException(m || n, n);
  const DIRP = W.FileSystemDirectoryHandle ? W.FileSystemDirectoryHandle.prototype : Object.prototype;
  const FILEP = W.FileSystemFileHandle ? W.FileSystemFileHandle.prototype : Object.prototype;
  const base = p => String(p).replace(/[\\/]+$/, '').split(/[\\/]/).pop() || String(p);
  const isH = o => !!o && typeof o === 'object' && typeof o.__ptPath === 'string';
  const MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', json: 'application/json', txt: 'text/plain', pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', html: 'text/html' };
  const mime = p => MIME[((p.match(/\.([^.\\/]+)$/) || [])[1] || '').toLowerCase()] || '';
  const mk = (proto, props) => { const o = Object.create(proto); for (const k of Object.keys(props)) Object.defineProperty(o, k, { value: props[k], enumerable: k === 'kind' || k === 'name', writable: true, configurable: true }); return o; };
  const isBlob = d => !!d && typeof d === 'object' && typeof d.arrayBuffer === 'function' && typeof d.size === 'number';
  const isAB = d => Object.prototype.toString.call(d) === '[object ArrayBuffer]';
  const toBytes = async d => {
    if (d == null) return new Uint8Array(0);
    if (typeof d === 'string') return new TextEncoder().encode(d);
    if (isBlob(d)) return new Uint8Array(await d.arrayBuffer());
    if (isAB(d)) return new Uint8Array(d);
    if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    throw new TypeError('unsupported data');
  };
  function writer(path, keep) {
    let buf = new Uint8Array(0), pos = 0;
    const ready = keep ? FS.readFile(path).then(b => { buf = new Uint8Array(b); }).catch(() => {}) : Promise.resolve();
    const grow = n => { if (n > buf.length) { const x = new Uint8Array(n); x.set(buf); buf = x; } };
    const trunc = s => { if (s < buf.length) buf = buf.slice(0, s); else grow(s); if (pos > s) pos = s; };
    const w = {
      locked: false,
      async write(d) {
        await ready;
        if (d && typeof d === 'object' && !isBlob(d) && !isAB(d) && !ArrayBuffer.isView(d) && 'type' in d) {
          if (d.type === 'seek') { pos = d.position; return; }
          if (d.type === 'truncate') { trunc(d.size); return; }
          if (d.position != null) pos = d.position;
          d = d.data;
        }
        const b = await toBytes(d); grow(pos + b.length); buf.set(b, pos); pos += b.length;
      },
      async seek(p) { await ready; pos = p; },
      async truncate(s) { await ready; trunc(s); },
      async close() { await ready; await FS.writeFile(path, buf); },
      async abort() {},
      getWriter() { return { write: d => w.write(d), close: () => w.close(), abort: () => Promise.resolve(), releaseLock() {}, get ready() { return Promise.resolve(); } }; }
    };
    return w;
  }
  const norm = s => String(s).replace(/[\\/]+/g, H.sep).replace(/[\\/]+$/, '').toLowerCase();
  const same = path => async o => isH(o) && norm(o.__ptPath) === norm(path);
  const granted = async () => 'granted';
  function fileH(path) {
    return mk(FILEP, {
      kind: 'file', name: base(path), __ptPath: path,
      isSameEntry: same(path), queryPermission: granted, requestPermission: granted,
      async getFile() {
        let st; try { st = await FS.stat(path); } catch (e) { throw dex('NotFoundError', 'الملف مش موجود: ' + base(path)); }
        const bytes = await FS.readFile(path);
        return new W.File([bytes], base(path), { type: mime(path), lastModified: st.mtimeMs });
      },
      async createWritable(o) { return writer(path, !!(o && o.keepExistingData)); },
      async remove() { await H.del(path, false); }
    });
  }
  function dirH(path) {
    const list = async () => { const es = await FS.readdir(path); return es.filter(e => e.isFile || e.isDirectory).map(e => [e.name, e.isDirectory ? dirH(H.join(path, e.name)) : fileH(H.join(path, e.name))]); };
    const h = mk(DIRP, {
      kind: 'directory', name: base(path), __ptPath: path,
      isSameEntry: same(path), queryPermission: granted, requestPermission: granted,
      async getDirectoryHandle(n, o) {
        const p = H.join(path, n); const st = await FS.stat(p).catch(() => null);
        if (st) { if (!st.isDirectory) throw dex('TypeMismatchError'); return dirH(p); }
        if (o && o.create) { await FS.mkdir(p, { recursive: true }); return dirH(p); }
        throw dex('NotFoundError', 'المجلد مش موجود: ' + n);
      },
      async getFileHandle(n, o) {
        const p = H.join(path, n); const st = await FS.stat(p).catch(() => null);
        if (st) { if (st.isDirectory) throw dex('TypeMismatchError'); return fileH(p); }
        if (o && o.create) { await FS.writeFile(p, new Uint8Array(0)); return fileH(p); }
        throw dex('NotFoundError', 'الملف مش موجود: ' + n);
      },
      async removeEntry(n, o) {
        const p = H.join(path, n); const st = await FS.stat(p).catch(() => null);
        if (!st) throw dex('NotFoundError');
        await H.del(p, !!(o && o.recursive));
      },
      async resolve(c) {
        if (!isH(c)) return null;
        const a = norm(path), b = norm(c.__ptPath);
        if (a === b) return [];
        if (!b.startsWith(a + H.sep.toLowerCase())) return null;
        return String(c.__ptPath).replace(/[\\/]+/g, H.sep).replace(/[\\/]+$/, '').slice(a.length + 1).split(H.sep).filter(Boolean);
      },
      entries: async function* () { for (const x of await list()) yield x; },
      values: async function* () { for (const x of await list()) yield x[1]; },
      keys: async function* () { for (const x of await list()) yield x[0]; }
    });
    Object.defineProperty(h, Symbol.asyncIterator, { value: h.entries, configurable: true, writable: true });
    return h;
  }
  W.showDirectoryPicker = async () => { const p = await H.pickFolder(); if (!p) throw dex('AbortError', 'The user aborted a request.'); return dirH(p); };
  W.showOpenFilePicker = async o => { const ps = await H.pickFiles(!!(o && o.multiple)); if (!ps || !ps.length) throw dex('AbortError', 'The user aborted a request.'); return ps.map(fileH); };
  W.showSaveFilePicker = async o => { const p = await H.pickSave(o && o.suggestedName); if (!p) throw dex('AbortError', 'The user aborted a request.'); if (!(await FS.exists(p))) await FS.writeFile(p, new Uint8Array(0)); return fileH(p); };

  // المجلد اللي اتختار بيتحفظ في IndexedDB: نحفظ مساره ونرجّعه وقت القراية
  const isPlain = v => { const p = Object.getPrototypeOf(v); return p === null || Object.getPrototypeOf(p) === null; };
  const toMark = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 3) return v;
    if (isH(v)) return { __ptH: v.kind, p: v.__ptPath };
    if (Array.isArray(v)) { if (v.length > 50) return v; let ch = false; const o = v.map(x => { const y = toMark(x, depth + 1); if (y !== x) ch = true; return y; }); return ch ? o : v; }
    if (isPlain(v)) { const ks = Object.keys(v); if (ks.length > 50) return v; let o = null; for (const k of ks) { const y = toMark(v[k], depth + 1); if (y !== v[k]) { o = o || Object.assign({}, v); o[k] = y; } } return o || v; }
    return v;
  };
  const isMark = v => !!v && typeof v === 'object' && typeof v.__ptH === 'string' && typeof v.p === 'string';
  const revive = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 3) return v;
    if (isMark(v)) return v.__ptH === 'directory' ? dirH(v.p) : fileH(v.p);
    if (Array.isArray(v)) { if (v.length > 50) return v; for (let i = 0; i < v.length; i++) { const x = v[i]; if (x && typeof x === 'object') { const y = revive(x, depth + 1); if (y !== x) v[i] = y; } } return v; }
    if (isPlain(v)) { const ks = Object.keys(v); if (ks.length > 50) return v; for (const k of ks) { const x = v[k]; if (x && typeof x === 'object') { const y = revive(x, depth + 1); if (y !== x) v[k] = y; } } }
    return v;
  };
  try {
    for (const [P, m] of [[W.IDBObjectStore.prototype, 'put'], [W.IDBObjectStore.prototype, 'add'], [W.IDBCursor.prototype, 'update']]) {
      const o = P[m]; P[m] = function (v, ...r) { return o.call(this, toMark(v, 0), ...r); };
    }
    for (const [P, k] of [[W.IDBRequest.prototype, 'result'], [W.IDBCursorWithValue.prototype, 'value']]) {
      const d = Object.getOwnPropertyDescriptor(P, k);
      if (!d || !d.get) continue;
      Object.defineProperty(P, k, { configurable: true, enumerable: d.enumerable, set: d.set, get() { return revive(d.get.call(this), 0); } });
    }
  } catch (e) {}
}
