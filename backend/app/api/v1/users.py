from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import Role, User
from app.schemas import AdminUserUpdate, UserOut, UserProfileUpdate
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserOut)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserOut)
def update_my_profile(
    request: Request,
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None
    if payload.affiliation is not None:
        current_user.affiliation = payload.affiliation.strip()
    if payload.student_staff_id is not None:
        current_user.student_staff_id = payload.student_staff_id.strip() or None
    if payload.contact_preference is not None:
        current_user.contact_preference = payload.contact_preference

    record_audit_log(
        db=db,
        action="USER_PROFILE_UPDATED",
        entity_type="user",
        entity_id=str(current_user.id),
        actor_id=current_user.id,
        request=request,
    )
    db.commit()
    db.refresh(current_user)
    return db.query(User).options(joinedload(User.role)).filter(User.id == current_user.id).first()


@router.get("", response_model=List[UserOut])
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    query = db.query(User).options(joinedload(User.role)).join(Role)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter((User.full_name.ilike(pattern)) | (User.email.ilike(pattern)))
    if role:
        query = query.filter(Role.name == role)
    if is_active is not None:
        query = query.filter(User.is_active == is_active)

    return query.order_by(User.created_at.desc()).all()


@router.patch("/{user_id}", response_model=UserOut)
def admin_update_user(
    user_id: uuid.UUID,
    request: Request,
    payload: AdminUserUpdate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    target_user = db.query(User).options(joinedload(User.role)).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if target_user.id == current_user.id and payload.is_active is False:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Administrators cannot deactivate themselves")

    changes = {}
    if payload.role_name is not None:
        new_role = db.query(Role).filter(Role.name == payload.role_name).first()
        if not new_role:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid role name")
        target_user.role_id = new_role.id
        changes["role"] = payload.role_name

    if payload.is_active is not None:
        target_user.is_active = payload.is_active
        changes["is_active"] = payload.is_active

    if payload.is_verified is not None:
        target_user.is_verified = payload.is_verified
        changes["is_verified"] = payload.is_verified

    record_audit_log(
        db=db,
        action="ADMIN_USER_UPDATED",
        entity_type="user",
        entity_id=str(target_user.id),
        actor_id=current_user.id,
        details=changes,
        request=request,
    )
    db.commit()
    return db.query(User).options(joinedload(User.role)).filter(User.id == target_user.id).first()
