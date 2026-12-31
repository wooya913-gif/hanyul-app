/* 놀이 실행 공통: 놀이 등록, 놀이 시작·끝, 보상(칭찬+별+스티커), 단계 선택, 캔버스 도우미
   (저장 = store.js, 소리 = audio.js, 화면·알림 = ui.js) */
'use strict';

/* 칭찬 문구 (결과보다 과정 칭찬) */
const PRAISE = ['천천히 잘했어!', '끝까지 집중했구나!', '차분하게 해냈어!', '눈으로 잘 보고 했네!', '포기하지 않았어!', '멋지게 기다렸어!'];

/* ---------- 스티커 ---------- */
const STICKERS = [
  ['🐞', '무당벌레'], ['🦋', '나비'], ['🐝', '꿀벌'], ['🐛', '애벌레'], ['🐜', '개미'], ['🐠', '열대어'], ['🐌', '달팽이'], ['🐙', '문어'],
  ['🕷️', '거미'], ['🦂', '전갈'], ['🐿', '다람쥐'], ['🦀', '꽃게'], ['🐬', '돌고래'], ['🐣', '병아리'], ['🐢', '거북이'], ['🐸', '개구리'],
  ['🌸', '벚꽃'], ['🌻', '해바라기'], ['🌷', '튤립'], ['🍀', '네잎클로버'], ['🍄', '버섯'], ['🌿', '풀잎'], ['🍁', '단풍잎'], ['🌳', '나무'],
  ['⭐', '별'], ['🌟', '반짝별'], ['🌙', '달'], ['☀️', '해'], ['🌈', '무지개'], ['☁️', '구름'], ['☄️', '별똥별'], ['🌠', '유성'],
  ['🌍', '지구'], ['🌕', '보름달'], ['🌌', '은하수'], ['🎂', '케익'], ['🕯️', '촛불'], ['🎈', '풍선'], ['🎉', '파티'], ['🍭', '막대사탕']
];
function giveSticker() {
  const own = Store.data.stickers;
  const missing = STICKERS.filter(s => !own[s[0]]);
  const pool = missing.length && Math.random() < .8 ? missing : STICKERS;
  const s = pool[Math.floor(Math.random() * pool.length)];
  own[s[0]] = (own[s[0]] || 0) + 1; Store.save();
  return s;
}

/* ---------- 게임 등록 & 실행 ---------- */
const Games = { list: [], byId: {} };
function registerGame(g) { Games.list.push(g); Games.byId[g.id] = g; }

const Play = {
  game: null, level: 1, cleanup: null, t0: 0, errors: 0, hintText: '', onFinish: null,
  start(game, level, onFinish) {
    this.stop();
    this.game = game; this.level = level; this.errors = 0; this.t0 = Date.now(); this.onFinish = onFinish || null;
    $('#playTitle').textContent = `${game.icon} ${game.name} ${level}단계`;
    $('#playHint').textContent = '';
    const stage = $('#stage'); stage.innerHTML = ''; stage.style.background = game.bg || '#fff';
    Screens.go('play');
    Screens.setRoute('levels/' + game.id); // 새로고침하면 이 놀이의 단계 화면으로
    const api = {
      level, stage,
      rng: RNG(level * 7919 + game.id.length * 104729 + (game.seedSalt || 0)),
      say: (t) => { Voice.say(t); },
      hint: (t, speak = true) => { this.hintText = t; $('#playHint').textContent = t; if (speak) Voice.say(t); },
      good: () => Sfx.good(),
      bad: (el, msg) => { this.errors++; Sfx.soft(); if (el) shake(el); if (msg) toast(msg); },
      error: () => { this.errors++; },
      finish: (stars) => this.finish(stars),
      guide: (fn) => { if (typeof Guide !== 'undefined') Guide.set(fn); },
      pulse: (el) => { if (typeof Juice !== 'undefined') Juice.pulse(el); },
      onCleanup: (fn) => { (this._cl = this._cl || []).push(fn); }
    };
    // 스테이지 크기 확정 후 시작. 놀이 코드에 문제가 있어도 앱이 멈추지 않게 대비 화면을 보여줌
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (this.game !== game || this.level !== level) return;
      try { this.cleanup = game.start(api) || null; } catch (e) { this.fail(game, level, e); }
    }));
  },
  fail(game, level, e) {
    ErrorGuard.report(game.id + ' ' + level + ': ' + ((e && e.message) || e));
    const after = this.onFinish, stage = $('#stage'); stage.innerHTML = '';
    stage.append(h('div', { class: 'center-col fallback' },
      h('div', { class: 'fallback-icon', 'aria-hidden': 'true' }, '🐞'),
      h('p', {}, '앗, 이 놀이가 잘 안 열렸어요'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn alt', onclick: () => showLevels(game) }, '◀ 단계 고르기'),
        h('button', { class: 'big-btn', onclick: () => Play.start(game, level, after) }, '↻ 다시 열기'))));
    Voice.say('앗, 잘 안 열렸어. 다시 해 볼까?');
  },
  stop() {
    if (this.cleanup) { try { this.cleanup(); } catch (e) {} }
    (this._cl || []).forEach(f => { try { f(); } catch (e) {} });
    this._cl = []; this.cleanup = null;
    Voice.stop();
  },
  finish(stars) {
    stars = clamp(Math.round(stars), 1, 3);
    const sec = Math.round((Date.now() - this.t0) / 1000);
    Store.setStars(this.game.id, this.level, stars);
    Store.logPlay(this.game.id, this.errors, sec);
    const g = this.game, lv = this.level, after = this.onFinish;
    this.stop();
    Reward.show(stars, () => {
      if (after) return after();
      if (lv < g.levels) Play.start(g, lv + 1);
      else { showLevels(g); }
    }, () => { if (after) return after(true); showLevels(g); },
    () => Play.start(g, lv, after));
  }
};

/* ---------- 보상: 칭찬 + 별 + 바로 스티커 ---------- */
const Reward = {
  onList: null,
  isOpen() { return $('#reward').classList.contains('show'); },
  close() { $('#reward').classList.remove('show'); },
  show(stars, onNext, onList, onRetry) {
    const ov = $('#reward'); ov.innerHTML = '';
    const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    const st = h('div', { class: 'stars-row', 'aria-label': `별 ${stars}개` });
    for (let i = 0; i < 3; i++) st.append(h('span', { class: 'rstar' + (i < stars ? ' on' : ''), 'aria-hidden': 'true', style: `-webkit-animation-delay:${.25 + i * .22}s;animation-delay:${.25 + i * .22}s` }, i < stars ? '⭐' : '☆'));
    const s = giveSticker();
    const msg = h('p', {}, `${s[1]} 스티커를 받았어!`);
    const mrow = h('div', { class: 'reward-mid' }, window.mascot ? mascot(110, 'jump') : '', h('div', { class: 'sticker-big', 'aria-hidden': 'true' }, s[0]));
    const act = fn => () => { this.close(); fn(); };
    this.onList = act(onList);
    const nextBtn = h('button', { class: 'big-btn', onclick: act(onNext) }, '다음 단계 ▶');
    ov.append(h('div', { class: 'reward-box' }, h('h3', {}, praise), st, mrow, msg,
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn alt', onclick: this.onList }, '◀ 뒤로'),
        h('button', { class: 'big-btn alt', onclick: act(onRetry) }, '↻ 다시 하기'),
        nextBtn)));
    ov.classList.add('show');
    setTimeout(() => { if (document.body.classList.contains('kbd')) nextBtn.focus(); }, 50);
    Sfx.win();
    for (let i = 0; i < stars; i++) setTimeout(() => Sfx.star(i), 200 + i * 220);
    Voice.say(`${praise} ${s[1]} 스티커를 받았어!`);
  }
};

/* ---------- 단계 선택 (+ 즐겨찾기 하트) ---------- */
function showLevels(g) {
  $('#levelsTitle').textContent = `${g.icon} ${g.name}`;
  $('#levelsDesc').textContent = g.desc;
  const fav = $('#btnFav');
  const updFav = () => { const on = Store.isFav(g.id); fav.textContent = on ? '💛' : '🤍'; fav.setAttribute('aria-pressed', on ? 'true' : 'false'); fav.setAttribute('aria-label', on ? '즐겨찾기에서 빼기' : '즐겨찾기에 넣기'); };
  fav.onclick = () => { Sfx.tap(); const on = Store.toggleFav(g.id); updFav(); toast(on ? '💛 즐겨찾기에 넣었어요' : '즐겨찾기에서 뺐어요'); };
  updFav();
  const grid = $('#levelGrid'); grid.innerHTML = '';
  const next = Store.unlocked(g.id);
  for (let i = 1; i <= g.levels; i++) {
    const s = Store.stars(g.id, i);
    const locked = i > next;
    const b = h('div', { class: 'lv' + (locked ? ' locked' : '') + (i === next ? ' next' : '') },
      h('span', { 'aria-hidden': 'true' }, locked ? '🔒' : String(i)), h('small', { 'aria-hidden': 'true' }, s ? '⭐'.repeat(s) : ''));
    if (locked) { b.setAttribute('aria-label', `${i}단계 잠김`); b.setAttribute('aria-disabled', 'true'); }
    else tapable(b, () => { Sfx.tap(); Play.start(g, i); }, `${i}단계${s ? ', 별 ' + s + '개' : ''}`);
    grid.append(b);
  }
  Screens.go('levels', 'levels/' + g.id);
  Voice.say(g.name);
  const nb = $('.lv.next', grid); if (nb) setTimeout(() => nb.scrollIntoView({ block: 'center' }), 50);
}

/* ---------- 캔버스 도우미 (저사양: 해상도 최대 2배) ---------- */
/* 오래된 기기(포인터 이벤트 없음)는 그림 해상도를 낮춰 빠르게 */
// eslint-disable-next-line compat/compat -- 없는지 확인하는 용도
const OLD_DEVICE = !window.PointerEvent;
const MAX_DPR = OLD_DEVICE ? 1.25 : 2;
function makeCanvas(stage) {
  const r = stage.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const c = h('canvas'); c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
  stage.append(c);
  const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, ctx, w: r.width, h: r.height, dpr };
}
function canvasPoint(c, e) { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function emojiFont(px) { return `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; }
