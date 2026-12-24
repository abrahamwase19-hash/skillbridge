import asyncio
from collections import defaultdict
from typing import Any, Dict, List, Optional
import uuid

from fastapi import WebSocket


class WebSocketManager:
    """Manages active WebSocket connections keyed by user UUID."""

    def __init__(self) -> None:
        self._connections: Dict[str, List[WebSocket]] = defaultdict(list)
        self._loop: Optional[asyncio.AbstractEventLoop] = None

    def set_event_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    async def connect(self, user_id: uuid.UUID, websocket: WebSocket, already_accepted: bool = False) -> None:
        if not already_accepted:
            await websocket.accept()
        self._connections[str(user_id)].append(websocket)

    def disconnect(self, user_id: uuid.UUID, websocket: WebSocket) -> None:
        key = str(user_id)
        if key in self._connections and websocket in self._connections[key]:
            self._connections[key].remove(websocket)
            if not self._connections[key]:
                del self._connections[key]

    async def send_personal_message(self, user_id: uuid.UUID, payload: Dict[str, Any]) -> None:
        key = str(user_id)
        sockets = list(self._connections.get(key, []))
        for ws in sockets:
            try:
                await ws.send_json(payload)
            except Exception:
                self.disconnect(user_id, ws)

    def send_personal_message_sync(self, user_id: uuid.UUID, payload: Dict[str, Any]) -> None:
        """Thread-safe dispatch from synchronous service calls."""
        if not self._loop or not self._loop.is_running():
            return
        if str(user_id) not in self._connections:
            return
        asyncio.run_coroutine_threadsafe(
            self.send_personal_message(user_id, payload),
            self._loop,
        )


ws_manager = WebSocketManager()
