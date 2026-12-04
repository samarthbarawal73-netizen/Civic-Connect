import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "ccai-dev-secret-change-me")

    # MySQL (production): set DATABASE_URL=mysql+pymysql://user:pass@host/db
    # Falls back to local SQLite so the app runs without a MySQL server.
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL",
        "sqlite:///" + os.path.join(BASE_DIR, "ccai.db"),
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    UPLOAD_FOLDER = os.path.join(BASE_DIR, "static", "uploads")
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5 MB
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

    CATEGORIES = {
        "pothole": {"label": "Pothole", "department": "Public Works"},
        "garbage": {"label": "Garbage / Waste", "department": "Sanitation"},
        "water_leakage": {"label": "Water Leakage", "department": "Water & Sewerage"},
        "streetlight": {"label": "Streetlight", "department": "Electrical Services"},
    }
