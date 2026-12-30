import string

PASSWORD_MIN_LENGTH = 8
# bcrypt only uses the first 72 BYTES of a password, so the limit is enforced in UTF-8 bytes
PASSWORD_MAX_BYTES = 72
SPECIAL_CHARACTERS = set(string.punctuation)


def validate_password_strength(password: str) -> str:
    """Validate a new password against the project password policy.

    Raises ValueError with a human-readable English message (mapped to i18n on the frontend).
    Existing passwords are never re-validated on login.
    """
    if len(password) < PASSWORD_MIN_LENGTH:
        raise ValueError(f"Password must be at least {PASSWORD_MIN_LENGTH} characters long")
    if len(password.encode("utf-8")) > PASSWORD_MAX_BYTES:
        raise ValueError(f"Password must be at most {PASSWORD_MAX_BYTES} bytes long")
    if not any("a" <= ch <= "z" for ch in password):
        raise ValueError("Password must contain at least one lowercase letter")
    if not any("A" <= ch <= "Z" for ch in password):
        raise ValueError("Password must contain at least one uppercase letter")
    if not any(ch.isdigit() and ch.isascii() for ch in password):
        raise ValueError("Password must contain at least one digit")
    if not any(ch in SPECIAL_CHARACTERS for ch in password):
        raise ValueError("Password must contain at least one special character")
    return password
