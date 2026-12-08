/* Studio Name — site script
   Mobile menu, live clock, index hover preview, text on arcs,
   generative dash field, work filters. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Menu';
    });
  }

  /* ---------- Live clock ---------- */
  var clocks = document.querySelectorAll('[data-clock]');
  function tick() {
    var d = new Date();
    var s = [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(function (n) { return String(n).padStart(2, '0'); }).join(':');
    clocks.forEach(function (el) { el.textContent = s; });
  }
  if (clocks.length) { tick(); setInterval(tick, 1000); }
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Index hover preview ---------- */
  var preview = document.querySelector('.index-preview');
  var rows = document.querySelectorAll('.index a[data-art]');
  if (preview && rows.length && window.matchMedia('(hover: hover)').matches) {
    var x = 0, y = 0, px = 0, py = 0, raf = null;
    function follow() {
      px += (x - px) * 0.18; py += (y - py) * 0.18;
      preview.style.left = px + 'px'; preview.style.top = py + 'px';
      raf = Math.abs(x - px) + Math.abs(y - py) > 0.5 ? requestAnimationFrame(follow) : null;
    }
    rows.forEach(function (row) {
      row.addEventListener('mouseenter', function (e) {
        preview.innerHTML = '<div class="art ' + row.dataset.art + '" style="position:absolute;inset:0"></div>';
        var src = document.getElementById(row.dataset.tpl);
        if (src) preview.firstChild.innerHTML = src.innerHTML;
        x = px = e.clientX + 160; y = py = e.clientY;
        preview.classList.add('on');
      });
      row.addEventListener('mousemove', function (e) {
        x = e.clientX + 160; y = e.clientY;
        if (!raf) raf = requestAnimationFrame(follow);
      });
      row.addEventListener('mouseleave', function () { preview.classList.remove('on'); });
    });
  }

  /* ---------- Text on concentric arcs ---------- */
  var arc = document.querySelector('svg.arc[data-text]');
  if (arc) {
    var NS = 'http://www.w3.org/2000/svg';
    var phrase = arc.dataset.text + ' — ';
    var cx = 600, cy = 600, rings = [];
    for (var r = 580, i = 0; r >= 330; r -= 28, i++) {
      var id = 'arc-' + i;
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('id', id);
      p.setAttribute('d', 'M ' + (cx - r) + ' ' + cy + ' A ' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy);
      p.setAttribute('fill', 'none');
      arc.appendChild(p);
      var len = Math.PI * r;
      var reps = Math.ceil(len / (phrase.length * 9.6)) + 2;
      var t = document.createElementNS(NS, 'text');
      if (i === 3) t.setAttribute('class', 'hot');
      var tp = document.createElementNS(NS, 'textPath');
      tp.setAttribute('href', '#' + id);
      tp.textContent = phrase.repeat(reps);
      t.appendChild(tp);
      arc.appendChild(t);
      rings.push({ tp: tp, dir: i % 2 ? 1 : -1, len: len });
    }
    if (!reduce) {
      var sec = arc.closest('section');
      var onScroll = function () {
        var b = sec.getBoundingClientRect();
        var prog = 1 - (b.top + b.height) / (window.innerHeight + b.height);
        rings.forEach(function (ring) {
          ring.tp.setAttribute('startOffset', (-120 + ring.dir * prog * 160) + '');
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* ---------- Generative dash field ---------- */
  var canvas = document.querySelector('canvas[data-field]');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var W, H, dpr, cols, rowsN, gap = 22, mx = -9999, my = -9999, t0 = performance.now(), running = false;
    var ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#111';
    var red = getComputedStyle(document.documentElement).getPropertyValue('--red').trim() || '#e2401f';
    function size() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = W < 600 ? 18 : 22;
      cols = Math.ceil(W / gap) + 1; rowsN = Math.ceil(H / gap) + 1;
    }
    function flow(x, y, t) {
      return Math.sin(x * 0.006 + t * 0.00025) * 1.4 + Math.cos(y * 0.008 - t * 0.0002) * 1.2 + Math.sin((x + y) * 0.002) * 0.8;
    }
    function draw(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'butt';
      for (var j = 0; j < rowsN; j++) {
        for (var k = 0; k < cols; k++) {
          var x = k * gap + (j % 2 ? gap / 2 : 0), y = j * gap;
          var a = flow(x, y, t);
          var dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy);
          var near = Math.max(0, 1 - d / 180);
          if (near > 0) a = a * (1 - near) + Math.atan2(dy, dx) * near;
          var l = 6 + near * 8;
          ctx.strokeStyle = near > 0.55 ? red : ink;
          ctx.lineWidth = 1.6 + near * 1.2;
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
          ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          ctx.stroke();
        }
      }
      if (running && !reduce) requestAnimationFrame(draw);
    }
    size();
    draw(performance.now());
    window.addEventListener('resize', function () { size(); if (!running || reduce) draw(performance.now()); });
    canvas.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
      if (reduce) draw(performance.now());
    });
    canvas.addEventListener('pointerleave', function () { mx = my = -9999; if (reduce) draw(performance.now()); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var vis = entries[0].isIntersecting;
        if (vis && !running) { running = true; if (!reduce) requestAnimationFrame(draw); }
        else if (!vis) running = false;
      }).observe(canvas);
    }
  }

  /* ---------- Work filters ---------- */
  var chips = document.querySelectorAll('.chip[data-filter]');
  if (chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.dataset.filter;
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        document.querySelectorAll('.work[data-tags]').forEach(function (w) {
          var show = f === 'all' || w.dataset.tags.split(' ').indexOf(f) > -1;
          w.classList.toggle('is-hidden', !show);
        });
      });
    });
  }
})();
