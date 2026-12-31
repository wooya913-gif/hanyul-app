/* 주스(Juice): 정답 반짝임, 축하 꽃가루, 별 차례로 튀기, 손가락 길잡이, 마스코트 반짝이
   iOS 10 사파리에서 돌아가게: 캔버스 하나 + CSS 전환, 포인터 이벤트 대신 touch/compat */
const Juice = {
  c: null, ctx: null, P: [], raf: 0, last: { x: innerWidth / 2, y: innerHeight / 2 },
  canvas() {
    if (!this.c) {
      this.c = document.createElement('canvas');
      this.c.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:46';
      document.body.appendChild(this.c); this.ctx = this.c.getContext('2d');
    }
    if (this.c.width !== innerWidth || this.c.height !== innerHeight) { this.c.width = innerWidth; this.c.height = innerHeight; }
    return this.ctx;
  },
  run() {
    if (this.raf) return;
    const step = () => {
      const ctx = this.canvas(); ctx.clearRect(0, 0, this.c.width, this.c.height);
      this.P = this.P.filter(p => p.life > 0);
      for (const p of this.P) {
        p.vy += p.g; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
        ctx.globalAlpha = Math.min(1, p.life / 18);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col;
        if (p.star) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.s * .45 : p.s, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
        else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (this.P.length) this.raf = requestAnimationFrame(step);
      else { this.raf = 0; ctx.clearRect(0, 0, this.c.width, this.c.height); }
    };
    this.raf = requestAnimationFrame(step);
  },
  /* 정답: 손가락 자리에서 금빛 별 8개 */
  burst(x, y, n) {
    if (x === undefined) { x = this.last.x; y = this.last.y; }
    const COL = ['#ffd24a', '#ffe68a', '#ffb347', '#fff3c4'];
    for (let i = 0; i < (n || 8); i++) { const a = i / (n || 8) * 6.283 + Math.random() * .5, v = 3 + Math.random() * 3; this.P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g: .12, s: 7 + Math.random() * 5, col: COL[i % 4], rot: 0, vr: .1, life: 34, star: true }); }
    this.run();
  },
  /* 다 했을 때: 위에서 꽃가루 */
  confetti() {
    const COL = ['#ff8f8f', '#ffd862', '#86b6ff', '#8fe3cf', '#c9a7ff', '#ffb38a'];
    const N = innerWidth * innerHeight > 900000 ? 110 : 80;
    for (let i = 0; i < N; i++) this.P.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .4, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 3, g: .06, s: 9 + Math.random() * 7, col: COL[i % COL.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 110 + Math.random() * 40, star: i % 7 === 0 });
    this.run();
  },
  /* 탄성 눌림: 0.92 → 1.08 → 1.0 */
  pop(el) {
    if (!el || !el.style) return;
    el.classList.remove('jpop'); void el.offsetWidth; el.classList.add('jpop');
    setTimeout(() => el.classList.remove('jpop'), 360);
  },
  /* 오답 힌트: 정답을 부드럽게 두 번 깜빡 */
  pulse(el) {
    if (!el) return;
    el.classList.remove('jpulse'); void el.offsetWidth; el.classList.add('jpulse');
    setTimeout(() => el.classList.remove('jpulse'), 1300);
  }
};

/* 손가락 위치 기억 + 놀이 화면의 누를 수 있는 것에 탄성 */
window.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (t) { Juice.last = { x: t.clientX, y: t.clientY }; } Guide.touched(); }, true);
document.addEventListener('touchmove', () => { Guide.lastTouch = Date.now(); }, true);
document.addEventListener('mousedown', e => { Juice.last = { x: e.clientX, y: e.clientY }; Guide.touched(); }, true);
document.addEventListener('pointerdown', e => {
  if (e.clientX !== undefined) Juice.last = { x: e.clientX, y: e.clientY };
  const t = e.target; if (!t || !t.closest) return;
  const el = t.closest('.tap,.big-btn,.game-card,.lv,.pill,.icon-btn');
  if (el) Juice.pop(el);
}, true);

/* 효과음에 연출 붙이기 */
(function () {
  const good = Sfx.good.bind(Sfx), win = Sfx.win.bind(Sfx);
  Sfx.good = function () { good(); if (Store.data.settings.fx !== false) Juice.burst(); };
  Sfx.win = function () { win(); if (Store.data.settings.fx !== false) Juice.confetti(); };
})();

/* ---------- 손가락 길잡이: 4초 동안 아무것도 안 누르면 눌러야 할 곳을 보여줌 ---------- */
const Guide = {
  fn: null, t: 0, el: null, lastTouch: Date.now(),
  set(fn) { this.fn = fn; this.lastTouch = Date.now(); this.hide(); },
  clear() { this.fn = null; this.hide(); },
  touched() { this.lastTouch = Date.now(); this.hide(); },
  hide() { if (this.el) { this.el.style.display = 'none'; } },
  tick() {
    if (!this.fn || Screens.cur !== 'play' || document.hidden) return;
    if ($('#reward').classList.contains('show') || $('#posture').classList.contains('show')) return;
    if (Date.now() - this.lastTouch < 4000 || (this.el && this.el.style.display === 'block')) return;
    let tg = null; try { tg = this.fn(); } catch (e) {}
    if (!tg) return;
    let from = null, to;
    if (tg.from) { from = tg.from; to = tg.to; } else to = tg;
    const pt = x => { if (x.getBoundingClientRect) { const r = x.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } return x; };
    to = pt(to); if (from) from = pt(from);
    if (!this.el) { this.el = h('div', { class: 'jhand' }, '👆'); document.body.appendChild(this.el); }
    const el = this.el, start = from || { x: to.x + 40, y: to.y + 70 };
    el.style.transition = 'none'; el.style.left = (start.x - 20) + 'px'; el.style.top = (start.y - 6) + 'px'; el.style.opacity = '0'; el.style.display = 'block';
    void el.offsetWidth;
    el.style.transition = `left ${from ? 1.2 : .6}s ease-in-out,top ${from ? 1.2 : .6}s ease-in-out,opacity .3s`;
    el.style.opacity = '1'; el.style.left = (to.x - 20) + 'px'; el.style.top = (to.y - 6) + 'px';
    setTimeout(() => { if (el.style.display === 'block') el.classList.add('tapnow'); }, from ? 1250 : 650);
    setTimeout(() => { el.classList.remove('tapnow'); el.style.display = 'none'; this.lastTouch = Date.now(); }, from ? 2600 : 2000);
  }
};
setInterval(() => Guide.tick(), 500);
(function () { // 놀이가 바뀔 때마다 길잡이 초기화 + api.guide 제공
  const start = Play.start.bind(Play), stop = Play.stop.bind(Play);
  Play.stop = function () { Guide.clear(); return stop(); };
  Play.start = function (g, lv, f) { Guide.clear(); return start(g, lv, f); };
})();

/* ---------- 마스코트 반짝이: 사막에 사는 작은 금빛 풍뎅이 ---------- */
const MASCOT_SVG = '<svg viewBox="0 0 120 120" width="100%" height="100%"><g class="ms-body">'
  + '<path d="M44 30 Q36 12 26 10" stroke="#5a3416" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="25" cy="10" r="5" fill="#ffd24a"/>'
  + '<path d="M76 30 Q84 12 94 10" stroke="#5a3416" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="95" cy="10" r="5" fill="#ffd24a"/>'
  + '<g stroke="#5a3416" stroke-width="5" stroke-linecap="round"><line x1="30" y1="70" x2="14" y2="78"/><line x1="90" y1="70" x2="106" y2="78"/><line x1="34" y1="92" x2="20" y2="104"/><line x1="86" y1="92" x2="100" y2="104"/></g>'
  + '<ellipse cx="60" cy="78" rx="34" ry="32" fill="#2f9e94" stroke="#1d6b64" stroke-width="4"/>'
  + '<path d="M60 48 L60 108" stroke="#1d6b64" stroke-width="3"/>'
  + '<circle cx="46" cy="76" r="6" fill="#ffd24a"/><circle cx="74" cy="76" r="6" fill="#ffd24a"/><circle cx="50" cy="94" r="4" fill="#ffe68a"/><circle cx="70" cy="94" r="4" fill="#ffe68a"/>'
  + '<circle cx="60" cy="40" r="22" fill="#3cb8ab" stroke="#1d6b64" stroke-width="4"/>'
  + '<g class="ms-eyes"><ellipse cx="51" cy="38" rx="6" ry="7" fill="#fff"/><ellipse cx="69" cy="38" rx="6" ry="7" fill="#fff"/><circle cx="52" cy="39" r="3.5" fill="#2b1a10"/><circle cx="70" cy="39" r="3.5" fill="#2b1a10"/><circle cx="53" cy="37" r="1.2" fill="#fff"/><circle cx="71" cy="37" r="1.2" fill="#fff"/></g>'
  + '<path d="M52 48 Q60 55 68 48" stroke="#2b1a10" stroke-width="3" fill="none" stroke-linecap="round"/>'
  + '<circle cx="44" cy="47" r="4" fill="#ff9e9e" opacity=".7"/><circle cx="76" cy="47" r="4" fill="#ff9e9e" opacity=".7"/>'
  + '</g></svg>';
function mascot(size, cls) { const d = h('div', { class: 'mascot ' + (cls || ''), style: `width:${size}px;height:${size}px` }); d.innerHTML = MASCOT_SVG; return d; }
