/* 다음엔 뭐가 올까: 규칙대로 줄 선 친구들 보고 빈칸 채우기 (규칙 찾기, 차근차근 보기)
   GCompris의 '알고리즘' 놀이 방식을 참고해 새로 만듦 */
registerGame({
  id: 'pattern', name: '다음엔 뭐가 올까', icon: '🔁', levels: 30, tag: '규칙',
  desc: '친구들이 규칙대로 줄을 섰어요. 빈칸에 누가 와야 할지 차례차례 짚어 보고 골라요!',
  bg: '#fff6ec',
  start(api) {
    const L = api.level, rng = api.rng;
    const SETS = [['🐞', '🦋', '🐝', '🐛'], ['⭐', '🌙', '☀️', '☁️'], ['🌸', '🌻', '🍀', '🍄'], ['🐠', '🐙', '🦀', '🐬'], ['🐌', '🐜', '🐢', '🐸'], ['🌈', '❄️', '⚡', '☄️']];
    // 규칙: 숫자는 몇 번째 친구인지
    const RULES = [
      [0, 1], [0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2], [0, 0, 1, 1], [0, 1, 2, 3], [0, 0, 1, 2], [0, 1, 0, 2], [0, 1, 2, 1], [0, 0, 0, 1], [0, 1, 1, 2, 2]
    ];
    const ri = Math.min(RULES.length - 1, Math.floor((L - 1) / 2.5));
    const ROUNDS = L < 6 ? 3 : 4;
    let round = 0, alive = true, mistakes = 0;
    api.onCleanup(() => { alive = false; });
    const stage = api.stage, sr = stage.getBoundingClientRect();
    const wrap = h('div', { style: 'position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:space-around;padding:12px' });
    stage.append(wrap);
    function next() {
      wrap.innerHTML = '';
      const rule = RULES[Math.max(0, ri - (round === 0 ? 1 : 0))];
      const set = rng.shuffle(SETS[(L + round) % SETS.length]);
      const reps = rule.length <= 2 ? 3 : 2;
      const len = Math.min(rule.length * reps + 1, 10);
      const seq = []; for (let i = 0; i < len; i++) seq.push(set[rule[i % rule.length]]);
      // 빈칸 위치: 처음엔 맨 끝, 16단계부터 가운데도, 24단계부터 두 칸
      let blanks = [len - 1];
      if (L >= 16 && rng() < .6) blanks = [1 + Math.floor(rng() * (len - 2))];
      if (L >= 24) { const b2 = rng.shuffle(seq.map((_, i) => i).filter(i => i !== blanks[0] && i > 0))[0]; blanks.push(b2); blanks.sort((a, b) => a - b); }
      const cell = Math.floor(Math.min((sr.width - 30) / len - 8, sr.height * .2, 110));
      const row = h('div', { style: 'display:flex;flex-wrap:nowrap;justify-content:center' });
      const slots = seq.map((e, i) => {
        const blank = blanks.indexOf(i) >= 0;
        const el = h('div', { style: `width:${cell}px;height:${cell}px;margin:0 4px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:${Math.floor(cell * .66)}px;background:${blank ? '#fff' : 'rgba(255,255,255,.6)'};${blank ? 'border:4px dashed #f0a050;' : ''}` }, blank ? '?' : e);
        if (blank) { el.style.color = '#f0a050'; el.style.fontWeight = '900'; }
        row.append(el); return { el, e, blank };
      });
      let cur = 0; // 지금 채울 빈칸 순서
      const mark = () => slots.forEach((s, i) => { if (s.blank) s.el.style.boxShadow = i === blanks[cur] ? '0 0 0 5px #ffd36b' : ''; });
      mark();
      // 보기: 정답 + 같은 묶음의 다른 친구들
      const used = []; rule.forEach(k => { if (used.indexOf(set[k]) < 0) used.push(set[k]); });
      const nOpt = clamp(used.length + (L > 10 ? 1 : 0), 2, 4);
      let opts = used.slice(); set.forEach(e => { if (opts.length < nOpt && opts.indexOf(e) < 0) opts.push(e); });
      opts = rng.shuffle(opts);
      const ob = Math.floor(Math.min(130, (sr.width - 40) / opts.length - 20, sr.height * .25));
      const orow = h('div', { style: 'display:flex;justify-content:center' });
      const optEls = {};
      opts.forEach(e => {
        const b = h('div', { class: 'tap', style: `width:${ob}px;height:${ob}px;margin:0 10px;border-radius:22px;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;font-size:${Math.floor(ob * .62)}px` }, e);
        optEls[e] = b; b.addEventListener('pointerdown', () => pick(e, b));
        orow.append(b);
      });
      wrap.append(h('div', { style: 'font-size:22px;font-weight:800;color:#8a5a2b' }, `${round + 1} / ${ROUNDS}`), row, orow);
      async function pick(e, b) {
        if (cur >= blanks.length) return;
        const s = slots[blanks[cur]];
        if (e === s.e) {
          Sfx.good(); s.el.textContent = e; s.el.style.color = ''; s.el.style.border = '4px solid #8fd18a'; s.el.style.background = '#effbe9';
          cur++; mark();
          if (cur >= blanks.length) {
            round++; await sleep(900); if (!alive) return;
            if (round >= ROUNDS) return end();
            next();
          }
        } else { mistakes++; api.bad(b); setTimeout(() => api.pulse(optEls[s.e]), 400); api.hint('앞에서부터 하나씩 손가락으로 짚어 볼까?', false); }
      }
      api.guide(() => cur < blanks.length ? optEls[slots[blanks[cur]].e] : null);
      if (round === 0) api.say(blanks.length > 1 ? '빈칸이 두 개예요. 규칙을 찾아서 하나씩 채워요.' : '규칙을 찾아서 빈칸에 들어갈 친구를 골라요.');
      api.hint(blanks.length > 1 ? '빈칸 두 개를 채워요' : '빈칸에 누가 올까?', false);
    }
    next();
    async function end() { Sfx.win(); api.hint('규칙을 다 찾았어!', false); await sleep(800); api.finish(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1); }
  }
});
