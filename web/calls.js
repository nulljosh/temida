// v1: the call list. Any file titled "Call 3: Name, 604-555-0100 (note)" becomes a row: open it for the script, check it off when done.
// SAY, ASK and WHY at the start of a line in the file become headings. Done and notes are saved with the lawyer statuses.
(function () {
  const page = document.querySelector('.page'), main = page && page.querySelector(':scope > main');
  if (!main) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const PHONE = /(?:\+?1[-. ])?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}/, KEY = t => 'call:' + t;
  const HEADS = { SAY: 'What to say', ASK: 'What to ask', WHY: 'Why them' };

  function parse(d) {
    const m = /^Call (\d+): *(.+)$/i.exec(d.title || '');
    if (!m) return null;
    const phone = (PHONE.exec(m[2]) || [''])[0], note = (/\(([^()]*)\)\s*$/.exec(m[2]) || ['', ''])[1];
    const name = m[2].replace(/\(([^()]*)\)\s*$/, '').replace(phone, '').replace(/[,\s]+$/, '');
    return { n: +m[1], key: KEY(d.title), name, phone, note, text: d.text || '' };
  }
  // The file as [heading, lines]. Text before the first label has no heading.
  function parts(text) {
    const out = [['', []]];
    text.split('\n').forEach(line => {
      const m = /^(SAY|ASK|WHY)[A-Z ]*:\s*(.*)$/.exec(line);
      if (m) out.push([HEADS[m[1]], m[2] ? [m[2]] : []]); else out[out.length - 1][1].push(line);
    });
    return out.map(([h, l]) => [h, l.join('\n').trim()]).filter(p => p[1]);
  }
  const isDone = c => _lawyerStatuses[c.key] === 'done';
  let calls = [], sec, list, title, count, go;

  async function save(c, patch) {
    const row = { user_id: _userId, lawyer_id: c.key, status: _lawyerStatuses[c.key] || 'none', notes: _lawyerNotes[c.key] || '', ...patch };
    const r = await _sb.from('brief_lawyer_status').upsert(row);
    if (r && r.error) return false;
    _lawyerStatuses[c.key] = row.status; _lawyerNotes[c.key] = row.notes;
    return true;
  }

  function open(c) {
    const dlg = el('dialog', 'author-dlg law-dlg call-dlg'), h = el('h2', '', c.name), form = el('div', 'ground-inner');
    h.id = 'callDlgT'; h.tabIndex = -1; h.autofocus = true; dlg.setAttribute('aria-labelledby', h.id);
    if (c.note) form.append(el('p', 'law-src', c.note));
    if (c.phone) { const a = el('a', 'call-tel', tr('Call') + ' ' + c.phone); a.href = 'tel:' + c.phone.replace(/[^\d+]/g, ''); form.append(a); }
    parts(c.text).forEach(([head, body]) => { const b = el('div', 'call-part'); if (head) b.append(el('h3', '', tr(head))); b.append(el('p', '', body)); form.append(b); });
    const lab = el('label', 'call-part'), notes = el('textarea'), err = el('p', 'err');
    lab.append(el('h3', '', tr('Notes from the call')), notes); notes.rows = 3; notes.value = _lawyerNotes[c.key] || ''; err.setAttribute('role', 'alert');
    form.append(lab, err);
    const row = el('div', 'author-btns'), copy = el('button', '', tr('Copy script')), done = el('button', 'primary', isDone(c) ? tr('Not done yet') : tr('Mark as done')), close = el('button', '', tr('Close'));
    [copy, done, close].forEach(b => { b.type = 'button'; });
    const fail = () => { err.textContent = tr('That did not save. Check your connection and try again.'); };
    copy.onclick = () => navigator.clipboard.writeText(c.text).then(() => { copy.textContent = tr('Copied'); });
    done.onclick = async () => { done.disabled = true; if (await save(c, { status: isDone(c) ? 'none' : 'done', notes: notes.value.trim() })) { dlg.close(); render(); } else { done.disabled = false; fail(); } };
    // Closing keeps what was typed: save first, and stay open if that fails.
    const leave = async () => { if (notes.value.trim() === (_lawyerNotes[c.key] || '') || await save(c, { notes: notes.value.trim() })) dlg.close(); else fail(); };
    close.onclick = leave;
    dlg.addEventListener('cancel', e => { e.preventDefault(); leave(); });
    dlg.addEventListener('close', () => dlg.remove());
    row.append(copy, close, done); dlg.append(h, form, row); document.body.append(dlg); dlg.showModal();
  }

  function build() {
    sec = el('section', 'shell-sec calls'); sec.id = 'calls'; title = el('span', 'lbl'); title.id = 'callsT'; title.tabIndex = -1;
    title.setAttribute('role', 'heading'); title.setAttribute('aria-level', '2'); sec.setAttribute('aria-labelledby', 'callsT');
    const hd = el('div', 'section-hd'); count = el('span', 'call-count'); hd.append(title, count); list = el('div', 'call-list'); sec.append(hd, list);
    main.prepend(sec);
    const tab = [...page.querySelectorAll('.tab-btn')].find(b => b.getClientRects().length);
    go = el('button', tab ? 'tab-btn' : 'strip-btn law-btn'); go.type = 'button'; go.id = 'callsBtn';
    go.onclick = () => { sec.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); title.focus({ preventScroll: true }); };
    if (tab) tab.parentElement.append(go); else document.querySelector('.strip .print-btn').before(go);
  }

  function render() {
    calls = _docs.map(parse).filter(Boolean).sort((a, b) => a.n - b.n);
    if (!calls.length) { if (sec) { sec.remove(); go.remove(); sec = null; } return; }
    const first = !sec; if (first) build();
    const left = calls.filter(c => !isDone(c)).length;
    title.textContent = go.textContent = tr('Calls'); count.textContent = (calls.length - left) + ' / ' + calls.length;
    list.textContent = '';
    calls.forEach(c => {
      const row = el('div', 'call-row' + (isDone(c) ? ' done' : '')), box = el('button', 'call-box'), b = el('button', 'call-open');
      box.type = b.type = 'button'; box.setAttribute('role', 'checkbox'); box.setAttribute('aria-checked', isDone(c)); box.setAttribute('aria-label', tr('Mark as done') + ': ' + c.name);
      box.onclick = async () => { box.disabled = true; if (await save(c, { status: isDone(c) ? 'none' : 'done' })) { render(); list.children[calls.findIndex(x => x.key === c.key)].firstChild.focus(); } else { box.disabled = false; open(c); document.querySelector('.call-dlg .err').textContent = tr('That did not save. Check your connection and try again.'); } };
      b.append(el('span', 'call-name', c.name)); const sub = [c.phone, c.note].filter(Boolean).join(' · '); if (sub) b.append(el('span', 'call-sub', sub));
      b.onclick = () => open(c); row.append(box, b); list.append(row);
    });
    if (first && location.hash === '#calls') sec.scrollIntoView();
  }
  document.addEventListener('temida-data', render); document.addEventListener('themis-lang', render);
  render();
})();
