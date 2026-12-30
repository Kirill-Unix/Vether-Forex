export const PASSWORD_MIN_LENGTH = 8
// bcrypt only uses the first 72 BYTES of a password
export const PASSWORD_MAX_BYTES = 72

const encoder = new TextEncoder()
// ASCII punctuation: ! " # $ % & ' ( ) * + , - . / : ; < = > ? @ [ \ ] ^ _ ` { | } ~
const SPECIAL_RE = /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/

// Returns an i18n key for the first failed password rule, or '' when the password matches the policy.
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
