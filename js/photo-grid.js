'use strict';

/* ════════════════════════════════════════════════════════════════
   photo-grid.js — cursor-revealed, pannable photo canvas for the
   "photography" leaf node on about.html.

   Clicking "photography" lays a tight, justified grid of empty
   tiles — each sized to its own photo's real aspect ratio, so
   nothing gets cropped or stretched, and each used only once —
   underneath the tree pane. Moving the cursor (or one finger, on
   touch) "paints" a trail that reveals the photo under each tile
   it passes near. A two-finger drag (a trackpad swipe, or two
   fingers on touch) pans the canvas to uncover more of it. Once
   every tile has been revealed, a small prompt appears at the
   cursor and fades a moment later — the photos themselves stay
   revealed. The rest of the tree stays exactly as it was (open
   branches stay open, nothing ever moves) the whole time; photos
   are free to land behind the tree's text — a text-shadow keeps
   the labels legible over whatever ends up underneath them. The
   canvas is built wider than the tree pane in both directions, so
   a two-finger drag/swipe can pan it either way. Clicking a revealed
   photo opens it full-size over a blurred backdrop; its own close
   button returns to the grid with the tree untouched. Clicking
   "photography" again fades every revealed tile — and the grid
   itself — back out.
════════════════════════════════════════════════════════════════ */
(function () {
  var treeEl      = document.getElementById('aboutTree');
  var gridEl      = document.getElementById('photoGrid');
  var canvasEl    = document.getElementById('photoCanvas');
  var photoBtn    = document.getElementById('node-photography');
  var endHintEl   = document.getElementById('photoEndHint');
  var lightboxEl  = document.getElementById('photoLightbox');
  var lightboxImg = document.getElementById('photoLightboxImg');
  var lightboxClose = document.getElementById('photoLightboxClose');
  if (!treeEl || !gridEl || !canvasEl || !photoBtn || typeof PHOTOS === 'undefined') return;

  var GAP        = 4;    // px between tiles
  var ROW_HEIGHT = 100;  // px target row height before justifying
  var SMALL_ROW = 64;         // px row height on desktop (photos kept small)
  var SMALL_ROW_MOBILE = 46;  // px row height on phones
  var seenPhotos = {};        // photo index -> revealed at least once (photos repeat)
  var MAX_ROW_SCALE = 1.5;  // caps how far a sparse row (e.g. one lone portrait photo) can be stretched to fill the width
  var RADIUS     = 55;   // px — how far from the cursor a tile reveals
  var END_HINT_MS = 1800;
  var CANVAS_WIDTH_MULT = 1.15;  // canvas is built this much wider than the pane, so there's room to pan sideways
  var CANVAS_HEIGHT_MULT = 1.15; // ...and about this much taller than the window, so there's room to pan up/down
  var CLICK_DELAY = 280;        // ms to wait for a second click before treating the first as final
  var NEXT_HINT_STREAK = 2;     // single-click toggles (open, then close) before nudging toward the double-click

  var ratioCache    = {};  // filename -> natural width/height ratio
  var tiles         = [];
  var active        = false;
  var revealedCount = 0;
  var endShown      = false;
  var endHintTimer  = null;
  var clickTimer    = null;
  var singleClickStreak = 0;

  var panX = 0, panY = 0, minPanX = 0, minPanY = 0, maxPanX = 0, maxPanY = 0;
  var lastTouchMid = null;

  /* A small disclosure arrow next to "photography", flipping to
     show the toggle can be closed again, plus a hint (shown after
     a few single-click toggles) pointing at the double-click that
     jumps to the next branch instead — added once, independent of
     whether any photos exist yet. */
  var nextHintEl;
  (function addArrowAndHint() {
    var arrow = document.createElement('span');
    arrow.className = 'photo-arrow';
    arrow.textContent = '▸';
    photoBtn.appendChild(arrow);

    nextHintEl = document.createElement('span');
    nextHintEl.className = 'photo-next-hint';
    nextHintEl.textContent = 'double-click to go to the next branch';
    photoBtn.appendChild(nextHintEl);
  })();

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function loadRatio(name) {
    if (ratioCache[name]) return Promise.resolve(ratioCache[name]);
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        ratioCache[name] = (img.naturalWidth / img.naturalHeight) || 1;
        resolve(ratioCache[name]);
      };
      img.onerror = function () {
        ratioCache[name] = 1;
        resolve(1);
      };
      img.src = 'images/photography/' + name;
    });
  }

  /* Packs one row's worth of tiles from the front of `queue`
     (indices into `ratios`), justified to fill containerWidth
     exactly (every tile in the row scaled by the same factor, so
     none of their aspect ratios change). Returns the row and how
     many queue entries it consumed. */
  function packRow(queue, ratios, containerWidth, rowH) {
    var row = [];
    var rowWidth = 0;
    var consumed = 0;

    for (var k = 0; k < queue.length; k++) {
      var w = rowH * ratios[queue[k]];
      if (row.length && rowWidth + GAP + w > containerWidth) break;
      row.push({ photoIndex: queue[k], w: w });
      rowWidth += w + GAP;
      consumed++;
    }

    /* Capped so a narrow (portrait) photo left alone in a row —
       nothing else fit beside it — doesn't get stretched to fill
       the full row width all by itself and balloon to many times
       every other tile's size. A capped row just falls short of
       the full width instead, which is the better trade-off. */
    var scale = (containerWidth - GAP * (row.length - 1)) /
                row.reduce(function (s, it) { return s + it.w; }, 0);
    scale = Math.min(scale, MAX_ROW_SCALE);
    row.forEach(function (it) { it.w *= scale; });
    return { items: row, height: rowH * scale, consumed: consumed };
  }

  function applyPan() {
    canvasEl.style.transform = 'translate(' + panX + 'px, ' + panY + 'px)';
  }

  function panBy(dx, dy) {
    panX = clamp(panX + dx, minPanX, maxPanX);
    panY = clamp(panY + dy, minPanY, maxPanY);
    applyPan();
  }

  function openLightbox(src) {
    lightboxImg.src = src;
    lightboxEl.classList.add('active');
  }

  function closeLightbox() {
    lightboxEl.classList.remove('active');
  }

  function buildGrid() {
    revealedCount = 0;
    seenPhotos = {};
    endShown = false;
    clearTimeout(endHintTimer);
    endHintEl.classList.remove('show');

    if (!PHOTOS.length) return;

    Promise.all(PHOTOS.map(loadRatio)).then(function (ratios) {
      var rect = treeEl.getBoundingClientRect();

      canvasEl.innerHTML = '';
      tiles = [];

      function placeTile(photoIndex, x, y, w, h) {
        var div = document.createElement('div');
        div.className = 'photo-tile';

        var src = 'images/photography/' + PHOTOS[photoIndex];
        var img = document.createElement('img');
        img.src     = src;
        img.loading = 'lazy';
        img.alt     = '';
        div.appendChild(img);

        div.style.left   = x + 'px';
        div.style.top    = y + 'px';
        div.style.width  = w + 'px';
        div.style.height = h + 'px';
        div.addEventListener('click', function () {
          if (div.classList.contains('revealed')) openLightbox(src);
        });
        canvasEl.appendChild(div);

        tiles.push({ el: div, photoIndex: photoIndex, revealed: false, cx: x + w / 2, cy: y + h / 2 });
      }

      /* Every photo, once, in order — streamed row by row, each
         justified to fill the canvas's (wider-than-the-pane)
         width. Tiles are free to land under the tree's text; a
         text-shadow (see about.css) keeps the labels legible over
         whatever ends up underneath them. */
      /* Size the canvas so it overflows the pane in BOTH
         directions (CANVAS_WIDTH_MULT wider, CANVAS_HEIGHT_MULT
         taller) — the row height grows to fill that area with the
         photos there are, so there's always room to pan up, down,
         left and right and no blank strip below the last row. */
      var viewH   = Math.max(rect.height, window.innerHeight);
      var canvasW = rect.width * CANVAS_WIDTH_MULT;
      var targetH = viewH * CANVAS_HEIGHT_MULT;
      /* Every photo exactly once (no repeats), and small (Rito):
         fixed small rows, packed into a compact cluster shaped like
         the pane and centred in it. The cluster doesn't fill the
         screen; it only pans where it's bigger than the pane. */
      var ratioSum = ratios.reduce(function (a, r) { return a + r; }, 0) || 1;
      var rowH = window.innerWidth <= 768 ? SMALL_ROW_MOBILE : SMALL_ROW;
      var rowLen = rowH * ratioSum + GAP * ratios.length;
      canvasW = Math.min(rect.width * 1.15, Math.sqrt(rowLen * (rowH + GAP) * rect.width / Math.max(1, viewH)) * 1.05);
      var queue, y, guard;
      for (var attempt = 0; attempt < 5; attempt++) {
      canvasEl.innerHTML = '';
      tiles = [];
      queue = ratios.map(function (_, idx) { return idx; });
      y = 0;
      guard = 0;

      while (queue.length && guard++ < 2000) {
        var row = packRow(queue, ratios, canvasW, rowH);
        var x = 0;

        row.items.forEach(function (it) {
          placeTile(it.photoIndex, x, y, it.w, row.height);
          x += it.w + GAP;
        });

        queue = queue.slice(row.consumed);
        y += row.height + GAP;
      }
      /* Justified rows can come out a bit short — grow the tiles
         until the photos cover the pane top to bottom. */
      break;
      }

      var canvasH = y;
      canvasEl.style.width  = canvasW + 'px';
      canvasEl.style.height = canvasH + 'px';

      /* pan range: centred & fixed on an axis where the cluster fits,
         otherwise just enough to reach its edges */
      minPanX = Math.min(0, rect.width  - canvasW);
      minPanY = Math.min(0, rect.height - canvasH);
      maxPanX = Math.max(0, (rect.width  - canvasW) / 2);
      maxPanY = Math.max(0, (rect.height - canvasH) / 2);
      if (maxPanX > 0) minPanX = maxPanX;
      if (maxPanY > 0) minPanY = maxPanY;
      panX = (minPanX + maxPanX) / 2;
      panY = (minPanY + maxPanY) / 2;
      applyPan();
    });
  }

  function showEndHint(x, y) {
    endHintEl.style.left = x + 'px';
    endHintEl.style.top  = y + 'px';
    endHintEl.classList.add('show');
    clearTimeout(endHintTimer);
    endHintTimer = setTimeout(function () {
      endHintEl.classList.remove('show');
    }, END_HINT_MS);
  }

  function revealNear(x, y) {
    var rect = gridEl.getBoundingClientRect();
    var lx = x - rect.left - panX;
    var ly = y - rect.top  - panY;
    tiles.forEach(function (t) {
      if (t.revealed) return;
      var dx = t.cx - lx, dy = t.cy - ly;
      if (dx * dx + dy * dy <= RADIUS * RADIUS) {
        t.revealed = true;
        t.el.classList.add('revealed');
        if (!seenPhotos[t.photoIndex]) { seenPhotos[t.photoIndex] = true; revealedCount++; }
      }
    });

    if (!endShown && tiles.length && revealedCount === PHOTOS.length) {
      endShown = true;
      showEndHint(x, y);
    }
  }

  function onMove(e) {
    var p = e.touches ? e.touches[0] : e;
    revealNear(p.clientX, p.clientY);
  }

  /* A trackpad's two-finger swipe reaches the browser as a plain
     wheel event (no modifier key — that's reserved for pinch-
     zoom) — treat it as a pan instead of letting it scroll the
     page. */
  function onWheel(e) {
    e.preventDefault();
    panBy(-e.deltaX, -e.deltaY);
  }

  function touchMid(touches) {
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    };
  }

  function onTouchStart(e) {
    lastTouchMid = e.touches.length === 2 ? touchMid(e.touches) : null;
  }

  function onTouchMove(e) {
    if (e.touches.length >= 2) {
      e.preventDefault();
      var mid = touchMid(e.touches);
      if (lastTouchMid) panBy(mid.x - lastTouchMid.x, mid.y - lastTouchMid.y);
      lastTouchMid = mid;
    } else {
      lastTouchMid = null;
      onMove(e);
    }
  }

  function onTouchEnd(e) {
    lastTouchMid = e.touches.length === 2 ? touchMid(e.touches) : null;
  }

  /* Opening/closing the photo grid never touches tree-node open
     state — the tree stays exactly as it was underneath, and never
     moves: only the canvas is ever transformed. Listeners go on
     treeEl (not gridEl) so a swipe or hover directly over a node
     label — which sits above the grid layer and would otherwise
     swallow the event — still reveals/pans instead of falling
     through to the page's own scroll. */
  function open() {
    buildGrid();
    treeEl.classList.add('photo-active');
    gridEl.classList.add('active');
    active = true;
    treeEl.addEventListener('mousemove', onMove);
    treeEl.addEventListener('wheel', onWheel, { passive: false });
    treeEl.addEventListener('touchstart', onTouchStart, { passive: true });
    treeEl.addEventListener('touchmove', onTouchMove, { passive: false });
    treeEl.addEventListener('touchend', onTouchEnd, { passive: true });
  }

  function close() {
    tiles.forEach(function (t) {
      t.revealed = false;
      t.el.classList.remove('revealed');
    });
    gridEl.classList.remove('active');
    treeEl.classList.remove('photo-active');
    endHintEl.classList.remove('show');
    clearTimeout(endHintTimer);
    active = false;
    treeEl.removeEventListener('mousemove', onMove);
    treeEl.removeEventListener('wheel', onWheel);
    treeEl.removeEventListener('touchstart', onTouchStart);
    treeEl.removeEventListener('touchmove', onTouchMove);
    treeEl.removeEventListener('touchend', onTouchEnd);
  }

  function handleSingleClick() {
    if (active) close(); else open();
    singleClickStreak++;
    /* Nudge toward the double-click once they've seen the photos
       and closed the grid again (opened, viewed, closed — not mid-
       view), rather than on an arbitrary click count. */
    /* (Photography has no child branch any more — magazine moved
       up to personal hobbies — so there's no "next branch" hint.) */
  }

  function handleDoubleClick() {
    singleClickStreak = 0;
    nextHintEl.classList.remove('show');
    /* No child branch under photography now: a double-click just
       toggles the grid like a single click. */
    handleSingleClick();
  }

  /* A real double-click still fires two 'click' events first — defer
     each click's action briefly so a second click arriving within
     that window cancels it and lets 'dblclick' handle it instead. */
  photoBtn.addEventListener('click', function () {
    if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; return; }
    clickTimer = setTimeout(function () {
      clickTimer = null;
      handleSingleClick();
    }, CLICK_DELAY);
  });

  photoBtn.addEventListener('dblclick', function (e) {
    e.preventDefault();
    handleDoubleClick();
  });

  /* Opening any other branch closes the photo grid, since only one
     "deep" thing should be showing at once — about-tree.js fires
     this whenever a node other than photography opens. */
  document.addEventListener('about-tree:opened', function () {
    if (active) close();
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxEl) {
    lightboxEl.addEventListener('click', function (e) {
      if (e.target === lightboxEl) closeLightbox();
    });
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (active) buildGrid();
    }, 150);
  });
})();
