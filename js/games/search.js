/* 숨은 곤충 찾기: 비슷한 것들 사이에서 같은 것만 골라내기 (선택적 주의) */
(function () {
  const SETS = [
    { t: '🐞', name: '무당벌레', d: ['🐛', '🐜', '🐝', '🦋', '🐌'] },
    { t: '🦋', name: '나비', d: ['🐞', '🐝', '🐛', '🌸', '🌼'] },
    { t: '🐝', name: '꿀벌', d: ['🐞', '🦋', '🌻', '🐛', '🐜'] },
    { t: '⭐', name: '별', d: ['🌙', '☀️', '☁️', '🌈'] },
    { t: '🐌', name: '달팽이', d: ['🐛', '🍄', '🐢', '🐜'] },
    { t: '🍀', name: '네잎클로버', d: ['🌿', '🌱', '🍃', '☘️'] },
    { t: '🐞', name: '무당벌레', d: ['🍓', '🍄', '🌹', '🍒'] },
    { t: '🌟', name: '반짝별', d: ['⭐', '✨', '💫', '🌙'] },
    { t: '🌷', name: '튤립', d: ['🌸', '🌺', '🌹', '💐'] },
    { t: '🦂', name: '전갈', d: ['🕷️', '🐜', '🐛', '🐞'] },
  ];
  registerGame({
    id: 'search', name: '숨은 곤충 찾기', icon: '🔍', levels: 30, tag: '집중',
    desc: '많은 그림 속에서 찾아야 하는 것만 골라 눌러요. 눈으로 한 줄씩 천천히 살펴봐요!',
    bg: '#f3f9ef',
    start(api) {
      const L = api.level, rng = api.rng;
      const mirror = L > 20;                         // 21단계부터: 반대 방향 보는 친구 찾기
      const set = SETS[(L - 1) % SETS.length];
      const cols = clamp(4 + Math.floor((L - 1) / 4), 4, 9), rows = clamp(3 + Math.floor((L - 1) / 5), 3, 6);
      const total = cols * rows;
      const nT = clamp(2 + Math.floor((L - 1) / 5), 2, 6);
      const cells = [];
      let target = set.t, label;
      if (mirror) {
        const pool = ['🐌', '🐛', '🐜', '🐟', '🐢', '🐠', '🐝', '🐤'];
        target = pool[(L - 21) % pool.length];
        for (let i = 0; i < total; i++) cells.push({ e: target, t: false, flip: false });
        label = `혼자 반대쪽을 보는 ${target}`;
      } else {
        const nd = clamp(2 + Math.floor(L / 6), 2, set.d.length);
        const ds = set.d.slice(0, nd);
        for (let i = 0; i < total; i++) cells.push({ e: rng.pick(ds), t: false });
        label = `${set.t} ${set.name}`;
      }
      const idx = rng.shuffle(cells.map((_, i) => i)).slice(0, nT);
      idx.forEach(i => { cells[i].t = true; if (mirror) cells[i].flip = true; else cells[i].e = target; });

      const stage = api.stage;
      const r = stage.getBoundingClientRect();
      const gap = 8, pad = 12;
      const cs = Math.floor(Math.min((r.width - pad * 2 - gap * (cols - 1)) / cols, (r.height - pad * 2 - gap * (rows - 1)) / rows));
      const grid = h('div', { style: `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;grid-template-columns:repeat(${cols},${cs}px);grid-auto-rows:${cs}px;grid-gap:${gap}px;gap:${gap}px` });
      let found = 0;
      cells.forEach(cell => {
        const b = h('div', { class: 'emoji-cell', style: `font-size:${Math.floor(cs * .62)}px` },
          h('span', { style: cell.flip ? 'display:inline-block;transform:scaleX(-1)' : '' }, cell.e));
        b.addEventListener('pointerdown', () => {
          if (b.classList.contains('found')) return;
          if (cell.t) {
            b.classList.add('found'); found++; Sfx.good();
            api.hint(`${label} 찾기: ${found} / ${nT}`, false);
            if (found === nT) end();
          } else { api.bad(b); b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 500); }
        });
        grid.append(b);
      });
      stage.append(grid);
      api.hint(`${label} 찾기: 0 / ${nT}`, false);
      api.say(mirror ? `다들 같은 쪽을 보고 있는데, 반대쪽을 보는 친구가 ${nT}마리 있어. 찾아볼까?` : `${set.name} ${nT}개를 모두 찾아보자. 한 줄씩 천천히 보자.`);
      let ended = false;
      async function end() {
        if (ended) return; ended = true; Sfx.win(); api.hint('모두 찾았어!'); await sleep(900);
        const e = Play.errors; api.finish(e === 0 ? 3 : e <= 2 ? 2 : 1);
      }
    }
  });
})();
