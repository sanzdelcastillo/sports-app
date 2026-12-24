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
    /// Looks closely at the one moment when the iPhone asks whether the app may send alerts.
    func testAskForAlerts() throws {
        app.launchEnvironment["PRACTICE_ASK"] = "look"
        let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        becomeAFan()
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Kickoff alerts")
        sleep(2)
        shot("10-before")
        press(find("Kickoff alerts", .switch), "Kickoff alerts")
        for n in 1...3 {
            sleep(n == 1 ? 2 : 10)
            shot("1\(n)-asked")
        }
        tree("home", home)
        tree("app", app)
        print("WALK alerts \(home.alerts.count), with Allow \(home.buttons["Allow"].exists), in the app \(app.alerts.count)")
        // Once more, without the page: the app asks by itself.
        app.terminate()
        app.launchEnvironment["PRACTICE_ASK"] = "now"
        app.launch()
        sleep(45)
        shot("14-asked-by-the-app-itself")
        tree("home-later", home)
        if home.buttons["Allow"].exists { home.buttons["Allow"].tap() }
        sleep(3)
        shot("15-end")
    }
}
