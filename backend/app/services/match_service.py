from pathlib import Path
from typing import List, Optional
import uuid

from sqlalchemy.orm import Session, joinedload

from app.ai import ItemSnapshot, evaluate_item_pair, get_match_weights
from app.core.config import settings
from app.models import FoundItem, ItemMatch, LostItem
from app.services.notification_service import create_notification

ACTIVE_MATCH_STATUSES = ("open", "matched")


def _local_image_path(storage_provider: str, storage_key: Optional[str]) -> Optional[str]:
    if storage_provider != "local" or not storage_key:
        return None
    candidate = Path(settings.LOCAL_UPLOAD_DIR) / storage_key
    return str(candidate) if candidate.is_file() else None


def _build_lost_snapshot(item: LostItem) -> ItemSnapshot:
    primary_img = next((img for img in item.images if img.is_primary), item.images[0] if item.images else None)
    return ItemSnapshot(
        item_name=item.item_name,
        description=item.description,
        category_id=item.category_id,
        category_name=item.category.name if item.category else "Unknown",
        color=item.color,
        brand=item.brand,
        parent_category_id=item.category.parent_id if item.category else None,
        location_name=item.location_name,
        latitude=item.latitude,
        longitude=item.longitude,
        item_date=item.date_lost,
        image_features=primary_img.feature_vector if primary_img else None,
        local_image_path=_local_image_path(primary_img.storage_provider, primary_img.storage_key) if primary_img else None,
    )


def _build_found_snapshot(item: FoundItem) -> ItemSnapshot:
    primary_img = next((img for img in item.images if img.is_primary), item.images[0] if item.images else None)
    return ItemSnapshot(
        item_name=item.item_name,
        description=item.description,
        category_id=item.category_id,
        category_name=item.category.name if item.category else "Unknown",
        color=item.color,
        brand=item.brand,
        parent_category_id=item.category.parent_id if item.category else None,
        location_name=item.location_name,
        latitude=item.latitude,
        longitude=item.longitude,
        item_date=item.date_found,
        image_features=primary_img.feature_vector if primary_img else None,
        local_image_path=_local_image_path(primary_img.storage_provider, primary_img.storage_key) if primary_img else None,
    )


def _upsert_match(
    db: Session,
    lost_item: LostItem,
    found_item: FoundItem,
    scores: dict,
    notify: bool = True,
) -> Optional[ItemMatch]:
    if scores["match_percentage"] < settings.AI_MATCH_THRESHOLD_PERCENT:
        return None

    existing = (
        db.query(ItemMatch)
        .filter(
            ItemMatch.lost_item_id == lost_item.id,
            ItemMatch.found_item_id == found_item.id,
        )
        .first()
    )
    is_new = existing is None
    if existing:
        existing.match_percentage = scores["match_percentage"]
        existing.text_score = scores["text_score"]
        existing.category_score = scores["category_score"]
        existing.color_score = scores["color_score"]
        existing.image_score = scores["image_score"]
        existing.location_score = scores["location_score"]
        existing.date_score = scores["date_score"]
        existing.explanation = scores["explanation"]
        match_obj = existing
    else:
        match_obj = ItemMatch(
            lost_item_id=lost_item.id,
            found_item_id=found_item.id,
            match_percentage=scores["match_percentage"],
            text_score=scores["text_score"],
            category_score=scores["category_score"],
            color_score=scores["color_score"],
            image_score=scores["image_score"],
            location_score=scores["location_score"],
            date_score=scores["date_score"],
            explanation=scores["explanation"],
            status="pending",
        )
        db.add(match_obj)
        db.flush()

    if lost_item.status == "open":
        lost_item.status = "matched"
    if found_item.status == "open":
        found_item.status = "matched"

    if is_new and notify:
        create_notification(
            db=db,
            user_id=lost_item.user_id,
            notif_type="match_found",
            title="Possible Match Found!",
            message=(
                f"AI detected a {scores['match_percentage']}% match between your lost '{lost_item.item_name}' "
                f"and found item '{found_item.item_name}'."
            ),
            reference_type="item_match",
            reference_id=match_obj.id,
        )
        if found_item.user_id != lost_item.user_id:
            create_notification(
                db=db,
                user_id=found_item.user_id,
                notif_type="match_found",
                title="Possible Match for Your Found Report",
                message=(
                    f"AI detected a {scores['match_percentage']}% match for '{found_item.item_name}' "
                    f"with a reported lost item."
                ),
                reference_type="item_match",
                reference_id=match_obj.id,
            )

    return match_obj


def run_matching_for_lost_item(db: Session, lost_item_id: uuid.UUID, notify: bool = True) -> List[ItemMatch]:
    lost_item = (
        db.query(LostItem)
        .options(joinedload(LostItem.category), joinedload(LostItem.images))
        .filter(LostItem.id == lost_item_id)
        .first()
    )
    if not lost_item or lost_item.status not in ACTIVE_MATCH_STATUSES:
        return []

    found_candidates = (
        db.query(FoundItem)
        .options(joinedload(FoundItem.category), joinedload(FoundItem.images))
        .filter(FoundItem.status.in_(ACTIVE_MATCH_STATUSES))
        .all()
    )

    weights = get_match_weights(db=db)
    lost_snap = _build_lost_snapshot(lost_item)
    created_matches: List[ItemMatch] = []

    for found_item in found_candidates:
        found_snap = _build_found_snapshot(found_item)
        scores = evaluate_item_pair(lost_snap, found_snap, weights=weights)
        match_obj = _upsert_match(db, lost_item, found_item, scores, notify=notify)
        if match_obj:
            created_matches.append(match_obj)

    db.commit()
    return created_matches


def run_matching_for_found_item(db: Session, found_item_id: uuid.UUID, notify: bool = True) -> List[ItemMatch]:
    found_item = (
        db.query(FoundItem)
        .options(joinedload(FoundItem.category), joinedload(FoundItem.images))
        .filter(FoundItem.id == found_item_id)
        .first()
    )
    if not found_item or found_item.status not in ACTIVE_MATCH_STATUSES:
        return []

    lost_candidates = (
        db.query(LostItem)
        .options(joinedload(LostItem.category), joinedload(LostItem.images))
        .filter(LostItem.status.in_(ACTIVE_MATCH_STATUSES))
        .all()
    )

    weights = get_match_weights(db=db)
    found_snap = _build_found_snapshot(found_item)
    created_matches: List[ItemMatch] = []

    for lost_item in lost_candidates:
        lost_snap = _build_lost_snapshot(lost_item)
        scores = evaluate_item_pair(lost_snap, found_snap, weights=weights)
        match_obj = _upsert_match(db, lost_item, found_item, scores, notify=notify)
        if match_obj:
            created_matches.append(match_obj)

    db.commit()
    return created_matches


def recompute_all_matches(db: Session) -> int:
    """Re-evaluate all active lost & found item pairs using current weights."""
    lost_items = (
        db.query(LostItem)
        .options(joinedload(LostItem.category), joinedload(LostItem.images))
        .filter(LostItem.status.in_(ACTIVE_MATCH_STATUSES))
        .all()
    )
    found_items = (
        db.query(FoundItem)
        .options(joinedload(FoundItem.category), joinedload(FoundItem.images))
        .filter(FoundItem.status.in_(ACTIVE_MATCH_STATUSES))
        .all()
    )
    weights = get_match_weights(db=db)
    count = 0
    for lost_item in lost_items:
        lost_snap = _build_lost_snapshot(lost_item)
        for found_item in found_items:
            found_snap = _build_found_snapshot(found_item)
            scores = evaluate_item_pair(lost_snap, found_snap, weights=weights)
            if _upsert_match(db, lost_item, found_item, scores, notify=False):
                count += 1
    db.commit()
    return count
