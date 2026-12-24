import ActivityKit
import Capacitor
import os

/// Puts a game's score on the lock screen and takes it off again. The page says which game (src/native/lockScreen.ts).
/// Apple makes an address for each one, and our server is told; from then on it keeps the score right, also while the app
/// is closed (api/_watch.js). It is told from here and not by the page: a fan who wants the score on the lock screen
/// locks the phone the next moment, and then the page sleeps.
@objc(LiveScorePlugin)
final class LiveScorePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "LiveScorePlugin"
    let jsName = "LiveScore"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "about", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise),
    ]

    private typealias Live = Activity<LiveScoreAttributes>
    private static let log = Logger(subsystem: "com.pitchside.app", category: "goals")
    /// What our server must know about each score on the lock screen, and where to say it: { id: { url, lock } }. Kept
    /// while the score shows, because Apple may change an address long after the fan has closed the app.
    private static let deskKey = "lockScreenGames"
    /// Those whose address our server has.
    @MainActor private static var known = Set<String>()

    override func load() {
        // The app may have been closed while a game was on the lock screen.
        let showing = Set(Live.activities.map(\.id))
        if let desk = UserDefaults.standard.dictionary(forKey: Self.deskKey) {
            UserDefaults.standard.set(desk.filter { showing.contains($0.key) }, forKey: Self.deskKey)
        }
        for one in Live.activities { follow(one) }
    }

    @objc func about(_ call: CAPPluginCall) {
        var about: JSObject = ["test": false, "lockScreen": false, "showing": Live.activities.filter { $0.activityState == .active || $0.activityState == .stale }.map(\.attributes.game)]
        // The drawing lives in the widget, which needs iOS 17.
        if #available(iOS 17.0, *) { about["lockScreen"] = ActivityAuthorizationInfo().areActivitiesEnabled }
        #if DEBUG
        about["test"] = true
        if let practice = ProcessInfo.processInfo.environment["PRACTICE_GOALS"] { about["practice"] = practice }
        #endif
        call.resolve(about)
    }

    @objc func show(_ call: CAPPluginCall) {
        guard let all = call.options as? [String: Any], let data = try? JSONSerialization.data(withJSONObject: all),
              let game = try? JSONDecoder().decode(LiveScoreAttributes.self, from: data),
              let state = try? JSONDecoder().decode(Wrapped.self, from: data).state else {
            return call.reject("Not a game")
        }
        let content = ActivityContent(state: state, staleDate: Date(timeIntervalSinceNow: 10 * 60))
        do {
            // One lock screen, one game: the last one makes room.
            for one in Live.activities where one.attributes.game != game.game { Task { await one.end(nil, dismissalPolicy: .immediate) } }
            let one = try (try? Live.request(attributes: game, content: content, pushType: .token)) ?? Live.request(attributes: game, content: content)
            if let tell = all["tell"] as? [String: Any] {
                var desk = UserDefaults.standard.dictionary(forKey: Self.deskKey) ?? [:]
                desk[one.id] = tell
                UserDefaults.standard.set(desk, forKey: Self.deskKey)
            }
            follow(one)
            // The address takes Apple a second or two. Until our server has it the app may not fall asleep.
            LastMoment.finish("lock screen") {
                for _ in 0..<50 where !Self.known.contains(one.id) { try? await Task.sleep(for: .milliseconds(500)) }
            }
            Self.log.notice("On the lock screen: \(game.game, privacy: .public)")
            #if DEBUG
            practice(one)
            #endif
            call.resolve()
        } catch {
            Self.log.error("Not on the lock screen: \(error.localizedDescription, privacy: .public)")
            call.reject(error.localizedDescription)
        }
    }

    @objc func hide(_ call: CAPPluginCall) {
        let game = call.getString("game")
        Task {
            for one in Live.activities where one.attributes.game == game { await one.end(nil, dismissalPolicy: .immediate) }
            call.resolve()
        }
    }

    /// Something the page wants our server to know. It arrives also when the fan leaves the app in the same moment.
    @objc func send(_ call: CAPPluginCall) {
        guard let url = call.getString("url"), let body = (call.options as? [String: Any])?["body"] as? [String: Any] else { return call.reject("Nothing to send") }
        LastMoment.finish("goal alerts") { call.resolve(["ok": await Self.post(url, body)]) }
    }

    private struct Wrapped: Decodable { let state: LiveScoreAttributes.ContentState }

    /// Passes on the address of this one, each new address it gets, and the news that the fan has swiped it away.
    private func follow(_ one: Live) {
        Task {
            for await address in one.pushTokenUpdates { await Self.tell(one, address: address.map { String(format: "%02x", $0) }.joined()) }
        }
        Task {
            for await state in one.activityStateUpdates where state == .dismissed || state == .ended { await Self.tell(one, address: nil) }
        }
    }

    /// Tells our server where this game's score goes, or, without an address, that the fan has taken it off.
    @MainActor
    private static func tell(_ one: Live, address: String?) async {
        var desk = UserDefaults.standard.dictionary(forKey: deskKey) ?? [:]
        guard var note = desk[one.id] as? [String: Any], let url = note["url"] as? String, var lock = note["lock"] as? [String: Any] else { return }
        if let address = address {
            lock["token"] = address
            note["lock"] = lock
            desk[one.id] = note
        } else {
            lock["end"] = true
            desk[one.id] = nil
        }
        UserDefaults.standard.set(desk, forKey: deskKey)
        guard lock["token"] != nil, await post(url, ["lock": lock]) else { return }
        if address != nil { known.insert(one.id) }
        log.notice("Our server knows that \(one.attributes.game, privacy: .public) is \(address == nil ? "off" : "on", privacy: .public) the lock screen")
    }

    /// True when our server has taken it in. A phone that is just leaving the house may need a second try.
    private static func post(_ address: String, _ body: [String: Any]) async -> Bool {
        guard let url = URL(string: address), let words = try? JSONSerialization.data(withJSONObject: body) else { return false }
        var question = URLRequest(url: url, timeoutInterval: 8)
        question.httpMethod = "POST"
        question.setValue("application/json", forHTTPHeaderField: "content-type")
        question.httpBody = words
        for pause in [0, 2, 5] {
            if pause > 0 { try? await Task.sleep(for: .seconds(pause)) }
            guard let (_, reply) = try? await URLSession.shared.data(for: question), let status = (reply as? HTTPURLResponse)?.statusCode else { continue }
            if status < 500 { return status == 200 }
        }
        return false
    }

    #if DEBUG
    /// A simulated iPhone gets nothing from Apple: no address, so it is given one after a few seconds, when the walk has
    /// long left the app. And the server's words arrive another way: exactly as our server writes them
    /// (.github/iphone/goal-payloads.mjs), a few seconds apart.
    private func practice(_ one: Live) {
        guard let words = ProcessInfo.processInfo.environment["PRACTICE_LOCK"]?.data(using: .utf8) else { return }
        Task {
            try? await Task.sleep(for: .seconds(6))
            if await !Self.known.contains(one.id) { await Self.tell(one, address: String(repeating: "e", count: 64)) }
        }
        do {
            let states = try JSONDecoder().decode([LiveScoreAttributes.ContentState].self, from: words)
            Task {
                for state in states {
                    try? await Task.sleep(for: .seconds(15))
                    await one.update(ActivityContent(state: state, staleDate: nil))
                    Self.log.notice("The lock screen now says \(state.h ?? -1) to \(state.a ?? -1), \(state.label ?? "the clock runs", privacy: .public)")
                }
            }
        } catch {
            Self.log.error("The lock screen cannot read what the server writes: \(String(describing: error), privacy: .public)")
        }
    }
    #endif
}
