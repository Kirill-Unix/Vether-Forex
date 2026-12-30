from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.trading_system import TradingSystem
from app.models.user import User
from app.schemas.trading_system import (
    TradingSystemCreate,
    TradingSystemResponse,
    TradingSystemUpdate,
)
from app.utils.auth import get_current_user
from app.utils.crud import (
    create_owned_item,
    delete_item,
    get_owned_or_404,
    update_item,
)

router = APIRouter(prefix="/trading-systems", tags=["Trading Systems"])

SYSTEM_NOT_FOUND = "Trading system not found"
SYSTEM_DELETED_MESSAGE = "Trading system deleted successfully"


@router.post("/", response_model=TradingSystemResponse)
async def create_trading_system(
    trading_system: TradingSystemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_owned_item(
        db,
        TradingSystem,
        trading_system.model_dump(),
        current_user.id,
    )


@router.get("/", response_model=list[TradingSystemResponse])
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
        db,
        TradingSystem,
        system_id,
        current_user.id,
        SYSTEM_NOT_FOUND,
    )


@router.put("/{system_id}", response_model=TradingSystemResponse)
async def update_trading_system(
    system_id: int,
    trading_system: TradingSystemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    system = get_owned_or_404(
        db,
        TradingSystem,
        system_id,
        current_user.id,
        SYSTEM_NOT_FOUND,
    )
    return update_item(db, system, trading_system.model_dump(exclude_unset=True))


@router.delete("/{system_id}")
async def delete_trading_system(
    system_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    system = get_owned_or_404(
        db,
        TradingSystem,
        system_id,
        current_user.id,
        SYSTEM_NOT_FOUND,
    )
    delete_item(db, system)
    return {"message": SYSTEM_DELETED_MESSAGE}
