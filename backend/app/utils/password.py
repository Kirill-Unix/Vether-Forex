import string

from app.utils.errors import ErrorCode

PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_BYTES = 72
SPECIAL_CHARACTERS = frozenset(string.punctuation)


class PasswordPolicyError(ValueError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def has_lowercase(password: str) -> bool:
    return any("a" <= char <= "z" for char in password)


def has_uppercase(password: str) -> bool:
    return any("A" <= char <= "Z" for char in password)


def has_digit(password: str) -> bool:
    return any(char.isdigit() and char.isascii() for char in password)


def has_special_character(password: str) -> bool:
    return any(char in SPECIAL_CHARACTERS for char in password)


def validate_password_strength(password: str) -> None:
    if len(password) < PASSWORD_MIN_LENGTH:
        raise PasswordPolicyError(
            ErrorCode.PASSWORD_MIN,
            f"Password must be at least {PASSWORD_MIN_LENGTH} characters long",
        )
    if len(password.encode("utf-8")) > PASSWORD_MAX_BYTES:
        raise PasswordPolicyError(
            ErrorCode.PASSWORD_MAX,
            f"Password must be at most {PASSWORD_MAX_BYTES} bytes long",
        )
    if not has_lowercase(password):
        raise PasswordPolicyError(
            ErrorCode.PASSWORD_LOWER,
            "Password must contain at least one lowercase letter",
        )
    if not has_uppercase(password):
        raise PasswordPolicyError(
            ErrorCode.PASSWORD_UPPER,
            "Password must contain at least one uppercase letter",
        )
    if not has_digit(password):
        raise PasswordPolicyError(
            ErrorCode.PASSWORD_DIGIT,
            "Password must contain at least one digit",
        )
    if not has_special_character(password):
        raise PasswordPolicyError(
            ErrorCode.PASSWORD_SPECIAL,
            "Password must contain at least one special character",
        )
