/* 제자리 찾아주기: 친구를 끌어서 맞는 집에 넣기 (분류하기, 손 조절)
   GCompris의 '분류하기' 놀이 방식을 참고해 새로 만듦 */
registerGame({
  id: 'sort', name: '제자리 찾아주기', icon: '🧺', levels: 30, tag: '분류',
  desc: '가운데 친구를 손가락으로 끌어서 맞는 집에 넣어 줘요. 곤충은 곤충 집, 꽃은 꽃밭으로!',
  bg: '#eefaf3',
  start(api) {
    const L = api.level, rng = api.rng;
    const CATS = [
      { name: '곤충 집', icon: '🐞', col: '#ffe3e0', items: ['🐞', '🦋', '🐝', '🐛', '🐜', '🐌', '🕷️', '🦂'] },
      { name: '꽃밭', icon: '💐', col: '#fff3c9', items: ['🌸', '🌻', '🌷', '🍀', '🌼', '🌹', '🌿', '🍁'] },
      { name: '하늘', icon: '☁️', col: '#dcebff', items: ['⭐', '🌙', '☀️', '🌈', '☁️', '☄️', '⚡', '❄️'] },
      { name: '바다', icon: '🌊', col: '#d6f5f2', items: ['🐠', '🐙', '🦀', '🐬', '🐳', '🐟', '🐚', '🦑'] },
      { name: '파티', icon: '🎉', col: '#f6e2ff', items: ['🍰', '🍭', '🍬', '🍪', '🍓', '🍩', '🎈', '🎁'] }
    ];
    const nCat = L <= 6 ? 2 : L <= 15 ? 3 : L <= 24 ? 4 : 5;
    const cats = rng.shuffle(CATS).slice(0, nCat).map(c => Object.assign({}, c, { items: c.items.filter(e => e !== c.icon) }));
    const nItems = clamp(5 + Math.floor(L / 2), 6, 18);
    const queue = []; for (let i = 0; i < nItems; i++) { const c = cats[i % nCat]; queue.push({ e: c.items[Math.floor(i / nCat) % c.items.length], c }); }
    const items = rng.shuffle(queue);
    const steady = L >= 10 && L % 2 === 0; // 짝수 높은 단계: 집 앞에서 잠깐 멈췄다 놓아야 들어감
    const stage = api.stage, sr = stage.getBoundingClientRect();
    const portrait = sr.height > sr.width;
    // 집들은 아래쪽(가로) 한 줄
    const bw = Math.floor((sr.width - 20) / nCat) - 12, bh = Math.floor(Math.min(sr.height * (portrait ? .22 : .3), 200));
    const homes = cats.map((c, i) => {
      const el = h('div', { class: 'tap', style: `position:absolute;bottom:12px;left:${16 + i * (bw + 12)}px;width:${bw}px;height:${bh}px;border-radius:24px;background:${c.col};border:4px solid rgba(0,0,0,.06);display:flex;flex-direction:column;align-items:center;justify-content:center;transition:transform .15s` },
        h('div', { style: `font-size:${Math.floor(Math.min(bh * .4, bw * .5))}px` }, c.icon), h('div', { style: 'font-size:20px;font-weight:800;color:#555' }, c.name),
        h('div', { class: 'cnt', style: 'font-size:18px;min-height:22px;letter-spacing:-2px' }, ''));
      stage.append(el); return { el, c, n: 0 };
    });
    const size = Math.floor(Math.min(sr.width, sr.height) * .2);
    let idx = 0, alive = true, mistakes = 0, cur = null;
    api.onCleanup(() => { alive = false; });
    const homeAt = (x, y) => { for (const hm of homes) { const r = hm.el.getBoundingClientRect(); if (x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 20 && y <= r.bottom + 10) return hm; } return null; };
    function spawn() {
      if (idx >= items.length) return end();
      const it = items[idx];
      const homeX = sr.width / 2 - size / 2, homeY = (sr.height - bh) / 2 - size / 2 - 10;
      const el = h('div', { style: `position:absolute;left:${homeX}px;top:${homeY}px;width:${size}px;height:${size}px;border-radius:50%;background:#fff;box-shadow:0 6px 14px rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center;font-size:${Math.floor(size * .68)}px;transition:left .25s,top .25s` }, it.e);
      stage.append(el);
      cur = { el, it, homeX, homeY };
      api.guide(() => ({ from: el, to: homes.filter(hm => hm.c === it.c)[0].el }));
      api.hint(`${idx + 1} / ${items.length}  ${steady ? '집 위에서 잠깐 멈췄다가 놓아요' : '맞는 집으로 끌어 줘요'}`, false);
      let drag = null, over = null, overT = 0;
      el.addEventListener('pointerdown', e => {
        if (!alive) return; Sfx.tap();
        const r = stage.getBoundingClientRect();
        drag = { dx: e.clientX - r.left - parseFloat(el.style.left), dy: e.clientY - r.top - parseFloat(el.style.top) };
        el.style.transition = 'none'; el.style.transform = 'scale(1.1)';
        if (el.setPointerCapture && e.pointerId !== undefined) { try { el.setPointerCapture(e.pointerId); } catch (er) {} }
      });
      el.addEventListener('pointermove', e => {
        if (!drag) return;
        const r = stage.getBoundingClientRect();
        el.style.left = (e.clientX - r.left - drag.dx) + 'px'; el.style.top = (e.clientY - r.top - drag.dy) + 'px';
        const hm = homeAt(e.clientX, e.clientY);
        if (hm !== over) { if (over) over.el.style.transform = ''; over = hm; overT = Date.now(); if (hm) hm.el.style.transform = 'scale(1.05)'; }
      });
      const drop = e => {
        if (!drag) return; drag = null; el.style.transform = '';
        if (over) over.el.style.transform = '';
        const hm = homeAt(e.clientX, e.clientY);
        el.style.transition = 'left .25s,top .25s';
        if (!hm) { back(); return; }
        if (steady && Date.now() - overT < 500) { toast('잠깐 멈췄다가 놓아요 ✋'); api.error(); back(); return; }
        if (hm.c === it.c) {
          Sfx.good(); hm.n++; hm.el.querySelector('.cnt').textContent += it.e;
          const r = hm.el.getBoundingClientRect(), s = stage.getBoundingClientRect();
          el.style.left = (r.left - s.left + r.width / 2 - size / 2) + 'px'; el.style.top = (r.top - s.top + r.height / 2 - size / 2) + 'px'; el.style.opacity = '0';
          el.style.transition = 'left .25s,top .25s,opacity .25s';
          setTimeout(() => { el.remove(); if (!alive) return; idx++; spawn(); }, 300);
        } else { mistakes++; api.bad(hm.el, '여기가 아니에요, 다시 볼까?'); back(); setTimeout(() => api.pulse(homes.filter(x => x.c === it.c)[0].el), 400); }
      };
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', e => { if (drag) { drag = null; back(); } });
      function back() { el.style.left = cur.homeX + 'px'; el.style.top = cur.homeY + 'px'; }
    }
    api.say(steady ? '친구를 집 위로 끌고 가서, 잠깐 멈췄다가 손을 떼요.' : '가운데 친구를 끌어서 맞는 집에 넣어 줘요.');
    spawn();
    async function end() { Sfx.win(); api.hint('모두 제자리를 찾았어!', false); await sleep(900); api.finish(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1); }
  }
});
