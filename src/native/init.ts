import { App } from '@capacitor/app'
import { Keyboard } from '@capacitor/keyboard'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { onThemeChange, PAPER, resolveTheme } from '../lib/theme'
import { isNative, platform } from './platform'

/** One-time native setup, called after the first render. Safe no-op in a browser. */
export async function initNative(): Promise<void> {
  if (!isNative()) return
  // Status bar follows the theme: dark icons on light paper, light icons on dark paper.
  const paintBar = async (theme: 'light' | 'dark') => {
    try {
      await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light })
      // The strip behind the clock is not part of the page, so it needs the page's color.
      await StatusBar.setBackgroundColor({ color: PAPER[theme] })
    } catch {
      /* status bar is cosmetic */
    }
  }
  await paintBar(resolveTheme())
  onThemeChange((theme) => void paintBar(theme))
  try {
    await SplashScreen.hide({ fadeOutDuration: 200 })
  } catch {
    /* ignore */
  }
  if (platform() === 'ios') {
    try {
      // The strip with arrows and a tick above the keyboard belongs to web forms, not to an app.
      await Keyboard.setAccessoryBarVisible({ isVisible: false })
    } catch {
      /* the keyboard works either way */
    }
  }
  // Android hardware back: go back in history, or let the OS close the app at the root.
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else void App.exitApp()
  })
}
