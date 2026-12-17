from typing import Any, Dict, Optional
import uuid
from fastapi import Request
from sqlalchemy.orm import Session

from app.models import AuditLog


def record_audit_log(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    actor_id: Optional[uuid.UUID] = None,
    details: Optional[Dict[str, Any]] = None,
    request: Optional[Request] = None,
) -> AuditLog:
    """Persist an immutable audit log entry inside the current transaction."""
    ip_address = None
    if request and request.client:
        ip_address = request.client.host

    log = AuditLog(
        actor_id=actor_id,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details=details or {},
        ip_address=ip_address,
    )
    db.add(log)
    return log
