'use strict';

/* ════════════════════════════════════════════════════════════════
   about-tree.js — growing "about me" node tree on about.html

   Every node in ABOUT_TREE is built once on load. Clicking a node
   with children toggles it open/closed; visible nodes are placed
   in JS as a pixel offset from their parent's current position.
   Desktop fans branches out to the right; mobile drops them down
   (and grows the page so deeper branches scroll into view).

   Node kinds (all optional):
     href   → the node is a link (opens in a new tab), no children
     kind: 'list'    → a compact text list (items: [...]) shown as
                       one block instead of one node per item
     kind: 'story'   → a title that lifts slightly when opened and
                       reveals `text` underneath; its children
                       branch out beside the paragraph
     kind: 'caption' → small grey label above a story's branches
                       (no connector line)
     logo / icon     → a small image (with text-chip fallback)

   Spacing stays condensed: list/story content never widens the
   gap between sibling branches; instead deep branches that would
   overlap (tech stack vs. music) close each other.

   TO ADD A BRANCH: add a { id, label, children: [...] } entry to
   a node's children array below.
════════════════════════════════════════════════════════════════ */
/* TREE-TOOL:START — the ritos.space tools app rewrites everything up to TREE-TOOL:END */
var ABOUT_TREE = {
  id: 'root',
  label: 'more about me',
  children: [
    {
      id: 'skills', label: 'technical skills', children: [
        {
          id: 'certifications', label: 'certifications',
          href: 'https://www.linkedin.com/in/ritodhee/details/certifications/',
          children: [],
        },
        {
          /* From the resume's "Digital" skills + the earlier
             tech-stack list on this page. Each tool is its own small
             branch, packed tight (see ITEM_GAP). */
          id: 'tech-stack', label: 'tech stack', children: [
            'solidworks', 'fusion 360', 'shapr3d', 'keyshot',
            'figma', 'adobe photoshop', 'adobe indesign',
            'procreate', 'python', 'arduino', 'claude', 'codex',
          ].map(function (name) {
            return { id: 'tool-' + name.replace(/\W+/g, '-'), label: name, kind: 'item', children: [] };
          }),
        },
      ],
    },
    {
      id: 'hobbies', label: 'personal hobbies', children: [
        {
          id: 'music', label: 'music', children: [
            {
              id: 'jamtown', label: 'Jamtown', kind: 'story',
              text: 'Jamtown is a live music production and marketing student run organization on campus.',
              children: [
                { id: 'orgs-caption', kind: 'caption', label: 'organizations we\u2019ve worked with', children: [] },
                { id: 'org-amnesty', label: 'amnesty international',
                  logo: 'images/about/orgs/amnesty.png',
                  icon: { text: 'A', bg: '#ffff00', color: '#000' }, children: [] },
                { id: 'org-ewb', label: 'engineers without borders',
                  logo: 'images/about/orgs/ewb.png',
                  icon: { text: 'EWB', bg: '#0067b1', color: '#fff' }, children: [] },
                { id: 'org-prn', label: 'prairie rivers network',
                  logo: 'images/about/orgs/prairie-rivers.png',
                  icon: { text: 'PRN', bg: '#2f6f4f', color: '#fff' }, children: [] },
                { id: 'org-iscu', label: 'immigrant services of champaign-urbana',
                  logo: 'images/about/orgs/iscu.png',
                  icon: { text: 'ISCU', bg: '#7a2e2e', color: '#fff' }, children: [] },
              ],
            },
            {
              id: 'guitar', label: 'guitar', kind: 'story', width: 210,
              text: 'I\u2019ve been playing guitar since I was in sixth grade.',
              children: [],
            },
          ],
        },
        { id: 'photography', label: 'photography', children: [] },
        {
          id: 'magazine', label: 'magazine', children: [
            { id: 'remote-magazine', label: 'remote magazine',
              href: 'https://www.remotemag.shop/',
              note: 'A project I started with two of my friends.', children: [] },
          ],
        },
      ],
    },
  ],
};
/* TREE-TOOL:END */

(function () {
  var tree     = document.getElementById('aboutTree');
  var nodesEl  = document.getElementById('treeNodes');
  var linesSvg = document.getElementById('treeLines');
  var page     = document.querySelector('.about-page');
  if (!tree || !nodesEl || !linesSvg) return;

  /* Pixel spacing per depth (kept tight on purpose — this is the
     condensed look; open branches don't spread their siblings). */
  var LEVEL = {
    1: { gap: 86,  drop: 130, xSpread: 120, rowGap: 50, mobileDrop: 68 },
    2: { gap: 68,  drop: 115, xSpread: 66, rowGap: 44, mobileDrop: 56 },
    3: { gap: 34,  drop: 90,  xSpread: 60, rowGap: 40, mobileDrop: 50 },
  };
  function levelSpec(depth) { return LEVEL[depth] || LEVEL[3]; }

  var ORG_GAP     = 30;
  var ITEM_GAP    = 19;   // px between tech-stack branches (kept tight)   // px between org rows beside the Jamtown paragraph
  var STORY_LIFT  = 8;    // px the Jamtown title rises when opened
  var EDGE        = 16;   // px kept clear of the pane's edges

  /* Branches that would overlap each other if both were open. */
  var EXCLUSIVE = [['tech-stack', 'music', 'photography']];

  var MOBILE_MAX_WIDTH = 768;
  function isMobile() { return window.innerWidth <= MOBILE_MAX_WIDTH; }

  /* ── Build every node up front ── */
  var allNodes = [];

  function makeChip(data) {
    var chip = document.createElement('span');
    chip.className = 'tree-icon-chip';
    function textChip() {
      chip.classList.remove('has-logo');
      chip.innerHTML = '';
      chip.textContent = data.icon ? data.icon.text : '';
      chip.style.background = data.icon ? data.icon.bg : '#eee';
      chip.style.color = data.icon ? data.icon.color : '#111';
    }
    if (data.logo) {
      var img = new Image();
      img.alt = '';
      img.onerror = textChip;
      img.src = data.logo;
      chip.classList.add('has-logo');
      chip.appendChild(img);
    } else {
      textChip();
    }
    return chip;
  }

  function buildNode(data, parent, depth) {
    var kind   = data.kind || (data.href ? 'link' : 'node');
    var isLeaf = data.children.length === 0;
    var el;

    if (kind === 'link') {
      el = document.createElement('a');
      el.href = data.href;
      el.target = '_blank';
      el.rel = 'noopener';
    } else if (kind === 'list' || kind === 'caption') {
      el = document.createElement('div');
    } else {
      el = document.createElement('button');
      el.type = 'button';
    }

    var cls = ['tree-node'];
    if (depth === 0) cls.push('tree-root');
    if (isLeaf && kind === 'node') cls.push('leaf');
    if (kind !== 'node') cls.push('tree-' + kind);
    if (data.logo || data.icon) cls.push('has-icon');
    var alignLeft = kind === 'list' || kind === 'item' || kind === 'story' || kind === 'caption' ||
                    (parent && parent.data.kind === 'story');
    if (alignLeft) cls.push('align-left');
    el.className = cls.join(' ');
    el.id = 'node-' + data.id;

    if (kind === 'list') {
      var ul = document.createElement('ul');
      data.items.forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        ul.appendChild(li);
      });
      el.appendChild(ul);
    } else if (kind === 'story') {
      var title = document.createElement('span');
      title.className = 'story-title';
      title.textContent = data.label;
      var para = document.createElement('span');
      para.className = 'story-text';
      para.textContent = data.text;
      el.appendChild(title);
      el.appendChild(para);
      el.setAttribute('aria-expanded', 'false');
    } else {
      if (data.logo || data.icon) el.appendChild(makeChip(data));
      var labelSpan = document.createElement('span');
      labelSpan.textContent = data.label;
      el.appendChild(labelSpan);
      if (kind === 'link') {
        var arrow = document.createElement('span');
        arrow.className = 'link-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '\u2197';
        el.appendChild(arrow);
      }
      if (data.note) {
        var note = document.createElement('span');
        note.className = 'node-note';
        note.textContent = data.note;
        el.appendChild(note);
        el.classList.add('has-note');
      }
    }

    nodesEl.appendChild(el);

    var rec = { data: data, kind: kind, el: el, parent: parent, depth: depth,
                open: false, childRecs: [], x: 0, y: 0 };
    allNodes.push(rec);
    if (parent) parent.childRecs.push(rec);
    data.children.forEach(function (child) { buildNode(child, rec, depth + 1); });
    return rec;
  }
  buildNode(ABOUT_TREE, null, 0);
  var root = allNodes[0];

  var byId = {};
  allNodes.forEach(function (rec) { byId[rec.data.id] = rec; });

  function isVisible(rec) {
    if (!rec.parent) return true;
    return rec.parent.open && isVisible(rec.parent);
  }

  /* Desktop slot height: closed nodes (and list/story content) take
     one gap; an open plain branch takes the sum of its children. */
  function subtreeHeight(rec) {
    var gap = levelSpec(rec.depth).gap;
    if (!rec.open || !rec.childRecs.length) return gap;
    var first = rec.childRecs[0];
    if (first.kind === 'list' || first.kind === 'story' || first.kind === 'item') return gap;
    var sum = 0;
    rec.childRecs.forEach(function (child) { sum += subtreeHeight(child); });
    return Math.max(sum, gap);
  }

  /* Story geometry relative to its row: the title's own half-height
     sits on the row, lifted a touch when open, paragraph below. */
  function storyBox(rec) {
    var title = rec.el.querySelector('.story-title');
    var para  = rec.el.querySelector('.story-text');
    var titleH = title.offsetHeight || 18;
    var paraH  = rec.open ? para.scrollHeight + 6 : 0;
    var padTop = 8;
    var top    = rec.y - titleH / 2 - padTop - (rec.open ? STORY_LIFT : 0);
    return { top: top, height: padTop + titleH + paraH, titleH: titleH, padTop: padTop };
  }

  /* ── Layout ── */
  var paneW = 0, storyStacked = false;

  function layout() {
    var mobile   = isMobile();
    var treeRect = tree.getBoundingClientRect();
    paneW = treeRect.width;
    var maxBottom = treeRect.height;

    var baseX = mobile ? paneW * 0.5 : paneW * (root.open ? 0.16 : 0.65);
    var rootY = mobile ? (root.open ? 70 : treeRect.height * 0.5) : treeRect.height * 0.5;

    function run(rootX) {
      var extent = { right: -Infinity, bottom: -Infinity };
      root.x = rootX; root.y = rootY;
      place(root, rootX, rootY, true, extent);
      placeChildren(root, extent);
      return extent;
    }

    function place(rec, x, y, visible, extent) {
      rec.x = x; rec.y = y;
      setPos(rec, x, y, visible);
      if (visible && extent) {
        var w = rec.el.offsetWidth, h = rec.el.offsetHeight;
        var right = rec.el.classList.contains('align-left') ? x + w : x + w / 2;
        extent.right  = Math.max(extent.right, right);
        extent.bottom = Math.max(extent.bottom, y + h);
      }
    }

    /* Mobile: the furthest right a block may reach without
       crossing a later sibling's connector (which runs straight
       down that sibling's column). */
    function rightLimit(rec) {
      var lim = paneW - EDGE;
      for (var a = rec; a.parent; a = a.parent) {
        var sibs = a.parent.childRecs, i = sibs.indexOf(a);
        /* Stacked story titles share one rail on the left, so they
           never put a connector to the right of each other. */
        if (sibs.length > 1 && sibs.every(function (c) { return c.kind === 'story'; })) continue;
        for (var j = i + 1; j < sibs.length; j++) lim = Math.min(lim, sibs[j].x - 12);
      }
      return lim;
    }

    function collapse(rec) {
      rec.childRecs.forEach(function (child) {
        place(child, rec.x, rec.y, false);
        collapse(child);
      });
    }

    /* Returns the lowest y used by this subtree (mobile stacking). */
    function placeChildren(rec, extent) {
      var children = rec.childRecs;
      if (!children.length) return rec.y;
      if (!rec.open) { collapse(rec); return rec.y; }

      var lvl = levelSpec(children[0].depth);
      var bottom = rec.y;

      /* Story children: caption + orgs beside (desktop) or under
         (mobile) the paragraph. */
      if (rec.kind === 'story') {
        var box = storyBox(rec);
        var caption = children.filter(function (c) { return c.kind === 'caption'; })[0];
        var orgs = children.filter(function (c) { return c.kind !== 'caption'; });
        if (mobile || storyStacked) {
          var y0 = box.top + box.height + 26;
          var ox = rec.x + 16;
          var lim = mobile ? rightLimit(rec) : paneW - EDGE;
          if (caption) { place(caption, ox, y0, true, extent); y0 += 24; }
          var oy = y0;
          orgs.forEach(function (o) {
            o.el.style.maxWidth = mobile ? Math.max(140, lim - ox) + 'px' : '';
            var h = Math.max(ORG_GAP, o.el.offsetHeight + 6);
            place(o, ox, oy + h / 2 - ORG_GAP / 2, true, extent);
            oy += h;
          });
          bottom = oy;
        } else {
          var paraTop = box.top + box.padTop + box.titleH;
          var cy = rec.open ? paraTop + (box.top + box.height - paraTop) / 2 : rec.y;
          var x  = rec.x + rec.el.offsetWidth + 46;
          var y  = cy - (orgs.length - 1) * ORG_GAP / 2;
          if (caption) place(caption, x, y - 26, true, extent);
          orgs.forEach(function (o, i) { place(o, x, y + i * ORG_GAP, true, extent); });
          bottom = y + orgs.length * ORG_GAP;
        }
        return bottom;
      }

      /* Compact item fan (tech stack): every tool gets its own
         short branch, packed ITEM_GAP apart. */
      if (children[0].kind === 'item') {
        var cnt = children.length;
        if (mobile) {
          var limI = rightLimit(rec);
          var maxW = 0;
          children.forEach(function (c) { maxW = Math.max(maxW, c.el.offsetWidth); });
          var ix = Math.max(EDGE + 14, Math.min(rec.x - 20, limI - maxW));
          var iy = rec.y + 34;
          children.forEach(function (c, k) { place(c, ix, iy + k * ITEM_GAP, true, extent); });
          return iy + (cnt - 1) * ITEM_GAP + 12;
        }
        var ix2 = rec.x + rec.el.offsetWidth / 2 + 40;
        var iy2 = rec.y - (cnt - 1) * ITEM_GAP / 2;
        children.forEach(function (c, k) { place(c, ix2, iy2 + k * ITEM_GAP, true, extent); });
        return rec.y;
      }

      /* Story column (music → jamtown / guitar): titles stacked
         tight beside (desktop) or under (mobile) the parent; an
         open story pushes the ones below it down by its own height. */
      if (children.length > 1 && children.every(function (c) { return c.kind === 'story'; })) {
        var SG = 26;
        var limS = mobile ? rightLimit(rec) : paneW - EDGE;
        var sx;
        if (mobile) {
          var mw = 0;
          children.forEach(function (c) {
            c.el.style.width = Math.max(180, Math.min(c.data.width || 270, limS - EDGE - 14)) + 'px';
            mw = Math.max(mw, c.el.offsetWidth);
          });
          sx = Math.max(EDGE + 14, Math.min(rec.x - 20, limS - mw));
        } else {
          children.forEach(function (c) { c.el.style.width = c.data.width ? c.data.width + 'px' : ''; });
          sx = rec.x + rec.el.offsetWidth / 2 + 40;
        }
        var sy = mobile ? rec.y + 34 : rec.y - (children.length - 1) * SG / 2;
        children.forEach(function (c) {
          place(c, sx, sy, true, extent);
          var sb = storyBox(c);
          var nb = sb.top + sb.height;
          var kb = placeChildren(c, extent);
          if (c.childRecs.length && c.open && (mobile || storyStacked)) nb = Math.max(nb, kb);
          bottom = Math.max(bottom, nb);
          sy = c.open ? nb + SG / 2 + 10 : sy + SG;
        });
        return bottom;
      }

      /* A single list/story child: same row, straight across
         (desktop) or straight down (mobile). */
      var first = children[0];
      if (children.length === 1 && (first.kind === 'list' || first.kind === 'story')) {
        if (mobile) {
          var limR = rightLimit(rec);
          if (first.kind === 'story') first.el.style.width = Math.max(180, Math.min(270, limR - EDGE)) + 'px';
          var w  = first.el.offsetWidth;
          var cx = Math.max(EDGE, Math.min(rec.x - w / 2, limR - w));
          var cy2 = rec.y + lvl.mobileDrop - 18;
          if (first.kind === 'list') cy2 = rec.y + 24 + first.el.offsetHeight / 2;
          place(first, cx, cy2, true, extent);
          bottom = first.kind === 'list' ? cy2 + first.el.offsetHeight / 2 : cy2;
          if (first.kind === 'story') {
            var sb = storyBox(first);
            bottom = Math.max(sb.top + sb.height, placeChildren(first, extent));
          }
        } else {
          if (first.kind === 'story') first.el.style.width = '';
          var hw = rec.el.offsetWidth / 2;
          place(first, rec.x + hw + 34, rec.y, true, extent);
          placeChildren(first, extent);
        }
        return Math.max(bottom, rec.y);
      }

      if (mobile) {
        var n = children.length;
        var prevBottom = rec.y;
        children.forEach(function (child, idx) {
          child.x = rec.x + (idx - (n - 1) / 2) * lvl.xSpread;
        });
        children.forEach(function (child, idx) {
          var hw = child.el.offsetWidth / 2;
          var x = child.el.classList.contains('align-left') ? child.x
                : Math.max(EDGE + hw, Math.min(child.x, paneW - EDGE - hw));
          var y = rec.y + lvl.mobileDrop + idx * lvl.rowGap;
          if (idx > 0) y = Math.max(y, prevBottom + lvl.rowGap);
          place(child, x, y, true, extent);
          var b = placeChildren(child, extent);
          prevBottom = Math.max(y, b);
          bottom = Math.max(bottom, prevBottom);
        });
      } else {
        var heights = children.map(subtreeHeight);
        var total   = heights.reduce(function (a, b) { return a + b; }, 0);
        var cursor  = rec.y - total / 2;
        children.forEach(function (child, i) {
          var h  = heights[i];
          /* Never closer than the two labels' half-widths, so a
             wide child (e.g. remote magazine) can't overlap. */
          var cx = rec.x + Math.max(lvl.drop, (rec.el.offsetWidth + child.el.offsetWidth) / 2 + 24);
          var cy = cursor + h / 2;
          cursor += h;
          place(child, cx, cy, true, extent);
          placeChildren(child, extent);
        });
      }
      return bottom;
    }

    var extent = run(baseX);
    /* Desktop: if a deep branch runs past the pane's right edge,
       slide the whole tree left (never past the left edge). */
    if (!mobile) {
      var over = extent.right - (paneW - EDGE);
      var minX = root.el.offsetWidth / 2 + EDGE;
      storyStacked = false;
      if (over > 0 && baseX > minX) {
        extent = run(Math.max(minX, baseX - over));
        over = extent.right - (paneW - EDGE);
      }
      /* Still too wide (narrow window): the org branches drop
         under the Jamtown paragraph instead of beside it. */
      if (over > 0 && byId.jamtown && byId.jamtown.open) {
        storyStacked = true;
        extent = run(baseX);
        over = extent.right - (paneW - EDGE);
        if (over > 0) extent = run(Math.max(minX, baseX - over));
      }
    } else {
      storyStacked = false;
    }

    if (mobile) tree.style.minHeight = Math.max(maxBottom, extent.bottom + 60) + 'px';
    else tree.style.minHeight = '';

    drawLines();
  }

  function setPos(rec, x, y, visible) {
    rec.el.style.left = x + 'px';
    rec.el.style.top  = y + 'px';
    rec.el.style.opacity       = visible ? '1' : '0';
    rec.el.style.pointerEvents = visible ? 'all' : 'none';
    if (visible) rec.el.removeAttribute('tabindex');
    else rec.el.setAttribute('tabindex', '-1');
  }

  /* Rounded orthogonal connector (mind-map style). */
  function elbowPath(x1, y1, x2, y2) {
    if (Math.abs(y2 - y1) < 1) return 'M ' + x1 + ' ' + y1 + ' L ' + x2 + ' ' + y2;
    var midX = x1 + (x2 - x1) / 2;
    var dir  = y2 > y1 ? 1 : -1;
    var r    = Math.min(16, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2);
    return [
      'M', x1, y1,
      'L', midX - r, y1,
      'Q', midX, y1, midX, y1 + r * dir,
      'L', midX, y2 - r * dir,
      'Q', midX, y2, midX + r, y2,
      'L', x2, y2,
    ].join(' ');
  }

  function elbowPathVertical(x1, y1, x2, y2) {
    if (Math.abs(x2 - x1) < 1) return 'M ' + x1 + ' ' + y1 + ' L ' + x2 + ' ' + y2;
    /* Bend right under the parent, then run down the child's own
       column, so a long drop to a later sibling never cuts across
       an earlier sibling's open branch. */
    var midY = y1 + Math.min(16, (y2 - y1) / 2);
    var dir  = x2 > x1 ? 1 : -1;
    var r    = Math.min(16, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2);
    return [
      'M', x1, y1,
      'L', x1, midY - r,
      'Q', x1, midY, x1 + r * dir, midY,
      'L', x2 - r * dir, midY,
      'Q', x2, midY, x2, midY + r,
      'L', x2, y2,
    ].join(' ');
  }

  function drawLines() {
    var mobile   = isMobile();
    var treeRect = tree.getBoundingClientRect();
    var html = '';
    allNodes.forEach(function (rec) {
      if (!rec.parent || rec.kind === 'caption' || !isVisible(rec)) return;
      var parent = rec.parent;
      var pr = parent.el.getBoundingClientRect();
      var cr = rec.el.getBoundingClientRect();
      var x1, y1, x2, y2, path;

      var inStoryCol = rec.kind === 'story' && parent.childRecs.length > 1;
      if ((rec.kind === 'item' || inStoryCol) && mobile) {
        /* Rail down from under the parent, curving into each tool. */
        x1 = cr.left - treeRect.left - 12;
        x1 = Math.min(x1, pr.left + pr.width / 2 - treeRect.left);
        y1 = pr.bottom - treeRect.top;
        x2 = cr.left - treeRect.left;
        y2 = cr.top + cr.height / 2 - treeRect.top;
        if (inStoryCol) {
          var tt = rec.el.querySelector('.story-title').getBoundingClientRect();
          y2 = tt.top + tt.height / 2 - treeRect.top;
        }
        var rr = Math.min(8, x2 - x1);
        var pcx = pr.left + pr.width / 2 - treeRect.left;
        var hop = Math.abs(pcx - x1) > 2
          ? 'M ' + pcx + ' ' + y1 + ' L ' + pcx + ' ' + (y1 + 6) + ' L ' + x1 + ' ' + (y1 + 6) + ' '
          : 'M ' + x1 + ' ' + y1 + ' ';
        path = hop + 'L ' + x1 + ' ' + (y2 - rr) +
               ' Q ' + x1 + ' ' + y2 + ' ' + (x1 + rr) + ' ' + y2 + ' L ' + x2 + ' ' + y2;
      } else if (parent.kind === 'story') {
        /* Org branches leave the paragraph: from its right edge on
           desktop, down its left side on mobile. */
        var para = parent.el.querySelector('.story-text').getBoundingClientRect();
        if (mobile || storyStacked) {
          x1 = pr.left - treeRect.left - 2;
          y1 = para.bottom - treeRect.top;
          x2 = cr.left - treeRect.left;
          y2 = cr.top + cr.height / 2 - treeRect.top;
          var r = 10;
          path = 'M ' + x1 + ' ' + y1 + ' L ' + x1 + ' ' + (y2 - r) +
                 ' Q ' + x1 + ' ' + y2 + ' ' + (x1 + r) + ' ' + y2 + ' L ' + x2 + ' ' + y2;
        } else {
          x1 = pr.right - treeRect.left;
          y1 = para.top + para.height / 2 - treeRect.top;
          x2 = cr.left - treeRect.left;
          y2 = cr.top + cr.height / 2 - treeRect.top;
          path = elbowPath(x1, y1, x2, y2);
        }
      } else if (mobile) {
        x1 = pr.left + pr.width / 2 - treeRect.left;
        y1 = pr.bottom - treeRect.top;
        x2 = cr.left + cr.width / 2 - treeRect.left;
        y2 = cr.top - treeRect.top;
        if (rec.kind === 'list' || rec.kind === 'story') x2 = Math.min(Math.max(x1, cr.left - treeRect.left + 12), cr.right - treeRect.left - 12);
        path = elbowPathVertical(x1, y1, x2, y2);
      } else {
        x1 = pr.right - treeRect.left;
        y1 = pr.top + pr.height / 2 - treeRect.top;
        x2 = cr.left - treeRect.left;
        y2 = cr.top + cr.height / 2 - treeRect.top;
        if (rec.kind === 'story') {
          var t = rec.el.querySelector('.story-title').getBoundingClientRect();
          y2 = t.top + t.height / 2 - treeRect.top;
        }
        path = elbowPath(x1, y1, x2, y2);
      }
      html += '<path d="' + path + '"/>';
    });
    linesSvg.innerHTML = html;
  }

  var raf = null;
  function animate(duration) {
    var start = performance.now();
    function step(now) {
      layout();
      positionCard();
      if (now - start < duration) raf = requestAnimationFrame(step);
      else raf = null;
    }
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(step);
  }

  /* Closing a branch closes everything inside it too, so reopening
     shows just one level again (fixes stale nested open state). */
  function closeDeep(rec) {
    rec.open = false;
    rec.el.classList.remove('is-open');
    if (rec.kind === 'story') rec.el.setAttribute('aria-expanded', 'false');
    rec.childRecs.forEach(closeDeep);
  }

  function toggleOpen(rec) {
    var opening = !rec.open;
    if (opening) {
      rec.open = true;
      rec.el.classList.add('is-open');
      if (rec.kind === 'story') rec.el.setAttribute('aria-expanded', 'true');
    } else {
      closeDeep(rec);
    }
    if (rec.depth === 0 && page) page.classList.toggle('tree-open', rec.open);

    if (opening) {
      /* One branch open per sibling group below the top level. */
      if (rec.depth >= 2 && rec.parent) {
        rec.parent.childRecs.forEach(function (sib) { if (sib !== rec) closeDeep(sib); });
      }
      EXCLUSIVE.forEach(function (group) {
        if (group.indexOf(rec.data.id) === -1) return;
        group.forEach(function (id) { if (id !== rec.data.id && byId[id]) closeDeep(byId[id]); });
      });
      if (rec.data.id !== 'photography') {
        document.dispatchEvent(new CustomEvent('about-tree:opened', { detail: { id: rec.data.id } }));
      }
    }

    animate(950);
  }

  /* ── Note card: a node with `image` opens a small card with its
     picture (and its text/note) beside it when clicked. ── */
  var card = null, cardRec = null;
  function closeNoteCard() {
    if (card) card.classList.remove('is-open');
    cardRec = null;
  }
  /* Put the card where it covers the fewest visible nodes: above,
     right, below or left of the clicked node. The side is chosen when
     the card opens and again once the tree stops moving. */
  var cardSide = null;
  function cardSpot(side, r, w, h) {
    var g = 16;
    if (side === 'above') return { x: r.left, y: r.top - h - g };
    if (side === 'below') return { x: r.left, y: r.bottom + g };
    if (side === 'left')  return { x: r.left - w - g, y: r.top + r.height / 2 - h / 2 };
    return { x: r.right + g, y: r.top + r.height / 2 - h / 2 };
  }
  function clampSpot(p, w, h) {
    p.x = Math.max(16, Math.min(window.innerWidth - w - 16, p.x));
    p.y = Math.max(16, Math.min(window.innerHeight - h - 16, p.y));
    return p;
  }
  function pickSide(r, w, h) {
    var boxes = allNodes.filter(function (n) { return n !== cardRec && isVisible(n); })
      .map(function (n) { return n.el.getBoundingClientRect(); });
    var best = 'right', bestCost = Infinity;
    ['right', 'above', 'below', 'left'].forEach(function (side, i) {
      var p = clampSpot(cardSpot(side, r, w, h), w, h), cost = i;
      boxes.concat([r]).forEach(function (b) {
        var ox = Math.min(p.x + w, b.right) - Math.max(p.x, b.left);
        var oy = Math.min(p.y + h, b.bottom) - Math.max(p.y, b.top);
        if (ox > 0 && oy > 0) cost += ox * oy;
      });
      if (cost < bestCost) { bestCost = cost; best = side; }
    });
    return best;
  }
  function positionCard(repick) {
    if (!card || !cardRec) return;
    if (!isVisible(cardRec)) { closeNoteCard(); return; }
    var r = cardRec.el.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    if (repick === true || !cardSide) cardSide = pickSide(r, w, h);
    var p = clampSpot(cardSpot(cardSide, r, w, h), w, h);
    card.style.left = p.x + 'px';
    card.style.top = p.y + 'px';
  }
  function showNoteCard(rec) {
    if (!card) {
      card = document.createElement('div');
      card.className = 'note-card';
      card.innerHTML = '<img alt=""><p class="note-card-title"></p><p class="note-card-text"></p>';
      card.querySelector('img').addEventListener('load', function () { positionCard(true); });
      document.body.appendChild(card);
    }
    cardRec = rec;
    var img = card.querySelector('img');
    img.alt = rec.data.imageAlt || rec.data.label;
    img.src = rec.data.image;
    card.querySelector('.note-card-title').textContent = rec.data.label;
    var txt = rec.kind === 'story' ? '' : (rec.data.text || rec.data.note || '');
    var t = card.querySelector('.note-card-text');
    t.textContent = txt;
    t.hidden = !txt;
    card.classList.add('is-open');
    cardSide = null;
    positionCard(true);
    setTimeout(function () { positionCard(true); }, 1000);
  }
  document.addEventListener('click', function (e) {
    if (card && cardRec && !card.contains(e.target) && !cardRec.el.contains(e.target)) closeNoteCard();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNoteCard(); });
  window.addEventListener('resize', function () { positionCard(true); });

  allNodes.forEach(function (rec) {
    if (rec.data.image) rec.el.classList.add('has-picture');
    /* Photography has its own click/double-click handling in
       js/photo-grid.js. Links just navigate. */
    if (rec.data.id === 'photography' || rec.kind === 'link') return;
    var opens = rec.data.children.length > 0 || rec.kind === 'story';
    if (!opens && !rec.data.image) return;
    rec.el.addEventListener('click', function () {
      if (opens) toggleOpen(rec);
      if (!rec.data.image) return;
      if (opens ? rec.open : cardRec !== rec) showNoteCard(rec);
      else closeNoteCard();
    });
  });

  window.aboutTree = {
    toggleOpen: function (id) {
      var rec = byId[id];
      if (rec) toggleOpen(rec);
    },
  };

  var resizeTimer = null;
  function snapLayout() {
    allNodes.forEach(function (rec) { rec.el.style.transition = 'none'; });
    layout();
    void tree.offsetWidth;
    allNodes.forEach(function (rec) { rec.el.style.transition = ''; });
  }
  window.addEventListener('resize', function () {
    drawLines();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(snapLayout, 120);
  });

  /* Logos load after first paint and change node widths. */
  window.addEventListener('load', function () { layout(); });

  snapLayout();
})();
