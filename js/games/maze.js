/* 미로 찾기: 길을 눈으로 먼저 찾고 따라가기 (계획하기, 집중 유지) */
registerGame({
  id: 'maze', name: '미로 찾기', icon: '🌀', levels: 30, tag: '계획',
  desc: '곤충을 손가락으로 끌어서 미로 끝의 맛있는 것까지 데려가요. 벽은 지나갈 수 없어요. 먼저 눈으로 길을 찾아봐요!',
  bg: '#f4f0e6',
  start(api) {
    const L = api.level, rng = api.rng;
    let cols = clamp(4 + Math.floor(L / 2), 4, 15), rows = clamp(3 + Math.floor(L / 3), 3, 10);
    { const sr = api.stage.getBoundingClientRect(); if (sr.height > sr.width) [cols, rows] = [rows, cols]; }
    const TH = [['🐜', '🍰'], ['🐞', '🌸'], ['🐝', '🌻'], ['🐛', '🍎'], ['🐌', '🍄'], ['🦋', '🌷']][(L - 1) % 6];
    // 벽: 각 칸 [위,오른쪽,아래,왼쪽]
    const W = Array.from({ length: rows }, () => Array.from({ length: cols }, () => [1, 1, 1, 1]));
    const seen = Array.from({ length: rows }, () => new Array(cols).fill(false));
    const D = [[-1, 0, 0, 2], [0, 1, 1, 3], [1, 0, 2, 0], [0, -1, 3, 1]];
    const stack = [[0, 0]]; seen[0][0] = true;
    while (stack.length) {
      const [r, c] = stack[stack.length - 1];
      const opts = D.filter(([dr, dc]) => { const nr = r + dr, nc = c + dc; return nr >= 0 && nc >= 0 && nr < rows && nc < cols && !seen[nr][nc]; });
      if (!opts.length) { stack.pop(); continue; }
      const [dr, dc, w, ow] = rng.pick(opts);
      W[r][c][w] = 0; W[r + dr][c + dc][ow] = 0; seen[r + dr][c + dc] = true; stack.push([r + dr, c + dc]);
    }
    // 높은 단계는 길을 조금 더 뚫어 갈림길 늘리기
    if (L > 12) for (let k = 0; k < Math.floor(cols * rows * .05); k++) {
      const r = rng.int(0, rows - 2), c = rng.int(0, cols - 2);
      if (rng() < .5) { W[r][c][1] = 0; W[r][c + 1][3] = 0; } else { W[r][c][2] = 0; W[r + 1][c][0] = 0; }
    }
    const { c: cv, ctx, w, h: H } = makeCanvas(api.stage);
    const cs = Math.floor(Math.min((w - 30) / cols, (H - 30) / rows));
    const ox = Math.floor((w - cs * cols) / 2), oy = Math.floor((H - cs * rows) / 2);
    const goal = [rows - 1, cols - 1];
    const bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const b = bg.getContext('2d'); b.setTransform(cv.width / w, 0, 0, cv.height / H, 0, 0);
    b.fillStyle = '#f4f0e6'; b.fillRect(0, 0, w, H);
    b.fillStyle = '#fffdf6'; b.fillRect(ox, oy, cs * cols, cs * rows);
    b.strokeStyle = '#6b8f4e'; b.lineWidth = Math.max(4, cs * .12); b.lineCap = 'round';
    b.beginPath();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = ox + c * cs, y = oy + r * cs, cw = W[r][c];
      if (cw[0]) { b.moveTo(x, y); b.lineTo(x + cs, y); }
      if (cw[3]) { b.moveTo(x, y); b.lineTo(x, y + cs); }
      if (r === rows - 1 && cw[2]) { b.moveTo(x, y + cs); b.lineTo(x + cs, y + cs); }
      if (c === cols - 1 && cw[1]) { b.moveTo(x + cs, y); b.lineTo(x + cs, y + cs); }
    }
    b.stroke();
    b.font = emojiFont(cs * .7); b.textAlign = 'center'; b.textBaseline = 'middle';
    b.fillText(TH[1], ox + goal[1] * cs + cs / 2, oy + goal[0] * cs + cs / 2);

    let pos = [0, 0], trail = [[0, 0]], drag = false, bumps = 0, lastBump = 0, done = false, raf = 0;
    function draw() {
      raf = 0; ctx.drawImage(bg, 0, 0, w, H);
      if (trail.length > 1) {
        ctx.beginPath(); trail.forEach(([r, c], i) => { const x = ox + c * cs + cs / 2, y = oy + r * cs + cs / 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.strokeStyle = 'rgba(255,170,60,.5)'; ctx.lineWidth = cs * .25; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      }
      const x = ox + pos[1] * cs + cs / 2, y = oy + pos[0] * cs + cs / 2;
      if (!drag) { ctx.beginPath(); ctx.arc(x, y, cs * .45, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,207,74,.45)'; ctx.fill(); }
      ctx.font = emojiFont(cs * .68); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(TH[0], x, y);
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(draw); };
    draw();
    api.hint(`${TH[0]} 를 ${TH[1]} 까지 데려가요`, false);
    api.say('먼저 눈으로 길을 찾아보고, 곤충을 끌어서 데려가 보자. 벽은 못 지나가요.');

    function cellAt(p) { return [Math.floor((p.y - oy) / cs), Math.floor((p.x - ox) / cs)]; }
    function tryMove(tr, tc) {
      // 손가락 칸 쪽으로 한 칸씩 (막히면 멈춤)
      let guard = 0;
      while ((pos[0] !== tr || pos[1] !== tc) && guard++ < 4) {
        const dr = Math.sign(tr - pos[0]), dc = Math.sign(tc - pos[1]);
        const tries = Math.abs(tr - pos[0]) >= Math.abs(tc - pos[1]) ? [[dr, 0], [0, dc]] : [[0, dc], [dr, 0]];
        let moved = false;
        for (const [a, bb] of tries) {
          if (!a && !bb) continue;
          const wi = a === -1 ? 0 : a === 1 ? 2 : bb === 1 ? 1 : 3;
          if (!W[pos[0]][pos[1]][wi]) {
            pos = [pos[0] + a, pos[1] + bb];
            const prev = trail[trail.length - 2];
            if (prev && prev[0] === pos[0] && prev[1] === pos[1]) trail.pop(); else trail.push(pos);
            moved = true; break;
          }
        }
        if (!moved) {
          const now = Date.now();
          if (now - lastBump > 900) { lastBump = now; bumps++; Sfx.soft(); if (bumps === 1 || bumps % 4 === 0) toast('벽이에요! 다른 길을 찾아봐요'); }
          break;
        }
      }
      req();
      if (pos[0] === goal[0] && pos[1] === goal[1]) finish();
    }
    cv.addEventListener('pointerdown', e => {
      if (done) return; const p = canvasPoint(cv, e); const [r, c] = cellAt(p);
      if (Math.abs(r - pos[0]) + Math.abs(c - pos[1]) > 1) { toast(`${TH[0]} 를 손가락으로 잡아요`); return; }
      drag = true; tryMove(r, c);
    });
    cv.addEventListener('pointermove', e => {
      if (!drag || done) return; const [r, c] = cellAt(canvasPoint(cv, e));
      if (r < 0 || c < 0 || r >= rows || c >= cols) return;
      if (r !== pos[0] || c !== pos[1]) tryMove(r, c);
    });
    const up = () => { drag = false; req(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    async function finish() {
      done = true; drag = false; req(); Sfx.win(); api.hint(`${TH[1]} 도착! 냠냠`, false); await sleep(1000);
      Play.errors += bumps;
      const ok = 1 + Math.floor(L / 8); api.finish(bumps <= ok ? 3 : bumps <= ok * 3 ? 2 : 1);
    }
    return () => { if (raf) cancelAnimationFrame(raf); };
  }
});
