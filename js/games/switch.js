/* 규칙 바꾸기 카드: 색깔로 나누다가, 규칙이 바뀌면 모양으로 나누기
   (하버드 아동발달센터 실행기능 놀이의 '카드 분류' 활동을 참고해 새로 만듦) 생각 바꾸기, 참기 */
registerGame({
  id: 'switch', name: '규칙 바꾸기 카드', icon: '🔀', levels: 30, tag: '전환',
  desc: '카드를 규칙대로 상자에 넣어요. 색깔 규칙일 땐 색깔로, 모양 규칙일 땐 그림으로! 규칙이 바뀌면 잘 들어요.',
  bg: '#f2f4ff',
  start(api) {
    const L = api.level, rng = api.rng;
    const PICS = [['🦋', '🌸', '🐌'], ['🐞', '⭐', '🍄'], ['🐝', '🌙', '🍀'], ['🐠', '☁️', '🌻']];
    const COLS = [['빨강', '#ff8f8f'], ['파랑', '#86b6ff'], ['노랑', '#ffd862']];
    const nb = L >= 24 ? 3 : 2;
    const pics = PICS[(L - 1) % PICS.length].slice(0, nb), cols = rng.shuffle(COLS).slice(0, nb);
    const mixed = L >= 14 && L % 2 === 0;   // 섞기: 테두리가 반짝(⭐)이면 모양 규칙, 아니면 색깔 규칙
    const per = clamp(4 + Math.floor(L / 5), 4, 8);
    // 카드 차례: 앞 절반 색깔, 뒤 절반 모양 (섞기 단계는 카드마다)
    const deck = [];
    for (let k = 0; k < per * 2; k++) {
      let pi, ci; do { pi = Math.floor(rng() * nb); ci = Math.floor(rng() * nb); } while (pi === ci); // 늘 헷갈리게 (상자와 다른 짝)
      deck.push({ pi, ci, rule: mixed ? (rng() < .5 ? 'shape' : 'color') : (k < per ? 'color' : 'shape') });
    }
    const stage = api.stage, sr = stage.getBoundingClientRect();
    let idx = 0, mistakes = 0, alive = true, busy = false;
    api.onCleanup(() => { alive = false; });
    const top = h('div', { style: 'position:absolute;top:10px;left:0;right:0;text-align:center;font-size:30px;font-weight:900;color:#4b4f7a' }, '');
    stage.append(top);
    const bw = Math.floor(Math.min((sr.width - 40) / nb - 16, 220)), bh = Math.floor(Math.min(sr.height * .3, 230));
    const bins = pics.map((p, i) => {
      const el = h('div', { class: 'tap', style: `position:absolute;bottom:16px;left:${(sr.width - nb * (bw + 16)) / 2 + 8 + i * (bw + 16)}px;width:${bw}px;height:${bh}px;border-radius:24px;background:${cols[i][1]};display:flex;align-items:center;justify-content:center;font-size:${Math.floor(Math.min(bw, bh) * .5)}px;box-shadow:0 5px 0 rgba(0,0,0,.12);border:6px solid #fff` }, p);
      el.addEventListener('pointerdown', () => put(i, el));
      stage.append(el); return el;
    });
    const cs = Math.floor(Math.min(sr.width * .26, sr.height * .3, 190));
    const card = h('div', { style: `position:absolute;left:${sr.width / 2 - cs / 2}px;top:${Math.max(60, (sr.height - bh) / 2 - cs / 2)}px;width:${cs}px;height:${cs}px;border-radius:24px;display:flex;align-items:center;justify-content:center;font-size:${Math.floor(cs * .55)}px;box-shadow:0 6px 14px rgba(0,0,0,.18);transition:transform .2s` }, '');
    stage.append(card);
    function ruleText(r) { return r === 'color' ? '🎨 색깔 규칙' : '🖼️ 모양 규칙'; }
    async function show() {
      if (idx >= deck.length) return end();
      const d = deck[idx];
      const prev = idx > 0 ? deck[idx - 1].rule : null;
      if (!mixed && d.rule !== prev) {
        busy = true; card.style.visibility = 'hidden';
        top.textContent = ruleText(d.rule);
        api.say(d.rule === 'color' ? '색깔 규칙이에요. 카드 색깔과 같은 색 상자에 넣어요.' : '이제 규칙이 바뀌어요! 모양 규칙이에요. 같은 그림 상자에 넣어요.');
        await sleep(idx === 0 ? 2200 : 3000); if (!alive) return;
        card.style.visibility = ''; busy = false;
      }
      if (mixed) top.textContent = d.rule === 'shape' ? '⭐ 반짝 테두리 = 모양 규칙' : '그냥 카드 = 색깔 규칙';
      card.textContent = pics[d.pi]; card.style.background = cols[d.ci][1];
      card.style.border = mixed && d.rule === 'shape' ? '8px solid #ffe14d' : '8px solid #fff';
      card.style.boxShadow = mixed && d.rule === 'shape' ? '0 0 18px 6px #ffe14d' : '0 6px 14px rgba(0,0,0,.18)';
      api.hint(`${idx + 1} / ${deck.length}  ${ruleText(d.rule)}`, false);
    }
    async function put(i, el) {
      if (busy || !alive || idx >= deck.length) return;
      const d = deck[idx], ok = d.rule === 'color' ? i === d.ci : i === d.pi;
      if (!ok) { mistakes++; api.bad(el); setTimeout(() => api.pulse(bins[d.rule === 'color' ? d.ci : d.pi]), 400); toast(d.rule === 'color' ? '지금은 색깔 규칙이야!' : '지금은 모양 규칙이야!'); return; }
      busy = true; Sfx.good(); card.style.transform = 'scale(.6)';
      await sleep(250); if (!alive) return;
      card.style.transform = ''; idx++; busy = false; show();
    }
    api.guide(() => { const d = deck[idx]; if (!d || busy) return null; return bins[d.rule === 'color' ? d.ci : d.pi]; });
    if (mixed) api.say('반짝이는 테두리 카드는 모양 규칙, 그냥 카드는 색깔 규칙이에요. 잘 보고 넣어요.');
    show();
    async function end() { Sfx.win(); top.textContent = '규칙 박사!'; api.hint('규칙이 바뀌어도 잘 해냈어!', false); await sleep(1000); if (alive) api.finish(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1); }
  }
});
