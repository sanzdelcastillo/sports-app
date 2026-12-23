import XCTest

/// The note the evening before an early game, and the question a fan can ask Siri.
extension Walk {
    private var home: XCUIApplication { XCUIApplication(bundleIdentifier: "com.apple.springboard") }
    /// One of the two ways the answer can go, wherever the phone writes it.
    private static var answer: NSPredicate { NSPredicate(format: "label CONTAINS[c] 'None of your teams' OR label CONTAINS[c] ' against '") }

    /// Tomorrow has two early games (server.py), and tonight's note about them comes in two minutes instead of at eight.
    func testEveningNote() throws {
        becomeAFan()
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Early games")
        press(find("Early games", .switch), "Early games")
        let ask = home.alerts.firstMatch
        if ask.waitForExistence(timeout: 12) { ask.buttons["Allow"].tap() }
        sleep(3)
        shot("70-early-games")
        app.terminate()

        let soon = Calendar.current.dateComponents([.hour, .minute], from: Date().addingTimeInterval(150))
        app.launchEnvironment["PRACTICE_KICKOFFS"] = "https://localhost:8443/kickoffs-early"
        app.launchEnvironment["PRACTICE_EVENING"] = "\(soon.hour ?? 20):\(soon.minute ?? 0)"
        app.launchEnvironment["PRACTICE_SIRI"] = "1"
        app.launch()
        see("Your week in soccer", wait: 90, "The app forgot its fan")
        sleep(6)
        XCUIDevice.shared.press(.home)
        let note = home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'Early games tomorrow'")).firstMatch
        if note.waitForExistence(timeout: 240) {
            usleep(700_000)
            shot("71-the-evening-before")
        } else {
            XCTFail("No note the evening before an early game")
            shot("missing-evening-note")
        }
    }

    /// Asked twice: out loud, and through Apple's Shortcuts app, where every question an app can answer is listed.
    /// Siri on a simulated iPhone has its moods, so a picture is taken of whatever happens and only Shortcuts must work.
    /// The answer needs iOS 26.2 (iphone.yml): from 26.5 on, a simulated iPhone runs no app's question, Apple's own
    /// included (developer.apple.com/forums/thread/836585). A real one does.
    func testSiri() throws {
        becomeAFan()
        XCUIDevice.shared.press(.home)
        sleep(3)
        XCUIDevice.shared.siriService.activate(voiceRecognitionText: "What soccer is on tonight with Pitchside")
        // The first time, an iPhone asks whether Siri may answer for this app at all.
        let turnOn = home.buttons["Turn On"].firstMatch
        if turnOn.waitForExistence(timeout: 25) {
            shot("72-siri-asks-first")
            turnOn.tap()
        }
        let spoken = home.descendants(matching: .any).matching(Self.answer).firstMatch
        let heard = spoken.waitForExistence(timeout: 30)
        shot("72-siri-answers")
        print("WALK out loud: \(heard ? spoken.label : "no answer on the screen")")
        tree("siri", home)
        XCUIDevice.shared.press(.home)
        sleep(2)

        let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
        shortcuts.launch()
        sleep(6)
        for words in ["Continue", "Not Now", "OK"] where shortcuts.buttons[words].exists {
            shortcuts.buttons[words].tap()
            sleep(3)
        }
        shot("73-shortcuts")
        func named(_ words: String) -> XCUIElement { shortcuts.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", words)).firstMatch }
        if !named("Soccer tonight").waitForExistence(timeout: 6) {
            let library = shortcuts.tabBars.buttons["Library"]
            if library.exists { library.tap() }
            for words in ["App Shortcuts", "All Shortcuts", "Pitchside"] where named(words).exists && !named("Soccer tonight").exists {
                named(words).tap()
                sleep(3)
            }
        }
        guard named("Soccer tonight").waitForExistence(timeout: 15) else {
            shot("missing-shortcut")
            tree("shortcuts", shortcuts)
            return XCTFail("The Shortcuts app does not list Pitchside's question")
        }
        shot("74-our-question")
        named("Soccer tonight").tap()
        let since = Date()
        var answer = ""
        while answer.isEmpty, Date().timeIntervalSince(since) < 45 {
            for screen in [shortcuts, home] where answer.isEmpty {
                let line = screen.descendants(matching: .any).matching(Self.answer).firstMatch
                if line.exists { answer = line.label }
            }
            sleep(1)
        }
        shot("75-the-answer")
        print("WALK the answer: \(answer.isEmpty ? "none on the screen" : answer)")
        tree("answer", home)
        tree("answer-shortcuts", shortcuts)
    }
}
