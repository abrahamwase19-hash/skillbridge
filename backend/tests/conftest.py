import atexit
import os
from pathlib import Path
import shutil
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

TEST_TEMP_DIR = tempfile.mkdtemp(prefix="findback_test_")
SQLALCHEMY_TEST_URL = f"sqlite:///{Path(TEST_TEMP_DIR) / 'test_findback.db'}"
os.environ["DATABASE_URL"] = SQLALCHEMY_TEST_URL
os.environ["STORAGE_PROVIDER"] = "local"
TEST_UPLOAD_DIR = str(Path(TEST_TEMP_DIR) / "uploads")
os.environ["LOCAL_UPLOAD_DIR"] = TEST_UPLOAD_DIR

import app.ai.matcher as matcher_module  # noqa: E402
from app.api.v1.categories import ensure_default_categories  # noqa: E402
from app.core.database import Base, get_db  # noqa: E402
from app.core.rate_limit import limiter  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Role, User  # noqa: E402
from app.services.auth_service import ensure_default_roles_and_categories  # noqa: E402

matcher_module.WEIGHTS_FILE = Path(TEST_TEMP_DIR) / "weights.json"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})


def _cleanup_test_dir() -> None:
    engine.dispose()
    shutil.rmtree(TEST_TEMP_DIR, ignore_errors=True)


atexit.register(_cleanup_test_dir)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db_session():
    limiter.reset()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    ensure_default_roles_and_categories(db)
    ensure_default_categories(db)

    admin_role = db.query(Role).filter(Role.name == "admin").first()
    mod_role = db.query(Role).filter(Role.name == "moderator").first()
    user_role = db.query(Role).filter(Role.name == "user").first()

    db.add_all([
        User(
            role_id=admin_role.id,
            full_name="Test Admin",
            email="admin@test.edu",
            password_hash=hash_password("AdminPass123"),
            affiliation="Administration",
            is_active=True,
            is_verified=True,
        ),
        User(
            role_id=mod_role.id,
            full_name="Test Moderator",
            email="mod@test.edu",
            password_hash=hash_password("ModPass123"),
            affiliation="Security",
            is_active=True,
            is_verified=True,
        ),
        User(
            role_id=user_role.id,
            full_name="Student One",
            email="student1@test.edu",
            password_hash=hash_password("StudentPass123"),
            affiliation="Student",
            is_active=True,
            is_verified=True,
        ),
        User(
            role_id=user_role.id,
            full_name="Student Two",
            email="student2@test.edu",
            password_hash=hash_password("StudentPass123"),
            affiliation="Student",
            is_active=True,
            is_verified=True,
        ),
    ])
    db.commit()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def login_headers(client: TestClient, email: str, password: str) -> dict:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
