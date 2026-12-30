#if os(iOS)
import Foundation

/// What the watch shows: the limitation date and the open steps. Sent while the app is unlocked, cleared on sign out.
extension Store {
    @MainActor func sendToWatch() {
        let prose = frag(activeCase).prose, open = openSteps
        var rows: [[String: String]] = []
        if let due = prose["limitDeadline"].flatMap(Day.date) {
            rows.append(["title": due.formatted(date: .abbreviated, time: .omitted),
                         "detail": prose["limitLabel"] ?? String(localized: "Limitation Deadline"),
                         "body": prose["limitSub"] ?? ""])
        }
        rows += open.map { ["title": $0.label, "detail": $0.priority == .now ? String(localized: "Now") : "", "body": $0.label] }
        var summary = ""
        if !open.isEmpty { summary = String(localized: "\(open.count) open") }
        else if !checklist.isEmpty { summary = String(localized: "All caught up") }
        WatchLink.shared.send(summary: summary, rows: rows)
    }
}
#endif
