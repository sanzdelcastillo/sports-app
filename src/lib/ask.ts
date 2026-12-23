/**
 * Every question the app asks its server goes through here. A phone's connection can hang: no answer and no error
 * either, for minutes, in a stadium or on a train. Without a time limit a fan would look at gray boxes all that while.
 * Asked again, the same question usually gets through at once, so only the second silence counts as no connection.
 */
export interface Answer<T> {
  ok: boolean
  status: number
  /** Only when `ok`. */
  body: T | null
}

/** Seconds for the first try and for the second. Our server itself gives its sources up to fifteen. */
const PATIENCE = [8, 16]

/** Nothing came back at all: too long a silence, or a connection that broke. Not for answers that say something went wrong. */
export class NoAnswer extends Error {
  constructor() {
    super('No answer')
    this.name = 'NoAnswer'
  }
}

async function once<T>(url: string, seconds: number): Promise<Answer<T>> {
  const stop = new AbortController()
  const clock = setTimeout(() => stop.abort(), seconds * 1000)
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' }, signal: stop.signal })
    return { ok: res.ok, status: res.status, body: res.ok ? ((await res.json()) as T) : null }
  } catch (error) {
    // Words that cannot be read are an answer too, only a wrong one.
    throw error instanceof SyntaxError ? error : new NoAnswer()
  } finally {
    clearTimeout(clock)
  }
}

export async function askServer<T>(url: string, patience: readonly number[] = PATIENCE): Promise<Answer<T>> {
  const [now, ...rest] = patience
  try {
    return await once<T>(url, now)
  } catch (error) {
    if (error instanceof NoAnswer && rest.length) return askServer<T>(url, rest)
    throw error
  }
}
