/* 화면과 공용 UI: 화면 전환(+주소 #경로), 모래바람, 토스트(되돌리기 버튼), 확인 창(ESC·배경 스크롤 잠금),
   키보드 포커스 표시, 오류·인터넷 끊김 안내 */
'use strict';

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
      this.c.setAttribute('aria-hidden', 'true');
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

/* ---------- 토스트: 짧은 알림. action을 주면 버튼(예: 되돌리기)이 붙어요 ---------- */
function toast(msg, ms, action) {
  const t = $('#toast'); if (!t) return;
  t.innerHTML = ''; t.append(h('span', {}, msg));
  t.classList.toggle('has-action', !!action);
  if (action) t.append(h('button', { class: 'toast-act', onclick: () => { t.classList.remove('show'); action.fn(); } }, action.label));
  t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms || (action ? 7000 : 1400));
}
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* ---------- 확인 창: ESC로 닫기, 뒤 화면 스크롤 잠금, 포커스 가두기 ---------- */
const Modal = {
  el: null, prevFocus: null, onClose: null, closable: true,
  open(opts) {
    this.close(true);
    const ov = this.el = h('div', { class: 'modal-ov', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modalTitle' });
    const box = h('div', { class: 'modal' + (opts.wide ? ' wide' : '') });
    if (opts.icon) box.append(h('div', { class: 'modal-icon', 'aria-hidden': 'true' }, opts.icon));
    box.append(h('h3', { id: 'modalTitle' }, opts.title || ''));
    (opts.body || []).forEach(n => box.append(typeof n === 'string' ? h('p', {}, n) : n));
    const row = h('div', { class: 'modal-actions' });
    (opts.actions || [{ label: '닫기' }]).forEach(a => row.append(h('button', {
      class: 'big-btn ' + (a.kind || 'alt'),
      onclick: () => { const keep = a.onClick && a.onClick() === false; if (!keep) this.close(); }
    }, a.label)));
    box.append(row); ov.append(box);
    this.closable = opts.closable !== false; this.onClose = opts.onClose || null;
    if (this.closable) ov.addEventListener('click', e => { if (e.target === ov) this.close(); });
    this.prevFocus = document.activeElement;
    document.body.appendChild(ov);
    $('#app').classList.add('locked');
    const first = opts.focus === 'last' ? row.lastChild : row.firstChild;
    setTimeout(() => { try { first.focus(); } catch (e) {} }, 30);
    return ov;
  },
  close(silent) {
    if (!this.el) return;
    if (this.el.parentNode) this.el.parentNode.removeChild(this.el);
    this.el = null; $('#app').classList.remove('locked');
    const cb = this.onClose; this.onClose = null;
    if (!silent && cb) cb();
    if (this.prevFocus && this.prevFocus.focus) try { this.prevFocus.focus(); } catch (e) {}
  },
  /* 지우기처럼 큰 일 전에 묻기: 기본 포커스는 "그만두기" */
  confirm(title, text, yesLabel, onYes, icon) {
    return this.open({ title, icon: icon || '⚠️', body: [text],
      actions: [{ label: '그만두기', kind: 'alt' }, { label: yesLabel, kind: 'danger', onClick: onYes }] });
  }
};

/* ---------- 키보드: Tab을 쓰면 포커스 테두리 표시, ESC로 창 닫기·뒤로 ---------- */
document.addEventListener('keydown', e => {
  const isTab = e.key === 'Tab' || e.keyCode === 9;
  if (isTab) document.body.classList.add('kbd');
  if (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) {
    if (Modal.el) { if (Modal.closable) Modal.close(); return; }
    if (window.onEscape) window.onEscape();
    return;
  }
  if (Modal.el && isTab) { // 창 안에서만 포커스가 돌게
    const f = $$('button, [href], input, select, textarea', Modal.el);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
document.addEventListener('mousedown', () => document.body.classList.remove('kbd'), true);
document.addEventListener('touchstart', () => document.body.classList.remove('kbd'), { passive: true, capture: true });

/* ---------- 화면 전환 + 주소(#/book, #/levels/hangul): 새로고침해도 보던 화면으로 ---------- */
const Screens = {
  cur: 'home',
  go(id, route) {
    $$('.screen').forEach(s => { const on = s.id === id; s.classList.toggle('active', on); s.setAttribute('aria-hidden', on ? 'false' : 'true'); });
    if (Store.data.settings.fx !== false && this.cur !== id) Sand.run();
    this.cur = id;
    this.setRoute(route || (id === 'play' ? null : id));
    if (window.onScreen) window.onScreen(id);
    const scr = $('#' + id);
    if (scr) scr.scrollTop = 0;
    if (scr && document.body.classList.contains('kbd')) { // 키보드 사용자는 새 화면 제목으로
      const t = $('h1, h2', scr); if (t) { t.setAttribute('tabindex', '-1'); try { t.focus(); } catch (e) {} }
    }
  },
  setRoute(route) {
    if (route == null) return; // 놀이 중에는 단계 화면 주소를 그대로 둠
    const hash = route === 'home' ? '' : '#/' + route;
    if ((location.hash || '') === hash) return;
    try { history.replaceState(null, '', location.pathname + location.search + hash); } catch (e) {}
  },
  /* 주소에서 화면 찾기 */
  parse() {
    const m = (location.hash || '').replace(/^#\/?/, '').split('/');
    return { screen: m[0] || 'home', arg: m[1] ? decodeURIComponent(m[1]) : '' };
  }
};

/* ---------- 오류 안내: 앱이 멈춘 것처럼 보이지 않게, 기록만 남기고 부드럽게 ---------- */
const ErrorGuard = {
  lastShown: 0,
  report(msg) {
    try { Store.logError(msg); } catch (e) {}
    if (Date.now() - this.lastShown > 15000) { this.lastShown = Date.now(); toast('앗, 잠깐 문제가 생겼어요. 다시 해 볼까요?', 2600); }
  }
};
window.addEventListener('error', e => { if (e && e.message) ErrorGuard.report(e.message + (e.filename ? ' @' + e.filename.split('/').pop() + ':' + e.lineno : '')); });
window.addEventListener('unhandledrejection', e => { ErrorGuard.report('promise: ' + ((e && e.reason && e.reason.message) || (e && e.reason))); });

/* ---------- 인터넷 끊김: 녹음 목소리 대신 기기 목소리로 나온다고 알려 줌 ---------- */
window.addEventListener('offline', () => toast('인터넷이 끊겼어요. 목소리는 기기 목소리로 나와요', 3000));
window.addEventListener('online', () => toast('인터넷이 다시 연결됐어요', 1800));
