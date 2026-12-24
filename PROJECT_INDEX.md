# FindBack — Project Output & Code Index

## Live Output URLs (when Docker Compose is running)
- **Frontend Web App**: http://localhost:5173
- **Backend Swagger API Docs**: http://localhost:8000/docs
- **Backend Health Check**: http://localhost:8000/health
- **Database**: PostgreSQL on `localhost:5432` (`findback_db`)
- **Local Browser Entry**: Open [index.html](index.html) (redirects directly to http://localhost:5173).

### Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator | `admin@findback.edu` | `Admin1234!` |
| Moderator | `moderator@findback.edu` | `Mod1234!` |
| Regular User | `aisha@findback.edu` | `Student123!` |
| Regular User | `daniel@findback.edu` | `Student123!` |

---

## Code Index

### Root, Docker, CI & Docs
- [README.md](README.md) — Overview, quick start, and demo accounts
- [index.html](index.html) — Direct browser redirect to the FindBack web application
- [docker-compose.yml](docker-compose.yml) — Multi-service orchestration (`db`, `backend`, `frontend`)
- [.env.example](.env.example) — Environment variables template
- [.gitignore](.gitignore) — Git ignore rules
- [LICENSE](LICENSE) — MIT License
- [.github/workflows/ci.yml](.github/workflows/ci.yml) — GitHub Actions CI workflow
- [docs/01_requirements_and_architecture.md](docs/01_requirements_and_architecture.md)
- [docs/02_database_design.md](docs/02_database_design.md)
- [docs/03_ai_matching_evaluation.md](docs/03_ai_matching_evaluation.md)
- [docs/04_api_reference.md](docs/04_api_reference.md)
- [docs/05_testing_report.md](docs/05_testing_report.md)
- [docs/06_deployment_guide.md](docs/06_deployment_guide.md)

### Database
- [database/schema.sql](database/schema.sql) — 12 normalized PostgreSQL tables
- [database/seed.sql](database/seed.sql) — Roles, categories, and seed records

### Backend (`backend/`)
- **Config & Migrations**: [Dockerfile](backend/Dockerfile), [.dockerignore](backend/.dockerignore), [requirements.txt](backend/requirements.txt), [pytest.ini](backend/pytest.ini), [alembic.ini](backend/alembic.ini), [alembic/env.py](backend/alembic/env.py), [alembic/versions/0001_initial_schema.py](backend/alembic/versions/0001_initial_schema.py), [alembic/versions/0002_system_settings.py](backend/alembic/versions/0002_system_settings.py)
- **App Core**: [main.py](backend/app/main.py), [config.py](backend/app/core/config.py), [database.py](backend/app/core/database.py), [dependencies.py](backend/app/core/dependencies.py), [migrations.py](backend/app/core/migrations.py), [rate_limit.py](backend/app/core/rate_limit.py), [security.py](backend/app/core/security.py)
- **Models & Schemas**: [models.py](backend/app/models/models.py), [schemas.py](backend/app/schemas/schemas.py)
- **AI Engine**: [matcher.py](backend/app/ai/matcher.py), [text_similarity.py](backend/app/ai/text_similarity.py), [image_similarity.py](backend/app/ai/image_similarity.py), [geo_temporal.py](backend/app/ai/geo_temporal.py), [preprocessor.py](backend/app/ai/preprocessor.py), [evaluator.py](backend/app/ai/evaluator.py)
- **Services**: [auth_service.py](backend/app/services/auth_service.py), [email_service.py](backend/app/services/email_service.py), [item_service.py](backend/app/services/item_service.py), [match_service.py](backend/app/services/match_service.py), [notification_service.py](backend/app/services/notification_service.py), [storage_service.py](backend/app/services/storage_service.py), [audit_service.py](backend/app/services/audit_service.py), [seed_service.py](backend/app/services/seed_service.py), [ws_manager.py](backend/app/services/ws_manager.py)
- **API v1 Endpoints**: [router.py](backend/app/api/v1/router.py), [auth.py](backend/app/api/v1/auth.py), [users.py](backend/app/api/v1/users.py), [categories.py](backend/app/api/v1/categories.py), [lost_items.py](backend/app/api/v1/lost_items.py), [found_items.py](backend/app/api/v1/found_items.py), [items_search.py](backend/app/api/v1/items_search.py), [matches.py](backend/app/api/v1/matches.py), [claims.py](backend/app/api/v1/claims.py), [notifications.py](backend/app/api/v1/notifications.py), [admin.py](backend/app/api/v1/admin.py), [ws.py](backend/app/api/v1/ws.py)
- **Tests**: [conftest.py](backend/tests/conftest.py), [test_auth.py](backend/tests/test_auth.py), [test_items.py](backend/tests/test_items.py), [test_ai_matching.py](backend/tests/test_ai_matching.py), [test_claims.py](backend/tests/test_claims.py), [test_admin_notifications.py](backend/tests/test_admin_notifications.py), [test_security.py](backend/tests/test_security.py)

### Frontend (`frontend/`)
- **Config & Shell**: [Dockerfile](frontend/Dockerfile), [.dockerignore](frontend/.dockerignore), [nginx.conf](frontend/nginx.conf), [package.json](frontend/package.json), [vite.config.js](frontend/vite.config.js), [tailwind.config.js](frontend/tailwind.config.js), [postcss.config.js](frontend/postcss.config.js), [index.html](frontend/index.html), [main.jsx](frontend/src/main.jsx), [App.jsx](frontend/src/App.jsx), [index.css](frontend/src/index.css)
- **API & Context**: [client.js](frontend/src/api/client.js), [endpoints.js](frontend/src/api/endpoints.js), [AuthContext.jsx](frontend/src/context/AuthContext.jsx), [NotificationContext.jsx](frontend/src/context/NotificationContext.jsx), [ToastContext.jsx](frontend/src/context/ToastContext.jsx)
- **Components**: [BrandLogo.jsx](frontend/src/components/BrandLogo.jsx), [ConfirmDialog.jsx](frontend/src/components/ConfirmDialog.jsx), [EmptyState.jsx](frontend/src/components/EmptyState.jsx), [ErrorBoundary.jsx](frontend/src/components/ErrorBoundary.jsx), [ItemCard.jsx](frontend/src/components/ItemCard.jsx), [ItemReportForm.jsx](frontend/src/components/ItemReportForm.jsx), [Layout.jsx](frontend/src/components/Layout.jsx), [Navbar.jsx](frontend/src/components/Navbar.jsx), [PageHeader.jsx](frontend/src/components/PageHeader.jsx), [ProtectedRoute.jsx](frontend/src/components/ProtectedRoute.jsx), [Sidebar.jsx](frontend/src/components/Sidebar.jsx), [StatusBadge.jsx](frontend/src/components/StatusBadge.jsx)
- **Pages**: [LandingPage.jsx](frontend/src/pages/LandingPage.jsx), [LoginPage.jsx](frontend/src/pages/LoginPage.jsx), [RegisterPage.jsx](frontend/src/pages/RegisterPage.jsx), [BrowseItemsPage.jsx](frontend/src/pages/BrowseItemsPage.jsx), [ItemDetailsPage.jsx](frontend/src/pages/ItemDetailsPage.jsx), [EditReportPage.jsx](frontend/src/pages/EditReportPage.jsx), [UserDashboardPage.jsx](frontend/src/pages/UserDashboardPage.jsx), [ReportLostItemPage.jsx](frontend/src/pages/ReportLostItemPage.jsx), [ReportFoundItemPage.jsx](frontend/src/pages/ReportFoundItemPage.jsx), [PossibleMatchesPage.jsx](frontend/src/pages/PossibleMatchesPage.jsx), [OwnershipClaimPage.jsx](frontend/src/pages/OwnershipClaimPage.jsx), [NotificationsPage.jsx](frontend/src/pages/NotificationsPage.jsx), [UserProfilePage.jsx](frontend/src/pages/UserProfilePage.jsx), [AdminDashboardPage.jsx](frontend/src/pages/AdminDashboardPage.jsx), [ReportManagementPage.jsx](frontend/src/pages/ReportManagementPage.jsx), [UserManagementPage.jsx](frontend/src/pages/UserManagementPage.jsx)
- **Tests**: [setup.js](frontend/src/tests/setup.js), [App.test.jsx](frontend/src/tests/App.test.jsx)
