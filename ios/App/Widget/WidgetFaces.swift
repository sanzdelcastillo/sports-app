import SwiftUI
import UIKit
import WidgetKit

// How the widget looks. The colors and the lettering are the app's own (src/styles/global.css).

enum Ink {
    static let paper = pair(0xFBF8F0, 0x171F1A)
    static let text = pair(0x121813, 0xECEEE8)
    static let muted = pair(0x565E57, 0x9BA59D)
    static let line = pair(0xD3CEC0, 0x3A463F)
    static let pitch = pair(0x17643F, 0x45BD85)
    static let mine = pair(0x0E3C29, 0x1F6B4A)
    static let onMine = pair(0xFBF8F0, 0xFBF8F0)
    static let deep = Color(uiColor: solid(0x0E3C29))
    static let amber = Color(uiColor: solid(0xE5A62E))
    static let cream = Color(uiColor: solid(0xFBF8F0))

    private static func pair(_ light: UInt32, _ dark: UInt32) -> Color {
        Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? solid(dark) : solid(light) })
    }

    static func solid(_ hex: UInt32) -> UIColor {
        UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }

    /// "#034694"
    static func side(_ text: String?) -> Color {
        guard let text = text, let hex = UInt32(text.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16) else { return line }
        return Color(uiColor: solid(hex))
    }
}

extension Font {
    static func display(_ size: CGFloat, bold: Bool = true) -> Font { .custom(bold ? "BarlowCondensed-Bold" : "BarlowCondensed-SemiBold", size: size, relativeTo: .body) }
    static func mono(_ size: CGFloat) -> Font { .custom("IBMPlexMono-Medium", size: size, relativeTo: .caption) }
}

/// The corner flag on the corner arc.
struct Mark: View {
    /// One line or shape of the logo, drawn on its own square of 256 by 256.
    private struct Piece: Shape {
        let draw: @Sendable (inout Path) -> Void

        func path(in rect: CGRect) -> Path {
            var path = Path()
            draw(&path)
            return path.applying(CGAffineTransform(scaleX: rect.width / 256, y: rect.height / 256))
        }
    }

    var size: CGFloat = 17

    var body: some View {
        let thin = StrokeStyle(lineWidth: size * 0.043, lineCap: .round)
        ZStack {
            RoundedRectangle(cornerRadius: size * 0.226).fill(Ink.deep)
            Piece { $0.addArc(center: CGPoint(x: 156, y: 236), radius: 96, startAngle: .degrees(180), endAngle: .degrees(270), clockwise: false) }.stroke(Ink.cream, style: thin)
            Piece { $0.addLines([CGPoint(x: 96, y: 236), CGPoint(x: 96, y: 44)]) }.stroke(Ink.cream, style: thin)
            Piece {
                $0.addLines([CGPoint(x: 101, y: 46), CGPoint(x: 214, y: 82), CGPoint(x: 101, y: 118)])
                $0.closeSubpath()
            }
            .fill(Ink.amber)
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// Where the game is on. Filled when the fan has it.
struct ChannelTag: View {
    @Environment(\.widgetRenderingMode) private var mode
    let game: WidgetPlan.Game
    let unset: String
    var size: CGFloat = 10

    var body: some View {
        // On a tinted Home Screen every color becomes one, and words on a filled tag would vanish.
        let filled = game.mine && !game.channel.isEmpty && mode == .fullColor
        HStack(spacing: 3) {
            if game.mine && !game.channel.isEmpty { Image(systemName: "checkmark").font(.system(size: size - 2.5, weight: .heavy)) }
            // "Peacock or USA Network" takes two lines rather than letters nobody can read.
            Text(game.channel.isEmpty ? unset : game.channel).font(.mono(size)).lineLimit(2).multilineTextAlignment(.leading).minimumScaleFactor(0.85)
        }
        .padding(.horizontal, 6)
        .padding(.vertical, 3.5)
        .foregroundStyle(filled ? Ink.onMine : game.channel.isEmpty ? Ink.muted : Ink.text)
        .background {
            if filled { RoundedRectangle(cornerRadius: 6).fill(Ink.mine) } else { RoundedRectangle(cornerRadius: 6).strokeBorder(Ink.line, lineWidth: 1) }
        }
    }
}

struct SideName: View {
    let name: String
    let color: String?
    var size: CGFloat = 18

    var body: some View {
        HStack(spacing: 6) {
            RoundedRectangle(cornerRadius: 1.5).fill(Ink.side(color)).frame(width: 4, height: size * 0.78)
                .overlay(RoundedRectangle(cornerRadius: 1.5).strokeBorder(Ink.muted.opacity(0.45), lineWidth: 0.5))
            Text(name).font(.display(size, bold: false)).foregroundStyle(Ink.text).lineLimit(1).minimumScaleFactor(0.62)
        }
    }
}

/// Both clubs, in letters of one size: the largest at which the longer name fits.
struct Sides: View {
    let game: WidgetPlan.Game
    var size: CGFloat = 18

    var body: some View {
        ViewThatFits(in: .horizontal) {
            pair(size).fixedSize(horizontal: true, vertical: false)
            pair(size * 0.88).fixedSize(horizontal: true, vertical: false)
            pair(size * 0.78).fixedSize(horizontal: true, vertical: false)
            pair(size * 0.78)
        }
    }

    private func pair(_ size: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            SideName(name: game.home, color: game.colors.first, size: size)
            SideName(name: game.away, color: game.colors.last, size: size)
        }
    }
}

struct Hour: View {
    let moment: Moment
    let game: WidgetPlan.Game
    var size: CGFloat = 36

    var body: some View {
        if moment.isOn(game) {
            Text(moment.plan.words.live).font(.display(size * 0.8)).foregroundStyle(Ink.pitch).lineLimit(1).minimumScaleFactor(0.6).widgetAccentable()
        } else {
            HStack(alignment: .firstTextBaseline, spacing: 3) {
                Text(moment.hour(game)).font(.display(size)).monospacedDigit().foregroundStyle(Ink.text)
                Text(moment.half(game)).font(.mono(max(9, size * 0.29))).foregroundStyle(Ink.muted)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .widgetAccentable()
        }
    }
}

struct Kicker: View {
    let text: String
    var size: CGFloat = 10

    var body: some View {
        Text(text).font(.mono(size)).textCase(.uppercase).foregroundStyle(Ink.muted).lineLimit(1).minimumScaleFactor(0.7)
    }
}

/// The next game, as the big card at the top of the app shows it.
struct NextGame: View {
    let moment: Moment
    let game: WidgetPlan.Game

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 4) {
                Kicker(text: moment.isOn(game) ? game.league : moment.day(game))
                Spacer(minLength: 0)
                Mark()
            }
            Hour(moment: moment, game: game).padding(.top, 1)
            Spacer(minLength: 2)
            Sides(game: game)
            Spacer(minLength: 4)
            ChannelTag(game: game, unset: moment.plan.words.unset)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(moment.spoken(game))
    }
}

/// One of the games after that, in two lines.
struct LaterGame: View {
    let moment: Moment
    let game: WidgetPlan.Game

    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            let when = moment.isOn(game) ? moment.plan.words.live : "\(moment.day(game, short: true)) \(moment.hour(game)) \(moment.half(game))"
            // The narrow letters: day, hour and channel have to share one short line.
            Text(game.channel.isEmpty ? when : "\(when) · \(game.channel)").font(.display(12, bold: false)).textCase(.uppercase).foregroundStyle(Ink.muted).lineLimit(1).minimumScaleFactor(0.85)
            Text("\(game.home) vs \(game.away)").font(.display(15, bold: false)).foregroundStyle(Ink.text).lineLimit(1).minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(moment.spoken(game))
    }
}

/// A game with the whole width to itself.
struct WideGame: View {
    let moment: Moment
    let game: WidgetPlan.Game
    var mark = true

    var body: some View {
        HStack(spacing: 15) {
            VStack(alignment: .leading, spacing: 0) {
                Kicker(text: moment.isOn(game) ? moment.plan.words.today : moment.day(game))
                Hour(moment: moment, game: game, size: 42)
                Spacer(minLength: 4)
                ChannelTag(game: game, unset: moment.plan.words.unset, size: 11)
            }
            .fixedSize(horizontal: true, vertical: false)
            Rectangle().fill(Ink.line).frame(width: 1)
            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 4) {
                    Kicker(text: game.league)
                    Spacer(minLength: 0)
                    if mark { Mark() }
                }
                Spacer(minLength: 2)
                Sides(game: game, size: 24)
                Spacer(minLength: 2)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(moment.spoken(game))
    }
}

struct MediumFace: View {
    let moment: Moment
    let first: WidgetPlan.Game

    var body: some View {
        let later = Array(moment.games.dropFirst())
        if later.isEmpty {
            WideGame(moment: moment, game: first)
        } else {
            HStack(spacing: 13) {
                NextGame(moment: moment, game: first)
                Rectangle().fill(Ink.line).frame(width: 1)
                ViewThatFits(in: .vertical) {
                    list(later.prefix(3))
                    list(later.prefix(2))
                    list(later.prefix(1))
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            }
        }
    }

    private func list(_ games: ArraySlice<WidgetPlan.Game>) -> some View {
        VStack(alignment: .leading, spacing: 9) {
            ForEach(games, id: \.id) { game in
                if let link = game.link { Link(destination: link) { LaterGame(moment: moment, game: game) } } else { LaterGame(moment: moment, game: game) }
            }
        }
    }
}

struct LargeFace: View {
    let moment: Moment

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text(moment.plan.words.next).font(.display(21)).textCase(.uppercase).foregroundStyle(Ink.text).lineLimit(1).minimumScaleFactor(0.7)
                Spacer(minLength: 6)
                Mark(size: 20)
            }
            .padding(.bottom, 8)
            // A full week is a list. With only a few games there is room to show the next one large.
            if moment.games.count > 4 {
                ViewThatFits(in: .vertical) {
                    list(moment.games.prefix(6))
                    list(moment.games.prefix(5))
                    list(moment.games.prefix(4))
                }
            } else if let first = moment.games.first {
                Rectangle().fill(Ink.line).frame(height: 1)
                open(first, WideGame(moment: moment, game: first, mark: false).frame(height: 104).padding(.vertical, 10))
                ViewThatFits(in: .vertical) {
                    list(moment.games.dropFirst().prefix(3))
                    list(moment.games.dropFirst().prefix(2))
                }
            }
            Spacer(minLength: 0)
        }
    }

    @ViewBuilder private func open(_ game: WidgetPlan.Game, _ face: some View) -> some View {
        if let link = game.link { Link(destination: link) { face } } else { face }
    }

    private func list(_ games: ArraySlice<WidgetPlan.Game>) -> some View {
        VStack(spacing: 0) {
            ForEach(games, id: \.id) { game in
                VStack(spacing: 0) {
                    Rectangle().fill(Ink.line).frame(height: 1)
                    // On the taller phones the rows share the room that is left, so none stays empty below them.
                    open(game, row(game)).frame(maxHeight: 76)
                }
            }
        }
    }

    private func row(_ game: WidgetPlan.Game) -> some View {
        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 0) {
                Kicker(text: moment.isOn(game) ? game.league : moment.day(game, short: true), size: 9)
                Hour(moment: moment, game: game, size: 20)
            }
            .frame(width: 66, alignment: .leading)
            Sides(game: game, size: 16).frame(maxWidth: .infinity, alignment: .leading)
            ChannelTag(game: game, unset: moment.plan.words.unset, size: 9).frame(maxWidth: 104, alignment: .trailing)
        }
        .padding(.vertical, 6)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(moment.spoken(game))
    }
}

/// Three lines above the clock's buttons, in the phone's own lettering.
struct LockFace: View {
    let moment: Moment
    let game: WidgetPlan.Game

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            let when = moment.isOn(game) ? moment.plan.words.live : "\(moment.day(game, short: true)) \(moment.hour(game)) \(moment.half(game))"
            Text(game.channel.isEmpty ? when : "\(when) · \(game.channel)").font(.system(size: 13, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.65).widgetAccentable()
            Text(game.home).font(.system(size: 16, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.65)
            Text(game.away).font(.system(size: 16, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.65)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(moment.spoken(game))
    }
}

/// Nothing to show: no teams yet, or no games for them.
struct QuietFace: View {
    let text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Mark(size: 26)
            Text(text).font(.display(18, bold: false)).foregroundStyle(Ink.text).minimumScaleFactor(0.7)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct GamesFace: View {
    let moment: Moment
    let family: WidgetFamily

    var body: some View {
        if let first = moment.games.first {
            switch family {
            case .systemMedium: MediumFace(moment: moment, first: first)
            case .systemLarge, .systemExtraLarge: LargeFace(moment: moment)
            case .accessoryRectangular: LockFace(moment: moment, game: first)
            case .accessoryInline: Text("\(moment.isOn(first) ? moment.plan.words.live : "\(moment.day(first, short: true)) \(moment.hour(first)) \(moment.half(first))") · \(first.channel.isEmpty ? first.home : first.channel)")
            default: NextGame(moment: moment, game: first)
            }
        } else {
            let text = moment.plan.feed == nil ? moment.plan.words.pick : moment.plan.words.none
            switch family {
            case .accessoryRectangular, .accessoryInline: Text(text).lineLimit(3)
            default: QuietFace(text: text)
            }
        }
    }
}
