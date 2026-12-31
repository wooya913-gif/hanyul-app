/* 소리: 안내 목소리(녹음 파일 → 없거나 인터넷이 끊기면 기기 목소리), 효과음, 배경음악 */
'use strict';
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
      // eslint-disable-next-line compat/compat -- 있는지 확인하고 webkitAudioContext로 대신 씀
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

