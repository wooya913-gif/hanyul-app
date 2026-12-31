/* 부모님 화면: 기록, 놀이 찾기(검색·영역·정렬·즐겨찾기), 설정, 기록 관리(내보내기·옮기기·불러오기·지우기+되돌리기)
   아이 화면은 글 없이 단순하게, 글이 필요한 관리 기능은 모두 여기에 둬요. */
'use strict';

const Parent = {
  q: '', area: 'all', sort: 'default',

  render() {
    const body = $('#parentBody'); body.innerHTML = '';
    if (!Store.persistent()) body.append(h('div', { class: 'notice warn', role: 'alert' },
      '⚠️ 이 브라우저는 기록을 저장하지 못하고 있어요. 사파리 "개인정보 보호 브라우징"을 끄거나 홈 화면 앱으로 열어 주세요. 지금 기록은 창을 닫으면 사라져요.'));
    body.append(
      this.section('오늘', this.today()),
      this.section('최근 7일', this.week()),
      this.section('놀이 찾기', this.finder()),
      this.section('설정', this.settings()),
      this.section('기록 관리', this.data()),
      this.section('함께 쓰면 좋은 방법', this.tips())
    );
    const errs = Store.data.errors;
    if (errs.length) body.append(this.section('문제 기록', this.errors()));
  },
  section(title, content) {
    const id = 'ps-' + title.replace(/\s/g, '');
    return h('section', { class: 'psec', 'aria-labelledby': id }, h('h4', { id }, title), content);
  },

  today() {
    const l = Store.todayLog(), lim = Store.data.settings.limitMin;
    return h('div', { class: 'kpis' },
      this.kpi(Math.round(l.sec / 60) + '분', lim ? `오늘 놀이 시간 (하루 ${lim}분)` : '오늘 놀이 시간'),
      this.kpi(String(l.plays), '끝낸 판'),
      this.kpi(String(STICKERS.filter(s => Store.data.stickers[s[0]]).length) + '/' + STICKERS.length, '모은 스티커'));
  },
  kpi(v, label) { return h('div', { class: 'kpi' }, h('b', {}, v), h('span', {}, label)); },

  week() {
    const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(Store.dayKey(d)); }
    if (!days.some(k => Store.data.log[k])) return h('div', { class: 'empty small' }, h('p', {}, '아직 기록이 없어요. 아이가 놀이를 끝내면 여기에 하루씩 쌓여요.'));
    const tbl = h('table', {}, h('caption', { class: 'sr' }, '최근 7일 놀이 기록'),
      h('tr', {}, h('th', { scope: 'col' }, '날짜'), h('th', { scope: 'col' }, '놀이 시간'), h('th', { scope: 'col' }, '끝낸 판'), h('th', { scope: 'col' }, '실수/판')));
    days.forEach(k => {
      const l = Store.data.log[k];
      if (!l) { tbl.append(h('tr', { class: 'dim' }, h('td', {}, k.slice(5)), h('td', {}, '-'), h('td', {}, '-'), h('td', {}, '-'))); return; }
      const errs = Object.values(l.byGame).reduce((a, g) => a + g.errors, 0);
      tbl.append(h('tr', {}, h('td', {}, k.slice(5)), h('td', {}, Math.round(l.sec / 60) + '분'), h('td', {}, String(l.plays)), h('td', {}, l.plays ? (errs / l.plays).toFixed(1) : '-')));
    });
    return h('div', { class: 'table-wrap' }, tbl);
  },

  /* ---------- 놀이 찾기 ---------- */
  finder() {
    const wrap = h('div', {});
    const list = h('div', { class: 'finder-list', role: 'list', 'aria-live': 'polite' });
    const input = h('input', { type: 'search', placeholder: '놀이 이름이나 태그 (예: 한글, 기억)', 'aria-label': '놀이 찾기', value: this.q });
    input.addEventListener('input', () => { this.q = input.value; draw(); });
    const areaSel = this.select([['all', '모든 영역'], ['fav', '💛 즐겨찾기']].concat(AREAS.map(a => [a.key, a.title])), this.area, v => { this.area = v; draw(); }, '영역');
    const sortSel = this.select([['default', '기본 순서'], ['name', '이름 순'], ['progress', '많이 한 순'], ['recent', '최근에 한 순'], ['least', '적게 한 순']], this.sort, v => { this.sort = v; draw(); }, '정렬');
    const draw = () => {
      list.innerHTML = '';
      const items = this.filtered();
      if (!items.length) { list.append(h('div', { class: 'empty small' }, h('p', {}, this.area === 'fav' ? '아직 즐겨찾기가 없어요. 아래 목록이나 단계 화면의 🤍를 눌러 넣어요.' : '찾는 놀이가 없어요. 다른 낱말로 찾아보세요.'))); return; }
      items.forEach(g => list.append(this.row(g, draw)));
    };
    wrap.append(h('div', { class: 'controls' }, input, areaSel, sortSel), list);
    draw();
    return wrap;
  },
  filtered() {
    const q = this.q.trim().toLowerCase();
    let items = Games.list.slice();
    if (this.area === 'fav') items = items.filter(g => Store.isFav(g.id));
    else if (this.area !== 'all') { const a = AREAS.filter(x => x.key === this.area)[0]; items = items.filter(g => a && a.ids.indexOf(g.id) >= 0); }
    if (q) items = items.filter(g => (g.name + ' ' + g.tag + ' ' + (g.desc || '') + ' ' + ((areaOf(g.id) || {}).title || '')).toLowerCase().indexOf(q) >= 0);
    const order = []; AREAS.forEach(a => a.ids.forEach(id => order.push(id)));
    const idx = g => { const i = order.indexOf(g.id); return i < 0 ? 999 : i; };
    const done = g => Math.min(Store.unlocked(g.id) - 1, g.levels);
    const sorters = {
      default: (a, b) => idx(a) - idx(b),
      name: (a, b) => a.name.localeCompare(b.name, 'ko'),
      progress: (a, b) => done(b) - done(a) || idx(a) - idx(b),
      least: (a, b) => done(a) - done(b) || idx(a) - idx(b),
      recent: (a, b) => (Store.data.lastPlayed[b.id] || 0) - (Store.data.lastPlayed[a.id] || 0) || idx(a) - idx(b)
    };
    return items.sort(sorters[this.sort] || sorters.default);
  },
  row(g, redraw) {
    const done = Math.min(Store.unlocked(g.id) - 1, g.levels), last = Store.data.lastPlayed[g.id];
    const fav = Store.isFav(g.id);
    const favBtn = h('button', { class: 'icon-btn sm', 'aria-pressed': fav ? 'true' : 'false', 'aria-label': (fav ? '즐겨찾기에서 빼기: ' : '즐겨찾기에 넣기: ') + g.name }, fav ? '💛' : '🤍');
    favBtn.addEventListener('click', () => { const on = Store.toggleFav(g.id); toast(on ? '💛 즐겨찾기에 넣었어요' : '즐겨찾기에서 뺐어요'); redraw(); });
    const open = h('button', { class: 'pill sm', 'aria-label': g.name + ' 열기' }, '▶ 열기');
    open.addEventListener('click', () => { Sfx.unlock(); showLevels(g); });
    return h('div', { class: 'frow', role: 'listitem' },
      h('span', { class: 'fi', 'aria-hidden': 'true' }, g.icon),
      h('div', { class: 'fmain' }, h('b', {}, g.name), h('small', {}, `${(areaOf(g.id) || { title: '' }).title} · ${done}/${g.levels}단계 · ⭐${Store.totalStars(g.id)}${last ? ' · ' + this.ago(last) : ''}`),
        h('div', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(done / g.levels * 100)}%` }))),
      favBtn, open);
  },
  ago(t) { const d = Math.floor((Date.now() - t) / 86400000); return d <= 0 ? '오늘' : d === 1 ? '어제' : d + '일 전'; },

  /* ---------- 설정 ---------- */
  select(opts, val, on, label) {
    const s = h('select', { 'aria-label': label || null });
    opts.forEach(([v, t]) => { const o = h('option', { value: v }, t); if (String(v) === String(val)) o.selected = true; s.append(o); });
    s.addEventListener('change', () => on(s.value));
    return s;
  },
  setRow(label, sel) { const id = 'set-' + label.replace(/\s/g, ''); sel.id = id; return h('div', { class: 'row' }, h('label', { for: id }, label), sel); },
  settings() {
    const S = Store.data.settings, sv = () => { Store.save(); toast('저장했어요', 900); };
    return h('div', { class: 'settings' },
      this.setRow('장면 효과(모래바람)', this.select([[1, '켜기'], [0, '끄기']], S.fx !== false ? 1 : 0, v => { S.fx = v === '1'; sv(); })),
      this.setRow('자세 알림', this.select([[0, '끄기'], [5, '5분마다'], [10, '10분마다'], [15, '15분마다']], S.postureMin, v => { S.postureMin = +v; sv(); })),
      this.setRow('하루 놀이 시간', this.select([[0, '제한 없음'], [10, '10분'], [15, '15분'], [20, '20분'], [30, '30분'], [40, '40분']], S.limitMin, v => { S.limitMin = +v; sv(); })),
      this.setRow('목소리 안내', this.select([[1, '켜기'], [0, '끄기']], S.voice ? 1 : 0, v => { S.voice = v === '1'; sv(); })),
      this.setRow('말 빠르기', this.select([[0.8, '느리게'], [0.95, '보통'], [1.1, '빠르게']], S.rate, v => { S.rate = +v; sv(); Voice.say('한율아 안녕!'); })),
      this.setRow('배경음악', this.select([[1, '켜기'], [0, '끄기']], Bgm.on() ? 1 : 0, v => { S.music = v === '1'; sv(); if (Bgm.on()) Bgm.start(); else Bgm.stop(); updMusicBtn(); })),
      this.setRow('효과음', this.select([[1, '켜기'], [0, '끄기']], S.sound ? 1 : 0, v => { S.sound = v === '1'; sv(); })));
  },

  /* ---------- 기록 관리 ---------- */
  data() {
    const stamp = Store.dayKey();
    const btn = (label, fn, cls) => h('button', { class: 'pill ' + (cls || ''), onclick: fn }, label);
    return h('div', { class: 'data-actions' },
      h('p', { class: 'muted' }, '기록은 이 기기의 브라우저 안에만 있어요. 주소가 바뀌거나 기기를 바꾸면 아래 "옮기기 링크"로 가져가세요.'),
      h('div', { class: 'btns' },
        btn('🔗 기록 옮기기 링크 복사', () => this.copyTransfer()),
        btn('💾 백업 파일 받기 (JSON)', () => this.give('hanyul-backup-' + stamp + '.json', Store.exportJSON(), 'application/json', '백업')),
        btn('📊 기록 표 받기 (CSV)', () => this.give('hanyul-log-' + stamp + '.csv', Store.exportCSV(), 'text/csv', '기록 표')),
        btn('📥 백업 불러오기', () => this.importDialog()),
        btn('📮 앱 주소 복사', () => copyText(location.origin + location.pathname).then(ok => toast(ok ? '앱 주소를 복사했어요' : '복사가 안 돼요. 주소창을 길게 눌러 복사해 주세요', 2200))),
        btn('👋 처음 안내 다시 보기', () => Onboarding.show()),
        btn('🗑️ 기록 모두 지우기', () => this.resetAll(), 'danger')));
  },
  give(name, text, mime, what) {
    if (downloadText(name, text, mime)) { toast(what + ' 파일을 받았어요', 1800); return; }
    // iOS 10 사파리는 파일 받기를 못 해서 글을 보여주고 복사하게 함
    const ta = h('textarea', { class: 'copybox', readonly: 'readonly', 'aria-label': what + ' 내용' }); ta.value = text;
    Modal.open({ title: what + ' 내용', icon: '📋', wide: true, body: ['이 기기는 파일 받기를 지원하지 않아요. 아래 글을 복사해서 메모나 메일에 붙여 넣어 보관하세요.', ta],
      actions: [{ label: '닫기' }, { label: '복사하기', kind: '', onClick: () => { copyText(text).then(ok => toast(ok ? '복사했어요' : '글을 길게 눌러 복사해 주세요', 2000)); return false; } }] });
  },
  copyTransfer() {
    const url = location.origin + location.pathname + '#import=' + Store.transferPayload();
    copyText(url).then(ok => {
      if (ok) { toast('옮기기 링크를 복사했어요. 새 기기에서 열면 기록을 가져와요', 3200); return; }
      const ta = h('textarea', { class: 'copybox', readonly: 'readonly', 'aria-label': '옮기기 링크' }); ta.value = url;
      Modal.open({ title: '기록 옮기기 링크', icon: '🔗', wide: true, body: ['아래 링크를 길게 눌러 복사한 뒤 새 기기(또는 새 주소)의 사파리에서 열어 주세요.', ta] });
    });
  },
  importDialog() {
    const ta = h('textarea', { class: 'copybox', placeholder: '백업 파일 내용을 붙여 넣거나 아래에서 파일을 고르세요', 'aria-label': '백업 내용 붙여넣기' });
    const file = h('input', { type: 'file', accept: '.json,application/json,text/plain', 'aria-label': '백업 파일 고르기' });
    file.addEventListener('change', () => {
      const f = file.files && file.files[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { ta.value = String(r.result || ''); }; r.onerror = () => toast('파일을 읽지 못했어요', 2000); r.readAsText(f);
    });
    Modal.open({ title: '백업 불러오기', icon: '📥', wide: true, body: [ta, file],
      actions: [{ label: '그만두기' },
        { label: '합치기', kind: '', onClick: () => this.doImport(ta.value, 'merge') },
        { label: '전부 바꾸기', kind: 'danger', onClick: () => this.doImport(ta.value, 'replace') }] });
  },
  doImport(text, mode) {
    let o;
    try { o = Store.parseImport(text); } catch (e) { toast(e && e.message && /기록/.test(e.message) ? e.message : '읽을 수 없는 내용이에요. 백업 파일 전체를 붙여 넣어 주세요', 2600); return false; }
    const snap = Store.importData(o, mode);
    this.afterChange(mode === 'merge' ? '기록을 합쳤어요' : '기록을 바꿨어요', snap);
    return true;
  },
  resetAll() {
    Modal.confirm('기록을 모두 지울까요?', '별, 스티커, 놀이 기록, 즐겨찾기가 지워져요. 설정은 처음 값으로 돌아가요. 지운 뒤 잠깐 동안은 "되돌리기"로 살릴 수 있어요.', '모두 지우기', () => {
      const snap = Store.reset();
      this.afterChange('기록을 지웠어요', snap);
    }, '🗑️');
  },
  afterChange(msg, snap) {
    this.render(); updMusicBtn();
    toast(msg, 8000, { label: '되돌리기', fn: () => { if (Store.restore(snap)) { this.render(); updMusicBtn(); toast('되돌렸어요', 1600); } } });
  },

  errors() {
    const list = h('ul', { class: 'errlist' });
    Store.data.errors.slice(-5).reverse().forEach(e => list.append(h('li', {}, new Date(e.t).toLocaleString('ko-KR') + ' — ' + e.m)));
    return h('div', {}, h('p', { class: 'muted' }, '앱에서 생긴 문제를 최근 것부터 보여줘요. 고칠 때 도움이 돼요.'), list,
      h('button', { class: 'pill sm', onclick: () => { Store.data.errors = []; Store.save(); this.render(); } }, '문제 기록 지우기'));
  },

  tips() {
    const tip = t => h('div', { class: 'tip' }, t);
    return h('div', {},
      tip('이 앱은 몬테소리 놀이를 바탕으로 만들었어요. 아이가 자기 속도로 하고, 틀린 것을 스스로 알아차려 고치고(자기 교정), 손으로 조작하며 한 가지에 오래 머무는 경험을 하도록 일상생활·감각·생각·마음 네 영역으로 나눴어요.'),
      tip('하루 15~20분, 짧게 자주가 좋아요. 시작과 끝을 숨쉬기 놀이로 하면 "놀이를 스스로 멈추는 연습"이 돼요.'),
      tip('별 개수보다 "천천히 했네", "끝까지 했네"처럼 과정을 칭찬해 주세요. 앱도 결과 대신 과정을 칭찬하도록 만들었어요.'),
      tip('처음 하는 놀이는 옆에서 한 번 같이 해 주세요. 새로운 것에 적응하는 데 시간이 걸리는 아이는 첫 판을 함께하면 훨씬 편하게 시작해요.'),
      tip('잠투정이 심한 날은 잠자기 전 "달님 잘 자요" 숨쉬기만 해 보세요. 화면 놀이는 잠들기 1시간 전에는 끝내는 게 좋아요.'));
  }
};
function renderParent() { Parent.render(); }

/* 부모 화면 잠금: 손가락은 3초 길게 누르기, 키보드는 간단한 덧셈 */
const ParentGate = {
  bind(b) {
    let t = 0;
    b.addEventListener('pointerdown', () => { clearTimeout(t); t = setTimeout(() => { Sfx.tap(); Screens.go('parent'); }, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearTimeout(t)));
    b.addEventListener('click', e => { if (e.detail === 0) this.math(); else toast('부모님은 3초 길게 눌러 주세요'); }); // detail 0 = 키보드로 누름
  },
  math() {
    const a = 3 + Math.floor(Math.random() * 6), c = 4 + Math.floor(Math.random() * 5), ans = a + c;
    const opts = [ans, ans + 1, ans - 2].sort(() => Math.random() - .5);
    Modal.open({ title: `부모님 확인: ${a} + ${c} = ?`, icon: '🔒',
      actions: opts.map(v => ({ label: String(v), kind: 'alt', onClick: () => { if (v === ans) Screens.go('parent'); else toast('다시 확인해 주세요'); } })) });
  }
};
