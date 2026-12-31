/* 참았다가 톡!: 정한 것만 누르고 나머지는 참기, 불 켜질 때까지 기다리기 (충동 조절) */
registerGame({
  id: 'gonogo', name: '참았다가 톡!', icon: '✋', levels: 30, tag: '조절',
  desc: '약속한 친구만 톡! 다른 친구는 꾹 참아요. 불이 켜질 때까지 기다리는 단계도 있어요.',
  bg: '#e9f4ff',
  start(api) {
    const L = api.level, rng = api.rng;
    const band = L <= 6 ? 'A' : L <= 12 ? 'B' : L <= 18 ? 'C' : L <= 24 ? 'D' : 'E';
    const step = (L - 1) % 6;
    const TRIALS = 12;
    const showMs = 2000 - step * 130 - (band === 'E' ? 250 : 0);
    const stage = api.stage;
    const top = h('div', { style: 'height:70px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;color:#334' });
    const tall = stage.getBoundingClientRect().height > stage.getBoundingClientRect().width;
    const field = h('div', { style: 'position:absolute;left:0;right:0;top:70px;bottom:0;display:grid;grid-template-columns:repeat(' + (tall ? 2 : 3) + ',1fr);grid-template-rows:repeat(' + (tall ? 3 : 2) + ',1fr);grid-gap:16px;gap:16px;padding:16px' });
    stage.append(top, field);
    const holes = [];
    for (let i = 0; i < 6; i++) {
      const hole = h('div', { style: 'position:relative;border-radius:50%;background:radial-gradient(ellipse at 50% 70%,#9ccf8a 0%,#9ccf8a 55%,#7fb86d 56%);display:flex;align-items:center;justify-content:center;overflow:hidden' });
      field.append(hole); holes.push(hole);
    }
    let alive = true, n = 0, fa = 0, miss = 0, hits = 0, held = 0, mode = 'day';
    api.onCleanup(() => { alive = false; });
    const rule = {
      A: { text: '🐞 무당벌레만 톡!', say: '무당벌레가 나오면 톡! 다른 친구는 누르지 말고 참아요.' },
      B: { text: '🐝 꿀벌은 참고, 다른 친구는 톡!', say: '꿀벌은 쏘니까 누르면 안 돼. 꿀벌만 빼고 다 톡 눌러요.' },
      C: { text: '☀️ 낮엔 🦋, 🌙 밤엔 ✨', say: '해가 뜨면 나비를, 달이 뜨면 반딧불이를 눌러요. 하늘을 잘 봐요!' },
      D: { text: '불이 켜지면 톡! 💡', say: '애벌레가 나와도 바로 누르지 말고, 반짝 불이 켜질 때까지 기다렸다가 톡!' },
      E: { text: '🐞만 톡! 불 켜지면 톡!', say: '이번엔 섞여서 나와요. 무당벌레만 누르고, 불 켜지는 친구는 기다렸다가 눌러요.' },
    }[band];
    const sky = h('span', { style: 'font-size:34px' }, '');
    top.append(sky, h('span', { style: 'margin-left:14px' }, rule.text));
    api.hint('', false);

    function makeTrial() {
      let b = band;
      if (b === 'E') b = rng() < .5 ? 'A' : 'D';
      if (b === 'A') { const go = rng() < .45; return { e: go ? '🐞' : rng.pick(['🐝', '🐛', '🦋', '🐌', '🐜']), go, wait: false }; }
      if (b === 'B') { const go = rng() < .7; return { e: go ? rng.pick(['🐞', '🐛', '🦋', '🐌', '🐜']) : '🐝', go, wait: false }; }
      if (b === 'C') {
        if (n % 4 === 0) { mode = rng() < .5 ? 'day' : 'night'; }
        const isBfly = rng() < .5;
        return { e: isBfly ? '🦋' : '✨', go: (mode === 'day') === isBfly, wait: false };
      }
      return { e: '🐛', go: true, wait: true };
    }
    function setSky() {
      if (band === 'C') { sky.textContent = mode === 'day' ? '☀️' : '🌙'; stage.style.background = mode === 'day' ? '#e9f4ff' : '#2a3566'; top.style.color = mode === 'day' ? '#334' : '#fff'; }
    }

    async function trial() {
      if (!alive) return;
      if (n >= TRIALS) return end();
      const t = makeTrial(); n++;
      const prevMode = mode; setSky();
      if (band === 'C' && n > 1 && prevMode !== mode) { /* 표시만 바뀜 */ }
      if (band === 'C' && (n - 1) % 4 === 0) { api.say(mode === 'day' ? '해가 떴어요. 나비!' : '달이 떴어요. 반딧불이!'); await sleep(1200); if (!alive) return; }
      const hole = holes[rng.int(0, 5)];
      const bug = h('div', { style: 'font-size:' + Math.min(window.innerWidth * .13, 90) + 'px;transform:translateY(80%);transition:transform .2s ease-out;position:relative' }, t.e);
      const ring = h('div', { style: 'position:absolute;top:-14px;right:-14px;bottom:-14px;left:-14px;border-radius:50%;border:6px solid transparent;transition:border-color .1s' });
      bug.append(ring); hole.append(bug);
      requestAnimationFrame(() => { bug.style.transform = 'translateY(0)'; });
      let lit = !t.wait, tapped = false, litAt = 0;
      const tap = () => {
        if (tapped || !alive) return; tapped = true;
        if (t.wait && !lit) { fa++; api.error(); Sfx.soft(); toast('앗, 너무 빨라! 불 켜질 때까지 기다려요'); shake(bug); return; }
        if (t.go) { hits++; Sfx.good(); bug.style.transform = 'translateY(-30%) scale(1.3)'; bug.style.opacity = '.4'; }
        else { fa++; api.error(); Sfx.soft(); shake(bug); toast(band === 'B' ? '앗 꿀벌! 꾹 참아요' : '앗! 이 친구는 참아요'); }
      };
      bug.addEventListener('pointerdown', tap);
      if (t.wait) {
        const delay = 900 + rng() * 1600;
        await sleep(delay); if (!alive) return;
        if (!tapped) { lit = true; litAt = Date.now(); ring.style.borderColor = '#ffd23f'; bug.style.filter = 'drop-shadow(0 0 12px #ffe680)'; Sfx.tone(1200, .1, 'sine', .12); }
        else { // 너무 빨리 누름 → 잠깐 보여주고 다음
          await sleep(500);
        }
      }
      await sleep(t.wait ? 1600 : showMs); if (!alive) return;
      if (!tapped) {
        if (t.go) { miss++; }
        else { held++; if (held % 2 === 1) { toast('잘 참았어! 👍', 900); Sfx.tone(780, .12, 'sine', .1); } }
      }
      bug.style.transform = 'translateY(90%)';
      await sleep(260); bug.remove();
      await sleep(350 + rng() * 500);
      trial();
    }
    api.say(rule.say);
    setTimeout(() => alive && trial(), 3200);

    async function end() {
      Sfx.win(); api.hint(`잘 참은 횟수 ${held}번! 맞게 누른 횟수 ${hits}번!`, false);
      await sleep(1500);
      api.finish(fa === 0 && miss <= 1 ? 3 : fa <= 2 ? 2 : 1);
    }
  }
});
