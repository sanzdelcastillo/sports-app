import Capacitor
import os
import UIKit
import WebKit

/// The screen the page lives in. It looks after the one thing a page cannot do for itself: being there.
///
/// An iPhone may stop a page's process at any moment. Capacitor then asks for the same page once more, but before the
/// first page has arrived there is nothing to ask for once more, and the app would stay an empty sheet until the fan
/// closes it. So this screen looks every second whether something has been drawn, and starts the page again when it was
/// not and nothing moves any more. A page that is only slow keeps moving, and is left alone.
/// It looks again each time the fan comes back to the app, because a page can also get lost while nobody is looking.
final class PageViewController: CAPBridgeViewController {
    private static let log = Logger(subsystem: "com.pitchside.app", category: "page")
    /// Seconds without any progress before a load counts as lost. Longer every time, so that no phone starts over for ever.
    private static let patience = [15, 30, 60]

    private var clock: Timer?
    private var starts = 1
    /// Both in seconds on the screen, not on the wall: while the app is in the background nothing is late.
    private var waited = 0
    private var still = 0
    private var progress = 0.0

    #if DEBUG
    /// The walk on a simulated iPhone (.github/iphone/first-open.sh) spoils the first load on purpose, or only looks on.
    private let practice = ProcessInfo.processInfo.environment["PRACTICE_PAGE"] ?? ""
    #endif

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LiveScorePlugin())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        // iOS 27 blurs the edges of whatever scrolls. The page keeps clear of the clock by itself, and with the dark theme
        // the blur drew a light stripe across the top.
        if #available(iOS 26.0, *), let page = webView?.scrollView {
            for edge in [page.topEdgeEffect, page.bottomEdgeEffect, page.leftEdgeEffect, page.rightEdgeEffect] { edge.isHidden = true }
        }
        #if DEBUG
        if practice.contains("lost") { webView?.stopLoading() }
        if practice.contains("empty") { webView?.loadHTMLString("<div id=root></div>", baseURL: nil) }
        #endif
        keepLooking()
        NotificationCenter.default.addObserver(self, selector: #selector(keepLooking), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    @objc private func keepLooking() {
        guard clock == nil else { return }
        (starts, waited, still) = (1, 0, 0)
        clock = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.look() }
        }
    }

    private func look() {
        guard let webView = webView else { return }
        waited += 1
        still = webView.estimatedProgress == progress ? still + 1 : 0
        progress = webView.estimatedProgress
        webView.evaluateJavaScript("document.getElementById('root')?.childElementCount > 0") { [weak self] drawn, _ in
            if drawn as? Bool == true { self?.isThere() }
        }
        #if DEBUG
        if waited % 5 == 0 { describe(webView) }
        if practice.contains("watch") { return }
        #endif
        // No address and nothing on its way: this load is lost already.
        if waited >= 2, webView.url == nil, !webView.isLoading {
            startAgain("nothing is on its way")
        } else if starts <= Self.patience.count, still >= Self.patience[starts - 1] {
            startAgain("nothing drawn and nothing moving")
        }
    }

    private func isThere() {
        guard let clock = clock else { return }
        clock.invalidate()
        self.clock = nil
        Self.log.notice("Drawn \(self.waited) s after start \(self.starts)")
        #if DEBUG
        if practice.contains("bar") { followBar() }
        #endif
    }

    private func startAgain(_ why: String) {
        guard clock != nil, starts <= Self.patience.count else { return }
        Self.log.error("\(why, privacy: .public) \(self.waited) s after start \(self.starts), so the page starts again")
        starts += 1
        (waited, still) = (0, 0)
        loadWebView()
    }

    #if DEBUG
    /// Which section the page itself calls lit, each time that changes, to hold against the pictures of the walk.
    private func followBar(after last: String = "") {
        webView?.evaluateJavaScript("[...document.querySelectorAll('.nav-item.active')].map((one) => one.textContent).join(' and ') + ' on ' + location.pathname") { [weak self] said, _ in
            let words = said as? String ?? last
            if words != last { Self.log.notice("The bar: \(words, privacy: .public)") }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self?.followBar(after: words) }
        }
    }

    /// What the page has to say for itself while it is not there yet.
    private func describe(_ webView: WKWebView) {
        let (after, address, busy) = (waited, webView.url?.absoluteString ?? "no address", webView.isLoading)
        let progress = Int(webView.estimatedProgress * 100)
        Self.log.notice("After \(after) s: \(address, privacy: .public), \(busy ? "loading" : "not loading", privacy: .public), \(progress)%")
        let question = "[document.readyState, document.scripts.length + ' scripts', 'theme ' + document.documentElement.dataset.theme, 'root ' + document.getElementById('root')?.childElementCount].join(', ')"
        webView.evaluateJavaScript(question) { said, trouble in
            let words = said as? String ?? trouble?.localizedDescription ?? "nothing"
            Self.log.notice("The page asked after \(after) s says: \(words, privacy: .public)")
        }
    }
    #endif
}
