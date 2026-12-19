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
  var phoneMQ = window.matchMedia('(max-width: 768px)');

  var css = document.createElement('style');
  css.textContent = [
    '.pt-panel{position:fixed;inset:0;z-index:200;background:#fff center/cover no-repeat;',
    'transform:translateX(-100%);transition:transform ' + OPEN_MS + 'ms cubic-bezier(0.7,0,0.2,1);',
    'box-shadow:24px 0 60px rgba(0,0,0,0.18);pointer-events:all}',
    '.pt-panel.in{transform:translateX(0)}',
    /* phones: the page rises from the bottom, same way the card came up */
    '.pt-panel.up{transform:translateY(100%);box-shadow:0 -20px 50px rgba(0,0,0,0.18);border-radius:16px 16px 0 0;overflow:hidden}',
    '.pt-panel.up.in{transform:translateY(0);border-radius:0}',
    '.pt-panel iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;pointer-events:none;opacity:0;transition:opacity .2s ease}',
    '.pt-panel iframe.ready{opacity:1}',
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

    var phone = phoneMQ.matches;

    /* desktop: the paragraph drifts away to the right (on phones the
       card stays put and the page rises over it) */
    if (!phone) document.querySelectorAll('#projDesc').forEach(function (el) { el.classList.add('pt-drift'); });

    /* The real project page (its presentation) slides in, loaded in a
       frame first: from the left on desktop, from the bottom on phones.
       The picture only shows if the page is slow to load. Then we go
       to that same page, so the hand-off looks seamless. */
    var panel = document.createElement('div');
    panel.className = 'pt-panel' + (phone ? ' up' : '');
    if (p && p.img) panel.style.backgroundImage = 'url("' + p.img + '")';
    var fr = document.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true');
    fr.tabIndex = -1;
    panel.appendChild(fr);
    document.body.appendChild(panel);

    var started = false;
    function go() {
      if (started) return; started = true;
      fr.classList.add('ready');
      void panel.offsetWidth;
      panel.classList.add('in');
      setTimeout(function () { window.location.href = url; }, OPEN_MS);
    }
    fr.addEventListener('load', go);
    setTimeout(go, 900);              /* slow page: slide anyway */
    fr.src = url;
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
