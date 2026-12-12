// يحوّل confirm(...)/prompt(...) في كود البرنامج لـ await __ask.c(...)/await __ask.p(...) ويخلّي الدالة اللي حواليها async
// شغال جوه الصفحة (وكمان في node للاختبار)
function PT_asyncify(html) {
  const out = [];
  let stats = { sites: 0, done: 0, skipped: 0 };
  const re = /<script(?![^>]*type=["']?text\/plain)(?![^>]*type=["']?application\/json)[^>]*>([\s\S]*?)(<\/script>|<@@\/script>)/gi;
  let last = 0, m;
  while ((m = re.exec(html))) {
    const codeStart = m.index + m[0].indexOf('>') + 1, code = m[1];
    out.push(html.slice(last, codeStart));
    out.push(code.length > 1500000 || !/(?:^|[^\w$.])(?:confirm|prompt)\s*\(/.test(code) ? code : fix(code));
    last = codeStart + code.length;
  }
  out.push(html.slice(last));
  return { html: out.join(''), stats };

  function fix(src) {
    const sites = [], stack = [];
    const n = src.length;
    let i = 0, prevSig = '', prevWord = '';
    const isId = c => /[\w$À-￿]/.test(c);
    const RXPREV = '(,=:[!&|?{};+-*%<>~^';
    const RXWORDS = /^(return|typeof|case|in|of|new|delete|void|throw|instanceof|else|do|await|yield)$/;
    function skipStr(q) { i++; while (i < n) { const c = src[i]; if (c === '\\') { i += 2; continue; } if (c === q) { i++; return; } if (c === '\n' && q !== '`') { i++; return; } if (q === '`' && c === '$' && src[i + 1] === '{') { stack.push({ t: 'tx', p: i }); i += 2; return 'expr'; } i++; } }
    function skipRegex() { i++; let cls = false; while (i < n) { const c = src[i]; if (c === '\\') { i += 2; continue; } if (c === '\n') { i++; return; } if (cls) { if (c === ']') cls = false; } else if (c === '[') cls = true; else if (c === '/') { i++; while (i < n && /[a-z]/i.test(src[i])) i++; return; } i++; } }
    function tmplRest() { // continue inside template literal after a } that closed ${
      while (i < n) { const c = src[i]; if (c === '\\') { i += 2; continue; } if (c === '`') { i++; return; } if (c === '$' && src[i + 1] === '{') { stack.push({ t: 'tx', p: i }); i += 2; return; } i++; }
    }
    while (i < n) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
      if (c === '"' || c === "'" || c === '`') { skipStr(c); prevSig = 'a'; prevWord = ''; continue; }
      if (c === '/') {
        if (!prevSig || RXPREV.includes(prevSig) || RXWORDS.test(prevWord)) { skipRegex(); prevSig = 'a'; prevWord = ''; continue; }
        i++; prevSig = '/'; prevWord = ''; continue;
      }
      if (c === '{') { stack.push({ t: 'b', p: i }); i++; prevSig = '{'; prevWord = ''; continue; }
      if (c === '}') { const top = stack.pop(); i++; if (top && top.t === 'tx') { tmplRest(); prevSig = 'a'; } else prevSig = '}'; prevWord = ''; continue; }
      if (isId(c)) {
        const s = i; while (i < n && isId(src[i])) i++;
        const w = src.slice(s, i);
        if ((w === 'confirm' || w === 'prompt') && !(s > 0 && /[\w$.]/.test(src[s - 1]))) {
          let j = i; while (j < n && /\s/.test(src[j])) j++;
          if (src[j] === '(') sites.push({ s, e: i, w, stack: stack.filter(x => x.t === 'b').map(x => x.p) });
        }
        prevSig = 'a'; prevWord = w; continue;
      }
      if (/\s/.test(c)) { i++; continue; }
      prevSig = c; prevWord = ''; i++;
    }
    if (!sites.length) return src;
    const edits = new Map(); // pos -> text to insert / replace
    const ins = new Set();
    for (const st of sites) {
      stats.sites++;
      const fpos = enclosing(st.stack);
      if (fpos == null) { stats.skipped++; continue; }
      if (fpos >= 0) ins.add(fpos);
      edits.set(st.s, { len: st.e - st.s, txt: st.w === 'confirm' ? 'await __ask.c' : 'await __ask.p' });
      stats.done++;
    }
    for (const p of ins) edits.set(p, Object.assign(edits.get(p) || { len: 0, txt: '' }, { pre: 'async ' }));
    const keys = [...edits.keys()].sort((a, b) => b - a);
    let r = src;
    for (const k of keys) { const e = edits.get(k); r = r.slice(0, k) + (e.pre || '') + (e.txt || r.slice(k, k + e.len)) + r.slice(k + e.len); }
    return r;

    // returns insertion position for 'async ', -1 if already async, null if no enclosing function
    function enclosing(bs) {
      for (let q = bs.length - 1; q >= 0; q--) {
        let j = bs[q] - 1; while (j >= 0 && /\s/.test(src[j])) j--;
        if (src[j] === '>' && src[j - 1] === '=') {
          j -= 2; while (j >= 0 && /\s/.test(src[j])) j--;
          let start;
          if (src[j] === ')') { start = matchBack(j); if (start == null) return null; }
          else { start = j; while (start > 0 && isId(src[start - 1])) start--; }
          return asyncBefore(start) ? -1 : start;
        }
        if (src[j] === ')') {
          const op = matchBack(j); if (op == null) return null;
          let k = op - 1; while (k >= 0 && /\s/.test(src[k])) k--;
          let ke = k + 1; while (k >= 0 && isId(src[k])) k--;
          const w = src.slice(k + 1, ke);
          if (/^(if|for|while|switch|catch|with)$/.test(w)) continue;
          if (w === 'function') return asyncBefore(k + 1) ? -1 : k + 1;
          if (!w) return null;
          let k2 = k; while (k2 >= 0 && /\s/.test(src[k2])) k2--;
          let ke2 = k2 + 1; while (k2 >= 0 && isId(src[k2])) k2--;
          if (src.slice(k2 + 1, ke2) === 'function') return asyncBefore(k2 + 1) ? -1 : k2 + 1;
          if (/^(get|set|static)$/.test(src.slice(k2 + 1, ke2))) return null;
          return asyncBefore(k + 1) ? -1 : k + 1; // method shorthand
        }
        continue; // plain block / object literal
      }
      return null;
    }
    function asyncBefore(p) { let j = p - 1; while (j >= 0 && /\s/.test(src[j])) j--; return src.slice(Math.max(0, j - 4), j + 1) === 'async' && !(j - 5 >= 0 && isId(src[j - 5])); }
    function matchBack(j) { let d = 0; for (let k = j; k >= 0; k--) { if (src[k] === ')') d++; else if (src[k] === '(') { d--; if (!d) return k; } } return null; }
  }
}
if (typeof module !== 'undefined') module.exports = PT_asyncify;
