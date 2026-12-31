/* 첫 화면: 오늘의 순서, 즐겨찾기, 몬테소리 영역별 놀이 카드, 마스코트, 터치 반응, 스티커북 */
'use strict';

const TAG_COLOR = { '집중': '#5aa9e6', '조절': '#ef8a5b', '순서': '#9b6bff', '기억': '#3bb39b', '마음': '#e86fa0', '계획': '#c9a227', '한글': '#f08a4b', '비교': '#d46a8c', '분류': '#4f9d69', '규칙': '#c07a2c', '전환': '#6a7bd4', '꼼꼼': '#8a7a5c' };

/* 몬테소리 영역별 묶음: 이 앱은 몬테소리 놀이를 바탕으로 만들었어요 */
const AREAS = [
  { key: 'hangul', title: '🔤 한글 놀이', sub: '소리 듣고, 따라 쓰고, 그림과 짝지어요', ids: ['hangul'] },
  { key: 'life', title: '🧺 일상생활 놀이', sub: '손을 조심조심 움직이며 스스로 해내는 힘', ids: ['carry', 'erase', 'trace', 'dots', 'maze'] },
  { key: 'sense', title: '👀 감각 놀이', sub: '보고 비교하고 나누며 눈과 손을 길러요', ids: ['order', 'sort', 'color', 'puzzle', 'copy', 'search', 'diff'] },
  { key: 'think', title: '🧠 생각 놀이', sub: '기억하고 규칙을 찾고 생각을 바꿔요', ids: ['pattern', 'switch', 'memory', 'stars'] },
  { key: 'heart', title: '🌙 마음 놀이', sub: '고요하게 기다리고 스스로 멈추는 연습', ids: ['still', 'breath', 'gonogo'] }
];
function areaOf(id) { for (const a of AREAS) if (a.ids.indexOf(id) >= 0) return a; return null; }

/* 오늘의 순서: 숨쉬기로 시작해서 숨쉬기로 마무리 */
function todayRoute() {
  const d = new Date(); const seed = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  const r = RNG(seed);
  const pick = arr => arr[Math.floor(r() * arr.length)];
  const mid = [pick(['color', 'dots', 'puzzle', 'copy', 'erase', 'order']), pick(['trace', 'maze', 'dots', 'carry']), pick(['search', 'stars', 'memory', 'diff', 'pattern', 'sort', 'switch']), 'gonogo'];
  return [pick(['breath', 'still']), ...mid.filter((v, i, a) => a.indexOf(v) === i), 'breath'].filter(id => Games.byId[id]);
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

/* 놀이 열기 (시간 제한이면 숨쉬기만) */
function openGame(g) {
  Sfx.unlock(); Sfx.tap();
  if (limitReached() && g.id !== 'breath') { toast('오늘은 끝! 숨쉬기만 할 수 있어요'); Voice.say('오늘 놀이 시간은 끝났어. 내일 또 하자.'); return; }
  showLevels(g);
}

function gameCard(g) {
  const total = Store.totalStars(g.id), next = Math.min(Store.unlocked(g.id), g.levels);
  const card = h('div', { class: 'game-card' },
    h('span', { class: 'gp', 'aria-hidden': 'true' }, `⭐${total}`),
    Store.isFav(g.id) ? h('span', { class: 'gfav', 'aria-hidden': 'true' }, '💛') : null,
    h('span', { class: 'gi', 'aria-hidden': 'true' }, g.icon),
    h('span', { class: 'gn' }, g.name),
    h('span', { class: 'tag', style: `background:${TAG_COLOR[g.tag] || '#888'}` }, g.tag),
    h('span', { class: 'gd' }, `${next} / ${g.levels}단계`));
  return tapable(card, () => openGame(g), `${g.name}, ${next}단계 차례, 별 ${total}개`);
}

function renderToday() {
  const box = $('#todayBox'); box.innerHTML = '';
  const route = todayRoute(), st = todayState();
  if (limitReached()) {
    box.append(h('span', {}, '🌙 오늘 놀이 시간이 끝났어요. 숨쉬기 놀이 하고 내일 또 만나요!'));
    return;
  }
  const row = h('div', { class: 'route', role: 'list' });
  route.forEach((id, i) => {
    const g = Games.byId[id];
    const cls = i < st.step ? 'done' : (i === st.step ? 'now' : '');
    const b = h('button', { class: cls, role: 'listitem', 'aria-current': i === st.step ? 'step' : null }, (i < st.step ? '✅ ' : '') + g.icon + ' ' + g.name);
    b.addEventListener('click', () => {
      Sfx.unlock(); if (i !== st.step) { toast(i < st.step ? '이미 했어요!' : '순서대로 해요 😊'); return; }
      runRouteStep();
    });
    row.append(b);
  });
  box.append(h('span', {}, h('b', {}, '오늘의 순서 '), st.step >= route.length ? '🎉 오늘 순서 다 했어요!' : ''), row);
}

function renderHome() {
  renderToday();
  const grid = $('#gameGrid'); grid.innerHTML = '';
  /* 즐겨찾기: 단계 화면의 🤍를 누르면 여기에 모여요 */
  const favs = Store.data.favorites.map(id => Games.byId[id]).filter(Boolean);
  if (favs.length) {
    grid.append(h('div', { class: 'area-head' }, h('b', {}, '💛 즐겨찾기'), h('span', {}, '좋아하는 놀이를 모았어요')));
    favs.forEach(g => grid.append(gameCard(g)));
  }
  const shown = {};
  AREAS.forEach(a => {
    const gs = a.ids.map(id => Games.byId[id]).filter(Boolean); if (!gs.length) return;
    grid.append(h('div', { class: 'area-head' }, h('b', {}, a.title), h('span', {}, a.sub)));
    gs.forEach(g => { shown[g.id] = 1; grid.append(gameCard(g)); });
  });
  const rest = Games.list.filter(g => !shown[g.id]); // 영역에 안 넣은 새 놀이도 빠지지 않게
  if (rest.length) { grid.append(h('div', { class: 'area-head' }, h('b', {}, '✨ 더 많은 놀이'))); rest.forEach(g => grid.append(gameCard(g))); }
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

/* 마스코트 반짝이: 첫 화면에서 인사, 누르면 한마디 */
const MASCOT_LINES = ['한율아 안녕! 오늘도 반짝이랑 같이 놀자!', '천천히 하면 다 할 수 있어!', '오늘은 어떤 놀이 할까?'];
(function () {
  const home = $('#home'); if (!home || !window.mascot) return;
  const m = mascot(96, 'home-mascot');
  m.classList.add('tap');
  const bub = h('div', { class: 'bubble', role: 'status', 'aria-live': 'polite' }, '');
  home.insertBefore(m, $('#gameGrid')); home.append(bub); // 작은 화면에서는 카드 위 줄에 그대로 자리 잡음
  let greeted = false, bt = 0, li = 0;
  function talk(t) {
    bub.textContent = t; bub.classList.add('show'); clearTimeout(bt); bt = setTimeout(() => bub.classList.remove('show'), 3500);
    m.classList.remove('jump'); void m.offsetWidth; m.classList.add('jump'); setTimeout(() => m.classList.remove('jump'), 2200);
    Voice.say(t);
  }
  tapable(m, () => { Sfx.unlock(); li = (li + 1) % MASCOT_LINES.length; talk(MASCOT_LINES[li]); }, '반짝이에게 말 걸기');
  const first = () => { if (greeted || Screens.cur !== 'home' || Modal.el) return; greeted = true; setTimeout(() => talk(MASCOT_LINES[0]), 400); };
  document.addEventListener('touchend', first); document.addEventListener('mouseup', first);
})();

/* 터치 반응: 손가락이 닿은 곳에 모래알 몇 개가 퍼지고 둥근 물결 (0.45초, 과하지 않게) */
function touchFx(x, y) {
  if (Store.data.settings.fx === false) return;
  const box = h('div', { class: 'tfx', style: `left:${x}px;top:${y}px`, 'aria-hidden': 'true' });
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

/* 스티커북 (아직 없으면 빈 상태 안내) */
function renderBook() {
  const grid = $('#bookGrid'); grid.innerHTML = '';
  const own = Store.data.stickers;
  const have = STICKERS.filter(s => own[s[0]]).length;
  $('#bookCount').textContent = `모은 스티커 ${have} / ${STICKERS.length}`;
  if (!have) {
    grid.append(h('div', { class: 'empty' },
      h('div', { class: 'empty-icon', 'aria-hidden': 'true' }, '🐞'),
      h('p', {}, '아직 스티커가 없어요. 놀이 한 판을 끝내면 첫 스티커가 생겨요!'),
      h('button', { class: 'big-btn', onclick: () => { Sfx.unlock(); if (todayState().step < todayRoute().length && !limitReached()) runRouteStep(); else Screens.go('home'); } }, '▶ 오늘의 순서 시작')));
    Voice.say('아직 스티커가 없어. 놀이를 끝내면 스티커가 생겨!');
  }
  STICKERS.forEach(([e, n]) => {
    const c = own[e] || 0;
    const el = h('div', { class: 'stk' + (c ? '' : ' no') }, h('span', { 'aria-hidden': 'true' }, e), h('small', {}, c ? n : '?'), c > 1 ? h('span', { class: 'cnt' }, '×' + c) : null);
    if (c) tapable(el, () => { Voice.say(n); Sfx.tap(); }, n + (c > 1 ? ' ' + c + '장' : ''));
    else el.setAttribute('aria-label', '아직 없는 스티커');
    grid.append(el);
  });
}
