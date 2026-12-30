from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.constants import TOKEN_TYPE_BEARER
from app.database import get_db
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
from app.services.auth import (
    authenticate_user,
    bearer_token_response,
    change_password as change_password_service,
    register_user,
    request_password_reset,
    reset_password as reset_password_service,
)
from app.utils.auth import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

FORGOT_PASSWORD_MESSAGE = "If this email is registered, a reset code has been sent"
RESET_PASSWORD_MESSAGE = "Password has been reset successfully"
CHANGE_PASSWORD_MESSAGE = "Password changed successfully"


@router.post("/register", response_model=UserResponse)
async def register(user: UserCreate, db: Session = Depends(get_db)):
    return register_user(db, user)


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = authenticate_user(db, form_data.username, form_data.password)
    return bearer_token_response(user)


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    request_password_reset(db, str(payload.email))
    return {"message": FORGOT_PASSWORD_MESSAGE}


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    reset_password_service(db, payload)
    return {"message": RESET_PASSWORD_MESSAGE}


@router.post("/change-password", response_model=ChangePasswordResponse)
async def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    access_token = change_password_service(db, current_user, payload)
    return {
        "message": CHANGE_PASSWORD_MESSAGE,
        "access_token": access_token,
        "token_type": TOKEN_TYPE_BEARER,
    }


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
):
    return current_user
