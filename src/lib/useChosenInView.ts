import { useCallback, useEffect, useRef } from 'react'

function show(row: HTMLElement | null) {
  const on = row?.querySelector<HTMLElement>('.on')
  if (!row || !on) return
  row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - on.clientWidth) / 2
}

/**
 * Keeps the chosen button of a sideways row in sight, without ever moving the page itself. Also when the row comes
 * back after a search, which takes it off the page: a new row always starts at its left end.
 */
export function useChosenInView(chosen: unknown) {
  const box = useRef<HTMLDivElement | null>(null)
  useEffect(() => show(box.current), [chosen])
  return useCallback((row: HTMLDivElement | null) => {
    box.current = row
    show(row)
    // The first letters drawn are a stand-in. Our own are narrower, and move the button once they arrive.
    if (row) void document.fonts?.ready.then(() => box.current === row && show(row))
  }, [])
}
