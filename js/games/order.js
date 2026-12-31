/* 크기 순서대로: 큰 것부터 차례로 쌓기 (몬테소리 분홍탑·색판 활동을 참고해 새로 만듦)
   차근차근 비교하기, 순서 지키기 */
registerGame({
  id: 'order', name: '크기 순서대로', icon: '🗼', levels: 30, tag: '비교',
  desc: '조각을 잘 비교해서 큰 것부터 하나씩 눌러 탑을 쌓아요. 서두르지 말고 눈으로 먼저 재 봐요!',
  bg: '#fff1f5',
  start(api) {
    const L = api.level, rng = api.rng;
    const shade = L >= 16 && L % 2 === 0;     // 짝수 높은 단계: 진한 색부터 연한 색 순서 (색판)
    const reverse = L >= 24 && L % 3 === 0;   // 가끔은 작은 것부터
    const n = clamp(3 + Math.floor((L - 1) / 3), 3, 10);
    const stage = api.stage, sr = stage.getBoundingClientRect();
    const portrait = sr.height > sr.width;
    const maxS = Math.floor(Math.min(sr.width * (portrait ? .2 : .14), sr.height * .17, 120));
    const minS = Math.max(26, Math.floor(maxS * (L > 20 ? .45 : .3)));
    // 0 = 가장 큰(또는 가장 진한) 조각
    const pieces = [];
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0 : i / (n - 1);
      const size = shade ? Math.floor(maxS * .8) : Math.round(maxS - (maxS - minS) * k);
      const light = shade ? Math.round(38 + 48 * k) : 74;
      pieces.push({ i, size, col: `hsl(${shade ? 205 : 340},${shade ? 70 : 75}%,${light}%)` });
    }
    const want = reverse ? pieces.map(p => p.i).reverse() : pieces.map(p => p.i);
    let step = 0, mistakes = 0, alive = true;
    api.onCleanup(() => { alive = false; });
    // 탑 자리 (왼쪽 또는 위)
    const towerX = portrait ? sr.width / 2 : sr.width * .22;
    const base = h('div', { style: `position:absolute;left:${towerX - maxS * .7}px;width:${maxS * 1.4}px;height:10px;border-radius:5px;background:#c9a7b4;top:${portrait ? sr.height * .5 : sr.height - 40}px` });
    stage.append(base);
    let towerTop = portrait ? sr.height * .5 : sr.height - 40;
    const shadeH = Math.floor(Math.min(maxS * .5, ((portrait ? sr.height * .45 : sr.height - 80) / n) - 4));
    // 흩어 놓기 (오른쪽 또는 아래)
    const area = portrait ? { x: 20, y: sr.height * .55, w: sr.width - 40, h: sr.height * .43 } : { x: sr.width * .42, y: 30, w: sr.width * .55, h: sr.height - 60 };
    const cols = Math.ceil(Math.sqrt(n * area.w / area.h)), rows = Math.ceil(n / cols);
    const slots = rng.shuffle(pieces.map((_, i) => i));
    pieces.forEach((p, j) => {
      const s = slots[j], cx = area.x + area.w * ((s % cols) + .5) / cols, cy = area.y + area.h * (Math.floor(s / cols) + .5) / rows;
      const w = shade ? p.size : p.size, hh = shade ? shadeH : p.size;
      const el = h('div', { class: 'tap', style: `position:absolute;left:${cx - w / 2}px;top:${cy - hh / 2}px;width:${w}px;height:${hh}px;border-radius:${shade ? 10 : 8}px;background:${p.col};box-shadow:0 3px 0 rgba(0,0,0,.15);transition:left .35s,top .35s` });
      el.addEventListener('pointerdown', () => tap(p, el, w, hh));
      stage.append(el); p.el = el;
    });
    function tap(p, el, w, hh) {
      if (!alive || p.done) return;
      if (p.i !== want[step]) { mistakes++; api.bad(el); { const np = pieces.filter(q => q.i === want[step])[0]; setTimeout(() => api.pulse(np && np.el), 400); } api.hint(reverse ? '가장 작은 것을 찾아요' : shade ? '남은 것 중 가장 진한 색을 찾아요' : '남은 것 중 가장 큰 것을 찾아요', false); return; }
      p.done = true; Sfx.good();
      const th = shade ? shadeH : hh;
      towerTop -= th + 2;
      el.style.left = (towerX - w / 2) + 'px'; el.style.top = towerTop + 'px';
      step++;
      api.hint(`${step} / ${n}`, false);
      if (step >= n) end();
    }
    api.guide(() => { const np = pieces.filter(q => q.i === want[step])[0]; return np && !np.done ? np.el : null; });
    api.say(reverse ? '이번엔 거꾸로! 가장 작은 것부터 쌓아요.' : shade ? '가장 진한 색부터 연한 색까지 차례로 눌러요.' : '가장 큰 것부터 차례로 눌러서 탑을 쌓아요.');
    api.hint(`0 / ${n}`, false);
    async function end() { Sfx.win(); api.hint('멋진 탑이 완성됐어!', false); await sleep(1000); if (alive) api.finish(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1); }
  }
});
