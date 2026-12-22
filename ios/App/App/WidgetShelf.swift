import Foundation
import WidgetKit

/// Hands the widget what the app last wrote down for it. The two live apart and share one shelf, the app group.
/// The web side writes the plan (src/native/widget.ts); the widget reads it in Widget/PitchsideWidget.swift.
enum WidgetShelf {
    /// Kept by Capacitor's Preferences, which puts its own name in front of ours.
    private static let planKey = "CapacitorStorage.sfp.widget.v1"

    /// Called as the app leaves the screen, just before the fan sees the Home Screen.
    static func restock() {
        guard let shelf = UserDefaults(suiteName: "group.com.pitchside.app") else { return }
        let plan = UserDefaults.standard.string(forKey: planKey)
        guard plan != shelf.string(forKey: "widget") else { return }
        shelf.set(plan, forKey: "widget")
        WidgetCenter.shared.reloadAllTimelines()
    }
}
