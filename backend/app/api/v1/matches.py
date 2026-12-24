from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session, joinedload

from app.ai import (
    compute_classification_metrics,
    get_benchmark_sample_pairs,
    get_match_weights,
    set_match_weights,
)
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import FoundItem, ItemMatch, LostItem, User
from app.schemas import MatchWeights
from app.services.audit_service import record_audit_log
from app.services.item_service import can_view_sensitive_item_fields, serialize_item_summary
from app.services.match_service import recompute_all_matches

router = APIRouter(prefix="/matches", tags=["AI Matching"])


def _serialize_match(match: ItemMatch, current_user: User) -> dict:
    lost_sensitive = can_view_sensitive_item_fields(match.lost_item, current_user) if match.lost_item else False
    found_sensitive = can_view_sensitive_item_fields(match.found_item, current_user) if match.found_item else False
    return {
        "id": str(match.id),
        "lost_item_id": str(match.lost_item_id),
        "found_item_id": str(match.found_item_id),
        "match_percentage": float(match.match_percentage),
        "text_score": float(match.text_score),
        "category_score": float(match.category_score),
        "color_score": float(match.color_score),
        "image_score": float(match.image_score),
        "location_score": float(match.location_score),
        "date_score": float(match.date_score),
        "explanation": match.explanation,
        "status": match.status,
        "created_at": match.created_at.isoformat(),
        "lost_item": serialize_item_summary(match.lost_item, "lost", include_sensitive=lost_sensitive)
        if match.lost_item
        else None,
        "found_item": serialize_item_summary(match.found_item, "found", include_sensitive=found_sensitive)
        if match.found_item
        else None,
    }


@router.get("")
def list_matches(
    mine: bool = Query(default=True),
    lost_item_id: Optional[uuid.UUID] = Query(default=None),
    found_item_id: Optional[uuid.UUID] = Query(default=None),
    min_score: float = Query(default=0.0, ge=0, le=100),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(ItemMatch)
        .options(
            joinedload(ItemMatch.lost_item).joinedload(LostItem.category),
            joinedload(ItemMatch.lost_item).joinedload(LostItem.user),
            joinedload(ItemMatch.lost_item).joinedload(LostItem.images),
            joinedload(ItemMatch.found_item).joinedload(FoundItem.category),
            joinedload(ItemMatch.found_item).joinedload(FoundItem.user),
            joinedload(ItemMatch.found_item).joinedload(FoundItem.images),
        )
        .filter(ItemMatch.match_percentage >= min_score)
    )

    role_name = current_user.role.name if current_user.role else "user"
    if mine or role_name == "user":
        query = query.join(LostItem, ItemMatch.lost_item_id == LostItem.id).join(
            FoundItem, ItemMatch.found_item_id == FoundItem.id
        ).filter((LostItem.user_id == current_user.id) | (FoundItem.user_id == current_user.id))

    if lost_item_id:
        query = query.filter(ItemMatch.lost_item_id == lost_item_id)
    if found_item_id:
        query = query.filter(ItemMatch.found_item_id == found_item_id)
    if status_filter:
        query = query.filter(ItemMatch.status == status_filter)

    matches = query.order_by(ItemMatch.match_percentage.desc()).all()
    return [_serialize_match(m, current_user) for m in matches]


@router.get("/weights")
def get_weights(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_match_weights(db=db)


@router.put("/weights")
def update_weights(
    request: Request,
    payload: MatchWeights,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    updated = set_match_weights(payload.model_dump(), db=db)
    record_audit_log(
        db=db,
        action="AI_WEIGHTS_UPDATED",
        entity_type="ai_config",
        actor_id=current_user.id,
        details=updated,
        request=request,
    )
    db.commit()
    return updated


@router.post("/recompute")
def recompute_matches(
    request: Request,
    current_user: User = Depends(require_roles(["admin", "moderator"])),
    db: Session = Depends(get_db),
):
    total_matches = recompute_all_matches(db)
    record_audit_log(
        db=db,
        action="AI_MATCHES_RECOMPUTED",
        entity_type="item_match",
        actor_id=current_user.id,
        details={"matches_above_threshold": total_matches},
        request=request,
    )
    db.commit()
    return {"matches_evaluated_above_threshold": total_matches}


@router.get("/evaluate")
def evaluate_ai_performance(
    threshold: float = Query(default=45.0, ge=0, le=100),
    current_user: User = Depends(require_roles(["admin", "moderator"])),
    db: Session = Depends(get_db),
):
    pairs = get_benchmark_sample_pairs()
    weights = get_match_weights(db=db)
    metrics = compute_classification_metrics(pairs, threshold=threshold, weights=weights)
    metrics["weights"] = weights
    return metrics


@router.patch("/{match_id}/status")
def update_match_status(
    match_id: uuid.UUID,
    request: Request,
    new_status: str = Query(..., pattern="^(pending|reviewed|dismissed)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    match = (
        db.query(ItemMatch)
        .options(joinedload(ItemMatch.lost_item), joinedload(ItemMatch.found_item))
        .filter(ItemMatch.id == match_id)
        .first()
    )
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")

    role_name = current_user.role.name if current_user.role else "user"
    is_participant = (match.lost_item and match.lost_item.user_id == current_user.id) or (
        match.found_item and match.found_item.user_id == current_user.id
    )
    if not is_participant and role_name not in ("admin", "moderator"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to update this match")

    match.status = new_status
    match.reviewed_by = current_user.id
    record_audit_log(
        db=db,
        action="MATCH_STATUS_UPDATED",
        entity_type="item_match",
        entity_id=str(match.id),
        actor_id=current_user.id,
        details={"status": new_status},
        request=request,
    )
    db.commit()
    return {"id": str(match.id), "status": match.status}
