'use strict';
/* ════════════════════════════════════════════════════════════════
   cable-tree.js — the "more about me" tree on about.html.
   Boxes and gravity cables laid out in the ritos.space tools app.
   Data: window.ABOUT_GRAPH (js/about-graph-data.js, written by the
   tool's "save to local site" button — edit the tree there).

   Visitors can drag boxes around (cables follow); they can't add or
   remove anything. Click a box: a link goes straight to its page,
   a box with a note (text and/or picture) expands to show it.
════════════════════════════════════════════════════════════════ */
(function () {
  var G = window.ABOUT_GRAPH;
  var host = document.getElementById('aboutTree');
  if (!G || !host || !G.nodes || !G.nodes.length) return;

  var P = Object.assign({
    gravity: 50, lengthMode: 'relative', slack: 1.12, length: 260, stiff: 0.9, iter: 14,
    bend: 0.08, damping: 0.975, segments: 20, wind: 0, gust: 0.8, turb: 0.35,
    thickness: 1.2, plugs: true, color: '#111111', useColor: false
  }, G.params || {});
  var INK = P.useColor ? P.color : '#111111';

  host.classList.add('cable-tree');
  host.innerHTML = '<canvas class="ct-cables" aria-hidden="true"></canvas><div class="ct-world"></div>';
  host.setAttribute('aria-label', 'more about me');
  var cvs = host.querySelector('.ct-cables'), ctx = cvs.getContext('2d');
  /* fit() sets the canvas size from the pane's height after growing it */
  var world = host.querySelector('.ct-world');

  function low(s) { return s ? String(s).toLowerCase() : ''; }
  function safeHref(h) { return /^(https?:|mailto:)/i.test(h) || /^[\w./#-]+$/.test(h) ? h : ''; }

  /* ── Boxes ── */
  var nodes = G.nodes.map(function (d) {
    var n = { id: d.id, x: +d.x || 0, y: +d.y || 0, d: d, open: false };
    var href = d.href ? safeHref(d.href) : '';
    var noteText = low(d.text || d.note || '');
    n.href = href;
    n.photos = d.id === 'photography' && window.PHOTOS && window.PHOTOS.length > 0;
    n.hasNote = !href && !n.photos && (!!noteText || !!d.image);
    var el = document.createElement(href ? 'a' : 'div');
    el.className = 'ct-node' + (d.kind === 'item' ? ' ct-item' : '') + (n.hasNote ? ' ct-has-note' : '') + (href ? ' ct-link' : '') + (n.photos ? ' ct-photos-btn' : '');
    if (href) {
      el.href = href;
      if (/^https?:/i.test(href) && !/ritos\.space/i.test(href)) { el.target = '_blank'; el.rel = 'noopener'; }
    } else {
      el.setAttribute('role', 'button');
      if (n.hasNote || n.photos) el.tabIndex = 0;
      if (n.hasNote) el.setAttribute('aria-expanded', 'false');
    }
    el.draggable = false;
    var row = document.createElement('span');
    row.className = 'ct-row';
    var lab = document.createElement('span');
    lab.textContent = low(d.label);
    row.appendChild(lab);
    el.appendChild(row);
    if (n.hasNote) {
      var note = document.createElement('span');
      note.className = 'ct-note';
      if (d.image) {
        var im = document.createElement('img');
        im.alt = low(d.imageAlt || d.label); im.loading = 'lazy'; im.src = d.image;
        im.addEventListener('load', function () { measure(n); });
        note.appendChild(im);
      }
      if (noteText) { var p = document.createElement('span'); p.className = 'ct-note-text'; p.textContent = noteText; note.appendChild(p); }
      el.appendChild(note);
    }
    world.appendChild(el);
    n.el = el;
    return n;
  });
  var byId = {};
  nodes.forEach(function (n) { byId[n.id] = n; });
  var links = (G.links || []).filter(function (l) { return byId[l.a] && byId[l.b]; });

  /* Box size: h0 = closed height (the label row). Boxes hang from their
     label row, so an opened note grows downward. */
  function measure(n) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; if (!n.open) n.h0 = n.h; if (n.sx !== undefined) place(n); }
  /* Positions are scaled to fit the pane; the boxes themselves shrink
     less (view.k) so the words stay readable. Everything below works in
     screen pixels: sx/sy = box centre on screen, W/H0/Hc = scaled sizes. */
  var VSPREAD = 1.5;   // vertical spacing stretch: the pane grows taller (page scrolls) instead of crowding
  var view = { x: 0, y: 0, s: 1, sy: 1, k: 1 };
  function place(n) {
    n.sx = view.x + n.x * view.s; n.sy = view.y + n.y * view.sy;
    n.W = n.w * view.k; n.H0 = n.h0 * view.k; n.Hc = n.h * view.k;
    n.el.style.left = n.sx + 'px'; n.el.style.top = (n.sy - n.H0 / 2) + 'px';
    n.el.style.transform = 'translateX(-50%) scale(' + view.k + ')';
  }
  nodes.forEach(function (n) { measure(n); });

  /* ── Fit the layout into the pane ── */
  function fit() {
    var W = host.clientWidth;
    if (!W) return;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    nodes.forEach(function (n) {
      x0 = Math.min(x0, n.x - n.w / 2); x1 = Math.max(x1, n.x + n.w / 2);
      y0 = Math.min(y0, n.y - n.h0 / 2); y1 = Math.max(y1, n.y + n.h0 / 2);
    });
    var padX = 40, padTop = 90, padBot = 60;
    view.s = Math.min(1.15, (W - padX * 2) / Math.max(1, x1 - x0));
    view.sy = view.s * VSPREAD;
    view.k = Math.min(1, Math.max(view.s, 0.8));
    var need = padTop + padBot + (y1 - y0) * view.sy;
    var H = Math.max(window.innerHeight, Math.ceil(need));
    host.style.height = H + 'px';
    view.x = (W - (x1 - x0) * view.s) / 2 - x0 * view.s;
    view.y = padTop + (H - need) / 2 - y0 * view.sy;
    nodes.forEach(place);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
  }

  /* ── Cables (verlet rope, same maths as the tool) ── */
  var ropes = links.map(function (l) { return { l: l, r: null }; });
  function anchors(l) {
    var A = byId[l.a], B = byId[l.b];
    var dx = B.sx - A.sx, dy = B.sy - A.sy;
    var gx = Math.abs(dx) - (A.W + B.W) / 2, gy = Math.abs(dy) - (A.H0 + B.H0) / 2;
    if (gx > 0 || gx >= gy) {
      var s = dx >= 0 ? 1 : -1;
      return [A.sx + s * A.W / 2, A.sy, B.sx - s * B.W / 2, B.sy];
    }
    if (dy >= 0) return [A.sx, A.sy - A.H0 / 2 + A.Hc, B.sx, B.sy - B.H0 / 2];
    return [A.sx, A.sy - A.H0 / 2, B.sx, B.sy - B.H0 / 2 + B.Hc];
  }
  function makeRope(a) {
    var n = P.segments, r = { n: n, x: new Float32Array(n + 1), y: new Float32Array(n + 1), px: new Float32Array(n + 1), py: new Float32Array(n + 1), ph: Math.random() * 6.28 };
    for (var i = 0; i <= n; i++) { var t = i / n; r.x[i] = r.px[i] = a[0] + (a[2] - a[0]) * t; r.y[i] = r.py[i] = a[1] + (a[3] - a[1]) * t; }
    return r;
  }
  var simT = 0;
  function stepRope(r, ax, ay, bx, by, dt) {
    var n = r.n, dist = Math.max(1, Math.hypot(bx - ax, by - ay));
    var seg = (P.lengthMode === 'fixed' ? P.length : dist * P.slack) / n, dd = dt * dt, damp = Math.pow(P.damping, dt * 60), i;
    for (i = 1; i < n; i++) {
      var w = P.wind ? P.wind * (0.65 + 0.35 * Math.sin(simT * P.gust + r.ph)) * (1 + P.turb * Math.sin(simT * 3.3 + i * 0.6 + r.ph * 3)) : 0;
      var vx = (r.x[i] - r.px[i]) * damp, vy = (r.y[i] - r.py[i]) * damp;
      r.px[i] = r.x[i]; r.py[i] = r.y[i];
      r.x[i] += vx + w * dd; r.y[i] += vy + P.gravity * dd;
    }
    r.x[0] = r.px[0] = ax; r.y[0] = r.py[0] = ay; r.x[n] = r.px[n] = bx; r.y[n] = r.py[n] = by;
    for (var it = 0; it < P.iter; it++) {
      for (i = 0; i < n; i++) {
        var dx = r.x[i + 1] - r.x[i], dy = r.y[i + 1] - r.y[i], d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
        var f = (d - seg) / d * P.stiff, wi = i === 0 ? 0 : 1, wj = i + 1 === n ? 0 : 1, s = wi + wj;
        if (!s) continue;
        r.x[i] += dx * f * wi / s; r.y[i] += dy * f * wi / s; r.x[i + 1] -= dx * f * wj / s; r.y[i + 1] -= dy * f * wj / s;
      }
      for (i = 0; P.bend > 0 && i < n - 1; i++) {
        var ex = r.x[i + 2] - r.x[i], ey = r.y[i + 2] - r.y[i], e = Math.sqrt(ex * ex + ey * ey) || 1e-6;
        if (e >= 2 * seg) continue;
        var g = (e - 2 * seg) / e * P.bend * 0.5, wa = i === 0 ? 0 : 1, wb = i + 2 === n ? 0 : 1, sb = wa + wb;
        if (!sb) continue;
        r.x[i] += ex * g * wa / sb; r.y[i] += ey * g * wa / sb; r.x[i + 2] -= ex * g * wb / sb; r.y[i + 2] -= ey * g * wb / sb;
      }
    }
  }
  function draw() {
    var dpr = cvs.width / Math.max(1, host.clientWidth);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = P.thickness; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var rad = Math.max(2, P.thickness * 1.7);
    ropes.forEach(function (o) {
      var r = o.r; if (!r) return;
      ctx.beginPath(); ctx.moveTo(r.x[0], r.y[0]);
      for (var i = 1; i < r.n; i++) ctx.quadraticCurveTo(r.x[i], r.y[i], (r.x[i] + r.x[i + 1]) / 2, (r.y[i] + r.y[i + 1]) / 2);
      ctx.lineTo(r.x[r.n], r.y[r.n]); ctx.stroke();
      if (P.plugs) { ctx.beginPath(); ctx.arc(r.x[0], r.y[0], rad, 0, 6.2832); ctx.arc(r.x[r.n], r.y[r.n], rad, 0, 6.2832); ctx.fill(); }
    });
  }
  var last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!host.clientWidth) return;   // hidden (phones)
    var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; acc += dt;
    var steps = 0, h = 1 / 60;
    while (acc >= h && steps < 4) {
      simT += h;
      ropes.forEach(function (o) { var a = anchors(o.l); if (!o.r) o.r = makeRope(a); stepRope(o.r, a[0], a[1], a[2], a[3], h); });
      acc -= h; steps++;
    }
    if (steps === 4) acc = 0;
    draw();
  }

  /* ── Drag to move, click to open ── */
  var drag = null;
  host.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.ct-node'); if (!el || e.button > 0) return;
    var n = nodes.filter(function (m) { return m.el === el; })[0];
    drag = { n: n, sx: e.clientX, sy: e.clientY, x: n.x, y: n.y, moved: false, id: e.pointerId };
    e.preventDefault();
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = (e.clientX - drag.sx) / view.s, dy = (e.clientY - drag.sy) / view.sy;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
    if (!drag.moved) { drag.moved = true; drag.n.el.classList.add('ct-dragging'); host.classList.add('ct-grabbing'); }
    drag.n.x = drag.x + dx; drag.n.y = drag.y + dy; place(drag.n);
  });
  window.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    d.n.el.classList.remove('ct-dragging'); host.classList.remove('ct-grabbing');
    if (d.moved) { d.n.justDragged = true; setTimeout(function () { d.n.justDragged = false; }, 0); return; }
    activate(d.n);
  });
  window.addEventListener('pointercancel', function () { if (drag) { drag.n.el.classList.remove('ct-dragging'); drag = null; } });
  host.addEventListener('click', function (e) {
    var el = e.target.closest('.ct-node'); if (!el) return;
    if (el.tagName === 'A') e.preventDefault();   // links open from activate(), not a drag's click
  });
  host.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var n = nodes.filter(function (m) { return m.el === e.target; })[0];
    if (n && (n.hasNote || n.photos)) { e.preventDefault(); activate(n); }
  });
  function activate(n) {
    if (n.photos) { openPhotos(); return; }
    if (n.href) {
      if (n.el.target === '_blank') window.open(n.href, '_blank', 'noopener');
      else window.location.href = n.href;
      return;
    }
    if (!n.hasNote) return;
    var opening = !n.open;
    nodes.forEach(function (m) { if (m.open && m !== n) setOpen(m, false); });
    setOpen(n, opening);
  }
  function setOpen(n, on) {
    n.open = on;
    n.el.classList.toggle('ct-open', on);
    n.el.setAttribute('aria-expanded', on ? 'true' : 'false');
    measure(n);
    n.el.style.zIndex = on ? 5 : '';
  }

  /* ── Photography: a panel of square photos (js/photography-data.js),
     9 per row, scrolls; × goes back to the cables. Click a photo to
     see it large in the page's photo lightbox. ── */
  var panel = null;
  function sizePanel() {
    if (!panel) return;
    var r = host.getBoundingClientRect();
    panel.style.left = Math.max(0, r.left) + 'px';
  }
  function openPhotos() {
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'ct-photos';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'photography');
      panel.innerHTML = '<button class="ct-photos-close" type="button" aria-label="close photos">\u00d7</button><div class="ct-photos-grid"></div>';
      var grid = panel.querySelector('.ct-photos-grid');
      window.PHOTOS.forEach(function (name) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ct-photo';
        var im = new Image();
        im.loading = 'lazy'; im.decoding = 'async'; im.alt = '';
        im.src = 'images/photography/' + name;
        b.appendChild(im);
        b.addEventListener('click', function () { openLightbox(im.src); });
        grid.appendChild(b);
      });
      panel.querySelector('.ct-photos-close').addEventListener('click', closePhotos);
      document.body.appendChild(panel);
    }
    sizePanel();
    panel.classList.add('is-open');
    document.documentElement.classList.add('ct-photos-open');
    panel.querySelector('.ct-photos-close').focus();
  }
  function closePhotos() {
    if (!panel) return;
    panel.classList.remove('is-open');
    document.documentElement.classList.remove('ct-photos-open');
  }
  var lb = document.getElementById('photoLightbox'), lbImg = document.getElementById('photoLightboxImg');
  function openLightbox(src) {
    if (!lb || !lbImg) { window.open(src, '_blank', 'noopener'); return; }
    lbImg.src = src;
    lb.classList.add('active');
    lb.setAttribute('aria-hidden', 'false');
  }
  function closeLightbox() { if (lb) { lb.classList.remove('active'); lb.setAttribute('aria-hidden', 'true'); } }
  if (lb) {
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.id === 'photoLightboxClose') closeLightbox(); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (lb && lb.classList.contains('active')) closeLightbox();
    else closePhotos();
  });
  window.addEventListener('resize', sizePanel);

  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 80); });
  window.addEventListener('load', function () { nodes.forEach(function (n) { if (!n.open) measure(n); place(n); }); fit(); });
  fit();
  requestAnimationFrame(frame);
})();
