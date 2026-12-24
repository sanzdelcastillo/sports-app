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
    /// Writes down, every three seconds while the app is on the screen, what the iPhone allows, what is waiting and what has been delivered.
    private static func watchPermission() {
        let log = Logger(subsystem: "com.pitchside.app", category: "ask")
        let center = UNUserNotificationCenter.current()
        Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { _ in
            center.getNotificationSettings { s in
                log.notice("Allowed \(s.authorizationStatus.rawValue), alert \(s.alertSetting.rawValue), style \(s.alertStyle.rawValue), center \(s.notificationCenterSetting.rawValue), lock \(s.lockScreenSetting.rawValue), sound \(s.soundSetting.rawValue), summary \(s.scheduledDeliverySetting.rawValue), sensitive \(s.timeSensitiveSetting.rawValue)")
            }
            center.getPendingNotificationRequests { all in
                let next = all.compactMap { ($0.trigger as? UNTimeIntervalNotificationTrigger)?.nextTriggerDate() ?? ($0.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate() }.min()
                log.notice("Waiting \(all.count), next in \(next.map { Int($0.timeIntervalSinceNow) } ?? -1) s")
            }
            center.getDeliveredNotifications { all in
                log.notice("Delivered \(all.count): \(all.map { "\($0.request.content.title) \(Int(-$0.date.timeIntervalSinceNow)) s ago" }.joined(separator: " | "), privacy: .public)")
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
