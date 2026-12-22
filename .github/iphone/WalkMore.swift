import XCTest

/// The pages that came after the first walk was written, and the app as a fan with large letters or VoiceOver has it.
extension Walk {
    private func gear() -> XCUIElement { app.webViews.links["Settings"].firstMatch }

    private func bar(_ name: String) -> XCUIElement { app.webViews.links.matching(NSPredicate(format: "label ==[c] %@", name)).firstMatch }

    /// What Apple's own checker finds on this screen, written down. It guesses a lot about web pages, so it fails nothing.
    @available(iOS 17.0, *)
    private func audit(_ screen: String) {
        var found: [String: Int] = [:]
        try? app.performAccessibilityAudit { issue in
            let what = "\(issue.compactDescription) | \((issue.element?.label ?? "").prefix(50))"
            found[what, default: 0] += 1
            return true
        }
        for (what, times) in found.sorted(by: { $0.key < $1.key }).prefix(12) { print("WALK audit of \(screen): \(times)x \(what)") }
        print("WALK audit of \(screen): \(found.values.reduce(0, +)) remarks")
    }

    func test8NewPages() throws {
        app.launch()
        see("Your week in soccer", wait: 40, "The app forgot its fan")
        sleep(5)
        audit("My Week")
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
        audit("Who shows what")
        press(bar("Tables"), "Tables")
        sleep(4)
        press(find("Scorers"), "Scorers")
        sleep(5)
        shot("93-scorers")
        press(bar("My Week"), "My Week")
        sleep(3)
        press(app.webViews.links.matching(NSPredicate(format: "label CONTAINS[c] ' vs '")).firstMatch, "a game")
        sleep(4)
        press(find("Preview"), "Preview")
        sleep(6)
        shot("94-preview")
        audit("a game")
        press(find("Share"), "Share")
        sleep(5)
        shot("95-share-a-game")
        press(bar("My Week"), "My Week")
        press(find("Share my week", .link), "Share my week")
        sleep(6)
        shot("96-weekend-picture")
    }

    /// The phone is set to the first of the accessibility sizes before this one starts, two thirds more than usual.
    func test9LargerLetters() throws {
        app.launch()
        see("Your week in soccer", wait: 40, "The app forgot its fan")
        sleep(6)
        shot("97-large-week")
        press(app.webViews.links.matching(NSPredicate(format: "label CONTAINS[c] ' vs '")).firstMatch, "a game")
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
