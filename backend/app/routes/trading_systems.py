from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.user import User
from app.models.trading_system import TradingSystem
from app.schemas.trading_system import TradingSystemCreate, TradingSystemUpdate, TradingSystemResponse
from app.utils.auth import get_current_user

router = APIRouter(prefix="/trading-systems", tags=["Trading Systems"])


@router.post("/", response_model=TradingSystemResponse)
async def create_trading_system(
    trading_system: TradingSystemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_system = TradingSystem(**trading_system.dict(), user_id=current_user.id)
    db.add(db_system)
    db.commit()
    db.refresh(db_system)
    return db_system


@router.get("/", response_model=List[TradingSystemResponse])
async def get_trading_systems(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    systems = db.query(TradingSystem).filter(TradingSystem.user_id == current_user.id).all()
    return systems


@router.get("/{system_id}", response_model=TradingSystemResponse)
async def get_trading_system(
    system_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    system = db.query(TradingSystem).filter(
        TradingSystem.id == system_id,
        TradingSystem.user_id == current_user.id
    ).first()
    
    if not system:
        raise HTTPException(status_code=404, detail="Trading system not found")
    
    return system


@router.put("/{system_id}", response_model=TradingSystemResponse)
async def update_trading_system(
    system_id: int,
    trading_system: TradingSystemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    system = db.query(TradingSystem).filter(
        TradingSystem.id == system_id,
        TradingSystem.user_id == current_user.id
    ).first()
    
    if not system:
        raise HTTPException(status_code=404, detail="Trading system not found")
    
    for key, value in trading_system.dict(exclude_unset=True).items():
        setattr(system, key, value)
    
    db.commit()
    db.refresh(system)
    return system


@router.delete("/{system_id}")
async def delete_trading_system(
    system_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    system = db.query(TradingSystem).filter(
        TradingSystem.id == system_id,
        TradingSystem.user_id == current_user.id
    ).first()
    
    if not system:
        raise HTTPException(status_code=404, detail="Trading system not found")
    
    db.delete(system)
    db.commit()
    return {"message": "Trading system deleted successfully"}
