# Changelog: Temida

## 1.2.1 - 2026-12-30
- iPhone: Share as PDF opens the finished pages first, then you share, print or save them. If the PDF can't be made, the app says so.
- The PDF from the iPhone and Mac apps now has the whole case: the parties, the summary, facts, deadlines, witnesses, grounds with their citations, and damages claimed. Risks, strategy and your journal stay out of it.

## 1.2.0 - 2026-12-15
One version number from here on. The web had reached 11 while the App Store app was on 1.1, so everything now follows the App Store. Older headings below keep the numbers they had.

- Files on the web: add PDFs, photos, letters and recordings to your case, up to 20 MB each. Only your own sign-in can open them.
- Make a PDF on the web: a cover, an index with page numbers, your facts, deadlines, witnesses and grounds, then the papers you tick as Exhibit A, B, C. Your device makes it.
- What's next: the first three calls or steps sit near the top of the Case tab on iPhone and Mac.
- Calls in the Tasks tab on iPhone and Mac: tap one for the number, the script and notes, and check it off.
- iPhone and Mac match the website: slate, engraved hills, the same cards.
- Files and journal entries can be deleted on iPhone with a press and hold, and both apps ask first.
- No guessed odds. Nothing in Temida scores your chances.
- The landing page shows the real app in three short clips.
- The landing page moves: the hills shift in depth as you scroll, and the footer glyphs play.
- Law library on the web: 22 sections of the Charter, Criminal Code, BC Limitation Act and BC Mental Health Act, with search, linked from deadlines.
- New landing page, built for phones first: a working demo on a made-up case, engraved hills behind it, the same engraving as glyphs in the footer, and text links.
- Call list on the web: files titled "Call 1: Name, phone" become a list at the top of the case. Open one for the script, write notes, check it off.
- New icon with real depth, redrawn from one source (`tools/gen_icon.mjs`). The Mac icon has rounded corners on every version of macOS.
- New brand kit and design tokens. Red now only ever means a deadline.
- Web: the opening logo plays once per device, and onboarding can never come back after it is done.
- The Mac app runs on macOS 13.3 and later. It needed macOS 14 before.
- The Mac app signs out when its window closes or it quits, and every launch starts at sign-in. iPhone stays signed in.
- The animated splash shows on the first launch only. After that the app opens on a plain background, with no wait.
- The new-account welcome shows once per account, even if saving that fails.
- Mac forms have proper margins and size, and the task menu is a button instead of a grey bar.
- The case name shows once at the top of the Case tab on iPhone and Mac. The title bar says Case, never a party's name.

## [v6.4.0] - 2026-10-19

### A clean PDF for counsel
- Print on the web saves the brief as a clean PDF: no search box, no Edit, Remove or Add buttons.
- Share as PDF on the Case tab in the iPhone and Mac apps: facts, deadlines, witnesses and grounds, made on the device.
- Grounds added without a citation no longer show an empty grey box.

### Search
- Search the open case on web, iPhone and Mac. It filters facts, witnesses and grounds (and deadlines and lawyers on the web) on the device; nothing is sent anywhere.

### Deadlines worked out from BC law
- A deadline can follow a rule: the 2-year basic or 15-year ultimate limitation period (Limitation Act, BC) or the 2-month notice to a municipality (Local Government Act, BC). Enter the start date and the due date and the section it comes from are saved with it. Web, iPhone and Mac.
- Deadline dates show in the viewer's language. In the apps a deadline can go to Reminders or Calendar from its long-press menu, and a reminder moves when its deadline is edited.

### Fixed the same day
- The signed-in web app was blank for a few hours after the new landing went up: the landing's own page body took the case markup. Fixed.
- New accounts on the web crashed on sections only the owner's layout has. They now get a page with the brief's title, facts, deadlines and lawyers.
- Facts can be added, edited and removed on the web.
- Grounds and witnesses can be added, edited and removed on the web, iPhone and Mac (next build for the apps).
- Accounts without the owner's layout get one brief on iPhone and Mac: no case picker, no empty sections.
- iPhone and Mac show the brief's own name instead of the case number for accounts without a custom layout (next build).

### Renamed to Temida
- Renamed from Litigate and Atticus to Temida. The bundle id and the `litigate://` URL scheme keep their old names.
- New landing page at temida.jaybulb.com: engraved Temida hero, six languages (English, French, Spanish, Simplified Chinese, Traditional Chinese, Punjabi), and an accessibility pass.
- Onboarding and the animated splash on every platform. New accounts get a three-step welcome.
- Profile has a name and an avatar (uploaded or generated).
- The next-steps list is called Tasks on every platform.

## Earlier (May 2026)
- v6.3.0: one dataset across web, iPhone and Mac, and a limitation overlay.
- v6.2.0: deploy fix for a stale web build, and a safer backend client that degrades to read-only.
- v6.1.0: checklist sorted by leverage, undone items first.
- v6.0.0: a second case type, the cover header and stamp, and a risk note on every ground.
- v5.0.0: case picker on iPhone and Mac, Face ID lock, password sign-in, sync for the checklist, lawyer status and journal.
- v4.0.0: the Mac app.
- v3.0.0: no innerHTML, sign-in and sync, the journal, lawyer status, system theme.
- v2.0.0: the iPhone app.
- v1.0.0: the web app: grounds, damages stack, checklist.
