// v1: the law library. Public statute text from law.json, read and searched on this page; nothing is sent anywhere.
// Statute text and summaries stay in English; only the labels are translated. law.json holds public law only, never case content.
(function () {
  const page = document.querySelector('.page'), main = page && page.querySelector(':scope > main');
  if (!main) return;
  // A deadline worked out from one Limitation Act section, and the sections to read with it. Reading only:
  // whether time stops under s. 25 is a legal question, so nothing here touches a date.
  const READ_WITH = { 6: ['6', '8', '19', '25'], 21: ['21', '25'] };
  let acts = [], notices = [], failed = false;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const en = n => { n.lang = 'en'; return n; };
  const link = (href, text) => Object.assign(el('a', '', text), { href, target: '_blank', rel: 'noopener' });
  const day = iso => new Date(iso + 'T12:00').toLocaleDateString(document.documentElement.lang || undefined, { dateStyle: 'medium' });

  // One section: our summary in a box, then the statute, then where it came from.
  function body(act, s) {
    const box = el('div', 'ground-inner');
    const plain = el('div', 'law-plain');
    plain.append(el('b', 'law-lbl', tr('In plain words')), en(el('p', '', s.plain)));
    const text = el('div', 'law-text');
    text.append(el('b', 'law-lbl', tr('Statute text')));
    s.text.forEach(l => {
      const p = en(el('p', l.m ? 'law-m' : 'law-l' + (l.d ? ' law-d' + l.d : '')));
      if (l.m) p.textContent = l.m;
      else { if (l.l) p.append(el('span', 'law-no', l.l), ' '); p.append(el('span', '', l.t)); }
      text.append(p);
    });
    if (s.extract) text.append(el('p', 'law-src', tr('Extract only. The source has the full section.')));
    const src = el('p', 'law-src');
    src.append(en(el('span', '', s.cite)), el('br'), tr('Source') + ': ', link(s.url, act.source), ' · ');
    if (act.checked) src.append(tr('Checked against') + ': ', link(act.checked.url, act.checked.source), ', ' + day(act.current));
    else src.append(tr('Current to') + ': ' + day(act.current));
    box.append(plain, text, src);
    return box;
  }

  // The same section in a dialog, so a half-filled deadline form or the place on the page is not lost.
  function read(act, s) {
    const dlg = el('dialog', 'author-dlg law-dlg'), close = el('button', 'primary', tr('Close')), row = el('div', 'author-btns');
    const h = en(el('h2', '', act.title + ', s. ' + s.n + ': ' + s.h));
    h.id = 'lawDlgT'; dlg.setAttribute('aria-labelledby', h.id);
    h.tabIndex = -1; h.autofocus = true; // otherwise focus lands on the source link and the dialog opens at the bottom
    close.type = 'button'; close.addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => dlg.remove());
    row.append(close);
    dlg.append(h, body(act, s), el('p', 'law-src', tr('Planning aid, not legal advice.')), row);
    document.body.appendChild(dlg);
    dlg.showModal();
  }

  // Buttons for the sections behind a stored cite such as "Limitation Act (BC) s. 6(1): ...". author.js uses it in the deadline form.
  function links(cite) {
    const m = /^Limitation Act \(BC\) s\. (\d+)/.exec(cite || ''), act = acts.find(a => a.id === 'limitation-act');
    if (!act || !m || !READ_WITH[m[1]]) return null;
    const row = el('div', 'law-links');
    row.append(el('span', '', tr('Read the law') + ':'));
    READ_WITH[m[1]].forEach(n => {
      const s = act.sections.find(x => x.n === n), b = en(el('button', '', 's. ' + n));
      b.type = 'button'; b.title = s.h; b.setAttribute('aria-label', act.title + ', s. ' + n + ': ' + s.h);
      b.addEventListener('click', e => { e.stopPropagation(); read(act, s); });
      row.append(b);
    });
    return row;
  }
  window.temidaLaw = { links };

  // Under each saved deadline that follows a rule. script.js rebuilds the list, so this runs again whenever it changes.
  const timeline = document.getElementById('timeline');
  function linkTimeline() {
    if (timeline) timeline.querySelectorAll('.tl-rule').forEach(r => {
      if (r.nextElementSibling && r.nextElementSibling.matches('.law-links')) r.nextElementSibling.remove();
      const row = links(r.textContent);
      if (row) r.after(row);
    });
  }
  if (timeline) new MutationObserver(linkTimeline).observe(timeline, { childList: true });

  const sec = el('section', 'shell-sec law'), hd = el('div', 'section-hd'), title = el('span', 'lbl'), note = el('p', 'law-note');
  const search = el('input', 'case-search'), count = el('p', 'law-src'), list = el('div'), foot = el('div', 'law-foot');
  sec.id = 'law'; title.id = 'lawT'; sec.setAttribute('aria-labelledby', 'lawT');
  title.setAttribute('role', 'heading'); title.setAttribute('aria-level', '2'); title.tabIndex = -1;
  search.type = 'search'; count.setAttribute('role', 'status');
  hd.append(title); sec.append(hd, note, search, count, list, foot);
  main.after(sec);

  // The way in: next to the page's own tabs when it has them, otherwise in the header strip.
  const tab = [...page.querySelectorAll('.tab-btn')].find(b => b.getClientRects().length);
  const go = el('button', tab ? 'tab-btn' : 'strip-btn law-btn');
  go.type = 'button'; go.id = 'lawBtn';
  go.addEventListener('click', () => {
    sec.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    (matchMedia('(hover: hover)').matches ? search : title).focus({ preventScroll: true }); // on a phone the keyboard would cover the list
  });
  if (tab) tab.parentElement.append(go); else document.querySelector('.strip .print-btn').before(go);

  const flat = t => t.toLowerCase().replace(/’/g, "'");
  function filter() {
    const words = flat(search.value).split(/\s+/).filter(Boolean);
    // a number matches whole ("8" is not "18"), a word matches anywhere
    const tests = words.map(w => /^[\d.]+$/.test(w) ? (re => t => re.test(t))(new RegExp('(^|[^\\d.])' + w.replace(/\./g, '\\.') + '(?!\\d)')) : t => t.includes(w));
    let n = 0;
    list.querySelectorAll('.law-act').forEach(group => {
      let any = false;
      group.querySelectorAll('.law-sec').forEach(d => {
        const hit = tests.every(t => t(d.hay));
        d.classList.toggle('case-hide', !hit);
        if (hit) { any = true; n++; }
      });
      group.classList.toggle('case-hide', !any);
    });
    count.textContent = !words.length || !acts.length ? '' : n ? tr('Sections found') + ': ' + n : tr('Nothing matches. Try fewer words.');
  }
  search.addEventListener('input', filter);

  function render() {
    const open = new Set([...list.querySelectorAll('.law-sec[open]')].map(d => d.id));
    go.textContent = title.textContent = tr('Law');
    note.textContent = tr('Statute text is copied word for word from official sources. The plain summaries are ours.') + ' ' + tr('Planning aid, not legal advice.');
    search.placeholder = tr('Search the law'); search.setAttribute('aria-label', search.placeholder);
    list.textContent = foot.textContent = '';
    if (failed) list.append(el('p', 'law-note', tr('The law library did not load. Reload to try again.')));
    acts.forEach(act => {
      const group = el('div', 'law-act');
      group.append(en(el('h3', '', act.title)));
      act.sections.forEach(s => {
        const d = el('details', 'ground law-sec'), sum = en(el('summary', 'ground-hd'));
        sum.append(el('span', 'ground-n', 's. ' + s.n), el('span', 'ground-title', s.h));
        d.id = 'law-' + s.id; d.open = open.has(d.id);
        d.hay = flat([act.title, s.cite, s.n, s.h, s.plain, ...s.text.map(l => l.m || (l.l || '') + ' ' + l.t)].join(' '));
        d.append(sum, body(act, s)); group.append(d);
      });
      list.append(group);
    });
    if (notices.length) foot.append(el('b', 'law-lbl', tr('Sources and licences')));
    notices.forEach(t => { // plain text with bare web addresses turned into links
      const p = en(el('p', 'law-src'));
      t.split(/(https?:\/\/\S*[\w/])/).forEach((part, i) => p.append(i % 2 ? link(part, part) : part));
      foot.append(p);
    });
    filter(); linkTimeline();
  }
  document.addEventListener('themis-lang', render);

  fetch('law.json?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => { acts = j.acts; notices = j.notices; }).catch(() => { failed = true; }).then(render);
})();
