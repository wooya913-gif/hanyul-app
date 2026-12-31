/* 고요 놀이: 손가락을 동그라미에 올리고 꼼짝 않고 기다리면 반딧불이가 모여요
   (몬테소리 '침묵 놀이'를 참고해 새로 만듦) 몸 조절, 기다리기 */
registerGame({
  id: 'still', name: '고요 놀이', icon: '🌙', levels: 20, tag: '조절',
  desc: '손가락을 동그라미에 살짝 올리고 꼼짝 않고 기다려요. 가만히 있으면 반딧불이가 하나씩 모여요.',
  bg: '#1d2550',
  start(api) {
    const L = api.level;
    const two = L >= 4;                                   // 4단계부터 두 손가락
    const need = Math.min(40, 5 + L * 2);                 // 버텨야 하는 초
    const distract = L >= 8;                              // 8단계부터 나비가 날아다녀요
    const stage = api.stage, sr = stage.getBoundingClientRect();
    const R = Math.min(sr.width, sr.height) * .11;
    const spots = two ? [{ x: sr.width * .28, y: sr.height * .62 }, { x: sr.width * .72, y: sr.height * .62 }] : [{ x: sr.width / 2, y: sr.height * .62 }];
    const els = spots.map(s => { const el = h('div', { style: `position:absolute;left:${s.x - R}px;top:${s.y - R}px;width:${R * 2}px;height:${R * 2}px;border-radius:50%;border:5px dashed rgba(255,255,255,.7);display:flex;align-items:center;justify-content:center;font-size:${R}px;transition:background .2s` }, '☝️'); stage.append(el); return el; });
    const sky = h('div', { style: 'position:absolute;top:8px;left:0;right:0;height:40%;' }); stage.append(sky);
    const bar = h('div', { style: 'position:absolute;left:10%;right:10%;top:44%;height:16px;border-radius:8px;background:rgba(255,255,255,.2);overflow:hidden' }, h('div', { style: 'height:100%;width:0;background:#ffe27a;transition:width .3s' }));
    stage.append(bar);
    const fill = bar.firstChild;
    const touches = {}; let held = 0, lifts = 0, wasAll = false, alive = true, done = false, flies = 0, fly = null;
    api.onCleanup(() => { alive = false; clearInterval(timer); });
    const local = t => { const r = stage.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; };
    function onT(e) {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (e.type === 'touchend' || e.type === 'touchcancel') delete touches[t.identifier];
        else { const p = local(t); const o = touches[t.identifier]; if (!o) touches[t.identifier] = { x0: p.x, y0: p.y, x: p.x, y: p.y }; else { o.x = p.x; o.y = p.y; } }
      }
    }
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(k => stage.addEventListener(k, onT));
    // 마우스(컴퓨터)용
    let md = null;
    stage.addEventListener('mousedown', e => { const p = local(e); md = { x0: p.x, y0: p.y, x: p.x, y: p.y }; });
    stage.addEventListener('mousemove', e => { if (md) { const p = local(e); md.x = p.x; md.y = p.y; } });
    stage.addEventListener('mouseup', () => { md = null; });
    function covered() {
      const list = Object.keys(touches).map(k => touches[k]); if (md) list.push(md);
      return spots.map(s => list.some(t => Math.hypot(t.x - s.x, t.y - s.y) < R * 1.2));
    }
    function moved() {
      const list = Object.keys(touches).map(k => touches[k]); if (md) list.push(md);
      return list.some(t => Math.hypot(t.x - t.x0, t.y - t.y0) > 40);
    }
    const timer = setInterval(() => {
      if (!alive || done) return;
      const cv = covered(), all = cv.every(Boolean);
      els.forEach((el, i) => { el.style.background = cv[i] ? 'rgba(255,226,122,.35)' : 'transparent'; });
      if (all && moved()) { Object.keys(touches).forEach(k => { const t = touches[k]; t.x0 = t.x; t.y0 = t.y; }); if (md) { md.x0 = md.x; md.y0 = md.y; } toast('꼼짝 말고~ 살짝만 올려요'); lifts++; api.error(); }
      else if (all) {
        held += .5; fill.style.width = Math.min(100, held / need * 100) + '%';
        const want = Math.floor(held / need * 10);
        while (flies < want) { flies++; const f = h('div', { style: `position:absolute;left:${8 + Math.random() * 84}%;top:${Math.random() * 80}%;font-size:34px;opacity:0;transition:opacity 1s` }, '✨'); sky.append(f); setTimeout(() => { f.style.opacity = 1; }, 30); Sfx.star(flies % 5); }
        if (held >= need) finish();
      }
      if (wasAll && !all && !done) { lifts++; api.error(); api.hint('다시 동그라미에 손가락을 올려요', false); }
      if (!wasAll && all) api.hint('좋아요, 그대로 가만히…', false);
      wasAll = all;
      if (distract && !fly && Math.random() < .12) {
        fly = h('div', { style: `position:absolute;left:-60px;top:${10 + Math.random() * 25}%;font-size:44px;transition:left 4s linear` }, rngPick(['🦋', '🐝', '☄️']));
        stage.append(fly); setTimeout(() => { if (fly) fly.style.left = (sr.width + 60) + 'px'; }, 30);
        const f0 = fly; setTimeout(() => { f0.remove(); if (fly === f0) fly = null; }, 4200);
      }
    }, 500);
    function rngPick(a) { return a[Math.floor(Math.random() * a.length)]; }
    async function finish() {
      done = true; Sfx.win(); api.hint('반딧불이가 다 모였어! 정말 고요했어', false);
      await sleep(1500); if (alive) api.finish(lifts === 0 ? 3 : lifts <= 2 ? 2 : 1);
    }
    api.guide(() => (done || wasAll ? null : els[0]));
    api.say(two ? '두 손가락을 동그라미에 하나씩 살짝 올리고, 꼼짝 않고 기다려요.' : '손가락을 동그라미에 살짝 올리고, 꼼짝 않고 기다려요.');
    api.hint(`${need}초 동안 가만히`, false);
  }
});
