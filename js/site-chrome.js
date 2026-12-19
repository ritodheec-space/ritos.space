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

   The reel is built from js/projects-data.js (the projects page
   list), so it always shows the same projects in the same order.
════════════════════════════════════════════════════════════════ */
(function () {
  var me = document.currentScript;
  var ROOT = me.src.replace(/js\/site-chrome\.js.*$/, '');   // site root URL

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

  /* project reel footer — built from the projects page list */
  function buildReel() {
    if (typeof PROJECTS === 'undefined') return;
    var strip = document.createElement('div');
    strip.className = 'proj-strip';
    strip.setAttribute('aria-label', 'Browse projects');
    strip.setAttribute('role', 'navigation');
    var activeEl = null;
    PROJECTS.forEach(function (p) {
      var a = document.createElement('a');
      a.href = ROOT + p.url; a.className = 'proj-strip-item'; a.title = p.name;
      var img = document.createElement('img');
      img.src = ROOT + (p.thumb || p.img); img.alt = p.name; img.loading = 'lazy';
      a.appendChild(img); strip.appendChild(a);
      if (p.name === current) { a.classList.add('active'); activeEl = a; }
    });
    body.appendChild(strip);
    if (activeEl) setTimeout(function () {
      strip.scrollLeft = activeEl.offsetLeft - strip.offsetWidth / 2 + activeEl.offsetWidth / 2;
    }, 80);
  }
  if (typeof PROJECTS !== 'undefined') buildReel();
  else {
    var d = document.createElement('script');
    d.src = ROOT + 'js/projects-data.js';
    d.onload = buildReel;
    body.appendChild(d);
  }

  /* header + menu behaviour: the live site's own main.js */
  var s = document.createElement('script');
  s.src = ROOT + 'js/main.js';
  if (me.dataset.header === 'none') s.onload = function () {
    var h = document.getElementById('siteHeader'); if (h) h.remove();
  };
  body.appendChild(s);
  /* ── Page transitions (pairs with js/page-transitions.js on
     projects.html). Arriving from the list: the page finishes
     sliding in from the left. "← projects": the page blurs away
     to nothing, then the list clears in from the blur. ── */
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ptCss = document.createElement('style');
  ptCss.textContent =
    'html.pt-enter body{animation:ptSlideIn 0.55s cubic-bezier(0.2,0.7,0.2,1) both}' +
    '@keyframes ptSlideIn{from{transform:translateX(-14vw);opacity:0}to{transform:none;opacity:1}}' +
    'html.pt-leave body{transition:filter 0.75s ease-in,opacity 0.75s ease-in;filter:blur(48px);opacity:0;pointer-events:none}';
  document.head.appendChild(ptCss);
  try {
    if (sessionStorage.getItem('pt') === 'open') {
      sessionStorage.removeItem('pt');
      if (!reducedMotion) {
        document.documentElement.classList.add('pt-enter');
        setTimeout(function () { document.documentElement.classList.remove('pt-enter'); }, 650);
      }
    }
  } catch (e) {}
  back.addEventListener('click', function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reducedMotion) return;
    e.preventDefault();
    var url = back.href;
    try { sessionStorage.setItem('pt', 'back'); } catch (err) {}
    document.documentElement.classList.add('pt-leave');
    setTimeout(function () { window.location.href = url; }, 760);
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) document.documentElement.classList.remove('pt-leave', 'pt-enter');
  });
})();
