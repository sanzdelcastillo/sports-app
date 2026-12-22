import BackgroundTasks
import os
import UIKit
import UserNotifications

/// Keeps kickoff alerts right while the app is closed.
///
/// The app files its alerts whenever it is open. Between visits this reads the fan's next two weeks of games from
/// Pitchside's server, a few times a day at moments iOS chooses, and once each time the app leaves the screen. A game
/// that moved rings at its new time and the fan is told so; a postponed game does not ring at all.
/// The web side of this is src/native/alertsFeed.ts.
enum KickoffRefresh {
    private static let taskName = "com.pitchside.app.kickoffs"
    /// Kept by Capacitor's Preferences, which puts its own name in front of ours.
    private static let feedKey = "CapacitorStorage.sfp.alertsFeed.v1"
    private static let checkedKey = "CapacitorStorage.sfp.alertsChecked.v1"
    private static let hoursBetween = 4.0
    /// iOS holds at most 64 waiting alerts for one app.
    private static let most = 60
    private static let lead: TimeInterval = 15 * 60
    /// Readable in the Console app on a Mac while the phone is plugged in. Counts only, never who the fan follows.
    private static let log = Logger(subsystem: "com.pitchside.app", category: "kickoffs")

    private struct Feed: Decodable {
        let url: String
        /// False when the fan follows more than one address can hold, so a missing game means nothing.
        let whole: Bool
        /// The place whose time the fan picked. Missing when kickoffs follow the phone.
        let zone: String?
    }

    private struct Answer: Decodable {
        let games: [Game]
        let moved: Moved?
    }

    /// How to say that a game has moved, in the language the fan reads the app in.
    private struct Moved: Decodable {
        let title: String
        /// With {matchup}, {now} and {was} to fill in.
        let body: String
        /// For the dates: "es-MX".
        let locale: String
    }

    private struct Game: Decodable {
        let id: String
        let note: Int
        let at: String
        let title: String
        let body: String
        let matchup: String
        let off: Bool
    }

    // MARK: - When

    /// Must be called before the app has finished launching.
    static func register() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: taskName, using: nil) { task in
            planNext()
            let work = Task {
                let done = await run()
                task.setTaskCompleted(success: done)
            }
            task.expirationHandler = { work.cancel() }
        }
    }

    /// The app has just left the screen: use the moment iOS gives it now, and ask for another one later today.
    static func appLeftScreen() {
        guard feed() != nil else { return }
        planNext()
        var moment = UIBackgroundTaskIdentifier.invalid
        moment = UIApplication.shared.beginBackgroundTask(withName: taskName) {
            UIApplication.shared.endBackgroundTask(moment)
            moment = .invalid
        }
        Task { @MainActor in
            _ = await run()
            if moment != .invalid { UIApplication.shared.endBackgroundTask(moment) }
            moment = .invalid
        }
    }

    private static func planNext() {
        let request = BGAppRefreshTaskRequest(identifier: taskName)
        request.earliestBeginDate = Date(timeIntervalSinceNow: hoursBetween * 3600)
        try? BGTaskScheduler.shared.submit(request)
    }

    // MARK: - What

    /// The address to read, or nil while kickoff alerts are off.
    private static func feed() -> Feed? {
        #if DEBUG
        // The walk on a simulated iPhone (.github/iphone) brings two games of its own: one about to kick off, one that moves.
        if let practice = ProcessInfo.processInfo.environment["PRACTICE_KICKOFFS"] { return Feed(url: practice, whole: false, zone: nil) }
        #endif
        guard let saved = UserDefaults.standard.string(forKey: feedKey), let data = saved.data(using: .utf8),
              let feed = try? JSONDecoder().decode(Feed.self, from: data), !feed.url.isEmpty else { return nil }
        return feed
    }

    /// Reads the games and files their alerts again. False when the server did not answer; then nothing is touched.
    private static func run() async -> Bool {
        guard let feed = feed(), let url = URL(string: feed.url) else { return true }
        let center = UNUserNotificationCenter.current()
        guard await center.notificationSettings().authorizationStatus == .authorized else { return true }

        let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        guard let (data, response) = try? await URLSession.shared.data(for: request),
              (response as? HTTPURLResponse)?.statusCode == 200,
              let answer = try? JSONDecoder().decode(Answer.self, from: data), !Task.isCancelled else {
            log.error("The games could not be read; alerts stay as they were")
            return false
        }

        // The app may have been opened, and alerts switched off, while the answer was on its way.
        guard self.feed()?.url == feed.url else { return true }

        var waiting: [String: UNNotificationRequest] = [:]
        for one in await center.pendingNotificationRequests() { waiting[one.identifier] = one }
        let now = Date()
        var right = Set<String>()
        var off = Set<String>()
        var moved = 0
        for game in answer.games {
            let name = String(game.note)
            guard !game.off else {
                off.insert(name)
                continue
            }
            guard let rings = date(game.at), rings > now, right.count < most else { continue }
            right.insert(name)
            let before = waiting[name].flatMap(ringsAt)
            if let before = before, abs(before.timeIntervalSince(rings)) < 60 { continue }

            let content = UNMutableNotificationContent()
            content.title = game.title
            // The app's own words know which apps the fan has, so a game that only moved keeps them.
            content.body = waiting[name]?.content.body ?? game.body
            content.sound = .default
            content.userInfo = ["cap_extra": ["fixtureId": game.id, "at": game.at, "matchup": game.matchup], "cap_schedule": ["at": game.at]]
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: rings.timeIntervalSince(now), repeats: false)
            try? await center.add(UNNotificationRequest(identifier: name, content: content, trigger: trigger))
            if let before = before {
                moved += 1
                await tellMoved(game, from: before.addingTimeInterval(lead), to: rings.addingTimeInterval(lead), in: feed.zone, saying: answer.moved)
            }
        }

        let ours = waiting.keys.filter { Int($0) != nil }
        center.removePendingNotificationRequests(withIdentifiers: ours.filter { off.contains($0) || (feed.whole && !right.contains($0)) })
        UserDefaults.standard.set("\"\(isoDates.string(from: now))\"", forKey: checkedKey)
        log.notice("Read \(answer.games.count) games: \(right.count) alerts waiting, \(moved) moved, \(off.count) called off")
        return true
    }

    private static func tellMoved(_ game: Game, from old: Date, to new: Date, in zone: String?, saying words: Moved?) async {
        let dates = DateFormatter()
        if let words = words { dates.locale = Locale(identifier: words.locale) }
        if let zone = zone, let picked = TimeZone(identifier: zone) { dates.timeZone = picked }
        dates.setLocalizedDateFormatFromTemplate("EEEMMMdjmm")
        let content = UNMutableNotificationContent()
        content.title = words?.title ?? "Kickoff moved"
        content.body = (words?.body ?? "{matchup} is now {now}. It was {was}.")
            .replacingOccurrences(of: "{matchup}", with: game.matchup)
            .replacingOccurrences(of: "{now}", with: dates.string(from: new))
            .replacingOccurrences(of: "{was}", with: dates.string(from: old))
        content.sound = .default
        content.userInfo = ["cap_extra": ["fixtureId": game.id]]
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "moved-\(game.note)", content: content, trigger: nil))
    }

    // MARK: - Dates

    /// The way JavaScript writes a moment: 2026-12-27T13:45:00.000Z
    private static let isoDates: ISO8601DateFormatter = {
        let format = ISO8601DateFormatter()
        format.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return format
    }()

    private static func date(_ text: String) -> Date? {
        isoDates.date(from: text)
    }

    /// When a waiting alert is due. iOS itself only knows "so many seconds from when it was filed".
    private static func ringsAt(_ request: UNNotificationRequest) -> Date? {
        ((request.content.userInfo["cap_extra"] as? [String: Any])?["at"] as? String).flatMap(date)
    }
}
