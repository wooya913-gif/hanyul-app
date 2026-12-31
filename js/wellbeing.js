/* 몸과 마음 돌보기: 놀이 시간 재기(하루 제한), 오래 같은 자세면 기지개 알림 */
'use strict';

/* 놀이 시간 재기 (화면이 켜져 있고 놀이 중일 때만) */
setInterval(() => {
  if (Screens.cur === 'play' && !document.hidden) {
    const l = Store.todayLog(); l.sec += 10; Store.save();
    if (limitReached() && Play.game && Play.game.id !== 'breath' && !Play._warned) {
      Play._warned = true; Voice.say('놀이 시간이 다 됐어. 이번 판만 하고 쉬자.'); toast('⏰ 이번 판만 하고 쉬어요', 2500);
    }
  }
}, 10000);

/* 자세 알림: 같은 자세로 계속 놀면(기본 5분) 잠깐 기지개 켜기
   iOS 10 사파리는 카메라로 자세를 볼 수 없어서, 쉬지 않고 이어서 논 시간으로 판단한다.
   2분 넘게 손을 안 대거나 앱을 닫으면 쉰 것으로 보고 처음부터 다시 잰다. */
const Posture = {
  sec: 0, lastTouch: Date.now(), pending: false, showing: false,
  STEPS: [
    ['🙆', '두 팔을 하늘로 쭉 뻗어서 기지개를 켜요'],
    ['🙇', '허리를 펴고 어깨를 빙글빙글 돌려요'],
    ['👀', '멀리 창밖을 보면서 눈을 쉬어요']
  ],
  tick(dt) {
    const min = Store.data.settings.postureMin;
    if (!min || this.showing) return;
    if (document.hidden || Date.now() - this.lastTouch > 120000) { this.sec = 0; this.pending = false; return; }
    this.sec += dt;
    if (this.sec >= min * 60 && !this.pending) this.pending = Date.now();
    // 놀이가 끝나 화면이 바뀔 때 띄우되, 놀이가 길어지면 1분 반 뒤엔 그냥 띄움
    if (this.pending && (Screens.cur !== 'play' || Date.now() - this.pending > 90000)) this.show();
  },
  show() {
    this.showing = true; this.pending = false;
    const ov = $('#posture'); ov.innerHTML = '';
    const pose = h('div', { class: 'pose' }, ''), txt = h('h3', {}, ''), cnt = h('div', { class: 'count' }, '');
    const btn = h('button', { class: 'big-btn', disabled: 'disabled' }, '다 했어요!');
    ov.append(h('p', {}, '오래 같은 자세로 앉아 있었어요'), pose, txt, cnt, btn);
    ov.classList.add('show'); Sfx.star(2);
    Voice.say('잠깐! 오래 같은 자세로 있었어. 우리 같이 몸을 쭉 펴 볼까?');
    let i = 0, left = 15;
    const step = () => { const s = this.STEPS[i % this.STEPS.length]; pose.textContent = s[0]; txt.textContent = s[1]; };
    step();
    const timer = setInterval(() => {
      left--; cnt.textContent = left > 0 ? `${left}초` : '잘했어!';
      if (left > 0 && left % 5 === 0) { i++; step(); Voice.say(this.STEPS[i % this.STEPS.length][1]); }
      if (left <= 0) { clearInterval(timer); btn.removeAttribute('disabled'); Sfx.good(); }
    }, 1000);
    setTimeout(() => Voice.say(this.STEPS[0][1]), 4500);
    btn.addEventListener('click', () => {
      if (btn.hasAttribute('disabled')) return;
      ov.classList.remove('show'); this.showing = false; this.sec = 0; this.lastTouch = Date.now();
      Voice.say('몸이 개운해졌지? 다시 재미있게 놀자!');
    });
  }
};
document.addEventListener('touchstart', () => { Posture.lastTouch = Date.now(); }, true);
document.addEventListener('mousedown', () => { Posture.lastTouch = Date.now(); }, true);
setInterval(() => Posture.tick(5), 5000);

