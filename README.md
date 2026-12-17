# FindBack — AI-Powered Smart Lost and Found Management System

FindBack is a full-stack university final-year Information Technology project that helps students, staff, and campus visitors report lost and found items, automatically discover potential matches via a 6-factor AI matching engine, verify ownership through moderator-reviewed claims, and receive real-time WebSocket notifications.

---

## Key Features

- **Role-Based Access Control (RBAC)**: Regular User (`user`), Moderator (`moderator`), and Administrator (`admin`).
- **Lost & Found Reporting**: Rich item metadata, campus location presets/coordinates, and validated image uploads (local disk or Cloudinary).
- **6-Factor AI Matching Engine**:
  - Text Similarity (`0.25`): Scikit-learn TF-IDF + synonym-normalized token overlap
  - Category Similarity (`0.15`): Exact & parent-category taxonomy scoring
  - Color Similarity (`0.10`): Normalized color groups & perceptual similarity
  - Image Similarity (`0.30`): OpenCV HSV color histogram, Sobel gradient orientation, perceptual hash (aHash), and ORB keypoint matching
  - Location Similarity (`0.10`): Haversine geographic decay + campus zone text matching
  - Date Similarity (`0.10`): Temporal proximity decay
- **Human-in-the-Loop Ownership Verification**: AI matches are strictly advisory; ownership requires proof reviewed by moderators/administrators before recording a recovery handover.
- **Real-Time Notifications**: Persistent PostgreSQL notifications pushed over authenticated WebSockets.
- **Admin & Moderation Dashboard**: Live KPIs, category & monthly charts, AI weight tuning & evaluation metrics, report moderation, user management, CSV export, and immutable audit logs.

---

## Tech Stack

- **Frontend**: React 18, Tailwind CSS, Vite, React Router, Recharts, Axios
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0, SlowAPI, WebSockets
- **Database**: PostgreSQL 16 (11 normalized tables)
- **AI / Computer Vision**: OpenCV (`opencv-python-headless`), Scikit-learn, NumPy, Pillow
- **Deployment**: Docker & Docker Compose

---

## Quick Start (Docker Compose)

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Launch PostgreSQL, FastAPI backend, and React frontend:
   ```bash
   docker compose up --build
   ```
3. Access the application:
   - **Frontend**: http://localhost:5173
   - **Backend API**: http://localhost:8000
   - **Swagger API Docs**: http://localhost:8000/docs

### Seeded Demo Accounts (Created Automatically on Empty DB)
| Role | Email | Password |
| :--- | :--- | :--- |
| Administrator | `admin@findback.edu` | `Admin1234!` |
| Moderator | `moderator@findback.edu` | `Mod1234!` |
| Regular User | `aisha@findback.edu` | `Student123!` |
| Regular User | `daniel@findback.edu` | `Student123!` |

---

## Local Development (Without Docker)

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## Documentation Index

- [Requirements & Architecture](docs/01_requirements_and_architecture.md)
- [Database Design & Indexing](docs/02_database_design.md)
- [AI Matching Algorithm & Evaluation](docs/03_ai_matching_evaluation.md)
- [REST & WebSocket API Reference](docs/04_api_reference.md)
- [Testing & Verification Guide](docs/05_testing_report.md)
- [Deployment Instructions](docs/06_deployment_guide.md)
