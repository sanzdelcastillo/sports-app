/**
 * What French does to a sentence once its blanks are filled in, so that src/words/fr.ts can be written plainly:
 *
 *   'en {place}'         au Canada, aux États-Unis, en France
 *   'de {player}'        d'Andrew, de Rice
 *   'But pour le {team}' But pour le Canada, la France, les États-Unis, Arsenal: a country takes its article, a club none
 *   'Le but du {team}'   Le but du Canada, de l'Argentine, d'Arsenal
 *
 * Only the word right before a blank changes. A name with such words of its own ("Racing de Avellaneda") stays as it is.
 */

const PLURAL = /^(États-Unis|Pays-Bas|Philippines|Émirats|Bahamas|Bermudes|Comores|Fidji|Maldives|Seychelles|Îles|Samoa|Tonga)\b/
/** Islands and cities, mostly: "But pour Cuba". */
const BARE =
  /^(Andorre|Anguilla|Antigua|Aruba|Bahreïn|Chypre|Cuba|Curaçao|Djibouti|Gibraltar|Guam|Haïti|Hong Kong|Israël|La |Macao|Madagascar|Malte|Maurice|Monaco|Montserrat|Oman|Porto Rico|Saint|Sao Tomé|Singapour|Tahiti|Taipei|Trinité|Zanzibar)/
const MASCULINE = /^(Belize|Cambodge|Mexique|Mozambique|Suriname|Zimbabwe)\b/
const VOWEL = /^[aeiouàâäæéèêëîïôöœùûü]/i

type Article = 'le' | 'la' | "l'" | 'les' | ''

/** The article of a country's French name, by the rule every child learns: feminine when it ends in "e". */
export function articleOf(country: string): Article {
  if (PLURAL.test(country)) return 'les'
  if (BARE.test(country)) return ''
  if (VOWEL.test(country)) return "l'"
  if (MASCULINE.test(country)) return 'le'
  return /^(RD Congo|Sierra Leone)\b/.test(country) || /^[^\s-]*e(?=[\s-]|$)/.test(country) ? 'la' : 'le'
}

/** "de" and "à" run together with "le" and "les". */
const JOINED: Record<string, Record<Article, string>> = {
  le: { le: 'le ', la: 'la ', "l'": "l'", les: 'les ', '': '' },
  du: { le: 'du ', la: 'de la ', "l'": "de l'", les: 'des ', '': 'de ' },
  au: { le: 'au ', la: 'à la ', "l'": "à l'", les: 'aux ', '': 'à ' },
}

/** Put a value after what stands before it. `isCountry` knows the French names of the countries. */
export function tied(before: string, value: string, blank: string, isCountry: (name: string) => boolean): string {
  const found = /(^|[\s(])(en|de|à|le|du|au) $/i.exec(before)
  if (!found || !value) return before + value
  const [start, word] = [before.slice(0, found.index + found[1].length), found[2].toLowerCase()]
  const large = (text: string) => (/^\p{Lu}/u.test(found[2]) ? text.charAt(0).toUpperCase() + text.slice(1) : text)

  if (word === 'en') {
    if (value.startsWith('les ')) return `${start}${large('aux ')}${value.slice(4)}`
    return /^(Canada|Mexique)\b/.test(value) ? `${start}${large('au ')}${value}` : before + value
  }
  if (word in JOINED && (blank === 'team' || blank === 'other' || blank === 'leader' || blank === 'name')) {
    const joined = JOINED[word][isCountry(value) ? articleOf(value) : '']
    // Without an article "de" and "à" are left, and "de" still has to look at the name.
    return joined === 'de ' || joined === 'à ' ? tied(`${start}${large(joined)}`, value, blank, isCountry) : joined ? `${start}${large(joined)}${value}` : start + value
  }
  if (word === 'le' || word === 'du' || word === 'au') return before + value
  // "le Havre" the club, "Le Caire" the city. A player called Le Normand keeps his name whole.
  if (value.startsWith('Le ') && blank !== 'player') return `${start}${large(word === 'de' ? 'du ' : 'au ')}${value.slice(3)}`
  return word === 'de' && VOWEL.test(value) ? `${start}${large("d'")}${value}` : before + value
}

/** A colon and quotation marks stay on the line of the word they belong to, and "26 déc." ends a sentence by itself. */
export const smoothFrench = (text: string): string =>
  text
    .replace(/([^\s\d:]):(?=\s)/g, '$1\u00a0:')
    .replace(/ (?=[:»])/g, '\u00a0')
    .replace(/« /g, '«\u00a0')
    .replace(/(^|[^.])\.\.(?!\.)/g, '$1.')
