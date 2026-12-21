/* Pitchside → calendar file endpoint.
   The app builds the .ics on the phone, compresses it, and opens this URL. Serving it with a
   text/calendar type is what makes iOS show "Add to Calendar" — a home-screen web app cannot
   download a file it generated itself. Nothing is stored; the file lives in the URL. */

import { inflateRawSync } from 'node:zlib'
import { admit } from './_guard.js'

const LIMITS = { perMinute: 30, perHour: 200, perDay: 1000 }
/** A full week of games is under 10,000 characters in the link and under 60,000 as a file. */
const MAX_LINK = 60_000
const MAX_FILE = 200_000

function fromBase64Url(text) {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4)
  return Buffer.from(padded, 'base64')
}

/** The calendar text inside a link, or null when it is not one of ours or is too big. */
export function readCalendar(compressed, raw) {
  const packed = compressed || raw || ''
  if (!packed || packed.length > MAX_LINK) return null
  try {
    // maxOutputLength stops a small link that unpacks into something enormous.
    const body = compressed ? inflateRawSync(fromBase64Url(compressed), { maxOutputLength: MAX_FILE }).toString('utf8') : fromBase64Url(raw).toString('utf8')
    return body.startsWith('BEGIN:VCALENDAR') && body.length <= MAX_FILE ? body : null
  } catch {
    return null
  }
}

export default function handler(req, res) {
  if (!admit(req, res, 'ics', LIMITS)) return
  const url = new URL(req.url, 'http://localhost')
  const name = (url.searchParams.get('n') || 'pitchside').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 60) || 'pitchside'
  const body = readCalendar(url.searchParams.get('d'), url.searchParams.get('r'))
  if (!body) {
    res.setHeader('cache-control', 'no-store')
    res.status(400).send('Bad calendar link')
    return
  }
  res.setHeader('content-type', 'text/calendar; charset=utf-8')
  res.setHeader('content-disposition', `attachment; filename="${name}.ics"`)
  res.setHeader('cache-control', 'private, max-age=300')
  res.status(200).send(body)
}
