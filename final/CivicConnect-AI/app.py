import os
from flask import Flask
from config import Config
from extensions import db, login_manager


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    db.init_app(app)
    login_manager.init_app(app)

    from models.user import User

    @login_manager.user_loader
    def load_user(user_id):
        return db.session.get(User, int(user_id))

    from routes import auth, citizen, admin, department
    app.register_blueprint(auth.bp)
    app.register_blueprint(citizen.bp)
    app.register_blueprint(admin.bp)
    app.register_blueprint(department.bp)

    with app.app_context():
        db.create_all()
        seed_demo_accounts()
        seed_demo_complaints()

    return app


def seed_demo_complaints():
    """Seed one complaint per category so every department has live work."""
    from models.user import User
    from models.complaint import Complaint
    from extensions import db as _db
    from datetime import datetime, timedelta
    from config import Config

    citizen = User.query.filter_by(role="citizen").first()
    if not citizen:
        return

    existing = {
        c.category
        for c in Complaint.query.filter(Complaint.status != "resolved").all()
    }
    seeds = [
        ("pothole", "Large pothole on MG Road", "Deep pothole near the market causing traffic and accident risk.", "MG Road, Sector 12", 28.6139, 77.2090, "in_progress", "high"),
        ("garbage", "Overflowing garbage bins at bus stand", "Garbage bins overflowing for three days, foul smell spreading.", "Bus Stand, Main Bazaar", 28.6358, 77.2241, "assigned", "medium"),
        ("water_leakage", "Water leaking from pipeline", "Water gushing from a broken pipeline, road flooded near temple.", "Lake View Rd, near Temple", 28.6426, 77.2272, "assigned", "high"),
        ("streetlight", "Streetlight not working", "Streetlight dark on the footpath behind Central Park at night.", "Central Park, Block C", 28.6315, 77.2167, "in_progress", "low"),
    ]

    year = datetime.utcnow().year
    prefix = f"CCAI-{year}-"
    last = Complaint.query.filter(Complaint.complaint_id.like(prefix + "%")).order_by(
        Complaint.complaint_id.desc()
    ).first()
    seq = int(last.complaint_id.rsplit("-", 1)[1]) if last else 0

    now = datetime.utcnow()
    added = False
    for cat, title, desc, loc, lat, lng, status, priority in seeds:
        if cat in existing:
            continue
        seq += 1
        dept = Config.CATEGORIES[cat]["department"]
        c = Complaint(
            complaint_id=f"{prefix}{seq:03d}",
            title=title,
            description=desc,
            category=cat,
            location_text=loc,
            latitude=lat,
            longitude=lng,
            department=dept,
            status=status,
            priority=priority,
            citizen_id=citizen.id,
            created_at=now - timedelta(hours=seq * 5),
            resolved_at=(now - timedelta(hours=2)) if status == "resolved" else None,
            resolution_notes="Pole replaced and tested." if status == "resolved" else None,
        )
        _db.session.add(c)
        added = True
    if added:
        _db.session.commit()


def seed_demo_accounts():
    """Create demo accounts on first run so the workflow can be tested immediately."""
    from models.user import User
    from extensions import db as _db

    if User.query.count() > 0:
        return

    demo = [
        ("citizen", "citizen", "citizen@demo.com", "citizen123", "citizen", None),
        ("admin", "admin", "admin@demo.com", "admin123", "admin", None),
        ("publicworks", "Public Works Officer", "pw@demo.com", "dept123", "department", "Public Works"),
        ("sanitation", "Sanitation Officer", "san@demo.com", "dept123", "department", "Sanitation"),
        ("water", "Water Officer", "water@demo.com", "dept123", "department", "Water & Sewerage"),
        ("electrical", "Electrical Officer", "elec@demo.com", "dept123", "department", "Electrical Services"),
    ]
    for username, _name, email, pw, role, dept in demo:
        u = User(username=username, email=email, role=role, department=dept)
        u.set_password(pw)
        _db.session.add(u)
    _db.session.commit()


app = create_app()

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
