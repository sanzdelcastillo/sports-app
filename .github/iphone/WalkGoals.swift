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

    /// What the practice server has been told so far, or an empty text while it says nothing.
    private func heard() -> String {
        var words = ""
        let done = expectation(description: "the practice server answers")
        URLSession.shared.dataTask(with: URL(string: "https://localhost:8443/heard")!) { data, _, _ in
            words = data.flatMap { String(data: $0, encoding: .utf8) } ?? ""
            done.fulfill()
        }.resume()
        wait(for: [done], timeout: 60)
        return words
    }

    private func waitToHear(_ words: String, for seconds: TimeInterval) -> Bool {
        let since = Date()
        while !heard().contains(words) {
            if Date().timeIntervalSince(since) > seconds { return false }
            sleep(2)
        }
        return true
    }

    func testGoalAlerts() throws {
        practise()
        becomeAFan()
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Goals")
        press(find("Half-time and full time", .switch), "Half-time and full time")
        let ask = home.alerts.firstMatch
        if ask.waitForExistence(timeout: 12) { ask.buttons["Allow"].tap() }
        sleep(3)
        press(find("Goals", .switch), "Goals")
        // Out of the app the moment it is switched on: our server must have heard of it all the same.
        XCUIDevice.shared.press(.home)
        if !waitToHear("\"goals\"", for: 40) { XCTFail("Leaving at once, the phone did not say that it wants goals") }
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
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Goals")
        sleep(2)
        shot("80-goal-switches")
    }

    /// The same fan puts Liverpool's next game on the lock screen, where it begins, brings a goal and reaches half-time.
    func testLockScreen() throws {
        practise()
        becomeAFan()
        app.open(URL(string: "pitchside://game/\(game)")!)
        // A button that stays pressed is a switch to the iPhone.
        press(find("Show the score on your lock screen", .switch), "Show the score on your lock screen", wait: 60)
        see("On your lock screen", wait: 20, "The iPhone did not take the score")
        // Straight away, as anybody does: Apple has not even made the address yet that our server needs.
        XCUIDevice.shared.press(.home)
        if !waitToHear("\"lock\"", for: 40) { XCTFail("With the app gone from the screen, our server was not told where the score goes") }
        let lock = NSSelectorFromString("pressLockButton")
        func wakeOnTheLockScreen() {
            if XCUIDevice.shared.responds(to: lock) { XCUIDevice.shared.perform(lock) }
            sleep(2)
            XCUIDevice.shared.press(.home)
            sleep(2)
        }
        for (n, picture) in ["86-lock-screen", "87-lock-goal", "88-lock-half-time"].enumerated() {
            wakeOnTheLockScreen()
            shot(picture)
            if n == 0 { tree("lock", home) }
            sleep(9)
        }
        // iOS asks once whether the app may do this. From then on the score also sits around the camera.
        wakeOnTheLockScreen()
        let allow = home.buttons["Allow"].firstMatch
        if allow.waitForExistence(timeout: 6) { allow.tap() }
        sleep(3)
        shot("89-lock-allowed")
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.99)).press(forDuration: 0.05, thenDragTo: home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3)))
        XCUIDevice.shared.press(.home)
        sleep(10)
        shot("84-around-the-camera")
        // Holding it opens it.
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.03)).press(forDuration: 1.5)
        sleep(1)
        shot("85-island-open")
        tree("island", home)
        app.activate()
        see("On your lock screen", wait: 40, "Back in the app, the game no longer says that it is on the lock screen")
        sleep(2)
        shot("83-on-the-lock-screen")
    }
}
