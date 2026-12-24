import XCTest

/// Goal alerts and the score on the lock screen, with the practice server (server.py) in place of ours and of Apple.
/// What it sends was written by our real server code a moment ago (goal-payloads.mjs).
extension Walk {
    private var home: XCUIApplication { XCUIApplication(bundleIdentifier: "com.apple.springboard") }
    /// walk.sh hands these over: the number of Liverpool's next game, and what the lock screen will be told.
    private var game: String { ProcessInfo.processInfo.environment["PRACTICE_GAME"] ?? "" }

    private func practise() {
        app.launchEnvironment["PRACTICE_GOALS"] = "https://localhost:8443/goals"
        app.launchEnvironment["PRACTICE_LOCK"] = ProcessInfo.processInfo.environment["PRACTICE_LOCK"] ?? "[]"
    }

    private func notice(_ words: String) -> XCUIElement {
        home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", words)).firstMatch
    }

    func testGoalAlerts() throws {
        practise()
        becomeAFan()
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Goals")
        press(find("Goals", .switch), "Goals")
        let ask = home.alerts.firstMatch
        if ask.waitForExistence(timeout: 12) { ask.buttons["Allow"].tap() }
        press(find("Half-time and full time", .switch), "Half-time and full time")
        sleep(3)
        shot("80-goal-switches")
        XCUIDevice.shared.press(.home)
        // The practice server sends the goal as soon as it has heard from this phone.
        if notice("Goal for").waitForExistence(timeout: 120) {
            usleep(500_000)
            shot("81-goal")
            notice("Goal for").tap()
            if !app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'Liverpool'")).firstMatch.waitForExistence(timeout: 40) { XCTFail("Tapping the goal did not open the game") }
            sleep(5)
            shot("82-goal-opens-the-game")
        } else {
            XCTFail("The goal never came")
            shot("missing-goal")
            tree("goal", home)
        }
    }

    /// The same fan puts Liverpool's next game on the lock screen, where it begins, brings a goal and reaches half-time.
    func testLockScreen() throws {
        practise()
        becomeAFan()
        app.open(URL(string: "pitchside://game/\(game)")!)
        // A button that stays pressed is a switch to the iPhone.
        press(find("Show the score on your lock screen", .switch), "Show the score on your lock screen", wait: 60)
        sleep(3)
        shot("83-on-the-lock-screen")
        see("On your lock screen", wait: 20, "The iPhone did not take the score")
        XCUIDevice.shared.press(.home)
        sleep(4)
        shot("84-around-the-camera")
        // Holding it opens it.
        let island = home.descendants(matching: .any).matching(NSPredicate(format: "identifier CONTAINS[c] 'activit' OR label CONTAINS[c] 'Pitchside'")).firstMatch
        if island.exists { tree("island", home) }
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.03)).press(forDuration: 1.2)
        sleep(2)
        shot("85-island-open")
        XCUIDevice.shared.press(.home)
        let lock = NSSelectorFromString("pressLockButton")
        for (n, picture) in ["86-lock-screen", "87-lock-goal", "88-lock-half-time"].enumerated() {
            if XCUIDevice.shared.responds(to: lock) { XCUIDevice.shared.perform(lock) }
            sleep(2)
            // Waking it shows the lock screen.
            XCUIDevice.shared.press(.home)
            sleep(2)
            shot(picture)
            if n == 0 { tree("lock", home) }
            sleep(11)
        }
    }
}
