const fs=require('fs');process.chdir(__dirname);
const src=process.argv[2]||require('path').join(__dirname,'..');
const j=s=>JSON.stringify(s).replace(/</g,'\\u003c').replace(/\uFFFD/g,'\\ufffd');
let w=fs.readFileSync('wrapper.html','utf8');
const asy=fs.readFileSync('asyncify.js','utf8').replace(/if \(typeof module[^\n]*\n/,'');
const parts={ICON:fs.readFileSync(src+'/icon-512.png').toString('base64'),SRCINDEX:j(fs.readFileSync(src+'/index.html','utf8')),SRCLENS:j(fs.readFileSync(src+'/lens.html','utf8')),ASYNCIFY:asy,SHIM:fs.readFileSync('shim.js','utf8'),MAIN:fs.readFileSync('main.js','utf8')};
for(const k in parts) w=w.replace('@@'+k+'@@',()=>parts[k]);
if(/<\/script/i.test(parts.ASYNCIFY+parts.SHIM+parts.MAIN)) throw new Error('script close in code');
fs.mkdirSync('out',{recursive:true}); fs.writeFileSync('out/index.html',w); console.log('size',w.length, Buffer.byteLength(w));
