/* ================================================================
   projects-filters.js — category buttons under the ritos.space pill
   (desktop and phone). Tapping a category lights up its projects
   and dims the rest; tapping it again (or "all") clears it.
   Any element with data-cats="a b" (dock names, phone list names)
   is matched. Categories come from PROJECT_CATEGORIES.
================================================================ */
(function () {
  'use strict';
  if (typeof PROJECT_CATEGORIES === 'undefined') return;

  var bar = document.createElement('nav');
  bar.className = 'proj-cats';
  bar.setAttribute('aria-label', 'Filter projects by category');

  var current = null;
  var buttons = [];

  PROJECT_CATEGORIES.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'proj-cat';
    b.textContent = c.label;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { set(current === c.key ? null : c.key); });
    b._key = c.key;
    buttons.push(b);
    bar.appendChild(b);
  });
  document.body.appendChild(bar);

  function set(key) {
    current = key;
    document.body.classList.toggle('cat-on', !!key);
    buttons.forEach(function (b) {
      var on = b._key === key;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var els = document.querySelectorAll('[data-cats]');
    for (var i = 0; i < els.length; i++) {
      var cats = els[i].getAttribute('data-cats').split(' ');
      els[i].classList.toggle('cat-match', !!key && cats.indexOf(key) !== -1);
    }
  }

  window.ProjectFilters = { set: set, current: function () { return current; } };
})();
