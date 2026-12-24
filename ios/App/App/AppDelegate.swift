import UIKit
import Capacitor
import os
import UserNotifications

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        KickoffRefresh.register()
        #if DEBUG
        // The walk on a simulated iPhone (.github/iphone) reads in the phone's log what Siri would say.
        if ProcessInfo.processInfo.environment["PRACTICE_SIRI"] != nil {
            Task {
                let words = await SpokenGames.today()
                Logger(subsystem: "com.pitchside.app", category: "siri").notice("Siri would say: \(words, privacy: .public)")
            }
        }
        if ProcessInfo.processInfo.environment["PRACTICE_ASK"] != nil { Self.watchPermission() }
        #endif
        return true
    }

    #if DEBUG
    private static func watchPermission() {
        let log = Logger(subsystem: "com.pitchside.app", category: "ask")
        Task { @MainActor in
            for n in 0..<100 {
                let status = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus.rawValue
                let scenes = UIApplication.shared.connectedScenes.map { "\($0.activationState.rawValue)" }.joined(separator: ",")
                log.notice("After \(n * 3) s: permission \(status), app \(UIApplication.shared.applicationState.rawValue), scenes \(scenes, privacy: .public)")
                if n == 4, ProcessInfo.processInfo.environment["PRACTICE_ASK"] == "now" {
                    log.notice("The app asks by itself")
                    UNUserNotificationCenter.current().requestAuthorization(options: [.badge, .alert, .sound]) { granted, trouble in
                        log.notice("The answer to the app: \(granted), \(trouble?.localizedDescription ?? "no trouble", privacy: .public)")
                    }
                }
                try? await Task.sleep(for: .seconds(3))
            }
        }
    }
    #endif

    /// The phone's address for goal alerts, from Apple. Capacitor hands it to the page (src/native/goals.ts).
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}
