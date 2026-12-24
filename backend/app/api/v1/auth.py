from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.rate_limit import limiter
from app.models import User
from app.schemas import (
    PasswordChangeRequest,
    PasswordResetConfirm,
    PasswordResetRequest,
    RefreshTokenRequest,
    TokenResponse,
    UserLogin,
    UserOut,
    UserRegister,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit(settings.RATE_LIMIT_AUTH)
def register(request: Request, payload: UserRegister, db: Session = Depends(get_db)):
    return auth_service.register_user(db=db, payload=payload, request=request)


@router.post("/login", response_model=TokenResponse)
@limiter.limit(settings.RATE_LIMIT_AUTH)
def login(request: Request, payload: UserLogin, db: Session = Depends(get_db)):
    return auth_service.authenticate_user(db=db, payload=payload, request=request)


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit(settings.RATE_LIMIT_AUTH)
def refresh_token(request: Request, payload: RefreshTokenRequest, db: Session = Depends(get_db)):
    return auth_service.refresh_access_token(db=db, refresh_token=payload.refresh_token)


@router.post("/password-reset/request")
@limiter.limit(settings.RATE_LIMIT_AUTH)
def request_password_reset(request: Request, payload: PasswordResetRequest, db: Session = Depends(get_db)):
    auth_service.request_password_reset(db=db, email=payload.email, request=request)
    return {
        "message": "If an account with that email exists, password reset instructions have been generated."
    }


@router.post("/password-reset/confirm")
@limiter.limit(settings.RATE_LIMIT_AUTH)
def confirm_password_reset(request: Request, payload: PasswordResetConfirm, db: Session = Depends(get_db)):
    auth_service.confirm_password_reset(db=db, payload=payload, request=request)
    return {"message": "Password has been reset successfully."}


@router.post("/change-password")
@limiter.limit(settings.RATE_LIMIT_AUTH)
def change_password(
    request: Request,
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    auth_service.change_password(db=db, user=current_user, payload=payload, request=request)
    return {"message": "Password updated successfully."}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
