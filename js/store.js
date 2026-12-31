/* 저장: 기기 안(localStorage)에만 저장해요. 서버는 없어요.
   - 새로고침·앱 다시 열기에도 별, 스티커, 기록, 설정이 남아요.
   - 사파리 개인정보 보호 모드처럼 저장이 막히면 메모리에만 두고 부모 화면에 알려요.
   - 지우기·불러오기 전에는 백업을 남겨 "되돌리기"가 가능해요. */
'use strict';
const SCHEMA = 2;
const SafeStorage = {
  ok: true, mem: {},
  test() { try { const k = '__hy_t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); this.ok = true; } catch (e) { this.ok = false; } return this.ok; },
  get(k) { if (this.ok) { try { return localStorage.getItem(k); } catch (e) { this.ok = false; } } return k in this.mem ? this.mem[k] : null; },
  set(k, v) { this.mem[k] = v; if (!this.ok) return false; try { localStorage.setItem(k, v); return true; } catch (e) { this.ok = false; return false; } },
  remove(k) { delete this.mem[k]; if (this.ok) try { localStorage.removeItem(k); } catch (e) {} }
};

const DEFAULT_SETTINGS = { voice: true, sound: true, music: true, postureMin: 5, fx: true, limitMin: 20, rate: 0.95 };

const Store = {
  key: 'hanyul-play-v1',
  backupKey: 'hanyul-play-v1-backup',
  data: null,
  load() {
    SafeStorage.test();
    let d = null;
    try { d = JSON.parse(SafeStorage.get(this.key)); } catch (e) { d = null; }
    this.data = this.normalize(d);
    return this.data;
  },
  /* 빠진 칸을 채우고 옛 형식을 새 형식으로 (불러오기에도 사용) */
  normalize(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
    d.stars = obj(d.stars);          // {gameId: {level: stars}}
    d.stickers = obj(d.stickers);    // {emoji: count}
    d.log = obj(d.log);              // {YYYY-MM-DD: {sec, plays, byGame:{id:{plays, errors, sec}}}}
    d.settings = Object.assign({}, DEFAULT_SETTINGS, obj(d.settings));
    d.today = obj(d.today);
    d.favorites = Array.isArray(d.favorites) ? d.favorites.filter(x => typeof x === 'string') : [];
    d.lastPlayed = obj(d.lastPlayed); // {gameId: timestamp}
    d.errors = Array.isArray(d.errors) ? d.errors.slice(-20) : [];
    d.onboarded = !!d.onboarded || Object.keys(d.stars).length > 0; // 이미 놀던 기기는 첫 안내 생략
    d.schema = SCHEMA;
    return d;
  },
  save() { return SafeStorage.set(this.key, JSON.stringify(this.data)); },
  persistent() { return SafeStorage.ok; },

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
    return this.data.log[k] = this.data.log[k] || { sec: 0, plays: 0, byGame: {} };
  },
  logPlay(id, errors, sec) {
    const l = this.todayLog();
    l.plays++; // 전체 시간은 wellbeing.js 타이머가 셈
    const g = l.byGame[id] = l.byGame[id] || { plays: 0, errors: 0, sec: 0 };
    g.plays++; g.errors += errors; g.sec += sec;
    this.data.lastPlayed[id] = Date.now();
    this.save();
  },

  /* 즐겨찾기 */
  isFav(id) { return this.data.favorites.indexOf(id) >= 0; },
  toggleFav(id) {
    const f = this.data.favorites, i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    this.save(); return i < 0;
  },

  /* 오류 기록 (부모 화면에서 볼 수 있게 최근 20개) */
  logError(msg) {
    if (!this.data) return;
    this.data.errors.push({ t: Date.now(), m: String(msg).slice(0, 200) });
    this.data.errors = this.data.errors.slice(-20);
    this.save();
  },

  /* ---------- 백업·되돌리기 ---------- */
  backup() { const s = JSON.stringify(this.data); SafeStorage.set(this.backupKey, s); return s; },
  restore(snapshot) {
    const s = snapshot || SafeStorage.get(this.backupKey); if (!s) return false;
    try { this.data = this.normalize(JSON.parse(s)); this.save(); return true; } catch (e) { return false; }
  },
  reset() { const snap = this.backup(); this.data = this.normalize({ onboarded: true }); this.save(); return snap; },

  /* ---------- 내보내기 / 불러오기 ---------- */
  exportJSON() { return JSON.stringify({ app: 'hanyul-nolliteo', schema: SCHEMA, exportedAt: new Date().toISOString(), data: this.data }, null, 1); },
  exportCSV() {
    const rows = [['날짜', '놀이', '끝낸 판', '실수', '시간(초)']];
    Object.keys(this.data.log).sort().forEach(day => {
      const l = this.data.log[day];
      const ids = Object.keys(l.byGame || {});
      if (!ids.length) rows.push([day, '(전체)', l.plays || 0, 0, l.sec || 0]);
      ids.forEach(id => { const g = l.byGame[id], gm = Games.byId[id]; rows.push([day, gm ? gm.name : id, g.plays || 0, g.errors || 0, g.sec || 0]); });
    });
    const esc = v => { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\uFEFF' + rows.map(r => r.map(esc).join(',')).join('\n'); // 엑셀에서 한글 안 깨지게 BOM
  },
  /* 다른 주소·기기로 옮기는 짧은 묶음 (기록 표는 빼고 진행만) */
  transferPayload() {
    const d = this.data;
    return b64encode(JSON.stringify({ s: SCHEMA, stars: d.stars, stickers: d.stickers, settings: d.settings, favorites: d.favorites }));
  },
  parseImport(text) {
    let o = JSON.parse(text);
    if (o && o.app === 'hanyul-nolliteo' && o.data) o = o.data;
    if (!o || typeof o !== 'object' || (!o.stars && !o.stickers && !o.settings)) throw new Error('한율이 놀이터 기록 파일이 아니에요');
    return o;
  },
  /* 합치기: 별은 높은 쪽, 스티커는 많은 쪽, 기록은 없는 날만 더함 */
  importData(o, mode) {
    const snap = this.backup();
    if (mode === 'replace') { this.data = this.normalize(o); this.data.onboarded = true; }
    else {
      const d = this.data, n = this.normalize(JSON.parse(JSON.stringify(o)));
      Object.keys(n.stars).forEach(id => { const g = d.stars[id] = d.stars[id] || {}; Object.keys(n.stars[id]).forEach(lv => { g[lv] = Math.max(g[lv] || 0, n.stars[id][lv] || 0); }); });
      Object.keys(n.stickers).forEach(e => { d.stickers[e] = Math.max(d.stickers[e] || 0, n.stickers[e] || 0); });
      Object.keys(n.log).forEach(k => { if (!d.log[k]) d.log[k] = n.log[k]; });
      n.favorites.forEach(f => { if (d.favorites.indexOf(f) < 0) d.favorites.push(f); });
    }
    this.save();
    return snap;
  }
};

/* 앱을 열자마자 저장된 기록을 불러와요 (다른 파일이 Store.data를 바로 쓸 수 있게) */
Store.load();
