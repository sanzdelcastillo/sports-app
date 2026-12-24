import Foundation
import WidgetKit

/// What the app writes down for its widget: the games to come, in the fan's own words and with the fan's own apps.
/// The web side is src/lib/widgetPlan.ts; WidgetShelf.swift hands it over when the app leaves the screen.
struct WidgetPlan: Codable {
    struct Game: Codable, Hashable {
        let id: String
        var kickoff: String
        let home: String
        let away: String
        let league: String
        /// "Peacock". Empty while nobody has said.
        var channel: String
        /// On something the fan has, or free.
        var mine: Bool
        /// A color for each side.
        let colors: [String]

        var starts: Date { Dates.moment(kickoff) ?? .distantPast }
        var ends: Date { starts.addingTimeInterval(Game.length) }
        /// Opens this game in the app (src/native/widget.ts).
        var link: URL? { URL(string: "pitchside://game/\(id)") }

        /// A game with its half-time and its added time.
        static let length: TimeInterval = 125 * 60
    }

    struct Feed: Codable {
        let url: String
        /// False when the fan follows more than one address can hold, so a missing game means nothing.
        let whole: Bool
    }

    struct Words: Codable {
        let live: String
        let today: String
        let tomorrow: String
        let next: String
        let unset: String
        let none: String
        let pick: String
        /// Between two clubs: "vs", in French "c.". Missing in a plan an older app wrote down.
        var versus: String?
    }

    /// For the dates: "es-MX".
    let locale: String
    /// The place whose time the fan picked. Missing when kickoffs follow the phone.
    let zone: String?
    /// Missing while the fan follows nothing.
    let feed: Feed?
    let words: Words
    var games: [Game]
}

/// The widget at one moment: the games that are not over yet, the first one first.
struct Moment: TimelineEntry {
    let date: Date
    let plan: WidgetPlan
    let games: [WidgetPlan.Game]

    init(date: Date, plan: WidgetPlan) {
        self.date = date
        self.plan = plan
        games = plan.games.filter { $0.ends > date }.sorted { ($0.starts, $0.id) < ($1.starts, $1.id) }
    }

    func isOn(_ game: WidgetPlan.Game) -> Bool { game.starts <= date }

    // MARK: - Days and hours, the way the app writes them

    private var english: Bool { plan.locale.hasPrefix("en") }
    private var french: Bool { plan.locale.hasPrefix("fr") }

    private func written(_ format: String, _ game: WidgetPlan.Game) -> String {
        let dates = DateFormatter()
        dates.locale = Locale(identifier: plan.locale)
        dates.timeZone = plan.days.timeZone
        dates.dateFormat = format
        return dates.string(from: game.starts)
    }

    /// "9:00". French counts to twenty-four: "19 h 30", "20 h".
    func hour(_ game: WidgetPlan.Game) -> String {
        guard french else { return written("h:mm", game) }
        return written("H'\u{a0}h\u{a0}'mm", game).replacingOccurrences(of: "\u{a0}h\u{a0}00", with: "\u{a0}h")
    }
    /// "AM", "a.m.". Nothing in French.
    func half(_ game: WidgetPlan.Game) -> String { french ? "" : written("a", game).replacingOccurrences(of: "\u{a0}", with: "") }

    /// "Today", "Tomorrow", "Sun, Dec 27". Short: "Sun".
    func day(_ game: WidgetPlan.Game, short: Bool = false) -> String {
        let days = plan.days
        let away = days.dateComponents([.day], from: days.startOfDay(for: date), to: days.startOfDay(for: game.starts)).day ?? 0
        if away <= 0 { return plan.words.today }
        if away == 1 { return plan.words.tomorrow }
        let near = short && away < 7
        let whole = written(near ? "EEE" : english ? "EEE, MMM d" : "EEE d MMM", game)
        // French keeps its full stops ("Sam. 26 déc.") and says "1er janvier".
        let text = french ? whole.replacingOccurrences(of: " 1 ", with: " 1er ") : whole.replacingOccurrences(of: ".", with: "")
        return text.prefix(1).uppercased() + text.dropFirst()
    }

    /// "Sun 9:00 AM", "Dim. 19 h 30"
    func when(_ game: WidgetPlan.Game, short: Bool = false) -> String {
        isOn(game) ? plan.words.live : [day(game, short: short), hour(game), half(game)].filter { !$0.isEmpty }.joined(separator: " ")
    }

    /// "Arsenal vs Chelsea"
    func sides(_ game: WidgetPlan.Game) -> String { "\(game.home) \(plan.words.versus ?? "vs") \(game.away)" }

    func spoken(_ game: WidgetPlan.Game) -> String {
        "\(sides(game)), \(when(game)), \(game.channel.isEmpty ? plan.words.unset : game.channel)"
    }
}

extension WidgetPlan {
    /// The calendar of the place whose time the fan reads.
    var days: Calendar {
        var days = Calendar(identifier: .gregorian)
        days.timeZone = zone.flatMap(TimeZone.init(identifier:)) ?? .current
        return days
    }

    /// Every moment at which the widget has something else to say: a game begins, a game ends, a day turns.
    func moments(from now: Date) -> [Moment] {
        var turns: Set<Date> = [now]
        for game in Moment(date: now, plan: self).games.prefix(12) {
            turns.insert(game.starts)
            turns.insert(game.ends)
        }
        var midnight = days.startOfDay(for: now)
        for _ in 0..<8 {
            guard let next = days.date(byAdding: .day, value: 1, to: midnight) else { break }
            midnight = next
            turns.insert(next)
        }
        return turns.filter { $0 >= now }.sorted().prefix(40).map { Moment(date: $0, plan: self) }
    }

    /// When to ask the server again: every few hours, and shortly before a kickoff, in case it has moved.
    func nextLook(from now: Date) -> Date {
        let usual = now.addingTimeInterval(5 * 3600)
        guard let kickoff = Moment(date: now, plan: self).games.first(where: { $0.starts > now })?.starts else { return usual }
        let before = kickoff.addingTimeInterval(-40 * 60)
        return before > now.addingTimeInterval(20 * 60) ? min(before, usual) : usual
    }

    // MARK: - News from the server

    /// The answer of /api/kickoffs, which knows every kickoff but not which apps the fan has.
    struct Answer: Decodable {
        struct Row: Decodable {
            let id: String
            let kickoff: String
            let home: String
            let away: String
            let league: String
            let channel: String
            let mine: Bool
            let colors: [String]
            let off: Bool
        }
        let games: [Row]
    }

    /// The same games at their latest kickoffs, with the ones that are off taken out and new ones put in.
    func updated(by answer: Answer, now: Date) -> WidgetPlan {
        let known = Dictionary(games.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        // The server lists what is still to come, so a game under way stays as it is.
        var next = games.filter { $0.starts <= now }
        for row in answer.games where !row.off {
            if var game = known[row.id] {
                game.kickoff = row.kickoff
                if game.channel.isEmpty {
                    game.channel = row.channel
                    game.mine = row.mine
                }
                next.append(game)
            } else {
                next.append(Game(id: row.id, kickoff: row.kickoff, home: row.home, away: row.away, league: row.league, channel: row.channel, mine: row.mine, colors: row.colors))
            }
        }
        if feed?.whole != true {
            let answered = Set(answer.games.map(\.id))
            next += games.filter { $0.starts > now && !answered.contains($0.id) }
        }
        var plan = self
        plan.games = Array(Dictionary(next.map { ($0.id, $0) }, uniquingKeysWith: { _, last in last }).values)
        return plan
    }
}

enum Dates {
    private static let whole = ISO8601DateFormatter()
    private static let exact: ISO8601DateFormatter = {
        let dates = ISO8601DateFormatter()
        dates.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return dates
    }()

    /// The way JavaScript writes a moment: 2026-12-27T13:45:00.000Z. The part of a second may be missing.
    static func moment(_ text: String) -> Date? { exact.date(from: text) ?? whole.date(from: text) }
    static func text(_ date: Date) -> String { whole.string(from: date) }
}
