/* 시작: 버튼 연결, 첫 화면 고르기(주소 #경로), 기록 옮기기 링크, 새 버전 확인
   기능별 파일: util(도우미) store(저장) audio(소리) ui(화면·알림) core(놀이 실행) juice(연출)
   home(첫 화면) parent(부모 화면) wellbeing(시간·자세) onboarding(첫 안내) */
'use strict';
const APP_VERSION = '19';
Voice.init();

/* 화면 연결 */
window.onScreen = id => {
  if (id === 'home') { renderHome(); checkUpdate(); }
  if (id === 'book') renderBook();
  if (id === 'parent') renderParent();
};
/* ESC: 보상 창은 단계 화면으로, 놀이는 뒤로, 나머지 화면은 처음으로 (자세 알림은 쉬는 시간이라 닫지 않음) */
window.onEscape = () => {
  if ($('#posture').classList.contains('show')) return;
  if (Reward.isOpen()) { if (Reward.onList) Reward.onList(); return; }
  if (Screens.cur === 'play') { $('#btnPlayBack').click(); return; }
  if (Screens.cur !== 'home') { Play.stop(); Screens.go('home'); }
};
$$('[data-go]').forEach(b => b.addEventListener('click', () => { Sfx.tap(); Play.stop(); Screens.go(b.dataset.go); }));
$('#btnBook').addEventListener('click', () => { Sfx.unlock(); Sfx.tap(); Screens.go('book'); });
ParentGate.bind($('#btnParent'));
$('#btnPlayBack').addEventListener('click', () => {
  Sfx.tap(); Reward.close();
  const g = Play.game, after = Play.onFinish; Play.stop();
  if (after) { Play.onFinish = null; after(true); } else if (g) showLevels(g); else Screens.go('home');
});
$('#btnSay').addEventListener('click', () => { Sfx.unlock(); Voice.say(Voice.last || (Play.game && Play.game.desc)); });

/* 소리 열기: iOS는 손가락을 댄 뒤에만 소리를 낼 수 있어요 */
document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });
document.addEventListener('touchend', () => { Sfx.unlock(); Bgm.start(); });
document.addEventListener('pointerup', () => { Sfx.unlock(); Bgm.start(); });
document.addEventListener('keydown', () => { Sfx.unlock(); }, { once: true });
function updMusicBtn() {
  const b = $('#btnMusic'); if (!b) return;
  b.textContent = Bgm.on() ? '🎵' : '🔇'; b.style.opacity = Bgm.on() ? 1 : .6;
  b.setAttribute('aria-pressed', Bgm.on() ? 'true' : 'false');
}
$('#btnMusic').addEventListener('click', () => { Sfx.unlock(); Bgm.toggle(); updMusicBtn(); toast(Bgm.on() ? '음악 켰어요 🎵' : '음악 껐어요'); });
updMusicBtn();
document.addEventListener('visibilitychange', () => { if (document.hidden) { Bgm.stop(); Voice.stop(); } });
// 두 손가락 확대·길게 눌러 선택 막기 (부모 화면 글 입력은 허용)
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => { if (!e.target.closest || !e.target.closest('input, textarea')) e.preventDefault(); });

/* 새 버전 자동 확인: 홈 화면에 올 때마다 version.txt를 보고, 바뀌었으면 새로 불러오기 */
function recentlyReloaded() { // 같은 버전으로 계속 새로고침하지 않게 1분에 한 번만
  try { const t = +sessionStorage.getItem('hy-reload') || 0; if (Date.now() - t < 60000) return true; sessionStorage.setItem('hy-reload', Date.now()); } catch (e) {}
  return false;
}
function checkUpdate() {
  try {
    const x = new XMLHttpRequest();
    x.open('GET', 'version.txt?t=' + Date.now());
    x.onload = () => { const v = (x.responseText || '').trim(); if (x.status === 200 && /^\d+$/.test(v) && v !== APP_VERSION && !recentlyReloaded()) location.replace(location.pathname + '?v=' + v + '&t=' + Date.now() + location.hash); };
    x.send();
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Screens.cur === 'home') checkUpdate(); });

/* 기록 옮기기 링크(#import=...)로 열었을 때: 물어보고 가져오기 */
function handleImportLink() {
  const m = /#import=([A-Za-z0-9_-]+)/.exec(location.hash || '');
  if (!m) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  let o;
  try { o = Store.parseImport(b64decode(m[1])); } catch (e) { toast('옮기기 링크가 잘렸거나 잘못됐어요', 3000); return false; }
  const n = Object.keys(o.stars || {}).length, s = Object.keys(o.stickers || {}).length;
  Modal.open({ title: '다른 기기의 기록을 가져올까요?', icon: '🔗',
    body: [`놀이 ${n}개의 별과 스티커 ${s}종이 들어 있어요. "합치기"는 지금 기록을 지우지 않고 더 좋은 기록만 더해요.`],
    actions: [{ label: '그만두기' },
      { label: '전부 바꾸기', kind: 'danger', onClick: () => { finishImport(o, 'replace'); } },
      { label: '합치기', kind: '', onClick: () => { finishImport(o, 'merge'); } }],
    focus: 'last' });
  return true;
}
function finishImport(o, mode) {
  const snap = Store.importData(o, mode);
  renderHome(); updMusicBtn();
  toast(mode === 'merge' ? '기록을 합쳤어요' : '기록을 바꿨어요', 8000, { label: '되돌리기', fn: () => { Store.restore(snap); renderHome(); updMusicBtn(); toast('되돌렸어요'); } });
}

/* 첫 화면 고르기: #/book, #/levels/놀이 는 그대로 열고, 부모 화면은 잠금 때문에 처음 화면으로 */
function boot() {
  const r = Screens.parse();
  const imported = handleImportLink();
  if (!imported && r.screen === 'levels' && Games.byId[r.arg]) showLevels(Games.byId[r.arg]);
  else if (!imported && r.screen === 'book') Screens.go('book');
  else { Screens.setRoute('home'); renderHome(); }
  checkUpdate();
  if (!imported) Onboarding.maybe();
  const bt = $('#boot'); if (bt) { bt.classList.add('hide'); setTimeout(() => { if (bt.parentNode) bt.parentNode.removeChild(bt); }, 400); }
  window.__booted = true;
}
boot();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
