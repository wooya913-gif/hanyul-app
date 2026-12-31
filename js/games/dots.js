/* 점 잇기: 1, 2, 3… 순서대로 이으면 그림이 나와요 (순서 집중, 숫자) */
(function () {
  const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
  const param = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
  const SHAPES = [
    { name: '연', emoji: '🔶', color: '#ff9cc0', v: [[50, 5], [82, 42], [50, 95], [18, 42]] },
    { name: '집', emoji: '🏠', color: '#ffd23f', v: [[20, 92], [20, 48], [8, 48], [50, 10], [92, 48], [80, 48], [80, 92]] },
    { name: '별', emoji: '⭐', color: '#ffd23f', v: param(10, t => { const r = (Math.round(t / (Math.PI / 5)) % 2) ? 20 : 48; const a = t - Math.PI / 2; return [50 + Math.cos(a) * r, 53 + Math.sin(a) * r]; }) },
    { name: '촛불', emoji: '🕯️', color: '#9ad7ff', v: [[35, 95], [35, 42], [46, 42], [40, 26], [50, 6], [60, 26], [54, 42], [65, 42], [65, 95]] },
    { name: '하트', emoji: '💗', color: '#ff7b8a', v: param(26, t => [50 + 2.6 * 16 * Math.pow(Math.sin(t), 3), 45 - 2.6 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]) },
    { name: '케익', emoji: '🎂', color: '#ffc4d6', v: [[8, 90], [8, 58], [22, 58], [22, 38], [40, 38], [40, 20], [60, 20], [60, 38], [78, 38], [78, 58], [92, 58], [92, 90]] },
    { name: '나무', emoji: '🌲', color: '#5cbf60', v: [[50, 4], [24, 34], [38, 34], [14, 62], [41, 62], [41, 94], [59, 94], [59, 62], [86, 62], [62, 34], [76, 34]] },
    { name: '나뭇잎', emoji: '🍃', color: '#7cc47f', v: [...arc(85, 85, 75, 180, 270, 6), ...arc(15, 15, 75, 0, 90, 6).slice(1, -1)] },
    { name: '물고기', emoji: '🐟', color: '#ff9a3c', v: [[8, 50], [25, 30], [50, 22], [70, 32], [92, 15], [86, 50], [92, 85], [70, 68], [50, 78], [25, 70]] },
    { name: '버섯', emoji: '🍄', color: '#ee4b4b', v: [...arc(50, 55, 42, 180, 360, 10), [64, 55], [66, 92], [34, 92], [36, 55]] },
    { name: '달님', emoji: '🌙', color: '#ffd23f', v: [...arc(50, 50, 44, 60, 300, 12), ...arc(66, 46, 32, 255, 105, 8)] },
    { name: '나비', emoji: '🦋', color: '#b9a7ff', v: [[50, 30], [36, 8], [10, 8], [4, 34], [26, 50], [10, 70], [20, 92], [44, 76], [50, 60], [56, 76], [80, 92], [90, 70], [74, 50], [96, 34], [90, 8], [64, 8]] },
    { name: '꽃', emoji: '🌼', color: '#ffd23f', v: param(40, t => { const r = 30 + 15 * Math.cos(5 * t); return [50 + Math.cos(t) * r, 50 + Math.sin(t) * r]; }) },
    { name: '구름', emoji: '☁️', color: '#c9e6ff', v: [...arc(25, 60, 18, 90, 270, 5), ...arc(45, 38, 20, 200, 330, 5).slice(1), ...arc(72, 52, 20, 250, 450, 7).slice(1)] },
    { name: '잠자리', emoji: '🦋', color: '#8fe3cf', v: [[50, 4], [56, 20], [90, 14], [96, 25], [58, 30], [90, 38], [85, 47], [56, 40], [54, 96], [46, 96], [44, 40], [15, 47], [10, 38], [42, 30], [4, 25], [10, 14], [44, 20]] },
    { name: '우산', emoji: '☂️', color: '#9b6bff', v: [...arc(50, 52, 45, 180, 360, 10), [80, 52], [65, 58], [53, 52], [53, 86], [46, 93], [38, 86], [43, 84], [47, 87], [47, 52], [35, 58], [20, 52]] },
    { name: '달팽이', emoji: '🐌', color: '#e9c79a', open: true, v: [...Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 3.2 + Math.PI; const r = 36 - i * 1.35; return [52 + Math.cos(a) * r, 48 + Math.sin(a) * r]; }).reverse(), [16, 82], [92, 82], [96, 70], [88, 60]] },
    { name: '무당벌레', emoji: '🐞', color: '#ee4b4b', v: [...arc(50, 60, 36, -60, 240, 16), ...arc(50, 16, 13, 200, 340, 5)] },
  ];

  function resample(v, n, open) {
    const pts = open ? v.slice() : v.concat([v[0]]);
    const segs = []; let total = 0;
    for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(d); total += d; }
    if (v.length <= n && v.length <= 14) { // 꼭짓점 살리고 긴 변에 점 추가
      const extra = new Array(segs.length).fill(0); let left = n - v.length;
      while (left-- > 0) { let bi = 0, bv = -1; segs.forEach((d, i) => { const per = d / (extra[i] + 1); if (per > bv) { bv = per; bi = i; } }); extra[bi]++; }
      const out = [];
      for (let i = 0; i < segs.length; i++) {
        if (open && i === segs.length) break;
        out.push(pts[i]);
        for (let j = 1; j <= extra[i]; j++) { const t = j / (extra[i] + 1); out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]); }
      }
      if (open) out.push(pts[pts.length - 1]);
      return out;
    }
    // 둘레를 고르게
    const out = []; const count = open ? n - 1 : n;
    for (let k = 0; k < n; k++) {
      let d = total * k / count, i = 0;
      while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
      const t = segs[i] ? d / segs[i] : 0;
      out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]);
    }
    return out;
  }

  registerGame({
    id: 'dots', name: '점 잇기', icon: '✏️', levels: SHAPES.length * 2, tag: '순서',
    desc: '1번부터 차례대로 점을 이어요. 다 이으면 무슨 그림이 나올까?',
    bg: '#fffdf5',
    start(api) {
      const L = api.level, S = SHAPES.length;
      const sh = SHAPES[(L - 1) % S];
      const round2 = L > S;
      let n = round2 ? clamp(12 + Math.floor((L - S) / 2), 12, 20) : clamp(5 + L, 6, 14);
      n = clamp(Math.max(n, Math.min(sh.v.length, 20)), 4, 20);
      const P = resample(sh.v, n, sh.open);
      n = P.length;
      const { c, ctx, w, h: H } = makeCanvas(api.stage);
      const size = Math.min(w, H) * .82, ox = (w - size) / 2, oy = (H - size) / 2;
      const pts = P.map(p => ({ x: ox + p[0] / 100 * size, y: oy + p[1] / 100 * size }));
      const cx = pts.reduce((a, p) => a + p.x, 0) / n, cy = pts.reduce((a, p) => a + p.y, 0) / n;
      const showGlow = L <= 10 || (round2 && L - S <= 4);
      let next = 1, done = false, t = 0, raf = 0, drag = null;
      const R = n > 14 ? 11 : 13;

      function draw() {
        raf = 0;
        ctx.clearRect(0, 0, w, H);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        if (done) {
          ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); if (!sh.open) ctx.closePath();
          ctx.fillStyle = sh.color; ctx.globalAlpha = sh.open ? 0 : .85; ctx.fill(); ctx.globalAlpha = 1;
        }
        if (next > 2 || done) {
          ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i <= next - 2; i++) ctx.lineTo(pts[i].x, pts[i].y);
          if (done && !sh.open) ctx.closePath();
          ctx.strokeStyle = '#4a3f8c'; ctx.lineWidth = 6; ctx.stroke();
        }
        if (drag && !done) {
          const a = pts[Math.max(0, next - 2)]; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(drag.x, drag.y);
          ctx.strokeStyle = 'rgba(74,63,140,.35)'; ctx.lineWidth = 5; ctx.stroke();
        }
        pts.forEach((p, i) => {
          const num = i + 1, isNext = num === next && !done;
          if (isNext && showGlow) { ctx.beginPath(); ctx.arc(p.x, p.y, R + 10 + Math.sin(t / 6) * 3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,207,74,.55)'; ctx.fill(); }
          ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
          ctx.fillStyle = num < next ? '#4a3f8c' : (num === 1 ? '#ef6f6c' : '#fff'); ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = '#4a3f8c'; ctx.stroke();
          if (!done) {
            const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
            ctx.font = `bold ${n > 14 ? 18 : 22}px -apple-system,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = num < next ? '#b5b0cc' : '#2b2a33';
            ctx.fillText(num, p.x + dx / d * (R + 16), p.y + dy / d * (R + 16));
          }
        });
        if (done) { ctx.font = emojiFont(Math.min(90, size * .22)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sh.emoji, w - 70, 70); }
      }
      let anim = 0;
      const loop = () => { t++; if (showGlow && !done && t % 3 === 0) draw(); anim = requestAnimationFrame(loop); };
      draw(); if (showGlow) anim = requestAnimationFrame(loop);
      const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
      api.hint(`1번부터 ${n}번까지 차례대로 이어요`, false);
      api.say(`1번부터 ${n}번까지 차례대로 이어 보자. 무슨 그림이 나올까?`);

      const hit = (p, rad = 34) => { let bi = -1, bd = rad; pts.forEach((q, i) => { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < bd) { bd = d; bi = i; } }); return bi; };
      function connect() {
        next++; Sfx.tone(440 + next * 22, .1, 'triangle', .12);
        if (next > n) { // 다 이었음
          finish();
        }
        req();
      }
      c.addEventListener('pointerdown', e => {
        if (done) return;
        const p = canvasPoint(c, e); const i = hit(p);
        if (i === next - 1) { connect(); drag = p; }          // 다음 점을 눌렀음
        else if (i === next - 2) { drag = p; req(); }          // 마지막 이은 점에서 끌기 시작
        else if (i >= 0 && i > next - 1) { api.bad(null, `다음은 ${next}번이야`); }
        else drag = null;
      });
      c.addEventListener('pointermove', e => {
        if (!drag || done) return;
        drag = canvasPoint(c, e);
        const i = hit(drag, 26);
        if (i === next - 1 && next <= n) connect();
        req();
      });
      const up = () => { drag = null; req(); };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);

      async function finish() {
        done = true; drag = null; next = n + 1; draw();
        Sfx.win(); api.hint(`${sh.emoji} ${sh.name} 완성!`, false); Voice.say(`와! ${josa(sh.name, '이/가')} 나왔어!`);
        await sleep(1500);
        const e = Play.errors; api.finish(e === 0 ? 3 : e <= 2 ? 2 : 1);
      }
      return () => { cancelAnimationFrame(anim); if (raf) cancelAnimationFrame(raf); };
    }
  });
})();
