/* 별자리 따라하기: 반짝인 순서대로 별 누르기 (작업기억, 기다렸다 하기) */
registerGame({
  id: 'stars', name: '별자리 따라하기', icon: '🌌', levels: 30, tag: '기억',
  desc: '별이 반짝이는 순서를 잘 보고 기억했다가 똑같이 눌러요. 21단계부터는 거꾸로!',
  bg: 'radial-gradient(circle at 70% 20%,#34407a,#151c3d 70%)',
  start(api) {
    const L = api.level, rng = api.rng;
    const reverse = L > 20;
    const base = reverse ? L - 20 : L;
    const len = reverse ? 2 + Math.floor((base - 1) / 3) : clamp(2 + Math.floor((base - 1) / 3), 2, 8);
    const m = clamp(4 + Math.floor(L / 4), 4, 9);
    const stage = api.stage;
    const r = stage.getBoundingClientRect();
    // 별 위치 (서로 떨어지게)
    const pos = [];
    let tries = 0;
    while (pos.length < m && tries++ < 2000) {
      const p = { x: 70 + rng() * (r.width - 140), y: 70 + rng() * (r.height - 140) };
      if (pos.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 130)) pos.push(p);
    }
    const mm = pos.length;
    // 배경 작은 별 (정적)
    const sky = h('canvas'); sky.width = r.width; sky.height = r.height; sky.style.cssText = 'position:absolute;top:0;right:0;bottom:0;left:0';
    const sc = sky.getContext('2d'); for (let i = 0; i < 60; i++) { sc.fillStyle = `rgba(255,255,255,${.2 + rng() * .5})`; sc.fillRect(rng() * r.width, rng() * r.height, 2, 2); }
    const lines = h('canvas'); lines.width = r.width; lines.height = r.height; lines.style.cssText = 'position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none';
    const lc = lines.getContext('2d');
    stage.append(sky, lines);
    const NOTES = [523, 587, 659, 698, 784, 880, 988, 1047, 1175];
    const els = pos.map((p, i) => {
      const b = h('div', { style: `position:absolute;left:${p.x - 45}px;top:${p.y - 45}px;width:90px;height:90px;display:flex;align-items:center;justify-content:center;font-size:54px;transition:transform .15s,filter .15s;filter:brightness(.55) saturate(.6)` }, '⭐');
      stage.append(b); return b;
    });
    const light = (i, on) => { els[i].style.filter = on ? 'brightness(1.25) drop-shadow(0 0 14px #ffe680)' : 'brightness(.55) saturate(.6)'; els[i].style.transform = on ? 'scale(1.3)' : 'scale(1)'; };

    let alive = true, round = 0, seq = [], input = [], accepting = false, fails = 0;
    const ROUNDS = 3;
    api.onCleanup(() => { alive = false; });

    async function show() {
      accepting = false; lc.clearRect(0, 0, r.width, r.height);
      api.hint(`잘 봐요! 👀  (${round + 1} / ${ROUNDS})`, false);
      await sleep(900); if (!alive) return;
      for (const i of seq) {
        light(i, true); Sfx.tone(NOTES[i], .35, 'sine', .15); await sleep(650); if (!alive) return;
        light(i, false); await sleep(280); if (!alive) return;
      }
      input = []; accepting = true;
      api.hint(reverse ? '이제 거꾸로! 마지막 별부터 눌러요' : '이제 한율이 차례! 같은 순서로 눌러요', false);
    }
    function newRound() {
      seq = []; let prev = -1;
      for (let k = 0; k < len; k++) { let i; do { i = rng.int(0, mm - 1); } while (i === prev); seq.push(i); prev = i; }
      fails = 0; show();
    }
    els.forEach((b, i) => b.addEventListener('pointerdown', async () => {
      if (!accepting) { if (alive) toast('별이 다 반짝일 때까지 기다려요'); return; }
      light(i, true); Sfx.tone(NOTES[i], .25, 'sine', .15); setTimeout(() => light(i, false), 250);
      const want = reverse ? seq[seq.length - 1 - input.length] : seq[input.length];
      if (i !== want) {
        accepting = false; api.bad(b); fails++;
        api.hint(fails < 2 ? '괜찮아, 한 번 더 보여줄게' : '다음 별자리로 가 보자', false);
        await sleep(1100); if (!alive) return;
        if (fails < 2) show(); else { round++; round < ROUNDS ? newRound() : end(); }
        return;
      }
      input.push(i);
      // 선 잇기
      if (input.length > 1) { const a = pos[input[input.length - 2]], c2 = pos[i]; lc.strokeStyle = 'rgba(255,230,128,.7)'; lc.lineWidth = 3; lc.beginPath(); lc.moveTo(a.x, a.y); lc.lineTo(c2.x, c2.y); lc.stroke(); }
      if (input.length === seq.length) {
        accepting = false; Sfx.good(); api.hint('별자리 완성! ✨', false);
        await sleep(1100); if (!alive) return;
        round++; round < ROUNDS ? newRound() : end();
      }
    }));
    api.say(reverse ? `별이 반짝이는 순서를 잘 보고, 이번엔 거꾸로 눌러 보자. 마지막 별부터!` : `별이 반짝이는 순서를 잘 보고 기억해. 다 반짝이면 똑같이 눌러 보자.`);
    setTimeout(() => alive && newRound(), 1800);
    async function end() {
      Sfx.win(); api.hint('별자리 3개를 모두 했어!', false); await sleep(900);
      const e = Play.errors; api.finish(e === 0 ? 3 : e <= 2 ? 2 : 1);
    }
  }
});
