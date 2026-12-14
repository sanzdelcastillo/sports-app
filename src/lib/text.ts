/** Letters the press usually writes plain ("Odegaard", "Lukasz") that Unicode does not split into letter + accent. */
const PLAIN: Record<string, string> = { ø: 'o', æ: 'ae', å: 'a', ß: 'ss', đ: 'd', ł: 'l', ı: 'i', œ: 'oe', þ: 'th', ð: 'd' }

/** Lower-case with accents and special letters flattened, so "Ødegaard" and "Odegaard" compare equal. */
export function foldText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[øæåßđłıœþð]/g, (ch) => PLAIN[ch] ?? ch)
}
