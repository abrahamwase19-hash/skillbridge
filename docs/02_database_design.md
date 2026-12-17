# 02. Database Design (PostgreSQL)

The full PostgreSQL schema is defined in [`database/schema.sql`](../database/schema.sql) and mirrored in SQLAlchemy ORM models at [`backend/app/models/models.py`](../backend/app/models/models.py).

## 11 Core Tables
1. `roles` — RBAC role definitions (`user`, `moderator`, `admin`) and permissions JSONB.
2. `users` — Account credentials (`password_hash`), campus affiliation, contact preference, and reset token hashes.
3. `categories` — Hierarchical item taxonomy (`parent_id` self-reference).
4. `lost_items` — Lost reports, coordinates, date lost, status enum, and protected `distinctive_features`.
5. `found_items` — Found reports, holding location, date found, and protected `sensitive_details`.
6. `item_images` — Uploaded image metadata + precomputed OpenCV `feature_vector` (JSONB). Enforces `CHECK` constraint requiring exactly one of `lost_item_id` or `found_item_id`.
7. `item_matches` — Unique `(lost_item_id, found_item_id)` pairs with all 6 normalized component scores, `match_percentage`, and `explanation` (JSONB).
8. `ownership_claims` — Claimant proof, optional attachment, status workflow (`pending`, `under_review`, `approved`, `rejected`, `withdrawn`), and reviewer metadata.
9. `notifications` — Persistent user alerts (`match_found`, `claim_submitted`, `claim_update`, `item_recovered`, `moderation`, `system`).
10. `recovered_items` — Atomic handover records linking lost item, found item, approved claim, owner, finder, and verifying staff member.
11. `audit_logs` — Immutable security and moderation trail.

## Indexing Strategy
- B-tree indexes on all foreign keys, item statuses, and `created_at DESC`.
- PostgreSQL GIN full-text search indexes (`to_tsvector`) on `lost_items` and `found_items` (`item_name || ' ' || description`).
- Composite unread notification index `(user_id, is_read, created_at DESC)`.
