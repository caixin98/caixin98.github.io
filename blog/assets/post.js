/* Behaviour for long-form bilingual posts: language switch, contents rail,
   paragraph references, citations, reading time, theme, scroll progress. */
(function () {
  var root = document.documentElement;
  var cn = document.getElementById('cn');
  var en = document.getElementById('en');
  if (!cn || !en) return;

  var NAV = 52;
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function kids(el) { return Array.prototype.slice.call(el.children); }

  /* ---- Theme (shares the homepage's key) ---- */
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store('theme', next);
    });
  }

  /* ---- Tables: wrap so they can scroll and carry a paragraph reference ---- */
  Array.prototype.forEach.call(document.querySelectorAll('.lang > table'), function (t) {
    var w = document.createElement('div');
    var inner = document.createElement('div');
    w.className = 'table-wrap';
    inner.className = 'table-scroll';
    t.parentNode.insertBefore(w, t);
    w.appendChild(inner);
    inner.appendChild(t);
  });

  /* ---- Section numbers: "3. Title" -> <span class="num">03</span>Title ---- */
  Array.prototype.forEach.call(document.querySelectorAll('.lang > h2'), function (h) {
    var first = h.firstChild;
    if (!first || first.nodeType !== 3) return;
    var m = first.nodeValue.match(/^\s*(\d+)\.\s*/);
    if (!m) return;
    first.nodeValue = first.nodeValue.slice(m[0].length);
    var num = document.createElement('span');
    num.className = 'num';
    num.textContent = (m[1].length < 2 ? '0' : '') + m[1];
    h.insertBefore(num, first);
    h.setAttribute('data-sec', m[1]);
  });

  /* ---- Pair the two languages block by block ---- */
  var A = kids(cn), B = kids(en);
  var paired = A.length === B.length && A.every(function (el, i) { return el.tagName === B[i].tagName; });
  root.setAttribute('data-paired', paired ? 'yes' : 'no');
  if (paired) {
    // In wide view, let list items, table rows and film captions share grid tracks.
    var row = 1;
    A.forEach(function (el, i) {
      var span = 1;
      if (el.matches('ul, ol, .outline')) span = el.children.length;
      if (el.matches('.table-wrap')) span = el.querySelector('table').rows.length;
      if (el.matches('.post-film:not(.credit-first)')) span = 2;
      [el, B[i]].forEach(function (block, column) {
        block.style.setProperty('--r', row);
        if (span > 1) block.style.setProperty('--rows', span);
        block.style.setProperty('--ri', 2 * i + column + 1);
      });
      row += span;
    });
  } else if (window.console) {
    console.warn('[post] Chinese and English sections differ in structure (' + A.length + ' vs ' + B.length +
      ' blocks); the side-by-side view falls back to stacked.');
  }

  /* ---- Paragraph references: "<section>-<block>", identical in both languages ---- */
  function numberBlocks(list) {
    var sec = 0, n = 0;
    list.forEach(function (el) {
      if (el.tagName === 'H2') { sec = el.getAttribute('data-sec') || Number(sec) + 1; n = 0; return; }
      if (el.tagName === 'H3' || el.tagName === 'HR' || el.classList.contains('toc') || el.classList.contains('section-label')) return;
      n += 1;
      el.setAttribute('data-ref', sec + '-' + n);
    });
  }
  numberBlocks(A);
  numberBlocks(B);

  var refsBtn = document.getElementById('refs-toggle');
  function syncRefs() {
    if (refsBtn) refsBtn.setAttribute('aria-pressed', root.getAttribute('data-refs') === 'on' ? 'true' : 'false');
  }
  if (refsBtn) {
    refsBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-refs') === 'on' ? 'off' : 'on';
      root.setAttribute('data-refs', next);
      store('post-refs', next);
      syncRefs();
    });
  }
  syncRefs();

  /* ---- Citations: turn [n] into links to the reference list ---- */
  var refItems = document.querySelectorAll('#references .refs > li');
  Array.prototype.forEach.call(refItems, function (li, i) { li.id = 'ref-' + (i + 1); });

  [cn, en].forEach(function (sec) {
    var walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, null);
    var nodes = [], node;
    while ((node = walker.nextNode())) {
      if (/\[\d+\]/.test(node.nodeValue) && !node.parentNode.closest('a')) nodes.push(node);
    }
    nodes.forEach(function (text) {
      var frag = document.createDocumentFragment();
      var parts = text.nodeValue.split(/(\[\d+\])/);
      parts.forEach(function (part) {
        var m = part.match(/^\[(\d+)\]$/);
        if (m && +m[1] >= 1 && +m[1] <= refItems.length) {
          var a = document.createElement('a');
          a.className = 'cite';
          a.href = '#ref-' + m[1];
          a.textContent = part;
          frag.appendChild(a);
        } else if (part) {
          frag.appendChild(document.createTextNode(part));
        }
      });
      text.parentNode.replaceChild(frag, text);
    });
  });

  /* ---- Reading time ---- */
  var cjk = (cn.textContent.match(/[一-鿿]/g) || []).length;
  var cnLatin = (cn.textContent.replace(/[一-鿿]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  var enWords = (en.textContent.match(/\S+/g) || []).length;
  var minutes = {
    zh: Math.max(1, Math.round(cjk / 450 + cnLatin / 230)),
    en: Math.max(1, Math.round(enWords / 230))
  };
  var readEl = document.getElementById('read-time');

  // Move the original SVG into the viewer so marker IDs and accessible labels stay unique.
  Array.prototype.forEach.call(document.querySelectorAll('.voc-figure > svg'), function (svg) {
    var dialog = document.createElement('dialog');
    if (!dialog.showModal) return;
    var english = svg.closest('.lang') === en;
    var zoom = document.createElement('button');
    zoom.type = 'button';
    zoom.className = 'diagram-zoom';
    zoom.setAttribute('aria-label', english ? 'Enlarge diagram' : '放大查看');
    zoom.setAttribute('aria-haspopup', 'dialog');
    zoom.style.aspectRatio = svg.viewBox.baseVal.width + ' / ' + svg.viewBox.baseVal.height;
    svg.before(zoom);
    zoom.appendChild(svg);

    var close = document.createElement('button');
    close.type = 'button';
    close.textContent = english ? 'Close ×' : '关闭 ×';
    var viewport = document.createElement('div');
    viewport.tabIndex = 0;
    dialog.className = 'diagram-viewer';
    dialog.setAttribute('aria-label', svg.querySelector('title').textContent);
    dialog.append(close, viewport);
    zoom.after(dialog);
    zoom.addEventListener('click', function () {
      viewport.appendChild(svg);
      dialog.showModal();
    });
    close.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () { zoom.appendChild(svg); });
  });

  /* The index and the sticky navigation use the same chapter links. */
  var rail = document.getElementById('rail');
  var toggle = document.getElementById('toc-toggle');
  var railLinks = [], railHeads = [], activeIndex = -1;
  var outlines = [cn, en].map(function (section) { return section.querySelector('.outline'); });
  var groups = outlines.map(function (nav) { return nav ? kids(nav).filter(function (el) { return el.tagName === 'DETAILS'; }) : []; });

  // Keep paired columns the same height when expanding the index.
  function syncIndex() {
    outlines.forEach(function (nav, i) {
      if (!nav) return;
      var all = nav.querySelector('.index-all');
      if (!all) return;
      var open = groups[i].every(function (group) { return group.open; });
      all.hidden = false;
      all.textContent = i ? (open ? 'Collapse all' : 'Expand all') : (open ? '收起全部' : '展开全部');
    });
  }
  groups[0].forEach(function (_, index) {
    groups.forEach(function (list, i) {
      list[index].addEventListener('toggle', function () {
        groups[1 - i][index].open = this.open;
        syncIndex();
      });
    });
  });
  outlines.forEach(function (nav, i) {
    var all = nav && nav.querySelector('.index-all');
    if (all) all.addEventListener('click', function () {
      var expand = groups[i].some(function (item) { return !item.open; });
      groups.forEach(function (list) { list.forEach(function (item) { item.open = expand; }); });
      syncIndex();
    });
  });
  syncIndex();

  function closeMenu() {
    rail.classList.remove('open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }
  function revealActive() {
    var active = railLinks[activeIndex];
    if (!active || !rail.clientHeight) return;
    var y = active.offsetTop - rail.scrollTop;
    if (y < 0 || y + active.offsetHeight > rail.clientHeight) {
      rail.scrollTop = active.offsetTop - rail.clientHeight / 2;
    }
  }
  if (rail && toggle) {
    toggle.addEventListener('click', function () {
      var open = rail.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        revealActive();
        (railLinks[activeIndex] || railLinks[0]).focus({preventScroll: true});
      }
    });
    rail.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });
    function closeOutside(event) {
      if (!rail.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && rail.classList.contains('open')) {
        closeMenu();
        toggle.focus();
      }
    });
  }

  function buildRail(mode) {
    if (!rail) return;
    closeMenu();
    rail.textContent = '';
    railLinks = []; railHeads = []; activeIndex = -1;
    var english = mode === 'en';
    var nav = outlines[english ? 1 : 0];
    if (!nav) return;
    var title = english ? 'Contents' : '目录索引';
    rail.setAttribute('aria-label', title);
    var top = document.createElement('a');
    top.className = 'rail-title';
    top.href = '#post-top';
    top.textContent = title;
    var up = document.createElement('span');
    up.textContent = english ? 'Top ↑' : '回到顶部 ↑';
    top.appendChild(up);
    rail.appendChild(top);
    var parts = (english ? en : cn).querySelectorAll('h2.part');
    var partIndex = 0;
    kids(nav).forEach(function (item) {
      if (item.tagName === 'DETAILS') {
        var part = document.createElement('a');
        part.className = 'rail-part';
        part.href = '#' + parts[partIndex++].id;
        part.textContent = item.querySelector('summary b').textContent;
        rail.appendChild(part);
        rail.appendChild(item.querySelector('ol').cloneNode(true));
      } else if (item.classList.contains('toc-end')) {
        rail.appendChild(item.cloneNode(true));
      }
    });
    railLinks = Array.prototype.slice.call(rail.querySelectorAll('a:not(.rail-title)'));
    railHeads = railLinks.map(function (a) { return document.getElementById(a.hash.slice(1)); });
    rail.scrollTop = 0;
  }

  /* ---- Language switch ---- */
  var segBtns = document.querySelectorAll('[data-set-lang]');
  function currentBlockList() { return root.getAttribute('data-lang') === 'en' ? B : A; }

  // Keep one player and its playback position when the language changes.
  var films = paired ? A.filter(function (el) { return el.classList.contains('post-film'); })
    .map(function (el) { return { zh: el, en: B[A.indexOf(el)], video: el.querySelector('video') }; }) : [];

  function topBlock() {
    var list = currentBlockList();
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (r.height > 0 && r.bottom > NAV + 8) return { i: i, top: r.top };
    }
    return null;
  }

  function setLang(mode, keep) {
    var anchor = keep && paired && window.scrollY > 200 ? topBlock() : null;
    root.setAttribute('data-lang', mode);
    root.setAttribute('lang', mode === 'en' ? 'en' : 'zh-CN');
    films.forEach(function (film) {
      var figure = mode === 'en' ? film.en : film.zh;
      if (!film.video || film.video.parentNode === figure) return;
      var before = figure.classList.contains('credit-first') ? null : figure.firstChild;
      if (figure.moveBefore) figure.moveBefore(film.video, before);
      else figure.insertBefore(film.video, before);
    });
    Array.prototype.forEach.call(segBtns, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-set-lang') === mode ? 'true' : 'false');
    });
    if (readEl) {
      readEl.textContent = mode === 'en' ? minutes.en + ' min read'
        : mode === 'zh' ? '约 ' + minutes.zh + ' 分钟'
        : '约 ' + minutes.zh + ' 分钟 / ' + minutes.en + ' min';
    }
    buildRail(mode);
    if (anchor) {
      var target = currentBlockList()[anchor.i];
      if (target) {
        var prev = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollBy(0, target.getBoundingClientRect().top - anchor.top);
        root.style.scrollBehavior = prev;
      }
    }
    onScroll();
  }

  Array.prototype.forEach.call(segBtns, function (b) {
    b.addEventListener('click', function () {
      var mode = b.getAttribute('data-set-lang');
      store('post-lang', mode);
      setLang(mode, true);
    });
  });

  /* ---- Scroll: progress bar + active rail entry ---- */
  var bar = document.getElementById('progress');
  var ticking = false;
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
    var active = -1;
    for (var i = 0; i < railHeads.length; i++) {
      if (railHeads[i] && railHeads[i].getBoundingClientRect().top < NAV + 80) active = i;
    }
    if (active !== activeIndex) {
      activeIndex = active;
      railLinks.forEach(function (link, i) {
        link.classList.toggle('active', i === active);
        if (i === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      if (rail && !rail.classList.contains('open')) revealActive();
    }
  }
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', onScroll);

  setLang(root.getAttribute('data-lang') || 'zh', false);

  // A shared URL can point into the translation hidden by the reader's language preference.
  function followSectionLink(initial) {
    var id = location.hash.slice(1);
    if (!/^(cn|en)[0-9-]/.test(id)) return;
    var target = document.getElementById(id);
    if (!target) return;
    if (!target.getClientRects().length) {
      target = document.getElementById((id.slice(0, 2) === 'en' ? 'cn' : 'en') + id.slice(2));
    } else if (!initial) return; // Let normal contents links scroll natively.
    if (target) target.scrollIntoView({ behavior: initial ? 'instant' : 'auto' });
  }
  window.addEventListener('hashchange', function () { followSectionLink(false); });
  // Web fonts can shift a late chapter by hundreds of pixels on first load.
  var initialHash = location.hash;
  if (initialHash) {
    document.fonts.ready.then(function () {
      if (location.hash === initialHash) followSectionLink(true);
      root.style.removeProperty('scroll-behavior');
    });
  }
})();
