// The demo in the hero: Temida's five tabs on a made-up case (tools/demo-brief.json). Nothing is saved or sent.
(function () {
  var panel = document.getElementById('dp'), tabs = [].slice.call(document.querySelectorAll('.ld-tabs [role=tab]')); if (!panel) return;
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var put = function (p) { for (var i = 1; i < arguments.length; i++) p.appendChild(arguments[i]); return p; };
  var row = function (k, v) { return put(el('div', 'dr'), el('span', '', k), el('b', '', v)); };
  var left = Math.max(0, Math.ceil((new Date(2028, 5, 30) - new Date()) / 864e5));
  var TASKS = [['Save the lease and the deposit receipt', 1], ['Photograph the move-out condition', 1], ['Send a written demand for the deposit', 0], ['Ask Jordan for a signed statement', 0], ['File the tribunal application', 0]];

  var VIEWS = {
    case: function (p) {
      put(p, el('h3', '', 'Rivera v. Harbourview Rentals'), el('p', 'ds', 'A $2,400 deposit kept after move-out, and four months with a broken heater.'));
      put(p, put(el('div', 'dd'), put(el('div', ''), el('span', '', 'Filing deadline'), el('small', '', 'Two years from move-out, Jun 30, 2028')), el('b', '', left + ' days')));
      put(p, put(el('div', 'dg'), row('Moved out', 'Jun 30, 2026'), row('Deposit paid', '$2,400'), row('Repair requests', 'Three, in writing'), row('Witness', 'Jordan Tse')));
    },
    tasks: function (p) {
      var h = el('h3'), n = function () { h.textContent = TASKS.filter(function (t) { return !t[1]; }).length + ' open'; }; n(); p.appendChild(h);
      TASKS.forEach(function (t) {
        var l = el('label', 'dt'), i = el('input'); i.type = 'checkbox'; i.checked = !!t[1];
        i.onchange = function () { t[1] = i.checked; n(); }; put(p, put(l, i, el('span', '', t[0])));
      });
    },
    money: function (p) {
      put(p, el('h3', '', '$4,100 likely'), el('p', 'ds', 'Deposit and rent abatement.'));
      [['Low', 2400], ['Likely', 4100], ['High', 5600]].forEach(function (r) { var b = el('i'); b.style.width = r[1] / 56 + '%'; put(p, put(el('div', 'dm'), el('span', '', r[0]), put(el('div', 'db'), b), el('b', '', '$' + r[1].toLocaleString('en-US')))); });
      put(p, put(el('div', 'dg'), row('Deposit', '$2,400 to $4,800'), row('Rent abatement', '$1,200 to $2,400')));
    },
    files: function (p) {
      p.appendChild(el('h3', '', '4 files'));
      [['Lease and deposit receipt', 'Sep 1, 2024'], ['Repair requests, three emails', 'Nov 2025 to Jan 2026'], ['Space heater receipt', 'Jan 14, 2026'], ['Move-out photos', 'Jun 30, 2026']].forEach(function (f) { p.appendChild(row(f[0], f[1])); });
    },
    law: function (p) {
      put(p, el('h3', '', 'Limitation Act (BC), s. 6(1)'), el('p', 'dq', 'Subject to this Act, a court proceeding in respect of a claim must not be commenced more than 2 years after the day on which the claim is discovered.'),
        el('p', 'ds', 'In short: you have two years from the day you found out, or should have.'), el('p', 'dsrc', 'From BC Laws. Not an official version.'));
    }
  };
  function show(tab, focus) {
    tabs.forEach(function (t) { var on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', tab.id); panel.textContent = ''; VIEWS[tab.id.slice(3)](panel); if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.onclick = function () { show(t); };
    t.onkeydown = function (e) { var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); } };
  });
  show(tabs[0]);
})();

// The phone clips: loaded and played only while on screen, still under reduced motion. A tap, Enter or Space pauses one.
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var play = function (v) { if (!v.src) v.src = v.dataset.clip; var p = v.play(); if (p) p.catch(function () {}); };
  var flip = function (v) { if (v.paused) { v.dataset.held = ''; play(v); } else { v.dataset.held = '1'; v.pause(); } };
  var all = [].slice.call(document.querySelectorAll('video[data-clip]'));
  all.forEach(function (v) {
    v.muted = true; v.onclick = function () { flip(v); };
    v.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(v); } };
  });
  if (!window.IntersectionObserver) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) e.target.pause(); else if (!still.matches && !e.target.dataset.held) play(e.target); });
  }, { threshold: 0.3 });
  all.forEach(function (v) { io.observe(v); });
})();
