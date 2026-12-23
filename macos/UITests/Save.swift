import XCTest

/// Mac save test on the QA account, like tests/web/save.mjs: add two facts, edit one, remove the other,
/// quit, sign in again and check what reads back. Takes over the screen. How to run it: macos/CLAUDE.md.
final class Save: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    @MainActor private func signIn() throws -> XCUIApplication {
        let env = ProcessInfo.processInfo.environment
        let email = try XCTUnwrap(env["QA_EMAIL"]), password = try XCTUnwrap(env["QA_PASSWORD"])
        XCTAssertFalse(email.isEmpty || password.isEmpty, "no QA login in .env.qa")
        let app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(en)", "-ApplePersistenceIgnoreState", "YES", "-qa", "UITEST_save"]
        app.launch()
        enter(email, in: app.textFields.firstMatch, app)
        app.buttons["Continue"].firstMatch.click()
        enter(password, in: app.secureTextFields.firstMatch, app)
        app.buttons["Sign In"].firstMatch.click()
        XCTAssertTrue(app.searchFields.firstMatch.waitForExistence(timeout: 30), "the case did not open")
        return app
    }

    @MainActor private func enter(_ text: String, in field: XCUIElement, _ app: XCUIApplication) {
        XCTAssertTrue(field.waitForExistence(timeout: 20), "no field to type in")
        field.click()
        app.typeText(text)
    }

    @MainActor private func click(_ element: XCUIElement, _ name: String) {
        XCTAssertTrue(element.waitForExistence(timeout: 10), "\(name) did not show")
        element.click()
    }

    @MainActor private func waitGone(_ element: XCUIElement, _ message: String) {
        let end = Date().addingTimeInterval(15)
        while element.exists && Date() < end { Thread.sleep(forTimeInterval: 0.3) }
        XCTAssertFalse(element.exists, message)
    }

    /// The form closes only when the save worked.
    @MainActor private func save(_ app: XCUIApplication) {
        click(app.sheets.firstMatch.buttons["Save"].firstMatch, "Save")
        waitGone(app.sheets.firstMatch, "the form stayed open, so nothing was saved")
    }

    @MainActor private func add(_ key: String, _ value: String, _ app: XCUIApplication) {
        let kinds = [XCUIElement.ElementType.menuButton, .popUpButton].map { NSNumber(value: $0.rawValue) }
        let plus = app.descendants(matching: .any).matching(NSPredicate(format: "elementType IN %@ AND (label == %@ OR title == %@)", kinds, "Add to case", "Add to case"))
        click(plus.firstMatch, "Add to case")
        click(app.menuItems["Fact"].firstMatch, "Fact")
        enter(key, in: app.sheets.firstMatch.textFields.firstMatch, app)
        app.typeKey(.tab, modifierFlags: [])
        app.typeText(value)
        save(app)
    }

    /// Every save clears the search, so search again before looking for a row.
    @MainActor private func search(_ text: String, _ app: XCUIApplication) { enter(text, in: app.searchFields.firstMatch, app) }

    @MainActor private func row(_ text: String, _ app: XCUIApplication) -> XCUIElement {
        let kinds = [XCUIElement.ElementType.staticText, .group, .other].map { NSNumber(value: $0.rawValue) }
        return app.descendants(matching: .any).matching(NSPredicate(format: "elementType IN %@ AND (label CONTAINS %@ OR value CONTAINS %@)", kinds, text, text)).firstMatch
    }

    @MainActor private func menu(_ item: String, on key: String, _ app: XCUIApplication) {
        let fact = row(key, app)
        XCTAssertTrue(fact.waitForExistence(timeout: 10), "\(key) is not on the page")
        fact.coordinate(withNormalizedOffset: CGVector(dx: 0.05, dy: 0.25)).rightClick() // on the words, not the empty space beside them
        click(app.menuItems[item].firstMatch, item)
    }

    @MainActor private func remove(_ key: String, _ app: XCUIApplication) {
        menu("Remove", on: key, app)
        click(app.buttons["Remove"].firstMatch, "the Remove question")
        waitGone(row(key, app), "\(key) was not removed")
    }

    @MainActor func testSave() throws {
        let stamp = String(Int(Date().timeIntervalSince1970)) // a failed run's leftovers never match
        let kept = "Mac fact \(stamp)", extra = "Remove me \(stamp)"
        var app = try signIn()
        add(kept, "Added on the Mac", app)
        add(extra, "x", app)

        search(stamp, app)
        menu("Edit", on: kept, app)
        click(app.sheets.firstMatch.textFields.firstMatch, "Edit fact")
        app.typeKey(.tab, modifierFlags: [])
        app.typeKey("a", modifierFlags: .command)
        app.typeText("Edited on the Mac")
        save(app)

        search(stamp, app)
        remove(extra, app)

        app.terminate() // quitting signs out, so what shows next came from the server
        app = try signIn()
        search(stamp, app)
        XCTAssertTrue(row(kept, app).waitForExistence(timeout: 10), "the added fact did not read back")
        XCTAssertTrue(row("Edited on the Mac", app).exists, "the edit did not read back")
        XCTAssertFalse(row(extra, app).exists, "the removed fact came back")
        remove(kept, app) // leave the QA account as it was
    }
}
