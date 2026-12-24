from collections import defaultdict
import csv
from io import StringIO
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models import (
    AuditLog,
    Category,
    FoundItem,
    ItemMatch,
    LostItem,
    OwnershipClaim,
    RecoveredItem,
    User,
)
from app.schemas import ModerationAction
from app.services.audit_service import record_audit_log
from app.services.item_service import serialize_item_summary
from app.services.notification_service import create_notification

router = APIRouter(prefix="/admin", tags=["Admin & Moderation"])


@router.get("/stats")
def get_dashboard_stats(
    current_user: User = Depends(require_roles(["admin", "moderator"])),
    db: Session = Depends(get_db),
):
    total_users = db.query(User).count()
    total_lost = db.query(LostItem).filter(LostItem.status != "removed").count()
    total_found = db.query(FoundItem).filter(FoundItem.status != "removed").count()
    total_recovered = db.query(RecoveredItem).count()
    pending_claims = db.query(OwnershipClaim).filter(OwnershipClaim.status.in_(["pending", "under_review"])).count()
    total_matches = db.query(ItemMatch).count()

    # Category distribution chart data
    categories = db.query(Category).all()
    lost_by_cat = dict(
        db.query(LostItem.category_id, func.count(LostItem.id))
        .filter(LostItem.status != "removed")
        .group_by(LostItem.category_id)
        .all()
    )
    found_by_cat = dict(
        db.query(FoundItem.category_id, func.count(FoundItem.id))
        .filter(FoundItem.status != "removed")
        .group_by(FoundItem.category_id)
        .all()
    )
    category_stats = [
        {
            "category_id": c.id,
            "name": c.name,
            "lost_count": lost_by_cat.get(c.id, 0),
            "found_count": found_by_cat.get(c.id, 0),
        }
        for c in categories
    ]

    # Monthly statistics aggregated in Python for cross-DB (Postgres & SQLite) compatibility
    monthly_map = defaultdict(lambda: {"month": "", "lost": 0, "found": 0, "recovered": 0})
    for (created_at,) in db.query(LostItem.created_at).filter(LostItem.status != "removed").all():
        key = created_at.strftime("%Y-%m")
        monthly_map[key]["month"] = key
        monthly_map[key]["lost"] += 1
    for (created_at,) in db.query(FoundItem.created_at).filter(FoundItem.status != "removed").all():
        key = created_at.strftime("%Y-%m")
        monthly_map[key]["month"] = key
        monthly_map[key]["found"] += 1
    for (recovered_at,) in db.query(RecoveredItem.recovered_at).all():
        key = recovered_at.strftime("%Y-%m")
        monthly_map[key]["month"] = key
        monthly_map[key]["recovered"] += 1

    monthly_stats = [monthly_map[k] for k in sorted(monthly_map.keys())]

    return {
        "kpis": {
            "total_users": total_users,
            "total_lost_items": total_lost,
            "total_found_items": total_found,
            "successful_recoveries": total_recovered,
            "pending_claims": pending_claims,
            "ai_possible_matches": total_matches,
        },
        "category_stats": category_stats,
        "monthly_stats": monthly_stats,
    }


@router.get("/reports")
def list_all_reports_for_moderation(
    item_type: str = Query(default="all", pattern="^(all|lost|found)$"),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: User = Depends(require_roles(["admin", "moderator"])),
    db: Session = Depends(get_db),
):
    reports = []
    if item_type in ("all", "lost"):
        lq = db.query(LostItem).options(joinedload(LostItem.category), joinedload(LostItem.user), joinedload(LostItem.images))
        if status_filter:
            lq = lq.filter(LostItem.status == status_filter)
        for item in lq.all():
            entry = serialize_item_summary(item, "lost", include_sensitive=True)
            entry["moderation_note"] = item.moderation_note
            reports.append(entry)

    if item_type in ("all", "found"):
        fq = db.query(FoundItem).options(joinedload(FoundItem.category), joinedload(FoundItem.user), joinedload(FoundItem.images))
        if status_filter:
            fq = fq.filter(FoundItem.status == status_filter)
        for item in fq.all():
            entry = serialize_item_summary(item, "found", include_sensitive=True)
            entry["moderation_note"] = item.moderation_note
            reports.append(entry)

    reports.sort(key=lambda r: r["created_at"], reverse=True)
    return reports


@router.patch("/reports/{item_type}/{item_id}/moderate")
def moderate_report(
    item_type: str,
    item_id: uuid.UUID,
    request: Request,
    payload: ModerationAction,
    current_user: User = Depends(require_roles(["admin", "moderator"])),
    db: Session = Depends(get_db),
):
    if item_type not in ("lost", "found"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="item_type must be 'lost' or 'found'")

    model = LostItem if item_type == "lost" else FoundItem
    item = db.query(model).filter(model.id == item_id).first()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    if payload.status == "removed" and current_user.role.name != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only administrators can remove reports")

    item.status = payload.status
    item.moderation_note = payload.moderation_note

    create_notification(
        db=db,
        user_id=item.user_id,
        notif_type="moderation",
        title=f"Report Status Updated: {payload.status.title()}",
        message=(
            f"Your {item_type} item report '{item.item_name}' status was set to '{payload.status}'. "
            + (f"Reason: {payload.moderation_note}" if payload.moderation_note else "")
        ),
        reference_type=f"{item_type}_item",
        reference_id=item.id,
    )
    record_audit_log(
        db=db,
        action=f"REPORT_{payload.status.upper()}",
        entity_type=f"{item_type}_item",
        entity_id=str(item.id),
        actor_id=current_user.id,
        details={"note": payload.moderation_note},
        request=request,
    )
    db.commit()
    return {"id": str(item.id), "item_type": item_type, "status": item.status, "moderation_note": item.moderation_note}


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    logs = (
        db.query(AuditLog)
        .options(joinedload(AuditLog.actor))
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": str(log.id),
            "actor_id": str(log.actor_id) if log.actor_id else None,
            "actor_email": log.actor.email if log.actor else None,
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "details": log.details,
            "ip_address": log.ip_address,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ]


def _csv_safe(value: object) -> str:
    """Neutralize spreadsheet formula-injection prefixes in CSV exports."""
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


@router.get("/reports/export")
def export_reports_csv(
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Type", "ID", "Item Name", "Category", "Color", "Location", "Item Date", "Status", "Reporter"])

    for item in db.query(LostItem).options(joinedload(LostItem.category), joinedload(LostItem.user)).all():
        writer.writerow([
            "lost",
            str(item.id),
            _csv_safe(item.item_name),
            _csv_safe(item.category.name if item.category else ""),
            _csv_safe(item.color),
            _csv_safe(item.location_name),
            item.date_lost.isoformat(),
            _csv_safe(item.status),
            _csv_safe(item.user.email if item.user else ""),
        ])

    for item in db.query(FoundItem).options(joinedload(FoundItem.category), joinedload(FoundItem.user)).all():
        writer.writerow([
            "found",
            str(item.id),
            _csv_safe(item.item_name),
            _csv_safe(item.category.name if item.category else ""),
            _csv_safe(item.color),
            _csv_safe(item.location_name),
            item.date_found.isoformat(),
            _csv_safe(item.status),
            _csv_safe(item.user.email if item.user else ""),
        ])

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=findback_reports_export.csv"},
    )
