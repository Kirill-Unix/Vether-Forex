from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.skill import Skill
from app.models.user import User
from app.schemas.skill import SkillCreate, SkillResponse, SkillUpdate
from app.utils.auth import get_current_user
from app.utils.crud import apply_partial_update, get_owned_or_404

router = APIRouter(prefix="/skills", tags=["Skills"])


@router.post("/", response_model=SkillResponse)
async def create_skill(
    skill: SkillCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_skill = Skill(**skill.model_dump(), user_id=current_user.id)
    db.add(db_skill)
    db.commit()
    db.refresh(db_skill)
    return db_skill


@router.get("/", response_model=List[SkillResponse])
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
    return get_owned_or_404(db, Skill, skill_id, current_user.id, "Skill not found")


@router.put("/{skill_id}", response_model=SkillResponse)
async def update_skill(
    skill_id: int,
    skill: SkillUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    db_skill = get_owned_or_404(db, Skill, skill_id, current_user.id, "Skill not found")
    apply_partial_update(db_skill, skill.model_dump(exclude_unset=True))
    db.commit()
    db.refresh(db_skill)
    return db_skill


@router.delete("/{skill_id}")
async def delete_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    skill = get_owned_or_404(db, Skill, skill_id, current_user.id, "Skill not found")
    db.delete(skill)
    db.commit()
    return {"message": "Skill deleted successfully"}
