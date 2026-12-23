import { PRICES, type Price } from '../data/prices'
import { currentBook } from '../data/watch'
import { locale, t } from './words'

/**
 * In the money of the country in hand, so a plain sign says enough. Cents only where there are any: "$81.96", "$328".
 * On a page with several countries' prices the foreign ones say whose they are: "CA$31.49", "MX$179".
 */
export function money(amount: number, several = false): string {
  const { currency } = PRICES[currentBook().country]
  const text = new Intl.NumberFormat(locale(), { style: 'currency', currency, currencyDisplay: several ? 'symbol' : 'narrowSymbol', minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount)
  return text.replace(/\u00a0/g, ' ')
}

/** "Premium: $12.99 a month". */
export function priceLine(price: Price | undefined, several = false): string {
  if (!price) return t('Price varies')
  const blanks = { price: money(price.monthly, several), plan: price.plan ?? '' }
  return price.plan ? t('{plan}: {price} a month', blanks) : t('{price} a month', blanks)
}
