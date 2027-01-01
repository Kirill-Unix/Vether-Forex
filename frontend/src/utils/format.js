const MONEY_LOCALE = 'en-US'
const DATE_LOCALE_BY_LANGUAGE = {
  ru: 'ru-RU',
  en: 'en-US',
}
const DEFAULT_DATE_OPTIONS = { month: 'short', day: 'numeric' }
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MONTH_KEY_LENGTH = 2

export const toDateLocale = (locale) => DATE_LOCALE_BY_LANGUAGE[locale] || DATE_LOCALE_BY_LANGUAGE.en

export const formatMoney = (value, signed = false) => {
  const num = Number(value) || 0
  const abs = Math.abs(num).toLocaleString(MONEY_LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
  if (num < 0) return `-$${abs}`
  return signed ? `+$${abs}` : `$${abs}`
}

const parseISODate = (value) => {
  if (!value) return null
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

const toDate = (value) => {
  if (!value) return null
  const text = String(value)
  if (ISO_DATE_PATTERN.test(text)) return parseISODate(text)
  const date = new Date(text)
  return Number.isNaN(date.getTime()) ? null : date
}

export const formatDate = (value, locale, options = DEFAULT_DATE_OPTIONS) => {
  const date = toDate(value)
  if (!date) return ''
  return date.toLocaleDateString(toDateLocale(locale), options)
}

export const formatDateOnly = (value, locale, options = DEFAULT_DATE_OPTIONS) => {
  const date = parseISODate(value)
  if (!date) return ''
  return date.toLocaleDateString(toDateLocale(locale), options)
}

export const formatMonth = (monthKey, locale) => {
  if (!monthKey) return ''
  const date = new Date(`${monthKey}-01T00:00:00`)
  return date.toLocaleDateString(toDateLocale(locale), { month: 'short', year: 'numeric' })
}

export const toISODate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(MONTH_KEY_LENGTH, '0')
  const day = String(date.getDate()).padStart(MONTH_KEY_LENGTH, '0')
  return `${year}-${month}-${day}`
}

export const todayISO = () => toISODate(new Date())

export const toMonthKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(MONTH_KEY_LENGTH, '0')}`

export const monthBounds = (monthKey) => {
  const [year, month] = monthKey.split('-').map(Number)
  const first = new Date(year, month - 1, 1)
  const last = new Date(year, month, 0)
  return { start: toISODate(first), end: toISODate(last) }
}

export const addDaysISO = (date, days) => {
  const shifted = new Date(date)
  shifted.setDate(date.getDate() + days)
  return toISODate(shifted)
}
