import logging
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect

from app.core.config import settings
from app.core.database import Base, engine

logger = logging.getLogger(__name__)


def run_startup_migrations() -> None:
    """Apply Alembic migrations on startup, stamping schema.sql-initialized DBs safely."""
    alembic_ini = Path(__file__).resolve().parents[2] / "alembic.ini"
    if not alembic_ini.is_file():
        Base.metadata.create_all(bind=engine)
        return

    try:
        cfg = Config(str(alembic_ini))
        inspector = inspect(engine)
        tables = set(inspector.get_table_names())
        if "roles" in tables and "alembic_version" not in tables:
            command.stamp(cfg, "0001_initial_schema")
        command.upgrade(cfg, "head")
    except Exception as exc:
        if settings.ENVIRONMENT.lower().strip() == "production":
            logger.exception("Alembic startup migration failed in production")
            raise
        logger.warning("Alembic startup migration fallback to create_all: %s", exc)
        Base.metadata.create_all(bind=engine)
