'use strict';
/* ════════════════════════════════════════════════════════════════
   site-chrome.js — live-site chrome for every project page:
   "← projects" back pill, "ritos.space" header + circle menu
   (built by js/main.js), and the project reel footer.
   Include once at the end of <body> with css/site-chrome.css.
   Paths are worked out from this script's own URL, so it works
   from projects/v13/*.html and projects/tides-app/ alike.

   data-project="<reel name>" marks the current project in the reel;
   data-header="none" skips the ritos.space pill (Tides has its own).

   TO ADD / REMOVE A PROJECT: edit REEL below AND js/projects-data.js
   (same order) — the reel and the projects list must match.
════════════════════════════════════════════════════════════════ */
(function () {
  var me = document.currentScript;
  var ROOT = me.src.replace(/js\/site-chrome\.js.*$/, '');   // site root URL

  var REEL = [
    { name: 'tides',      url: 'projects/tides.html',          img: 'images/projects/bg/tides.jpg' },
    { name: 'mask',       url: 'projects/v13/mask.html',       img: 'images/projects/mask.png' },
    { name: 'flux stove', url: 'projects/v13/flux-stove.html', img: 'images/projects/Flux.png' },
    { name: 'dragon',     url: 'projects/v13/dragon.html',     img: 'images/projects/Dragon.jpeg' },
    { name: 'train',      url: 'projects/v13/train.html',      img: 'images/projects/lego train.png' },
    { name: 'booth',      url: 'projects/v13/booth.html',      img: 'images/projects/booth.png' },
    { name: 'calculator', url: 'projects/v13/calculator.html', img: 'images/projects/Calculator.png' },
    { name: 'chair',      url: 'projects/v13/chair.html',      img: 'images/projects/Chair.png' },
    { name: 'bus app',    url: 'projects/v13/bus-app.html',    img: 'images/projects/Bus.png' },
    { name: 'timer',      url: 'projects/v13/timer.html',      img: 'images/projects/Timer.png' },
    { name: 'shelf',      url: 'projects/v13/shelf.html',      img: 'images/projects/Organization (shelf).jpeg' },
    { name: 'fashion',    url: 'projects/v13/fashion.html',    img: 'images/projects/Fashion.jpg' }
  ];
  var current = me.dataset.project || '';
  var body = document.body;

  /* back pill (one per page) */
  var back = document.querySelector('.proj-back');
  if (!back) { back = document.createElement('a'); back.className = 'proj-back'; body.insertBefore(back, body.firstChild); }
  back.href = ROOT + 'projects.html';
  back.textContent = '← projects';

  /* blur overlay + circle menu, same markup as the live pages */
  if (!document.getElementById('circleMenu')) {
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="blur-overlay" id="blurOverlay"></div>' +
      '<nav class="circle-menu" id="circleMenu" aria-label="Site navigation">' +
      '<svg class="circle-ring" viewBox="0 0 270 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<path stroke="rgba(255,255,255,0.88)" stroke-width="0.75" fill="none" d="M 170 10  A 130 130 0 0 1 264 119 M 264 151 A 130 130 0 0 1 170 260 M 100 260 A 130 130 0 0 1 6   151 M 6   119 A 130 130 0 0 1 100 10"/></svg>' +
      '<a href="' + ROOT + 'index.html" class="menu-item menu-top">space</a>' +
      '<a href="' + ROOT + 'about.html" class="menu-item menu-bottom">info</a>' +
      '<a href="' + ROOT + 'art.html" class="menu-item menu-right">art</a>' +
      '<a href="' + ROOT + 'projects.html" class="menu-item menu-left">projects</a></nav>';
    while (wrap.firstChild) body.insertBefore(wrap.firstChild, back.nextSibling);
  }

  /* project reel footer */
  var strip = document.createElement('div');
  strip.className = 'proj-strip';
  strip.setAttribute('aria-label', 'Browse projects');
  strip.setAttribute('role', 'navigation');
  var activeEl = null;
  REEL.forEach(function (p) {
    var a = document.createElement('a');
    a.href = ROOT + p.url; a.className = 'proj-strip-item'; a.title = p.name;
    var img = document.createElement('img');
    img.src = ROOT + p.img; img.alt = p.name; img.loading = 'lazy';
    a.appendChild(img); strip.appendChild(a);
    if (p.name === current) { a.classList.add('active'); activeEl = a; }
  });
  body.appendChild(strip);
  if (activeEl) setTimeout(function () {
    strip.scrollLeft = activeEl.offsetLeft - strip.offsetWidth / 2 + activeEl.offsetWidth / 2;
  }, 80);

  /* header + menu behaviour: the live site's own main.js */
  var s = document.createElement('script');
  s.src = ROOT + 'js/main.js';
  if (me.dataset.header === 'none') s.onload = function () {
    var h = document.getElementById('siteHeader'); if (h) h.remove();
  };
  body.appendChild(s);
})();
