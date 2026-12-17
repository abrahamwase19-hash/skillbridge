"""Initial FindBack 11-table schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-17
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

JSONType = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")


def upgrade() -> None:
    op.create_table(
        "roles",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=32), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("permissions", JSONType, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )

    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("parent_id", sa.Integer(), nullable=True),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("slug", sa.String(length=80), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("icon", sa.String(length=50), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["parent_id"], ["categories.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
        sa.UniqueConstraint("slug"),
    )

    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("role_id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=30), nullable=True),
        sa.Column("affiliation", sa.String(length=100), nullable=False),
        sa.Column("student_staff_id", sa.String(length=64), nullable=True),
        sa.Column("avatar_url", sa.Text(), nullable=True),
        sa.Column("contact_preference", sa.String(length=32), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("is_verified", sa.Boolean(), nullable=False),
        sa.Column("reset_token_hash", sa.String(length=255), nullable=True),
        sa.Column("reset_token_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["role_id"], ["roles.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_role_id", "users", ["role_id"], unique=False)

    op.create_table(
        "lost_items",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("item_name", sa.String(length=150), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("color", sa.String(length=50), nullable=False),
        sa.Column("brand", sa.String(length=80), nullable=True),
        sa.Column("distinctive_features", sa.Text(), nullable=True),
        sa.Column("location_name", sa.String(length=180), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("date_lost", sa.Date(), nullable=False),
        sa.Column("contact_preference", sa.String(length=32), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("moderation_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["category_id"], ["categories.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_lost_items_category_id", "lost_items", ["category_id"], unique=False)
    op.create_index("ix_lost_items_date_lost", "lost_items", ["date_lost"], unique=False)
    op.create_index("ix_lost_items_status", "lost_items", ["status"], unique=False)
    op.create_index("ix_lost_items_user_id", "lost_items", ["user_id"], unique=False)

    op.create_table(
        "found_items",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("item_name", sa.String(length=150), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("color", sa.String(length=50), nullable=False),
        sa.Column("brand", sa.String(length=80), nullable=True),
        sa.Column("sensitive_details", sa.Text(), nullable=True),
        sa.Column("location_name", sa.String(length=180), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("date_found", sa.Date(), nullable=False),
        sa.Column("holding_location", sa.String(length=180), nullable=False),
        sa.Column("additional_info", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("moderation_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["category_id"], ["categories.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_found_items_category_id", "found_items", ["category_id"], unique=False)
    op.create_index("ix_found_items_date_found", "found_items", ["date_found"], unique=False)
    op.create_index("ix_found_items_status", "found_items", ["status"], unique=False)
    op.create_index("ix_found_items_user_id", "found_items", ["user_id"], unique=False)

    op.create_table(
        "item_images",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("lost_item_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("found_item_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("image_url", sa.Text(), nullable=False),
        sa.Column("storage_provider", sa.String(length=32), nullable=False),
        sa.Column("storage_key", sa.String(length=255), nullable=True),
        sa.Column("mime_type", sa.String(length=64), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("is_primary", sa.Boolean(), nullable=False),
        sa.Column("feature_vector", JSONType, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "(lost_item_id IS NOT NULL AND found_item_id IS NULL) OR (lost_item_id IS NULL AND found_item_id IS NOT NULL)",
            name="chk_item_images_single_parent",
        ),
        sa.ForeignKeyConstraint(["found_item_id"], ["found_items.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["lost_item_id"], ["lost_items.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_item_images_found_item_id", "item_images", ["found_item_id"], unique=False)
    op.create_index("ix_item_images_lost_item_id", "item_images", ["lost_item_id"], unique=False)

    op.create_table(
        "item_matches",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("lost_item_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("found_item_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("match_percentage", sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column("text_score", sa.Numeric(precision=5, scale=4), nullable=False),
        sa.Column("category_score", sa.Numeric(precision=5, scale=4), nullable=False),
        sa.Column("color_score", sa.Numeric(precision=5, scale=4), nullable=False),
        sa.Column("image_score", sa.Numeric(precision=5, scale=4), nullable=False),
        sa.Column("location_score", sa.Numeric(precision=5, scale=4), nullable=False),
        sa.Column("date_score", sa.Numeric(precision=5, scale=4), nullable=False),
        sa.Column("explanation", JSONType, nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("reviewed_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["found_item_id"], ["found_items.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["lost_item_id"], ["lost_items.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["reviewed_by"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("lost_item_id", "found_item_id", name="uq_lost_found_match"),
    )
    op.create_index("ix_item_matches_found_item_id", "item_matches", ["found_item_id"], unique=False)
    op.create_index("ix_item_matches_lost_item_id", "item_matches", ["lost_item_id"], unique=False)
    op.create_index("ix_item_matches_status", "item_matches", ["status"], unique=False)

    op.create_table(
        "ownership_claims",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("found_item_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("lost_item_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("match_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("claimant_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("proof_description", sa.Text(), nullable=False),
        sa.Column("serial_or_identifier", sa.String(length=120), nullable=True),
        sa.Column("proof_attachment_url", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("reviewed_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("review_notes", sa.Text(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["claimant_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["found_item_id"], ["found_items.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["lost_item_id"], ["lost_items.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["match_id"], ["item_matches.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["reviewed_by"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_ownership_claims_claimant_id", "ownership_claims", ["claimant_id"], unique=False)
    op.create_index("ix_ownership_claims_found_item_id", "ownership_claims", ["found_item_id"], unique=False)
    op.create_index("ix_ownership_claims_status", "ownership_claims", ["status"], unique=False)

    op.create_table(
        "notifications",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("type", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("reference_type", sa.String(length=40), nullable=True),
        sa.Column("reference_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("is_read", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_notifications_is_read", "notifications", ["is_read"], unique=False)
    op.create_index("ix_notifications_user_id", "notifications", ["user_id"], unique=False)

    op.create_table(
        "recovered_items",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("lost_item_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("found_item_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("claim_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("owner_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("finder_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("verified_by", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("handover_location", sa.String(length=180), nullable=True),
        sa.Column("handover_notes", sa.Text(), nullable=True),
        sa.Column("recovered_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["claim_id"], ["ownership_claims.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["finder_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["found_item_id"], ["found_items.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["lost_item_id"], ["lost_items.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["owner_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["verified_by"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("claim_id"),
        sa.UniqueConstraint("found_item_id"),
        sa.UniqueConstraint("lost_item_id"),
    )

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("actor_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("action", sa.String(length=80), nullable=False),
        sa.Column("entity_type", sa.String(length=50), nullable=False),
        sa.Column("entity_id", sa.String(length=64), nullable=True),
        sa.Column("details", JSONType, nullable=False),
        sa.Column("ip_address", sa.String(length=64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_audit_logs_actor_id", "audit_logs", ["actor_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_audit_logs_actor_id", table_name="audit_logs")
    op.drop_table("audit_logs")
    op.drop_table("recovered_items")
    op.drop_index("ix_notifications_user_id", table_name="notifications")
    op.drop_index("ix_notifications_is_read", table_name="notifications")
    op.drop_table("notifications")
    op.drop_index("ix_ownership_claims_status", table_name="ownership_claims")
    op.drop_index("ix_ownership_claims_found_item_id", table_name="ownership_claims")
    op.drop_index("ix_ownership_claims_claimant_id", table_name="ownership_claims")
    op.drop_table("ownership_claims")
    op.drop_index("ix_item_matches_status", table_name="item_matches")
    op.drop_index("ix_item_matches_lost_item_id", table_name="item_matches")
    op.drop_index("ix_item_matches_found_item_id", table_name="item_matches")
    op.drop_table("item_matches")
    op.drop_index("ix_item_images_lost_item_id", table_name="item_images")
    op.drop_index("ix_item_images_found_item_id", table_name="item_images")
    op.drop_table("item_images")
    op.drop_index("ix_found_items_user_id", table_name="found_items")
    op.drop_index("ix_found_items_status", table_name="found_items")
    op.drop_index("ix_found_items_date_found", table_name="found_items")
    op.drop_index("ix_found_items_category_id", table_name="found_items")
    op.drop_table("found_items")
    op.drop_index("ix_lost_items_user_id", table_name="lost_items")
    op.drop_index("ix_lost_items_status", table_name="lost_items")
    op.drop_index("ix_lost_items_date_lost", table_name="lost_items")
    op.drop_index("ix_lost_items_category_id", table_name="lost_items")
    op.drop_table("lost_items")
    op.drop_index("ix_users_role_id", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
    op.drop_table("categories")
    op.drop_table("roles")
