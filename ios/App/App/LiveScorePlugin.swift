import ActivityKit
import Capacitor
import os

/// Puts a game's score on the lock screen and takes it off again. The page says which game (src/native/lockScreen.ts).
/// Apple makes an address for each one, which the page passes on to our server; from then on the server keeps the score
/// right, also while the app is closed (api/_watch.js).
@objc(LiveScorePlugin)
final class LiveScorePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "LiveScorePlugin"
    let jsName = "LiveScore"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "about", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
    ]

    private typealias Live = Activity<LiveScoreAttributes>
    private static let log = Logger(subsystem: "com.pitchside.app", category: "goals")

    override func load() {
        // The app may have been closed while a game was on the lock screen.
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
            follow(one)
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

    private struct Wrapped: Decodable { let state: LiveScoreAttributes.ContentState }

    /// Passes on the address of this one, each new address it gets, and the news that the fan has swiped it away.
    private func follow(_ one: Live) {
        let game = one.attributes.game
        Task { [weak self] in
            for await address in one.pushTokenUpdates {
                self?.notifyListeners("address", data: ["game": game, "token": address.map { String(format: "%02x", $0) }.joined()], retainUntilConsumed: true)
            }
        }
        Task { [weak self] in
            for await state in one.activityStateUpdates where state == .dismissed || state == .ended {
                self?.notifyListeners("gone", data: ["game": game], retainUntilConsumed: true)
            }
        }
    }

    #if DEBUG
    /// A simulated iPhone gets nothing from Apple, so here the server's words arrive another way: exactly as our server
    /// writes them (.github/iphone/goal-payloads.mjs), a few seconds apart.
    private func practice(_ one: Live) {
        guard let words = ProcessInfo.processInfo.environment["PRACTICE_LOCK"]?.data(using: .utf8) else { return }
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
