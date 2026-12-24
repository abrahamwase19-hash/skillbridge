from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# ------------------------------------------------------------------------------
# Auth & User Schemas
# ------------------------------------------------------------------------------
class RoleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    description: Optional[str] = None


def _validate_password_complexity(v: str) -> str:
    if not any(c.isalpha() for c in v) or not any(c.isdigit() for c in v):
        raise ValueError("Password must contain at least one letter and one number")
    return v


class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=30)
    affiliation: str = Field(default="Student", max_length=100)
    student_staff_id: Optional[str] = Field(default=None, max_length=64)
    contact_preference: Literal["in_app", "email", "phone"] = "in_app"

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        return _validate_password_complexity(v)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        return _validate_password_complexity(v)


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        return _validate_password_complexity(v)


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    affiliation: Optional[str] = Field(default=None, max_length=100)
    student_staff_id: Optional[str] = Field(default=None, max_length=64)
    contact_preference: Optional[Literal["in_app", "email", "phone"]] = None


class AdminUserUpdate(BaseModel):
    role_name: Optional[Literal["user", "moderator", "admin"]] = None
    is_active: Optional[bool] = None
    is_verified: Optional[bool] = None


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    full_name: str
    affiliation: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    affiliation: str
    student_staff_id: Optional[str] = None
    avatar_url: Optional[str] = None
    contact_preference: str
    is_active: bool
    is_verified: bool
    role: RoleOut
    last_login_at: Optional[datetime] = None
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut


# ------------------------------------------------------------------------------
# Category & Item Schemas
# ------------------------------------------------------------------------------
class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    parent_id: Optional[int] = None
    name: str
    slug: str
    description: Optional[str] = None
    icon: Optional[str] = None


class CategoryCreate(BaseModel):
    parent_id: Optional[int] = None
    name: str = Field(..., min_length=2, max_length=80)
    slug: Optional[str] = Field(default=None, min_length=2, max_length=80)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default="Package", max_length=50)


class CategoryUpdate(BaseModel):
    parent_id: Optional[int] = None
    name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    slug: Optional[str] = Field(default=None, min_length=2, max_length=80)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


class ItemImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    image_url: str
    storage_provider: str
    mime_type: str
    file_size_bytes: int
    is_primary: bool
    created_at: datetime


class LostItemCreate(BaseModel):
    category_id: int
    item_name: str = Field(..., min_length=2, max_length=150)
    description: str = Field(..., min_length=5, max_length=3000)
    color: str = Field(..., min_length=2, max_length=50)
    brand: Optional[str] = Field(default=None, max_length=80)
    distinctive_features: Optional[str] = Field(default=None, max_length=1500)
    location_name: str = Field(..., min_length=2, max_length=180)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    date_lost: date
    contact_preference: Literal["in_app", "email", "phone"] = "in_app"


class LostItemUpdate(BaseModel):
    category_id: Optional[int] = None
    item_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, min_length=5, max_length=3000)
    color: Optional[str] = Field(default=None, min_length=2, max_length=50)
    brand: Optional[str] = Field(default=None, max_length=80)
    distinctive_features: Optional[str] = Field(default=None, max_length=1500)
    location_name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    date_lost: Optional[date] = None
    contact_preference: Optional[Literal["in_app", "email", "phone"]] = None
    status: Optional[Literal["open", "closed"]] = None


class FoundItemCreate(BaseModel):
    category_id: int
    item_name: str = Field(..., min_length=2, max_length=150)
    description: str = Field(..., min_length=5, max_length=3000)
    color: str = Field(..., min_length=2, max_length=50)
    brand: Optional[str] = Field(default=None, max_length=80)
    sensitive_details: Optional[str] = Field(default=None, max_length=1500)
    location_name: str = Field(..., min_length=2, max_length=180)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    date_found: date
    holding_location: str = Field(default="With Finder", min_length=2, max_length=180)
    additional_info: Optional[str] = Field(default=None, max_length=1500)


class FoundItemUpdate(BaseModel):
    category_id: Optional[int] = None
    item_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, min_length=5, max_length=3000)
    color: Optional[str] = Field(default=None, min_length=2, max_length=50)
    brand: Optional[str] = Field(default=None, max_length=80)
    sensitive_details: Optional[str] = Field(default=None, max_length=1500)
    location_name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    date_found: Optional[date] = None
    holding_location: Optional[str] = Field(default=None, min_length=2, max_length=180)
    additional_info: Optional[str] = Field(default=None, max_length=1500)
    status: Optional[Literal["open", "closed"]] = None


class LostItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    user_id: uuid.UUID
    category: CategoryOut
    reporter: UserPublic
    item_name: str
    description: str
    color: str
    brand: Optional[str] = None
    distinctive_features: Optional[str] = None
    location_name: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    date_lost: date
    contact_preference: str
    status: str
    images: List[ItemImageOut] = []
    created_at: datetime
    updated_at: datetime


class FoundItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    user_id: uuid.UUID
    category: CategoryOut
    reporter: UserPublic
    item_name: str
    description: str
    color: str
    brand: Optional[str] = None
    sensitive_details: Optional[str] = None
    location_name: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    date_found: date
    holding_location: str
    additional_info: Optional[str] = None
    status: str
    images: List[ItemImageOut] = []
    created_at: datetime
    updated_at: datetime


class PaginatedItemsResponse(BaseModel):
    items: List[Dict[str, Any]]
    total: int
    page: int
    page_size: int
    total_pages: int


# ------------------------------------------------------------------------------
# AI Matching Schemas
# ------------------------------------------------------------------------------
class MatchWeights(BaseModel):
    text: float = Field(default=0.25, ge=0, le=1)
    category: float = Field(default=0.15, ge=0, le=1)
    color: float = Field(default=0.10, ge=0, le=1)
    image: float = Field(default=0.30, ge=0, le=1)
    location: float = Field(default=0.10, ge=0, le=1)
    date: float = Field(default=0.10, ge=0, le=1)

    @field_validator("date")
    @classmethod
    def check_weights_sum(cls, v: float, info) -> float:
        total = (
            info.data.get("text", 0)
            + info.data.get("category", 0)
            + info.data.get("color", 0)
            + info.data.get("image", 0)
            + info.data.get("location", 0)
            + v
        )
        if abs(total - 1.0) > 1e-4:
            raise ValueError(f"Matching weights must sum to 1.0 (got {total:.4f})")
        return v


class ItemMatchOut(BaseModel):
    id: uuid.UUID
    lost_item_id: uuid.UUID
    found_item_id: uuid.UUID
    match_percentage: float
    text_score: float
    category_score: float
    color_score: float
    image_score: float
    location_score: float
    date_score: float
    explanation: Dict[str, Any]
    status: str
    created_at: datetime
    lost_item: Optional[Dict[str, Any]] = None
    found_item: Optional[Dict[str, Any]] = None


# ------------------------------------------------------------------------------
# Ownership Claim & Recovery Schemas
# ------------------------------------------------------------------------------
class OwnershipClaimCreate(BaseModel):
    found_item_id: uuid.UUID
    lost_item_id: Optional[uuid.UUID] = None
    match_id: Optional[uuid.UUID] = None
    proof_description: str = Field(..., min_length=10, max_length=3000)
    serial_or_identifier: Optional[str] = Field(default=None, max_length=120)


class OwnershipClaimReview(BaseModel):
    decision: Literal["approved", "rejected", "under_review"]
    review_notes: Optional[str] = Field(default=None, max_length=1500)
    handover_location: Optional[str] = Field(default=None, max_length=180)
    handover_notes: Optional[str] = Field(default=None, max_length=1500)


class OwnershipClaimOut(BaseModel):
    id: uuid.UUID
    found_item_id: uuid.UUID
    lost_item_id: Optional[uuid.UUID] = None
    match_id: Optional[uuid.UUID] = None
    claimant_id: uuid.UUID
    claimant_name: Optional[str] = None
    claimant_email: Optional[str] = None
    found_item_name: Optional[str] = None
    proof_description: str
    serial_or_identifier: Optional[str] = None
    proof_attachment_url: Optional[str] = None
    status: str
    reviewed_by: Optional[uuid.UUID] = None
    review_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime


# ------------------------------------------------------------------------------
# Notification & Admin Schemas
# ------------------------------------------------------------------------------
class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    user_id: uuid.UUID
    type: str
    title: str
    message: str
    reference_type: Optional[str] = None
    reference_id: Optional[uuid.UUID] = None
    is_read: bool
    created_at: datetime


class ModerationAction(BaseModel):
    status: Literal["open", "flagged", "removed"]
    moderation_note: Optional[str] = Field(default=None, max_length=1000)


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    actor_id: Optional[uuid.UUID] = None
    actor_email: Optional[str] = None
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    details: Dict[str, Any]
    ip_address: Optional[str] = None
    created_at: datetime
