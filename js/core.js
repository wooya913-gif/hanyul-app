/* 한율이 놀이터 - 공통 기능 (저장, 화면 전환, 목소리, 소리, 보상) */
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'style') e.style.cssText = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  for (const c of kids) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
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

/* ---------- 저장 ---------- */
const Store = {
  key: 'hanyul-play-v1',
  data: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(this.key)) || {}; } catch (e) { this.data = {}; }
    const d = this.data;
    d.stars = d.stars || {};          // {gameId: {level: stars}}
    d.stickers = d.stickers || {};    // {emoji: count}
    d.log = d.log || {};              // {YYYY-MM-DD: {sec, plays, byGame:{id:{plays, errors}}}}
    d.settings = Object.assign({ voice: true, sound: true, music: true, postureMin: 5, fx: true, limitMin: 20, rate: 0.95 }, d.settings || {});
    d.today = d.today || {};
    return d;
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) {} },
  stars(id, lv) { return (this.data.stars[id] || {})[lv] || 0; },
  setStars(id, lv, s) {
    const g = this.data.stars[id] = this.data.stars[id] || {};
    if ((g[lv] || 0) < s) g[lv] = s;
    this.save();
  },
  unlocked(id) { // 다음에 할 단계 번호 (1부터)
    const g = this.data.stars[id] || {};
    let n = 1; while (g[n]) n++; return n;
  },
  totalStars(id) { return Object.values(this.data.stars[id] || {}).reduce((a, b) => a + b, 0); },
  dayKey(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  todayLog() {
    const k = this.dayKey();
    const l = this.data.log[k] = this.data.log[k] || { sec: 0, plays: 0, byGame: {} };
    return l;
  },
  logPlay(id, errors, sec) {
    const l = this.todayLog();
    l.plays++; // 전체 시간은 main.js 타이머가 셈
    const g = l.byGame[id] = l.byGame[id] || { plays: 0, errors: 0, sec: 0 };
    g.plays++; g.errors += errors; g.sec += sec;
    this.save();
  }
};

/* ---------- 목소리 (iPad 한국어 음성) ---------- */
const Voice = {
  voice: null, last: '', clips: null, buf: {}, src: null, seq: 0,
  /* 녹음 파일 이름: 문장을 정리한 뒤 해시 (tools/make_voice.py와 같은 규칙) */
  clean(text) { return String(text).replace(/[^\uAC00-\uD7A3a-zA-Z0-9\s.,!?~]/g, ' ').replace(/\s+/g, ' ').trim(); },
  key(t) { let h1 = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h1 ^= t.charCodeAt(i); h1 = Math.imul(h1, 16777619) >>> 0; } return ('0000000' + h1.toString(16)).slice(-8); },
  init() {
    // AI 목소리 녹음 목록 불러오기 (없으면 기기 목소리 사용)
    try {
      const x = new XMLHttpRequest(); x.open('GET', 'voice/index.json');
      x.onload = () => { try { this.clips = new Set(JSON.parse(x.responseText)); } catch (e) {} };
      x.send();
    } catch (e) {}
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices().filter(v => /ko/i.test(v.lang));
      this.voice = vs.find(v => /yuna|유나|sora|premium|enhanced/i.test(v.name)) || vs[0] || null;
    };
    pick(); speechSynthesis.onvoiceschanged = pick;
  },
  stop() {
    this.seq++;
    if (this.src) { try { this.src.stop(0); } catch (e) {} this.src = null; }
    if ('speechSynthesis' in window) try { speechSynthesis.cancel(); } catch (e) {}
  },
  say(text) {
    if (!Store.data.settings.voice || !text) return;
    const t = this.clean(text); if (!t) return;
    this.last = text; this.stop();
    const k = this.key(t);
    if (this.clips && this.clips.has(k) && Sfx.ctx) { this.playClip(k, t); return; }
    this.tts(t);
  },
  playClip(k, t) {
    const my = this.seq, ctx = Sfx.ctx;
    const play = b => {
      if (my !== this.seq) return;
      try { const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); Bgm.duck(true); s.onended = () => { if (this.src === s) Bgm.duck(false); }; s.start(0); this.src = s; } catch (e) { this.tts(t); }
    };
    if (this.buf[k]) return play(this.buf[k]);
    const x = new XMLHttpRequest(); x.open('GET', 'voice/' + k + '.mp3?v=st1'); x.responseType = 'arraybuffer';
    x.onload = () => {
      if (x.status !== 200) return this.tts(t);
      try { ctx.decodeAudioData(x.response, b => { this.buf[k] = b; play(b); }, () => this.tts(t)); } catch (e) { this.tts(t); }
    };
    x.onerror = () => this.tts(t);
    x.send();
  },
  tts(t) {
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'ko-KR'; u.rate = Store.data.settings.rate; u.pitch = 1.1;
      if (this.voice) u.voice = this.voice;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
};

/* ---------- 효과음 (WebAudio, 파일 없음) ---------- */
const Sfx = {
  ctx: null,
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      // iOS: 손가락을 뗄 때 빈 소리를 한 번 틀어야 소리가 열림
      const b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0);
    } catch (e) {}
  },
  tone(freq, dur = .15, type = 'sine', vol = .18, when = 0) {
    if (!Store.data.settings.sound || !this.ctx) return;
    try { this._tone(freq, dur, type, vol, when); } catch (e) {}
  },
  _tone(freq, dur, type, vol, when) {
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + .05);
  },
  whoosh() {
    if (!Store.data.settings.sound || !this.ctx) return;
    try {
      const ctx = this.ctx, n = Math.floor(ctx.sampleRate * .6), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * k) * .18; }
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8;
      const t = ctx.currentTime; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2200, t + .55);
      s.buffer = b; s.connect(f); f.connect(ctx.destination); s.start(0);
    } catch (e) {}
  },
  good() { this.tone(660, .12); this.tone(990, .18, 'sine', .15, .09); },
  tap() { this.tone(520, .07, 'triangle', .12); },
  soft() { this.tone(220, .18, 'triangle', .12); },
  star(i = 0) { this.tone(880 + i * 120, .25, 'sine', .14); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .3, 'triangle', .16, i * .13)); },
  blow() {
    if (!Store.data.settings.sound || !this.ctx) return;
    try { this._blow(); } catch (e) {}
  },
  _blow() {
    const n = Math.floor(this.ctx.sampleRate * .4), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * .5;
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    s.buffer = b; s.connect(f); f.connect(this.ctx.destination); s.start(0); // 옛 사파리는 인자 필수
  }
};

/* ---------- 배경음악 (잔잔한 오르골, bgm.mp3 한 번 받아 반복) ---------- */
const Bgm = {
  vol: .22, gain: null, src: null, buf: null, loading: false,
  on() { return Store.data.settings.music !== false; },
  start() {
    const ctx = Sfx.ctx; if (!ctx || !this.on() || this.src) return;
    if (this.buf) return this._play();
    if (this.loading) return; this.loading = true;
    try {
      const x = new XMLHttpRequest(); x.open('GET', 'bgm.mp3?v=1'); x.responseType = 'arraybuffer';
      x.onload = () => { this.loading = false; if (x.status !== 200) return;
        try { ctx.decodeAudioData(x.response, b => { this.buf = b; this._play(); }, () => {}); } catch (e) {} };
      x.onerror = () => { this.loading = false; };
      x.send();
    } catch (e) { this.loading = false; }
  },
  _play() {
    if (!this.on() || this.src) return;
    try {
      const ctx = Sfx.ctx;
      if (!this.gain) { this.gain = ctx.createGain(); this.gain.connect(ctx.destination); }
      this.gain.gain.value = this.vol;
      const s = ctx.createBufferSource(); s.buffer = this.buf; s.loop = true; s.connect(this.gain); s.start(0); this.src = s;
    } catch (e) {}
  },
  stop() { try { if (this.src) this.src.stop(0); } catch (e) {} this.src = null; },
  duck(on) { // 목소리 나올 때 살짝 줄이기
    try { if (this.gain) { const t = Sfx.ctx.currentTime; this.gain.gain.cancelScheduledValues(t); this.gain.gain.setValueAtTime(this.gain.gain.value, t); this.gain.gain.linearRampToValueAtTime(on ? this.vol * .35 : this.vol, t + .3); } } catch (e) {}
  },
  toggle() { Store.data.settings.music = !this.on(); Store.save(); if (this.on()) this.start(); else this.stop(); return this.on(); }
};

/* ---------- 장면 넘어갈 때 모래바람 (캔버스 하나, 0.7초) ---------- */
const Sand = {
  c: null, ctx: null, raf: 0,
  run() {
    try { this._run(); } catch (e) {}
  },
  _run() {
    const W = window.innerWidth, H = window.innerHeight;
    if (!this.c) {
      this.c = document.createElement('canvas');
      this.c.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:40';
      document.body.appendChild(this.c); this.ctx = this.c.getContext('2d');
    }
    const c = this.c, ctx = this.ctx;
    c.width = W; c.height = H; c.style.display = 'block'; // 저사양: 해상도 1배
    cancelAnimationFrame(this.raf);
    const COLS = ['#e8c68a', '#d9b06a', '#f3dcae', '#c9995a', '#fbe9c6'];
    const N = W * H > 900000 ? 220 : 170, P = [];
    for (let i = 0; i < N; i++) P.push({ x: -Math.random() * W * .6, y: Math.random() * H, v: (1.3 + Math.random()) * W, a: Math.random() * 6.3, s: 1.5 + Math.random() * 3.5, col: COLS[i % COLS.length], w: 1 + Math.random() * 2 });
    const T = 700, t0 = Date.now();
    Sfx.whoosh();
    const frame = () => {
      const t = (Date.now() - t0) / T, dt = 1 / 60;
      ctx.clearRect(0, 0, W, H);
      if (t >= 1) { c.style.display = 'none'; return; }
      // 모래 먼지 띠: 왼쪽에서 오른쪽으로 쓸고 지나감
      const bx = -W * .5 + t * W * 1.9;
      const g = ctx.createLinearGradient(bx - W * .35, 0, bx + W * .35, 0);
      const al = .55 * Math.sin(Math.PI * t);
      g.addColorStop(0, 'rgba(232,198,138,0)'); g.addColorStop(.5, 'rgba(226,190,128,' + al.toFixed(3) + ')'); g.addColorStop(1, 'rgba(232,198,138,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, 3 * (1 - t));
      for (let i = 0; i < N; i++) {
        const p = P[i]; p.a += p.w * dt * 4;
        p.x += p.v * dt; p.y += Math.sin(p.a) * 3;
        ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, p.s * 2.2, p.s);
      }
      ctx.globalAlpha = 1;
      this.raf = requestAnimationFrame(frame);
    };
    frame();
  }
};

function toast(msg, ms = 1400) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms);
}
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* 칭찬 문구 (결과보다 과정 칭찬) */
const PRAISE = ['천천히 잘했어!', '끝까지 집중했구나!', '차분하게 해냈어!', '눈으로 잘 보고 했네!', '포기하지 않았어!', '멋지게 기다렸어!'];
const RETRY = ['괜찮아, 다시 천천히 해 볼까?', '숨 한 번 쉬고 다시 해 보자', '조금만 더 천천히!'];

/* ---------- 스티커 ---------- */
const STICKERS = [
  ['🐞', '무당벌레'], ['🦋', '나비'], ['🐝', '꿀벌'], ['🐛', '애벌레'], ['🐜', '개미'], ['🐠', '열대어'], ['🐌', '달팽이'], ['🐙', '문어'],
  ['🕷️', '거미'], ['🦂', '전갈'], ['🐿', '다람쥐'], ['🦀', '꽃게'], ['🐬', '돌고래'], ['🐣', '병아리'], ['🐢', '거북이'], ['🐸', '개구리'],
  ['🌸', '벚꽃'], ['🌻', '해바라기'], ['🌷', '튤립'], ['🍀', '네잎클로버'], ['🍄', '버섯'], ['🌿', '풀잎'], ['🍁', '단풍잎'], ['🌳', '나무'],
  ['⭐', '별'], ['🌟', '반짝별'], ['🌙', '달'], ['☀️', '해'], ['🌈', '무지개'], ['☁️', '구름'], ['☄️', '별똥별'], ['🌠', '유성'],
  ['🌍', '지구'], ['🌕', '보름달'], ['🌌', '은하수'], ['🎂', '케익'], ['🕯️', '촛불'], ['🎈', '풍선'], ['🎉', '파티'], ['🍭', '막대사탕']
];
function giveSticker(rng) {
  const own = Store.data.stickers;
  const missing = STICKERS.filter(s => !own[s[0]]);
  const pool = missing.length && Math.random() < .8 ? missing : STICKERS;
  const s = pool[Math.floor(Math.random() * pool.length)];
  own[s[0]] = (own[s[0]] || 0) + 1; Store.save();
  return s;
}

/* ---------- 화면 ---------- */
const Screens = {
  cur: 'home',
  go(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    if (this.cur !== undefined && Store.data.settings.fx !== false) Sand.run();
    this.cur = id;
    if (window.onScreen) window.onScreen(id);
  }
};

/* ---------- 게임 등록 & 실행 ---------- */
const Games = { list: [], byId: {} };
function registerGame(g) { Games.list.push(g); Games.byId[g.id] = g; }

const Play = {
  game: null, level: 1, cleanup: null, t0: 0, errors: 0, hintText: '', onFinish: null,
  start(game, level, onFinish) {
    this.stop();
    this.game = game; this.level = level; this.errors = 0; this.t0 = Date.now(); this.onFinish = onFinish || null;
    $('#playTitle').textContent = `${game.icon} ${game.name}  ${level}단계`;
    $('#playHint').textContent = '';
    const stage = $('#stage'); stage.innerHTML = ''; stage.style.background = game.bg || '#fff';
    Screens.go('play');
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
    // 스테이지 크기 확정 후 시작
    requestAnimationFrame(() => requestAnimationFrame(() => { this.cleanup = game.start(api) || null; }));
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

/* ---------- 보상: 케익 촛불 끄기 + 스티커 ---------- */
const Reward = {
  /* 칭찬 + 별 + 바로 스티커 (케익·촛불 단계는 뺐음) */
  show(stars, onNext, onList, onRetry) {
    const ov = $('#reward'); ov.innerHTML = '';
    const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
    const st = h('div', { class: 'stars-row' });
    for (let i = 0; i < 3; i++) st.append(h('span', { class: 'rstar' + (i < stars ? ' on' : ''), style: `-webkit-animation-delay:${.25 + i * .22}s;animation-delay:${.25 + i * .22}s` }, i < stars ? '⭐' : '☆'));
    const s = giveSticker();
    const msg = h('p', {}, `${s[1]} 스티커를 받았어!`);
    const mrow = h('div', { class: 'reward-mid' }, window.mascot ? mascot(110, 'jump') : '', h('div', { class: 'sticker-big' }, s[0]));
    ov.append(h('h3', {}, praise), st, mrow, msg,
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn alt', onclick: () => { ov.classList.remove('show'); onList(); } }, '◀ 뒤로'),
        h('button', { class: 'big-btn alt', onclick: () => { ov.classList.remove('show'); onRetry(); } }, '↻ 다시 하기'),
        h('button', { class: 'big-btn', onclick: () => { ov.classList.remove('show'); onNext(); } }, '다음 단계 ▶')));
    ov.classList.add('show');
    Sfx.win();
    for (let i = 0; i < stars; i++) setTimeout(() => Sfx.star(i), 200 + i * 220);
    Voice.say(`${praise} ${s[1]} 스티커를 받았어!`);
  }
};

/* ---------- 단계 선택 ---------- */
function showLevels(g) {
  $('#levelsTitle').textContent = `${g.icon} ${g.name}`;
  $('#levelsDesc').textContent = g.desc;
  const grid = $('#levelGrid'); grid.innerHTML = '';
  const next = Store.unlocked(g.id);
  for (let i = 1; i <= g.levels; i++) {
    const s = Store.stars(g.id, i);
    const locked = i > next;
    const b = h('div', { role: 'button', class: 'lv' + (locked ? ' locked' : '') + (i === next ? ' next' : '') },
      locked ? '🔒' : String(i), h('small', {}, s ? '⭐'.repeat(s) : ''));
    if (!locked) b.addEventListener('click', () => { Sfx.tap(); Play.start(g, i); });
    grid.append(b);
  }
  Screens.go('levels');
  Voice.say(g.name);
  const nb = $('.lv.next', grid); if (nb) setTimeout(() => nb.scrollIntoView({ block: 'center' }), 50);
}

/* ---------- 캔버스 도우미 (저사양: 해상도 최대 2배) ---------- */
/* 오래된 기기(포인터 이벤트 없음)는 그림 해상도를 낮춰 빠르게 */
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
