import { useI18n } from '../i18n'

const ERROR_KEYS = {
  wrong_credentials: 'errors.wrongCredentials',
  email_taken: 'errors.emailTaken',
  username_taken: 'errors.usernameTaken',
  invalid_code: 'errors.invalidCode',
  wrong_current_password: 'errors.wrongCurrentPassword',
  same_password: 'errors.samePassword',
  password_min: 'errors.passwordMin',
  password_max: 'errors.passwordMax',
  password_lower: 'errors.passwordLower',
  password_upper: 'errors.passwordUpper',
  password_digit: 'errors.passwordDigit',
  password_special: 'errors.passwordSpecial',
  session_expired: 'errors.sessionExpired',
  not_found: 'errors.notFound',
  date_range: 'stats.dateRangeError',
  validation: 'errors.validation',
}

export const useApiError = () => {
  const { t } = useI18n()

  return (error, fallbackKey = 'errors.generic') => {
    const detail = error?.response?.data?.detail

    if (Array.isArray(detail)) {
      return t('errors.validation')
    }

    const code = typeof detail === 'object' && detail !== null ? detail.code : detail
    const key = ERROR_KEYS[code]

    if (key) {
      return t(key)
    }

    if (error?.response) {
      return t('errors.generic')
    }

    return t(fallbackKey)
  }
}
