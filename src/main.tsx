import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppStateProvider } from './stores/AppState'
import { initLanguage } from './lib/language'
import { hydrate, migrateProvider } from './lib/storage'
import { followTextSize } from './lib/textSize'
import { initTheme } from './lib/theme'
import { initNative } from './native/init'
import { isNative } from './native/platform'
import './styles/fonts.css'
import './styles/global.css'

// Paint in the right theme straight away; the native shell re-applies after restoring saved settings.
initTheme()
followTextSize()

void hydrate().then(async () => {
  migrateProvider()
  initTheme()
  await initLanguage()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </BrowserRouter>
    </StrictMode>,
  )
  void initNative()
})

// Offline shell + home-screen install. Production only so dev reloads stay predictable.
if (import.meta.env.PROD && !isNative() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* optional: the app works without it */
    })
  })
}
