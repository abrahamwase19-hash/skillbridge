from fastapi import APIRouter

from app.api.v1 import (
    admin,
    auth,
    categories,
    claims,
    found_items,
    items_search,
    lost_items,
    matches,
    notifications,
    users,
    ws,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(categories.router)
api_router.include_router(lost_items.router)
api_router.include_router(found_items.router)
api_router.include_router(items_search.router)
api_router.include_router(matches.router)
api_router.include_router(claims.router)
api_router.include_router(notifications.router)
api_router.include_router(admin.router)
api_router.include_router(ws.router)
