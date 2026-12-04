from extensions import db


class Complaint(db.Model):
    __tablename__ = "complaints"

    id = db.Column(db.Integer, primary_key=True)
    complaint_id = db.Column(db.String(20), unique=True, nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(40), nullable=False)
    image_path = db.Column(db.String(255), nullable=True)
    location_text = db.Column(db.String(255), nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    status = db.Column(db.String(20), nullable=False, default="pending")  # pending | assigned | in_progress | resolved
    priority = db.Column(db.String(10), nullable=False, default="medium")  # low | medium | high
    department = db.Column(db.String(80), nullable=True)
    citizen_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    resolution_notes = db.Column(db.Text, nullable=True)
    completion_photo = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    updated_at = db.Column(db.DateTime, server_default=db.func.now(), onupdate=db.func.now())
    resolved_at = db.Column(db.DateTime, nullable=True)
