import ActivityKit
import SwiftUI
import WidgetKit

/// A game's score while it is played, on the lock screen and around the camera of the newer iPhones.
/// The clock runs by itself. Everything else comes from our server.
struct LiveScoreWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: LiveScoreAttributes.self) { context in
            LockScore(game: context.attributes, state: context.state, isOld: context.isStale)
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
                .activityBackgroundTint(Ink.deep)
                .activitySystemActionForegroundColor(Ink.cream)
                .widgetURL(context.attributes.link)
        } dynamicIsland: { context in
            let (game, state) = (context.attributes, context.state)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { IslandSide(name: game.homeShort, color: game.colors.first) }
                DynamicIslandExpandedRegion(.trailing) { IslandSide(name: game.awayShort, color: game.colors.last) }
                DynamicIslandExpandedRegion(.center) {
                    VStack(spacing: 0) {
                        Score(state: state, size: 34)
                        MatchClock(state: state, size: 12)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Footnote(game: game, state: state, isOld: context.isStale).padding(.top, 2)
                }
            } compactLeading: {
                HStack(spacing: 5) {
                    Strip(color: game.colors.first, height: 14)
                    Text(game.homeShort).font(.display(15))
                    if let h = state.h { Text("\(h)").font(.display(17)).foregroundStyle(Ink.amber) }
                }
                .foregroundStyle(Ink.cream)
            } compactTrailing: {
                HStack(spacing: 5) {
                    if let a = state.a { Text("\(a)").font(.display(17)).foregroundStyle(Ink.amber) }
                    Text(game.awayShort).font(.display(15))
                    Strip(color: game.colors.last, height: 14)
                }
                .foregroundStyle(Ink.cream)
            } minimal: {
                Text(state.tight).font(.display(14)).foregroundStyle(Ink.amber).minimumScaleFactor(0.6)
            }
            .widgetURL(game.link)
            .keylineTint(Ink.amber)
        }
    }
}

extension LiveScoreAttributes.ContentState {
    /// "1–0", for where nothing else fits.
    var tight: String {
        guard let h = h, let a = a else { return "–" }
        return "\(h)–\(a)"
    }
}

/// The lock screen: both clubs with the score between them, on the green of the app's own cards.
struct LockScore: View {
    let game: LiveScoreAttributes
    let state: LiveScoreAttributes.ContentState
    let isOld: Bool

    var body: some View {
        VStack(spacing: 6) {
            HStack(spacing: 6) {
                Text(game.league).font(.mono(10)).textCase(.uppercase).foregroundStyle(Ink.cream.opacity(0.72)).lineLimit(1).minimumScaleFactor(0.7)
                Spacer(minLength: 4)
                if !game.channel.isEmpty {
                    Text(game.channel).font(.mono(10)).foregroundStyle(Ink.cream).lineLimit(1).minimumScaleFactor(0.7)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2.5)
                        .background(RoundedRectangle(cornerRadius: 5).strokeBorder(Ink.cream.opacity(0.35), lineWidth: 1))
                }
                Mark(size: 15).overlay(RoundedRectangle(cornerRadius: 3.4).strokeBorder(Ink.cream.opacity(0.35), lineWidth: 0.5))
            }
            HStack(alignment: .center, spacing: 10) {
                side(game.home, game.colors.first, .leading)
                VStack(spacing: 1) {
                    Score(state: state, size: 40)
                    MatchClock(state: state, size: 13)
                }
                .layoutPriority(1)
                side(game.away, game.colors.last, .trailing)
            }
            Footnote(game: game, state: state, isOld: isOld)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(spoken)
    }

    private func side(_ name: String, _ color: String?, _ edge: HorizontalAlignment) -> some View {
        VStack(alignment: edge, spacing: 5) {
            Strip(color: color, height: 5, width: 34)
            Text(name).font(.display(19, bold: false)).foregroundStyle(Ink.cream).lineLimit(2).minimumScaleFactor(0.7)
                .multilineTextAlignment(edge == .leading ? .leading : .trailing)
        }
        .frame(maxWidth: .infinity, alignment: edge == .leading ? .leading : .trailing)
    }

    /// "Hull City 1, Liverpool 0. Half-time. McBurnie 23'"
    private var spoken: String {
        let score = state.h.flatMap { h in state.a.map { "\(game.home) \(h), \(game.away) \($0)" } } ?? "\(game.home) vs \(game.away)"
        return [score, state.label, isOld ? game.old : state.last].compactMap { $0 }.joined(separator: ". ")
    }
}

/// "1 – 0". A dash alone where the score is hidden or the game has not begun.
struct Score: View {
    let state: LiveScoreAttributes.ContentState
    let size: CGFloat

    var body: some View {
        Group {
            if let h = state.h, let a = state.a {
                Text("\(h)–\(a)").contentTransition(.numericText())
            } else {
                Text("–")
            }
        }
        .font(.display(size))
        .monospacedDigit()
        .foregroundStyle(Ink.cream)
        .lineLimit(1)
        .minimumScaleFactor(0.6)
    }
}

struct MatchClock: View {
    let state: LiveScoreAttributes.ContentState
    let size: CGFloat

    var body: some View {
        Group {
            if let from = state.from, !state.over {
                let start = Date(timeIntervalSince1970: from)
                // It counts minutes past sixty, as a match clock does.
                Text(timerInterval: start...start.addingTimeInterval(3 * 3600), countsDown: false, showsHours: false)
            } else {
                Text(state.label ?? "")
            }
        }
        .font(.mono(size))
        .monospacedDigit()
        .multilineTextAlignment(.center)
        .foregroundStyle(Ink.amber)
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .frame(maxWidth: 96)
    }
}

/// The last goal, or an honest word when the score may be old or is hidden.
private struct Footnote: View {
    let game: LiveScoreAttributes
    let state: LiveScoreAttributes.ContentState
    let isOld: Bool

    var body: some View {
        // Before kickoff there is nothing to hide yet.
        let words = isOld ? game.old : state.last ?? (state.h == nil && state.from != nil ? game.hidden : nil)
        if let words = words {
            Text(words).font(.mono(11)).foregroundStyle(Ink.cream.opacity(isOld ? 0.72 : 0.92)).lineLimit(1).minimumScaleFactor(0.7)
        }
    }
}

private struct Strip: View {
    let color: String?
    let height: CGFloat
    var width: CGFloat = 4

    var body: some View {
        RoundedRectangle(cornerRadius: 1.5).fill(Ink.side(color)).frame(width: width, height: height)
            .overlay(RoundedRectangle(cornerRadius: 1.5).strokeBorder(Ink.cream.opacity(0.45), lineWidth: 0.5))
    }
}

private struct IslandSide: View {
    let name: String
    let color: String?

    var body: some View {
        VStack(spacing: 4) {
            Text(name).font(.display(24)).foregroundStyle(Ink.cream).lineLimit(1).minimumScaleFactor(0.6)
            Strip(color: color, height: 5, width: 30)
        }
        .padding(.horizontal, 6)
    }
}
