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

/** What a fan typed, or a club's name, as plain words: no accents, hyphens or punctuation. "Al-Nassr" and "al nassr" agree. */
export function searchWords(text: string): string {
  return foldText(text)
    .replace(/&/g, ' and ')
    .replace(/[.'’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** The source writes countries with hyphens: "Saudi-Arabia", "Trinidad-And-Tobago", "Congo-DR". Two really have one. */
export function countryName(name: string | null | undefined): string {
  if (!name || /^(Guinea-Bissau|Timor-Leste)$/.test(name)) return name ?? ''
  const plain = name.replace(/-/g, ' ').replace(/\bAnd\b/g, 'and')
  return plain === 'Congo DR' ? 'DR Congo' : plain
}

/** "1 competition", "2 competitions". */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}
