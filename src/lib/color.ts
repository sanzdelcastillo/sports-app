const INK = '#121813'

/** Relative luminance of a hex color, 0 (black) to 1 (white); null for anything that is not a hex color. */
function luminance(color: string): number | null {
  const hex = color.trim().replace('#', '')
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Does near-black lettering read better on this color than white? */
export function isLightColor(color: string): boolean {
  const l = luminance(color)
  return l !== null && (l + 0.05) / (luminance(INK)! + 0.05) > 1.05 / (l + 0.05)
}

/** White or near-black, whichever reads on this color. */
export function inkOn(color: string): string {
  return isLightColor(color) ? INK : '#FFFFFF'
}
