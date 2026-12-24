import re
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.models import Category, FoundItem, LostItem, User
from app.schemas import CategoryCreate, CategoryOut, CategoryUpdate
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/categories", tags=["Categories"])


DEFAULT_CATEGORIES = [
    (1, None, "Bags & Backpacks", "bags-backpacks", "Backpacks, tote bags, laptop bags, and luggage", "Briefcase"),
    (2, None, "Electronics", "electronics", "Laptops, smartphones, tablets, chargers, and headphones", "Laptop"),
    (3, None, "IDs & Cards", "ids-cards", "Student IDs, bank cards, driver licenses, and access badges", "CreditCard"),
    (4, None, "Keys & Access", "keys-access", "Room keys, car keys, fobs, and keychains", "Key"),
    (5, None, "Books & Stationery", "books-stationery", "Textbooks, notebooks, folders, and calculators", "BookOpen"),
    (6, None, "Clothing & Wearables", "clothing-wearables", "Jackets, hoodies, scarves, hats, and glasses", "Shirt"),
    (7, None, "Personal Accessories", "personal-accessories", "Watches, jewelry, wallets, water bottles, and umbrellas", "Watch"),
    (8, None, "Other Items", "other-items", "Miscellaneous campus items not listed above", "Package"),
]


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower().strip()).strip("-")
    return slug or "category"


def ensure_default_categories(db: Session) -> None:
    if db.query(Category).count() == 0:
        for _, parent_id, name, slug, desc, icon in DEFAULT_CATEGORIES:
            db.add(Category(parent_id=parent_id, name=name, slug=slug, description=desc, icon=icon))
        db.commit()


@router.get("", response_model=List[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    ensure_default_categories(db)
    return db.query(Category).order_by(Category.id.asc()).all()


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    request: Request,
    payload: CategoryCreate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    name = payload.name.strip()
    slug = _slugify(payload.slug or name)

    if payload.parent_id is not None:
        if not db.query(Category).filter(Category.id == payload.parent_id).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Parent category not found")

    if db.query(Category).filter((Category.name == name) | (Category.slug == slug)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category name or slug already exists")

    cat = Category(
        parent_id=payload.parent_id,
        name=name,
        slug=slug,
        description=payload.description.strip() if payload.description else None,
        icon=payload.icon.strip() if payload.icon else "Package",
    )
    db.add(cat)
    db.flush()
    record_audit_log(
        db=db,
        action="CATEGORY_CREATED",
        entity_type="category",
        entity_id=str(cat.id),
        actor_id=current_user.id,
        details={"name": cat.name, "slug": cat.slug},
        request=request,
    )
    db.commit()
    db.refresh(cat)
    return cat


@router.patch("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    request: Request,
    payload: CategoryUpdate,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    update_data = payload.model_dump(exclude_unset=True)
    if "parent_id" in update_data and update_data["parent_id"] is not None:
        if update_data["parent_id"] == category_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category cannot be its own parent")
        if not db.query(Category).filter(Category.id == update_data["parent_id"]).first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Parent category not found")

    if "name" in update_data and update_data["name"] is not None:
        new_name = update_data["name"].strip()
        dup = db.query(Category).filter(Category.name == new_name, Category.id != category_id).first()
        if dup:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category name already exists")
        cat.name = new_name

    if "slug" in update_data and update_data["slug"] is not None:
        new_slug = _slugify(update_data["slug"])
        dup = db.query(Category).filter(Category.slug == new_slug, Category.id != category_id).first()
        if dup:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category slug already exists")
        cat.slug = new_slug

    if "parent_id" in update_data:
        cat.parent_id = update_data["parent_id"]
    if "description" in update_data:
        cat.description = update_data["description"].strip() if update_data["description"] else None
    if "icon" in update_data and update_data["icon"] is not None:
        cat.icon = update_data["icon"].strip()

    record_audit_log(
        db=db,
        action="CATEGORY_UPDATED",
        entity_type="category",
        entity_id=str(cat.id),
        actor_id=current_user.id,
        details={"fields": list(update_data.keys())},
        request=request,
    )
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    request: Request,
    current_user: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")

    in_use = (
        db.query(LostItem).filter(LostItem.category_id == category_id).first()
        or db.query(FoundItem).filter(FoundItem.category_id == category_id).first()
        or db.query(Category).filter(Category.parent_id == category_id).first()
    )
    if in_use:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete a category that is referenced by items or subcategories",
        )

    record_audit_log(
        db=db,
        action="CATEGORY_DELETED",
        entity_type="category",
        entity_id=str(cat.id),
        actor_id=current_user.id,
        details={"name": cat.name},
        request=request,
    )
    db.delete(cat)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
