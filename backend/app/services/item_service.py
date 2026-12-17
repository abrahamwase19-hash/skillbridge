from typing import Any, Dict, Optional
import uuid

from fastapi import HTTPException, Request, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.ai import extract_image_features
from app.models import Category, FoundItem, ItemImage, LostItem, User
from app.services.audit_service import record_audit_log
from app.services.match_service import run_matching_for_found_item, run_matching_for_lost_item
from app.services.storage_service import save_image_bytes, validate_and_read_image


def serialize_item_summary(item: Any, item_type: str, include_sensitive: bool = False) -> Dict[str, Any]:
    """Serialize LostItem or FoundItem while masking sensitive details for public views."""
    primary_image = next((img.image_url for img in item.images if img.is_primary), None)
    if not primary_image and item.images:
        primary_image = item.images[0].image_url

    data: Dict[str, Any] = {
        "id": str(item.id),
        "item_type": item_type,
        "user_id": str(item.user_id),
        "category": {
            "id": item.category.id,
            "name": item.category.name,
            "slug": item.category.slug,
            "icon": item.category.icon,
        } if item.category else None,
        "reporter": {
            "id": str(item.user.id),
            "full_name": item.user.full_name,
            "affiliation": item.user.affiliation,
        } if item.user else None,
        "item_name": item.item_name,
        "description": item.description,
        "color": item.color,
        "brand": item.brand,
        "location_name": item.location_name,
        "latitude": item.latitude,
        "longitude": item.longitude,
        "item_date": (item.date_lost if item_type == "lost" else item.date_found).isoformat(),
        "status": item.status,
        "primary_image_url": primary_image,
        "images": [
            {
                "id": str(img.id),
                "image_url": img.image_url,
                "is_primary": img.is_primary,
                "mime_type": img.mime_type,
            }
            for img in item.images
        ],
        "created_at": item.created_at.isoformat(),
        "updated_at": item.updated_at.isoformat(),
    }

    if item_type == "lost":
        data["date_lost"] = item.date_lost.isoformat()
        data["contact_preference"] = item.contact_preference
        if include_sensitive:
            data["distinctive_features"] = item.distinctive_features
    else:
        data["date_found"] = item.date_found.isoformat()
        data["holding_location"] = item.holding_location
        data["additional_info"] = item.additional_info
        if include_sensitive:
            data["sensitive_details"] = item.sensitive_details

    return data


def can_view_sensitive_item_fields(item: Any, current_user: Optional[User]) -> bool:
    if not current_user:
        return False
    role_name = current_user.role.name if current_user.role else "user"
    return item.user_id == current_user.id or role_name in ("admin", "moderator")


async def attach_item_image(
    db: Session,
    item: Any,
    item_type: str,
    file: UploadFile,
    is_primary: bool = False,
) -> ItemImage:
    raw_bytes, mime_type, ext = await validate_and_read_image(file)
    image_url, provider, storage_key = save_image_bytes(raw_bytes, ext, folder=f"{item_type}_items")
    features = extract_image_features(raw_bytes)

    if is_primary:
        for existing in item.images:
            existing.is_primary = False
    elif not item.images:
        is_primary = True

    image_row = ItemImage(
        lost_item_id=item.id if item_type == "lost" else None,
        found_item_id=item.id if item_type == "found" else None,
        image_url=image_url,
        storage_provider=provider,
        storage_key=storage_key,
        mime_type=mime_type,
        file_size_bytes=len(raw_bytes),
        is_primary=is_primary,
        feature_vector=features,
    )
    db.add(image_row)
    db.commit()
    db.refresh(image_row)

    # Re-run AI matching now that image features are attached
    if item_type == "lost":
        run_matching_for_lost_item(db, item.id)
    else:
        run_matching_for_found_item(db, item.id)

    return image_row


def verify_category_exists(db: Session, category_id: int) -> Category:
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid category_id")
    return category


def get_lost_item_or_404(db: Session, item_id: uuid.UUID) -> LostItem:
    item = (
        db.query(LostItem)
        .options(joinedload(LostItem.category), joinedload(LostItem.user), joinedload(LostItem.images))
        .filter(LostItem.id == item_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lost item not found")
    return item


def get_found_item_or_404(db: Session, item_id: uuid.UUID) -> FoundItem:
    item = (
        db.query(FoundItem)
        .options(joinedload(FoundItem.category), joinedload(FoundItem.user), joinedload(FoundItem.images))
        .filter(FoundItem.id == item_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Found item not found")
    return item


def ensure_owner_or_staff(item: Any, current_user: User) -> None:
    role_name = current_user.role.name if current_user.role else "user"
    if item.user_id != current_user.id and role_name not in ("admin", "moderator"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to modify this report")
