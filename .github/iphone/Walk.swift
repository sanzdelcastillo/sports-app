import XCTest

/// A new fan's first minutes on a simulated iPhone, with a picture at every stop.
/// It presses things by the names VoiceOver reads out, so a control without a name fails here.
/// walk.sh runs the parts in turn; each one goes on from where the last one left the phone.
final class Walk: XCTestCase {
    let app = XCUIApplication()

    override func setUpWithError() throws {
        continueAfterFailure = true
    }

    // MARK: - Hands and eyes

    func shot(_ name: String) {
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    /// The first thing of a kind whose name is, or begins with, these words. Capitals do not matter.
    func find(_ words: String, _ kind: XCUIElement.ElementType = .any) -> XCUIElement {
        app.webViews.descendants(matching: kind).matching(NSPredicate(format: "label ==[c] %@ OR label BEGINSWITH[c] %@", words, words)).firstMatch
    }

    func findWith(_ words: String, _ kind: XCUIElement.ElementType = .any) -> XCUIElement {
        app.webViews.descendants(matching: kind).matching(NSPredicate(format: "label CONTAINS[c] %@", words)).firstMatch
    }

    /// The big button on a game's page, whatever it says for this game.
    private var toTheService: XCUIElement {
        let words = ["Open in ", "Check ", "Watch free on "].map { "label BEGINSWITH '\($0)'" }.joined(separator: " OR ")
        return app.webViews.links.matching(NSPredicate(format: words)).firstMatch
    }

    private func drag(from: CGFloat, to: CGFloat) {
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: from))
        start.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: to)))
    }

    /// Scroll until the thing is clear of the bars at the top and the bottom.
    private func bring(_ thing: XCUIElement) {
        let height = app.frame.height
        for _ in 0..<12 {
            let middle = thing.frame.midY
            if middle > height * 0.72 { drag(from: 0.62, to: 0.36) } else if middle < height * 0.14 { drag(from: 0.36, to: 0.62) } else { return }
        }
    }

    /// The same for a row of buttons that scrolls sideways.
    private func bringSideways(_ thing: XCUIElement) {
        let width = app.frame.width
        for _ in 0..<8 {
            let middle = thing.frame.midX
            let height = thing.frame.midY / app.frame.height
            let spot = { (x: CGFloat) in self.app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: height)) }
            if middle > width - 24 { spot(0.75).press(forDuration: 0.05, thenDragTo: spot(0.35)) } else if middle < 24 { spot(0.35).press(forDuration: 0.05, thenDragTo: spot(0.75)) } else { return }
        }
    }

    @discardableResult
    func press(_ thing: XCUIElement, _ name: String, wait: TimeInterval = 20) -> Bool {
        guard thing.waitForExistence(timeout: wait) else {
            XCTFail("Could not find “\(name)”")
            shot("missing-\(name)")
            return false
        }
        bring(thing)
        bringSideways(thing)
        thing.tap()
        return true
    }

    func see(_ words: String, wait: TimeInterval = 25, _ complaint: String? = nil) {
        if !find(words).waitForExistence(timeout: wait) {
            XCTFail(complaint ?? "Could not see “\(words)”")
            shot("unseen-\(words)")
        }
    }

    /// An alert at the top of the screen, whatever app is open.
    private func banner(_ words: String) -> XCUIElement {
        XCUIApplication(bundleIdentifier: "com.apple.springboard").descendants(matching: .any)
            .matching(NSPredicate(format: "label CONTAINS[c] %@", words)).firstMatch
    }

    func section(_ name: String, expect: String, picture: String) {
        let tab = app.webViews.links.matching(NSPredicate(format: "label ==[c] %@", name)).firstMatch
        guard tab.waitForExistence(timeout: 15) else {
            XCTFail("No “\(name)” in the bar")
            return
        }
        tab.tap()
        see(expect)
        sleep(4)
        shot(picture)
    }

    /// Tap a box until its keyboard is up. The very first keyboard on a new phone can take its time.
    private func open(_ box: XCUIElement) -> Bool {
        for _ in 0..<4 {
            // At the far end, so the cursor lands after what is already there.
            box.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.5)).tap()
            if app.keyboards.firstMatch.waitForExistence(timeout: 10) {
                usleep(700_000)
                return true
            }
        }
        XCTFail("The keyboard never came")
        shot("missing-keyboard")
        return false
    }

    /// Type in the search box, look, and put the keyboard away with its own key.
    func search(_ words: String, erase: Int = 0, picture: String? = nil) {
        let box = app.webViews.searchFields.firstMatch
        guard box.waitForExistence(timeout: 15), open(box) else {
            XCTFail("No search box")
            return
        }
        if erase > 0 { box.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: erase)) }
        if !words.isEmpty { box.typeText(words) }
        sleep(3)
        if let picture = picture { shot(picture) }
        XCTAssertGreaterThan(box.frame.minX, 8, "The page zoomed when the search box was tapped")
        box.typeText("\n")
        sleep(1)
        XCTAssertEqual(app.keyboards.count, 0, "The keyboard did not go away")
    }

    /// A fan with two clubs and one app, however the last part left the phone.
    func becomeAFan() {
        app.launch()
        // Whichever page comes first. On a slow Mac the very first start can take a minute.
        let (welcome, week) = (find("Who do you follow?"), find("Your week in soccer"))
        let since = Date()
        while !welcome.exists, !week.exists, Date().timeIntervalSince(since) < 120 { sleep(1) }
        if welcome.exists {
            press(find("Chelsea", .switch), "Chelsea")
            press(find("Liverpool", .switch), "Liverpool")
            press(find("Continue", .button), "Continue")
            press(find("Peacock", .switch), "Peacock")
            press(find("Build my week", .button), "Build my week")
        }
        see("Your week in soccer", wait: 90)
        sleep(8)
    }

    /// Everything on the screen, in words, for when something is not where it was expected.
    func tree(_ name: String, _ screen: XCUIApplication) {
        let words = XCTAttachment(string: screen.debugDescription)
        words.name = "tree-\(name).txt"
        words.lifetime = .keepAlways
        add(words)
    }

    // MARK: - The walk

    func test1NewFan() throws {
        // The app writes down which section it calls lit (PageViewController.swift): the pictures must agree.
        app.launchEnvironment["PRACTICE_PAGE"] = "bar"
        app.launch()
        see("Who do you follow?", wait: 180, "The first screen never came")
        sleep(3)
        shot("01-first-open")
        press(find("Chelsea", .switch), "Chelsea")
        search("Real Madrid", picture: "02-search")
        press(find("Real Madrid Spain", .switch), "Real Madrid")
        search("Inter Miami", erase: 11)
        press(find("Inter Miami", .switch), "Inter Miami")
        search("", erase: 11)
        sleep(1)
        shot("03-picked")
        press(find("Continue", .button), "Continue")

        see("Which apps do you pay for?")
        shot("04-apps")
        for name in ["Peacock", "Paramount+", "ESPN+"] { press(find(name, .switch), name) }
        press(find("Build my week", .button), "Build my week")
        see("Your week in soccer")
        sleep(10)
        shot("05-my-week")
        app.swipeUp()
        sleep(1)
        shot("06-my-week-lower")
        app.swipeDown()

        if press(findWith("on your apps", .link), "Tonight on your apps") {
            sleep(5)
            shot("07-tonight")
            press(find("Sat"), "Saturday")
            sleep(5)
            shot("08-saturday")
        }

        section("Tables", expect: "Tables", picture: "09-tables")
        section("News", expect: "News", picture: "10-news")
        section("Following", expect: "Following", picture: "11-following")
        section("Apps", expect: "My apps", picture: "12-apps")
        section("My Week", expect: "Your week in soccer", picture: "13-my-week-again")

        if press(findWith(" vs ", .link), "a game") {
            sleep(6)
            shot("14-game")
            // No streaming app is installed here, so the phone hands the service to Safari. What matters is that it leaves our app.
            press(toTheService, "the button to the service")
            let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
            XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 25), "The service did not open outside the app")
            // No picture here: a heavy page in Safari can hold up the camera on a small simulated phone.
            sleep(3)
            app.activate()
            sleep(3)
        }

        section("My Week", expect: "Your week in soccer", picture: "16-back")
        if press(find("Calendar", .link), "Calendar") {
            see("Your games in your calendar")
            shot("17-calendar")
            press(find("Add to Apple Calendar", .link), "Add to Apple Calendar")
            sleep(4)
            shot("18-apple-asks")
            let calendar = XCUIApplication(bundleIdentifier: "com.apple.mobilecal")
            print("WALK Apple Calendar is \(calendar.wait(for: .runningForeground, timeout: max(60, Self.patience)) ? "open" : "not open")")
            sleep(3)
            shot("19-apple-calendar")
        }
    }

    /// A simulated iPhone with iOS 27 needs up to a quarter of an hour after its very first start before it asks about alerts or
    /// opens Apple's calendar, whichever app wants it. Both come in the end, and the walk waits for them.
    static let patience: TimeInterval = ProcessInfo.processInfo.isOperatingSystemAtLeast(OperatingSystemVersion(majorVersion: 27, minorVersion: 0, patchVersion: 0)) ? 900 : 30

    func test2AlertsAndMemory() throws {
        let start = Date()
        app.launch()
        see("Your week in soccer", wait: 40, "The app forgot its fan")
        print("WALK opened again in \(String(format: "%.1f", Date().timeIntervalSince(start))) s")
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Kickoff alerts")
        press(find("Kickoff alerts", .switch), "Kickoff alerts")
        let ask = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.firstMatch
        if ask.waitForExistence(timeout: Self.patience) {
            shot("20-asks-for-alerts")
            ask.buttons["Allow"].tap()
        } else {
            XCTFail("The iPhone never asked about alerts")
        }
        sleep(3)
        shot("21-alerts-on")

        // Leave the app: the iPhone reads the next two weeks of games by itself and files their alerts.
        XCUIDevice.shared.press(.home)
        sleep(15)
        app.activate()
        section("My Week", expect: "Your week in soccer", picture: "22-returned")
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        XCTAssertTrue(findWith("Kickoffs last checked").waitForExistence(timeout: 15), "The iPhone did not check the kickoffs by itself")
        shot("23-kickoffs-checked")

        let kinds: [XCUIElement.ElementType] = [.popUpButton, .button, .comboBox, .picker, .other]
        if let list = kinds.map({ find("Time zone", $0) }).first(where: { $0.exists }) {
            press(list, "the time zone")
            sleep(2)
            shot("24-time-zones")
            // A tap beside the list closes it.
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.05, dy: 0.5)).tap()
            sleep(1)
        } else {
            XCTFail("No list of time zones")
        }

        section("My Week", expect: "Your week in soccer", picture: "26-my-week")
        XCUIDevice.shared.orientation = .landscapeLeft
        sleep(3)
        shot("25-sideways")
        XCUIDevice.shared.orientation = .portrait
    }

    /// The phone is set to dark before this one starts.
    func test3Dark() throws {
        app.launch()
        see("Your week in soccer", wait: 40, "The app forgot its fan")
        sleep(6)
        shot("30-dark-week")
        section("Tables", expect: "Tables", picture: "31-dark-tables")
        section("Apps", expect: "My apps", picture: "32-dark-apps")
        press(app.webViews.links["Settings"].firstMatch, "the gear")
        see("Kickoff alerts")
        shot("33-dark-settings")
    }

    /// Two games from the practice server (server.py) stand in for real ones: one is about to kick off, the other moves.
    func test4AlertsRing() throws {
        app.launchEnvironment["PRACTICE_KICKOFFS"] = "https://localhost:8443/kickoffs"
        app.launch()
        see("Your week in soccer", wait: 40, "The app forgot its fan")
        sleep(8)
        XCUIDevice.shared.press(.home)
        sleep(2)
        shot("40-home-screen")
        if banner("Arsenal v Chelsea").waitForExistence(timeout: 80) {
            shot("41-alert-rings")
        } else {
            XCTFail("The kickoff alert did not ring while the app was closed")
            shot("missing-alert")
        }
        sleep(10)
        app.activate()
        usleep(900_000)
        XCUIDevice.shared.press(.home)
        if banner("Kickoff moved").waitForExistence(timeout: 30) {
            shot("42-kickoff-moved")
        } else {
            XCTFail("Nobody was told that a kickoff moved")
            shot("missing-moved")
        }
    }

    /// The phone is set to Spanish before this one starts. Nobody chose a language in the app, so it follows the phone.
    func test5Spanish() throws {
        app.launchEnvironment["PRACTICE_KICKOFFS"] = "https://localhost:8443/kickoffs-es"
        app.launch()
        see("Tu semana de fútbol", wait: 60, "The app did not follow the phone into Spanish")
        sleep(8)
        shot("60-es-week")
        section("Tablas", expect: "Tablas", picture: "61-es-tables")
        section("Noticias", expect: "Noticias", picture: "62-es-news")
        section("Siguiendo", expect: "Siguiendo", picture: "63-es-following")
        section("Apps", expect: "Mis apps", picture: "64-es-apps")
        section("Mi semana", expect: "Tu semana de fútbol", picture: "65-es-week-again")
        if press(findWith(" vs ", .link), "a game") {
            sleep(6)
            shot("66-es-game")
        }
        press(app.webViews.links["Configuración"].firstMatch, "the gear")
        see("Idioma")
        see("Avisos de partidos")
        shot("67-es-settings")

        // Out and back in, so the phone reads the games twice. The second time one of them has moved.
        XCUIDevice.shared.press(.home)
        sleep(12)
        app.activate()
        usleep(900_000)
        XCUIDevice.shared.press(.home)
        if banner("Cambio de hora").waitForExistence(timeout: 30) {
            usleep(700_000) // it slides in
            shot("68-es-kickoff-moved")
        } else {
            XCTFail("Nobody was told in Spanish that a kickoff moved")
            shot("missing-es-moved")
        }
    }
}
