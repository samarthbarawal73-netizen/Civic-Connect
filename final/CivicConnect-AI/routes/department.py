import os
import uuid
from datetime import datetime
from flask import Blueprint, render_template, request, redirect, url_for, flash, current_app
from flask_login import login_required, current_user
from extensions import db
from models.complaint import Complaint

bp = Blueprint("department", __name__)

STATUS_FLOW = ["assigned", "in_progress", "resolved"]


def dept_required(f):
    from functools import wraps

    @wraps(f)
    def wrapper(*args, **kwargs):
        if not current_user.is_authenticated or current_user.role != "department":
            flash("Department access only.", "error")
            return redirect(url_for("citizen.index"))
        return f(*args, **kwargs)

    return wrapper


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in current_app.config["ALLOWED_EXTENSIONS"]


@bp.route("/department")
@login_required
@dept_required
def dashboard():
    dept = current_user.department
    complaints = (
        Complaint.query.filter_by(department=dept)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    stats = {
        "total": len(complaints),
        "assigned": sum(1 for c in complaints if c.status == "assigned"),
        "in_progress": sum(1 for c in complaints if c.status == "in_progress"),
        "resolved": sum(1 for c in complaints if c.status == "resolved"),
    }
    return render_template(
        "department.html",
        complaints=complaints,
        stats=stats,
        department=dept,
        categories=current_app.config["CATEGORIES"],
    )


@bp.route("/department/update/<int:cid>", methods=["POST"])
@login_required
@dept_required
def update(cid):
    complaint = Complaint.query.get_or_404(cid)
    if complaint.department != current_user.department:
        flash("This complaint is not assigned to your department.", "error")
        return redirect(url_for("department.dashboard"))

    action = request.form.get("action", "")
    notes = request.form.get("notes", "").strip()

    if action == "start":
        complaint.status = "in_progress"
    elif action == "resolve":
        complaint.status = "resolved"
        complaint.resolved_at = datetime.utcnow()
    elif action == "reopen":
        complaint.status = "in_progress"
        complaint.resolved_at = None

    if notes:
        complaint.resolution_notes = notes

    photo = request.files.get("completion_photo")
    if photo and photo.filename and allowed_file(photo.filename):
        ext = photo.filename.rsplit(".", 1)[1].lower()
        fname = f"done_{uuid.uuid4().hex}.{ext}"
        photo.save(os.path.join(current_app.config["UPLOAD_FOLDER"], fname))
        complaint.completion_photo = f"uploads/{fname}"
    elif photo and photo.filename:
        flash("Completion photo type not allowed.", "error")

    db.session.commit()
    flash(f"{complaint.complaint_id} updated to {complaint.status.replace('_', ' ')}.", "success")
    return redirect(url_for("department.dashboard"))
