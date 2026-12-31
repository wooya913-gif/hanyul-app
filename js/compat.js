/* 오래된 아이패드(iOS 10~12 사파리) 호환
   - 포인터 이벤트가 없으면 터치 이벤트를 pointerdown/move/up으로 바꿔서 보내줌
   - 터치를 시작한 요소가 끝날 때까지 이벤트를 받음(포인터 캡처와 같은 동작)
   - 놀이 화면에서는 손가락으로 끌어도 화면이 밀리지 않게 막음 */
(function () {
  'use strict';
  function insidePlay(el) {
    while (el && el !== document) {
      if (el.id === 'play' || el.id === 'reward') return true;
      el = el.parentNode;
    }
    return false;
  }
  // 놀이 화면 스크롤/튕김 막기 (touch-action:none 대신)
  document.addEventListener('touchmove', function (e) { if (insidePlay(e.target)) e.preventDefault(); }, { passive: false });

  if (window.PointerEvent) return;
  var targets = {};
  function fire(type, target, t) {
    if (!target) return;
    var ev = document.createEvent('Event');
    ev.initEvent(type, true, true);
    ev.clientX = t.clientX; ev.clientY = t.clientY; ev.pageX = t.pageX; ev.pageY = t.pageY;
    ev.pointerId = t.identifier; ev.pointerType = 'touch'; ev.isPrimary = true; ev.button = 0;
    target.dispatchEvent(ev);
  }
  function each(e, fn) { for (var i = 0; i < e.changedTouches.length; i++) fn(e.changedTouches[i]); }
  document.addEventListener('touchstart', function (e) {
    each(e, function (t) { var tg = t.target.nodeType === 1 ? t.target : t.target.parentNode; targets[t.identifier] = tg; fire('pointerdown', tg, t); });
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    each(e, function (t) { fire('pointermove', targets[t.identifier], t); });
  }, { passive: true });
  function end(type) {
    return function (e) { each(e, function (t) { fire(type, targets[t.identifier], t); delete targets[t.identifier]; }); };
  }
  document.addEventListener('touchend', end('pointerup'), { passive: true });
  document.addEventListener('touchcancel', end('pointercancel'), { passive: true });
  // 마우스(컴퓨터에서 열 때)
  var mdown = null;
  document.addEventListener('mousedown', function (e) { if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; if (Date.now() - lastTouch < 800) return; mdown = e.target; fire('pointerdown', mdown, { clientX: e.clientX, clientY: e.clientY, pageX: e.pageX, pageY: e.pageY, identifier: 1 }); });
  document.addEventListener('mousemove', function (e) { if (mdown) fire('pointermove', mdown, { clientX: e.clientX, clientY: e.clientY, pageX: e.pageX, pageY: e.pageY, identifier: 1 }); });
  document.addEventListener('mouseup', function (e) { if (mdown) { fire('pointerup', mdown, { clientX: e.clientX, clientY: e.clientY, pageX: e.pageX, pageY: e.pageY, identifier: 1 }); mdown = null; } });
  var lastTouch = 0;
  document.addEventListener('touchend', function () { lastTouch = Date.now(); }, { passive: true });
})();
