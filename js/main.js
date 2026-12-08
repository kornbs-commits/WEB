/* Housing for All — site script.
   Menu, year, Khon Kaen clock, header that steps aside on scroll, reading
   progress, reveals, and the statement whose words come into ink as it is read. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = root.lang || 'en';

  /* Menu */
  var toggle = document.querySelector('.menu-toggle');
  var links = document.querySelector('.nav-links');
  function setMenu(open) {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? (toggle.dataset.close || 'Close') : (toggle.dataset.open || 'Menu');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (toggle && links) {
    toggle.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); toggle.focus(); } });
  }

  /* Year */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Local time in Khon Kaen */
  var clocks = document.querySelectorAll('[data-clock]');
  if (clocks.length) {
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }); } catch (e) { fmt = null; }
    var tick = function () {
      if (!fmt) return;
      var t = fmt.format(new Date());
      clocks.forEach(function (c) { c.textContent = t; });
    };
    tick(); setInterval(tick, 15000);
  }

  /* Split a block into word spans (Thai-aware) without touching nested markup */
  function splitWords(el) {
    var seg = null;
    try { seg = new Intl.Segmenter(lang, { granularity: 'word' }); } catch (e) { seg = null; }
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var host = node.parentElement.closest('.nw, .brand-name');
      if (host && el.contains(host)) { host.classList.add('w'); return; }
      var text = node.nodeValue;
      if (!text.trim()) return;
      var parts = [];
      if (seg) { var it = seg.segment(text); for (var s of it) parts.push(s.segment); }
      else parts = text.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        var span = document.createElement('span');
        span.className = 'w';
        span.textContent = p;
        frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return el.querySelectorAll('.w');
  }

  /* Read-along statements */
  var hl = [];
  if (!reduced) {
    document.querySelectorAll('[data-highlight]').forEach(function (el) { hl.push({ el: el, words: splitWords(el) }); });
  }
  function highlight() {
    if (!hl.length) return;
    var vh = window.innerHeight;
    hl.forEach(function (h) {
      var r = h.el.getBoundingClientRect();
      var start = vh * 0.88, end = vh * 0.4;
      var p = (start - r.top) / ((start - end) + r.height * 0.5);
      p = Math.max(0, Math.min(1, p));
      var n = Math.round(p * h.words.length);
      for (var i = 0; i < h.words.length; i++) h.words[i].classList.toggle('on', i < n);
    });
  }

  /* Header steps aside on the way down, returns on the way up; a hairline shows progress */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.progress');
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header && !(links && links.classList.contains('open'))) {
      if (y > lastY + 4 && y > 240) header.classList.add('hide');
      else if (y < lastY - 4 || y < 120) header.classList.remove('hide');
    }
    lastY = y;
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    }
    highlight();
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', highlight);

  /* Hero poster and page numbers: wrap each line so it can rise out of its own box */
  document.querySelectorAll('.poster .l').forEach(function (l, i) {
    var inner = document.createElement('span');
    inner.className = 'in-l';
    while (l.firstChild) inner.appendChild(l.firstChild);
    l.appendChild(inner);
    inner.style.setProperty('--d', (0.08 + i * 0.09).toFixed(2) + 's');
  });
  document.querySelectorAll('.poster .pin').forEach(function (p, i) { p.style.setProperty('--d', (0.9 + i * 0.12).toFixed(2) + 's'); });
  document.querySelectorAll('.hero-foot h1 .ln > span').forEach(function (s, i) { s.style.setProperty('--d', (0.45 + i * 0.08).toFixed(2) + 's'); });
  document.querySelectorAll('.page-head .big').forEach(function (b) {
    var txt = b.textContent.trim();
    b.textContent = '';
    Array.prototype.forEach.call(txt, function (ch, i) {
      var s = document.createElement('span');
      s.textContent = ch;
      if (i === txt.length - 1) s.className = 'o';
      s.style.setProperty('--d', (0.05 + i * 0.1).toFixed(2) + 's');
      b.appendChild(s);
    });
  });

  /* Reveals */
  var items = document.querySelectorAll('[data-reveal], .step, .develop, .map');
  if ('IntersectionObserver' in window && items.length && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }
  /* Stagger siblings that reveal together */
  document.querySelectorAll('.cols, .road, .steps, .path, .pposter, .figs').forEach(function (g) {
    Array.prototype.forEach.call(g.querySelectorAll(':scope > [data-reveal]'), function (c, i) { c.style.setProperty('--rd', (i * 0.08).toFixed(2) + 's'); });
  });
  document.querySelectorAll('.map .node').forEach(function (n, i) { n.style.setProperty('--d', (0.2 + i * 0.07).toFixed(2) + 's'); });

  onScroll();
})();
