from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.skill import Skill
from app.models.user import User
from app.schemas.skill import SkillCreate, SkillResponse, SkillUpdate
from app.utils.auth import get_current_user
from app.utils.crud import (
    create_owned_item,
    delete_item,
    get_owned_or_404,
    update_item,
)

router = APIRouter(prefix="/skills", tags=["Skills"])

SKILL_NOT_FOUND = "Skill not found"
SKILL_DELETED_MESSAGE = "Skill deleted successfully"


@router.post("/", response_model=SkillResponse)
async def create_skill(
    skill: SkillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return create_owned_item(db, Skill, skill.model_dump(), current_user.id)


@router.get("/", response_model=list[SkillResponse])
async def get_skills(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Skill).filter(Skill.user_id == current_user.id).all()


@router.get("/{skill_id}", response_model=SkillResponse)
async def get_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_or_404(db, Skill, skill_id, current_user.id, SKILL_NOT_FOUND)


@router.put("/{skill_id}", response_model=SkillResponse)
async def update_skill(
    skill_id: int,
    skill: SkillUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_skill = get_owned_or_404(
        db, Skill, skill_id, current_user.id, SKILL_NOT_FOUND
    )
    return update_item(db, db_skill, skill.model_dump(exclude_unset=True))


@router.delete("/{skill_id}")
async def delete_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    skill = get_owned_or_404(db, Skill, skill_id, current_user.id, SKILL_NOT_FOUND)
    delete_item(db, skill)
    return {"message": SKILL_DELETED_MESSAGE}
