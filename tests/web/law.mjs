// The law library's data and wiring. No browser, no account. Run: node tests/web/law.mjs
import assert from 'node:assert/strict'; import fs from 'fs';
const web = new URL('../../web/', import.meta.url);
const read = f => fs.readFileSync(new URL(f, web), 'utf8');
const { acts, notices } = JSON.parse(read('law.json'));
const want = { charter: '1 7 8 9 10 12 15 24', 'criminal-code': '25 26 495 529 529.1 529.2 529.3', 'limitation-act': '1 6 8 19 21 25', 'mental-health-act': '28' };
assert.deepEqual(Object.fromEntries(acts.map(a => [a.id, a.sections.map(s => s.n).join(' ')])), want);
for (const a of acts) {
  assert.ok(a.title && a.source, a.id);
  assert.match(a.current, /^\d{4}-\d\d-\d\d$/);
  for (const s of a.sections) {
    assert.equal(s.id, a.id + '-' + s.n);
    assert.ok(s.cite.includes('s. ' + s.n), s.id + ': citation');
    assert.ok(s.h && s.text.length && s.text.every(l => l.t || l.m), s.id);
    assert.match(s.url, /^https:\/\/(www\.legislation\.gov\.uk|laws-lois\.justice\.gc\.ca|www\.bclaws\.gov\.bc\.ca)\//);
    assert.ok(s.plain && !/[–—]/.test(s.plain), s.id + ': summary');
  }
}
// The King's Printer Licence requires this statement wherever BC statutes are shown.
assert.ok(notices.some(n => n.includes("King's Printer Licence") && n.includes('THESE MATERIALS ARE NOT AN OFFICIAL VERSION.')));
// Every Limitation Act rule in author.js links to sections that exist here, starting with the one it cites.
const readWith = new Function('return ' + read('law.js').match(/READ_WITH = (\{.*?\});/)[1])();
const lim = want['limitation-act'].split(' ');
for (const [, n] of read('author.js').matchAll(/cite: 'Limitation Act \(BC\) s\. (\d+)/g)) {
  assert.equal((readWith[n] || [])[0], n, 's. ' + n + ' has no link');
  assert.ok(readWith[n].every(x => lim.includes(x)));
}
const publish = read('deploy.sh').match(/PUBLISH=\(([\s\S]*?)\)/)[1].split(/\s+/);
assert.ok(publish.includes('law.js') && publish.includes('law.json'), 'deploy.sh publishes the library');
console.log('law ok: ' + acts.reduce((n, a) => n + a.sections.length, 0) + ' sections');
