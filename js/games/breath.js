/* 숨쉬기 놀이: 마음이 바쁠 때 천천히 숨쉬기 (정서 조절, 잠들기 전에도 좋아요) */
(function () {
  const THEMES = [
    { name: '꽃 냄새, 촛불 후~', inE: '🌸', outE: '🕯️', inT: '꽃 냄새를 코로 맡아요', outT: '촛불을 후~ 불어요', color: '#ffd6e5' },
    { name: '풍선 불기', inE: '🎈', outE: '🎈', inT: '코로 숨을 들이마셔요', outT: '풍선에 후~ 바람을 넣어요', color: '#ffe2c2', grow: 'out' },
    { name: '반짝 별님', inE: '⭐', outE: '⭐', inT: '별이 커져요, 숨을 들이마셔요', outT: '별이 작아져요, 후~', color: '#2a3566', dark: true },
    { name: '느린 거북이', inE: '🐢', outE: '🐢', inT: '거북이처럼 천천히 들이마셔요', outT: '천천히 내쉬어요', color: '#dff3d6' },
    { name: '달님 잘 자요', inE: '🌙', outE: '🌙', inT: '숨을 들이마셔요', outT: '후~ 몸이 말랑말랑해져요', color: '#1d2b53', dark: true },
    { name: '물방울', inE: '💧', outE: '💧', inT: '코로 들이마셔요', outT: '후~ 비눗방울을 불어요', color: '#dff1ff', grow: 'out' },
  ];
  registerGame({
    id: 'breath', name: '숨쉬기 놀이', icon: '🕯️', levels: THEMES.length, tag: '마음',
    desc: '화나거나 마음이 바쁠 때, 잠자기 전에. 그림을 따라 천천히 숨을 쉬어요.',
    bg: '#fff4f8',
    start(api) {
      const th = THEMES[api.level - 1];
      const stage = api.stage; stage.style.background = th.color;
      const col = h('div', { class: 'center-col', style: th.dark ? 'color:#fff' : '' });
      const circle = h('div', { style: `width:220px;height:220px;border-radius:50%;background:${th.dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.7)'};display:flex;align-items:center;justify-content:center;font-size:110px;transform:scale(.6);transition:transform 4s ease-in-out` }, th.inE);
      const txt = h('div', { style: 'font-size:28px;font-weight:800;margin-top:40px;min-height:40px' }, '');
      const cnt = h('div', { style: 'font-size:46px;font-weight:900;opacity:.6;min-height:56px' }, '');
      const start = h('button', { class: 'big-btn', style: 'margin-top:20px' }, '시작하기');
      col.append(circle, txt, cnt, start); stage.append(col);
      api.hint(th.name, false);
      api.say(`${th.name}. 준비되면 시작하기를 눌러요.`);
      let alive = true; api.onCleanup(() => { alive = false; });
      const CYCLES = 4;
      start.addEventListener('click', async () => {
        start.remove();
        for (let c = 0; c < CYCLES && alive; c++) {
          // 들이쉬기 4초
          circle.textContent = th.inE; txt.textContent = th.inT; Voice.say(th.inT);
          circle.style.transitionDuration = '4s';
          circle.style.transform = th.grow === 'out' ? 'scale(.6)' : 'scale(1.15)';
          for (let s = 1; s <= 4 && alive; s++) { cnt.textContent = s; await sleep(1000); }
          if (!alive) return;
          txt.textContent = '잠깐 멈춰요'; cnt.textContent = '✋'; await sleep(1000); if (!alive) return;
          // 내쉬기 5초
          circle.textContent = th.outE; txt.textContent = th.outT; Voice.say(th.outT);
          circle.style.transitionDuration = '5s';
          circle.style.transform = th.grow === 'out' ? 'scale(1.2)' : 'scale(.6)';
          for (let s = 5; s >= 1 && alive; s--) { cnt.textContent = s; await sleep(1000); }
          if (!alive) return;
          if (th.outE === '🕯️' && c === CYCLES - 1) { circle.textContent = '💨'; Sfx.blow(); }
          api.hint(`${th.name}  ${c + 1} / ${CYCLES}`, false);
        }
        if (!alive) return;
        txt.textContent = '마음이 편안해졌어요'; cnt.textContent = '😌';
        Voice.say('잘했어. 마음이 편안해졌지?');
        await sleep(2200); if (alive) api.finish(3);
      });
    }
  });
})();
