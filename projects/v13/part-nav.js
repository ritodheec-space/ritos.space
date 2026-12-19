/* part-nav.js — quick-jump bubbles for a project page.
   Look: the same white-glass pill as the "ritos.space" header and the
   "← projects" button (css/site-chrome.css). Motion: once you scroll past the
   contents slide the bubbles spring out of the middle, under the header, like
   the Tides nav. Labels are the deck's own words.
   Each page sets window.PART_NAV = [{id,label,short}, ...] before loading this
   file and marks the target sections id="part-N". If the names don't fit the
   screen, the short labels (Part 1, Part 2 ...) are shown instead, then just
   the numbers. */
(function () {
  var PARTS = window.PART_NAV || [
    { id: 'part-1', label: 'Empathize + Define',     short: 'Part 1' },
    { id: 'part-2', label: 'Ideation + Prototyping', short: 'Part 2' },
    { id: 'part-3', label: 'Mock-ups',               short: 'Part 3' },
    { id: 'part-4', label: 'Demo',                   short: 'Part 4' }
  ];
  var css =
    '.pnav{--sp:cubic-bezier(.3,1.35,.45,1);position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:6;pointer-events:none;max-width:calc(100vw - 16px)}' +
    '.pnav .pr{display:flex;gap:8px;justify-content:center;width:max-content}' +
    /* same pill as .site-header / .proj-back */
    '.pnav a{position:relative;display:block;box-sizing:border-box;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;font-size:14px;font-weight:300;letter-spacing:1.5px;line-height:normal;color:#111;text-decoration:none;white-space:nowrap;' +
      'background:rgba(255,255,255,.65);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(0,0,0,.08);border-radius:999px;padding:7px 22px;' +
      'opacity:0;visibility:hidden;pointer-events:none;transform:translateX(var(--dx,0)) scale(.3);transition:opacity .3s,transform .85s var(--sp),visibility .85s,background .2s}' +
    '.pnav a:hover{opacity:1}.pnav a.on{background:rgba(255,255,255,.92);border-color:rgba(0,0,0,.22)}' +
    '.pnav .s,.pnav .n{display:none}.pnav.compact .l{display:none}.pnav.compact .s{display:inline}' +
    '.pnav.tiny .l,.pnav.tiny .s{display:none}.pnav.tiny .n{display:inline}.pnav.tiny a{padding-left:0;padding-right:0;width:34px;text-align:center;letter-spacing:0}' +
    '.pnav.scroll{overflow-x:auto;scrollbar-width:none;pointer-events:auto;padding:2px 8px}.pnav.scroll::-webkit-scrollbar{display:none}.pnav.scroll .pr{justify-content:flex-start;width:max-content}' +
    'body.pnav-on .pnav a{opacity:.9;visibility:visible;pointer-events:auto;transform:none}' +
    'body.pnav-on .pnav a:hover,body.pnav-on .pnav a.on{opacity:1}' +
    '@media(max-width:768px){.pnav{top:58px}.pnav .pr{gap:6px}.pnav a{font-size:13px;padding:6px 14px;letter-spacing:1px}}' +
    '@media(prefers-reduced-motion:reduce){.pnav a{transition:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var nav = document.createElement('nav');
  nav.className = 'pnav'; nav.setAttribute('aria-label', 'Jump to part');
  var row = document.createElement('div'); row.className = 'pr'; nav.appendChild(row);
  var links = [], secs = [];
  PARTS.forEach(function (p) {
    var sec = document.getElementById(p.id); if (!sec) return;
    var a = document.createElement('a');
    a.href = '#' + p.id; a.title = p.label;
    a.innerHTML = '<span class="l"></span><span class="s"></span><span class="n"></span>';
    a.querySelector('.n').textContent = p.short.replace(/^\D+/, '');
    a.querySelector('.l').textContent = p.label; a.querySelector('.s').textContent = p.short;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (window.v13lenis) window.v13lenis.scrollTo(sec, { duration: 1.2 });
      else sec.scrollIntoView({ behavior: 'smooth' });
    });
    row.appendChild(a); links.push(a); secs.push(sec);
  });
  if (!links.length) return;
  document.body.appendChild(nav);

  /* each bubble starts gathered at the middle (--dx) and springs to its place */
  function layout() {
    /* full names if they fit, else "Part N", else just the numbers (scrolls if still too wide) */
    var room = window.innerWidth - 16, modes = ['', 'compact', 'tiny'];
    nav.classList.remove('compact', 'tiny', 'scroll');
    for (var m = 0; m < modes.length; m++) {
      if (modes[m]) nav.classList.add(modes[m]);
      if (row.scrollWidth <= room) break;
      if (modes[m]) nav.classList.remove(modes[m]);
    }
    if (m === modes.length) nav.classList.add('tiny', 'scroll');
    var mid = row.offsetWidth / 2;
    links.forEach(function (a, i) {
      a.style.setProperty('--dx', (mid - (a.offsetLeft + a.offsetWidth / 2)) + 'px');
      a.style.transitionDelay = document.body.classList.contains('pnav-on') ? (i * 0.04) + 's' : '0s';
    });
  }
  var first = secs[0], wasOn = null;
  function tick() {
    var on = first.getBoundingClientRect().top < window.innerHeight * 0.35;
    if (on !== wasOn) { document.body.classList.toggle('pnav-on', on); wasOn = on; layout(); }
    var cur = -1;
    secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < window.innerHeight * 0.4) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
  }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', layout);
  layout(); tick();
})();
