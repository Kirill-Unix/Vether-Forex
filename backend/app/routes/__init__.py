from fastapi import APIRouter
from app.routes import auth, trading_systems, trades, skills, notes

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(trading_systems.router)
api_router.include_router(trades.router)
api_router.include_router(skills.router)
api_router.include_router(notes.router)

__all__ = ["api_router"]
