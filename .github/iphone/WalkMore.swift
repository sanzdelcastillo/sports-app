import XCTest

/// The pages that came after the first walk was written, and the app as a fan with large letters or VoiceOver has it.
extension Walk {
    private func gear() -> XCUIElement { app.webViews.links["Settings"].firstMatch }

    private func bar(_ name: String) -> XCUIElement { app.webViews.links.matching(NSPredicate(format: "label ==[c] %@", name)).firstMatch }

    /// What Apple's own checker finds on this screen, written down. It guesses a lot about web pages, so it fails nothing.
    private func audit(_ screen: String) {
        guard #available(iOS 17.0, *) else { return }
        var found: [String: Int] = [:]
        try? app.performAccessibilityAudit { issue in
            let size = issue.element?.frame.size ?? .zero
            let what = "\(issue.compactDescription) | kind \(issue.element?.elementType.rawValue ?? 0), \(Int(size.width)) x \(Int(size.height)) | \((issue.element?.label ?? "").prefix(50))"
            found[what, default: 0] += 1
            return true
        }
        for (what, times) in found.sorted(by: { $0.key < $1.key }).prefix(40) { print("WALK audit of \(screen): \(times)x \(what)") }
        print("WALK audit of \(screen): \(found.values.reduce(0, +)) remarks")
    }

    /// A game still to come. One already played has other tabs.
    private var upcoming: XCUIElement {
        app.webViews.links.matching(NSPredicate(format: "label CONTAINS[c] ' vs ' AND NOT label CONTAINS 'Final' AND NOT label CONTAINS 'Live now'")).firstMatch
    }

    func test8NewPages() throws {
        becomeAFan()
        press(bar("Apps"), "Apps")
        press(find("Free this weekend", .link), "Free this weekend")
        see("Free this weekend")
        sleep(6)
        shot("90-free-games")
        press(find("Peacock", .tab).exists ? find("Peacock", .tab) : find("Peacock"), "Peacock")
        sleep(5)
        shot("91-one-app")
        press(bar("Apps"), "Apps")
        press(find("Who shows what", .link), "Who shows what")
        sleep(3)
        shot("92-who-shows-what")
        press(bar("Tables"), "Tables")
        sleep(4)
        press(find("Scorers"), "Scorers")
        sleep(5)
        shot("93-scorers")
        press(bar("My Week"), "My Week")
        sleep(3)
        press(upcoming, "a game")
        sleep(4)
        press(find("Preview"), "Preview")
        sleep(6)
        shot("94-preview")
        press(find("Share"), "Share")
        sleep(5)
        shot("95-share-a-game")
        press(bar("My Week"), "My Week")
        press(find("Share my week", .link), "Share my week")
        sleep(6)
        shot("96-weekend-picture")
    }

    /// What VoiceOver finds on each screen, in order, for reading here (the files named tree-…).
    func testVoiceOver() throws {
        becomeAFan()
        let look = { (screen: String) in
            self.tree(screen, self.app)
            self.audit(screen)
        }
        look("my-week")
        press(upcoming, "a game")
        sleep(5)
        look("game")
        press(find("Preview"), "Preview")
        sleep(5)
        look("preview")
        press(bar("Tables"), "Tables")
        sleep(5)
        look("tables")
        press(bar("Following"), "Following")
        sleep(5)
        look("following")
        press(bar("Apps"), "Apps")
        sleep(5)
        look("apps")
        press(find("Who shows what", .link), "Who shows what")
        sleep(3)
        look("who-shows-what")
        press(gear(), "the gear")
        sleep(3)
        look("settings")
    }

    /// The phone is set to the first of the accessibility sizes before this one starts, two thirds more than usual.
    func test9LargerLetters() throws {
        app.launch()
        see("Your week in soccer", wait: 40, "The app forgot its fan")
        sleep(6)
        shot("97-large-week")
        press(upcoming, "a game")
        sleep(5)
        shot("98-large-game")
        press(bar("Tables"), "Tables")
        sleep(5)
        shot("99-large-table")
        press(gear(), "the gear")
        sleep(2)
        shot("99-large-settings")
    }
}

extension Walk {
    /// The fan says no. The switch then says why nothing will ring, and leads to the place where that can be changed.
    func testSayingNo() throws {
        becomeAFan()
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Kickoff alerts")
        press(find("Kickoff alerts", .switch), "Kickoff alerts")
        let no = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Don’t Allow"].firstMatch
        guard no.waitForExistence(timeout: Self.patience) else {
            shot("missing-question")
            return XCTFail("The iPhone never asked about alerts")
        }
        no.tap()
        XCTAssertTrue(findWith("Notifications are off for Pitchside").waitForExistence(timeout: 10), "The app does not say why nothing will ring")
        shot("27-said-no")
        press(find("Open settings", .link), "Open settings")
        let settings = XCUIApplication(bundleIdentifier: "com.apple.Preferences")
        XCTAssertTrue(settings.wait(for: .runningForeground, timeout: 40), "The settings of the iPhone did not open")
        sleep(4)
        shot("28-settings-of-the-iphone")
    }
}

extension Walk {
    /// Which alerts does this iPhone show, and when? Some are filed by the app, some are sent by the Mac.
    func testAskForAlerts() throws {
        app.launchEnvironment["PRACTICE_ASK"] = "look"
        let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        func seen(_ words: String) -> XCUIElement { home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", words)).firstMatch }
        becomeAFan()
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Kickoff alerts")
        press(find("Kickoff alerts", .switch), "Kickoff alerts")
        if home.buttons["Allow"].waitForExistence(timeout: 900) { home.buttons["Allow"].tap() }
        sleep(4)
        shot("10-alerts-on")
        XCUIDevice.shared.press(.home)
        app.launchEnvironment["PRACTICE_KICKOFFS"] = "https://localhost:8443/kickoffs"
        app.launch()
        see("Your week in soccer", wait: 120, "The app forgot its fan")
        sleep(10)
        XCUIDevice.shared.press(.home)
        print("WALK now watching")
        let start = Date()
        let rang = seen("Arsenal v Chelsea").waitForExistence(timeout: 240)
        print("WALK the kickoff alert \(rang ? "was seen" : "was not seen") after \(Int(Date().timeIntervalSince(start))) s")
        shot("11-kickoff-alert")
        let mac = seen("From the Mac").waitForExistence(timeout: 100)
        print("WALK the alert sent by the Mac \(mac ? "was seen" : "was not seen") after \(Int(Date().timeIntervalSince(start))) s")
        shot("12-from-the-mac")
        app.activate()
        sleep(12)
        XCUIDevice.shared.press(.home)
        let moved = seen("Kickoff moved").waitForExistence(timeout: 120)
        print("WALK the note about the move \(moved ? "was seen" : "was not seen") after \(Int(Date().timeIntervalSince(start))) s")
        shot("13-moved")
        // Everything that came, in the list that hangs behind the clock.
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.005)).press(forDuration: 0.1, thenDragTo: home.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.9)))
        sleep(4)
        shot("14-list-of-alerts")
        tree("alerts", home)
        app.activate()
        sleep(12)
    }
}
