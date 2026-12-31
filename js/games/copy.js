/* 똑같이 그리기: 왼쪽 그림을 보고 오른쪽 점판에 똑같이 선 긋기 (눈-손 협응, 꼼꼼함) */
registerGame({
  id: 'copy', name: '똑같이 그리기', icon: '📐', levels: 30, tag: '집중',
  desc: '왼쪽 그림을 잘 보고, 오른쪽 점과 점을 이어서 똑같이 그려요.',
  bg: '#fbfaf4',
  start(api) {
    const L = api.level, rng = api.rng;
    const n = L <= 8 ? 3 : L <= 20 ? 4 : 5;
    const want = clamp(2 + Math.floor(L / 2), 2, n === 3 ? 6 : n === 4 ? 10 : 14);
    const diag = L > 6;
    const key = (a, b) => { const p = a[0] * 10 + a[1], q = b[0] * 10 + b[1]; return p < q ? p + '-' + q : q + '-' + p; };
    // 한붓 그리기처럼 이어진 선 만들기
    const target = new Map();
    let cur = [rng.int(0, n - 1), rng.int(0, n - 1)], guard = 0;
    const dirs = diag ? [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[0, 1], [1, 0], [0, -1], [-1, 0]];
    while (target.size < want && guard++ < 500) {
      const opts = dirs.map(([a, b]) => [cur[0] + a, cur[1] + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < n && y < n && !target.has(key(cur, [x, y])));
      if (!opts.length) { const ks = [...target.values()]; cur = rng.pick(ks)[rng.int(0, 1)]; continue; }
      const nx = rng.pick(opts); target.set(key(cur, nx), [cur, nx]); cur = nx;
    }
    const { c, ctx, w, h: H } = makeCanvas(api.stage);
    const wide = w >= H;
    const P = Math.floor(wide ? Math.min(w / 2 - 40, H - 50) : Math.min(w - 50, H / 2 - 40));
    const panels = wide ? [[w / 4 - P / 2, (H - P) / 2], [w * 3 / 4 - P / 2, (H - P) / 2]] : [[(w - P) / 2, H / 4 - P / 2], [(w - P) / 2, H * 3 / 4 - P / 2]];
    const m = P * .12, sp = (P - 2 * m) / (n - 1);
    const pt = (pi, [x, y]) => [panels[pi][0] + m + x * sp, panels[pi][1] + m + y * sp];
    const drawn = new Set();
    let from = null, finger = null, flash = null, done = false, raf = 0, lastErr = '';

    function seg(pi, a, b, color, wd) { const p = pt(pi, a), q = pt(pi, b); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = color; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.stroke(); }
    function draw() {
      raf = 0; ctx.clearRect(0, 0, w, H);
      panels.forEach(([x, y], i) => { ctx.fillStyle = i ? '#ffffff' : '#fff7dc'; ctx.fillRect(x, y, P, P); ctx.strokeStyle = '#e3dcc8'; ctx.lineWidth = 3; ctx.strokeRect(x, y, P, P); });
      ctx.font = 'bold 18px -apple-system,sans-serif'; ctx.fillStyle = '#8a8270'; ctx.textAlign = 'center';
      ctx.fillText('보고', panels[0][0] + P / 2, panels[0][1] - 10); ctx.fillText('따라 그리기', panels[1][0] + P / 2, panels[1][1] - 10);
      target.forEach(([a, b]) => seg(0, a, b, '#5a7be0', 8));
      target.forEach(([a, b], k) => { if (drawn.has(k)) seg(1, a, b, done ? '#5cbf60' : '#5a7be0', 8); });
      if (flash) seg(1, flash[0], flash[1], 'rgba(239,90,90,.8)', 8);
      if (from && finger) { const p = pt(1, from); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(finger.x, finger.y); ctx.strokeStyle = 'rgba(90,123,224,.3)'; ctx.lineWidth = 6; ctx.stroke(); }
      for (let pi = 0; pi < 2; pi++) for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
        const [px, py] = pt(pi, [x, y]); ctx.beginPath(); ctx.arc(px, py, pi && from && from[0] === x && from[1] === y ? 13 : 9, 0, Math.PI * 2);
        ctx.fillStyle = pi && from && from[0] === x && from[1] === y ? '#ffcf4a' : '#4a4560'; ctx.fill();
      }
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
    draw();
    api.hint(`선 ${drawn.size} / ${target.size}`, false);
    api.say('왼쪽 그림을 잘 보고, 오른쪽 점을 이어서 똑같이 그려 보자.');
    const near = p => { let best = null, bd = sp * .38; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { const [px, py] = pt(1, [x, y]); const d = Math.hypot(p.x - px, p.y - py); if (d < bd) { bd = d; best = [x, y]; } } return best; };
    c.addEventListener('pointerdown', e => { if (done) return; const p = canvasPoint(c, e); from = near(p); finger = p; req(); });
    c.addEventListener('pointermove', e => {
      if (!from || done) return; finger = canvasPoint(c, e);
      const d = near(finger);
      if (d && (d[0] !== from[0] || d[1] !== from[1])) {
        if (Math.abs(d[0] - from[0]) <= 1 && Math.abs(d[1] - from[1]) <= 1) {
          const k = key(from, d);
          if (target.has(k)) { if (!drawn.has(k)) { drawn.add(k); Sfx.tone(500 + drawn.size * 40, .1, 'triangle', .12); api.hint(`선 ${drawn.size} / ${target.size}`, false); } }
          else if (k !== lastErr) { lastErr = k; api.error(); Sfx.soft(); flash = [from, d]; setTimeout(() => { flash = null; req(); }, 400); if (Play.errors === 1) toast('왼쪽 그림에는 그 선이 없어요'); }
        }
        from = d;
        if (drawn.size === target.size) finish();
      }
      req();
    });
    const up = () => { from = null; finger = null; lastErr = ''; req(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    async function finish() {
      done = true; from = null; req(); Sfx.win(); api.hint('똑같이 그렸어!', false); await sleep(1000);
      const e = Play.errors; api.finish(e === 0 ? 3 : e <= 2 ? 2 : 1);
    }
    return () => { if (raf) cancelAnimationFrame(raf); };
  }
});
