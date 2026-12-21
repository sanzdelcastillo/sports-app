/** The version number in package.json, filled in when the app is built (see vite.config.ts). */
declare const __APP_VERSION__: string

interface ImportMetaEnv {
  /** Address of the server for the phone apps. Empty on the web, where it is the same address. */
  readonly VITE_API_BASE?: string
  /** Where "Send feedback" writes to. The button stays hidden until this is set. */
  readonly VITE_FEEDBACK_EMAIL?: string
}
