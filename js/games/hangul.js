/* 한글 놀이 (만 4~5세, 처음 배우는 아이)
   한 단계 = [도입: 반짝이가 오늘의 글자 소개 → 시범: 글자가 빛나며 소리 → 참여: 손가락으로 따라 쓰기
            → 변형: 소리 듣고 글자 찾기, 그림의 첫 글자 찾기 → 보상]
   1~14단계: 자음 하나씩 (ㄱ~ㅎ), 15~20단계: 섞어서 복습, 21~30단계: 자음 + ㅏ = 가나다 */
(function () {
  const C = [
    { j: 'ㄱ', name: '기역', snd: '그', w: '개미', e: '🐜', s: [[[20, 25], [75, 25], [75, 85]]] },
    { j: 'ㄴ', name: '니은', snd: '느', w: '나비', e: '🦋', s: [[[25, 20], [25, 78], [80, 78]]] },
    { j: 'ㄷ', name: '디귿', snd: '드', w: '달', e: '🌙', s: [[[25, 22], [78, 22]], [[25, 22], [25, 78], [80, 78]]] },
    { j: 'ㄹ', name: '리을', snd: '르', w: '리본', e: '🎀', s: [[[22, 18], [75, 18], [75, 48]], [[25, 48], [75, 48]], [[25, 48], [25, 82], [80, 82]]] },
    { j: 'ㅁ', name: '미음', snd: '므', w: '무당벌레', e: '🐞', s: [[[25, 22], [25, 80]], [[25, 22], [75, 22], [75, 80]], [[25, 80], [75, 80]]] },
    { j: 'ㅂ', name: '비읍', snd: '브', w: '별', e: '⭐', s: [[[28, 18], [28, 82]], [[72, 18], [72, 82]], [[28, 48], [72, 48]], [[28, 82], [72, 82]]] },
    { j: 'ㅅ', name: '시옷', snd: '스', w: '사과', e: '🍎', s: [[[50, 20], [22, 82]], [[50, 45], [80, 82]]] },
    { j: 'ㅇ', name: '이응', snd: '응', w: '우산', e: '☂️', s: [circle(50, 52, 28)] },
    { j: 'ㅈ', name: '지읒', snd: '즈', w: '지구', e: '🌍', s: [[[25, 22], [75, 22]], [[52, 22], [22, 82]], [[50, 50], [80, 82]]] },
    { j: 'ㅊ', name: '치읓', snd: '츠', w: '촛불', e: '🕯️', s: [[[50, 8], [50, 20]], [[25, 28], [75, 28]], [[52, 28], [22, 85]], [[50, 55], [80, 85]]] },
    { j: 'ㅋ', name: '키읔', snd: '크', w: '코끼리', e: '🐘', s: [[[22, 25], [75, 25], [75, 85]], [[25, 55], [75, 55]]] },
    { j: 'ㅌ', name: '티읕', snd: '트', w: '토끼', e: '🐰', s: [[[25, 22], [78, 22]], [[25, 50], [75, 50]], [[25, 22], [25, 80], [80, 80]]] },
    { j: 'ㅍ', name: '피읖', snd: '프', w: '포도', e: '🍇', s: [[[18, 22], [82, 22]], [[38, 22], [38, 78]], [[62, 22], [62, 78]], [[18, 78], [82, 78]]] },
    { j: 'ㅎ', name: '히읗', snd: '흐', w: '해', e: '☀️', s: [[[50, 8], [50, 18]], [[25, 26], [75, 26]], circle(50, 62, 20)] }
  ];
  function circle(cx, cy, r) { const p = []; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 - i / 24 * 6.283; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
  const SYL = { 'ㄱ': '가', 'ㄴ': '나', 'ㄷ': '다', 'ㄹ': '라', 'ㅁ': '마', 'ㅂ': '바', 'ㅅ': '사', 'ㅇ': '아', 'ㅈ': '자', 'ㅊ': '차', 'ㅋ': '카', 'ㅌ': '타', 'ㅍ': '파', 'ㅎ': '하' };
  const WORDS = [['가방', '🎒', '가'], ['가위', '✂️', '가'], ['나비', '🦋', '나'], ['나무', '🌳', '나'], ['다람쥐', '🐿', '다'], ['라디오', '📻', '라'], ['바나나', '🍌', '바'], ['바다', '🌊', '바'], ['사과', '🍎', '사'], ['사자', '🦁', '사'], ['아기', '👶', '아'], ['파인애플', '🍍', '파'], ['하트', '❤️', '하'], ['카메라', '📷', '카']];
  // 목소리 문장 목록 (미리 녹음용)
  const L = [];
  C.forEach(c => {
    L.push(`오늘의 글자는 ${c.name}! ${c.w} 할 때 ${c.snd} 소리야.`, `${c.name}. ${c.snd}, ${c.snd}, ${c.w}.`, `${c.name}을 손가락으로 따라 써 볼까?`,
      `${c.name}은 어디 있을까?`, `${c.name}으로 시작하는 그림은 뭘까?`, c.name, c.w, `${josa(c.w, '은/는')} 어떤 글자로 시작할까?`);
    L.push(`${c.name}에 아를 더하면, ${SYL[c.j]}!`, `${c.name} 더하기 아는?`, SYL[c.j]);
  });
  WORDS.forEach(w => L.push(`${w[0]}의 첫 글자는?`, `${w[0]}! ${w[2]}, ${w[0].slice(1)}`, w[0]));
  L.push('번호 순서대로, 초록 점에서 시작해요.', '천천히 선을 따라가요.', '다시 한 번 들어볼까?', '잘 듣고 골라요.', '와, 잘 썼다!');
  window.HANGUL_LINES = L;

  registerGame({
    id: 'hangul', name: '한글 놀이', icon: '🔤', levels: 30, tag: '한글',
    desc: '반짝이랑 한글을 배워요. 소리를 듣고, 손가락으로 따라 쓰고, 그림과 짝지어요.',
    bg: '#fff7e6',
    start(api) {
      const LV = api.level, rng = api.rng;
      const stage = api.stage, sr = stage.getBoundingClientRect();
      const portrait = sr.height > sr.width;
      let alive = true, mistakes = 0;
      api.onCleanup(() => { alive = false; });
      const wait = ms => sleep(ms).then(() => { if (!alive) throw new Error('stop'); });
      const clear = () => { stage.innerHTML = ''; api.guide(() => null); };
      const S = Math.floor(Math.min(sr.width * (portrait ? .7 : .42), sr.height * (portrait ? .42 : .7)));
      function card(text, size, extra) {
        return h('div', { class: 'tap', style: `width:${size}px;height:${size}px;border-radius:${Math.floor(size * .18)}px;background:#fff;box-shadow:0 5px 0 #e2c48f;border:4px solid #f0d9a8;display:flex;align-items:center;justify-content:center;font-size:${Math.floor(size * .62)}px;color:#5a3416;font-weight:800;${extra || ''}` }, text);
      }
      const say = t => api.say(t);

      /* 도입 + 시범: 큰 글자와 그림, 반짝이가 소개 */
      async function intro(c) {
        clear();
        const row = h('div', { style: `position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:${portrait ? 'column' : 'row'};align-items:center;justify-content:center` });
        const big = card(c.j, Math.floor(S * .9), 'transition:transform .3s');
        const pic = h('div', { class: 'tap', style: `font-size:${Math.floor(S * .55)}px;margin:${portrait ? '20px 0 0' : '0 0 0 40px'};text-align:center;line-height:1.1` }, c.e, h('div', { style: 'font-size:34px;color:#5a3416' }, c.w));
        row.append(big, pic); stage.append(row);
        if (window.mascot) { const m = mascot(90, 'jump'); m.style.cssText += ';position:absolute;left:12px;bottom:8px'; stage.append(m); }
        const replay = () => { Juice.pop(big); say(`${c.name}. ${c.snd}, ${c.snd}, ${c.w}.`); };
        big.addEventListener('pointerdown', replay); pic.addEventListener('pointerdown', replay);
        say(`오늘의 글자는 ${c.name}! ${c.w} 할 때 ${c.snd} 소리야.`);
        api.hint(`${c.j}  ${c.name}`, false);
        await wait(3200);
        big.style.boxShadow = '0 0 0 10px #ffe27a, 0 5px 0 #e2c48f'; Sfx.star(1);
        say(`${c.name}. ${c.snd}, ${c.snd}, ${c.w}.`);
        await wait(3000);
      }

      /* 참여: 따라 쓰기 */
      function trace(c) {
        return new Promise((resolve, reject) => {
          clear();
          const box = Math.floor(Math.min(sr.width, sr.height) * .82);
          const wrap = h('div', { style: `position:absolute;left:${(sr.width - box) / 2}px;top:${(sr.height - box) / 2}px;width:${box}px;height:${box}px;border-radius:28px;background:#fff;box-shadow:0 5px 0 #e2c48f` });
          stage.append(wrap);
          const cv = h('canvas'); const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
          cv.width = box * dpr; cv.height = box * dpr; cv.style.width = box + 'px'; cv.style.height = box + 'px'; wrap.append(cv);
          const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const k = box / 100, tol = Math.max(26, box * .07), LW = Math.max(18, box * .075);
          const strokes = c.s.map(st => { const pts = []; for (let i = 0; i < st.length - 1; i++) { const a = st[i], b = st[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < n; j++) pts.push([(a[0] + (b[0] - a[0]) * j / n) * k, (a[1] + (b[1] - a[1]) * j / n) * k]); } const l = st[st.length - 1]; pts.push([l[0] * k, l[1] * k]); return pts; });
          let si = 0, pi = 0, down = false;
          function line(pts, upto, col, w) { if (upto < 1) return; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= upto && i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
          function draw() {
            ctx.clearRect(0, 0, box, box);
            strokes.forEach(p => line(p, p.length - 1, '#efe3cc', LW * 1.5));
            strokes.forEach((p, i) => { if (i < si) line(p, p.length - 1, '#f08a4b', LW); });
            if (si < strokes.length) {
              const p = strokes[si]; line(p, pi, '#f08a4b', LW);
              // 다음 갈 곳 화살표 점선
              ctx.setLineDash([6, 10]); line(p.slice(pi), p.length - 1 - pi, 'rgba(240,138,75,.45)', 4); ctx.setLineDash([]);
              const s0 = p[pi]; ctx.fillStyle = '#4cc38a'; ctx.beginPath(); ctx.arc(s0[0], s0[1], LW * .75, 0, 6.3); ctx.fill();
              ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.floor(LW * .9)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (pi === 0) ctx.fillText(String(si + 1), s0[0], s0[1] + 1);
            }
          }
          draw();
          api.guide(() => { if (si >= strokes.length) return null; const r = cv.getBoundingClientRect(), p = strokes[si]; return { from: { x: r.left + p[pi][0], y: r.top + p[pi][1] }, to: { x: r.left + p[p.length - 1][0], y: r.top + p[p.length - 1][1] } }; });
          const pt = e => canvasPoint(cv, e);
          cv.addEventListener('pointerdown', e => { if (si >= strokes.length) return; const p = pt(e), q = strokes[si][pi]; if (Math.hypot(p.x - q[0], p.y - q[1]) < tol * 1.4) { down = true; Sfx.tap(); } else { toast('초록 점에서 시작해요'); api.pulse(wrap); } });
          cv.addEventListener('pointermove', e => {
            if (!down || si >= strokes.length) return;
            const p = pt(e), st = strokes[si];
            while (pi < st.length - 1 && Math.hypot(p.x - st[pi + 1][0], p.y - st[pi + 1][1]) < tol) pi++;
            if (pi >= st.length - 1) {
              si++; pi = 0; down = false; Sfx.good();
              if (si >= strokes.length) { draw(); say('와, 잘 썼다!'); setTimeout(() => alive ? resolve() : reject(new Error('stop')), 1300); return; }
            }
            draw();
          });
          const up = () => { down = false; };
          cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
          say(`${c.name}을 손가락으로 따라 써 볼까?`);
          api.hint('초록 점에서 시작해서 선을 따라가요', false);
        });
      }

      /* 변형: 보기 고르기 (소리 → 글자, 그림 → 글자) */
      function choose(prompt, items, answer, top) {
        return new Promise((resolve, reject) => {
          clear();
          const wrap = h('div', { style: 'position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:space-around;padding:10px' });
          const q = h('div', { class: 'tap', style: `font-size:${Math.floor(S * .42)}px;line-height:1.1;text-align:center` }, top.e || '🔊', top.t ? h('div', { style: 'font-size:30px;color:#5a3416' }, top.t) : '');
          q.addEventListener('pointerdown', () => { Juice.pop(q); say(prompt); });
          const n = items.length, cs = Math.floor(Math.min((sr.width - 40) / n - 24, sr.height * .32, 170));
          const row = h('div', { style: 'display:flex;justify-content:center' });
          const els = {};
          items.forEach(it => {
            const el = card(it, cs, 'margin:0 12px'); els[it] = el;
            el.addEventListener('pointerdown', () => {
              if (!alive) return;
              if (it === answer) { el.style.background = '#e7fbe3'; el.style.borderColor = '#8fd18a'; Sfx.good(); setTimeout(() => alive ? resolve() : reject(new Error('stop')), 900); }
              else { mistakes++; api.bad(el); say('다시 한 번 들어볼까?'); setTimeout(() => { api.pulse(els[answer]); }, 1200); }
            });
            row.append(el);
          });
          wrap.append(q, row); stage.append(wrap);
          api.guide(() => els[answer]);
          say(prompt);
        });
      }
      const others = (pool, ans, n) => rng.shuffle(pool.filter(x => x !== ans)).slice(0, n);

      async function run() {
        try {
          if (LV <= 14) {
            const c = C[LV - 1];
            await intro(c);
            await trace(c);
            const pool = C.slice(0, Math.max(LV, 4)).map(x => x.j);
            await choose(`${c.name}은 어디 있을까?`, rng.shuffle([c.j].concat(others(pool, c.j, LV < 4 ? 1 : 2))), c.j, { e: '🔊', t: c.name });
            const pics = C.slice(0, Math.max(LV, 4)).filter(x => x !== c);
            const opts = rng.shuffle([c].concat(rng.shuffle(pics).slice(0, 2)));
            await choosePic(c, opts);
          } else if (LV <= 20) {
            const pool = rng.shuffle(C.slice());
            for (let r = 0; r < 4; r++) {
              const c = pool[r];
              if (r % 2 === 0) await choose(`${c.name}은 어디 있을까?`, rng.shuffle([c.j].concat(others(C.map(x => x.j), c.j, 3))), c.j, { e: '🔊', t: c.name });
              else await choose(`${josa(c.w, '은/는')} 어떤 글자로 시작할까?`, rng.shuffle([c.j].concat(others(C.map(x => x.j), c.j, 3))), c.j, { e: c.e, t: c.w });
            }
            const tc = pool[4]; await trace(tc);
          } else {
            const c = C[(LV - 21) % C.length];
            // 시범: ㄱ + ㅏ → 가
            clear();
            const row = h('div', { style: 'position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center' });
            const a = card(c.j, Math.floor(S * .55)), plus = h('div', { style: 'font-size:60px;margin:0 16px;color:#c98b3e' }, '+'), b = card('ㅏ', Math.floor(S * .55)), eq = h('div', { style: 'font-size:60px;margin:0 16px;color:#c98b3e' }, '='), r = card('?', Math.floor(S * .7), 'color:#f08a4b');
            row.append(a, plus, b, eq, r); stage.append(row);
            say(`${c.name}에 아를 더하면, ${SYL[c.j]}!`);
            await wait(1800); r.textContent = SYL[c.j]; Juice.pop(r); Sfx.star(2); Juice.burst(r.getBoundingClientRect().left + r.offsetWidth / 2, r.getBoundingClientRect().top + r.offsetHeight / 2);
            await wait(1800);
            const sylPool = Object.keys(SYL).map(k2 => SYL[k2]);
            await choose(`${c.name} 더하기 아는?`, rng.shuffle([SYL[c.j]].concat(others(sylPool, SYL[c.j], 2))), SYL[c.j], { e: c.j + '+ㅏ' });
            const ws = rng.shuffle(WORDS.slice()).slice(0, LV >= 26 ? 3 : 2);
            for (const w of ws) await choose(`${w[0]}의 첫 글자는?`, rng.shuffle([w[2]].concat(others(sylPool, w[2], LV >= 26 ? 3 : 2))), w[2], { e: w[1], t: w[0] });
          }
          if (!alive) return;
          Sfx.win(); await wait(900);
          api.finish(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);
        } catch (e) { /* 놀이를 나가면 멈춤 */ }
      }
      function choosePic(c, opts) {
        return new Promise((resolve, reject) => {
          clear();
          const wrap = h('div', { style: 'position:absolute;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:space-around;padding:10px' });
          const q = card(c.j, Math.floor(S * .45)); q.addEventListener('pointerdown', () => say(`${c.name}으로 시작하는 그림은 뭘까?`));
          const cs = Math.floor(Math.min((sr.width - 40) / 3 - 24, sr.height * .32, 170));
          const row = h('div', { style: 'display:flex;justify-content:center' }); const els = {};
          opts.forEach(o => {
            const el = card(o.e, cs, 'margin:0 12px;flex-direction:column;font-size:' + Math.floor(cs * .5) + 'px'); el.append(h('div', { style: 'font-size:22px' }, o.w)); els[o.j] = el;
            el.addEventListener('pointerdown', () => {
              if (o === c) { el.style.background = '#e7fbe3'; Sfx.good(); say(`${c.name}. ${c.snd}, ${c.snd}, ${c.w}.`); setTimeout(() => alive ? resolve() : reject(new Error('stop')), 1600); }
              else { mistakes++; api.bad(el); say(o.w); setTimeout(() => api.pulse(els[c.j]), 1000); }
            });
            row.append(el);
          });
          wrap.append(q, row); stage.append(wrap);
          api.guide(() => els[c.j]);
          say(`${c.name}으로 시작하는 그림은 뭘까?`);
        });
      }
      run();
    }
  });
})();
