/// <reference types="@capacitor/keyboard" />
import type { CapacitorConfig } from '@capacitor/cli'
import { KeyboardResize } from '@capacitor/keyboard'

const config: CapacitorConfig = {
  appId: 'com.pitchside.app',
  appName: 'Pitchside',
  webDir: 'dist',
  backgroundColor: '#F3EFE4',
  android: {
    // Serve the bundled app over https so secure-context APIs (clipboard, share) work.
    allowMixedContent: false,
    // All but the part for Apple's push alerts: on Android that one wants Google's service, which the app does not use.
    includePlugins: ['app', 'browser', 'filesystem', 'keyboard', 'local-notifications', 'preferences', 'share', 'splash-screen', 'status-bar'].map((name) => `@capacitor/${name}`),
  },
  ios: {
    // The page keeps its own distance from the clock and the home bar. With 'automatic' the iPhone added its share
    // on top, and every screen sat 8 points lower or higher depending on how it was reached.
    contentInset: 'never',
    scheme: 'Pitchside',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: false,
      backgroundColor: '#0E3C29',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#F3EFE4',
      overlaysWebView: false,
    },
    Keyboard: {
      // The keyboard covers the bottom bar instead of pushing it up into the page.
      resize: KeyboardResize.None,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_pitchside',
      iconColor: '#0E3C29',
    },
    PushNotifications: {
      // A goal is worth a word while the app is open too: the fan may be reading about another game.
      presentationOptions: ['alert', 'sound'],
    },
  },
}

export default config
