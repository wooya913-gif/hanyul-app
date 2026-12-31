/* 오프라인 캐시: 한 번 열면 인터넷 없이도 놀 수 있어요 */
const V = 'hanyul-v18';
const FILES = ['./', 'index.html', 'style.css', 'manifest.json','bg-desert.svg','fonts/gugi.woff2','fonts/gugi.woff','bgm.mp3', 'voice/index.json', 'icon-180.png', 'icon-192.png',
  'js/compat.js', 'js/core.js','js/juice.js', 'js/art.js', 'js/main.js', 'js/games/colorbynum.js', 'js/games/trace.js', 'js/games/dots.js',
  'js/games/search.js', 'js/games/maze.js', 'js/games/memory.js', 'js/games/puzzle.js', 'js/games/copy.js', 'js/games/diff.js','js/games/erase.js','js/games/pattern.js','js/games/sort.js','js/games/order.js','js/games/carry.js','js/games/switch.js','js/games/still.js','js/games/hangul.js', 'js/games/starseq.js', 'js/games/gonogo.js', 'js/games/breath.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// 인터넷이 되면 새 버전, 안 되면 저장본
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
