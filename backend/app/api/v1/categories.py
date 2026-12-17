from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Category
from app.schemas import CategoryOut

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


def ensure_default_categories(db: Session) -> None:
    if db.query(Category).count() == 0:
        for _, parent_id, name, slug, desc, icon in DEFAULT_CATEGORIES:
            db.add(Category(parent_id=parent_id, name=name, slug=slug, description=desc, icon=icon))
        db.commit()


@router.get("", response_model=List[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    ensure_default_categories(db)
    return db.query(Category).order_by(Category.id.asc()).all()
