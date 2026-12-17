# 04. REST & WebSocket API Reference

Base URL: `/api/v1` (Interactive OpenAPI/Swagger UI available at `/docs`).

## Authentication (`/auth`)
- `POST /auth/register` — Register regular user & issue JWTs
- `POST /auth/login` — Authenticate & issue access/refresh JWTs
- `POST /auth/refresh` — Refresh access token
- `POST /auth/password-reset/request` — Generate time-limited password reset token
- `POST /auth/password-reset/confirm` — Confirm reset token & update password
- `POST /auth/change-password` — Authenticated password update
- `GET /auth/me` — Current authenticated user profile

## Users & Categories
- `GET /users/me`, `PATCH /users/me` — Profile management
- `GET /users`, `PATCH /users/{user_id}` — Admin user & role management
- `GET /categories` — List item categories

## Lost & Found Items + Search
- `GET /items/browse` — Unified search, filtering, sorting, and pagination
- `POST /lost-items`, `GET /lost-items`, `GET /lost-items/{id}`, `PATCH /lost-items/{id}`, `DELETE /lost-items/{id}`, `POST /lost-items/{id}/images`
- `POST /found-items`, `GET /found-items`, `GET /found-items/{id}`, `PATCH /found-items/{id}`, `DELETE /found-items/{id}`, `POST /found-items/{id}/images`

## AI Matching (`/matches`)
- `GET /matches` — List AI possible matches with scores & explanations
- `GET /matches/weights`, `PUT /matches/weights` — Read/update AI weights (Admin)
- `POST /matches/recompute` — Re-evaluate active lost/found pairs (Staff)
- `GET /matches/evaluate` — Run Precision/Recall/F1 evaluation (Staff)
- `PATCH /matches/{match_id}/status` — Mark match reviewed or dismissed

## Ownership Claims (`/claims`)
- `POST /claims` — Submit ownership claim with proof
- `POST /claims/{claim_id}/proof-image` — Upload receipt/photo proof
- `GET /claims`, `GET /claims/{claim_id}` — View claim history
- `POST /claims/{claim_id}/review` — Approve/reject claim & record recovery (Moderator/Admin)

## Notifications & WebSockets
- `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all`
- `WS /api/v1/ws/notifications?token=<JWT>` — Real-time notification channel

## Admin & Moderation (`/admin`)
- `GET /admin/stats` — KPIs, category stats, monthly trends
- `GET /admin/reports` — Moderation queue
- `PATCH /admin/reports/{item_type}/{item_id}/moderate` — Approve/flag/remove reports
- `GET /admin/audit-logs` — Security & moderation audit log
- `GET /admin/reports/export` — CSV export
