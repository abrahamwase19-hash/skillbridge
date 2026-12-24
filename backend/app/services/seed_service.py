from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.api.v1.categories import ensure_default_categories
from app.core.config import settings
from app.core.security import hash_password
from app.models import FoundItem, LostItem, Role, User
from app.services.auth_service import ensure_default_roles_and_categories
from app.services.match_service import run_matching_for_found_item


def seed_demo_data(db: Session) -> None:
    """Seed initial roles, categories, and (outside production) demo accounts/items on empty DB."""
    ensure_default_roles_and_categories(db)
    ensure_default_categories(db)
    db.commit()

    if settings.ENVIRONMENT.lower().strip() == "production":
        return

    if db.query(User).count() > 0:
        return

    admin_role = db.query(Role).filter(Role.name == "admin").first()
    mod_role = db.query(Role).filter(Role.name == "moderator").first()
    user_role = db.query(Role).filter(Role.name == "user").first()

    admin_user = User(
        role_id=admin_role.id,
        full_name="Dr. Elena Vance",
        email="admin@findback.edu",
        password_hash=hash_password("Admin1234!"),
        affiliation="Administration",
        student_staff_id="STAFF-001",
        is_active=True,
        is_verified=True,
    )
    mod_user = User(
        role_id=mod_role.id,
        full_name="Marcus Chen",
        email="moderator@findback.edu",
        password_hash=hash_password("Mod1234!"),
        affiliation="Campus Security",
        student_staff_id="SEC-104",
        is_active=True,
        is_verified=True,
    )
    student_a = User(
        role_id=user_role.id,
        full_name="Aisha Patel",
        email="aisha@findback.edu",
        password_hash=hash_password("Student123!"),
        affiliation="Student",
        student_staff_id="STU-2026-441",
        is_active=True,
        is_verified=True,
    )
    student_b = User(
        role_id=user_role.id,
        full_name="Daniel Brooks",
        email="daniel@findback.edu",
        password_hash=hash_password("Student123!"),
        affiliation="Student",
        student_staff_id="STU-2026-812",
        is_active=True,
        is_verified=True,
    )
    db.add_all([admin_user, mod_user, student_a, student_b])
    db.commit()
    db.refresh(student_a)
    db.refresh(student_b)

    today = date.today()
    lost_backpack = LostItem(
        user_id=student_a.id,
        category_id=1,
        item_name="Black backpack",
        description="Black nylon backpack left near study carrels; contains spiral notebooks and blue pen pouch.",
        color="Black",
        brand="JanSport",
        distinctive_features="Has a small silver mountain pin on front pocket",
        location_name="University Library",
        latitude=37.4275,
        longitude=-122.1697,
        date_lost=today - timedelta(days=2),
        status="open",
    )
    lost_laptop = LostItem(
        user_id=student_a.id,
        category_id=2,
        item_name="Silver MacBook Air",
        description="13-inch MacBook Air inside a dark gray felt sleeve.",
        color="Silver",
        brand="Apple",
        distinctive_features="CS Club sticker on bottom corner",
        location_name="Engineering Building Room 204",
        latitude=37.4285,
        longitude=-122.1720,
        date_lost=today - timedelta(days=1),
        status="open",
    )
    found_bag = FoundItem(
        user_id=student_b.id,
        category_id=1,
        item_name="Black school bag",
        description="Found black school bag with books and notebooks inside near the library entrance.",
        color="Black",
        brand="JanSport",
        sensitive_details="Silver mountain pin attached on lower pocket",
        location_name="Near University Library",
        latitude=37.4279,
        longitude=-122.1695,
        date_found=today - timedelta(days=1),
        holding_location="Campus Security Desk - Main Hall",
        status="open",
    )
    found_bottle = FoundItem(
        user_id=student_b.id,
        category_id=7,
        item_name="Navy Blue HydroFlask Bottle",
        description="32oz insulated water bottle left on bench outside cafeteria.",
        color="Blue",
        brand="HydroFlask",
        sensitive_details="Small dent near base",
        location_name="Student Union Cafeteria",
        latitude=37.4250,
        longitude=-122.1700,
        date_found=today,
        holding_location="Student Union Lost & Found Desk",
        status="open",
    )
    db.add_all([lost_backpack, lost_laptop, found_bag, found_bottle])
    db.commit()
    db.refresh(found_bag)
    db.refresh(found_bottle)

    run_matching_for_found_item(db, found_bag.id, notify=True)
    run_matching_for_found_item(db, found_bottle.id, notify=True)
