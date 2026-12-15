// v1: the whole case as one PDF for a lawyer: cover, index, the facts, dates, witnesses and grounds, then each chosen file as a
// lettered exhibit, stamped and numbered. Made on this device with pdf-lib (vendor/, MIT); nothing is sent anywhere.
// Left out on purpose: money, tasks, calls and notes about lawyers. Those are private strategy, so they never go in a file you hand over.
(function () {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const W = 612, H = 792, M = 72, LIB = 'vendor/pdf-lib-1.17.1.min.js'; // US Letter, one inch margins
  let lib;
  const load = () => lib || (lib = new Promise((ok, no) => { const s = el('script'); s.src = LIB; s.onload = () => ok(window.PDFLib); s.onerror = () => { lib = null; s.remove(); no(new Error('lib')); }; document.body.append(s); }));
  const letter = i => (i >= 26 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);

  // Photos go through a canvas: any kind the browser can read, turned the right way up, small enough to email.
  async function photo(blob) {
    const b = await createImageBitmap(blob, { imageOrientation: 'from-image' }), k = Math.min(1, 2000 / Math.max(b.width, b.height));
    const c = el('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
    return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .86))).arrayBuffer());
  }

  // data: { title, name, date, sections: [[heading, [lines]]], exhibits: [{ name, date, type, blob() | text }] }
  async function make(data, step) {
    const L = await load(), { rgb, degrees } = L, doc = await L.PDFDocument.create();
    const reg = await doc.embedFont('Helvetica'), bold = await doc.embedFont('Helvetica-Bold');
    const ink = rgb(.09, .1, .13), grey = rgb(.38, .4, .45), rule = rgb(.8, .82, .86), probe = el('canvas').getContext('2d');
    let page, y;
    const fresh = () => { page = doc.addPage([W, H]); y = H - M; };
    const plain = s => { try { reg.encodeText(s); return true; } catch (e) { return false; } };
    const css = (size, b) => (b ? '700 ' : '400 ') + size + 'px -apple-system, "Segoe UI", "Noto Sans", sans-serif';
    const width = (s, size, b, ok) => { if (ok) return (b ? bold : reg).widthOfTextAtSize(s, size); probe.font = css(size, b); return probe.measureText(s).width; };
    async function put(s, x, size, b, colour, ok, to) { // the built-in fonts only know Latin letters; other scripts are drawn as a sharp picture of the line
      if (!s) return;
      if (ok) return to.page.drawText(s, { x, y: to.y, size, font: b ? bold : reg, color: colour });
      const c = el('canvas'), k = 4, w = width(s, size, b, false); c.width = Math.ceil(w * k) + k; c.height = Math.ceil(size * 1.6 * k);
      const g = c.getContext('2d'); g.scale(k, k); g.font = css(size, b); g.textBaseline = 'alphabetic'; g.fillStyle = colour === grey ? '#61666f' : '#171a21'; g.fillText(s, 0, size * 1.15);
      const im = await doc.embedPng(c.toDataURL('image/png')); to.page.drawImage(im, { x, y: to.y - size * .45, width: c.width / k, height: c.height / k });
    }
    function wrap(s, size, b, max) {
      const ok = plain(s), out = []; let line = '';
      // Words, then letters for anything too long to fit: web addresses, and scripts written without spaces.
      for (const word of s.split(/(?<=\s)/)) {
        if (width((line + word).trimEnd(), size, b, ok) <= max) { line += word; continue; }
        if (line.trim()) out.push(line.trimEnd()); line = '';
        if (width(word.trimEnd(), size, b, ok) <= max) { line = word; continue; }
        for (const ch of word) { if (width(line + ch, size, b, ok) > max) { out.push(line); line = ''; } line += ch; }
      }
      if (line.trim() || !out.length) out.push(line.trimEnd());
      return { ok, out };
    }
    async function para(text, { size = 11, b = false, colour = ink, after = 6, x = M, max = W - 2 * M, keep = 0 } = {}) {
      const lead = size * 1.42;
      for (const raw of String(text).replace(/\t/g, '  ').replace(/[\u0000-\u0009\u000b-\u001f​-‏‪-‮⁦-⁩﻿]/g, '').split('\n')) {
        const { ok, out } = wrap(raw, size, b, max);
        for (const line of out) { if (y - lead - keep < M) fresh(); y -= lead; await put(line, x, size, b, colour, ok, { page, y }); }
      }
      y -= after;
    }
    const heading = async t => { if (y < H - M) y -= 14; await para(t, { size: 16, b: true, after: 8, keep: 40 }); };

    const index = []; // [label, page counted from the first body page, is an exhibit]
    for (const [head, lines] of data.sections) {
      if (!lines.length) continue;
      if (!page) fresh();
      await heading(head); index.push([head, doc.getPageCount(), false]);
      for (const l of lines) await para(l);
    }

    const stamps = [];
    for (const [i, x] of data.exhibits.entries()) {
      step(i + 1, data.exhibits.length);
      const tag = tr('Exhibit') + ' ' + letter(i), first = doc.getPageCount();
      const frame = { x: 54, y: 60, w: W - 108, h: H - 60 - 78 }; // room for the stamp above and the number below
      try {
        if (x.text !== undefined) { fresh(); y -= 14; await para(x.name, { size: 16, b: true, after: 2 }); await para(x.date, { size: 10, colour: grey, after: 12 }); await para(x.text); }
        else if (x.type === 'text/plain') { const t = await (await x.blob()).text(); fresh(); y -= 14; await para(x.name, { size: 16, b: true, after: 12 }); await para(t); }
        else if (x.type === 'application/pdf') {
          const src = await L.PDFDocument.load(await (await x.blob()).arrayBuffer());
          try { src.getForm().flatten(); } catch (e) { /* no form, or one that can't be flattened */ }
          for (const p of src.getPages()) {
            const box = p.getCropBox(), turn = ((p.getRotation().angle % 360) + 360) % 360, side = turn % 180 !== 0;
            const to = doc.addPage([W, H]); page = null;
            if (!p.node.Contents()) continue; // a blank page in the original stays a blank page
            const em = await doc.embedPage(p, { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height });
            const s = Math.min(frame.w / (side ? box.height : box.width), frame.h / (side ? box.width : box.height), 1), w = box.width * s, h = box.height * s;
            const px = frame.x + (frame.w - (side ? h : w)) / 2, py = frame.y + (frame.h - (side ? w : h)) / 2;
            to.drawPage(em, { x: px + (turn === 180 ? w : turn === 270 ? h : 0), y: py + (turn === 90 ? w : turn === 180 ? h : 0), width: w, height: h, rotate: degrees(-turn) });
          }
        } else if (x.type.startsWith('image/')) {
          const im = await doc.embedJpg(await photo(await x.blob())), s = Math.min(frame.w / im.width, frame.h / im.height), to = doc.addPage([W, H]); page = null;
          to.drawImage(im, { x: frame.x + (frame.w - im.width * s) / 2, y: frame.y + (frame.h - im.height * s) / 2, width: im.width * s, height: im.height * s });
        } else throw new Error('separate');
      } catch (e) {
        if (e.status) throw e; // it never arrived, so stop: a missing exhibit must not look like a finished file
        while (doc.getPageCount() > first) doc.removePage(doc.getPageCount() - 1); // recordings, Word files and locked PDFs get a page that says where they are
        fresh(); y -= 14; await para(x.name, { size: 16, b: true, after: 2 }); await para(x.date, { size: 10, colour: grey, after: 12 }); await para(tr('This file is provided separately.'));
        x.separate = true;
      }
      index.push([tag + ': ' + x.name + (x.separate ? ' (' + tr('separate') + ')' : ''), first + 1, true]); page = null;
      for (let n = first; n < doc.getPageCount(); n++) stamps.push([doc.getPage(n), tag]);
    }

    // The front goes in last, once every page number is known. The index rows are measured first so its own length is too.
    const rows = index.map(([label, at, ex]) => ({ w: wrap(label, 11, false, W - 2 * M - 60), at, ex })), per = [[]]; let room = H - 2 * M - 50;
    for (const r of rows) { const h = r.w.out.length * 15.6 + 7; if (room < h) { per.push([]); room = H - 2 * M; } per[per.length - 1].push(r); room -= h; }
    const front = 1 + (rows.length ? per.length : 0);
    if (rows.length) for (const [n, group] of per.entries()) {
      page = doc.insertPage(n, [W, H]); y = H - M; if (!n) { await para(tr('Index'), { size: 22, b: true, after: 18 }); }
      for (const r of group) {
        const num = String(r.at + front); page.drawText(num, { x: W - M - reg.widthOfTextAtSize(num, 11), y: y - 15.6, size: 11, font: reg, color: ink });
        for (const line of r.w.out) { y -= 15.6; await put(line, M, 11, false, ink, r.w.ok, { page, y }); }
        y -= 7; page.drawLine({ start: { x: M, y: y + 2 }, end: { x: W - M, y: y + 2 }, thickness: .5, color: rule });
      }
    }
    page = doc.insertPage(0, [W, H]); y = H - 250;
    await para(data.title, { size: 30, b: true, after: 14 }); if (data.name) await para(tr('Prepared by') + ' ' + data.name, { size: 13, after: 2 });
    await para(data.date, { size: 13, colour: grey, after: 0 });
    y = M + 34; await para(tr('Prepared for legal advice. This is a summary, not a filed court document.'), { size: 10, colour: grey });

    for (const [p, tag] of stamps) { const ok = plain(tag), w = width(tag, 12, true, ok); p.drawRectangle({ x: W - 46 - w, y: H - 50, width: w + 16, height: 24, color: rgb(1, 1, 1), borderColor: ink, borderWidth: 1 }); await put(tag, W - 38 - w, 12, true, ink, ok, { page: p, y: H - 42 }); }
    const all = doc.getPages(); all.forEach((p, i) => { if (!i) return; const s = (i + 1) + ' / ' + all.length; p.drawText(s, { x: (W - reg.widthOfTextAtSize(s, 9)) / 2, y: 34, size: 9, font: reg, color: grey }); });
    doc.setTitle(data.title); doc.setCreator('Temida'); doc.setProducer('Temida'); if (data.name) doc.setAuthor(data.name);
    return new Blob([await doc.save()], { type: 'application/pdf' });
  }

  // What the case says, the same lists and order as the apps' PDF (BriefPDF in CaseData.swift).
  function sections() {
    const c = C(), join = (...p) => p.filter(Boolean).join(' · ');
    return [
      [tr('Facts'), c.facts.map(f => f.key + ': ' + f.value)],
      [tr('Deadlines'), c.timeline.map(t => join((t.due ? fmtD(t.due, DATE_S) : t.when) + ': ' + t.title, t.desc, t.rule))],
      [tr('Witnesses'), c.witnesses.map(w => join(w.name, w.role, w.date, w.statement))],
      [tr('Grounds'), c.grounds.map((g, i) => join((g.n || i + 1) + '. ' + g.title, g.sec, g.desc))],
    ];
  }

  // Opens the chooser. `papers` are { name, date, type, blob } files and { name, date, text } notes, oldest first.
  function choose(papers) {
    load().catch(() => {}); // start fetching while they choose
    const dlg = el('dialog', 'author-dlg law-dlg call-dlg'), h = el('h2', '', tr('Make a PDF')), body = el('div', 'ground-inner'), say = el('p', 'file-say'), row = el('div', 'author-btns');
    const go = el('button', 'primary', tr('Make PDF')), close = el('button', '', tr('Close')); h.id = 'pdfDlgT'; h.tabIndex = -1; h.autofocus = true; dlg.setAttribute('aria-labelledby', h.id); go.type = close.type = 'button'; say.setAttribute('role', 'status');
    body.append(el('p', 'law-src', tr('One file for a lawyer: your case, an index, and the papers you tick as exhibits. Money, tasks and calls stay out.')));
    const box = (text, sub, on) => { const l = el('label', 'pdf-pick'), i = el('input'), t = el('span'); i.type = 'checkbox'; i.checked = on; t.append(el('span', 'call-name', text), el('span', 'call-sub', sub)); l.append(i, t); body.append(l); return i; };
    const secs = sections().filter(s => s[1].length), secBoxes = secs.map(s => box(s[0], String(s[1].length), true));
    const paperBoxes = papers.map(p => box(p.name, p.date + (p.text !== undefined ? ' · ' + tr('Note') : ''), p.text === undefined)); // notes are often private, so they start unticked
    close.onclick = () => dlg.close(); dlg.addEventListener('close', () => dlg.remove());
    go.onclick = async () => {
      const exhibits = papers.filter((_, i) => paperBoxes[i].checked), picked = secs.filter((_, i) => secBoxes[i].checked);
      if (!exhibits.length && !picked.length) { say.textContent = tr('Tick at least one thing.'); return; }
      go.disabled = true; say.classList.remove('err'); say.textContent = tr('Making the PDF');
      try {
        const u = (await _sb.auth.getUser()).data.user, day = new Date(), iso = new Date(day - day.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
        const out = await make({ title: C().title === 'Brief' ? tr('Case file') : C().title, // 'Brief' is only the stand-in for a case with no name
          name: ((u || {}).user_metadata || {}).full_name || '', date: fmtD(iso, { month: 'long', day: 'numeric', year: 'numeric' }), sections: picked, exhibits: exhibits.map(x => ({ ...x })) },
          (n, of) => { say.textContent = tr('Making the PDF') + ' (' + n + ' / ' + of + ')'; });
        const url = URL.createObjectURL(out), a = el('a'); a.href = url; a.download = 'Case file ' + iso + '.pdf'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 600000);
        say.textContent = tr('Done. It is in your downloads.');
      } catch (e) { console.error(e); say.classList.add('err'); say.textContent = tr('That did not work. Check your connection and try again.'); }
      go.disabled = false;
    };
    row.append(close, go); dlg.append(h, body, say, row); document.body.append(dlg); dlg.showModal();
  }
  window.temidaPdf = { choose, make };
})();
