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
    A.forEach(function (el, i) {
      el.style.setProperty('--r', i + 1);
      el.style.setProperty('--ri', 2 * i + 1);
      B[i].style.setProperty('--r', i + 1);
      B[i].style.setProperty('--ri', 2 * i + 2);
    });
  } else if (window.console) {
    console.warn('[post] Chinese and English sections differ in structure (' + A.length + ' vs ' + B.length +
      ' blocks); the side-by-side view falls back to stacked.');
  }

  /* ---- Paragraph references: "<section>-<block>", identical in both languages ---- */
  function numberBlocks(list) {
    var sec = 0, n = 0;
    list.forEach(function (el) {
      if (el.tagName === 'H2') { var ds = el.getAttribute('data-sec'); sec = ds !== null ? parseInt(ds, 10) : sec + 1; n = 0; return; }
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

  /* ---- Contents rail ---- */
  var rail = document.getElementById('rail');
  var railLinks = [], railHeads = [];
  function buildRail(mode) {
    if (!rail) return;
    rail.textContent = '';
    railLinks = []; railHeads = [];
    if (mode === 'both') return;
    var sec = mode === 'en' ? en : cn;
    var src = sec.querySelectorAll('.toc a');
    if (!src.length) return;
    var title = document.createElement('p');
    title.className = 'rail-title';
    title.textContent = mode === 'en' ? 'Contents' : '目录';
    var ol = document.createElement('ol');
    Array.prototype.forEach.call(src, function (a, i) {
      var li = document.createElement('li');
      var link = document.createElement('a');
      link.href = a.getAttribute('href');
      var n = document.createElement('span');
      n.className = 'n';
      n.textContent = (i < 9 ? '0' : '') + (i + 1);
      link.appendChild(n);
      link.appendChild(document.createTextNode(a.textContent));
      li.appendChild(link);
      ol.appendChild(li);
      railLinks.push(link);
      railHeads.push(document.getElementById(link.getAttribute('href').slice(1)));
    });
    rail.appendChild(title);
    rail.appendChild(ol);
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
      if (figure.moveBefore) figure.moveBefore(film.video, figure.firstChild);
      else figure.insertBefore(film.video, figure.firstChild);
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

  /* ---- Comments: giscus, loaded when the reader gets near the end ---- */
  var comments = document.getElementById('comments');
  var mount = document.getElementById('comments-mount');
  function giscusTheme() { return root.getAttribute('data-theme') === 'dark' ? 'transparent_dark' : 'light'; }
  function giscusLang() { return root.getAttribute('data-lang') === 'en' ? 'en' : 'zh-CN'; }
  function giscusSet(config) {
    var frame = document.querySelector('iframe.giscus-frame');
    if (frame && frame.contentWindow) frame.contentWindow.postMessage({ giscus: { setConfig: config } }, 'https://giscus.app');
  }
  function loadComments() {
    var d = comments.dataset;
    if (!d.repoId || !d.categoryId) {
      // Not configured yet: tell the author on a draft, stay silent for readers.
      if (root.hasAttribute('data-draft')) {
        var off = document.createElement('div');
        off.className = 'comments-off';
        off.innerHTML = '评论区尚未启用：在 <a href="https://giscus.app/zh-CN" target="_blank" rel="noopener">giscus.app</a> ' +
          '生成配置后，把 <code>data-repo-id</code> 和 <code>data-category-id</code> 填进本页的 <code>#comments</code> 即可。';
        mount.appendChild(off);
      } else {
        comments.hidden = true;
      }
      return;
    }
    var s = document.createElement('script');
    s.src = 'https://giscus.app/client.js';
    s.async = true;
    s.crossOrigin = 'anonymous';
    var attrs = {
      'data-repo': d.repo, 'data-repo-id': d.repoId,
      'data-category': d.category, 'data-category-id': d.categoryId,
      'data-mapping': 'pathname', 'data-strict': '1',
      'data-reactions-enabled': '1', 'data-emit-metadata': '0',
      'data-input-position': 'top', 'data-theme': giscusTheme(), 'data-lang': giscusLang()
    };
    Object.keys(attrs).forEach(function (k) { s.setAttribute(k, attrs[k]); });
    mount.appendChild(s);
  }
  if (comments && mount) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); loadComments(); }
      }, { rootMargin: '800px 0px' });
      io.observe(comments);
    } else {
      loadComments();
    }
    if (themeBtn) themeBtn.addEventListener('click', function () { giscusSet({ theme: giscusTheme() }); });
    Array.prototype.forEach.call(segBtns, function (b) {
      b.addEventListener('click', function () { giscusSet({ lang: giscusLang() }); });
    });
  }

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
    railLinks.forEach(function (l, i) { l.classList.toggle('active', i === active); });
  }
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', onScroll);

  setLang(root.getAttribute('data-lang') || 'zh', false);
})();
