from datetime import date
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_optional_current_user
from app.models import FoundItem, User
from app.schemas import FoundItemCreate, FoundItemUpdate
from app.services.audit_service import record_audit_log
from app.services.item_service import (
    attach_item_image,
    can_view_sensitive_item_fields,
    ensure_owner_or_staff,
    get_found_item_or_404,
    serialize_item_summary,
    verify_category_exists,
)
from app.services.match_service import run_matching_for_found_item

router = APIRouter(prefix="/found-items", tags=["Found Items"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_found_item(
    request: Request,
    payload: FoundItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_category_exists(db, payload.category_id)
    item = FoundItem(
        user_id=current_user.id,
        category_id=payload.category_id,
        item_name=payload.item_name.strip(),
        description=payload.description.strip(),
        color=payload.color.strip(),
        brand=payload.brand.strip() if payload.brand else None,
        sensitive_details=payload.sensitive_details.strip() if payload.sensitive_details else None,
        location_name=payload.location_name.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        date_found=payload.date_found,
        holding_location=payload.holding_location.strip(),
        additional_info=payload.additional_info.strip() if payload.additional_info else None,
        status="open",
    )
    db.add(item)
    db.flush()
    record_audit_log(
        db=db,
        action="FOUND_ITEM_CREATED",
        entity_type="found_item",
        entity_id=str(item.id),
        actor_id=current_user.id,
        details={"item_name": item.item_name, "location": item.location_name},
        request=request,
    )
    db.commit()

    matches = run_matching_for_found_item(db, item.id, notify=True)
    item = get_found_item_or_404(db, item.id)
    result = serialize_item_summary(item, "found", include_sensitive=True)
    result["matches_found_count"] = len(matches)
    return result


@router.get("")
def list_found_items(
    q: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    location: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    mine: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(FoundItem).options(
        joinedload(FoundItem.category),
        joinedload(FoundItem.user),
        joinedload(FoundItem.images),
    )

    if mine:
        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required when filtering by mine=true",
            )
        query = query.filter(FoundItem.user_id == current_user.id)
    else:
        query = query.filter(FoundItem.status != "removed")

    if q:
        pattern = f"%{q.strip()}%"
        query = query.filter(
            (FoundItem.item_name.ilike(pattern))
            | (FoundItem.description.ilike(pattern))
            | (FoundItem.color.ilike(pattern))
        )
    if category_id:
        query = query.filter(FoundItem.category_id == category_id)
    if location:
        query = query.filter(FoundItem.location_name.ilike(f"%{location.strip()}%"))
    if date_from:
        query = query.filter(FoundItem.date_found >= date_from)
    if date_to:
        query = query.filter(FoundItem.date_found <= date_to)
    if status_filter:
        query = query.filter(FoundItem.status == status_filter)

    total = query.count()
    items = (
        query.order_by(FoundItem.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {
        "items": [
            serialize_item_summary(i, "found", include_sensitive=can_view_sensitive_item_fields(i, current_user))
            for i in items
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max((total + page_size - 1) // page_size, 1),
    }


@router.get("/{item_id}")
def get_found_item(
    item_id: uuid.UUID,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    item = get_found_item_or_404(db, item_id)
    include_sensitive = can_view_sensitive_item_fields(item, current_user)
    if item.status == "removed" and not include_sensitive:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Found item not found")
    return serialize_item_summary(item, "found", include_sensitive=include_sensitive)


@router.patch("/{item_id}")
def update_found_item(
    item_id: uuid.UUID,
    request: Request,
    payload: FoundItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_found_item_or_404(db, item_id)
    ensure_owner_or_staff(item, current_user)

    update_data = payload.model_dump(exclude_unset=True)
    if "category_id" in update_data:
        verify_category_exists(db, update_data["category_id"])
    for key, val in update_data.items():
        setattr(item, key, val.strip() if isinstance(val, str) else val)

    record_audit_log(
        db=db,
        action="FOUND_ITEM_UPDATED",
        entity_type="found_item",
        entity_id=str(item.id),
        actor_id=current_user.id,
        details={"fields": list(update_data.keys())},
        request=request,
    )
    db.commit()
    run_matching_for_found_item(db, item.id, notify=False)
    item = get_found_item_or_404(db, item.id)
    return serialize_item_summary(item, "found", include_sensitive=True)


@router.post("/{item_id}/images", status_code=status.HTTP_201_CREATED)
async def upload_found_item_image(
    item_id: uuid.UUID,
    file: UploadFile = File(...),
    is_primary: bool = Form(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_found_item_or_404(db, item_id)
    ensure_owner_or_staff(item, current_user)
    image_row = await attach_item_image(db, item, "found", file, is_primary=is_primary)
    return {
        "id": str(image_row.id),
        "image_url": image_row.image_url,
        "is_primary": image_row.is_primary,
        "mime_type": image_row.mime_type,
        "file_size_bytes": image_row.file_size_bytes,
    }


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_found_item(
    item_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_found_item_or_404(db, item_id)
    ensure_owner_or_staff(item, current_user)
    record_audit_log(
        db=db,
        action="FOUND_ITEM_DELETED",
        entity_type="found_item",
        entity_id=str(item.id),
        actor_id=current_user.id,
        request=request,
    )
    db.delete(item)
    db.commit()
