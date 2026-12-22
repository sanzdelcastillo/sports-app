import { Fragment, type ReactNode } from 'react'

/**
 * A sentence with a link or bold words in the middle: "Add what you have on <a>My apps</a> first". Keeping it whole lets
 * another language put the link where it belongs. Each tag is drawn by the function of its name.
 */
export function Rich({ text, parts }: { text: string; parts: Record<string, (words: string) => ReactNode> }) {
  const pieces = text.split(/<(\w+)>(.*?)<\/\1>/)
  return pieces.map((piece, i) => (i % 3 === 0 ? piece : i % 3 === 1 ? <Fragment key={i}>{parts[piece]?.(pieces[i + 1])}</Fragment> : null))
}
