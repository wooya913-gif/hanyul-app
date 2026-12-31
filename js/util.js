/* 공통 도우미: DOM 만들기, 조사, 난수, 키보드로도 누를 수 있게 하기
   iOS 10.3 사파리에서 돌아가야 해서 ?. ?? 객체 펼침(...) 같은 문법은 쓰지 않아요. */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (attrs[k] == null) continue;
    if (k === 'class') e.className = attrs[k];
    else if (k === 'style') e.style.cssText = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  for (const c of kids) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
};
/* 받침에 따라 을/를, 이/가, 은/는, 와/과 */
function josa(word, pair) {
  const [a, b] = pair.split('/');
  const code = word.charCodeAt(word.length - 1) - 0xAC00;
  const has = code >= 0 && code <= 11171 && code % 28 !== 0;
  return word + (has ? a : b);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* 시드 난수: 같은 단계는 늘 같은 문제 */
function RNG(seed) {
  let a = seed >>> 0;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.shuffle = arr => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
  return f;
}

/* div 카드도 버튼처럼: 탭/클릭 + 키보드(Enter, Space) + 포커스 */
function tapable(el, fn, label) {
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  if (label) el.setAttribute('aria-label', label);
  el.addEventListener('click', fn);
  el.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) { e.preventDefault(); fn(e); }
  });
  return el;
}

/* 글자를 클립보드에 복사 (iOS 10은 navigator.clipboard가 없어 textarea로) */
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true, () => copyFallback(text));
  }
  return Promise.resolve(copyFallback(text));
}
function copyFallback(text) {
  const ta = h('textarea', { readonly: 'readonly', style: 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;-webkit-user-select:text;user-select:text' });
  ta.value = text; document.body.appendChild(ta);
  let ok = false;
  try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

/* 파일 내려받기. iOS 10 사파리는 a[download]를 몰라서 false를 돌려주면 화면에 글을 보여 줘요. */
function downloadText(name, text, mime) {
  const a = document.createElement('a');
  if (!('download' in a) || !window.Blob || !window.URL) return false;
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
    return true;
  } catch (e) { return false; }
}

/* UTF-8 안전 base64 (한글 포함 JSON을 링크에 담을 때) */
function b64encode(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64decode(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
