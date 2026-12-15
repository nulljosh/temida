// The engraving: fine ruled lines, as on old legal paper. In the hero they form hills; in the footer they swell into
// the things a case is made of (page, checklist, scales, chart, folder). One still drawing per size, no animation loop.
(function () {
  var all = [].slice.call(document.querySelectorAll('canvas[data-engrave]')); if (!all.length) return;
  // Hills, back to front: centre, width and height as shares of the canvas.
  var HILLS = [[.14, .16, .52], [.36, .11, .34], [.62, .17, .60], [.86, .13, .44], [1.02, .10, .30]];
  function height(x) { return HILLS.reduce(function (h, k) { var d = (x - k[0]) / k[1]; return h + k[2] * Math.exp(-d * d / 2); }, 0); }

  function hills(c, w, h, colour, ground) {
    var rows = Math.round(h / 11), top = h * .42;
    for (var i = 0; i < rows; i++) {
      var t = i / (rows - 1), base = top + (h - top) * Math.pow(t, 1.15) + 8, drift = (1 - t) * .05;
      c.beginPath(); c.moveTo(-2, h + 2);
      for (var x = -2; x <= w + 4; x += 4) {
        var u = x / w, y = base - height(u + drift) * h * .42 * Math.pow(1 - t, 1.3) - Math.sin(u * 22 + i * .5) * 2.2 * (1 - t);
        c.lineTo(x, y);
      }
      c.lineTo(w + 2, h + 2); c.closePath(); c.globalAlpha = 1; c.fillStyle = ground; c.fill(); // hides the lines behind it
      c.globalAlpha = .16 + .34 * t; c.strokeStyle = colour; c.lineWidth = 1; c.stroke();
    }
    c.globalAlpha = 1;
  }

  // Each glyph is drawn solid in a 100 x 100 box, then read back as the thickness of the rules.
  var rr = function (c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); };
  var cut = function (c, f) { c.globalCompositeOperation = 'destination-out'; f(); c.globalCompositeOperation = 'source-over'; };
  var page = function (c) { c.beginPath(); c.moveTo(18, 4); c.lineTo(62, 4); c.lineTo(84, 26); c.lineTo(84, 96); c.lineTo(18, 96); c.closePath(); c.fill(); cut(c, function () { [40, 56, 72].forEach(function (y, i) { rr(c, 30, y, i === 2 ? 26 : 42, 7, 3); }); }); };
  var list = function (c) { [8, 42, 76].forEach(function (y, i) { c.beginPath(); c.arc(14, y + 8, 12, 0, 7); c.fill(); if (i === 2) cut(c, function () { c.beginPath(); c.arc(14, y + 8, 6.5, 0, 7); c.fill(); }); rr(c, 36, y + 2, i === 1 ? 46 : 62, 12, 6); }); };
  var scales = function (c) { c.lineWidth = 3.5; c.lineCap = 'round'; c.strokeStyle = c.fillStyle; rr(c, 10, 8, 80, 9, 4.5); rr(c, 41, 20, 18, 60, 2); rr(c, 30, 82, 40, 12, 3);
    [14, 86].forEach(function (x) { c.beginPath(); c.moveTo(x - 12, 52); c.lineTo(x, 14); c.lineTo(x + 12, 52); c.stroke(); c.beginPath(); c.arc(x, 52, 15, 0, Math.PI); c.fill(); }); };
  var chart = function (c) { rr(c, 8, 56, 20, 40, 4); rr(c, 40, 32, 20, 64, 4); rr(c, 72, 6, 20, 90, 4); };
  var folder = function (c) { rr(c, 4, 14, 44, 24, 7); rr(c, 4, 24, 92, 66, 8); cut(c, function () { c.fillRect(4, 36, 92, 5); }); };

  function glyphs(c, w, h, colour) {
    var list5 = w < 620 ? [page, scales, folder] : [page, list, scales, chart, folder], mask = document.createElement('canvas'), m = mask.getContext('2d', { willReadFrequently: true });
    mask.width = w; mask.height = h; m.fillStyle = '#000';
    var s = Math.min(h * .72, w / list5.length * .62), gap = w / list5.length;
    list5.forEach(function (g, i) { m.save(); m.translate(gap * (i + .5) - s / 2, (h - s) / 2); m.scale(s / 100, s / 100); g(m); m.restore(); });
    var px = m.getImageData(0, 0, w, h).data, pitch = 5;
    c.fillStyle = colour;
    for (var y = pitch; y < h; y += pitch) {
      c.globalAlpha = .28; c.fillRect(0, y - .4, w, .8); c.globalAlpha = .95;
      for (var x = 0, from = -1; x <= w; x++) { // a thick rule wherever the glyph covers this row
        var on = x < w && px[(y * w + x) * 4 + 3] > 127;
        if (on && from < 0) from = x; else if (!on && from >= 0) { c.fillRect(from, y - 1.5, x - from, 3); from = -1; }
      }
    }
    c.globalAlpha = 1;
  }

  function draw(canvas) {
    var w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return; // hidden while signed in
    canvas.width = w * d; canvas.height = h * d;
    var c = canvas.getContext('2d'), css = getComputedStyle(canvas); c.scale(d, d);
    if (canvas.dataset.engrave === 'hills') hills(c, w, h, css.color, css.getPropertyValue('--ground').trim()); else glyphs(c, w, h, css.color);
  }
  var redraw = function () { all.forEach(draw); };
  new MutationObserver(redraw).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.ResizeObserver) { var ro = new ResizeObserver(function (es) { es.forEach(function (e) { draw(e.target); }); }); all.forEach(function (c) { ro.observe(c); }); }
  else { redraw(); window.addEventListener('resize', redraw); }
})();
