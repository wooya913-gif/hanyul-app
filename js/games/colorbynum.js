/* 숫자 색칠: 숫자와 같은 색만 칠하기 (주의집중, 규칙 지키기) */
registerGame({
  id: 'color', name: '숫자 색칠', icon: '🎨', levels: PICS.length, tag: '집중',
  desc: '칸에 적힌 숫자와 같은 번호의 색만 칠해요. 다른 색은 안 칠해져요!',
  bg: '#fffaf0',
  start(api) {
    const pic = PICS[api.level - 1];
    const stage = api.stage;
    stage.style.display = 'flex'; stage.style.flexDirection = 'column';
    const area = h('div', { style: 'flex:1;position:relative;min-height:0' });
    const pal = h('div', { class: 'palette', style: 'min-height:88px' });
    stage.append(area, pal);
    const { c, ctx, w, h: H } = makeCanvas(area);
    c.style.position = 'absolute'; c.style.left = '0'; c.style.top = '0';
    const cs = Math.floor(Math.min((w - 20) / pic.w, (H - 20) / pic.h));
    const ox = Math.floor((w - cs * pic.w) / 2), oy = Math.floor((H - cs * pic.h) / 2);
    const filled = pic.rows.map(r => r.split('').map(ch => ch === '.'));
    const need = {}; pic.rows.forEach(r => r.split('').forEach(ch => { if (ch !== '.') need[ch] = (need[ch] || 0) + 1; }));
    const keys = Object.keys(need).sort();
    let cur = keys[0];
    let total = Object.values(need).reduce((a, b) => a + b, 0), done = 0;
    const flash = new Set();

    function cell(r, col) {
      const ch = pic.rows[r][col], x = ox + col * cs, y = oy + r * cs;
      if (ch === '.') { ctx.fillStyle = '#f6efe0'; ctx.fillRect(x, y, cs, cs); }
      else if (filled[r][col]) { ctx.fillStyle = pic.pal[ch]; ctx.fillRect(x, y, cs, cs); }
      else {
        ctx.fillStyle = (ch === cur) ? '#fff9d6' : '#ffffff'; ctx.fillRect(x, y, cs, cs);
        ctx.fillStyle = ch === cur ? '#333' : '#9a96a8';
        ctx.font = `bold ${Math.floor(cs * .45)}px -apple-system,sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ch, x + cs / 2, y + cs / 2 + 1);
      }
      ctx.strokeStyle = flash.has(r * 100 + col) ? '#ff4d4d' : 'rgba(0,0,0,.12)';
      ctx.lineWidth = flash.has(r * 100 + col) ? 3 : 1;
      ctx.strokeRect(x + .5, y + .5, cs - 1, cs - 1);
    }
    function drawAll() { ctx.clearRect(0, 0, w, H); for (let r = 0; r < pic.h; r++) for (let col = 0; col < pic.w; col++) cell(r, col); }

    const sw = {};
    keys.forEach(k => {
      const b = h('button', { class: 'swatch', style: `background:${pic.pal[k]}` }, k);
      b.addEventListener('pointerdown', () => { cur = k; Sfx.tap(); upd(); drawAll(); api.say(`${k}번 색`); });
      sw[k] = b; pal.append(b);
    });
    function upd() { keys.forEach(k => { sw[k].classList.toggle('sel', k === cur); sw[k].classList.toggle('done', need[k] === 0); }); }
    upd(); drawAll();
    api.hint(`${josa(pic.name,'을/를')} 그려요. 숫자와 같은 색만 칠해요!`);

    let down = false, wrongThisStroke = new Set(), lastTone = 0;
    function at(e) {
      const p = canvasPoint(c, e);
      const col = Math.floor((p.x - ox) / cs), r = Math.floor((p.y - oy) / cs);
      if (r < 0 || col < 0 || r >= pic.h || col >= pic.w) return;
      const ch = pic.rows[r][col];
      if (ch === '.' || filled[r][col]) return;
      if (ch === cur) {
        filled[r][col] = true; need[ch]--; done++; cell(r, col);
        const now = Date.now(); if (now - lastTone > 90) { Sfx.tone(500 + done * 4, .06, 'triangle', .08); lastTone = now; }
        if (need[ch] === 0) {
          upd(); Sfx.good();
          const nk = keys.find(k => need[k] > 0);
          if (nk) { cur = nk; upd(); drawAll(); api.hint(`잘했어! 이제 ${nk}번 색을 칠해요`); }
        }
        if (done === total) complete();
      } else if (!wrongThisStroke.has(r * 100 + col)) {
        wrongThisStroke.add(r * 100 + col); api.error(); Sfx.soft();
        const id = r * 100 + col; flash.add(id); cell(r, col);
        setTimeout(() => { flash.delete(id); cell(r, col); }, 450);
        if (wrongThisStroke.size === 1) toast(`여기는 ${ch}번 색이야`);
      }
    }
    c.addEventListener('pointerdown', e => { down = true; wrongThisStroke = new Set(); at(e); });
    c.addEventListener('pointermove', e => { if (down) at(e); });
    const up = () => { down = false; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);

    let ended = false;
    async function complete() {
      if (ended) return; ended = true;
      drawAll();
      api.hint(`${pic.emoji} ${pic.name} 완성!`);
      Sfx.win(); await sleep(1300);
      const e = Play.errors;
      api.finish(e <= 2 ? 3 : e <= 6 ? 2 : 1);
    }
  }
});
