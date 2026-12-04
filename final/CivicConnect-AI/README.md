# CivicConnect AI

**Report. Resolve. Transform Your City.**

A Flask + MySQL web platform where citizens report civic issues (potholes, garbage, water leakage, streetlight outages) with photos and GPS, AI classifies the complaint, admins assign it to a department, and departments update progress until resolution — all trackable by the citizen.

## Quick Start

```bash
pip install -r requirements.txt
python app.py
```

Runs on http://127.0.0.1:5000 (SQLite by default — no MySQL needed for the demo).

### Using MySQL

```bash
# Windows
set DATABASE_URL=mysql+pymysql://root:YOURPASSWORD@localhost/civicconnect
# or create a .env / export in your shell
python app.py
```

Create the database first: `CREATE DATABASE civicconnect;`

## Demo Accounts (auto-seeded on first run)

| Role | Login | Password |
|---|---|---|
| Citizen | citizen@demo.com | citizen123 |
| Admin | admin@demo.com | admin123 |
| Dept — Public Works | pw@demo.com | dept123 |
| Dept — Sanitation | san@demo.com | dept123 |
| Dept — Water & Sewerage | water@demo.com | dept123 |
| Dept — Electrical | elec@demo.com | dept123 |

## Workflow

1. **Citizen** registers/logs in → `/report` → uploads photo, picks location on Leaflet map, AI predicts category (correctable) → gets ID like `CCAI-2026-001`.
2. **Admin** → `/admin` → assigns department + priority.
3. **Department officer** → `/department` → sees only assigned complaints → Start Work → upload completion photo → Mark Resolved.
4. **Citizen** → `/track/CCAI-2026-001` or `/complaints` → follows the status timeline.

## Structure

```
CivicConnect-AI/
├── app.py               # app factory + demo seed
├── config.py            # config (MySQL via DATABASE_URL, SQLite fallback)
├── requirements.txt
├── extensions.py        # db + login_manager
├── models/              # User, Complaint
├── routes/              # auth, citizen, admin, department
├── templates/           # Jinja pages
├── static/css, js, uploads/
└── ai/classifier.py     # heuristic classifier (swap for real model)
```

## Notes

- Image uploads restricted to png/jpg/jpeg/webp, max 5 MB.
- Browse/track pages hide reporter identity.
- `ai/classifier.py` is a keyword heuristic — replace `classify()` with a real vision model (CLIP / fine-tuned CNN) without changing callers.
