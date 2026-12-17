# 06. Deployment Guide

## Option 1: Docker Compose (Recommended)
1. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Update `SECRET_KEY` and `POSTGRES_PASSWORD` for production.
2. Build and start all services:
   ```bash
   docker compose up -d --build
   ```
3. Verify services:
   - PostgreSQL health: `docker compose ps`
   - Backend health: `curl http://localhost:8000/health`
   - Frontend: `http://localhost:5173`

## Option 2: Cloudinary Image Storage
To store uploaded photos on Cloudinary instead of local disk, update `.env`:
```env
STORAGE_PROVIDER=cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```
Restart the backend container: `docker compose up -d --build backend`.
