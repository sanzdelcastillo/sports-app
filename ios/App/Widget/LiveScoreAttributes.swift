import ActivityKit
import Foundation

/// The score of one game on the lock screen and in the Dynamic Island.
/// What stays the same comes from the app (src/native/lockScreen.ts); what changes comes from our server while the game
/// is on (liveState in src/server/goalNotes.ts), so both must name the same things.
struct LiveScoreAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        /// Missing where the fan hides scores, and before kickoff.
        var h: Int?
        var a: Int?
        /// When the clock stood at nought, in seconds since 1970. Missing while it stands.
        var from: Double?
        /// What stands in place of the clock: "Half-time", or the hour of the kickoff.
        var label: String?
        /// "Saka 23'"
        var last: String?
        var over: Bool
    }

    let game: String
    let home: String
    let away: String
    let homeShort: String
    let awayShort: String
    let colors: [String]
    let league: String
    /// "Peacock". Empty while nobody has said.
    let channel: String
    /// Said when the server has been silent for a while.
    let old: String
    /// Said in place of the score when the fan hides scores.
    let hidden: String

    /// Opens this game in the app (src/native/widget.ts).
    var link: URL? { URL(string: "pitchside://game/\(game)") }
}
