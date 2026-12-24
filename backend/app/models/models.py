import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.core.database import Base

JSONType = JSON().with_variant(JSONB(), "postgresql")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(32), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    permissions = Column(JSONType, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    role_id = Column(Integer, ForeignKey("roles.id", ondelete="RESTRICT"), nullable=False, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    phone = Column(String(30), nullable=True)
    affiliation = Column(String(100), nullable=False, default="Student")
    student_staff_id = Column(String(64), nullable=True)
    avatar_url = Column(Text, nullable=True)
    contact_preference = Column(String(32), nullable=False, default="in_app")
    is_active = Column(Boolean, nullable=False, default=True)
    is_verified = Column(Boolean, nullable=False, default=False)
    reset_token_hash = Column(String(255), nullable=True)
    reset_token_expires_at = Column(DateTime(timezone=True), nullable=True)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    role = relationship("Role", back_populates="users")
    lost_items = relationship("LostItem", back_populates="user", cascade="all, delete-orphan")
    found_items = relationship("FoundItem", back_populates="user", cascade="all, delete-orphan")
    claims = relationship(
        "OwnershipClaim",
        foreign_keys="OwnershipClaim.claimant_id",
        back_populates="claimant",
        cascade="all, delete-orphan",
    )
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    parent_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(80), nullable=False, unique=True)
    slug = Column(String(80), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    icon = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    parent = relationship("Category", remote_side=[id])


class LostItem(Base):
    __tablename__ = "lost_items"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False, index=True)
    item_name = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    color = Column(String(50), nullable=False)
    brand = Column(String(80), nullable=True)
    distinctive_features = Column(Text, nullable=True)
    location_name = Column(String(180), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    date_lost = Column(Date, nullable=False, index=True)
    contact_preference = Column(String(32), nullable=False, default="in_app")
    status = Column(String(32), nullable=False, default="open", index=True)
    moderation_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="lost_items")
    category = relationship("Category")
    images = relationship("ItemImage", back_populates="lost_item", cascade="all, delete-orphan")
    matches = relationship("ItemMatch", back_populates="lost_item", cascade="all, delete-orphan")


class FoundItem(Base):
    __tablename__ = "found_items"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False, index=True)
    item_name = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    color = Column(String(50), nullable=False)
    brand = Column(String(80), nullable=True)
    sensitive_details = Column(Text, nullable=True)
    location_name = Column(String(180), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    date_found = Column(Date, nullable=False, index=True)
    holding_location = Column(String(180), nullable=False, default="With Finder")
    additional_info = Column(Text, nullable=True)
    status = Column(String(32), nullable=False, default="open", index=True)
    moderation_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="found_items")
    category = relationship("Category")
    images = relationship("ItemImage", back_populates="found_item", cascade="all, delete-orphan")
    matches = relationship("ItemMatch", back_populates="found_item", cascade="all, delete-orphan")
    claims = relationship("OwnershipClaim", back_populates="found_item", cascade="all, delete-orphan")


class ItemImage(Base):
    __tablename__ = "item_images"
    __table_args__ = (
        CheckConstraint(
            "(lost_item_id IS NOT NULL AND found_item_id IS NULL) OR (lost_item_id IS NULL AND found_item_id IS NOT NULL)",
            name="chk_item_images_single_parent",
        ),
    )

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    lost_item_id = Column(Uuid(as_uuid=True), ForeignKey("lost_items.id", ondelete="CASCADE"), nullable=True, index=True)
    found_item_id = Column(Uuid(as_uuid=True), ForeignKey("found_items.id", ondelete="CASCADE"), nullable=True, index=True)
    image_url = Column(Text, nullable=False)
    storage_provider = Column(String(32), nullable=False, default="local")
    storage_key = Column(String(255), nullable=True)
    mime_type = Column(String(64), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    is_primary = Column(Boolean, nullable=False, default=False)
    feature_vector = Column(JSONType, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    lost_item = relationship("LostItem", back_populates="images")
    found_item = relationship("FoundItem", back_populates="images")


class ItemMatch(Base):
    __tablename__ = "item_matches"
    __table_args__ = (UniqueConstraint("lost_item_id", "found_item_id", name="uq_lost_found_match"),)

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    lost_item_id = Column(Uuid(as_uuid=True), ForeignKey("lost_items.id", ondelete="CASCADE"), nullable=False, index=True)
    found_item_id = Column(Uuid(as_uuid=True), ForeignKey("found_items.id", ondelete="CASCADE"), nullable=False, index=True)
    match_percentage = Column(Numeric(5, 2), nullable=False)
    text_score = Column(Numeric(5, 4), nullable=False)
    category_score = Column(Numeric(5, 4), nullable=False)
    color_score = Column(Numeric(5, 4), nullable=False)
    image_score = Column(Numeric(5, 4), nullable=False)
    location_score = Column(Numeric(5, 4), nullable=False)
    date_score = Column(Numeric(5, 4), nullable=False)
    explanation = Column(JSONType, nullable=False, default=dict)
    status = Column(String(32), nullable=False, default="pending", index=True)
    reviewed_by = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    lost_item = relationship("LostItem", back_populates="matches")
    found_item = relationship("FoundItem", back_populates="matches")


class OwnershipClaim(Base):
    __tablename__ = "ownership_claims"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    found_item_id = Column(Uuid(as_uuid=True), ForeignKey("found_items.id", ondelete="CASCADE"), nullable=False, index=True)
    lost_item_id = Column(Uuid(as_uuid=True), ForeignKey("lost_items.id", ondelete="SET NULL"), nullable=True)
    match_id = Column(Uuid(as_uuid=True), ForeignKey("item_matches.id", ondelete="SET NULL"), nullable=True)
    claimant_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    proof_description = Column(Text, nullable=False)
    serial_or_identifier = Column(String(120), nullable=True)
    proof_attachment_url = Column(Text, nullable=True)
    status = Column(String(32), nullable=False, default="pending", index=True)
    reviewed_by = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    review_notes = Column(Text, nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    found_item = relationship("FoundItem", back_populates="claims")
    lost_item = relationship("LostItem")
    claimant = relationship("User", foreign_keys=[claimant_id], back_populates="claims")
    reviewer = relationship("User", foreign_keys=[reviewed_by])


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(40), nullable=False)
    title = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    reference_type = Column(String(40), nullable=True)
    reference_id = Column(Uuid(as_uuid=True), nullable=True)
    is_read = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="notifications")


class RecoveredItem(Base):
    __tablename__ = "recovered_items"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    lost_item_id = Column(Uuid(as_uuid=True), ForeignKey("lost_items.id", ondelete="SET NULL"), nullable=True, unique=True)
    found_item_id = Column(Uuid(as_uuid=True), ForeignKey("found_items.id", ondelete="RESTRICT"), nullable=False, unique=True)
    claim_id = Column(Uuid(as_uuid=True), ForeignKey("ownership_claims.id", ondelete="RESTRICT"), nullable=False, unique=True)
    owner_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    finder_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    verified_by = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    handover_location = Column(String(180), nullable=True)
    handover_notes = Column(Text, nullable=True)
    recovered_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    actor_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(80), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String(64), nullable=True)
    details = Column(JSONType, nullable=False, default=dict)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    actor = relationship("User")


class SystemSetting(Base):
    __tablename__ = "system_settings"

    key = Column(String(80), primary_key=True)
    value = Column(JSONType, nullable=False, default=dict)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
