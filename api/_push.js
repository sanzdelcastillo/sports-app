/* The way to a fan's iPhone while the app is closed: Apple's own push service, spoken to directly. Free, and no other
   company sees who gets what. It needs a key from the Apple Developer account:
     APNS_KEY      the text of the .p8 file
     APNS_KEY_ID   its number, ten characters
     APNS_TEAM_ID  the account's number, ten characters */

import { createPrivateKey, sign } from 'node:crypto'
import { connect } from 'node:http2'

const APP = 'com.pitchside.app'
const HOSTS = { real: 'https://api.push.apple.com', test: 'https://api.sandbox.push.apple.com' }
/** Apple refuses a pass that is older than an hour, and one that is renewed more often than every twenty minutes. */
const PASS_MS = 40 * 60_000
/** Apple lets one connection carry a thousand at once. */
const AT_ONCE = 500

export const hasPush = () => Boolean(process.env.APNS_KEY && process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID)

let pass = { at: 0, text: '', key: '' }

/** The pass that shows Apple whose app is speaking: a few facts, signed with the key. */
export function applePass(now = Date.now()) {
  const key = process.env.APNS_KEY ?? ''
  if (pass.key === key && now - pass.at < PASS_MS) return pass.text
  const part = (facts) => Buffer.from(JSON.stringify(facts)).toString('base64url')
  const facts = `${part({ alg: 'ES256', kid: process.env.APNS_KEY_ID })}.${part({ iss: process.env.APNS_TEAM_ID, iat: Math.floor(now / 1000) })}`
  // Written into a settings box, the line breaks of the key often arrive as "\n".
  const signature = sign('sha256', Buffer.from(facts), { key: createPrivateKey(key.replace(/\\n/g, '\n')), dsaEncoding: 'ieee-p1363' })
  pass = { at: now, text: `${facts}.${signature.toString('base64url')}`, key }
  return pass.text
}

const seconds = (now) => Math.floor(now / 1000)

/** An alert, the way Apple wants it. `game` lets a tap open the game. */
export function alertPush(token, note, game, now = Date.now()) {
  return {
    token,
    headers: { 'apns-push-type': 'alert', 'apns-topic': APP, 'apns-priority': '10', 'apns-collapse-id': note.name.slice(0, 64), 'apns-expiration': String(seconds(now) + note.lasts) },
    body: { aps: { alert: { title: note.title, body: note.body }, sound: 'default', 'thread-id': `game-${game}` }, fixtureId: game },
  }
}

/** The score on the lock screen: a new state, or the last one. It then stays for a quarter of an hour. */
export function livePush(token, state, now = Date.now()) {
  return {
    token,
    headers: { 'apns-push-type': 'liveactivity', 'apns-topic': `${APP}.push-type.liveactivity`, 'apns-priority': '10', 'apns-expiration': String(seconds(now) + 600) },
    body: {
      aps: state.over
        ? { timestamp: seconds(now), event: 'end', 'content-state': state, 'dismissal-date': seconds(now) + 15 * 60 }
        : // Should the server fall silent, the phone says after a while that the score may be old.
          { timestamp: seconds(now), event: 'update', 'content-state': state, 'stale-date': seconds(now) + 10 * 60 },
    },
  }
}

function one(line, { token, headers, body }) {
  return new Promise((done) => {
    let status = 0
    let text = ''
    const stream = line.request({ ':method': 'POST', ':path': `/3/device/${token}`, authorization: `bearer ${applePass()}`, ...headers })
    stream.setEncoding('utf8')
    stream.setTimeout(10_000, () => stream.close())
    stream.on('response', (h) => (status = Number(h[':status'])))
    stream.on('data', (part) => (text += part))
    stream.on('error', () => undefined)
    stream.on('close', () => {
      let reason = ''
      try {
        reason = text ? JSON.parse(text).reason : ''
      } catch {
        /* no reason given */
      }
      done({ token, status, reason })
    })
    stream.end(JSON.stringify(body))
  })
}

/**
 * Sends them all, and says how each one fared: { token, status, reason }. Status 0 means that Apple could not be reached.
 * `test` phones run a copy of the app from Xcode and have a door of their own.
 */
export async function push(messages, { test = false, host = process.env.APNS_HOST || (test ? HOSTS.test : HOSTS.real), ca } = {}) {
  if (!messages.length) return []
  const line = connect(host, ca ? { ca } : {})
  line.on('error', (error) => console.error(`[goals] Apple's push service: ${error.message}`))
  const out = []
  try {
    for (let i = 0; i < messages.length; i += AT_ONCE) out.push(...(await Promise.all(messages.slice(i, i + AT_ONCE).map((m) => one(line, m)))))
  } finally {
    line.close()
  }
  return out
}

/** True when this address will never work again: the app was removed, or the address was never one. */
export const isDead = ({ status, reason }) => status === 410 || (status === 400 && ['BadDeviceToken', 'DeviceTokenNotForTopic'].includes(reason))
