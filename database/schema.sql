-- ==============================================================================
-- FindBack: AI-Powered Smart Lost and Found Management System
-- PostgreSQL Database Schema (11 Core Tables)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------------------------
-- 1. roles
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(32) NOT NULL UNIQUE CHECK (name IN ('user', 'moderator', 'admin')),
    description TEXT,
    permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 2. users
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    affiliation VARCHAR(100) NOT NULL DEFAULT 'Student',
    student_staff_id VARCHAR(64),
    avatar_url TEXT,
    contact_preference VARCHAR(32) NOT NULL DEFAULT 'in_app'
        CHECK (contact_preference IN ('in_app', 'email', 'phone')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    reset_token_hash VARCHAR(255),
    reset_token_expires_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 3. categories
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(80) NOT NULL UNIQUE,
    slug VARCHAR(80) NOT NULL UNIQUE,
    description TEXT,
    icon VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 4. lost_items
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lost_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    item_name VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    color VARCHAR(50) NOT NULL,
    brand VARCHAR(80),
    distinctive_features TEXT,
    location_name VARCHAR(180) NOT NULL,
    latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
    date_lost DATE NOT NULL,
    contact_preference VARCHAR(32) NOT NULL DEFAULT 'in_app'
        CHECK (contact_preference IN ('in_app', 'email', 'phone')),
    status VARCHAR(32) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'matched', 'claimed', 'recovered', 'closed', 'flagged', 'removed')),
    moderation_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 5. found_items
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS found_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    item_name VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    color VARCHAR(50) NOT NULL,
    brand VARCHAR(80),
    sensitive_details TEXT,
    location_name VARCHAR(180) NOT NULL,
    latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
    date_found DATE NOT NULL,
    holding_location VARCHAR(180) NOT NULL DEFAULT 'With Finder',
    additional_info TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'matched', 'claimed', 'recovered', 'closed', 'flagged', 'removed')),
    moderation_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 6. item_images
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS item_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lost_item_id UUID REFERENCES lost_items(id) ON DELETE CASCADE,
    found_item_id UUID REFERENCES found_items(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    storage_provider VARCHAR(32) NOT NULL DEFAULT 'local'
        CHECK (storage_provider IN ('local', 'cloudinary')),
    storage_key VARCHAR(255),
    mime_type VARCHAR(64) NOT NULL,
    file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    feature_vector JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_item_images_single_parent CHECK (
        (lost_item_id IS NOT NULL AND found_item_id IS NULL) OR
        (lost_item_id IS NULL AND found_item_id IS NOT NULL)
    )
);

-- ------------------------------------------------------------------------------
-- 7. item_matches
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS item_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lost_item_id UUID NOT NULL REFERENCES lost_items(id) ON DELETE CASCADE,
    found_item_id UUID NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
    match_percentage NUMERIC(5,2) NOT NULL CHECK (match_percentage >= 0 AND match_percentage <= 100),
    text_score NUMERIC(5,4) NOT NULL CHECK (text_score >= 0 AND text_score <= 1),
    category_score NUMERIC(5,4) NOT NULL CHECK (category_score >= 0 AND category_score <= 1),
    color_score NUMERIC(5,4) NOT NULL CHECK (color_score >= 0 AND color_score <= 1),
    image_score NUMERIC(5,4) NOT NULL CHECK (image_score >= 0 AND image_score <= 1),
    location_score NUMERIC(5,4) NOT NULL CHECK (location_score >= 0 AND location_score <= 1),
    date_score NUMERIC(5,4) NOT NULL CHECK (date_score >= 0 AND date_score <= 1),
    explanation JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'reviewed', 'claimed', 'dismissed')),
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_lost_found_match UNIQUE (lost_item_id, found_item_id)
);

-- ------------------------------------------------------------------------------
-- 8. ownership_claims
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ownership_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    found_item_id UUID NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
    lost_item_id UUID REFERENCES lost_items(id) ON DELETE SET NULL,
    match_id UUID REFERENCES item_matches(id) ON DELETE SET NULL,
    claimant_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    proof_description TEXT NOT NULL,
    serial_or_identifier VARCHAR(120),
    proof_attachment_url TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'withdrawn')),
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    review_notes TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 9. notifications
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(40) NOT NULL
        CHECK (type IN ('match_found', 'claim_submitted', 'claim_update', 'item_recovered', 'moderation', 'system')),
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    reference_type VARCHAR(40),
    reference_id UUID,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 10. recovered_items
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recovered_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lost_item_id UUID UNIQUE REFERENCES lost_items(id) ON DELETE SET NULL,
    found_item_id UUID NOT NULL UNIQUE REFERENCES found_items(id) ON DELETE RESTRICT,
    claim_id UUID NOT NULL UNIQUE REFERENCES ownership_claims(id) ON DELETE RESTRICT,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    finder_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    verified_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    handover_location VARCHAR(180),
    handover_notes TEXT,
    recovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 11. audit_logs
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(64),
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 12. system_settings
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(80) PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Indexing Strategy
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE INDEX IF NOT EXISTS idx_lost_items_user_id ON lost_items(user_id);
CREATE INDEX IF NOT EXISTS idx_lost_items_category_id ON lost_items(category_id);
CREATE INDEX IF NOT EXISTS idx_lost_items_status_created ON lost_items(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lost_items_date_lost ON lost_items(date_lost DESC);
CREATE INDEX IF NOT EXISTS idx_lost_items_fts ON lost_items USING GIN (to_tsvector('english', item_name || ' ' || description));

CREATE INDEX IF NOT EXISTS idx_found_items_user_id ON found_items(user_id);
CREATE INDEX IF NOT EXISTS idx_found_items_category_id ON found_items(category_id);
CREATE INDEX IF NOT EXISTS idx_found_items_status_created ON found_items(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_found_items_date_found ON found_items(date_found DESC);
CREATE INDEX IF NOT EXISTS idx_found_items_fts ON found_items USING GIN (to_tsvector('english', item_name || ' ' || description));

CREATE INDEX IF NOT EXISTS idx_item_images_lost ON item_images(lost_item_id);
CREATE INDEX IF NOT EXISTS idx_item_images_found ON item_images(found_item_id);

CREATE INDEX IF NOT EXISTS idx_item_matches_lost ON item_matches(lost_item_id, match_percentage DESC);
CREATE INDEX IF NOT EXISTS idx_item_matches_found ON item_matches(found_item_id, match_percentage DESC);
CREATE INDEX IF NOT EXISTS idx_item_matches_status ON item_matches(status);

CREATE INDEX IF NOT EXISTS idx_claims_found_item ON ownership_claims(found_item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant ON ownership_claims(claimant_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON ownership_claims(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created ON audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
