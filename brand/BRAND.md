# Temida brand kit and design system

A private place to build a legal claim. It should feel like a well-kept file: white paper, dark ink, one calm
colour and nothing that shouts. The live version is [temida.jaybulb.com/brand](https://temida.jaybulb.com/brand/).

## Icon
Scales on a fluted column, in white porcelain on a glossy slate tile, lit from above. It belongs on the same dock as the
Joshua Tree icons: real depth, one object, soft shadow. It also reads as a T.

- `tools/gen_icon.mjs` is the one drawing. It writes every icon and mark in the repo. Change it there, never in a copy.
- Under 33 px the flutes go and the hangers thicken, so it still reads as a scale at 16 px.
- `Temida.icon` (Icon Composer) is the app icon on iOS and macOS 26. The macOS `AppIcon` set carries its own rounded
  corners and shadow, because older versions of macOS draw the file as it is.
- Never add text, a second object, an outline or another colour. Never put the icon on a tile of its own.

## Mark
The same outline in one flat colour, for the nav, the footer and the launch screen. Slate on white, white on slate or
black. Clear space is a quarter of its width. Smallest size 16 px. Files: `mark.svg`, `web/brand/mark-*.svg`.

## Colour
Slate is the only colour the brand owns, and every step comes from the icon.

| Token | Hex | Use |
|---|---|---|
| `--slate-50` | `#f1f5fc` | Tint behind a selected row |
| `--slate-100` | `#dde7f7` | Hairlines on slate, chips |
| `--slate-200` | `#a3bfea` | Accent in dark mode, quiet text on slate |
| `--slate-400` | `#7ea2d8` | Icon top |
| `--slate-600` | `#3a5788` | Icon middle |
| `--slate-700` | `#2f4873` | **Accent**: actions, links, focus |
| `--slate-800` | `#22375f` | Large slate areas |
| `--slate-950` | `#15223f` | Icon base, slate areas in dark mode |

| Role | Light | Dark |
|---|---|---|
| Background | `#ffffff` | `#000000` |
| Surface (cards, grouped rows) | `#f5f5f7` | `#1c1c1e` |
| Text | `#1d1d1f` | `#f5f5f7` |
| Secondary text | text at 72% | text at 72% |
| Hairline | `#e5e5ea` | `#2c2c2e` |

Status colours carry legal meaning and sit only on data: red `#b03220` for deadlines and risk, amber `#976316` for soon,
green `#1f6e46` for money gained and steps done. Never cream, sand, yellow, brown, purple or teal.
On the accent, text is white in light mode and `#0b1220` in dark mode. All text clears 4.5:1.

## Type
One face, the system font: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif`.

- App: 34/41, 22/28, 17/24, 15/20, 13/18. Headings are semibold at -0.015em.
- Landing: 64 to 80 for the headline at -0.028em, 40 to 48 for section titles at -0.025em.
- Labels are sentence case at 13, never spaced-out capitals.

## Space and shape
- 8 point grid: 4, 8, 12, 16, 24, 32, 48. Side margin 20 (16 on phones). Reading column 680, landing column 1080.
- Radii: cards 28, grouped lists 20, fields 12, controls fully round. Nested corners share a centre.
- Controls are 48 point capsules. Focus is a 4 point ring at 30 percent accent. Nothing to tap is under 44 points.

## Pattern
Fine engraved lines, as on a banknote or a certificate, in slate on slate. Used on the landing hero and the footer band,
where the lines swell into small glyphs: scales, a page, a checklist, a chart, a folder. Never behind body text.

## Motion
150 to 350 ms, ease out, opacity and small moves only. The logo animates once per device. Reduced motion turns it all off.

## Structure
The same five places on every platform, in this order:

| | Web | iPhone | Mac |
|---|---|---|---|
| Case: what happened, the clock | section I | tab | sidebar |
| Tasks: open steps, Reminders, Calendar | section III | tab | sidebar |
| Money: projection and scenarios | section II | tab | sidebar |
| Files: documents and case law | section IV | tab | sidebar |
| Profile: account, case picker, settings | header | tab | sidebar |

The law library sits after Files. Native apps use the system tab bar and sidebar with a label under every icon; no custom
floating bars.

## Voice
Short sentences, plain words, no em dashes, no hype. Say what to do next and why now.
Temida is a planning aid, not legal advice, and says so once where it matters.
