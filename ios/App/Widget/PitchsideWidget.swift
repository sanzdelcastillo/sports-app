import SwiftUI
import WidgetKit

@main
struct PitchsideWidgets: WidgetBundle {
    var body: some Widget {
        NextGamesWidget()
        LiveScoreWidget()
    }
}

/// The Home Screen and Lock Screen widget: the fan's next games, their time and the app each one is on. Never a score.
struct NextGamesWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "next-games", provider: NextGames()) { moment in
            WidgetFace(moment: moment)
        }
        .configurationDisplayName("Next games")
        .description("Your next games, their time and the app each one is on.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
        .contentMarginsDisabled()
    }
}

private struct WidgetFace: View {
    @Environment(\.widgetFamily) private var family
    let moment: Moment

    var body: some View {
        let onHomeScreen = [.systemSmall, .systemMedium, .systemLarge].contains(family)
        GamesFace(moment: moment, family: family)
            .padding(onHomeScreen ? 14 : 0)
            .widgetURL(moment.games.first?.link)
            .containerBackground(for: .widget) { Ink.paper }
    }
}

struct NextGames: TimelineProvider {
    func placeholder(in context: Context) -> Moment { .sample }

    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) {
        let now = Date()
        let mine = Shelf.plan().map { Moment(date: now, plan: $0) }
        // The gallery shows the fan's own games when there are any, else made-up ones.
        if context.isPreview, mine?.games.isEmpty ?? true { completion(.sample) } else { completion(mine ?? Moment(date: now, plan: .unopened)) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) {
        let now = Date()
        guard let saved = Shelf.plan() else {
            completion(Timeline(entries: [Moment(date: now, plan: .unopened)], policy: .never))
            return
        }
        Task {
            var plan = saved
            if let answer = await Shelf.ask(saved.feed) { plan = saved.updated(by: answer, now: now) }
            completion(Timeline(entries: plan.moments(from: now), policy: .after(plan.nextLook(from: now))))
        }
    }
}

/// Where the app leaves its plan for the widget (WidgetShelf.swift), and the way to the server.
enum Shelf {
    static func plan() -> WidgetPlan? {
        guard let text = UserDefaults(suiteName: "group.com.pitchside.app")?.string(forKey: "widget") else { return nil }
        return try? JSONDecoder().decode(WidgetPlan.self, from: Data(text.utf8))
    }

    /// The latest kickoffs, or nil when the server does not answer; then the plan stays as the app left it.
    static func ask(_ feed: WidgetPlan.Feed?) async -> WidgetPlan.Answer? {
        guard let feed = feed, let url = URL(string: feed.url) else { return nil }
        let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        guard let (data, response) = try? await URLSession.shared.data(for: request), (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONDecoder().decode(WidgetPlan.Answer.self, from: data)
    }
}

extension WidgetPlan {
    /// Before the app has ever been opened. These words follow the phone's language (Localizable.strings).
    static var unopened: WidgetPlan {
        let ask = String(localized: "Open Pitchside and pick your teams")
        let words = Words(live: String(localized: "Live now"), today: String(localized: "Today"), tomorrow: String(localized: "Tomorrow"), next: String(localized: "Your next games"), unset: "", none: ask, pick: ask)
        return WidgetPlan(locale: Locale.current.identifier, zone: nil, feed: nil, words: words, games: [])
    }
}

extension Moment {
    /// For the gallery, before there are teams.
    static var sample: Moment {
        var plan = WidgetPlan.unopened
        let now = Date()
        let start = plan.days.startOfDay(for: now)
        func at(_ day: Int, _ hour: Double) -> String { Dates.text(start.addingTimeInterval((Double(day) * 24 + hour) * 3600)) }
        let you = String(localized: "Your team")
        let them = String(localized: "The visitors")
        let country = String(localized: "Your country")
        plan.games = [
            WidgetPlan.Game(id: "1", kickoff: at(1, 15), home: you, away: them, league: "", channel: "Peacock", mine: true, colors: ["#17643F", "#E5A62E"]),
            WidgetPlan.Game(id: "2", kickoff: at(4, 12.5), home: them, away: you, league: "", channel: "Paramount+", mine: true, colors: ["#E5A62E", "#17643F"]),
            WidgetPlan.Game(id: "3", kickoff: at(6, 20), home: country, away: them, league: "", channel: "TNT", mine: false, colors: ["#A5392B", "#2F6DB5"]),
        ]
        return Moment(date: now, plan: plan)
    }
}
