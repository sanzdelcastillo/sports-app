import AppIntents
import Foundation

/// "What soccer is on tonight with Pitchside?", asked out loud. Siri answers with the fan's own games that are still to
/// come today, when each one starts and which app it is on, without opening Pitchside. Never a score.
///
/// It reads what the app writes down for its widget (src/lib/widgetPlan.ts), and asks the server whether a kickoff has
/// moved since. The sentences are in Localizable.strings, because Siri speaks the language of the phone; the questions
/// a fan can ask are in AppShortcuts.strings. Apple wants the name of the app in every one of them.
@available(iOS 16.0, *)
struct SoccerTonight: AppIntent {
    static let title: LocalizedStringResource = "What soccer is on tonight?"
    static let description = IntentDescription("Tells you which of your teams' games are still to come today, at what time and on which app.")

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: IntentDialog(stringLiteral: await SpokenGames.today()))
    }
}

@available(iOS 16.0, *)
struct PitchsideShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: SoccerTonight(),
            phrases: [
                "What soccer is on tonight with \(.applicationName)",
                "What soccer is on today with \(.applicationName)",
                "What games are on tonight with \(.applicationName)",
                "Ask \(.applicationName) what soccer is on tonight",
                "My games tonight in \(.applicationName)",
            ],
            shortTitle: "Soccer tonight",
            systemImageName: "sportscourt"
        )
    }
}

/// The answer, in words that are easy to listen to.
enum SpokenGames {
    /// Kept by Capacitor's Preferences, which puts its own name in front of ours.
    private static let planKey = "CapacitorStorage.sfp.widget.v1"
    /// More than this is a list to look at, not one to listen to.
    private static let most = 4

    static func today(now: Date = Date()) async -> String {
        guard let text = UserDefaults.standard.string(forKey: planKey),
              var plan = try? JSONDecoder().decode(WidgetPlan.self, from: Data(text.utf8)), plan.feed != nil else {
            return String(localized: "Open Pitchside first and pick your teams.")
        }
        if let answer = await latest(plan.feed) { plan = plan.updated(by: answer, now: now) }
        return say(Moment(date: now, plan: plan))
    }

    static func say(_ moment: Moment) -> String {
        let days = moment.plan.days
        // Until four in the morning it is still "tonight".
        let morning = days.startOfDay(for: moment.date.addingTimeInterval(-4 * 3600)).addingTimeInterval(28 * 3600)
        let games = moment.games.filter { $0.starts < morning }
        guard !games.isEmpty else {
            guard let next = moment.games.first else { return String(localized: "None of your teams has a game in the next two weeks.") }
            let day = written("EEEE", next, moment)
            return smooth(String(localized: "None of your teams plays today. Next is \(next.home) against \(next.away), \(day) at \(hour(next, moment)), \(channel(next)).", comment: "home, away, weekday, time, where"))
        }
        var said = games.count == 1 ? [] : [String(localized: "You have \(games.count) games today.")]
        for game in games.prefix(most) {
            said.append(moment.isOn(game)
                ? String(localized: "On now: \(game.home) against \(game.away), \(channel(game)).", comment: "home, away, where")
                : String(localized: "\(game.home) against \(game.away) at \(hour(game, moment)), \(channel(game)).", comment: "home, away, time, where"))
        }
        if games.count > most { said.append(String(localized: "And \(games.count - most) more.")) }
        return smooth(said.joined(separator: " "))
    }

    private static func channel(_ game: WidgetPlan.Game) -> String {
        game.channel.isEmpty ? String(localized: "with no channel announced yet") : String(localized: "on \(game.channel)")
    }

    private static func hour(_ game: WidgetPlan.Game, _ moment: Moment) -> String { written("jmm", game, moment) }

    private static func written(_ template: String, _ game: WidgetPlan.Game, _ moment: Moment) -> String {
        let dates = DateFormatter()
        dates.timeZone = moment.plan.days.timeZone
        dates.setLocalizedDateFormatFromTemplate(template)
        return dates.string(from: game.starts)
    }

    /// Spanish says "a las 2:45" but "a la 1:45", and "p.m." needs no second full stop.
    private static func smooth(_ text: String) -> String {
        text.replacingOccurrences(of: " las 1:", with: " la 1:").replacingOccurrences(of: ".m..", with: ".m.")
    }

    /// The latest kickoffs, or nil when the server does not answer in time: Siri does not wait long.
    private static func latest(_ feed: WidgetPlan.Feed?) async -> WidgetPlan.Answer? {
        guard let feed = feed, let url = URL(string: feed.url) else { return nil }
        let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 5)
        guard let (data, response) = try? await URLSession.shared.data(for: request), (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONDecoder().decode(WidgetPlan.Answer.self, from: data)
    }
}
