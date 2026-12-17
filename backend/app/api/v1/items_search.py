from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_optional_current_user
from app.models import FoundItem, LostItem, User
from app.services.item_service import can_view_sensitive_item_fields, serialize_item_summary

router = APIRouter(prefix="/items", tags=["Browse & Search"])


@router.get("/browse")
def browse_items(
    q: Optional[str] = Query(default=None),
    item_type: str = Query(default="all", pattern="^(all|lost|found)$"),
    category_id: Optional[int] = Query(default=None),
    location: Optional[str] = Query(default=None),
    color: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort: str = Query(default="newest", pattern="^(newest|oldest)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=60),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    results = []

    if item_type in ("all", "lost"):
        lq = (
            db.query(LostItem)
            .options(joinedload(LostItem.category), joinedload(LostItem.user), joinedload(LostItem.images))
            .filter(LostItem.status != "removed")
        )
        if q:
            p = f"%{q.strip()}%"
            lq = lq.filter(
                (LostItem.item_name.ilike(p)) | (LostItem.description.ilike(p)) | (LostItem.brand.ilike(p))
            )
        if category_id:
            lq = lq.filter(LostItem.category_id == category_id)
        if location:
            lq = lq.filter(LostItem.location_name.ilike(f"%{location.strip()}%"))
        if color:
            lq = lq.filter(LostItem.color.ilike(f"%{color.strip()}%"))
        if date_from:
            lq = lq.filter(LostItem.date_lost >= date_from)
        if date_to:
            lq = lq.filter(LostItem.date_lost <= date_to)
        if status:
            lq = lq.filter(LostItem.status == status)

        for item in lq.all():
            results.append(serialize_item_summary(item, "lost", can_view_sensitive_item_fields(item, current_user)))

    if item_type in ("all", "found"):
        fq = (
            db.query(FoundItem)
            .options(joinedload(FoundItem.category), joinedload(FoundItem.user), joinedload(FoundItem.images))
            .filter(FoundItem.status != "removed")
        )
        if q:
            p = f"%{q.strip()}%"
            fq = fq.filter(
                (FoundItem.item_name.ilike(p)) | (FoundItem.description.ilike(p)) | (FoundItem.brand.ilike(p))
            )
        if category_id:
            fq = fq.filter(FoundItem.category_id == category_id)
        if location:
            fq = fq.filter(FoundItem.location_name.ilike(f"%{location.strip()}%"))
        if color:
            fq = fq.filter(FoundItem.color.ilike(f"%{color.strip()}%"))
        if date_from:
            fq = fq.filter(FoundItem.date_found >= date_from)
        if date_to:
            fq = fq.filter(FoundItem.date_found <= date_to)
        if status:
            fq = fq.filter(FoundItem.status == status)

        for item in fq.all():
            results.append(serialize_item_summary(item, "found", can_view_sensitive_item_fields(item, current_user)))

    results.sort(key=lambda x: x["created_at"], reverse=(sort == "newest"))
    total = len(results)
    start = (page - 1) * page_size
    paged = results[start : start + page_size]

    return {
        "items": paged,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max((total + page_size - 1) // page_size, 1),
    }
