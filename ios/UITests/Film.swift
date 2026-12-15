import XCTest

/// Plays the three clips on the landing page, on the made-up case. film.yml records the screen and cuts at the STEP lines.
final class Film: XCTestCase {
    override func setUp() { continueAfterFailure = false }
    private func mark(_ name: String) { print("STEP \(name) \(Date().timeIntervalSince1970)") }
    private func pause(_ s: Double) { Thread.sleep(forTimeInterval: s) }

    @MainActor private func open(_ tab: Int) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-demoFile", ProcessInfo.processInfo.environment["DEMO"] ?? "", "-tab", "\(tab)", "-qa", "UITEST_film"]
        app.launch()
        XCTAssertTrue(app.tabBars.firstMatch.waitForExistence(timeout: 20))
        pause(2)
        return app
    }

    @MainActor private func shot(_ name: String) {
        guard let out = ProcessInfo.processInfo.environment["SHOTS"] else { return }
        try? FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "\(out)/\(name).png"))
    }

    @MainActor private func drift(_ app: XCUIApplication, from: CGFloat, to: CGFloat) {
        let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: from)), b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: to))
        a.press(forDuration: 0.02, thenDragTo: b, withVelocity: 260, thenHoldForDuration: 0.2)
    }

    @MainActor func test1Case() {
        let app = open(0)
        shot("case"); mark("case"); pause(1.2)
        drift(app, from: 0.75, to: 0.35); pause(0.6); drift(app, from: 0.75, to: 0.35); pause(1)
        drift(app, from: 0.35, to: 0.85); drift(app, from: 0.35, to: 0.85); pause(1.2)
        mark("end")
    }

    @MainActor func test2Tasks() {
        let app = open(1)
        shot("tasks"); mark("tasks"); pause(1)
        let call = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Lakeside'")).firstMatch
        XCTAssertTrue(call.waitForExistence(timeout: 5)); call.tap()
        let finish = app.buttons["Mark as done"].firstMatch
        XCTAssertTrue(finish.waitForExistence(timeout: 10), "the call did not open")
        pause(2.4); shot("call"); finish.tap(); pause(1.2)
        let box = app.buttons.matching(NSPredicate(format: "label == 'Mark done'"))
        if box.count > 1 { box.element(boundBy: 1).tap(); pause(1.4) }
        mark("end")
    }

    @MainActor func test3Money() {
        let app = open(2)
        shot("money"); mark("money"); pause(1.2)
        drift(app, from: 0.75, to: 0.35); pause(1.2); drift(app, from: 0.35, to: 0.85); pause(1.2)
        mark("end")
    }

    @MainActor func test4Rest() { // stills only, to check the look
        let home = open(0); drift(home, from: 0.75, to: 0.35); pause(1); shot("next")
        _ = open(3); shot("files"); _ = open(4); shot("profile")
        let app = XCUIApplication(); app.launchArguments = ["-qa", "UITEST_film"]; app.launch(); pause(4); shot("signin")
    }
}
