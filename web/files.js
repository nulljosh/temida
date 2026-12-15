// v1: the paper itself. Letters, photos, recordings and statements, kept with the case in the owner's private storage
// (jaybulb-api src/brief-files.js). Written notes (brief_documents, except the call list) sit in the same list.
(function () {
  const page = document.querySelector('.page'), main = page && page.querySelector(':scope > main');
  if (!main || !window._sb || !window._userId) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const ACCEPT = '.pdf,.doc,.docx,.xlsx,.rtf,.txt,.csv,.eml,.png,.jpg,.jpeg,.webp,.gif,.heic,.heif,.mp3,.m4a,.aac,.wav,.mp4,.mov', MAX = 20e6;
  // Some systems hand over a file with no type; the server wants one.
  const BY_EXT = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', rtf: 'application/rtf', txt: 'text/plain', csv: 'text/csv', eml: 'message/rfc822', heic: 'image/heic', heif: 'image/heif', m4a: 'audio/mp4', mov: 'video/quicktime' };
  const VIEW = /^(application\/pdf|text\/plain|image\/(png|jpeg|webp|gif)|audio\/|video\/mp4)/; // the browser shows these itself; the rest download
  const size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB';
  let files = null, sec, list, count, say, pick, add, pdf;

  async function api(method, path, body) {
    const { data } = await _sb.auth.getSession();
    const r = await fetch(API_URL + '/brief-files' + path, { method, body, headers: { Authorization: 'Bearer ' + (data.session || {}).access_token } });
    if (!r.ok) throw Object.assign(new Error(), { status: r.status });
    return r;
  }
  const tell = (text, bad) => { say.textContent = text; say.classList.toggle('err', !!bad); };

  async function load() {
    try { files = await (await api('GET', '')).json(); } catch (e) { files = null; }
    render();
  }

  async function upload(picked) {
    const bad = [], all = [...picked]; add.disabled = true;
    for (const [i, f] of all.entries()) {
      tell(tr('Saving') + ' ' + f.name + (all.length > 1 ? ' (' + (i + 1) + ' / ' + all.length + ')' : ''));
      const type = f.type || BY_EXT[f.name.split('.').pop().toLowerCase()] || '';
      try {
        if (f.size > MAX) throw { status: 413 };
        const form = new FormData(); form.append('file', new Blob([f], { type }), f.name);
        files = [await (await api('POST', '', form)).json(), ...(files || [])];
      } catch (e) {
        bad.push(f.name + ': ' + tr(e.status === 413 ? 'too big, 20 MB a file at most' : e.status === 415 ? 'that kind of file can\'t be kept here' : 'did not save, try again'));
      }
    }
    add.disabled = false; pick.value = ''; render();
    tell(bad.length ? bad.join('. ') : tr('Saved'), bad.length);
  }

  async function openFile(f) {
    // The tab has to open inside the click, before the file arrives, or the browser blocks it.
    const tab = VIEW.test(f.type) ? window.open('', '_blank') : null;
    if (tab) tab.opener = null;
    tell(tr('Opening') + ' ' + f.name);
    try {
      const url = URL.createObjectURL(new Blob([await (await api('GET', '/' + f.id)).arrayBuffer()], { type: f.type }));
      if (tab) tab.location = url; else Object.assign(document.createElement('a'), { href: url, download: f.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 600000); tell('');
    } catch (e) { if (tab) tab.close(); tell(tr('That did not open. Check your connection and try again.'), true); }
  }
  async function remove(f, b) {
    if (!confirm(tr('Delete this file for good?') + '\n' + f.name)) return;
    b.disabled = true;
    try { await api('DELETE', '/' + f.id); files = files.filter(x => x.id !== f.id); render(); tell(tr('Deleted')); add.focus(); }
    catch (e) { b.disabled = false; tell(tr('That did not delete. Try again.'), true); }
  }
  function openNote(d) {
    const dlg = el('dialog', 'author-dlg law-dlg call-dlg'), h = el('h2', '', d.title), body = el('div', 'ground-inner'), part = el('div', 'call-part'), row = el('div', 'author-btns'), close = el('button', 'primary', tr('Close'));
    h.id = 'noteDlgT'; h.tabIndex = -1; h.autofocus = true; dlg.setAttribute('aria-labelledby', h.id); close.type = 'button'; close.onclick = () => dlg.close();
    part.append(el('p', '', d.text)); body.append(el('p', 'law-src', fmtD(d.date, DATE_S)), part); row.append(close);
    dlg.addEventListener('close', () => dlg.remove()); dlg.append(h, body, row); document.body.append(dlg); dlg.showModal();
  }

  function build() {
    sec = el('section', 'shell-sec files'); sec.id = 'files'; sec.setAttribute('aria-labelledby', 'filesT');
    const hd = el('div', 'section-hd'), title = el('span', 'lbl'); title.id = 'filesT'; title.setAttribute('role', 'heading'); title.setAttribute('aria-level', '2'); count = el('span', 'call-count'); hd.append(title, count);
    list = el('div', 'call-list'); say = el('p', 'file-say'); say.setAttribute('role', 'status');
    pick = el('input'); pick.type = 'file'; pick.multiple = true; pick.accept = ACCEPT; pick.hidden = true; pick.onchange = () => pick.files.length && upload(pick.files);
    add = el('button', 'file-add'); add.type = 'button'; add.onclick = () => pick.click();
    pdf = el('button', 'file-add file-pdf'); pdf.type = 'button'; pdf.onclick = () => temidaPdf.choose(papers());
    const btns = el('div', 'file-btns'); btns.append(add, pdf); sec.append(hd, list, btns, pick, say);
    sec.addEventListener('dragover', e => { e.preventDefault(); sec.classList.add('drop'); });
    sec.addEventListener('dragleave', e => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('drop'); });
    sec.addEventListener('drop', e => { e.preventDefault(); sec.classList.remove('drop'); if (e.dataTransfer.files.length) upload(e.dataTransfer.files); });
    const calls = document.getElementById('calls'); if (calls) calls.after(sec); else main.prepend(sec);
  }

  const notes = () => _docs.filter(d => !/^Call \d+: /i.test(d.title || ''));
  // Everything that can be an exhibit, oldest first. casefile.js letters them in this order.
  const papers = () => [...files.map(f => ({ at: f.created_at.slice(0, 10), name: f.name, type: f.type, blob: async () => (await api('GET', '/' + f.id)).blob() })),
                        ...notes().map(d => ({ at: d.date, name: d.title, text: d.text }))].sort((a, b) => a.at < b.at ? -1 : 1).map(p => ({ ...p, date: fmtD(p.at, DATE_S) }));

  function render() {
    if (!files) { if (sec) { sec.remove(); sec = null; } return; } // signed out, offline, or a server without files yet
    if (!sec) build();
    const written = document.getElementById('documentsList') ? [] : notes();
    document.getElementById('filesT').textContent = tr('Files'); add.textContent = tr('Add files'); pdf.textContent = tr('Make a PDF');
    count.textContent = files.length + written.length || ''; list.textContent = ''; list.hidden = !(files.length + written.length);
    const rows = [...files.map(f => ({ at: f.created_at.slice(0, 10), name: f.name, sub: size(f.size), open: () => openFile(f), file: f })),
                  ...written.map(d => ({ at: d.date, name: d.title, sub: tr('Note'), open: () => openNote(d) }))].sort((a, b) => b.at < a.at ? -1 : 1);
    rows.forEach(r => {
      const row = el('div', 'file-row'), b = el('button', 'call-open'); b.type = 'button'; b.onclick = r.open;
      b.append(el('span', 'call-name', r.name), el('span', 'call-sub', fmtD(r.at, DATE_S) + ' · ' + r.sub)); row.append(b);
      if (r.file) { const x = el('button', 'file-del', tr('Delete')); x.type = 'button'; x.setAttribute('aria-label', tr('Delete') + ': ' + r.name); x.onclick = () => remove(r.file, x); row.append(x); }
      list.append(row);
    });
  }
  document.addEventListener('temida-data', render); document.addEventListener('themis-lang', render);
  load();
})();
