/* 길 따라가기: 길 밖으로 나가지 않게 천천히 (소근육 + 속도 조절) */
registerGame({
  id: 'trace', name: '길 따라가기', icon: '🐞', levels: 30, tag: '조절',
  desc: '곤충을 손가락으로 잡고 길 밖으로 나가지 않게 집까지 데려다줘요. 달팽이 단계는 아주 천천히!',
  bg: '#eaf7e4',
  start(api) {
    const L = api.level, rng = api.rng;
    const snail = L % 4 === 0;                 // 4,8,12...: 천천히 가야 하는 단계
    const THEMES = [['🐞', '🌸', '#ffe2ec'], ['🐝', '🌻', '#fff2c2'], ['🐛', '🍃', '#e2f6d5'], ['🦋', '🌷', '#efe4ff'], ['🐜', '🍰', '#ffe9d6'], ['🐢', '🌳', '#dff1ff']];
    const th = snail ? ['🐌', '🍄', '#e9f1dc'] : THEMES[(L - 1) % THEMES.length];
    const { c, ctx, w, h: H } = makeCanvas(api.stage);
    const S = Math.min(w, H);
    const width = Math.max(46, 118 - L * 2.6);  // 길 폭
    const half = width / 2;

    /* --- 길 만들기 --- */
    let ctrl = [];
    const type = L <= 8 ? 'wave' : L <= 16 ? (L % 2 ? 'zig' : 'wave') : L <= 24 ? (L % 3 === 0 ? 'spiral' : 'zig') : rng.pick(['wave', 'zig', 'spiral']);
    const m = 70;
    if (type === 'spiral') {
      const cx = w / 2, cy = H / 2, R = S * .42, turns = 1.3 + (L % 4) * .2;
      const pts = [];
      const rMin = Math.max(width * 1.1, S * .08);
      const gap = (R - rMin);
      for (let t = 0; t <= 1.0001; t += .01) {
        const a = -Math.PI / 2 + t * turns * Math.PI * 2;
        const r = R - gap * t;
        pts.push({ x: cx + Math.cos(a) * r * (w / S > 1.2 ? 1.25 : 1), y: cy + Math.sin(a) * r });
      }
      ctrl = pts;
    } else {
      const n = 2 + Math.min(6, Math.floor(L / 3));
      ctrl.push({ x: m, y: H * (.3 + rng() * .4) });
      for (let i = 1; i <= n; i++) {
        const x = m + (w - 2 * m) * i / (n + 1);
        const y = type === 'zig' ? H * (i % 2 ? .2 + rng() * .12 : .68 + rng() * .12) : H * (.18 + rng() * .64);
        ctrl.push({ x, y });
      }
      ctrl.push({ x: w - m, y: H * (.3 + rng() * .4) });
    }
    // 캣멀롬 곡선 → 일정 간격 점
    function catmull(P, seg) {
      if (P.length > 40) return P;
      const out = [];
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1];
        for (let s = 0; s < seg; s++) {
          const t = s / seg, t2 = t * t, t3 = t2 * t;
          out.push({
            x: .5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
            y: .5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
          });
        }
      }
      out.push(P[P.length - 1]); return out;
    }
    const raw = catmull(ctrl, 40);
    const pts = [raw[0]]; const STEP = 5;
    for (let i = 1; i < raw.length; i++) {
      const last = pts[pts.length - 1]; const d = Math.hypot(raw[i].x - last.x, raw[i].y - last.y);
      if (d >= STEP) { const k = Math.floor(d / STEP); for (let j = 1; j <= k; j++) pts.push({ x: last.x + (raw[i].x - last.x) * j * STEP / d, y: last.y + (raw[i].y - last.y) * j * STEP / d }); }
    }
    pts.push(raw[raw.length - 1]);
    const N = pts.length;
    const flags = [Math.floor(N * .33), Math.floor(N * .66)];

    /* --- 배경 한 번만 그리기 --- */
    const bg = document.createElement('canvas'); bg.width = c.width; bg.height = c.height;
    const b = bg.getContext('2d'); b.setTransform(c.width / w, 0, 0, c.height / H, 0, 0);
    b.fillStyle = '#eaf7e4'; b.fillRect(0, 0, w, H);
    // 풀/꽃 장식 (가볍게)
    b.globalAlpha = .35; b.font = emojiFont(22); b.textAlign = 'center'; b.textBaseline = 'middle';
    for (let i = 0; i < 14; i++) b.fillText(rng.pick(['🌱', '🌿', '🍀', '🌼']), rng() * w, rng() * H);
    b.globalAlpha = 1;
    const path = () => { b.beginPath(); b.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < N; i++) b.lineTo(pts[i].x, pts[i].y); };
    b.lineCap = 'round'; b.lineJoin = 'round';
    path(); b.strokeStyle = '#b9a88a'; b.lineWidth = width + 8; b.stroke();
    path(); b.strokeStyle = th[2]; b.lineWidth = width; b.stroke();
    path(); b.strokeStyle = 'rgba(0,0,0,.18)'; b.lineWidth = 3; b.setLineDash([10, 12]); b.stroke(); b.setLineDash([]);
    b.font = emojiFont(28);
    flags.forEach(i => b.fillText('🚩', pts[i].x, pts[i].y - half - 4));
    b.font = emojiFont(Math.max(52, width * .8));
    b.fillText(th[1], pts[N - 1].x, pts[N - 1].y);

    let k = 0, dragging = false, lastFlag = 0, outCount = 0, lastT = 0, lastP = null, slowWarn = 0, raf = 0, done = false;
    const bugSize = Math.max(38, width * .62);
    function draw() {
      raf = 0;
      ctx.drawImage(bg, 0, 0, w, H);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (k > 0) {
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i <= k; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = 'rgba(255,170,60,.55)'; ctx.lineWidth = Math.max(10, width * .28); ctx.stroke();
      }
      ctx.font = emojiFont(bugSize); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!dragging) { ctx.beginPath(); ctx.arc(pts[k].x, pts[k].y, bugSize * .7, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); }
      ctx.fillText(th[0], pts[k].x, pts[k].y);
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
    draw();
    api.hint(snail ? `달팽이는 천천히! ${th[0]} 를 살살 움직여 ${th[1]} 까지 가요` : `${th[0]} 를 잡고 길을 따라 ${th[1]} 까지 가요`, false);
    api.say(snail ? '달팽이 단계야. 아주 천천히 길을 따라 가 보자.' : '곤충을 손가락으로 잡고, 길 밖으로 나가지 않게 따라가 보자.');

    c.addEventListener('pointerdown', e => {
      if (done) return;
      const p = canvasPoint(c, e);
      if (Math.hypot(p.x - pts[k].x, p.y - pts[k].y) > Math.max(60, bugSize)) { toast(`${th[0]} 를 손가락으로 잡아요`); return; }
      dragging = true; lastP = p; lastT = performance.now(); c.setPointerCapture && c.setPointerCapture(e.pointerId); req();
    });
    c.addEventListener('pointermove', e => {
      if (!dragging || done) return;
      const p = canvasPoint(c, e);
      let best = -1, bd = 1e9;
      for (let i = Math.max(0, k - 6); i < Math.min(N, k + 14); i++) {
        const d = Math.hypot(p.x - pts[i].x, p.y - pts[i].y); if (d < bd) { bd = d; best = i; }
      }
      if (bd > half + 8) {
        // 길 밖
        dragging = false; outCount++; api.error(); Sfx.soft();
        k = lastFlag; toast('앗! 길 밖으로 나갔어. 깃발에서 다시!'); req();
        if (outCount === 3) api.say('천천히 해도 괜찮아. 눈으로 길을 잘 보면서 가 보자.');
        return;
      }
      const now = performance.now();
      if (snail) {
        const speed = Math.hypot(p.x - lastP.x, p.y - lastP.y) / Math.max(1, now - lastT); // px/ms
        lastP = p; lastT = now;
        if (speed > .45) {
          if (now - slowWarn > 1500) { slowWarn = now; toast('천천히~ 달팽이가 어지러워요 🐌'); Sfx.soft(); api.error(); }
          return;
        }
      }
      if (best > k) { k = best; flags.forEach(f => { if (k >= f && lastFlag < f) { lastFlag = f; Sfx.good(); } }); req(); }
      if (k >= N - 3) finish();
    });
    const up = () => { if (dragging) { dragging = false; req(); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);

    async function finish() {
      done = true; dragging = false; k = N - 1; req();
      Sfx.win(); api.hint(`${th[1]} 에 도착했어!`); await sleep(900);
      const e = Play.errors; api.finish(e === 0 ? 3 : e <= 2 ? 2 : 1);
    }
    return () => { if (raf) cancelAnimationFrame(raf); };
  }
});
