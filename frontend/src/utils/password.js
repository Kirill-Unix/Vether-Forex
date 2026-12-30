export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_BYTES = 72

const encoder = new TextEncoder()
const SPECIAL_RE = /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/

export const passwordErrorKey = (value) => {
  const password = value || ''
  if (password.length < PASSWORD_MIN_LENGTH) return 'errors.passwordMin'
  if (encoder.encode(password).length > PASSWORD_MAX_BYTES) return 'errors.passwordMax'
  if (!/[a-z]/.test(password)) return 'errors.passwordLower'
  if (!/[A-Z]/.test(password)) return 'errors.passwordUpper'
  if (!/[0-9]/.test(password)) return 'errors.passwordDigit'
  if (!SPECIAL_RE.test(password)) return 'errors.passwordSpecial'
  return ''
}
