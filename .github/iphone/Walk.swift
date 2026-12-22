import XCTest

/// A new fan's first five minutes on a simulated iPhone, with a picture at every stop.
/// It presses things by the names VoiceOver reads out, so a button without a name fails here.
final class Walk: XCTestCase {
    private let app = XCUIApplication()

    override func setUpWithError() throws {
        continueAfterFailure = true
    }

    private func shot(_ name: String) {
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    private func find(_ words: String) -> XCUIElement {
        app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR label BEGINSWITH[c] %@", words, words)).firstMatch
    }

    @discardableResult
    private func press(_ words: String, wait: TimeInterval = 20) -> Bool {
        let thing = find(words)
        guard thing.waitForExistence(timeout: wait) else {
            XCTFail("Could not find “\(words)”")
            shot("missing-\(words)")
            return false
        }
        for _ in 0..<8 where !thing.isHittable { app.swipeUp(velocity: .slow) }
        thing.tap()
        return true
    }

    private func section(_ name: String, picture: String, expect: String) {
        let tab = app.webViews.links.matching(NSPredicate(format: "label ==[c] %@", name)).firstMatch
        XCTAssertTrue(tab.waitForExistence(timeout: 15), "No “\(name)” in the bar")
        tab.tap()
        XCTAssertTrue(find(expect).waitForExistence(timeout: 25), "“\(name)” did not open")
        sleep(4)
        shot(picture)
    }

    func testNewFan() throws {
        app.launch()
        XCTAssertTrue(find("Who do you follow?").waitForExistence(timeout: 60), "The first screen never came")
        shot("01-first-open")

        // Pick by search, the way most fans will.
        for club in ["Arsenal", "Real Madrid", "Inter Miami"] {
            var search = app.webViews.searchFields.firstMatch
            if !search.waitForExistence(timeout: 10) { search = app.webViews.textFields.firstMatch }
            guard search.waitForExistence(timeout: 10) else { XCTFail("No search box"); break }
            search.tap()
            if let old = search.value as? String, !old.isEmpty, !old.hasPrefix("Search") {
                search.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: old.count))
            }
            search.typeText(club)
            sleep(3)
            if club == "Arsenal" { shot("02-search-with-keyboard") }
            let result = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", club)).firstMatch
            if result.waitForExistence(timeout: 15) { result.tap() } else { XCTFail("No button for \(club)") }
        }
        sleep(1)
        shot("03-picked")
        press("Continue")
        XCTAssertTrue(find("Which apps do you pay for?").waitForExistence(timeout: 15))
        shot("04-apps")
        for name in ["Peacock", "Paramount+", "ESPN+"] { press(name) }
        press("Build my week")

        XCTAssertTrue(find("Your week in soccer").waitForExistence(timeout: 30))
        sleep(12)
        shot("05-my-week")
        app.swipeUp()
        sleep(1)
        shot("06-my-week-lower")

        section("Tables", picture: "07-tables", expect: "Tables")
        section("News", picture: "08-news", expect: "News")
        section("Following", picture: "09-following", expect: "Following")
        section("Apps", picture: "10-apps", expect: "My apps")
        section("My Week", picture: "11-back-on-my-week", expect: "Your week in soccer")

        // A game's own page.
        let game = app.webViews.links.matching(NSPredicate(format: "label CONTAINS %@", " vs ")).firstMatch
        if game.waitForExistence(timeout: 15) {
            for _ in 0..<5 where !game.isHittable { app.swipeUp(velocity: .slow) }
            game.tap()
            sleep(6)
            shot("12-game")
        } else {
            XCTFail("No game to open")
        }

        // Kickoff alerts: the iPhone asks, the fan says yes.
        let gear = app.webViews.links["Settings"].firstMatch
        if gear.waitForExistence(timeout: 10) {
            for _ in 0..<4 where !gear.isHittable { app.swipeDown() }
            gear.tap()
            XCTAssertTrue(find("Kickoff alerts").waitForExistence(timeout: 15), "No kickoff alerts in Settings")
            app.webViews.buttons["Kickoff alerts"].firstMatch.tap()
            let ask = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.firstMatch
            if ask.waitForExistence(timeout: 10) {
                shot("13-asks-for-alerts")
                ask.buttons["Allow"].tap()
            } else {
                XCTFail("The iPhone never asked about alerts")
            }
            sleep(2)
            shot("14-settings")
        } else {
            XCTFail("No gear")
        }

        XCUIDevice.shared.appearance = .dark
        section("My Week", picture: "15-dark", expect: "Your week in soccer")
        XCUIDevice.shared.orientation = .landscapeLeft
        sleep(3)
        shot("16-sideways")
        XCUIDevice.shared.orientation = .portrait

        // Closed and opened again: everything must still be there.
        app.terminate()
        app.launch()
        XCTAssertTrue(find("Your week in soccer").waitForExistence(timeout: 30), "The app forgot its fan")
        sleep(3)
        shot("17-opened-again")
    }
}
