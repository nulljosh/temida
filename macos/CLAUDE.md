# temida/macos

Native macOS app for litigation planning. SwiftUI port of temida.jaybulb.com.

## Stack: SwiftUI, macOS 13.3+, Swift 6, xcodegen

## Key files
- `Sources/Models/CaseData.swift` — symlink to `ios/Sources/Models/CaseData.swift`: type/struct definitions and empty `@MainActor` globals for CASE-0001 — populated at runtime, not hardcoded
- `Sources/Models/FamilyCaseData.swift` — symlink: empty `@MainActor` globals for CASE-0002 — populated at runtime
- `Sources/Models/MuniCaseData.swift` — symlink: empty `@MainActor` globals for CASE-0003 — populated at runtime
- `Sources/Models/CaseDataMapper.swift` — symlink to `ios/Sources/Models/CaseDataMapper.swift`: DTOs + mapping from the `brief_data` JSON into native model types
- `Sources/Models/Store.swift` — symlink to the shared Store: jaybulb-api sign-in and sync, splash and onboarding gates, profile; no Face ID on macOS

Case/lawyer/script content lives in the jaybulb-api `brief_data` table (`key='cases'`), not in
this repo — mirrors `web/CLAUDE.md` and `ios/CLAUDE.md`.
- `Sources/Models/API.swift` — symlink: the jaybulb-api client. On Mac the session is only in memory: closing the last window quits the app, and a quit, crash or force quit signs out. Launch also deletes a session an older version saved
- Other symlinks into `ios/Sources/Models`: `BylawCaseData.swift`, `ChecklistIndex.swift`, `NativeFragments.swift`, `Planner.swift`. `Spacing.swift` is a copy, not a link.
- Symlinks into `ios/Sources/Views`: `AddToCaseSheet`, `Compat` (macOS 13 fallbacks), `SignInView`, `OnboardingView`, `ProfileView`, `NextStepsView`, `CoverHeaderView`, `LimitationBannerView`, `NoticeCardView`, `ValueBeltView`. Run `find Sources -type l` to check.
- `Sources/ContentView.swift` — NavigationSplitView (sidebar: Case, Tasks, Money, Lawyers, Files, then Profile)
- `Sources/Views/CaseTabView.swift`: Case panel, branches on activeCase (a plain copy, not a link)
- `Sources/Views/MoneyTabView.swift`: Money panel, branches on activeCase (a plain copy)
- `Sources/Views/ActionsTabView.swift`: the Lawyers sidebar item (sidebar tag `actions`). A plain copy of the iOS view, not a link

## Build
```
cd macos && xcodegen generate && open Temida.xcodeproj
```
Xcode 15 (macOS 13) has no Swift 6 mode and cannot read `Temida.icon`. Override both on the command line, never in `project.yml`:
```
xcodebuild -project Temida.xcodeproj -scheme Temida -derivedDataPath <dir> build SWIFT_VERSION=5.0 \
  EXCLUDED_SOURCE_FILE_NAMES=Temida.icon ASSETCATALOG_COMPILER_APPICON_NAME=AppIcon \
  CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= CODE_SIGN_ENTITLEMENTS=<copy without applesignin>
```
An ad-hoc build cannot carry the Sign in with Apple entitlement, so its Apple button fails. Email and Google do not need it.

QA shots without sign-in (Debug only): `Temida.app/Contents/MacOS/Temida -demoJSON "$(cat demo.json)" -tab money -ApplePersistenceIgnoreState YES -qa UITEST_x`.
The app is sandboxed, so `-demoFile <path>` cannot read a path outside it. Pass `UITEST_x` as a value: a bare argument is read as a file to open and SwiftUI then opens no window.
Bundle: `com.nulljosh.brief` | Team: `QMM486NPYC` | macOS 13.3+

## Save test
`UITests/Save.swift` and `save.yml` add, edit and remove facts through the app's window on the QA account, then sign in again and check what reads back. It takes over the screen for a few minutes, so run it when the Mac is free. On Xcode 15 add the first three overrides from Build.
```
cd macos && xcodegen -s save.yml -p .
TEST_RUNNER_QA_EMAIL="$(sed -n 's/^QA_EMAIL=//p' ../.env.qa)" TEST_RUNNER_QA_PASSWORD="$(sed -n 's/^QA_PASSWORD=//p' ../.env.qa)" \
  xcodebuild test -project Temida.xcodeproj -scheme Save -destination "platform=macOS" -derivedDataPath /tmp/temida-save \
  CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= CODE_SIGN_ENTITLEMENTS=
git checkout Temida.xcodeproj   # drop the test project; this also drops any edits of your own to it
```

## Data sync
Case facts, lawyers, and grounds are not edited in source — update the `brief_data`
row (`key='cases'`) directly. `CaseData.swift`/`FamilyCaseData.swift`/`MuniCaseData.swift`/
`CaseDataMapper.swift` are symlinks to the `ios/` versions, so iOS and macOS always stay in sync
automatically.
