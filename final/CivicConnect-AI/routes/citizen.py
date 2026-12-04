import os
import uuid
from datetime import datetime
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify, current_app
from flask_login import login_required, current_user
from extensions import db
from models.complaint import Complaint
from ai.classifier import classify, CATEGORIES as AI_CATS

bp = Blueprint("citizen", __name__)

STATUS_LABELS = {
    "pending": "Pending",
    "assigned": "Assigned",
    "in_progress": "In Progress",
    "resolved": "Resolved",
}


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in current_app.config["ALLOWED_EXTENSIONS"]


def next_complaint_id():
    year = datetime.utcnow().year
    prefix = f"CCAI-{year}-"
    last = Complaint.query.filter(Complaint.complaint_id.like(prefix + "%")).order_by(
        Complaint.complaint_id.desc()
    ).first()
    seq = int(last.complaint_id.rsplit("-", 1)[1]) + 1 if last else 1
    return f"{prefix}{seq:03d}"


@bp.route("/")
def index():
    return render_template("index.html")


@bp.route("/api/classify", methods=["POST"])
def api_classify():
    data = request.get_json(force=True)
    result = classify(data.get("title", ""), data.get("description", ""), data.get("filename", ""))
    return jsonify(result)


@bp.route("/report", methods=["GET", "POST"])
@login_required
def report():
    categories = current_app.config["CATEGORIES"]
    if request.method == "POST":
        title = request.form.get("title", "").strip()
        description = request.form.get("description", "").strip()
        category = request.form.get("category", "")
        location_text = request.form.get("location_text", "").strip()
        lat = request.form.get("latitude", type=float)
        lng = request.form.get("longitude", type=float)

        if not title or not description:
            flash("Title and description are required.", "error")
            return render_template("report.html", categories=categories)

        # AI classification: use prediction unless the citizen corrected it
        file = request.files.get("image")
        filename = file.filename if file else ""
        prediction = classify(title, description, filename)
        if not category or category == "auto":
            category = prediction["category"] or "pothole"
        if category not in AI_CATS:
            flash("Invalid category.", "error")
            return render_template("report.html", categories=categories)

        image_path = None
        if file and file.filename and allowed_file(file.filename):
            ext = file.filename.rsplit(".", 1)[1].lower()
            fname = f"{uuid.uuid4().hex}.{ext}"
            file.save(os.path.join(current_app.config["UPLOAD_FOLDER"], fname))
            image_path = f"uploads/{fname}"
        elif file and file.filename:
            flash("Image type not allowed (png/jpg/jpeg/webp only). Complaint saved without it.", "error")

        dept = current_app.config["CATEGORIES"][category]["department"]
        complaint = Complaint(
            complaint_id=next_complaint_id(),
            title=title,
            description=description,
            category=category,
            image_path=image_path,
            location_text=location_text or None,
            latitude=lat,
            longitude=lng,
            department=dept,
            status="assigned",
            citizen_id=current_user.id,
        )
        db.session.add(complaint)
        db.session.commit()
        flash(f"Complaint {complaint.complaint_id} submitted successfully! Routed to {dept}.", "success")
        return redirect(url_for("citizen.track", cid=complaint.complaint_id))
    return render_template("report.html", categories=categories)


@bp.route("/complaints")
@login_required
def complaints():
    q = request.args.get("q", "").strip()
    cat = request.args.get("category", "")
    query = Complaint.query
    if q:
        query = query.filter(
            or_(
                Complaint.title.ilike(f"%{q}%"),
                Complaint.description.ilike(f"%{q}%"),
                Complaint.complaint_id.ilike(f"%{q}%"),
                Complaint.location_text.ilike(f"%{q}%"),
            )
        )
    if cat:
        query = query.filter_by(category=cat)
    items = query.order_by(Complaint.created_at.desc()).limit(200).all()
    # Hide reporter identity on the public browse view
    points = [
        {
            "complaint_id": c.complaint_id,
            "title": c.title,
            "status": c.status,
            "category": c.category,
            "latitude": c.latitude,
            "longitude": c.longitude,
        }
        for c in items
    ]
    return render_template(
        "complaints.html",
        complaints=items,
        points=points,
        categories=current_app.config["CATEGORIES"],
        status_labels=STATUS_LABELS,
        q=q,
        cat=cat,
    )


@bp.route("/track/<cid>")
@login_required
def track(cid):
    complaint = Complaint.query.filter_by(complaint_id=cid).first_or_404()
    # Citizens can only track their own complaints; staff can track any
    if current_user.role == "citizen" and complaint.citizen_id != current_user.id:
        flash("You can only track your own complaints.", "error")
        return redirect(url_for("citizen.complaints"))
    return render_template(
        "track.html",
        complaint=complaint,
        categories=current_app.config["CATEGORIES"],
        status_labels=STATUS_LABELS,
    )


@bp.route("/my-complaints")
@login_required
def my_complaints():
    items = Complaint.query.filter_by(citizen_id=current_user.id).order_by(
        Complaint.created_at.desc()
    ).all()
    return render_template(
        "my_complaints.html",
        complaints=items,
        categories=current_app.config["CATEGORIES"],
        status_labels=STATUS_LABELS,
    )
