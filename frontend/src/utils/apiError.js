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
  [/^password must be at most 72 characters long$/i, 'errors.passwordMax'],
  [/^password must contain at least one lowercase letter$/i, 'errors.passwordLower'],
  [/^password must contain at least one uppercase letter$/i, 'errors.passwordUpper'],
  [/^password must contain at least one digit$/i, 'errors.passwordDigit'],
  [/^password must contain at least one special character$/i, 'errors.passwordSpecial'],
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
      return match ? t(match[1]) : text
    }

    if (error?.response) {
      return t('errors.validation')
    }

    return t(fallbackKey)
  }
}
