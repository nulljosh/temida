<img src="screenshots/icon.png" width="80" alt="Temida icon">

# Temida

Going to court without a lawyer is a lot of paper. Temida keeps it in one place: facts, witnesses, deadlines, money and next steps.

[![Download on the App Store](https://img.shields.io/badge/App_Store-Download-2f4873?logo=apple&logoColor=white)](https://apps.apple.com/app/id6787857503)
[![Tests](https://img.shields.io/github/actions/workflow/status/nulljosh/temida/test.yml?branch=main&label=Tests&logo=github&color=1f6e46)](https://github.com/nulljosh/temida/actions/workflows/test.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-3a5788)](LICENSE)

<img src="screenshots/web-desktop.png" width="640">

<img src="ios/screenshots/case.png" width="205"> <img src="ios/screenshots/tasks.png" width="205"> <img src="ios/screenshots/money.png" width="205">

Screenshots use a made-up case.

## What it does

- **Case:** facts, witnesses, grounds and a journal. Add, edit and search all of it.
- **Deadlines:** pick a BC rule and the due date and section fill in.
- **Law:** BC and federal sections, word for word, with a short summary.
- **Tasks:** next steps, sent to Reminders or Calendar from the apps.
- **Money:** scenarios, damages and comparable awards.
- **Files:** documents, plus case-law search on iPhone.
- **PDF:** print or share a clean brief for a lawyer.

Free, no ads, and each account sees only its own case. Works in English, French, Spanish, Chinese (simplified and traditional) and Punjabi. It is not legal advice.

## Build

```bash
cd web && python3 -m http.server 8080                        # web
cd ios && xcodegen generate && open Temida.xcodeproj         # iPhone, iOS 17+
cd macos && xcodegen generate && open Temida.xcodeproj       # Mac, macOS 13.3+
```

How it fits together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Apache 2.0.
