import hashlib
import hmac
import logging
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.constants import DEFAULT_TOKEN_VERSION, TOKEN_TYPE_BEARER
from app.models.password_reset import PasswordResetCode
from app.models.user import User
from app.schemas.user import ChangePasswordRequest, ResetPasswordRequest, UserCreate
from app.tasks.email import send_password_reset_email
from app.utils.auth import (
    create_user_access_token,
    get_password_hash,
    verify_password,
)
from app.utils.errors import ErrorCode, api_error
from app.utils.password import PasswordPolicyError, validate_password_strength

logger = logging.getLogger(__name__)

RESET_CODE_MAX_ATTEMPTS = 5
RESET_CODE_LENGTH = 6
RESET_CODE_MODULO = 1_000_000
INVALID_CODE_MESSAGE = "Invalid or expired code"
BEARER_HEADERS = {"WWW-Authenticate": "Bearer"}


def ensure_password_policy(password: str) -> None:
    try:
        validate_password_strength(password)
    except PasswordPolicyError as exc:
        raise api_error(400, exc.code, str(exc)) from exc


def hash_reset_code(code: str) -> str:
    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        code.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def normalize_email(email: str) -> str:
    return str(email).strip().lower()


def find_user_by_email(db: Session, email: str) -> User | None:
    return (
        db.query(User).filter(func.lower(User.email) == normalize_email(email)).first()
    )


def find_active_reset_code(
    db: Session,
    user_id: int,
    now: datetime,
) -> PasswordResetCode | None:
    return (
        db.query(PasswordResetCode)
        .filter(
            PasswordResetCode.user_id == user_id,
            PasswordResetCode.used_at.is_(None),
            PasswordResetCode.expires_at > now,
        )
        .order_by(PasswordResetCode.id.desc())
        .first()
    )


def invalidate_reset_codes(db: Session, user_id: int, now: datetime) -> None:
    db.query(PasswordResetCode).filter(
        PasswordResetCode.user_id == user_id,
        PasswordResetCode.used_at.is_(None),
    ).update({PasswordResetCode.used_at: now}, synchronize_session=False)


def register_user(db: Session, payload: UserCreate) -> User:
    ensure_password_policy(payload.password)

    if db.query(User).filter(User.email == payload.email).first():
        raise api_error(400, ErrorCode.EMAIL_TAKEN, "Email already registered")

    if db.query(User).filter(User.username == payload.username).first():
        raise api_error(400, ErrorCode.USERNAME_TAKEN, "Username already taken")

    db_user = User(
        email=payload.email,
        username=payload.username,
        hashed_password=get_password_hash(payload.password),
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


def authenticate_user(db: Session, username: str, password: str) -> User:
    user = db.query(User).filter(User.username == username).first()
    if not user or not verify_password(password, user.hashed_password):
        raise api_error(
            401,
            ErrorCode.WRONG_CREDENTIALS,
            "Incorrect username or password",
            headers=BEARER_HEADERS,
        )
    return user


def create_reset_code(db: Session, user: User, now: datetime) -> str:
    invalidate_reset_codes(db, user.id, now)
    code = f"{secrets.randbelow(RESET_CODE_MODULO):0{RESET_CODE_LENGTH}d}"
    db.add(
        PasswordResetCode(
            user_id=user.id,
            code_hash=hash_reset_code(code),
            expires_at=now + timedelta(minutes=settings.RESET_CODE_EXPIRE_MINUTES),
        )
    )
    db.commit()
    return code


def request_password_reset(db: Session, email: str) -> None:
    user = find_user_by_email(db, email)
    if not user:
        return

    code = create_reset_code(db, user, datetime.now(timezone.utc))
    try:
        send_password_reset_email.delay(user.email, user.username, code)
    except Exception:
        logger.exception(
            "Failed to enqueue password reset email for user %s",
            user.id,
        )


def reset_password(db: Session, payload: ResetPasswordRequest) -> None:
    email = normalize_email(str(payload.email))
    code = payload.code.strip()

    if len(code) != RESET_CODE_LENGTH or not code.isdigit():
        raise api_error(400, ErrorCode.INVALID_CODE, INVALID_CODE_MESSAGE)

    ensure_password_policy(payload.new_password)

    user = find_user_by_email(db, email)
    now = datetime.now(timezone.utc)
    reset_code = find_active_reset_code(db, user.id, now) if user else None

    if not reset_code or reset_code.attempts >= RESET_CODE_MAX_ATTEMPTS:
        raise api_error(400, ErrorCode.INVALID_CODE, INVALID_CODE_MESSAGE)

    if not hmac.compare_digest(reset_code.code_hash, hash_reset_code(code)):
        reset_code.attempts += 1
        db.commit()
        raise api_error(400, ErrorCode.INVALID_CODE, INVALID_CODE_MESSAGE)

    user.hashed_password = get_password_hash(payload.new_password)
    user.token_version = (user.token_version or DEFAULT_TOKEN_VERSION) + 1
    reset_code.used_at = now
    db.flush()
    invalidate_reset_codes(db, user.id, now)
    db.commit()


def change_password(
    db: Session,
    user: User,
    payload: ChangePasswordRequest,
) -> str:
    if not verify_password(payload.current_password, user.hashed_password):
        raise api_error(
            400,
            ErrorCode.WRONG_CURRENT_PASSWORD,
            "Incorrect current password",
        )

    ensure_password_policy(payload.new_password)

    if payload.new_password == payload.current_password:
        raise api_error(
            400,
            ErrorCode.SAME_PASSWORD,
            "New password must be different from the current one",
        )

    user.hashed_password = get_password_hash(payload.new_password)
    user.token_version = (user.token_version or DEFAULT_TOKEN_VERSION) + 1
    db.commit()
    return create_user_access_token(user)


def bearer_token_response(user: User) -> dict:
    return {
        "access_token": create_user_access_token(user),
        "token_type": TOKEN_TYPE_BEARER,
    }
