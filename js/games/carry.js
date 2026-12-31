/* 살금살금 옮기기: 숟가락으로 무당벌레를 조심조심 옮기기
   (몬테소리 일상생활 '옮겨 담기'와 '선 위 걷기'를 참고해 새로 만듦) 속도 조절, 손 조절 */
registerGame({
  id: 'carry', name: '살금살금 옮기기', icon: '🥄', levels: 30, tag: '조절',
  desc: '왼쪽 접시를 눌러 숟가락에 친구를 태우고, 천천히 오른쪽 접시까지 옮겨요. 빨리 가면 떨어져요!',
  bg: '#f3f8ea',
  start(api) {
    const L = api.level, rng = api.rng;
    const ITEMS = ['🐞', '🐛', '🐌', '🐝', '🍓', '⭐'];
    const item = ITEMS[(L - 1) % ITEMS.length];
    const K = clamp(3 + Math.floor((L - 1) / 6), 3, 7);
    const limit = Math.max(.55, 1.5 - L * .035);     // 손가락 속도 한계 (px/ms)
    const lane = L >= 11;                              // 11단계부터 길 위로만
    const laneW = lane ? Math.max(56, 120 - (L - 11) * 3) : 0;
    const { c, ctx, w, h: H } = makeCanvas(api.stage);
    const R = Math.min(w, H) * .13;
    const A = { x: R + 24, y: H * (lane ? .72 : .5) }, B = { x: w - R - 24, y: H * (lane ? .28 : .5) };
    // 굽은 길: 두 개의 조절점
    const c1 = { x: w * .38, y: lane ? H * .05 + rng() * H * .2 : A.y }, c2 = { x: w * .62, y: lane ? H * .75 + rng() * H * .2 : B.y };
    const path = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60, u = 1 - t; path.push({ x: u * u * u * A.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * B.x, y: u * u * u * A.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * B.y }); }
    { const r = api.stage.getBoundingClientRect(); window.__carryPath = [[A.x + r.left, A.y + r.top]].concat(path.filter((_, i) => i % 2 === 0).map(q => [q.x + r.left, q.y + r.top])).concat([[B.x + r.left, B.y + r.top]]); }
    const distLane = p => { let m = 1e9; for (const q of path) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < m) m = d; } return m; };
    let left = K, right = 0, carrying = false, pos = null, last = null, drops = 0, alive = true, fall = null;
    api.onCleanup(() => { alive = false; });
    function bowl(p, n) {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d8c7a5'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.3); ctx.fill(); ctx.stroke();
      ctx.font = emojiFont(R * .42); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < n; i++) { const a = i * 2.4, rr = n === 1 ? 0 : R * .45; ctx.fillText(item, p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr); }
    }
    function draw() {
      ctx.clearRect(0, 0, w, H);
      if (lane) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = '#e6dcc0'; ctx.lineWidth = laneW;
        ctx.beginPath(); path.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
        ctx.strokeStyle = 'rgba(160,140,100,.35)'; ctx.lineWidth = 3; ctx.setLineDash([10, 12]);
        ctx.beginPath(); path.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); ctx.setLineDash([]);
      }
      bowl(A, left); bowl(B, right);
      if (pos) {
        // 숟가락
        ctx.fillStyle = '#c0c6cf'; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(pos.x, pos.y, 34, 24, 0, 0, 6.3) : ctx.arc(pos.x, pos.y, 28, 0, 6.3); ctx.fill();
        ctx.fillRect(pos.x + 28, pos.y - 5, 60, 10);
        if (carrying) { ctx.font = emojiFont(30); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(item, pos.x, pos.y - 2); }
      }
      if (fall) { ctx.font = emojiFont(30); ctx.globalAlpha = Math.max(0, 1 - fall.t / 25); ctx.fillText(item, fall.x, fall.y + fall.t * 3); ctx.globalAlpha = 1; }
    }
    function tick() { if (!alive) return; if (fall) { fall.t++; if (fall.t > 25) fall = null; draw(); requestAnimationFrame(tick); } }
    function drop(msg) {
      carrying = false; drops++; left++; api.error(); Sfx.soft(); toast(msg);
      fall = { x: pos.x, y: pos.y, t: 0 }; requestAnimationFrame(tick);
    }
    let down = false, hist = [];
    c.addEventListener('pointerdown', e => {
      down = true; const p = canvasPoint(c, e); pos = p; hist = [{ x: p.x, y: p.y, t: Date.now() }]; last = { x: p.x, y: p.y, t: Date.now() };
      if (!carrying && left > 0 && Math.hypot(p.x - A.x, p.y - A.y) < R) { carrying = true; left--; Sfx.tap(); }
      draw();
    });
    c.addEventListener('pointermove', e => {
      if (!down) return;
      const p = canvasPoint(c, e), now = Date.now();
      if (carrying && last) {
        hist.push({ x: p.x, y: p.y, t: now }); while (hist.length > 2 && now - hist[1].t > 100) hist.shift();
        const o = hist[0], sp = now - o.t >= 40 ? Math.hypot(p.x - o.x, p.y - o.y) / (now - o.t) : 0;
        if (sp > limit) { pos = p; drop('앗, 떨어졌어! 살금살금~'); }
        else if (lane && distLane(p) > laneW / 2 + 6 && Math.hypot(p.x - A.x, p.y - A.y) > R && Math.hypot(p.x - B.x, p.y - B.y) > R) { pos = p; drop('길 밖으로 나갔어! 길 위로 천천히'); }
      }
      pos = p; last = { x: p.x, y: p.y, t: now };
      if (carrying && Math.hypot(p.x - B.x, p.y - B.y) < R * .8) {
        carrying = false; right++; Sfx.good();
        api.hint(`옮긴 친구 ${right} / ${K}`, false);
        if (right >= K) { draw(); return end(); }
      }
      draw();
    });
    const up = () => { down = false; if (carrying) { carrying = false; left++; toast('숟가락을 놓으면 처음부터!'); } pos = null; draw(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    { const r = api.stage.getBoundingClientRect(); api.guide(() => ({ from: { x: A.x + r.left, y: A.y + r.top }, to: { x: B.x + r.left, y: B.y + r.top } })); }
    api.say(lane ? '숟가락에 친구를 태우고 길을 따라 천천히 옮겨요.' : '왼쪽 접시를 눌러 숟가락에 친구를 태우고, 천천히 오른쪽 접시로 옮겨요.');
    api.hint(`옮긴 친구 0 / ${K}`, false);
    draw();
    async function end() { Sfx.win(); api.hint('모두 조심조심 옮겼어!', false); await sleep(900); if (alive) api.finish(drops === 0 ? 3 : drops <= 2 ? 2 : 1); }
  }
});
