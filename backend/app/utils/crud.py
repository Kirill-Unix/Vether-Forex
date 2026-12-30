from typing import Any, TypeVar

from sqlalchemy.orm import Session

from app.utils.errors import ErrorCode, api_error

ModelT = TypeVar("ModelT")


def get_owned_or_404(
    db: Session,
    model: type[ModelT],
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


def apply_partial_update(instance: Any, data: dict[str, Any]) -> None:
    for field, value in data.items():
        setattr(instance, field, value)


def create_owned_item(
    db: Session,
    model: type[ModelT],
    data: dict[str, Any],
    user_id: int,
) -> ModelT:
    item = model(**data, user_id=user_id)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_item(
    db: Session,
    item: ModelT,
    data: dict[str, Any],
) -> ModelT:
    apply_partial_update(item, data)
    db.commit()
    db.refresh(item)
    return item


def delete_item(db: Session, item: ModelT) -> None:
    db.delete(item)
    db.commit()
