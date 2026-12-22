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
  },
}

export default config
