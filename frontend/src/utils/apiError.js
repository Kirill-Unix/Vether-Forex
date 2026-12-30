import { useI18n } from '../i18n'

// Known English `detail` strings returned by the backend mapped to i18n keys
const ERROR_MAP = [
  [/^incorrect username or password$/i, 'errors.wrongCredentials'],
  [/^email already registered$/i, 'errors.emailTaken'],
  [/^username already taken$/i, 'errors.usernameTaken'],
  [/^invalid or expired code$/i, 'errors.invalidCode'],
  [/^incorrect current password$/i, 'errors.wrongCurrentPassword'],
  [/^new password must be different from the current one$/i, 'errors.samePassword'],
  [/^password must be at least 8 characters long$/i, 'errors.passwordMin'],
  [/^password must be at most 72 bytes long$/i, 'errors.passwordMax'],
  [/^password must contain at least one lowercase letter$/i, 'errors.passwordLower'],
  [/^password must contain at least one uppercase letter$/i, 'errors.passwordUpper'],
  [/^password must contain at least one digit$/i, 'errors.passwordDigit'],
  [/^password must contain at least one special character$/i, 'errors.passwordSpecial'],
  [/^could not validate credentials$/i, 'errors.sessionExpired'],
  [/^(trade|note|skill|trading system) not found$/i, 'errors.notFound'],
  [/^not found$/i, 'errors.notFound'],
  [/^start_date must be before end_date$/i, 'stats.dateRangeError'],
]

export const useApiError = () => {
  const { t } = useI18n()

  return (error, fallbackKey = 'login.errorFallback') => {
    const detail = error?.response?.data?.detail

    if (Array.isArray(detail)) {
      return t('errors.validation')
    }

    if (typeof detail === 'string' && detail.trim()) {
      const text = detail.trim()
      const match = ERROR_MAP.find(([pattern]) => pattern.test(text))
      // Never surface raw English backend strings in the localized UI
      return match ? t(match[1]) : t('errors.generic')
    }

    if (error?.response) {
      return t('errors.generic')
    }

    return t(fallbackKey)
  }
}
