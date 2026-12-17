from typing import Optional
import uuid

from sqlalchemy.orm import Session

from app.models import Notification
from app.services.ws_manager import ws_manager


def create_notification(
    db: Session,
    user_id: uuid.UUID,
    notif_type: str,
    title: str,
    message: str,
    reference_type: Optional[str] = None,
    reference_id: Optional[uuid.UUID] = None,
    commit: bool = False,
) -> Notification:
    """Persist a notification in PostgreSQL and push it in real time via WebSocket."""
    notif = Notification(
        user_id=user_id,
        type=notif_type,
        title=title,
        message=message,
        reference_type=reference_type,
        reference_id=reference_id,
        is_read=False,
    )
    db.add(notif)
    db.flush()

    if commit:
        db.commit()
        db.refresh(notif)

    ws_manager.send_personal_message_sync(
        user_id,
        {
            "event": "notification",
            "data": {
                "id": str(notif.id),
                "type": notif.type,
                "title": notif.title,
                "message": notif.message,
                "reference_type": notif.reference_type,
                "reference_id": str(notif.reference_id) if notif.reference_id else None,
                "is_read": notif.is_read,
                "created_at": notif.created_at.isoformat(),
            },
        },
    )
    return notif
