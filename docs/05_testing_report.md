# 05. Testing & Verification Report

## 1. Frontend Verification (Executed)
- **Vitest + React Testing Library (`npm test`)**: **Passed** — `1 test file passed`, `3 tests passed` (`StatusBadge`, `ItemCard`, `LandingPage` in `frontend/src/tests/App.test.jsx`).
- **Vite Production Build (`npm run build`)**: **Passed** — `2089 modules transformed`, generated `dist/index.html` (`0.75 kB`), CSS (`34.91 kB`), and JS (`761.67 kB`).

## 2. Backend Test Suite (`backend/tests/`)
| Test File | Scope |
| :--- | :--- |
| `test_auth.py` | User registration, duplicate email check, login, JWT verification, password reset flow |
| `test_items.py` | Lost & found creation, image upload validation, search/browse, sensitive field masking |
| `test_ai_matching.py` | Backpack vs school bag match, OpenCV color/visual differentiation, Precision/Recall/F1 evaluation |
| `test_claims.py` | Ownership claim submission, RBAC rejection for regular users, moderator approval & recovery recording |
| `test_admin_notifications.py` | Match notifications, unread counts, mark-all-read, admin KPI stats |
| `test_security.py` | RBAC 403 enforcement, malicious non-image upload rejection, SQL injection parameterization |

> **Note on Backend Execution**: Python and Docker were not installed on the current build workstation, so the backend `pytest` suite and live PostgreSQL/FastAPI integration tests have been written and structured under `backend/tests/` and should be executed in your Python or Docker environment:
> ```bash
> cd backend
> pip install -r requirements.txt
> pytest -v
> ```
