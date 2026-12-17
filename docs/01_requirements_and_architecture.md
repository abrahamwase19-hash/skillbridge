# 01. Requirements Specification & System Architecture

## 1. Overview
FindBack is designed for a university campus (students, staff, visitors, security moderators, and IT/system administrators) to streamline lost-and-found item reporting, AI-assisted candidate matching, privacy-preserving claim verification, and handover auditing.

## 2. User Roles
- **Regular User (`user`)**: Register/login, manage profile, submit lost/found reports with photos, browse/search items, inspect AI matches, submit ownership claims, receive real-time notifications.
- **Moderator (`moderator`)**: Review submitted reports, investigate matches, review ownership proof, approve/reject claims, record item recovery handovers.
- **Administrator (`admin`)**: All moderator capabilities plus user role/status management, inappropriate report removal, AI weight configuration, experimental evaluation, audit log inspection, and CSV report export.

## 3. System Architecture
```
[React + Tailwind SPA] <--HTTPS REST--> [FastAPI + JWT/RBAC + SlowAPI] <---> [PostgreSQL (11 tables)]
         ^                                         |                              ^
         |----------- WSS Real-Time ---------------|                              |
                                                   v                              |
                                      [OpenCV + Scikit-learn AI Engine] ----------+
                                                   |
                                                   v
                                      [Local Disk / Cloudinary Storage]
```
