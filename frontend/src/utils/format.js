export const toDateLocale = (locale) => (locale === 'ru' ? 'ru-RU' : 'en-US')

export const formatMoney = (value, signed = false) => {
  const num = Number(value) || 0
  const abs = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
  if (num < 0) return `-$${abs}`
  return signed ? `+$${abs}` : `$${abs}`
}

export const parseISODate = (value) => {
  if (!value) return null
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

const toDate = (value) => {
  if (!value) return null
  const str = String(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return parseISODate(str)
  const date = new Date(str)
  return Number.isNaN(date.getTime()) ? null : date
}

export const formatDate = (value, locale, options = { month: 'short', day: 'numeric' }) => {
  const date = toDate(value)
  if (!date) return ''
  return date.toLocaleDateString(toDateLocale(locale), options)
}

export const formatDateOnly = (value, locale, options = { month: 'short', day: 'numeric' }) => {
  const date = parseISODate(value)
  if (!date) return ''
  return date.toLocaleDateString(toDateLocale(locale), options)
}

export const formatMonth = (monthKey, locale) => {
  if (!monthKey) return ''
  const date = new Date(`${monthKey}-01T00:00:00`)
  return date.toLocaleDateString(toDateLocale(locale), { month: 'short', year: 'numeric' })
}
