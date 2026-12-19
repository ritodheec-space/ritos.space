'use strict';

/* ════════════════════════════════════════════════════════════════
   page-transitions.js — projects list → project page (projects.html)

   Opening a project: the description paragraph on the left drifts
   off to the right while the project (its picture) slides in from
   the left edge, then the project page loads (site-chrome.js
   finishes the slide on the other side).

   Coming back from a project's "← projects" button: the project
   page blurs away (site-chrome.js) and this page clears in from a
   blur.

   Respects prefers-reduced-motion (instant navigation).
════════════════════════════════════════════════════════════════ */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var OPEN_MS = 650;

  var css = document.createElement('style');
  css.textContent = [
    '.pt-panel{position:fixed;inset:0;z-index:200;background:#fff center/cover no-repeat;',
    'transform:translateX(-100%);transition:transform ' + OPEN_MS + 'ms cubic-bezier(0.7,0,0.2,1);',
    'box-shadow:24px 0 60px rgba(0,0,0,0.18);pointer-events:all}',
    '.pt-panel.in{transform:translateX(0)}',
    '.pt-drift{transition:transform ' + OPEN_MS + 'ms cubic-bezier(0.5,0,0.2,1),opacity ' + (OPEN_MS - 150) + 'ms ease !important;',
    'transform:translateX(38vw) !important;opacity:0 !important}',
    'html.pt-from-blur body{animation:ptUnblur 0.6s ease both}',
    '@keyframes ptUnblur{from{filter:blur(28px);opacity:0}to{filter:blur(0);opacity:1}}',
  ].join('');
  document.head.appendChild(css);

  function projectFor(url) {
    if (typeof PROJECTS === 'undefined') return null;
    for (var i = 0; i < PROJECTS.length; i++) {
      var a = document.createElement('a');
      a.href = PROJECTS[i].url;
      if (a.href === url) return PROJECTS[i];
    }
    return null;
  }

  var busy = false;
  function open(url) {
    if (busy) return;
    if (reduced.matches) { window.location.href = url; return; }
    busy = true;
    var p = projectFor(url);

    /* paragraph(s) on the left drift away to the right */
    document.querySelectorAll('#projDesc, .msheet-card').forEach(function (el) {
      el.classList.add('pt-drift');
    });

    var panel = document.createElement('div');
    panel.className = 'pt-panel';
    if (p && p.img) panel.style.backgroundImage = 'url("' + p.img + '")';
    document.body.appendChild(panel);
    void panel.offsetWidth;
    panel.classList.add('in');

    try { sessionStorage.setItem('pt', 'open'); } catch (e) {}
    setTimeout(function () { window.location.href = url; }, OPEN_MS);
  }

  window.ProjectTransition = { open: open };

  /* Desktop list: intercept plain clicks on project names. */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a.proj-dock-item');
    if (!a) return;
    e.preventDefault();
    open(a.href);
  });

  /* Arriving back from a project page: clear in from the blur. */
  try {
    if (sessionStorage.getItem('pt') === 'back') {
      sessionStorage.removeItem('pt');
      if (!reduced.matches) {
        document.documentElement.classList.add('pt-from-blur');
        setTimeout(function () { document.documentElement.classList.remove('pt-from-blur'); }, 700);
      }
    }
  } catch (e) {}

  /* Browser back/forward cache: undo a half-finished transition. */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    busy = false;
    document.querySelectorAll('.pt-panel').forEach(function (el) { el.remove(); });
    document.querySelectorAll('.pt-drift').forEach(function (el) { el.classList.remove('pt-drift'); });
  });
})();
