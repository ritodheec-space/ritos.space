/* ================================================================
   projects-mobile.js — phone-only projects list (max-width 768px)

   White page, ritos.space pill on top, category buttons at the bottom, and the
   12 project names in a FIXED list (like the desktop dock). Only the
   wave moves: a virtual cursor travels down the list and loops back
   to the top, growing each name with the desktop's linear falloff.

   • Idle: the wave glides down the names and wraps last → first.
   • Drag up/down anywhere on the list: moves the wave instead of
     scrolling; after a short pause the idle glide eases back in.
   • The project under the wave cross-fades in behind (only for
     projects in the chosen category, when one is on).
   • Tap a name: a card slides up from the bottom with the picture,
     description, View Project and an X. Swipe/scroll the card up to
     open the project, swipe it down or press X to drop it.
   Reduced motion: the slow idle wave still runs (Rito). Desktop never runs this.
================================================================ */
(function () {
  'use strict';
  if (typeof PROJECTS === 'undefined' || !PROJECTS.length) return;

  var mq      = window.matchMedia('(max-width: 768px)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  var N          = PROJECTS.length;
  var SEC_PER    = 4.2;    /* idle pace: seconds per name (Rito: a lot slower) */
  var RESUME_MS  = 2200;   /* pause after input before idle glide      */
  var EASE_IN_S  = 1.2;    /* idle speed ramps up over this long       */
  var ROW = 48, BASE = 18, MAX = 32, RADIUS = 120;   /* set by layout() */

  /* ── DOM ── */
  var root = document.createElement('div');
  root.className = 'mproj';
  root.innerHTML =
    '<div class="mproj-bg"><div class="mproj-layer"></div><div class="mproj-layer"></div><div class="mproj-veil"></div></div>' +
    '<ol class="mproj-list"></ol>';
  document.body.appendChild(root);

  var layers = root.querySelectorAll('.mproj-layer');
  var list   = root.querySelector('.mproj-list');

  PROJECTS.forEach(function (p) { if (p.img) new Image().src = p.img; });   /* preload */

  var items = [];
  PROJECTS.forEach(function (p) {
    var li = document.createElement('li');
    var a  = document.createElement('a');
    a.href = p.url;
    a.className = 'mproj-item';
    a.textContent = p.name;
    a.setAttribute('data-cats', (p.cats || []).join(' '));
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (moved) return;                  /* that was a drag, not a tap */
      openSheet(p);
    });
    li.appendChild(a);
    list.appendChild(li);
    items.push(a);
  });

  /* ── Layout: fit all names between the buttons and the bottom ── */
  /* category buttons now sit at the bottom: the list fits between
     the ritos.space pill and the buttons (measured, so it follows
     their real height) */
  var TOP_PAD = 72, BOTTOM_PAD = 130;
  function measurePads() {
    var cats = document.querySelector('.proj-cats');
    if (cats && cats.offsetHeight) BOTTOM_PAD = window.innerHeight - cats.getBoundingClientRect().top + 14;
  }
  function layout() {
    measurePads();
    var avail = window.innerHeight - TOP_PAD - BOTTOM_PAD;
    /* tighter list (Rito): rows 24-30px, names 12-13px at rest and
       ~1.75x at the wave's peak; the element is laid out at MAX and
       shrunk with scale(), so rows never reflow */
    ROW    = Math.max(24, Math.min(30, Math.floor(avail / N)));
    BASE   = Math.max(12, Math.round(ROW * 0.44));
    MAX    = Math.round(BASE * 1.75);
    RADIUS = ROW * 2.6;
    list.style.top = (TOP_PAD + Math.max(0, (avail - ROW * N) / 2)) + 'px';
    for (var k = 0; k < items.length; k++) {
      items[k].parentNode.style.height = ROW + 'px';
      items[k].style.fontSize = MAX + 'px';
      items[k]._t = -1;
    }
  }

  /* ── Background cross-fade (two stacked layers) ── */
  var front = 0, shown = -2;
  function inCat(p) {
    var cat = window.ProjectFilters && ProjectFilters.current();
    return !cat || (p.cats || []).indexOf(cat) !== -1;
  }
  function showImage(i) {
    var want = (i >= 0 && PROJECTS[i].img && inCat(PROJECTS[i])) ? i : -1;
    if (want === shown) return;
    shown = want;
    if (want === -1) { layers[0].classList.remove('on'); layers[1].classList.remove('on'); return; }
    var next = layers[1 - front];
    next.style.backgroundImage = 'url("' + PROJECTS[want].img + '")';
    next.classList.add('on');
    layers[front].classList.remove('on');
    front = 1 - front;
  }

  /* ── The wave: cursor position along the list, in px, looping ── */
  var cur = 0;                       /* 0 … N*ROW                        */
  var lastInput = -Infinity, touching = false, speed = 0, moved = false;
  function wrap(v) { var L = N * ROW; return ((v % L) + L) % L; }

  function paint() {
    var L = N * ROW, best = 0, bestD = Infinity;
    for (var k = 0; k < N; k++) {
      var d = Math.abs(k * ROW + ROW / 2 - cur);
      d = Math.min(d, L - d);        /* ring: the wave wraps bottom → top */
      if (d < bestD) { bestD = d; best = k; }
      /* growth shows which name is active, so it stays on even with
         Reduce Motion (it only follows the finger then; no idle glide).
         Squared falloff: the active name clearly biggest, neighbours taper. */
      var t = Math.max(0, 1 - d / RADIUS); t = t * t;
      if (Math.abs(t - items[k]._t) < 0.002) continue;
      items[k]._t = t;
      var size = BASE + (MAX - BASE) * t;
      items[k].style.transform = 'translateZ(0) scale(' + (size / MAX).toFixed(4) + ')';
      items[k].style.color = 'rgba(10,25,70,' + (0.42 + 0.58 * t).toFixed(3) + ')';
    }
    for (var j = 0; j < N; j++) items[j].classList.toggle('hover', j === best);
    if (!sheetOpen) showImage(best);
  }

  /* ── Input: dragging moves the wave, never the list ── */
  function input() { lastInput = performance.now(); speed = 0; }
  var ty = null, ty0 = 0;
  root.addEventListener('touchstart', function (e) {
    if (sheetOpen) return;
    touching = true; moved = false; input();
    ty = ty0 = e.touches[0].clientY;
  }, { passive: true });
  root.addEventListener('touchmove', function (e) {
    if (ty === null) return;
    var y = e.touches[0].clientY;
    cur = wrap(cur + (y - ty) * 0.9);
    ty = y; input();
    if (Math.abs(y - ty0) > 8) moved = true;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  function touchEnd() { touching = false; ty = null; input(); setTimeout(function () { moved = false; }, 60); }
  root.addEventListener('touchend', touchEnd);
  root.addEventListener('touchcancel', touchEnd);
  root.addEventListener('wheel', function (e) {
    if (sheetOpen) return;
    e.preventDefault();
    cur = wrap(cur + e.deltaY * 0.5); input();
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (sheetOpen || !mq.matches) return;
    if (e.key === 'ArrowDown') { cur = wrap(cur + ROW); input(); }
    if (e.key === 'ArrowUp')   { cur = wrap(cur - ROW); input(); }
  });
  /* keyboard focus on a name puts the wave on it */
  items.forEach(function (a, k) {
    a.addEventListener('focus', function () { cur = k * ROW + ROW / 2; input(); });
  });

  /* ── Bottom pop-up card ── */
  var sheet = document.createElement('div');
  sheet.className = 'msheet';
  sheet.setAttribute('aria-hidden', 'true');
  sheet.innerHTML =
    '<div class="msheet-backdrop"></div>' +
    '<div class="msheet-card" role="dialog" aria-modal="true" aria-labelledby="msheetName">' +
      '<div class="msheet-img"></div><div class="msheet-shade"></div>' +
      '<span class="msheet-grip" aria-hidden="true"></span>' +
      '<button type="button" class="msheet-x" aria-label="Close">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
      '</button>' +
      '<div class="msheet-body">' +
        '<h2 class="msheet-name" id="msheetName"></h2>' +
        '<p class="msheet-text"></p>' +
        '<a class="msheet-go" href="#">View Project</a>' +
      '</div>' +
    '</div>';
  document.body.appendChild(sheet);
  var card   = sheet.querySelector('.msheet-card');
  var sImg   = sheet.querySelector('.msheet-img');
  var sName  = sheet.querySelector('.msheet-name');
  var sText  = sheet.querySelector('.msheet-text');
  var sGo    = sheet.querySelector('.msheet-go');
  var sX     = sheet.querySelector('.msheet-x');
  var sheetOpen = false, sheetP = null, lastFocus = null;

  function openSheet(p) {
    sheetP = p;
    sImg.style.backgroundImage = p.img ? 'url("' + p.img + '")' : '';
    sName.textContent = p.name;
    sText.textContent = p.desc || '';
    sGo.href = p.url;
    card.style.transform = '';
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    sheetOpen = true;
    lastFocus = document.activeElement;
    setTimeout(function () { sX.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet() {
    if (!sheetOpen) return;
    sheetOpen = false;
    card.style.transform = '';
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    input();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function goProject() {
    if (!sheetP) return;
    var url = sheetP.url;
    /* same open transition as the desktop list (js/page-transitions.js) */
    if (window.ProjectTransition) { window.ProjectTransition.open(url); return; }
    sheet.classList.add('leaving');
    card.style.transform = 'translateY(-100%)';
    setTimeout(function () { window.location.href = url; }, reduced.matches ? 0 : 260);
  }
  sGo.addEventListener('click', function (e) {
    if (!window.ProjectTransition || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    goProject();
  });
  sX.addEventListener('click', closeSheet);
  sheet.querySelector('.msheet-backdrop').addEventListener('click', closeSheet);
  window.addEventListener('keydown', function (e) { if (sheetOpen && e.key === 'Escape') closeSheet(); });
  window.addEventListener('pageshow', function () {   /* back button from a project */
    sheet.classList.remove('leaving'); closeSheet();
  });

  /* swipe the card: up opens the project, down closes it */
  var y0 = null, dy = 0;
  card.addEventListener('touchstart', function (e) {
    if (e.target.closest('.msheet-x')) return;
    y0 = e.touches[0].clientY; dy = 0; card.classList.add('drag');
  }, { passive: true });
  card.addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    dy = e.touches[0].clientY - y0;
    var shown = dy > 0 ? dy : dy * 0.45;            /* resist upward */
    card.style.transform = 'translateY(' + shown.toFixed(1) + 'px)';
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  function endDrag() {
    if (y0 === null) return;
    y0 = null; card.classList.remove('drag');
    if (dy < -70) goProject();
    else if (dy > 90) closeSheet();
    else card.style.transform = '';
  }
  card.addEventListener('touchend', endDrag);
  card.addEventListener('touchcancel', endDrag);
  var wheelAcc = 0, wheelT = 0;
  card.addEventListener('wheel', function (e) {
    e.preventDefault();
    var now = performance.now();
    if (now - wheelT > 300) wheelAcc = 0;
    wheelT = now; wheelAcc += e.deltaY;
    if (wheelAcc > 80) { wheelAcc = -1e9; goProject(); }
    else if (wheelAcc < -80) { wheelAcc = 0; closeSheet(); }
  }, { passive: false });

  /* ── Frame loop ── */
  var prev = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (mq.matches) {
      /* runs even with Reduce Motion on (Rito asked for the idle wave on his phone; it is slow and gentle) */
      var idle = !touching && !sheetOpen && now - lastInput > RESUME_MS;
      if (idle) {
        var target = ROW / SEC_PER;                       /* px per second */
        speed += (target - speed) * Math.min(1, dt / EASE_IN_S * 3);
        cur = wrap(cur + speed * dt);
      }
      paint();
    }
    requestAnimationFrame(frame);
  }

  function start() { layout(); cur = ROW / 2; paint(); }
  if (mq.matches) start();
  (mq.addEventListener ? mq.addEventListener('change', function (e) { if (e.matches) start(); })
                       : mq.addListener(function (e) { if (e.matches) start(); }));
  window.addEventListener('resize', function () { if (mq.matches) { layout(); paint(); } });

  requestAnimationFrame(frame);
})();
