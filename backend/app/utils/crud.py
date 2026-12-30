from typing import Any, Dict, Type, TypeVar

from sqlalchemy.orm import Session

from app.utils.errors import ErrorCode, api_error

ModelT = TypeVar("ModelT")


def get_owned_or_404(
    db: Session,
    model: Type[ModelT],
    item_id: int,
    user_id: int,
    not_found_detail: str,
) -> ModelT:
    item = (
        db.query(model)
        .filter(model.id == item_id, model.user_id == user_id)
        .first()
    )
    if item is None:
        raise api_error(404, ErrorCode.NOT_FOUND, not_found_detail)
    return item


def apply_partial_update(instance: Any, data: Dict[str, Any]) -> None:
    for field, value in data.items():
        setattr(instance, field, value)
