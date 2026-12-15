// temidaT reads only each language's `auth` block, so every UI string author.js, law.js and calls.js pass to tr() must live there.
// No browser, no account. Run: node tests/web/i18n.mjs
import assert from 'node:assert/strict'; import fs from 'fs';
const web = new URL('../../web/', import.meta.url);
const T = JSON.parse(fs.readFileSync(new URL('i18n.json', web), 'utf8'));
const src = ['author.js', 'law.js', 'calls.js'].map(f => fs.readFileSync(new URL(f, web), 'utf8')).join('\n');
const used = new Set([...src.matchAll(/tr\('([^']+)'\)/g), ...src.matchAll(/(?:label|edit): '([^']+)'/g), ...src.matchAll(/\['\w+', '([^']+)'/g), ...src.matchAll(/\['(Edit|Remove)'/g)].map(m => m[1]));
['What to say', 'What to ask', 'Why them'].forEach(s => used.add(s)); // calls.js looks these up by label
for (const [lang, t] of Object.entries(T)) {
  const stray = Object.keys(t).filter(k => /^[A-Z]/.test(k));
  assert.deepEqual(stray, [], `${lang}: UI strings outside auth are never read`);
  const missing = [...used].filter(s => /^[A-Z]/.test(s) && !/^[A-Z_]+$/.test(s) && !(s in t.auth));
  assert.deepEqual(missing, [], `${lang}: no translation`);
}
// The landing: every data-i key has text in every language, and no language keeps a key the page dropped.
const keys = [...new Set([...fs.readFileSync(new URL('index.html', web), 'utf8').matchAll(/data-i="(\w+)"/g)].map(m => m[1]))].sort();
for (const [lang, t] of Object.entries(T)) assert.deepEqual(Object.keys(t).filter(k => k !== 'auth').sort(), keys, `${lang}: landing text`);
console.log(`i18n ok: ${used.size} strings, ${Object.keys(T).length} languages`);
