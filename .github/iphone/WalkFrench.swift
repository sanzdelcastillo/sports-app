import XCTest

/// A new fan in Montreal: the whole phone is in French (walk.sh sets it), and nobody has chosen a language in the app.
extension Walk {
    func testFrench() throws {
        app.launch()
        see("Qui suivez-vous?", wait: 90, "The app did not follow the phone into French")
        sleep(3)
        shot("60-fr-first-open")
        search("montréal", picture: "61-fr-search")
        press(find("CF Montréal", .switch), "CF Montréal")
        search("arsenal", erase: 8)
        press(find("Arsenal", .switch), "Arsenal")
        search("canada", erase: 7)
        press(find("Canada", .switch), "Canada")
        search("", erase: 6)
        press(find("Continuer", .button), "Continuer")
        see("Quelles sont vos applis?")
        press(find("Canada"), "Canada, where the fan watches")
        sleep(1)
        press(find("DAZN+", .switch), "DAZN+")
        shot("62-fr-apps")
        press(find("Préparer ma semaine", .button), "Préparer ma semaine")
        see("Votre semaine de soccer", wait: 60)
        sleep(10)
        shot("63-fr-week")
        app.swipeUp()
        sleep(1)
        shot("64-fr-week-lower")
        app.swipeDown()
        section("Classements", expect: "Classements", picture: "65-fr-tables")
        section("Nouvelles", expect: "Nouvelles", picture: "66-fr-news")
        section("Applis", expect: "Mes applis", picture: "67-fr-apps")
        section("Ma semaine", expect: "Votre semaine de soccer", picture: "68-fr-week-again")
        if press(app.webViews.links.matching(NSPredicate(format: "label CONTAINS[c] ' c. '")).firstMatch, "a game") {
            sleep(6)
            shot("69-fr-game")
        }
        press(app.webViews.links["Réglages"].firstMatch, "the gear")
        see("Langue")
        see("Alertes de coup d'envoi")
        sleep(2)
        shot("60-fr-settings")
    }

    /// The question for Siri, as the Shortcuts app of a French phone lists it.
    func testFrenchShortcut() throws {
        app.launch()
        see("Votre semaine de soccer", wait: 60)
        sleep(6)
        XCUIDevice.shared.press(.home)
        let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
        shortcuts.launch()
        sleep(6)
        for words in ["Continuer", "Plus tard", "Pas maintenant", "OK"] where shortcuts.buttons[words].exists {
            shortcuts.buttons[words].tap()
            sleep(3)
        }
        func named(_ words: String) -> XCUIElement { shortcuts.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", words)).firstMatch }
        if !named("Soccer ce soir").waitForExistence(timeout: 6) {
            for words in ["Bibliothèque", "Raccourcis d’app", "Raccourcis des apps", "Tous les raccourcis", "Pitchside"] where named(words).exists && !named("Soccer ce soir").exists {
                named(words).tap()
                sleep(3)
            }
        }
        shot("70-fr-shortcuts")
        guard named("Soccer ce soir").waitForExistence(timeout: 15) else {
            tree("fr-shortcuts", shortcuts)
            return XCTFail("The Shortcuts app does not know the French question")
        }
        named("Soccer ce soir").tap()
        sleep(8)
        shot("71-fr-shortcut-answers")
    }
}
