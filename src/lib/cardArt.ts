/** What the pictures a fan can share have in common: the colors, the lettering and the logo in words. */

export const CARD = {
  pitch: '#0E3C29',
  green: '#17643F',
  paper: '#FBF8F0',
  sand: '#F3EFE4',
  ink: '#121813',
  muted: '#565E57',
  line: '#D3CEC0',
  amber: '#E5A62E',
  onPitchMuted: 'rgba(251, 248, 240, 0.7)',
}

export const display = (weight: 600 | 700, size: number) => `${weight} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`
export const mono = (size: number) => `500 ${size}px "IBM Plex Mono", monospace`

/** A canvas draws with whatever letters have arrived, so wait for ours. */
export async function ensureFonts(): Promise<void> {
  try {
    await Promise.all([document.fonts.load(display(700, 96)), document.fonts.load(display(600, 40)), document.fonts.load(mono(30))])
  } catch {
    /* system fonts will do */
  }
}

/** PITCHSIDE, in its two colors. */
export function wordmark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = display(700, size)
  ctx.fillStyle = CARD.paper
  ctx.fillText('PITCH', x, y)
  const w = ctx.measureText('PITCH').width
  ctx.fillStyle = CARD.amber
  ctx.fillText('SIDE', x + w, y)
}

/** One line of text no wider than `width`: smaller letters first, then an ellipsis. Returns the width it took. */
export function fitLine(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, font: (size: number) => string, size: number, smallest = size * 0.75): number {
  let at = size
  ctx.font = font(at)
  while (ctx.measureText(text).width > width && at > smallest) {
    at -= 1
    ctx.font = font(at)
  }
  let shown = text
  while (ctx.measureText(shown).width > width && shown.length > 2) shown = `${shown.slice(0, -2).trimEnd()}…`
  ctx.fillText(shown, x, y)
  return ctx.measureText(shown).width
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'))
}
