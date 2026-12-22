/** An arrow or a star that is only for the eye: a screen reader would say "north east arrow". */
export function Sign({ children }: { children: string }) {
  return <span aria-hidden="true">{children}</span>
}
