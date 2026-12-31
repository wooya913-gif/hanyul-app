/* 홈, 오늘의 순서, 부모 화면, 놀이 시간 관리 */
'use strict';
Store.load();
Voice.init();

const TAG_COLOR = { '집중': '#5aa9e6', '조절': '#ef8a5b', '순서': '#9b6bff', '기억': '#3bb39b', '마음': '#e86fa0', '계획': '#c9a227', '한글': '#f08a4b', '비교': '#d46a8c', '분류': '#4f9d69', '규칙': '#c07a2c', '전환': '#6a7bd4', '꼼꼼': '#8a7a5c' };

/* 몬테소리 영역별 묶음: 이 앱은 몬테소리 놀이를 바탕으로 만들었어요 */
const AREAS = [
  { title: '🔤 한글 놀이', sub: '소리 듣고, 따라 쓰고, 그림과 짝지어요', ids: ['hangul'] },
  { title: '🧺 일상생활 놀이', sub: '손을 조심조심 움직이며 스스로 해내는 힘', ids: ['carry', 'erase', 'trace', 'dots', 'maze'] },
  { title: '👀 감각 놀이', sub: '보고 비교하고 나누며 눈과 손을 길러요', ids: ['order', 'sort', 'color', 'puzzle', 'copy', 'search', 'diff'] },
  { title: '🧠 생각 놀이', sub: '기억하고 규칙을 찾고 생각을 바꿔요', ids: ['pattern', 'switch', 'memory', 'stars'] },
  { title: '🌙 마음 놀이', sub: '고요하게 기다리고 스스로 멈추는 연습', ids: ['still', 'breath', 'gonogo'] }
];
/* 오늘의 순서: 숨쉬기로 시작해서 숨쉬기로 마무리 */
function todayRoute() {
  const d = new Date(); const seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  const r = RNG(seed);
  const pick = arr => arr[Math.floor(r() * arr.length)];
  const mid = [pick(['color', 'dots', 'puzzle', 'copy', 'erase', 'order']), pick(['trace', 'maze', 'dots', 'carry']), pick(['search', 'stars', 'memory', 'diff', 'pattern', 'sort', 'switch']), 'gonogo'];
  return [pick(['breath', 'still']), ...mid.filter((v, i, a) => a.indexOf(v) === i), 'breath'];
}
function todayState() {
  const k = Store.dayKey();
  if (Store.data.today.date !== k) Store.data.today = { date: k, step: 0 };
  return Store.data.today;
}
function limitReached() {
  const lim = Store.data.settings.limitMin;
  return lim > 0 && Store.todayLog().sec >= lim * 60;
}

function renderHome() {
  const box = $('#todayBox'); box.innerHTML = '';
  const route = todayRoute(), st = todayState();
  if (limitReached()) {
    box.append(h('span', {}, '🌙 오늘 놀이 시간이 끝났어요. 숨쉬기 놀이 하고 내일 또 만나요!'));
  } else {
    const row = h('div', { class: 'route' });
    route.forEach((id, i) => {
      const g = Games.byId[id];
      const b = h('button', { class: i < st.step ? 'done' : '' }, (i < st.step ? '✅ ' : '') + g.icon + ' ' + g.name);
      if (i === st.step) b.style.background = 'var(--sun)', b.style.color = '#3a2a00';
      b.addEventListener('click', () => {
        Sfx.unlock(); if (i !== st.step) { toast(i < st.step ? '이미 했어요!' : '순서대로 해요 😊'); return; }
        runRouteStep();
      });
      row.append(b);
    });
    box.append(h('span', {}, h('b', {}, '오늘의 순서 '), st.step >= route.length ? '🎉 오늘 순서 다 했어요!' : ''), row);
  }
  const grid = $('#gameGrid'); grid.innerHTML = '';
  const ordered = [];
  AREAS.forEach(a => { const gs = a.ids.map(id => Games.byId[id]).filter(Boolean); if (!gs.length) return; ordered.push(a); gs.forEach(g => ordered.push(g)); });
  Games.list.forEach(g => { if (ordered.indexOf(g) < 0) ordered.push(g); });
  ordered.forEach(g => {
    if (g.ids) { grid.append(h('div', { class: 'area-head' }, h('b', {}, g.title), h('span', {}, g.sub))); return; }
    const total = Store.totalStars(g.id), next = Math.min(Store.unlocked(g.id), g.levels);
    const card = h('div', { class: 'game-card', role: 'button' },
      h('span', { class: 'gp' }, `⭐${total}`),
      h('span', { class: 'gi' }, g.icon),
      h('span', { class: 'gn' }, g.name),
      h('span', { class: 'tag', style: `background:${TAG_COLOR[g.tag] || '#888'}` }, g.tag),
      h('span', { class: 'gd' }, `${next} / ${g.levels}단계`));
    card.addEventListener('click', () => {
      Sfx.unlock(); Sfx.tap();
      if (limitReached() && g.id !== 'breath') { toast('오늘은 끝! 숨쉬기만 할 수 있어요'); Voice.say('오늘 놀이 시간은 끝났어. 내일 또 하자.'); return; }
      showLevels(g);
    });
    grid.append(card);
  });
}
function runRouteStep() {
  const route = todayRoute(), st = todayState();
  if (st.step >= route.length) return;
  const g = Games.byId[route[st.step]];
  let lv = Store.unlocked(g.id); if (lv > g.levels) lv = 1 + Math.floor(Math.random() * g.levels);
  Play.start(g, lv, (quit) => {
    if (!quit) { st.step++; Store.save(); }
    if (!quit && st.step < route.length && !limitReached()) runRouteStep();
    else { Screens.go('home'); if (st.step >= route.length) { Voice.say('오늘 순서를 다 했어! 정말 멋지다!'); toast('🎉 오늘 순서 끝!', 2200); } }
  });
}

/* 놀이 시간 재기 (화면이 켜져 있고 놀이 중일 때만) */
setInterval(() => {
  if (Screens.cur === 'play' && !document.hidden) {
    const l = Store.todayLog(); l.sec += 10; Store.save();
    if (limitReached() && Play.game && Play.game.id !== 'breath' && !Play._warned) {
      Play._warned = true; Voice.say('놀이 시간이 다 됐어. 이번 판만 하고 쉬자.'); toast('⏰ 이번 판만 하고 쉬어요', 2500);
    }
  }
}, 10000);

/* 자세 알림: 같은 자세로 계속 놀면(기본 5분) 잠깐 기지개 켜기
   iOS 10 사파리는 카메라로 자세를 볼 수 없어서, 쉬지 않고 이어서 논 시간으로 판단한다.
   2분 넘게 손을 안 대거나 앱을 닫으면 쉰 것으로 보고 처음부터 다시 잰다. */
const Posture = {
  sec: 0, lastTouch: Date.now(), pending: false, showing: false,
  STEPS: [
    ['🙆', '두 팔을 하늘로 쭉 뻗어서 기지개를 켜요'],
    ['🙇', '허리를 펴고 어깨를 빙글빙글 돌려요'],
    ['👀', '멀리 창밖을 보면서 눈을 쉬어요']
  ],
  tick(dt) {
    const min = Store.data.settings.postureMin;
    if (!min || this.showing) return;
    if (document.hidden || Date.now() - this.lastTouch > 120000) { this.sec = 0; this.pending = false; return; }
    this.sec += dt;
    if (this.sec >= min * 60 && !this.pending) this.pending = Date.now();
    // 놀이가 끝나 화면이 바뀔 때 띄우되, 놀이가 길어지면 1분 반 뒤엔 그냥 띄움
    if (this.pending && (Screens.cur !== 'play' || Date.now() - this.pending > 90000)) this.show();
  },
  show() {
    this.showing = true; this.pending = false;
    const ov = $('#posture'); ov.innerHTML = '';
    const pose = h('div', { class: 'pose' }, ''), txt = h('h3', {}, ''), cnt = h('div', { class: 'count' }, '');
    const btn = h('button', { class: 'big-btn', disabled: 'disabled' }, '다 했어요!');
    ov.append(h('p', {}, '오래 같은 자세로 앉아 있었어요'), pose, txt, cnt, btn);
    ov.classList.add('show'); Sfx.star(2);
    Voice.say('잠깐! 오래 같은 자세로 있었어. 우리 같이 몸을 쭉 펴 볼까?');
    let i = 0, left = 15;
    const step = () => { const s = this.STEPS[i % this.STEPS.length]; pose.textContent = s[0]; txt.textContent = s[1]; };
    step();
    const timer = setInterval(() => {
      left--; cnt.textContent = left > 0 ? `${left}초` : '잘했어!';
      if (left > 0 && left % 5 === 0) { i++; step(); Voice.say(this.STEPS[i % this.STEPS.length][1]); }
      if (left <= 0) { clearInterval(timer); btn.removeAttribute('disabled'); Sfx.good(); }
    }, 1000);
    setTimeout(() => Voice.say(this.STEPS[0][1]), 4500);
    btn.addEventListener('click', () => {
      if (btn.hasAttribute('disabled')) return;
      ov.classList.remove('show'); this.showing = false; this.sec = 0; this.lastTouch = Date.now();
      Voice.say('몸이 개운해졌지? 다시 재미있게 놀자!');
    });
  }
};
document.addEventListener('touchstart', () => { Posture.lastTouch = Date.now(); }, true);
document.addEventListener('mousedown', () => { Posture.lastTouch = Date.now(); }, true);
setInterval(() => Posture.tick(5), 5000);

/* 마스코트 반짝이: 첫 화면 왼쪽 아래에서 인사, 누르면 한마디 */
const MASCOT_LINES = ['한율아 안녕! 오늘도 반짝이랑 같이 놀자!', '천천히 하면 다 할 수 있어!', '오늘은 어떤 놀이 할까?'];
(function () {
  const home = $('#home'); if (!home || !window.mascot) return;
  const m = mascot(96, 'home-mascot'); m.classList.add('tap');
  const bub = h('div', { class: 'bubble' }, '');
  home.append(m, bub);
  let greeted = false, bt = 0, li = 0;
  function talk(t) {
    bub.textContent = t; bub.classList.add('show'); clearTimeout(bt); bt = setTimeout(() => bub.classList.remove('show'), 3500);
    m.classList.remove('jump'); void m.offsetWidth; m.classList.add('jump'); setTimeout(() => m.classList.remove('jump'), 2200);
    Voice.say(t);
  }
  m.addEventListener('click', () => { Sfx.unlock(); li = (li + 1) % MASCOT_LINES.length; talk(MASCOT_LINES[li]); });
  const first = () => { if (greeted || Screens.cur !== 'home') return; greeted = true; setTimeout(() => talk(MASCOT_LINES[0]), 400); };
  document.addEventListener('touchend', first); document.addEventListener('mouseup', first);
})();

/* 터치 반응: 손가락이 닿은 곳에 모래알 몇 개가 퍼지고 둥근 물결 (0.45초, 과하지 않게) */
function touchFx(x, y) {
  if (Store.data.settings.fx === false) return;
  const box = h('div', { class: 'tfx', style: `left:${x}px;top:${y}px` });
  const ring = h('b'); box.append(ring);
  const dots = [];
  for (let i = 0; i < 5; i++) { const d = h('i'); box.append(d); dots.push(d); }
  document.body.appendChild(box);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ring.style.webkitTransform = ring.style.transform = 'scale(1.3)'; ring.style.opacity = '0';
    dots.forEach((d, i) => {
      const a = i / 5 * 6.283 + Math.random() * .8, r = 14 + Math.random() * 14;
      d.style.webkitTransform = d.style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(.4)`; d.style.opacity = '0';
    });
  }));
  setTimeout(() => { if (box.parentNode) box.parentNode.removeChild(box); }, 520);
}
let lastFx = 0;
document.addEventListener('touchstart', e => { const t = e.changedTouches[0], now = Date.now(); if (t && now - lastFx > 120) { lastFx = now; touchFx(t.clientX, t.clientY); } }, true);
document.addEventListener('mousedown', e => { if (Date.now() - lastFx > 500) touchFx(e.clientX, e.clientY); }, true);

/* 스티커북 */
function renderBook() {
  const grid = $('#bookGrid'); grid.innerHTML = '';
  const own = Store.data.stickers;
  const have = STICKERS.filter(s => own[s[0]]).length;
  $('#bookCount').textContent = `모은 스티커 ${have} / ${STICKERS.length}`;
  STICKERS.forEach(([e, n]) => {
    const c = own[e] || 0;
    const el = h('div', { class: 'stk' + (c ? '' : ' no') }, e, h('small', {}, c ? n : '?'), c > 1 ? h('span', { class: 'cnt' }, '×' + c) : null);
    if (c) el.addEventListener('click', () => { Voice.say(n); Sfx.tap(); });
    grid.append(el);
  });
}

/* 부모 화면 */
function renderParent() {
  const S = Store.data.settings, body = $('#parentBody'); body.innerHTML = '';
  const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(Store.dayKey(d)); }
  const tbl = h('table', {}, h('tr', {}, h('th', {}, '날짜'), h('th', {}, '놀이 시간'), h('th', {}, '끝낸 판'), h('th', {}, '실수/판')));
  days.forEach(k => {
    const l = Store.data.log[k]; if (!l) { tbl.append(h('tr', {}, h('td', {}, k.slice(5)), h('td', {}, '-'), h('td', {}, '-'), h('td', {}, '-'))); return; }
    const errs = Object.values(l.byGame).reduce((a, g) => a + g.errors, 0);
    tbl.append(h('tr', {}, h('td', {}, k.slice(5)), h('td', {}, Math.round(l.sec / 60) + '분'), h('td', {}, String(l.plays)), h('td', {}, l.plays ? (errs / l.plays).toFixed(1) : '-')));
  });
  const prog = h('table', {}, h('tr', {}, h('th', {}, '놀이'), h('th', {}, '진행'), h('th', {}, '별')));
  Games.list.forEach(g => prog.append(h('tr', {}, h('td', {}, g.icon + ' ' + g.name), h('td', {}, `${Math.min(Store.unlocked(g.id) - 1, g.levels)} / ${g.levels}`), h('td', {}, '⭐' + Store.totalStars(g.id)))));

  const sel = (opts, val, on) => { const s = h('select'); opts.forEach(([v, t]) => { const o = h('option', { value: v }, t); if (String(v) === String(val)) o.selected = true; s.append(o); }); s.addEventListener('change', () => on(s.value)); return s; };
  body.append(
    h('h4', {}, '최근 7일'), tbl,
    h('h4', {}, '놀이별 진행'), prog,
    h('h4', {}, '설정'),
    h('div', { class: 'row' }, '장면 효과(모래바람)', sel([[1, '켜기'], [0, '끄기']], S.fx !== false ? 1 : 0, v => { S.fx = v === '1'; Store.save(); })),
    h('div', { class: 'row' }, '자세 알림', sel([[0, '끄기'], [5, '5분마다'], [10, '10분마다'], [15, '15분마다']], S.postureMin, v => { S.postureMin = +v; Store.save(); })),
    h('div', { class: 'row' }, '하루 놀이 시간', sel([[0, '제한 없음'], [10, '10분'], [15, '15분'], [20, '20분'], [30, '30분'], [40, '40분']], S.limitMin, v => { S.limitMin = +v; Store.save(); })),
    h('div', { class: 'row' }, '목소리 안내', sel([[1, '켜기'], [0, '끄기']], S.voice ? 1 : 0, v => { S.voice = v === '1'; Store.save(); })),
    h('div', { class: 'row' }, '말 빠르기', sel([[0.8, '느리게'], [0.95, '보통'], [1.1, '빠르게']], S.rate, v => { S.rate = +v; Store.save(); Voice.say('한율아 안녕!'); })),
    h('div', { class: 'row' }, '배경음악', sel([[1, '켜기'], [0, '끄기']], Bgm.on() ? 1 : 0, v => { Store.data.settings.music = v === '1'; Store.save(); if (Bgm.on()) Bgm.start(); else Bgm.stop(); updMusicBtn(); })),
    h('div', { class: 'row' }, '효과음', sel([[1, '켜기'], [0, '끄기']], S.sound ? 1 : 0, v => { S.sound = v === '1'; Store.save(); })),
    h('div', { class: 'row' }, h('button', { class: 'pill', style: 'background:#ffe3e3', onclick: () => { if (confirmReset()) { localStorage.removeItem(Store.key); Store.load(); renderParent(); toast('기록을 지웠어요'); } } }, '기록 모두 지우기')),
    h('h4', {}, '함께 쓰면 좋은 방법'),
    h('div', { class: 'tip' }, '이 앱은 몬테소리 놀이를 바탕으로 만들었어요. 아이가 자기 속도로 하고, 틀린 것을 스스로 알아차려 고치고(자기 교정), 손으로 조작하며 한 가지에 오래 머무는 경험을 하도록 일상생활·감각·생각·마음 네 영역으로 나눴어요.'),
    h('div', { class: 'tip' }, '하루 15~20분, 짧게 자주가 좋아요. 시작과 끝을 숨쉬기 놀이로 하면 "놀이를 스스로 멈추는 연습"이 돼요.'),
    h('div', { class: 'tip' }, '별 개수보다 "천천히 했네", "끝까지 했네"처럼 과정을 칭찬해 주세요. 앱도 결과 대신 과정을 칭찬하도록 만들었어요.'),
    h('div', { class: 'tip' }, '처음 하는 놀이는 옆에서 한 번 같이 해 주세요. 새로운 것에 적응하는 데 시간이 걸리는 아이는 첫 판을 함께하면 훨씬 편하게 시작해요.'),
    h('div', { class: 'tip' }, '잠투정이 심한 날은 잠자기 전 "달님 잘 자요" 숨쉬기만 해 보세요. 화면 놀이는 잠들기 1시간 전에는 끝내는 게 좋아요.')
  );
}
let resetArmed = 0;
function confirmReset() { // 팝업 없이 두 번 눌러서 확인
  if (Date.now() - resetArmed < 3000) return true;
  resetArmed = Date.now(); toast('한 번 더 누르면 지워져요'); return false;
}

/* 화면 연결 */
window.onScreen = id => {
  if (id === 'home') { renderHome(); checkUpdate(); }
  if (id === 'book') renderBook();
  if (id === 'parent') renderParent();
};
$$('[data-go]').forEach(b => b.addEventListener('click', () => { Sfx.tap(); Play.stop(); Screens.go(b.dataset.go); }));
$('#btnBook').addEventListener('click', () => { Sfx.unlock(); Sfx.tap(); Screens.go('book'); });
// 부모 화면: 2초 길게 누르기
(() => {
  const b = $('#btnParent'); let t = 0;
  b.addEventListener('pointerdown', () => { t = setTimeout(() => { Sfx.tap(); Screens.go('parent'); }, 3000); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearTimeout(t)));
  b.addEventListener('click', () => toast('부모님은 길게 눌러 주세요'));
})();
$('#btnPlayBack').addEventListener('click', () => {
  Sfx.tap(); const g = Play.game, after = Play.onFinish; Play.stop();
  if (after) { Play.onFinish = null; after(true); } else if (g) showLevels(g); else Screens.go('home');
});
$('#btnSay').addEventListener('click', () => { Sfx.unlock(); Voice.say(Voice.last || (Play.game && Play.game.desc)); });
document.addEventListener('pointerdown', () => Sfx.unlock(), { once: true });
document.addEventListener('touchend', () => { Sfx.unlock(); Bgm.start(); });
document.addEventListener('pointerup', () => { Sfx.unlock(); Bgm.start(); });
function updMusicBtn() { const b = $('#btnMusic'); if (b) { b.textContent = Bgm.on() ? '🎵' : '🔇'; b.style.opacity = Bgm.on() ? 1 : .6; } }
$('#btnMusic').addEventListener('click', () => { Sfx.unlock(); Bgm.toggle(); updMusicBtn(); toast(Bgm.on() ? '음악 켰어요 🎵' : '음악 껐어요'); });
updMusicBtn();
document.addEventListener('visibilitychange', () => { if (document.hidden) Bgm.stop(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) Voice.stop(); });
// 두 손가락 확대·길게 눌러 선택 막기
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());

/* 새 버전 자동 확인: 홈 화면에 올 때마다 version.txt를 보고, 바뀌었으면 새로 불러오기 */
const APP_VERSION = '18';
function recentlyReloaded() { // 같은 버전으로 계속 새로고침하지 않게 1분에 한 번만
  try { const t = +sessionStorage.getItem('hy-reload') || 0; if (Date.now() - t < 60000) return true; sessionStorage.setItem('hy-reload', Date.now()); } catch (e) {}
  return false;
}
function checkUpdate() {
  try {
    const x = new XMLHttpRequest();
    x.open('GET', 'version.txt?t=' + Date.now());
    x.onload = () => { const v = (x.responseText || '').trim(); if (x.status === 200 && v && v !== APP_VERSION && !recentlyReloaded()) location.replace('index.html?v=' + v + '&t=' + Date.now()); };
    x.send();
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Screens.cur === 'home') checkUpdate(); });
renderHome();
checkUpdate();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
