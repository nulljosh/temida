// The one drawing behind every Temida icon and mark. Run: node tools/gen_icon.mjs
// Needs Chrome and puppeteer-core (not a repo dependency): PUPPETEER=/path/to/puppeteer-core node tools/gen_icon.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const root = new URL('../', import.meta.url).pathname;
const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER || 'puppeteer-core');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Keep in step with brand/tokens.css and brand/BRAND.md.
const SKY = '#7ea2d8', SLATE = '#3a5788', NIGHT = '#15223f', ACCENT = '#2f4873', ACCENT_DARK = '#a3bfea';
const f = n => +n.toFixed(1);

// A continuous corner (superellipse), the same shape iOS cuts, so the web copies match the app.
function squircle(n = 4.1) {
  let d = '';
  for (let i = 0; i < 360; i += 3) {
    const a = i * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    d += (i ? 'L' : 'M') + f(512 + Math.sign(c) * Math.abs(c) ** (2 / n) * 512) + ' ' + f(512 + Math.sign(s) * Math.abs(s) ** (2 / n) * 512);
  }
  return d + 'Z';
}
const stops = (...s) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
const down = (id, s, extra = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${extra}>${s}</linearGradient>`;
const user = (y1, y2) => `gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"`;
const TILE_DEFS = down('tile', stops([0, SKY], [.5, SLATE], [1, NIGHT]))
  + down('gloss', stops([0, '#fff', .26], [1, '#fff', .05]))
  + down('rim', stops([0, '#fff', .75], [.22, '#fff', .12], [.8, '#fff', .05], [1, '#c9d6f7', .38]))
  + `<radialGradient id="glow" cx=".5" cy="1" r=".7">${stops([0, '#86aae0', .2], [1, '#86aae0', 0])}</radialGradient>`;
const GLYPH_DEFS = down('v', stops([0, '#fff'], [.55, '#eef1f8'], [1, '#c3cbde']))
  + down('shaft', stops([0, '#d3daea'], [.28, '#fff'], [.6, '#f2f4fa'], [1, '#b9c2d8']), 'x1="0" y1="0" x2="1" y2="0"')
  + down('bowl', stops([0, '#f7f9fd'], [1, '#b4bed6']))
  + down('str', stops([0, '#c2cbe0'], [.35, '#eef1f8'], [1, '#fff']), user(300, 512))
  + down('fl', stops([0, '#7c8ab0', .85], [1, '#a3afcc', .7]), user(372, 714))
  + down('ao', stops([0, '#3b4a78', .42], [1, '#3b4a78', 0]))
  + '<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="20" stdDeviation="18" flood-color="#0a1428" flood-opacity=".55"/></filter>';

const bar = (x, y, w, h, r, fill = 'url(#v)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const pan = (x, small) => `<path d="M${x} 300L${x - 88} 512M${x} 300L${x + 88} 512" fill="none" stroke="url(#str)" stroke-width="${small ? 34 : 24}" stroke-linecap="round"/>`
  + `<path d="M${x - 116} 516H${x + 116}C${x + 116} 586 ${x + 66} 628 ${x} 628S${x - 116} 586 ${x - 116} 516Z" fill="url(#bowl)"/>`
  + `<path d="M${x - 116} 530H${x + 116}V540C${x + 60} 556 ${x - 60} 556 ${x - 116} 540Z" fill="#5b6a94" opacity=".28"/>` + bar(x - 130, 496, 260, 42, 21);
// `small` drops the flutes and thickens the hangers, so 16 to 32 px still reads as a scale.
const glyph = ({ small = false, shadow = true } = {}) => `<g${shadow ? ' filter="url(#sh)"' : ''}${small ? ' transform="translate(512 528) scale(1.16) translate(-512 -528)"' : ''}>`
  + pan(268, small) + pan(756, small) + bar(436, 300, 152, 430, 0, 'url(#shaft)')
  + (small ? '' : '<path d="M478 372V714M512 372V714M546 372V714" stroke="url(#fl)" stroke-width="12" stroke-linecap="round"/>')
  + bar(436, 360, 152, 26, 0, 'url(#ao)') + bar(402, 306, 220, 60, 16) + bar(402, 306, 220, 26, 0, 'url(#ao)')
  + bar(392, 704, 240, 56, 16) + bar(338, 752, 348, 70, 22) + bar(202, 234, 620, 78, 39) + bar(222, 243, 580, 14, 7, '#fff') + '</g>';
const TILE = '<rect width="1024" height="1024" fill="url(#tile)"/><rect width="1024" height="1024" fill="url(#glow)"/><path d="M0 0H1024V372C800 470 224 470 0 372Z" fill="url(#gloss)"/>';
const wrap = (body, defs, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024"><defs>${defs}</defs>${body}</svg>\n`;

const square = small => wrap(TILE + glyph({ small }), TILE_DEFS + GLYPH_DEFS, 1024); // the system cuts the corners
const rounded = (size, small) => wrap(`<g clip-path="url(#m)">${TILE}<path d="${squircle()}" fill="none" stroke="url(#rim)" stroke-width="14"/></g>${glyph({ small })}`,
  TILE_DEFS + GLYPH_DEFS + `<clipPath id="m"><path d="${squircle()}"/></clipPath>`, size);
// macOS before 26 draws the file as it is: rounded, 824 of 1024, with its own shadow.
const mac = small => wrap(`<g filter="url(#d)" transform="translate(100 96) scale(.8047)"><g clip-path="url(#m)">${TILE}<path d="${squircle()}" fill="none" stroke="url(#rim)" stroke-width="14"/></g>${glyph({ small })}</g>`,
  TILE_DEFS + GLYPH_DEFS + `<clipPath id="m"><path d="${squircle()}"/></clipPath><filter id="d" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000" flood-opacity=".3"/></filter>`, 1024);

// The flat mark: the same outline in one colour, with gaps where the icon uses shading.
const flatPan = x => `<path d="M${x} 300L${x - 88} 500M${x} 300L${x + 88} 500" fill="none" stroke="currentColor" stroke-width="28" stroke-linecap="round"/>`
  + `<path d="M${x - 130} 496H${x + 130}C${x + 130} 580 ${x + 72} 628 ${x} 628S${x - 130} 580 ${x - 130} 496Z"/>`;
const slot = x => `M${x - 8} 404V676A8 8 0 0 0 ${x + 8} 676V404A8 8 0 0 0 ${x - 8} 404Z`;
const FLAT = `<g fill="currentColor">${flatPan(268)}${flatPan(756)}<path fill-rule="evenodd" d="M436 382H588V692H436Z${slot(482)}${slot(542)}"/>`
  + '<rect x="202" y="234" width="620" height="78" rx="39"/><path d="M402 300H622V350A16 16 0 0 1 606 366H418A16 16 0 0 1 402 350Z"/><rect x="392" y="708" width="240" height="40" rx="12"/><rect x="338" y="764" width="348" height="58" rx="18"/></g>';
const mark = color => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"${color ? ` color="${color}"` : ''}>${FLAT}</svg>\n`;

const write = (p, s) => { fs.writeFileSync(root + p, s); console.log(p); };
write('web/icon.svg', rounded(200)); write('web/favicon.svg', rounded(64, true)); write('brand/icon-tile.svg', square());
for (const p of ['brand/mark.svg', 'web/brand/mark.svg', 'ios/Assets.xcassets/BrandMark.imageset/mark.svg', 'macos/Assets.xcassets/BrandMark.imageset/mark.svg']) write(p, mark());
write('web/brand/mark-slate.svg', mark(ACCENT)); write('web/brand/mark-white.svg', mark('#ffffff'));

const b = await puppeteer.launch({ executablePath: CHROME, headless: true });
try {
  const page = await b.newPage();
  const png = async (p, svg, size, clear) => {
    await page.setViewport({ width: size, height: size });
    await page.setContent(`<body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="display:block;width:${size}px;height:${size}px"></body>`, { waitUntil: 'load' });
    await page.screenshot({ path: root + p, omitBackground: !!clear }); console.log(p);
  };
  for (const p of ['brand/icon-1024.png', 'web/brand/icon-1024.png', 'ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png']) await png(p, square(), 1024);
  await png('web/apple-touch-icon.png', square(), 180); await png('web/favicon-32.png', rounded(32, true), 32, true);
  await png('Temida.icon/Assets/glyph.png', wrap(glyph({ shadow: false }), GLYPH_DEFS, 1024), 1024, true);
  for (const pt of [16, 32, 128, 256, 512]) for (const x of [1, 2])
    await png(`macos/Assets.xcassets/AppIcon.appiconset/icon_${pt}x${pt}${x === 2 ? '@2x' : ''}.png`, mac(pt * x <= 32), pt * x, true);
  for (const x of [2, 3]) { await png(`ios/Assets.xcassets/LaunchLogo.imageset/logo@${x}x.png`, mark(ACCENT), 88 * x, true); await png(`ios/Assets.xcassets/LaunchLogo.imageset/logo-dark@${x}x.png`, mark(ACCENT_DARK), 88 * x, true); }
} finally { await b.close(); }
