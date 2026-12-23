// Landing translations. English lives in index.html; the other languages swap text in by selector.
// Picks ?lang=, then the saved choice, then the browser language. The sign-in modal, onboarding and the signed-in shell are translated too.
(function () {
  // Landing text carries data-i="key"; data-ih says how to write it: text (default), label (aria-label + title) or h1 (one span per line).
  var SLOTS = [].slice.call(document.querySelectorAll('[data-i]')).map(function (el) { return [el.dataset.i, el, el.dataset.ih]; });
  // Translations live in i18n.json (landing slots by key, sign-in strings keyed by their English text).
  // English never fetches it.
  var LANGS = ['fr', 'es', 'zh-Hans', 'zh-Hant', 'pa'], T = {}, cur = 'en', loading;
  function load() {
    return loading || (loading = fetch('i18n.json?v=19').then(function (r) { return r.json(); }).then(function (j) { T = j; }).catch(function () {}));
  }
  // Sign-in modal: static text translated by its English source; auth.js calls temidaT() for the rest.
  var AUTH = [['#authModalClose', 'label'], ['#authEmail', 'ph'], ['#authFormEmail .auth-btn'], ['#authPassword', 'ph'],
    ['#authFormPass .auth-btn[type=submit]'], ['#authSignup'], ['#authForgot'], ['#authBack'], ['.auth-footer'], ['#authTitle'], ['#authSub']];
  window.temidaT = function (s) { return ((T[cur] || {}).auth || {})[s] || s; };
  // Translate a block of plain markup (onboarding, empty state): leaf text and placeholders, English kept in data-en.
  window.temidaTree = function (root) {
    if (!root) return;
    root.querySelectorAll('h1, p, b, span, button, div, input[placeholder]').forEach(function (n) {
      if (n.tagName === 'INPUT') { n.dataset.en = n.dataset.en || n.placeholder; n.placeholder = window.temidaT(n.dataset.en); return; }
      if (n.children.length || !n.textContent.trim()) return;
      n.dataset.en = n.dataset.en || n.textContent; n.textContent = window.temidaT(n.dataset.en);
    });
  };
  // Signed-in shell: swap fixed labels in place. Only text that equals a known English label is touched, so case content
  // never changes. `only` limits a pass to label elements (used on the database markup); SKIP is where script.js renders data.
  var SKIP = '#facts,#grounds-case,#grounds-money,#scenarios,#stackRows,#lawyers,#timeline,#checklist,#journalList,#documentsList,#scaleBands,#scriptText,#leverage-widget,#trajectory';
  var FRAG = '.tab-btn,.section-hd b,.section-hd .lbl,.section-hd .hint,.lbl,.hint,.k,.na-lbl,.l-lbl,.defeats,button,textarea,input';
  var seenT = new WeakMap(), seenA = new WeakMap();
  window.temidaApp = function (root, only) {
    if (!root) return;
    var w = document.createTreeWalker(root, 4), n, nodes = [];
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (n) {
      var p = n.parentNode, rec = seenT.get(n), cur = n.nodeValue;
      if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) || p.closest(SKIP) || (only && !p.matches(only))) return;
      if (rec && rec[1] === cur) cur = rec[0];
      var k = cur.trim(), v = k && window.temidaT(k);
      if (!k || (v === k && !rec)) return;
      var out = cur.replace(k, function () { return v; });
      seenT.set(n, [cur, out]); n.nodeValue = out;
    });
    [root].concat([].slice.call(root.querySelectorAll('[title],[aria-label],[placeholder]'))).forEach(function (e) {
      if (e.closest(SKIP) || (only && !e.matches(only))) return;
      var r = seenA.get(e) || {};
      ['title', 'aria-label', 'placeholder'].forEach(function (a) {
        var cur = e.getAttribute(a), rec = r[a];
        if (cur === null) return;
        if (rec && rec[1] === cur) cur = rec[0];
        var v = window.temidaT(cur);
        if (v === cur && !rec) return;
        e.setAttribute(a, v); r[a] = [cur, v]; seenA.set(e, r);
      });
    });
  };
  // script.js calls this once it has rendered; apply() calls it on every language change.
  window.temidaShell = function () {
    ['.strip', '#twPanel', '.page footer'].forEach(function (q) { window.temidaApp(document.querySelector(q)); });
    ['.page header.hero', '.page main'].forEach(function (q) { window.temidaApp(document.querySelector(q), FRAG); });
  };
  var lastText = function (el) { for (var n = el.lastChild; n; n = n.previousSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return n; };
  var en = {};
  function read(how, el) {
    if (how === 'alt') return el.alt;
    if (how === 'label' || how === 'aria') return el.getAttribute('aria-label');
    if (how === 'h1') return [].map.call(el.children, function (c) { return c.textContent; }).join('|');
    if (how === 'last') return lastText(el).nodeValue;
    if (how === 'ph') return el.placeholder;
    return el.textContent;
  }
  function write(how, el, v) {
    if (how === 'alt') el.alt = v;
    else if (how === 'aria') el.setAttribute('aria-label', v);
    else if (how === 'label') { el.setAttribute('aria-label', v); el.title = v; }
    else if (how === 'h1') { el.textContent = ''; v.split('|').forEach(function (s, i) { if (i) el.appendChild(document.createTextNode(' ')); el.appendChild(document.createElement('span')).textContent = s; }); }
    else if (how === 'last') lastText(el).nodeValue = v;
    else if (how === 'ph') el.placeholder = v;
    else el.textContent = v;
  }
  SLOTS.forEach(function (s) { if (!(s[0] in en)) en[s[0]] = read(s[2], s[1]); });
  var authEn = AUTH.map(function (a) { var el = document.querySelector(a[0]); return el && read(a[1], el); });
  function apply(lang) {
    cur = lang;
    var t = T[lang] || {};
    document.documentElement.lang = LANGS.indexOf(lang) > -1 ? lang : 'en';
    window.temidaTree(document.getElementById('emptyState')); window.temidaTree(document.getElementById('onboard')); window.temidaShell();
    AUTH.forEach(function (a, i) { var el = document.querySelector(a[0]); if (el && authEn[i]) write(a[1], el, window.temidaT(authEn[i])); });
    SLOTS.forEach(function (s) { write(s[2], s[1], t[s[0]] || en[s[0]]); });
    document.dispatchEvent(new Event('themis-lang'));
  }
  function pick() {
    var q = new URLSearchParams(location.search).get('lang'), saved;
    try { saved = localStorage.getItem('themis-lang'); } catch (e) {}
    var want = [q, saved].concat(navigator.languages || [navigator.language]);
    for (var i = 0; i < want.length; i++) {
      var w = (want[i] || '').toLowerCase();
      if (!w) continue;
      if (w === 'en' || w.indexOf('en-') === 0) return 'en';
      if (w.indexOf('zh') === 0) return /hant|tw|hk|mo/.test(w) ? 'zh-Hant' : 'zh-Hans';
      var base = w.split('-')[0];
      if (LANGS.indexOf(base) > -1) return base;
    }
    return 'en';
  }
  var sel = document.getElementById('lang'), lang = pick();
  if (sel) {
    sel.value = lang;
    sel.addEventListener('change', function () {
      try { localStorage.setItem('themis-lang', sel.value); } catch (e) {}
      if (sel.value === 'en') apply('en'); else load().then(function () { apply(sel.value); });
    });
  }
  if (lang !== 'en') load().then(function () { apply(lang); });
})();
