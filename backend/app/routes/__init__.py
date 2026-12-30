from fastapi import APIRouter

from app.routes import auth, notes, skills, trades, trading_systems

api_router = APIRouter()

ROUTERS = (
    auth.router,
    trading_systems.router,
    trades.router,
    skills.router,
    notes.router,
)

for router in ROUTERS:
    api_router.include_router(router)

__all__ = ["api_router"]
