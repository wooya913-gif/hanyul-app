/* 짝 맞추기: 뒤집힌 카드에서 같은 그림 두 장 찾기 (기억력, 차례 기다리기) */
registerGame({
  id: 'memory', name: '짝 맞추기', icon: '🃏', levels: 24, tag: '기억',
  desc: '카드를 두 장씩 뒤집어서 같은 그림을 찾아요. 어디에 뭐가 있었는지 잘 기억해요!',
  bg: '#eef3ff',
  start(api) {
    const L = api.level, rng = api.rng;
    const LAY = [[2, 2], [3, 2], [4, 2], [4, 3], [4, 3], [4, 4], [4, 4], [5, 4], [5, 4], [6, 4], [6, 4], [6, 5]];
    let [cols, rows] = LAY[Math.min(LAY.length - 1, Math.floor((L - 1) / 2))];
    { const sr = api.stage.getBoundingClientRect(); if (sr.height > sr.width * 1.1) [cols, rows] = [rows, cols]; }
    const pairs = cols * rows / 2;
    const POOLS = [
      ['🐞', '🦋', '🐝', '🐛', '🐜', '🐌', '🦂', '🐠', '🕷️', '🐢', '🐸', '🐙'],
      ['⭐', '🌙', '☀️', '🌈', '☁️', '☄️', '🌠', '🌍', '🌟', '🌕', '⚡', '❄️'],
      ['🌸', '🌻', '🌷', '🍀', '🍄', '🌿', '🍁', '🌳', '🌵', '🌼', '🌹', '🌴'],
      ['🎂', '🕯️', '🎈', '🎉', '🍬', '🎁', '🍰', '🍭', '🍪', '🍓', '🍩', '🎀'],
    ];
    // 높은 단계는 비슷한 것끼리 (곤충만, 별만)
    const pool = L > 12 ? POOLS[(L - 1) % 4] : rng.shuffle([].concat(...POOLS));
    const pick = rng.shuffle(pool).slice(0, pairs);
    const deck = rng.shuffle([...pick, ...pick]);
    const stage = api.stage, r = stage.getBoundingClientRect(), gap = 10;
    const cw = Math.floor(Math.min((r.width - 24 - gap * (cols - 1)) / cols, (r.height - 24 - gap * (rows - 1)) / rows * .8));
    const ch = Math.floor(cw * 1.25);
    const grid = h('div', { style: `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;grid-template-columns:repeat(${cols},${cw}px);grid-auto-rows:${ch}px;grid-gap:${gap}px;gap:${gap}px` });
    stage.append(grid);
    const BACK = 'background:linear-gradient(135deg,#6c7fd8,#8f74d6);';
    let open = [], matched = 0, busy = true, flips = 0, alive = true;
    api.onCleanup(() => { alive = false; });
    const cards = deck.map((e, i) => {
      const el = h('div', { class: 'tap', style: `${BACK}border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:${Math.floor(cw * .55)}px;box-shadow:0 3px 0 rgba(0,0,0,.15);transition:transform .15s` }, '');
      const card = { e, el, up: false, done: false };
      el.addEventListener('pointerdown', () => flip(card));
      grid.append(el); return card;
    });
    const show = (c, up) => { c.up = up; c.el.style.background = up ? '#fff' : 'linear-gradient(135deg,#6c7fd8,#8f74d6)'; c.el.textContent = up ? c.e : ''; };
    async function flip(c) {
      if (busy || c.up || c.done) return;
      Sfx.tap(); show(c, true); c.el.style.transform = 'scale(1.06)'; setTimeout(() => c.el.style.transform = '', 150);
      open.push(c);
      if (open.length < 2) return;
      busy = true; flips++;
      const [a, b] = open; open = [];
      if (a.e === b.e) {
        await sleep(350); if (!alive) return;
        a.done = b.done = true; a.el.style.background = b.el.style.background = '#d4f5cf';
        Sfx.good(); matched++;
        api.hint(`찾은 짝 ${matched} / ${pairs}`, false);
        if (matched === pairs) return end();
      } else {
        await sleep(1000); if (!alive) return;
        show(a, false); show(b, false); api.error();
      }
      busy = false;
    }
    api.guide(() => { if (busy) return null; const c = cards.filter(c => !c.up && !c.done)[0]; return c ? c.el : null; });
    // 미리 보기: 처음 몇 초 동안 모두 보여주기 (짝수 단계는 미리 보기 없음)
    (async () => {
      api.hint(`찾은 짝 0 / ${pairs}`, false);
      if (L % 2 === 1) {
        api.say('잘 봐요! 카드가 곧 뒤집혀요.');
        cards.forEach(c => show(c, true));
        await sleep(1500 + pairs * 350); if (!alive) return;
        cards.forEach(c => show(c, false));
      } else api.say('카드를 두 장씩 뒤집어서 같은 그림을 찾아봐요.');
      busy = false;
    })();
    async function end() {
      Sfx.win(); api.hint('짝을 모두 찾았어!', false); await sleep(1000);
      const extra = flips - pairs;
      api.finish(extra <= Math.ceil(pairs * .6) ? 3 : extra <= pairs * 1.5 ? 2 : 1);
    }
  }
});
