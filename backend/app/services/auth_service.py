from datetime import datetime, timezone
from typing import Optional
import uuid

from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session, joinedload

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    verify_password,
)
from app.models import Role, User
from app.schemas import (
    PasswordChangeRequest,
    PasswordResetConfirm,
    TokenResponse,
    UserLogin,
    UserOut,
    UserRegister,
)
from app.services.audit_service import record_audit_log
from app.services.email_service import send_password_reset_email


def ensure_default_roles_and_categories(db: Session) -> None:
    """Seed required roles and categories if the database is freshly initialized."""
    default_roles = [
        ("user", "Regular campus user (student, staff, visitor)", ["report:create", "report:read", "claim:create", "notification:read"]),
        ("moderator", "Campus lost-and-found desk moderator", ["report:read", "report:moderate", "match:review", "claim:review", "recovery:record"]),
        ("admin", "System administrator with full privileges", ["*"]),
    ]
    for name, desc, perms in default_roles:
        if not db.query(Role).filter(Role.name == name).first():
            db.add(Role(name=name, description=desc, permissions=perms))
    db.flush()


def register_user(db: Session, payload: UserRegister, request: Optional[Request] = None) -> TokenResponse:
    ensure_default_roles_and_categories(db)
    normalized_email = payload.email.lower().strip()
    if db.query(User).filter(User.email == normalized_email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user_role = db.query(Role).filter(Role.name == "user").first()
    if not user_role:
        raise HTTPException(status_code=500, detail="Default user role is missing")

    user = User(
        role_id=user_role.id,
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        phone=payload.phone.strip() if payload.phone else None,
        affiliation=payload.affiliation.strip(),
        student_staff_id=payload.student_staff_id.strip() if payload.student_staff_id else None,
        contact_preference=payload.contact_preference,
        is_active=True,
        is_verified=True,
    )
    db.add(user)
    db.flush()

    record_audit_log(
        db=db,
        action="USER_REGISTERED",
        entity_type="user",
        entity_id=str(user.id),
        actor_id=user.id,
        details={"email": user.email, "affiliation": user.affiliation},
        request=request,
    )
    db.commit()
    db.refresh(user)
    user = db.query(User).options(joinedload(User.role)).filter(User.id == user.id).first()

    access_token = create_access_token(str(user.id), user.role.name)
    refresh_token = create_refresh_token(str(user.id), user.role.name)
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserOut.model_validate(user),
    )


def authenticate_user(db: Session, payload: UserLogin, request: Optional[Request] = None) -> TokenResponse:
    normalized_email = payload.email.lower().strip()
    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter(User.email == normalized_email)
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        record_audit_log(
            db=db,
            action="LOGIN_FAILED",
            entity_type="user",
            entity_id=str(user.id) if user else None,
            actor_id=user.id if user else None,
            details={"email": normalized_email},
            request=request,
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact an administrator.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    record_audit_log(
        db=db,
        action="USER_LOGIN",
        entity_type="user",
        entity_id=str(user.id),
        actor_id=user.id,
        details={"role": user.role.name},
        request=request,
    )
    db.commit()
    db.refresh(user)

    access_token = create_access_token(str(user.id), user.role.name)
    refresh_token = create_refresh_token(str(user.id), user.role.name)
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserOut.model_validate(user),
    )


def refresh_access_token(db: Session, refresh_token: str) -> TokenResponse:
    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )
    try:
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user = db.query(User).options(joinedload(User.role)).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")

    return TokenResponse(
        access_token=create_access_token(str(user.id), user.role.name),
        refresh_token=create_refresh_token(str(user.id), user.role.name),
        user=UserOut.model_validate(user),
    )


def request_password_reset(db: Session, email: str, request: Optional[Request] = None) -> Optional[str]:
    user = db.query(User).filter(User.email == email.lower().strip()).first()
    if not user:
        return None
    raw_token, token_hash, expires_at = generate_reset_token()
    user.reset_token_hash = token_hash
    user.reset_token_expires_at = expires_at
    record_audit_log(
        db=db,
        action="PASSWORD_RESET_REQUESTED",
        entity_type="user",
        entity_id=str(user.id),
        actor_id=user.id,
        request=request,
    )
    db.commit()
    send_password_reset_email(user.email, user.full_name, raw_token)
    return raw_token


def confirm_password_reset(db: Session, payload: PasswordResetConfirm, request: Optional[Request] = None) -> None:
    token_hash = hash_reset_token(payload.token)
    user = db.query(User).filter(User.reset_token_hash == token_hash).first()
    now = datetime.now(timezone.utc)
    if not user or not user.reset_token_expires_at:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")

    expires_at = user.reset_token_expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < now:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset token has expired")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    record_audit_log(
        db=db,
        action="PASSWORD_RESET_COMPLETED",
        entity_type="user",
        entity_id=str(user.id),
        actor_id=user.id,
        request=request,
    )
    db.commit()


def change_password(db: Session, user: User, payload: PasswordChangeRequest, request: Optional[Request] = None) -> None:
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    user.password_hash = hash_password(payload.new_password)
    record_audit_log(
        db=db,
        action="PASSWORD_CHANGED",
        entity_type="user",
        entity_id=str(user.id),
        actor_id=user.id,
        request=request,
    )
    db.commit()
