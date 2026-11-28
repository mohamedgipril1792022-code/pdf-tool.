const V='v8',LIBC='libs-v1',SHELL=['./','index.html','lens.html','upd.js','manifest.json','icon-192.png','icon-512.png'];
// مكتبات خارجية بيحتاجها تقسيم الأحكام: بتتخزّن أول ما التطبيق يتثبّت وبتشتغل بعدها من غير نت
const LIBS=['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js','https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
// التثبيت: ملفات التطبيق بس (من غير ما يستنى المكتبات الكبيرة) — المكتبات بتتخزّن في الخلفية
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))).then(()=>self.skipWaiting()));
  caches.open(LIBC).then(c=>Promise.allSettled(LIBS.map(u=>c.match(u).then(m=>m||c.add(new Request(u,{mode:'cors'})))))).catch(()=>{})});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==LIBC).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// مهلة: لو الشبكة اتأخرت أكتر من ٦ ثواني نفتح آخر نسخة متخزّنة بدل ما الشاشة تفضل فاضية
const withTimeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('timeout')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){            // الصفحة نفسها: الشبكة الأول (عشان التحديثات) وبعدين النسخة المخزّنة
    const net=fetch(r.url,{cache:'no-cache',credentials:'same-origin'}).then(x=>{if(x.ok){const c=x.clone();caches.open(V).then(k=>k.put(u.origin+u.pathname,c)).catch(()=>{})}return x});
    e.respondWith(withTimeout(net,r.mode==='navigate'?6000:15000).catch(()=>caches.match(u.origin+u.pathname).then(m=>m||caches.match(r,{ignoreSearch:true})).then(m=>m||net)));
  }else if(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|tessdata|unpkg\.com|fonts\.g(oogleapis|static)\.com/.test(u.host+u.pathname)){   // المكتبات: مخزّنة (كاش الأول)
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{if(x.ok||x.type==='opaque'){const c=x.clone();caches.open(LIBC).then(k=>k.put(r,c))}return x})));
  }
});
