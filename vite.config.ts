import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

type Handler = (req: unknown, res: unknown) => Promise<void> | void

/**
 * Runs the real server files (api/*.js) during `npm run dev` and `npm run preview`, so the app behaves on
 * your own computer exactly as it does on the live site. Settings come from .env.local and are never bundled.
 */
function serverFiles(): Plugin {
  const FILES = ['football', 'week', 'seasons', 'broadcasts', 'news', 'career', 'ics', 'calendar', 'kickoffs', 'game', 'ahead', 'goals']

  const run = async (file: string, url: string, req: IncomingMessage, res: ServerResponse) => {
    // Just the part of Vercel's request and response the handlers use.
    const shim = {
      setHeader: (k: string, v: string) => res.setHeader(k, v),
      status: (code: number) => {
        res.statusCode = code
        return shim
      },
      json: (body: unknown) => {
        if (!res.hasHeader('content-type')) res.setHeader('content-type', 'application/json; charset=utf-8')
        res.end(JSON.stringify(body))
      },
      send: (body: string | Uint8Array) => res.end(body),
      end: () => res.end(),
    }
    let body = ''
    if (req.method === 'POST') for await (const part of req) body += String(part)
    try {
      const mod = (await import(pathToFileURL(path.resolve(process.cwd(), 'api', `${file}.js`)).href)) as { default: Handler }
      await mod.default({ method: req.method, url, headers: req.headers, body }, shim)
    } catch (error) {
      res.statusCode = 502
      res.end(JSON.stringify({ error: String(error) }))
    }
  }

  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    // Same rewrites as vercel.json.
    if (url.pathname === '/calendar.ics') url.pathname = '/api/calendar'
    const [, page, day, slug] = /^\/(soccer|futbol|fr\/soccer|robots\.txt|sitemap\.xml)(?:\/([^/]+))?(?:\/([^/]+))?$/.exec(url.pathname) ?? []
    if (page) {
      const as = page === 'robots.txt' ? 'robots' : page === 'sitemap.xml' ? 'map' : slug ? 'page' : 'day'
      const asked = new URLSearchParams({ as, l: page === 'futbol' ? 'es' : page.startsWith('fr/') ? 'fr' : 'en', ...(day ? { day } : {}), ...(slug ? { slug } : {}) })
      return void run('game', `/api/game?${asked}`, req, res)
    }
    const [, api, file, ...rest] = url.pathname.split('/')
    if (api !== 'api' || !FILES.includes(file)) return next()
    // /api/football/<path>?x=1 → /api/football?path=<path>&x=1
    if (file === 'football') url.searchParams.set('path', rest.join('/'))
    void run(file, `/api/${file}?${url.searchParams}`, req, res)
  }

  return {
    name: 'pitchside-server-files',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  }
}

const LIVE_SITE = 'https://pitchside-multibrands1.vercel.app'

/** The one place the version number lives; Settings shows it. */
const { version } = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string }

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const name of ['APIFOOTBALL_KEY', 'APIFOOTBALL_UPSTREAM'] as const) {
    if (env[name] && !process.env[name]) process.env[name] = env[name]
  }
  // No key on this computer: borrow the live site's answers, so the app works as soon as it is started.
  if (!process.env.APIFOOTBALL_KEY && !process.env.APIFOOTBALL_UPSTREAM) process.env.APIFOOTBALL_UPSTREAM = `${LIVE_SITE}/api/football`
  return {
    plugins: [react(), serverFiles()],
    define: { __APP_VERSION__: JSON.stringify(version) },
    server: { host: '0.0.0.0', port: 5173 },
    preview: { host: '0.0.0.0', port: 4173 },
  }
})
