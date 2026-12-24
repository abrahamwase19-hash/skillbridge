from datetime import datetime, timezone
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_roles
from app.models import FoundItem, ItemMatch, LostItem, OwnershipClaim, RecoveredItem, User
from app.schemas import OwnershipClaimCreate, OwnershipClaimReview
from app.services.audit_service import record_audit_log
from app.services.notification_service import create_notification
from app.services.storage_service import save_image_bytes, validate_and_read_image

router = APIRouter(prefix="/claims", tags=["Ownership Claims"])


def _serialize_claim(claim: OwnershipClaim, include_contact: bool = False) -> dict:
    data = {
        "id": str(claim.id),
        "found_item_id": str(claim.found_item_id),
        "lost_item_id": str(claim.lost_item_id) if claim.lost_item_id else None,
        "match_id": str(claim.match_id) if claim.match_id else None,
        "claimant_id": str(claim.claimant_id),
        "claimant_name": claim.claimant.full_name if claim.claimant else None,
        "claimant_email": claim.claimant.email if (claim.claimant and include_contact) else None,
        "found_item_name": claim.found_item.item_name if claim.found_item else None,
        "found_item_location": claim.found_item.location_name if claim.found_item else None,
        "found_item_holding": claim.found_item.holding_location if claim.found_item else None,
        "finder_contact_hint": (
            f"{claim.found_item.user.full_name} ({claim.found_item.user.email})"
            if (claim.status == "approved" and claim.found_item and claim.found_item.user)
            else None
        ),
        "proof_description": claim.proof_description,
        "serial_or_identifier": claim.serial_or_identifier,
        "proof_attachment_url": claim.proof_attachment_url,
        "status": claim.status,
        "reviewed_by": str(claim.reviewed_by) if claim.reviewed_by else None,
        "review_notes": claim.review_notes,
        "reviewed_at": claim.reviewed_at.isoformat() if claim.reviewed_at else None,
        "created_at": claim.created_at.isoformat(),
    }
    return data


@router.post("", status_code=status.HTTP_201_CREATED)
def submit_claim(
    request: Request,
    payload: OwnershipClaimCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    found_item = db.query(FoundItem).filter(FoundItem.id == payload.found_item_id).first()
    if not found_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Found item not found")
    if found_item.status in ("recovered", "removed", "closed"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This item is no longer available for claims")
    if found_item.user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot submit an ownership claim on an item you reported as found")

    duplicate = (
        db.query(OwnershipClaim)
        .filter(
            OwnershipClaim.found_item_id == payload.found_item_id,
            OwnershipClaim.claimant_id == current_user.id,
            OwnershipClaim.status.in_(["pending", "under_review"]),
        )
        .first()
    )
    if duplicate:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You already have an active claim for this item")

    if payload.lost_item_id:
        lost_item = db.query(LostItem).filter(LostItem.id == payload.lost_item_id).first()
        if not lost_item:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lost item not found")
        role_name = current_user.role.name if current_user.role else "user"
        if lost_item.user_id != current_user.id and role_name not in ("admin", "moderator"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to link this lost item")

    match = None
    if payload.match_id:
        match = (
            db.query(ItemMatch)
            .options(joinedload(ItemMatch.lost_item))
            .filter(ItemMatch.id == payload.match_id)
            .first()
        )
        if not match:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found")
        if match.found_item_id != payload.found_item_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Match does not reference this found item")
        role_name = current_user.role.name if current_user.role else "user"
        if (not match.lost_item or match.lost_item.user_id != current_user.id) and role_name not in ("admin", "moderator"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to claim via this match")

    claim = OwnershipClaim(
        found_item_id=payload.found_item_id,
        lost_item_id=payload.lost_item_id,
        match_id=payload.match_id,
        claimant_id=current_user.id,
        proof_description=payload.proof_description.strip(),
        serial_or_identifier=payload.serial_or_identifier.strip() if payload.serial_or_identifier else None,
        status="pending",
    )
    db.add(claim)
    db.flush()

    if match:
        match.status = "claimed"

    create_notification(
        db=db,
        user_id=found_item.user_id,
        notif_type="claim_submitted",
        title="New Ownership Claim Submitted",
        message=f"Someone submitted an ownership claim for your found report '{found_item.item_name}'. A moderator will review the evidence.",
        reference_type="ownership_claim",
        reference_id=claim.id,
    )
    record_audit_log(
        db=db,
        action="CLAIM_SUBMITTED",
        entity_type="ownership_claim",
        entity_id=str(claim.id),
        actor_id=current_user.id,
        details={"found_item_id": str(found_item.id)},
        request=request,
    )
    db.commit()

    claim = (
        db.query(OwnershipClaim)
        .options(
            joinedload(OwnershipClaim.claimant),
            joinedload(OwnershipClaim.found_item).joinedload(FoundItem.user),
        )
        .filter(OwnershipClaim.id == claim.id)
        .first()
    )
    return _serialize_claim(claim, include_contact=True)


@router.post("/{claim_id}/proof-image")
async def upload_claim_proof_image(
    claim_id: uuid.UUID,
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    claim = db.query(OwnershipClaim).filter(OwnershipClaim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Claim not found")
    if claim.claimant_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    if claim.status not in ("pending", "under_review"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot modify proof attachment for a finalized or withdrawn claim",
        )

    raw_bytes, _, ext = await validate_and_read_image(file)
    image_url, _, _ = save_image_bytes(raw_bytes, ext, folder="claim_proofs")
    claim.proof_attachment_url = image_url
    record_audit_log(
        db=db,
        action="CLAIM_PROOF_UPLOADED",
        entity_type="ownership_claim",
        entity_id=str(claim.id),
        actor_id=current_user.id,
        request=request,
    )
    db.commit()
    return {"proof_attachment_url": image_url}


@router.get("")
def list_claims(
    mine: bool = Query(default=True),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    role_name = current_user.role.name if current_user.role else "user"
    query = db.query(OwnershipClaim).options(
        joinedload(OwnershipClaim.claimant),
        joinedload(OwnershipClaim.found_item).joinedload(FoundItem.user),
    )

    if mine or role_name == "user":
        query = query.filter(OwnershipClaim.claimant_id == current_user.id)

    if status_filter:
        query = query.filter(OwnershipClaim.status == status_filter)

    claims = query.order_by(OwnershipClaim.created_at.desc()).all()
    include_contact = role_name in ("admin", "moderator")
    return [_serialize_claim(c, include_contact=include_contact or (c.claimant_id == current_user.id)) for c in claims]


@router.get("/{claim_id}")
def get_claim(
    claim_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    claim = (
        db.query(OwnershipClaim)
        .options(
            joinedload(OwnershipClaim.claimant),
            joinedload(OwnershipClaim.found_item).joinedload(FoundItem.user),
        )
        .filter(OwnershipClaim.id == claim_id)
        .first()
    )
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Claim not found")

    role_name = current_user.role.name if current_user.role else "user"
    if claim.claimant_id != current_user.id and role_name not in ("admin", "moderator"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this claim")

    return _serialize_claim(claim, include_contact=True)


@router.post("/{claim_id}/review")
def review_claim(
    claim_id: uuid.UUID,
    request: Request,
    payload: OwnershipClaimReview,
    current_user: User = Depends(require_roles(["admin", "moderator"])),
    db: Session = Depends(get_db),
):
    claim = (
        db.query(OwnershipClaim)
        .options(
            joinedload(OwnershipClaim.claimant),
            joinedload(OwnershipClaim.found_item).joinedload(FoundItem.user),
        )
        .filter(OwnershipClaim.id == claim_id)
        .first()
    )
    if not claim:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Claim not found")
    if claim.status in ("approved", "rejected"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This claim has already been finalized")

    claim.status = payload.decision
    claim.reviewed_by = current_user.id
    claim.review_notes = payload.review_notes
    claim.reviewed_at = datetime.now(timezone.utc)

    found_item = claim.found_item

    if payload.decision == "approved":
        found_item.status = "recovered"
        if claim.lost_item_id:
            lost_item = db.query(LostItem).filter(LostItem.id == claim.lost_item_id).first()
            if lost_item:
                lost_item.status = "recovered"

        # Reject any other pending claims on the same found item
        other_claims = (
            db.query(OwnershipClaim)
            .filter(
                OwnershipClaim.found_item_id == found_item.id,
                OwnershipClaim.id != claim.id,
                OwnershipClaim.status.in_(["pending", "under_review"]),
            )
            .all()
        )
        for other in other_claims:
            other.status = "rejected"
            other.reviewed_by = current_user.id
            other.review_notes = "Another ownership claim for this item was verified and approved."
            other.reviewed_at = datetime.now(timezone.utc)
            create_notification(
                db=db,
                user_id=other.claimant_id,
                notif_type="claim_update",
                title="Ownership Claim Update",
                message=f"Your claim for '{found_item.item_name}' was not approved because another claim was verified.",
                reference_type="ownership_claim",
                reference_id=other.id,
            )

        existing_recovery = db.query(RecoveredItem).filter(RecoveredItem.found_item_id == found_item.id).first()
        if not existing_recovery:
            recovery = RecoveredItem(
                lost_item_id=claim.lost_item_id,
                found_item_id=found_item.id,
                claim_id=claim.id,
                owner_id=claim.claimant_id,
                finder_id=found_item.user_id,
                verified_by=current_user.id,
                handover_location=payload.handover_location or found_item.holding_location,
                handover_notes=payload.handover_notes or payload.review_notes,
            )
            db.add(recovery)

        create_notification(
            db=db,
            user_id=claim.claimant_id,
            notif_type="item_recovered",
            title="Ownership Claim Approved!",
            message=(
                f"Your ownership claim for '{found_item.item_name}' has been approved. "
                f"Collection location: {payload.handover_location or found_item.holding_location}."
            ),
            reference_type="ownership_claim",
            reference_id=claim.id,
        )
        create_notification(
            db=db,
            user_id=found_item.user_id,
            notif_type="item_recovered",
            title="Found Item Recovered",
            message=f"The found item '{found_item.item_name}' has been verified and matched to its owner.",
            reference_type="found_item",
            reference_id=found_item.id,
        )
    else:
        create_notification(
            db=db,
            user_id=claim.claimant_id,
            notif_type="claim_update",
            title=f"Claim Status: {payload.decision.replace('_', ' ').title()}",
            message=(
                f"Your ownership claim for '{found_item.item_name}' was updated to '{payload.decision}'. "
                + (f"Note: {payload.review_notes}" if payload.review_notes else "")
            ),
            reference_type="ownership_claim",
            reference_id=claim.id,
        )

    record_audit_log(
        db=db,
        action=f"CLAIM_{payload.decision.upper()}",
        entity_type="ownership_claim",
        entity_id=str(claim.id),
        actor_id=current_user.id,
        details={"found_item_id": str(found_item.id), "review_notes": payload.review_notes},
        request=request,
    )
    db.commit()
    db.refresh(claim)
    return _serialize_claim(claim, include_contact=True)
