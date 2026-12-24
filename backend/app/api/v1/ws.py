import asyncio
import json
from typing import Optional
import uuid
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect, status

from app.core.database import SessionLocal
from app.core.security import decode_token
from app.models import User
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["WebSockets"])


@router.websocket("/ws/notifications")
async def notifications_websocket(websocket: WebSocket, token: Optional[str] = Query(default=None)):
    accepted = False
    auth_token = token

    if not auth_token:
        await websocket.accept()
        accepted = True
        try:
            raw_auth = await asyncio.wait_for(websocket.receive_text(), timeout=5.0)
            auth_payload = json.loads(raw_auth)
            if isinstance(auth_payload, dict) and auth_payload.get("type") == "auth":
                auth_token = auth_payload.get("token")
        except (asyncio.TimeoutError, WebSocketDisconnect, json.JSONDecodeError):
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

    payload = decode_token(auth_token) if auth_token else None
    if not payload or payload.get("type") != "access":
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    try:
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
        if not user:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
    finally:
        db.close()

    await ws_manager.connect(user_id, websocket, already_accepted=accepted)
    try:
        await websocket.send_json({"event": "connected", "user_id": str(user_id)})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"event": "pong"})
    except WebSocketDisconnect:
        ws_manager.disconnect(user_id, websocket)
    except Exception:
        ws_manager.disconnect(user_id, websocket)
