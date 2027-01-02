import { Browser } from '@capacitor/browser'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { API_ORIGIN } from '../lib/site'
import { t } from '../lib/words'
import { isNative } from './platform'

/**
 * Open a streaming service, YouTube or Google Calendar. In the phone app the address goes to the phone itself, which
 * hands it to that company's own app when it is installed, already signed in; the sheet inside our app could only ever
 * show a web page, and a stranger's one. In a browser this is an ordinary link, and an ordinary link does the same.
 */
export function openService(event: { preventDefault: () => void }, url: string): void {
  if (!isNative()) return
  event.preventDefault()
  window.location.assign(url)
}

/** Open a news story on top of the app (a sheet on a phone, a new tab in a browser). */
export async function openExternal(url: string): Promise<void> {
  if (isNative()) {
    await Browser.open({ url, presentationStyle: 'popover' })
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function canShare(): boolean {
  return isNative() || (typeof navigator !== 'undefined' && typeof navigator.share === 'function')
}

export async function shareText(title: string, text: string): Promise<void> {
  if (isNative()) {
    await Share.share({ title, text, dialogTitle: title })
    return
  }
  await navigator.share({ title, text })
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function deflate(text: string): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null
  try {
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))
    return new Uint8Array(await new Response(stream).arrayBuffer())
  } catch {
    return null
  }
}

/**
 * Hand a calendar file to the OS.
 * - In the shell: write to the cache folder and open the share sheet ("Add to Calendar" is right there).
 * - In a browser or home-screen web app: open a server link that serves the file as text/calendar, which is
 *   what makes iOS offer "Add to Calendar" and Android/desktop download it. A home-screen web app cannot
 *   download something it generated itself, so the round trip through the server is deliberate.
 */
export async function shareFile(filename: string, content: string, mime: string): Promise<void> {
  if (isNative()) {
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    })
    await Share.share({ title: filename, url: uri, dialogTitle: t('Add to your calendar') })
    return
  }
  if (mime.startsWith('text/calendar')) {
    const compressed = await deflate(content)
    const param = compressed ? `d=${toBase64Url(compressed)}` : `r=${toBase64Url(new TextEncoder().encode(content))}`
    const name = encodeURIComponent(filename.replace(/\.ics$/, ''))
    window.location.assign(`${API_ORIGIN}/api/ics?${param}&n=${name}`)
    return
  }
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Share a game: picture + text where the platform allows both (WhatsApp, iMessage, Instagram accept files),
 * text + link otherwise, clipboard as the last resort. Returns how it was delivered; "cancelled" is the fan's own
 * choice, or a second tap while the share sheet is open.
 */
export async function shareGame(opts: { title: string; text: string; url: string; image?: Blob | null; filename?: string }): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const filename = opts.filename ?? 'pitchside-game.png'
  if (isNative()) {
    try {
      const files: string[] = []
      if (opts.image) {
        const base64 = await blobToBase64(opts.image)
        const { uri } = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache })
        files.push(uri)
      }
      await Share.share({ title: opts.title, text: `${opts.text}`, dialogTitle: opts.title, ...(files.length ? { files } : { url: opts.url }) })
      return 'shared'
    } catch (error) {
      return /cancel|in progress/i.test(String(error)) ? 'cancelled' : 'failed'
    }
  }
  const nav = typeof navigator !== 'undefined' ? navigator : undefined
  if (nav && typeof nav.share === 'function') {
    try {
      if (opts.image && typeof nav.canShare === 'function') {
        const file = new File([opts.image], filename, { type: 'image/png' })
        if (nav.canShare({ files: [file] })) {
          await nav.share({ title: opts.title, text: opts.text, files: [file] })
          return 'shared'
        }
      }
      await nav.share({ title: opts.title, text: opts.text, url: opts.url })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && ['AbortError', 'InvalidStateError'].includes(error.name)) return 'cancelled'
    }
  }
  try {
    await navigator.clipboard.writeText(opts.text)
    return 'copied'
  } catch {
    return 'failed'
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('read failed'))
    reader.readAsDataURL(blob)
  })
}
