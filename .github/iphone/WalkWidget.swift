import CoreText
import SwiftUI
import WidgetKit
import XCTest

/// The widget: its faces drawn in every size, light and language, then the real one put on the Home Screen and tapped.
extension Walk {
    // MARK: - Pictures of every face

    private func plan(_ language: String, games: [WidgetPlan.Game], follows: Bool = true, zone: String = "America/New_York") -> WidgetPlan {
        let words = language == "fr"
            ? WidgetPlan.Words(live: "En direct", today: "Aujourd'hui", tomorrow: "Demain", next: "Vos prochains matchs", unset: "Chaîne à confirmer", none: "Aucun match dans les deux prochaines semaines", pick: "Choisissez vos équipes dans Pitchside", versus: "c.")
            : language == "es"
            ? WidgetPlan.Words(live: "En vivo", today: "Hoy", tomorrow: "Mañana", next: "Tus próximos partidos", unset: "Canal por definir", none: "Sin partidos en las próximas dos semanas", pick: "Elige tus equipos en Pitchside")
            : WidgetPlan.Words(live: "Live now", today: "Today", tomorrow: "Tomorrow", next: "Your next games", unset: "Channel not set yet", none: "No games in the next two weeks", pick: "Pick your teams in Pitchside")
        let feed = follows ? WidgetPlan.Feed(url: "https://localhost", whole: true) : nil
        return WidgetPlan(locale: ["es": "es-MX", "fr": "fr-CA"][language] ?? "en-US", zone: zone, feed: feed, words: words, games: games)
    }

    private func sheet(_ moment: Moment, _ light: ColorScheme, tinted: Bool = false) -> some View {
        func tile(_ family: WidgetFamily, _ width: CGFloat, _ height: CGFloat) -> some View {
            GamesFace(moment: moment, family: family).padding(14).frame(width: width, height: height)
                .background(tinted ? Color.black : Ink.paper).clipShape(RoundedRectangle(cornerRadius: 22))
        }
        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 14) {
                tile(.systemSmall, 158, 158)
                tile(.systemSmall, 148, 148)
            }
            tile(.systemMedium, 338, 158)
            tile(.systemMedium, 321, 148)
            tile(.systemLarge, 338, 354)
            GamesFace(moment: moment, family: .accessoryRectangular).frame(width: 160, height: 72).foregroundStyle(.white).padding(8).background(.black)
        }
        .padding(16)
        .background(Color(white: light == .dark ? 0.3 : 0.75))
        .environment(\.colorScheme, light)
        .environment(\.widgetRenderingMode, tinted ? .accented : .fullColor)
    }

    @MainActor
    func test6WidgetPictures() throws {
        for font in ["BarlowCondensed-Bold", "BarlowCondensed-SemiBold", "IBMPlexMono-Medium"] {
            let file = try XCTUnwrap(Bundle(for: Walk.self).url(forResource: font, withExtension: "ttf"), "No \(font)")
            CTFontManagerRegisterFontsForURL(file as CFURL, .process, nil)
        }
        let now = try XCTUnwrap(Dates.moment("2026-12-26T14:00:00Z")) // Saturday, 9 in the morning in New York
        func game(_ id: String, _ hours: Double, _ home: String, _ away: String, _ channel: String, _ mine: Bool, _ colors: [String]) -> WidgetPlan.Game {
            WidgetPlan.Game(id: id, kickoff: Dates.text(now.addingTimeInterval(hours * 3600)), home: home, away: away, league: "Premier League", channel: channel, mine: mine, colors: colors)
        }
        let busy = [
            game("a", 3.5, "Brighton & Hove Albion", "Wolverhampton Wanderers", "USA Network", false, ["#0057B8", "#FDB913"]),
            game("b", 6, "Real Madrid", "Girona", "ESPN+", true, ["#FFFFFF", "#CD2534"]),
            game("c", 26, "Inter Miami", "Nashville SC", "MLS Season Pass", true, ["#F7B5CD", "#ECE83A"]),
            game("d", 50, "Chelsea", "Arsenal", "", false, ["#034694", "#EF0107"]),
            game("e", 98, "Querétaro", "América", "Peacock or USA Network", true, ["#0A2A5E", "#F2E500"]),
            game("f", 200, "United States", "Mexico", "TNT", true, ["#0A3161", "#006847"]),
        ]
        let scenes: [(String, Moment, ColorScheme, Bool)] = [
            ("70-widget-light", Moment(date: now, plan: plan("en", games: busy)), .light, false),
            ("71-widget-es-dark", Moment(date: now, plan: plan("es", games: busy)), .dark, false),
            ("72-widget-live-one-game", Moment(date: now.addingTimeInterval(4 * 3600), plan: plan("es", games: [busy[0]])), .light, false),
            ("76-widget-fr", Moment(date: now, plan: plan("fr", games: busy)), .light, false),
            ("73-widget-tinted", Moment(date: now, plan: plan("en", games: Array(busy.dropFirst(2)))), .dark, true),
            ("74-widget-no-teams", Moment(date: now, plan: plan("en", games: [], follows: false)), .light, false),
            ("75-widget-no-games", Moment(date: now, plan: plan("es", games: [])), .dark, false),
        ]
        for (name, moment, light, tinted) in scenes {
            let renderer = ImageRenderer(content: sheet(moment, light, tinted: tinted))
            renderer.scale = 2
            let picture = XCTAttachment(image: try XCTUnwrap(renderer.uiImage, "Could not draw \(name)"))
            picture.name = name
            picture.lifetime = .keepAlways
            add(picture)
        }

        // What it does as the days go by, and when the server says a game has moved.
        let start = plan("en", games: busy)
        let moments = start.moments(from: now)
        XCTAssertEqual(moments.first?.games.first?.id, "a")
        let french = Moment(date: now, plan: plan("fr", games: busy))
        XCTAssertEqual(french.when(busy[1]), "Aujourd'hui 15\u{a0}h")
        XCTAssertEqual(french.when(busy[3]), "Lun. 28 déc. 11\u{a0}h")
        XCTAssertEqual(french.when(busy[0]), "Aujourd'hui 12\u{a0}h\u{a0}30")
        XCTAssertEqual(french.sides(busy[1]), "Real Madrid c. Girona")
        XCTAssertEqual(moments.first(where: { $0.date > now.addingTimeInterval(5.7 * 3600) })?.games.first?.id, "b", "A game that is over makes way for the next")
        let row = { (id: String, hours: Double, off: Bool) in
            WidgetPlan.Answer.Row(id: id, kickoff: Dates.text(now.addingTimeInterval(hours * 3600)), home: "H", away: "A", league: "L", channel: "NBC", mine: false, colors: ["", ""], off: off)
        }
        let after = start.updated(by: WidgetPlan.Answer(games: [row("a", 8, false), row("b", 6, true), row("d", 50, false), row("z", 70, false)]), now: now)
        let left = Moment(date: now, plan: after).games
        XCTAssertEqual(left.map(\.id), ["a", "d", "z"], "Moved, called off and new games")
        XCTAssertEqual(left.first?.channel, "USA Network", "The app's own words stay")
        XCTAssertEqual(left[1].channel, "NBC", "A channel announced since is filled in")
    }

    // MARK: - For the App Store

    /// The large widget by itself, for the store picture that store/pictures.py puts together. Real games of those days.
    @MainActor
    func test0StoreWidget() throws {
        for font in ["BarlowCondensed-Bold", "BarlowCondensed-SemiBold", "IBMPlexMono-Medium"] {
            let file = try XCTUnwrap(Bundle(for: Walk.self).url(forResource: font, withExtension: "ttf"), "No \(font)")
            CTFontManagerRegisterFontsForURL(file as CFURL, .process, nil)
        }
        func game(_ kickoff: String, _ league: String, _ home: String, _ away: String, _ channel: String, _ colors: [String]) -> WidgetPlan.Game {
            WidgetPlan.Game(id: kickoff + home, kickoff: kickoff, home: home, away: away, league: league, channel: channel, mine: true, colors: colors)
        }
        let english = [
            game("2026-12-26T17:30:00Z", "Premier League", "Hull City", "Liverpool", "Peacock", ["#F5A12D", "#C8102E"]),
            game("2026-12-27T19:00:00Z", "Premier League", "Crystal Palace", "Arsenal", "Peacock", ["#1B458F", "#EF0107"]),
            game("2027-01-02T20:00:00Z", "La Liga", "Espanyol", "Barcelona", "ESPN+", ["#007FC8", "#004D98"]),
            game("2027-01-03T15:15:00Z", "La Liga", "Real Madrid", "Getafe", "ESPN+", ["#FFFFFF", "#005999"]),
        ]
        let spanish = [
            game("2027-01-16T23:00:00Z", "Liga MX", "Chivas", "Atlético San Luis", "Prime Video", ["#CD1731", "#D4002A"]),
            game("2027-01-17T16:00:00Z", "La Liga", "Barcelona", "Elche", "Sky Sports", ["#004D98", "#00974A"]),
            game("2027-01-17T16:00:00Z", "La Liga", "Málaga", "Real Madrid", "Sky Sports", ["#0A5DA6", "#FFFFFF"]),
            game("2027-01-24T03:00:00Z", "Liga MX", "Tigres", "Chivas", "Azteca 7", ["#F9B233", "#CD1731"]),
        ]
        let french = [
            game("2026-12-26T17:30:00Z", "Premier League", "Hull City", "Liverpool", "Fubo", ["#F5A12D", "#C8102E"]),
            game("2026-12-27T19:00:00Z", "Premier League", "Crystal Palace", "Arsenal", "Fubo", ["#1B458F", "#EF0107"]),
            game("2027-01-02T20:00:00Z", "La Liga", "Espanyol", "Barcelone", "TSN Premium", ["#007FC8", "#004D98"]),
            game("2027-01-03T15:15:00Z", "La Liga", "Real Madrid", "Getafe", "TSN Premium", ["#FFFFFF", "#005999"]),
        ]
        for (name, language, now, games, zone) in [
            ("store-widget-en", "en", "2026-12-26T14:41:00Z", english, "America/New_York"),
            ("store-widget-fr", "fr", "2026-12-26T14:41:00Z", french, "America/Toronto"),
            ("store-widget-es", "es", "2027-01-16T15:41:00Z", spanish, "America/Mexico_City"),
        ] {
            let moment = Moment(date: try XCTUnwrap(Dates.moment(now)), plan: plan(language, games: games, zone: zone))
            let renderer = ImageRenderer(content: GamesFace(moment: moment, family: .systemLarge).padding(16).frame(width: 364, height: 382).background(Ink.paper).environment(\.colorScheme, .light))
            renderer.scale = 3
            let picture = XCTAttachment(image: try XCTUnwrap(renderer.uiImage, "Could not draw \(name)"))
            picture.name = name
            picture.lifetime = .keepAlways
            add(picture)
        }
    }

    // MARK: - The real one

    /// Whether the middle of the gallery is still white. The widget's own paper color is a shade warmer.
    private func galleryIsBlank() -> Bool {
        guard let screen = XCUIScreen.main.screenshot().image.cgImage,
              let middle = screen.cropping(to: CGRect(x: screen.width * 2 / 5, y: screen.height / 2, width: screen.width / 5, height: screen.height / 12)) else { return false }
        var color = [UInt8](repeating: 0, count: 4)
        color.withUnsafeMutableBytes { spot in
            let one = CGContext(data: spot.baseAddress, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            one?.interpolationQuality = .medium
            one?.draw(middle, in: CGRect(x: 0, y: 0, width: 1, height: 1))
        }
        return color[2] > 250
    }

    func test7WidgetOnTheHomeScreen() throws {
        becomeAFan()
        XCUIDevice.shared.press(.home)
        sleep(4)
        let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        func named(_ words: String, _ kind: XCUIElement.ElementType = .any) -> XCUIElement {
            home.descendants(matching: kind).matching(NSPredicate(format: "label CONTAINS[c] %@", words)).firstMatch
        }
        // An empty spot, held until the icons shake.
        home.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.66)).press(forDuration: 3)
        sleep(2)
        shot("80-icons-shake")
        let edit = named("Edit", .button)
        guard edit.waitForExistence(timeout: 10) else { tree("shake", home); return XCTFail("No Edit button on the Home Screen") }
        edit.tap()
        sleep(2)
        let addWidget = named("Add Widget")
        guard addWidget.waitForExistence(timeout: 10) else { tree("edit", home); shot("missing-add-widget"); return XCTFail("No Add Widget") }
        addWidget.tap()
        sleep(4)
        let search = home.searchFields.firstMatch
        guard search.waitForExistence(timeout: 20) else { tree("gallery", home); shot("missing-gallery"); return XCTFail("No widget gallery") }
        search.tap()
        sleep(2)
        search.typeText("Pitchside")
        sleep(4)
        shot("81-gallery-search")
        let results = home.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] 'Pitchside' AND elementType != %d", XCUIElement.ElementType.icon.rawValue)).allElementsBoundByIndex.last { $0.isHittable }
        guard let ours = results else { tree("search", home); return XCTFail("The gallery does not know Pitchside") }
        ours.tap()
        sleep(3)
        // The widget's very first start can take a while on a cloud Mac.
        let since = Date()
        while galleryIsBlank(), Date().timeIntervalSince(since) < 90 { sleep(3) }
        print("WALK the gallery \(galleryIsBlank() ? "was still blank" : "had drawn the widget") after \(Int(Date().timeIntervalSince(since)) + 3) seconds")
        shot("82-gallery-small")
        home.swipeLeft()
        sleep(3)
        shot("83-gallery-medium")
        home.swipeLeft()
        sleep(3)
        shot("84-gallery-large")
        home.swipeRight()
        sleep(2)
        let buttons = home.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'Add Widget'")).allElementsBoundByIndex.last { $0.isHittable }
        guard let put = buttons else { tree("detail", home); return XCTFail("No button to add the widget") }
        put.tap()
        sleep(3)
        XCUIDevice.shared.press(.home)
        sleep(20) // it asks the server for the latest kickoffs
        // When the icons had already stopped shaking, the button led to the first page of icons, and the widget is on ours.
        if !home.icons["Pitchside"].firstMatch.isHittable { home.swipeLeft(); sleep(2) }
        shot("85-on-the-home-screen")

        let widget = home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] ' vs '")).firstMatch
        guard widget.waitForExistence(timeout: 15) else { tree("home", home); return XCTFail("The widget shows no game") }
        print("WALK the widget says: \(widget.label)")
        widget.tap()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 20), "A tap on the widget did not open the app")
        sleep(5)
        shot("86-tapped")
        XCTAssertTrue(app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'My Week'")).firstMatch.waitForExistence(timeout: 20), "A tap on the widget did not open the game")
    }
}
