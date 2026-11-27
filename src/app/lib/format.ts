import type { Currency } from '@app/data/types'

const LOCALE_MAP: Record<string, string> = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
}

/** Fiat currency used for display per active i18n language (crypto stays itself). */
const FIAT_BY_LANG: Record<string, 'BRL' | 'USD' | 'EUR'> = {
  'pt-BR': 'BRL',
  en: 'USD',
  es: 'EUR',
}

const CRYPTO: Currency[] = ['BTC', 'ETH', 'SOL', 'USDT']

export function isCrypto(currency: Currency): boolean {
  return CRYPTO.includes(currency)
}

/**
 * Format a fiat value. When no explicit currency is given we use the
 * currency tied to the active language (BRL / USD / EUR).
 */
export function formatCurrency(value: number, lang = 'pt-BR', currency?: 'BRL' | 'USD' | 'EUR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  const cur = currency ?? FIAT_BY_LANG[lang] ?? 'BRL'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: cur,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/** Format a crypto amount with the right precision and the symbol appended. */
export function formatCrypto(value: number, symbol: Currency, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  const digits = symbol === 'USDT' ? 2 : symbol === 'SOL' ? 3 : symbol === 'ETH' ? 4 : 6
  const n = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: digits }).format(value)
  return `${n} ${symbol}`
}

/** Render any account/transaction value respecting fiat-vs-crypto. */
export function formatAmount(value: number, currency: Currency, lang = 'pt-BR'): string {
  if (isCrypto(currency)) return formatCrypto(value, currency, lang)
  // BRL/USD accounts always render in their own currency, regardless of UI lang.
  return formatCurrency(value, lang, currency as 'BRL' | 'USD')
}

/** Signed amount string with explicit + / − prefix (for transaction rows). */
export function formatSigned(value: number, currency: Currency, lang = 'pt-BR'): string {
  const sign = value > 0 ? '+ ' : value < 0 ? '− ' : ''
  return sign + formatAmount(Math.abs(value), currency, lang)
}

/** Percent with sign, e.g. +2.4% / −1.1%. */
export function formatPercent(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  const n = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Math.abs(value)
  )
  return `${sign}${n}%`
}

/** Tailwind text color class for a delta (green up / red down / muted flat). */
export function deltaColor(value: number): string {
  if (value > 0) return 'text-success-600 dark:text-success-500'
  if (value < 0) return 'text-error-600 dark:text-error-500'
  return 'text-muted'
}

/** Compact number, e.g. 2.84B / 1.2M. */
export function formatCompact(value: number, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 2 }).format(value)
}

/** Locale-aware date. */
export function formatDate(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso))
}

/** Locale-aware date + time. */
export function formatDateTime(iso: string, lang = 'pt-BR'): string {
  const locale = LOCALE_MAP[lang] ?? 'pt-BR'
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

/** Mask an account / wallet to its tail, e.g. "•••• 4821". */
export function maskTail(value: string, visible = 4): string {
  const tail = value.slice(-visible)
  return `•••• ${tail}`
}
