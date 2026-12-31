/* 다른 그림 찾기: 두 그림을 번갈아 보며 다른 곳 찾기 (꼼꼼히 비교하기) */
registerGame({
  id: 'diff', name: '다른 그림 찾기', icon: '👀', levels: 30, tag: '집중',
  desc: '두 그림에서 다른 곳을 찾아 눌러요. 한 곳씩 번갈아 천천히 비교해 봐요.',
  bg: '#f7f7f2',
  start(api) {
    const L = api.level, rng = api.rng;
    const THEMES = [
      { name: '풀밭', bg: '#dff3d0', ground: '#bfe3a6', items: ['🌸', '🌼', '🐞', '🦋', '🐝', '🍄', '🐛', '🌿', '🐌', '🌷', '🍀'] },
      { name: '밤하늘', bg: '#24305e', ground: '#1b2448', items: ['⭐', '🌙', '☁️', '🌠', '☄️', '🌟', '🌍', '✨', '🌕'] },
      { name: '생일 파티', bg: '#ffe7ef', ground: '#ffd3e2', items: ['🎂', '🎈', '🎁', '🕯️', '🍬', '🍰', '🎉', '🍓', '🍭', '🎀'] },
    ];
    const th = THEMES[(L - 1) % 3];
    const count = clamp(7 + Math.floor(L / 2), 7, 20), nd = clamp(2 + Math.floor((L - 1) / 6), 2, 6);
    const { c, ctx, w, h: H } = makeCanvas(api.stage);
    const wide = w >= H, gap = 14;
    const pw = wide ? (w - gap * 3) / 2 : w - gap * 2, ph = wide ? H - gap * 2 : (H - gap * 3) / 2;
    const pans = wide ? [[gap, gap], [gap * 2 + pw, gap]] : [[gap, gap], [gap, gap * 2 + ph]];
    const base = Math.min(pw, ph) * (count > 14 ? .11 : .14);
    const items = []; let guard = 0;
    while (items.length < count && guard++ < 3000) {
      const s = base * (.8 + rng() * .5), x = s * .7 + rng() * (pw - s * 1.4), y = s * .7 + rng() * (ph - s * 1.4);
      if (items.every(o => Math.hypot(o.x - x, o.y - y) > (o.s + s) * .62)) items.push({ e: rng.pick(th.items), x, y, s, flip: false });
    }
    const types = ['gone', 'swap', 'gone', 'swap'];
    if (L >= 10) types.push('flip'); if (L >= 16) types.push('size', 'size');
    const diffs = rng.shuffle(items.map((_, i) => i)).slice(0, nd).map(i => {
      let t = rng.pick(types);
      if (t === 'flip' && ['⭐', '🌟', '✨', '🌕', '🎁', '🍰', '🎀', '🌼', '🌸', '🍀'].includes(items[i].e)) t = 'swap';
      const r = Object.assign({}, items[i]);
      if (t === 'swap') { do { r.e = rng.pick(th.items); } while (r.e === items[i].e); }
      if (t === 'flip') r.flip = true;
      if (t === 'size') r.s = items[i].s * 1.6;
      return { i, t, r, found: false };
    });
    const right = items.map((o, i) => { const d = diffs.find(d => d.i === i); return d ? (d.t === 'gone' ? null : d.r) : o; });
    // 고정 장면은 한 번만 그리기
    const bg = document.createElement('canvas'); bg.width = c.width; bg.height = c.height;
    const b = bg.getContext('2d'); b.setTransform(c.width / w, 0, 0, c.height / H, 0, 0);
    b.fillStyle = '#f7f7f2'; b.fillRect(0, 0, w, H);
    [items, right].forEach((list, pi) => {
      const [px, py] = pans[pi];
      b.save(); b.beginPath(); b.rect(px, py, pw, ph); b.clip();
      b.fillStyle = th.bg; b.fillRect(px, py, pw, ph);
      b.fillStyle = th.ground; b.beginPath(); b.ellipse(px + pw / 2, py + ph * 1.05, pw * .75, ph * .3, 0, 0, Math.PI * 2); b.fill();
      b.textAlign = 'center'; b.textBaseline = 'middle';
      list.forEach(o => { if (!o) return; b.save(); b.translate(px + o.x, py + o.y); if (o.flip) b.scale(-1, 1); b.font = emojiFont(o.s); b.fillText(o.e, 0, 0); b.restore(); });
      b.restore(); b.strokeStyle = '#d8d2bf'; b.lineWidth = 3; b.strokeRect(px, py, pw, ph);
    });
    let missFx = null, found = 0, done = false, wrongTaps = 0;
    function draw() {
      ctx.drawImage(bg, 0, 0, w, H);
      diffs.forEach(d => { if (!d.found) return; const o = items[d.i], rr = Math.max(o.s, d.r.s) * .7; pans.forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px + o.x, py + o.y, rr, 0, Math.PI * 2); ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 5; ctx.stroke(); }); });
      if (missFx) { ctx.font = 'bold 34px sans-serif'; ctx.fillStyle = 'rgba(120,120,140,.7)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', missFx.x, missFx.y); }
    }
    draw();
    api.hint(`다른 곳 ${found} / ${nd}`, false);
    api.say(`두 그림에서 다른 곳이 ${nd}군데 있어. 천천히 비교해서 찾아보자.`);
    c.addEventListener('pointerdown', e => {
      if (done) return; const p = canvasPoint(c, e);
      const pi = pans.findIndex(([px, py]) => p.x >= px && p.y >= py && p.x <= px + pw && p.y <= py + ph);
      if (pi < 0) return;
      const lx = p.x - pans[pi][0], ly = p.y - pans[pi][1];
      const d = diffs.find(d => !d.found && Math.hypot(items[d.i].x - lx, items[d.i].y - ly) < Math.max(items[d.i].s, d.r.s) * .75 + 8);
      if (d) {
        d.found = true; found++; Sfx.good(); draw(); api.hint(`다른 곳 ${found} / ${nd}`, false);
        if (found === nd) end();
      } else {
        wrongTaps++; if (wrongTaps > 1) api.error(); Sfx.soft();
        missFx = p; draw(); setTimeout(() => { missFx = null; draw(); }, 400);
      }
    });
    async function end() {
      done = true; Sfx.win(); api.hint('다른 곳을 모두 찾았어!', false); await sleep(1100);
      const e = Play.errors; api.finish(e <= 1 ? 3 : e <= 4 ? 2 : 1);
    }
  }
});
