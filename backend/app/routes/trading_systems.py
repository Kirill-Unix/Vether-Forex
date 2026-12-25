from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.trading_system import TradingSystem
from app.models.user import User
from app.schemas.trading_system import (
    TradingSystemCreate,
    TradingSystemResponse,
    TradingSystemUpdate,
)
from app.utils.auth import get_current_user
from app.utils.crud import apply_partial_update, get_owned_or_404

router = APIRouter(prefix="/trading-systems", tags=["Trading Systems"])


@router.post("/", response_model=TradingSystemResponse)
async def create_trading_system(
    trading_system: TradingSystemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_system = TradingSystem(**trading_system.model_dump(), user_id=current_user.id)
    db.add(db_system)
    db.commit()
    db.refresh(db_system)
    return db_system


@router.get("/", response_model=List[TradingSystemResponse])
async def get_trading_systems(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(TradingSystem)
        .filter(TradingSystem.user_id == current_user.id)
        .all()
    )


@router.get("/{system_id}", response_model=TradingSystemResponse)
async def get_trading_system(
    system_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_or_404(
        db, TradingSystem, system_id, current_user.id, "Trading system not found"
    )


@router.put("/{system_id}", response_model=TradingSystemResponse)
async def update_trading_system(
    system_id: int,
    trading_system: TradingSystemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    system = get_owned_or_404(
        db, TradingSystem, system_id, current_user.id, "Trading system not found"
    )
    apply_partial_update(system, trading_system.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(system)
    return system


@router.delete("/{system_id}")
async def delete_trading_system(
    system_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    system = get_owned_or_404(
        db, TradingSystem, system_id, current_user.id, "Trading system not found"
    )
    db.delete(system)
    db.commit()
    return {"message": "Trading system deleted successfully"}
