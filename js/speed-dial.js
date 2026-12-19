'use strict';

/* ════════════════════════════════════════════════════════════════
   speed-dial.js — landing-video speed dial (index.html)

   The landing video starts very slow (START_RATE). A small tick
   "scroll wheel" at the top of the page lets the visitor change
   the speed themselves: drag it sideways, flick it, scroll over
   it, or use the arrow keys when it's focused. Ticks only (Rito asked for no
   pill and no number); screen readers get the speed via aria.

   Wheel/touch events on the dial don't reach main.js, so using
   the dial never opens the circle menu.
════════════════════════════════════════════════════════════════ */
(function () {
  var video = document.querySelector('.video-wrapper video');
  if (!video) return;

  var MIN = 0.1, MAX = 1, STEP = 0.05, START_RATE = 0.15;   // capped at normal speed
  /* Feel per device. Desktop: heavy (Rito wanted friction).
     Phone: no weight, longer track, very fast — one swipe covers
     about three quarters of the range. */
  var DESK  = { tick: 12, drag: 0.45, wheel: 0.2, friction: 0.84, vcap: 0.9, flick: 0.35, flickDamp: 0.6 };
  var PHONE = { tick: 15, drag: 1.0,  wheel: 0.5, friction: 0.88, vcap: 6,   flick: 0.2,  flickDamp: 1 };
  var phoneMQ = window.matchMedia('(max-width: 768px)');
  var P = phoneMQ.matches ? PHONE : DESK;
  var steps = Math.round((MAX - MIN) / STEP);

  /* ── Styles (kept here so the dial is one drop-in file) ── */
  var css = document.createElement('style');
  css.textContent = [
    '.speed-dial{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:15;',
    'width:220px;height:34px;background:none;border:none;color:#fff;',
    /* ticks only (no pill, no number); a soft shadow keeps them
       visible over light parts of the video or the white page */
    'filter:drop-shadow(0 0 1.5px rgba(0,0,0,0.45));',
    '-webkit-mask-image:linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent);',
    'mask-image:linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent);',
    'touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;overflow:hidden;outline:none;',
    'transition:background .2s ease}',
    '.speed-dial:focus-visible{outline:1px dashed rgba(255,255,255,0.7);outline-offset:4px}',
    '.speed-dial.dragging{cursor:grabbing}',
    '.speed-dial-ticks{position:absolute;left:50%;bottom:7px;height:12px;will-change:transform}',
    '.speed-dial-ticks i{position:absolute;bottom:0;width:1px;height:6px;background:rgba(255,255,255,0.55)}',
    '.speed-dial-ticks i.major{height:11px;background:rgba(255,255,255,0.9)}',
    '.speed-dial-center{position:absolute;left:50%;bottom:5px;width:1.5px;height:16px;margin-left:-0.75px;',
    'background:#fff;border-radius:1px}',
    /* phones: a longer track sitting right under the video (top set in JS) */
    '@media (max-width:768px){.speed-dial{top:auto;width:72vw;height:26px;filter:none;z-index:9}',
    '.speed-dial-ticks{bottom:5px}.speed-dial-ticks i{height:4px}.speed-dial-ticks i.major{height:8px}.speed-dial-center{height:12px;bottom:4px}',
    /* the middle of a phone screen is the white page, so dark ticks there */
    '.speed-dial-ticks i{background:rgba(17,17,17,0.35)}.speed-dial-ticks i.major{background:rgba(17,17,17,0.75)}',
    '.speed-dial-center{background:#111}}',
  ].join('');
  document.head.appendChild(css);

  /* ── Markup ── */
  var dial = document.createElement('div');
  dial.className = 'speed-dial';
  dial.tabIndex = 0;
  dial.setAttribute('role', 'slider');
  dial.setAttribute('aria-label', 'Video speed');
  dial.setAttribute('aria-valuemin', String(MIN));
  dial.setAttribute('aria-valuemax', String(MAX));

  var ticks = document.createElement('div');
  ticks.className = 'speed-dial-ticks';
  for (var k = 0; k <= steps; k++) {
    var t = document.createElement('i');
    var rate = MIN + k * STEP;
    if (Math.abs((rate * 4) - Math.round(rate * 4)) < 1e-6) t.className = 'major'; // every 0.25×
    ticks.appendChild(t);
  }
  function layoutTicks() {
    for (var k2 = 0; k2 < ticks.children.length; k2++) ticks.children[k2].style.left = (k2 * P.tick) + 'px';
  }
  layoutTicks();
  var center = document.createElement('div');
  center.className = 'speed-dial-center';
  dial.appendChild(ticks);
  dial.appendChild(center);
  document.body.appendChild(dial);

  /* ── State: `pos` is the dial position in ticks (fractional
     while dragging/flicking); the rate snaps to the nearest step. ── */
  var pos = (START_RATE - MIN) / STEP;
  var velocity = 0, raf = null;

  function clampPos(p) { return Math.max(0, Math.min(steps, p)); }

  function render() {
    ticks.style.transform = 'translateX(' + (-pos * P.tick) + 'px)';
    var rate = Math.round((MIN + Math.round(pos) * STEP) * 100) / 100;
    dial.setAttribute('aria-valuenow', String(rate));
    dial.setAttribute('aria-valuetext', rate + ' times speed');
    applyRate(rate);
  }

  /* Apply the speed WHILE the dial moves. iOS Safari stalls the
     video if playbackRate is changed on every touchmove, so changes
     are applied at most every ~90ms (plus a trailing update), and
     the video is nudged to keep playing if a rate change paused it. */
  var wantRate = null, lastApply = 0, applyT = null;
  function applyRate(rate) {
    wantRate = rate;
    var now = performance.now();
    if (now - lastApply >= 90) flushRate();
    else if (!applyT) applyT = setTimeout(flushRate, 90 - (now - lastApply));
  }
  function flushRate() {
    clearTimeout(applyT); applyT = null;
    lastApply = performance.now();
    if (wantRate == null || Math.abs(video.playbackRate - wantRate) < 1e-6) return;
    try { video.playbackRate = wantRate; video.defaultPlaybackRate = wantRate; } catch (e) { /* unsupported rate */ }
    if (video.paused && video.autoplay !== false) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
  }

  function setPos(p) { pos = clampPos(p); render(); }

  function snap() {
    var target = Math.round(pos);
    function step() {
      pos += (target - pos) * 0.3;
      if (Math.abs(target - pos) < 0.01) { pos = target; render(); raf = null; return; }
      render();
      raf = requestAnimationFrame(step);
    }
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(step);
  }

  function coast() {
    function step() {
      velocity *= P.friction;
      setPos(pos + velocity);
      if (Math.abs(velocity) < 0.08 || pos === 0 || pos === steps) { raf = null; snap(); return; }
      raf = requestAnimationFrame(step);
    }
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(step);
  }

  /* Drag (mouse + touch via pointer events): drag left → faster,
     like turning a wheel whose ticks slide under the centre line. */
  var dragging = false, lastX = 0, lastT = 0;
  dial.addEventListener('pointerdown', function (e) {
    dragging = true;
    lastX = e.clientX; lastT = performance.now(); velocity = 0;
    cancelAnimationFrame(raf);
    dial.setPointerCapture(e.pointerId);
    dial.classList.add('dragging');
  });
  dial.addEventListener('pointermove', function (e) { dragMove(e.clientX); });
  function dragMove(x) {
    if (!dragging) return;
    var e = { clientX: x };
    var dx = e.clientX - lastX, now = performance.now();
    var d = -dx * P.drag / P.tick;
    setPos(pos + d);
    velocity = Math.max(-P.vcap, Math.min(P.vcap, d * (16 / Math.max(1, now - lastT))));
    lastX = e.clientX; lastT = now;
  }
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    dial.classList.remove('dragging');
    if (Math.abs(velocity) > P.flick) { velocity *= P.flickDamp; coast(); } else snap();
  }
  dial.addEventListener('pointerup', endDrag);
  dial.addEventListener('pointercancel', endDrag);

  /* Wheel / trackpad over the dial: either axis turns it. */
  dial.addEventListener('wheel', function (e) {
    e.preventDefault();
    e.stopPropagation();
    var d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / P.tick;
    cancelAnimationFrame(raf);
    setPos(pos + d * P.wheel);
    clearTimeout(dial._snapT);
    dial._snapT = setTimeout(snap, 120);
  }, { passive: false });

  /* Phones: swipe side to side ANYWHERE on the screen to turn the
     dial (vertical swipes still open the menu via main.js). The
     axis is locked from the first ~10px of movement, and a
     horizontal swipe is hidden from main.js so it never also
     opens the menu. Touches on the dial itself use its own drag. */
  var tAxis = null, tX0 = 0, tY0 = 0;
  var menuBlur = document.getElementById('blurOverlay');
  function menuOpen() { return !!(menuBlur && menuBlur.classList.contains('active')); }
  window.addEventListener('touchstart', function (e) {
    /* menu open: the dial sits blurred under it and ignores swipes */
    if (!phoneMQ.matches || e.touches.length !== 1 || dial.contains(e.target) || menuOpen()) { tAxis = 'skip'; return; }
    tAxis = null; tX0 = e.touches[0].clientX; tY0 = e.touches[0].clientY;
  }, { capture: true, passive: true });
  window.addEventListener('touchmove', function (e) {
    if (tAxis === 'skip' || !phoneMQ.matches) return;
    var t = e.touches[0], dx = t.clientX - tX0, dy = t.clientY - tY0;
    if (!tAxis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      tAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (tAxis === 'x') {
        dragging = true; lastX = t.clientX; lastT = performance.now(); velocity = 0;
        cancelAnimationFrame(raf);
      }
    }
    if (tAxis === 'x') { e.preventDefault(); dragMove(t.clientX); }
  }, { capture: true, passive: false });
  window.addEventListener('touchend', function (e) {
    if (tAxis === 'x') { e.stopPropagation(); endDrag(); }
    if (e.touches.length === 0) tAxis = null;
  }, { capture: true });

  /* Keep the dial's own touches away from main.js's swipe-to-open-menu. */
  ['touchstart', 'touchmove', 'touchend'].forEach(function (type) {
    dial.addEventListener(type, function (e) { e.stopPropagation(); }, { passive: true });
  });

  dial.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setPos(Math.round(pos) + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setPos(Math.round(pos) - 1); e.preventDefault(); }
  });

  /* Phones: park the dial right where the video ends. */
  var wrapper = document.querySelector('.video-wrapper');
  function placeDial() {
    if (!phoneMQ.matches || !wrapper) { dial.style.top = ''; return; }
    dial.style.top = Math.round(wrapper.getBoundingClientRect().bottom + 4) + 'px';
  }
  function onMode() { P = phoneMQ.matches ? PHONE : DESK; layoutTicks(); placeDial(); render(); }
  if (phoneMQ.addEventListener) phoneMQ.addEventListener('change', onMode);
  window.addEventListener('resize', placeDial);
  video.addEventListener('loadedmetadata', placeDial);
  video.addEventListener('resize', placeDial);
  placeDial();

  /* Some browsers reset the rate when the source (re)loads. */
  video.addEventListener('loadedmetadata', render);
  video.addEventListener('play', render);
  render();
})();
