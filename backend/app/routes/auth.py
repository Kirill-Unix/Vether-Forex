import hashlib
import hmac
import logging
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.password_reset import PasswordResetCode
from app.models.user import User
from app.schemas.user import (
    ChangePasswordRequest,
    ChangePasswordResponse,
    ForgotPasswordRequest,
    MessageResponse,
    ResetPasswordRequest,
    Token,
    UserCreate,
    UserResponse,
)
from app.tasks.email import send_password_reset_email
from app.utils.auth import (
    create_user_access_token,
    get_current_user,
    get_password_hash,
    verify_password,
)
from app.utils.password import validate_password_strength

router = APIRouter(prefix="/auth", tags=["Authentication"])
logger = logging.getLogger(__name__)

RESET_CODE_MAX_ATTEMPTS = 5


def ensure_password_policy(password: str) -> None:
    try:
        validate_password_strength(password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


def hash_reset_code(code: str) -> str:
    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        code.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def normalize_email(email: str) -> str:
    return str(email).strip().lower()


def find_user_by_email(db: Session, email: str):
    return db.query(User).filter(func.lower(User.email) == normalize_email(email)).first()


def find_active_reset_code(db: Session, user_id: int, now: datetime):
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


@router.post("/register", response_model=UserResponse)
async def register(user: UserCreate, db: Session = Depends(get_db)):
    ensure_password_policy(user.password)

    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    if db.query(User).filter(User.username == user.username).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken",
        )

    db_user = User(
        email=user.email,
        username=user.username,
        hashed_password=get_password_hash(user.password),
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_user_access_token(user)
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    user = find_user_by_email(db, str(payload.email))

    if user:
        now = datetime.now(timezone.utc)
        invalidate_reset_codes(db, user.id, now)

        code = f"{secrets.randbelow(1000000):06d}"
        db.add(
            PasswordResetCode(
                user_id=user.id,
                code_hash=hash_reset_code(code),
                expires_at=now + timedelta(minutes=settings.RESET_CODE_EXPIRE_MINUTES),
            )
        )
        db.commit()

        try:
            send_password_reset_email.delay(user.email, user.username, code)
        except Exception:
            logger.exception("Failed to enqueue password reset email for user %s", user.id)

    return {"message": "If this email is registered, a reset code has been sent"}


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    email = normalize_email(str(payload.email))
    code = payload.code.strip()

    if len(code) != 6 or not code.isdigit():
        raise HTTPException(status_code=400, detail="Invalid or expired code")

    ensure_password_policy(payload.new_password)

    user = find_user_by_email(db, email)
    now = datetime.now(timezone.utc)
    reset_code = find_active_reset_code(db, user.id, now) if user else None

    if not reset_code or reset_code.attempts >= RESET_CODE_MAX_ATTEMPTS:
        raise HTTPException(status_code=400, detail="Invalid or expired code")

    if not hmac.compare_digest(reset_code.code_hash, hash_reset_code(code)):
        reset_code.attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid or expired code")

    user.hashed_password = get_password_hash(payload.new_password)
    user.token_version = (user.token_version or 0) + 1
    reset_code.used_at = now
    db.flush()
    invalidate_reset_codes(db, user.id, now)
    db.commit()

    return {"message": "Password has been reset successfully"}


@router.post("/change-password", response_model=ChangePasswordResponse)
async def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")

    ensure_password_policy(payload.new_password)

    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=400,
            detail="New password must be different from the current one",
        )

    current_user.hashed_password = get_password_hash(payload.new_password)
    current_user.token_version = (current_user.token_version or 0) + 1
    db.commit()

    return {
        "message": "Password changed successfully",
        "access_token": create_user_access_token(current_user),
        "token_type": "bearer",
    }


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
):
    return current_user
