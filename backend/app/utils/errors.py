from typing import Optional

from fastapi import HTTPException


class ErrorCode:
    WRONG_CREDENTIALS = "wrong_credentials"
    EMAIL_TAKEN = "email_taken"
    USERNAME_TAKEN = "username_taken"
    INVALID_CODE = "invalid_code"
    WRONG_CURRENT_PASSWORD = "wrong_current_password"
    SAME_PASSWORD = "same_password"
    SESSION_EXPIRED = "session_expired"
    NOT_FOUND = "not_found"
    DATE_RANGE = "date_range"
    PASSWORD_MIN = "password_min"
    PASSWORD_MAX = "password_max"
    PASSWORD_LOWER = "password_lower"
    PASSWORD_UPPER = "password_upper"
    PASSWORD_DIGIT = "password_digit"
    PASSWORD_SPECIAL = "password_special"


def api_error(
    status_code: int,
    code: str,
    message: str,
    headers: Optional[dict] = None,
) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail={"code": code, "message": message},
        headers=headers,
    )
