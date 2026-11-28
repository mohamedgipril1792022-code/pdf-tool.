const V='v8',LIBC='libs-v1',SHELL=['./','index.html','lens.html','upd.js','manifest.json','icon-192.png','icon-512.png'];
// مكتبات خارجية بيحتاجها تقسيم الأحكام: بتتخزّن أول ما التطبيق يتثبّت وبتشتغل بعدها من غير نت
const LIBS=['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js','https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
self.addEventListener('install',e=>{e.waitUntil(Promise.all([caches.open(V).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))),caches.open(LIBC).then(c=>Promise.allSettled(LIBS.map(u=>c.match(u).then(m=>m||c.add(new Request(u,{mode:'cors'}))))))]).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==LIBC).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){            // الصفحة نفسها: الشبكة الأول (عشان التحديثات) وبعدين النسخة المخزّنة
    e.respondWith(fetch(r,{cache:'no-cache'}).then(x=>{
      if(x.ok){const c=x.clone();caches.open(V).then(k=>k.put(u.origin+u.pathname,c))}
      // الصفحة بتوصل للعميل ومعاها سطر التحديث، والنسخة المخزّنة بتفضل الملف زي ما هو بالحرف
      if(/text\/html/i.test(x.headers.get('content-type')||'')&&/(\/|index\.html)$/.test(u.pathname))
        return x.text().then(t=>{let o=t;if(!/<script[^>]+src=["']?[^"'>]*upd\.js/i.test(t)){const i=t.lastIndexOf('</body>');if(i>0)o=t.slice(0,i)+'<script src="upd.js"></script>'+t.slice(i)}return new Response(o,{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}})});
      return x;
    }).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
  }else if(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|tessdata|unpkg\.com|fonts\.g(oogleapis|static)\.com/.test(u.host+u.pathname)){   // المكتبات: مخزّنة (كاش الأول)
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{if(x.ok||x.type==='opaque'){const c=x.clone();caches.open(LIBC).then(k=>k.put(r,c))}return x})));
  }
});
