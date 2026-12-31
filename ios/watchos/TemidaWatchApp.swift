import SwiftUI

@main
struct TemidaWatchApp: App {
    var body: some Scene {
        WindowGroup {
            GlanceView(title: "Temida", empty: String(localized: "Open Temida on your iPhone and your next steps show up here."),
                       tint: Color(red: 0.62, green: 0.72, blue: 0.86))
        }
    }
}
