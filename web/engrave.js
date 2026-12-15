// The engraving: fine ruled lines, as on old legal paper. In the hero they form hills; in the footer they swell into
// the things a case is made of (page, checklist, scales, chart, folder). Scrolling moves the hills in depth; the glyphs play while
// the footer is on screen. Reduced motion gets one still drawing of each.
(function () {
  var all = [].slice.call(document.querySelectorAll('canvas[data-engrave]')); if (!all.length) return;
  // Hills, back to front: centre, width and height as shares of the canvas.
  var HILLS = [[.14, .16, .52], [.36, .11, .34], [.62, .17, .60], [.86, .13, .44], [1.02, .10, .30]];
  function height(x) { return HILLS.reduce(function (h, k) { var d = (x - k[0]) / k[1]; return h + k[2] * Math.exp(-d * d / 2); }, 0); }

  // `s` is how far the hero has scrolled, as a share of its height. The far lines lag and flatten, the near ones keep up with the page.
  // Drawn front to back against a floor, so a line behind a hill is never drawn and nothing has to be painted over it.
  function hills(c, w, h, colour, s) {
    var rows = Math.round(h / 11), top = h * .42, step = 6, n = Math.ceil(w / step) + 2, floor = new Float32Array(n).fill(h + 4);
    c.strokeStyle = colour; c.lineWidth = 1;
    for (var i = rows - 1; i >= 0; i--) {
      var t = i / (rows - 1), far = 1 - t, base = top + (h - top) * Math.pow(t, 1.15) + 8 + s * h * .5 * far, rise = h * .42 * Math.pow(far, 1.3) * (1 + s * .35), up = false;
      c.globalAlpha = .16 + .34 * t; c.beginPath();
      for (var k = 0; k < n; k++) {
        var x = k * step, u = x / w, y = base - height(u + far * .05 + s * far * .06) * rise - Math.sin(u * 22 + i * .5) * 2.2 * far;
        if (y < floor[k]) { if (up) c.lineTo(x, y); else c.moveTo(x, y); floor[k] = y; up = true; } else up = false;
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  // Each glyph is drawn solid in a 100 x 100 box at a moment `t` (seconds), then read back as the thickness of the rules.
  var rr = function (c, x, y, w, h, r) { if (w < 1 || h < 1) return; r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); };
  var dot = function (c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  var cut = function (c, f) { c.globalCompositeOperation = 'destination-out'; f(); c.globalCompositeOperation = 'source-over'; };
  var ease = function (v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  // 0 to 1 over `on` seconds from `at`, held, then back to 0 in the last second of an eight second round.
  var go = function (t, at, on) { t = ((t % 8) + 8) % 8; return Math.min(ease((t - at) / on), ease(8 - t)); };
  var page = function (c, t) { // the lines get written
    c.beginPath(); c.moveTo(18, 4); c.lineTo(62, 4); c.lineTo(84, 26); c.lineTo(84, 96); c.lineTo(18, 96); c.closePath(); c.fill();
    cut(c, function () { [42, 42, 26].forEach(function (w, i) { rr(c, 30, 40 + i * 16, w * go(t, .4 + i * 1.1, 1), 7, 3); }); });
  };
  var list = function (c, t) { // the boxes get ticked
    [46, 62, 54].forEach(function (w, i) { var y = 16 + i * 34, r = 7 * (1 - go(t, .8 + i * 1.2, .5)); dot(c, 14, y, 12); if (r > 1) cut(c, function () { dot(c, 14, y, r); }); rr(c, 36, y - 6, w, 12, 6); });
  };
  var scales = function (c, t) { // the beam tips one way, then the other, and settles between
    var a = .2 * Math.sin(t * .9) * Math.cos(t * .37); c.lineWidth = 3.5; c.lineCap = 'round'; c.strokeStyle = c.fillStyle;
    c.save(); c.translate(50, 13); c.rotate(a); rr(c, -40, -5, 80, 9, 4.5); c.restore(); rr(c, 41, 20, 18, 60, 2); rr(c, 30, 82, 40, 12, 3);
    [-1, 1].forEach(function (k) { var x = 50 + k * 36 * Math.cos(a), y = 13 + k * 36 * Math.sin(a); c.beginPath(); c.moveTo(x - 12, y + 38); c.lineTo(x, y); c.lineTo(x + 12, y + 38); c.stroke(); c.beginPath(); c.arc(x, y + 38, 15, 0, Math.PI); c.fill(); });
  };
  var chart = function (c, t) { [40, 64, 90].forEach(function (h, i) { h *= .22 + .78 * go(t, .3 + i * .7, 1.3); rr(c, 8 + i * 32, 96 - h, 20, h, 4); }); }; // low, likely, high
  var folder = function (c, t) { // a sheet goes in
    var y = -2 + 34 * go(t, 1.2, 1.6); rr(c, 24, y, 56, 60, 3); cut(c, function () { c.fillRect(0, 22, 100, 74); });
    rr(c, 4, 14, 44, 24, 7); cut(c, function () { c.fillRect(22, 10, 60, 12 - Math.max(0, y - 10)); }); rr(c, 24, y, 56, Math.max(0, 22 - y), 3); rr(c, 4, 26, 92, 66, 8);
  };
  var mask = document.createElement('canvas'), m = mask.getContext('2d', { willReadFrequently: true });

  function glyphs(c, w, h, colour, t) {
    var set = w < 620 ? [page, scales, folder] : [page, list, scales, chart, folder], gap = w / set.length, s = Math.min(h * .72, gap * .62), pitch = 5;
    if (mask.width !== w || mask.height !== h) { mask.width = w; mask.height = h; } else m.clearRect(0, 0, w, h);
    m.fillStyle = '#000';
    set.forEach(function (g, i) { m.save(); m.translate(Math.round(gap * (i + .5) - s / 2), (h - s) / 2); m.scale(s / 100, s / 100); g(m, t - i * .5); m.restore(); });
    var px = m.getImageData(0, 0, w, h).data; c.fillStyle = colour;
    for (var y = pitch; y < h; y += pitch) {
      c.globalAlpha = .24 + .1 * Math.sin(y * .05 - t * 1.1); c.fillRect(0, y - .4, w, .8); c.globalAlpha = .95;
      for (var x = 0, from = -1; x <= w; x++) { // a thick rule wherever the glyph covers this row
        var on = x < w && px[(y * w + x) * 4 + 3] > 127;
        if (on && from < 0) from = x; else if (!on && from >= 0) { c.fillRect(from, y - 1.5, x - from, 3); from = -1; }
      }
    }
    c.globalAlpha = 1;
  }

  var box = document.getElementById('authOverlay'), hero = document.querySelector('.ld-hero'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shown = new Set(), STILL = 6; // at 6 seconds every glyph is complete
  function draw(canvas, now) {
    var w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return; // hidden while signed in
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    var c = canvas.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    if (!canvas.ink) canvas.ink = getComputedStyle(canvas).color;
    if (canvas.dataset.engrave === 'hills') hills(c, w, h, canvas.ink, still || !box ? 0 : Math.min(1, box.scrollTop / h)); else glyphs(c, w, h, canvas.ink, still ? STILL : now / 1000);
  }
  var signedIn = function () { return box && box.classList.contains('hidden'); };

  // Parallax: redraw the hills and drift the headline, at most once a frame and only while the hero is on screen.
  var ticking = false;
  if (box && hero && !still) box.addEventListener('scroll', function () {
    if (ticking || box.scrollTop > hero.offsetHeight + 40) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; hero.style.setProperty('--sy', box.scrollTop); all.forEach(function (c) { if (c.dataset.engrave === 'hills') draw(c); }); });
  }, { passive: true });

  // The glyphs run at 30 frames a second while the footer is on screen, and stop otherwise.
  var running = false, last = 0;
  function loop(now) {
    if (!shown.size || signedIn() || document.hidden) { running = false; return; }
    if (now - last > 32) { last = now; shown.forEach(function (c) { draw(c, now); }); }
    requestAnimationFrame(loop);
  }
  function kick() { if (!running && !still && shown.size && !signedIn()) { running = true; requestAnimationFrame(loop); } }
  if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) shown.add(e.target); else shown.delete(e.target); }); kick(); }); all.forEach(function (c) { if (c.dataset.engrave === 'glyphs') io.observe(c); }); }
  document.addEventListener('visibilitychange', kick); if (box) new MutationObserver(kick).observe(box, { attributes: true, attributeFilter: ['class'] });

  var redraw = function () { all.forEach(function (c) { c.ink = ''; draw(c, performance.now()); }); };
  new MutationObserver(redraw).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.ResizeObserver) { var ro = new ResizeObserver(function (es) { es.forEach(function (e) { draw(e.target, performance.now()); }); }); all.forEach(function (c) { ro.observe(c); }); }
  else { redraw(); window.addEventListener('resize', redraw); }
})();
