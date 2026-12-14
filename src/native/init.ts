import { App } from '@capacitor/app'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { onThemeChange, resolveTheme } from '../lib/theme'
import { isNative, platform } from './platform'

/** One-time native setup, called after the first render. Safe no-op in a browser. */
export async function initNative(): Promise<void> {
  if (!isNative()) return
  // Status bar follows the theme: dark icons on light paper, light icons on dark paper.
  const paintBar = async (theme: 'light' | 'dark') => {
    try {
      await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light })
      if (platform() === 'android') await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#0E1411' : '#F3EFE4' })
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
  // Android hardware back: go back in history, or let the OS close the app at the root.
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else void App.exitApp()
  })
}
