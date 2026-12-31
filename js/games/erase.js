/* 살살 지우기: 덮개를 손가락으로 살살 문질러서 숨은 그림 찾기 (꼼꼼함, 속도 조절)
   GCompris의 '지우기' 놀이 방식을 참고해 새로 만듦 */
registerGame({
  id: 'erase', name: '살살 지우기', icon: '🧽', levels: 30, tag: '꼼꼼',
  desc: '손가락으로 살살 문질러서 숨어 있는 친구를 찾아요. 빈틈 없이 꼼꼼하게!',
  bg: '#f4f0ff',
  start(api) {
    const L = api.level, rng = api.rng;
    const FRIENDS = [['🐞', '무당벌레'], ['🦋', '나비'], ['🐝', '꿀벌'], ['🐛', '애벌레'], ['🐌', '달팽이'], ['🐜', '개미'], ['🐢', '거북이'], ['🐸', '개구리'],
      ['🌻', '해바라기'], ['🌷', '튤립'], ['🍀', '네잎클로버'], ['🍄', '버섯'], ['🌙', '달'], ['⭐', '별'], ['🌈', '무지개'], ['🐠', '열대어'], ['🐙', '문어'], ['🦀', '꽃게'], ['🐬', '돌고래'], ['🐣', '병아리']];
    const f = FRIENDS[(L * 7 + 3) % FRIENDS.length];
    const COVERS = [['#9b8ce0', '#b8acef'], ['#6fb6a8', '#97d1c4'], ['#e09b8c', '#efb8ac'], ['#7d9fe0', '#a6bff0'], ['#d6a35a', '#e8c48c']];
    const cv = COVERS[L % COVERS.length];
    const layers = L > 20 ? 2 : 1;                 // 21단계부터 두 겹
    const slow = L >= 6 && L % 3 === 0;            // 6, 9, 12…단계는 천천히 문질러야 지워짐
    const R = Math.max(18, 40 - Math.floor(L / 2)); // 붓 크기: 점점 작아짐
    const stage = api.stage, sr = stage.getBoundingClientRect();
    // 아래 그림 (DOM)
    const size = Math.floor(Math.min(sr.width, sr.height) * .55);
    const pic = h('div', { style: `position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,#fffbe6 0%,#ffeec2 70%)` },
      h('div', { style: `font-size:${size}px;line-height:1.1` }, f[0]));
    stage.append(pic);
    const { c, ctx, w, h: H } = makeCanvas(stage);
    c.style.position = 'absolute'; c.style.left = '0'; c.style.top = '0';
    const CELL = 24, cols = Math.ceil(w / CELL), rows = Math.ceil(H / CELL);
    let left = [], cnt = 0, layer = layers, fastCount = 0, alive = true, done = false;
    function paintCover() {
      ctx.globalCompositeOperation = 'source-over';
      const col = layer === 2 ? cv[0] : (layers === 2 ? cv[1] : cv[0]);
      ctx.fillStyle = col; ctx.fillRect(0, 0, w, H);
      // 작은 점무늬 (나뭇잎·구름 느낌)
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc(rng() * w, rng() * H, 8 + rng() * 22, 0, 6.3); ctx.fill(); }
      left = []; cnt = 0;
      for (let y = 0; y < rows; y++) { left.push([]); for (let x = 0; x < cols; x++) { left[y].push(1); cnt++; } }
    }
    paintCover();
    const total = cnt;
    api.hint(slow ? '🐌 달팽이처럼 천천히 문질러야 지워져요' : layers === 2 ? '두 겹이에요! 꼼꼼하게 문질러요' : '살살 문질러서 누가 숨었는지 찾아봐요');
    let last = null, warnT = 0;
    function eraseAt(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(x, y, R, 0, 6.3); ctx.fill();
      const x0 = Math.max(0, Math.floor((x - R) / CELL)), x1 = Math.min(cols - 1, Math.floor((x + R) / CELL));
      const y0 = Math.max(0, Math.floor((y - R) / CELL)), y1 = Math.min(rows - 1, Math.floor((y + R) / CELL));
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        if (!left[yy][xx]) continue;
        const cx = xx * CELL + CELL / 2, cy = yy * CELL + CELL / 2;
        if ((cx - x) * (cx - x) + (cy - y) * (cy - y) <= R * R) { left[yy][xx] = 0; cnt--; }
      }
    }
    function move(e) {
      if (done) return;
      const p = canvasPoint(c, e), now = Date.now();
      if (last) {
        const d = Math.hypot(p.x - last.x, p.y - last.y), dt = Math.max(1, now - last.t);
        if (slow && d / dt > .9) { // 너무 빠르면 안 지워짐
          if (now - warnT > 1500) { warnT = now; fastCount++; api.error(); toast('🐌 천천히~'); }
          last = { x: p.x, y: p.y, t: now }; return;
        }
        const steps = Math.ceil(d / (R / 2));
        for (let i = 1; i <= steps; i++) eraseAt(last.x + (p.x - last.x) * i / steps, last.y + (p.y - last.y) * i / steps);
      } else eraseAt(p.x, p.y);
      last = { x: p.x, y: p.y, t: now };
      check();
    }
    { const r = stage.getBoundingClientRect(); api.guide(() => (done ? null : { from: { x: r.left + r.width * .25, y: r.top + r.height * .5 }, to: { x: r.left + r.width * .75, y: r.top + r.height * .5 } })); }
    let lastPct = 0;
    function check() {
      const pct = 1 - cnt / total;
      if (pct - lastPct > .25) { lastPct = Math.floor(pct * 4) / 4; Sfx.tap(); }
      if (pct >= .96) {
        if (layer > 1) { layer--; Sfx.good(); api.hint('한 겹 더 있어요! 다시 꼼꼼하게', true); lastPct = 0; paintCover(); return; }
        finish();
      } else if (pct >= .85 && !check.told) { check.told = true; api.hint('거의 다 됐어! 남은 곳을 찾아봐요', false); }
    }
    let down = false;
    c.addEventListener('pointerdown', e => { down = true; last = null; move(e); });
    c.addEventListener('pointermove', e => { if (down) move(e); });
    const up = () => { down = false; last = null; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    async function finish() {
      done = true;
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(0, 0, w, H);
      Sfx.win(); api.hint(`${josa(f[1], '이/가')} 숨어 있었네!`);
      await sleep(1800); if (!alive) return;
      api.finish(fastCount === 0 ? 3 : fastCount <= 2 ? 2 : 1);
    }
    api.onCleanup(() => { alive = false; });
  }
});
