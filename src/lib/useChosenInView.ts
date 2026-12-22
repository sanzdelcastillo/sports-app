import { useEffect, useRef } from 'react'

/** Keeps the chosen button of a sideways row in sight, without ever moving the page itself. */
export function useChosenInView(chosen: unknown) {
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = row.current
    const on = box?.querySelector<HTMLElement>('.on')
    if (!box || !on) return
    box.scrollLeft += on.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - on.clientWidth) / 2
  }, [chosen])
  return row
}
