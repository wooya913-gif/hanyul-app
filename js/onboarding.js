/* 첫 방문 안내: 5초 안에 "무슨 앱인지, 어떻게 시작하는지" 알 수 있게 3줄 + 한 번에 시작 버튼
   이미 놀던 기기(별 기록이 있음)는 보여주지 않아요. 부모 화면에서 다시 볼 수 있어요. */
'use strict';
const Onboarding = {
  show() {
    const line = (icon, text) => h('div', { class: 'ob-line' }, h('span', { 'aria-hidden': 'true' }, icon), h('span', {}, text));
    const done = () => { Store.data.onboarded = true; Store.save(); };
    Modal.open({
      title: '한율이 놀이터에 온 걸 환영해요',
      body: [
        window.mascot ? h('div', { class: 'ob-mascot' }, mascot(84, 'jump')) : '',
        line('🧺', '몬테소리 놀이로 집중력과 스스로 멈추는 힘을 길러요'),
        line('🔊', '글을 몰라도 괜찮아요. 목소리와 손가락이 알려 줘요'),
        line('⚙️', '부모님 화면은 오른쪽 위 ⚙️를 3초 길게 눌러요')
      ],
      actions: [
        { label: '둘러보기', kind: 'alt', onClick: done },
        { label: '▶ 바로 놀아 보기', kind: '', onClick: () => { done(); Sfx.unlock(); Bgm.start(); setTimeout(runRouteStep, 50); } }
      ],
      focus: 'last',
      onClose: done
    });
  },
  maybe() { if (!Store.data.onboarded) setTimeout(() => this.show(), 300); }
};
