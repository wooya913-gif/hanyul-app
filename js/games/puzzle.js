/* 그림 조각 맞추기: 조각을 끌어다 제자리에 붙이기 (이어붙이기, 공간 지각) */
registerGame({
  id: 'puzzle', name: '그림 조각 맞추기', icon: '🖼️', levels: 30, tag: '집중',
  desc: '흩어진 그림 조각을 끌어서 판 위 제자리에 붙여요. 조각의 모양과 색을 잘 봐요!',
  bg: '#fff6ea',
  start(api) {
    const L = api.level, rng = api.rng;
    const pic = PICS[(L * 7) % PICS.length];
    const [gc, gr] = L <= 5 ? [2, 2] : L <= 12 ? [3, 2] : L <= 20 ? [3, 3] : L <= 26 ? [4, 3] : [4, 4];
    const guide = L <= 12;
    const stage = api.stage, R = stage.getBoundingClientRect();
    const wide = R.width > R.height;
    // 판 크기
    const bs = Math.floor(Math.min(wide ? R.width * .55 : R.width * .8, (wide ? R.height : R.height * .58) - 30));
    const pw = bs / gc, ph = bs / gr;
    const bx = wide ? 20 : (R.width - bs) / 2, by = wide ? (R.height - bs) / 2 : 16;
    // 그림 그리기
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const full = document.createElement('canvas'); full.width = bs * dpr; full.height = bs * dpr;
    const fx = full.getContext('2d'); fx.scale(dpr, dpr); drawPic(fx, pic, 0, 0, bs, '#fdf6e3');
    // 판
    const board = h('div', { style: `position:absolute;left:${bx}px;top:${by}px;width:${bs}px;height:${bs}px;background:#fff;border-radius:10px;box-shadow:inset 0 0 0 3px #e2d6bd` });
    if (guide) { const g = full.cloneNode(); g.getContext('2d').drawImage(full, 0, 0); g.style.cssText = `width:${bs}px;height:${bs}px;opacity:.18;border-radius:10px`; board.append(g); }
    const lines = h('canvas'); lines.width = bs; lines.height = bs; lines.style.cssText = 'position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none';
    const lx = lines.getContext('2d'); lx.strokeStyle = 'rgba(0,0,0,.12)'; lx.setLineDash([6, 6]);
    for (let i = 1; i < gc; i++) { lx.beginPath(); lx.moveTo(i * pw, 0); lx.lineTo(i * pw, bs); lx.stroke(); }
    for (let i = 1; i < gr; i++) { lx.beginPath(); lx.moveTo(0, i * ph); lx.lineTo(bs, i * ph); lx.stroke(); }
    board.append(lines); stage.append(board);
    // 조각 놓을 자리 (오른쪽 또는 아래)
    const tray = wide ? { x: bx + bs + 20, y: 10, w: R.width - bs - 50, h: R.height - 20 } : { x: 10, y: by + bs + 16, w: R.width - 20, h: R.height - bs - by - 26 };
    const pieces = [];
    const order = rng.shuffle([...Array(gc * gr).keys()]);
    const sc = Math.min(1, (tray.w * tray.h) / (gc * gr) / (pw * ph) * .55); // 조각 축소 비율
    const tcols = Math.max(1, Math.floor(tray.w / (pw * sc + 10)));
    order.forEach((idx, k) => {
      const col = idx % gc, row = Math.floor(idx / gc);
      const pc = document.createElement('canvas'); pc.width = pw * dpr; pc.height = ph * dpr;
      pc.getContext('2d').drawImage(full, col * pw * dpr, row * ph * dpr, pw * dpr, ph * dpr, 0, 0, pw * dpr, ph * dpr);
      pc.style.cssText = `width:100%;height:100%;border-radius:6px;box-shadow:0 3px 8px rgba(0,0,0,.25);pointer-events:none`;
      const tx = tray.x + (k % tcols) * (pw * sc + 10) + 5, ty = tray.y + Math.floor(k / tcols) * (ph * sc + 10) + 5;
      const el = h('div', { style: `position:absolute;left:0;top:0;width:${pw}px;height:${ph}px;transform-origin:0 0;touch-action:none;z-index:2` });
      el.append(pc); stage.append(el);
      const P = { idx, col, row, el, home: [tx, ty], placed: false };
      setPos(P, tx, ty, sc); pieces.push(P);
      let off = null;
      el.addEventListener('pointerdown', e => {
        if (P.placed) return; Sfx.tap();
        if (el.setPointerCapture && e.pointerType !== 'touch') try { el.setPointerCapture(e.pointerId); } catch (er) {} el.style.zIndex = 10;
        const sr = stage.getBoundingClientRect();
        off = [pw / 2, ph / 2]; setPos(P, e.clientX - sr.left - off[0], e.clientY - sr.top - off[1], 1);
      });
      el.addEventListener('pointermove', e => {
        if (!off) return; const sr = stage.getBoundingClientRect();
        setPos(P, e.clientX - sr.left - off[0], e.clientY - sr.top - off[1], 1);
      });
      const drop = () => {
        if (!off) return; off = null; el.style.zIndex = 2;
        const cx = P.x + pw / 2 - bx, cy = P.y + ph / 2 - by;
        const tc = Math.floor(cx / pw), trr = Math.floor(cy / ph);
        if (tc === col && trr === row) {
          P.placed = true; setPos(P, bx + col * pw, by + row * ph, 1); el.style.zIndex = 1;
          el.firstChild.style.boxShadow = 'none'; el.firstChild.style.borderRadius = '0'; Sfx.good();
          placed++; api.hint(`${placed} / ${gc * gr} 조각`, false);
          if (placed === gc * gr) end();
        } else {
          if (cx >= 0 && cy >= 0 && cx < bs && cy < bs) { api.bad(null, '여기가 아닌 것 같아. 다시 봐요'); }
          setPos(P, P.home[0], P.home[1], sc);
        }
      };
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    });
    function setPos(P, x, y, s) { P.x = x; P.y = y; P.el.style.transform = `translate(${x}px,${y}px) scale(${s})`; }
    let placed = 0;
    api.hint(`0 / ${gc * gr} 조각`, false);
    api.say(`${josa(pic.name, '을/를')} 조각 ${gc * gr}개로 나눴어. 조각을 끌어서 제자리에 붙여 보자.`);
    async function end() {
      Sfx.win(); board.style.boxShadow = '0 0 0 6px #ffd23f'; api.hint(`${pic.emoji} ${pic.name} 완성!`, false);
      await sleep(1200); const e = Play.errors; api.finish(e === 0 ? 3 : e <= 2 ? 2 : 1);
    }
  }
});
