from flask import Blueprint, render_template, request, redirect, url_for, flash, current_app
from flask_login import login_required, current_user
from extensions import db
from models.complaint import Complaint
from models.user import User

bp = Blueprint("admin", __name__)

DEPARTMENTS = ["Public Works", "Sanitation", "Water & Sewerage", "Electrical Services"]
PRIORITIES = ["low", "medium", "high"]


def admin_required(f):
    from functools import wraps

    @wraps(f)
    def wrapper(*args, **kwargs):
        if not current_user.is_authenticated or current_user.role != "admin":
            flash("Admin access only.", "error")
            return redirect(url_for("citizen.index"))
        return f(*args, **kwargs)

    return wrapper


@bp.route("/admin")
@login_required
@admin_required
def dashboard():
    complaints = Complaint.query.order_by(Complaint.created_at.desc()).all()

    stats = {
        "total": len(complaints),
        "pending": sum(1 for c in complaints if c.status == "pending"),
        "assigned": sum(1 for c in complaints if c.status == "assigned"),
        "in_progress": sum(1 for c in complaints if c.status == "in_progress"),
        "resolved": sum(1 for c in complaints if c.status == "resolved"),
    }

    by_category = {}
    for c in complaints:
        by_category[c.category] = by_category.get(c.category, 0) + 1

    by_department = {}
    for c in complaints:
        d = c.department or "Unassigned"
        by_department[d] = by_department.get(d, 0) + 1

    return render_template(
        "admin.html",
        complaints=complaints,
        stats=stats,
        by_category=by_category,
        by_department=by_department,
        departments=DEPARTMENTS,
        priorities=PRIORITIES,
        categories=current_app.config["CATEGORIES"],
    )


@bp.route("/admin/assign/<int:cid>", methods=["POST"])
@login_required
@admin_required
def assign(cid):
    complaint = Complaint.query.get_or_404(cid)
    dept = request.form.get("department", "").strip()
    priority = request.form.get("priority", "medium").strip()
    if dept in DEPARTMENTS:
        complaint.department = dept
        if complaint.status == "pending":
            complaint.status = "assigned"
    if priority in PRIORITIES:
        complaint.priority = priority
    db.session.commit()
    flash(f"{complaint.complaint_id} updated.", "success")
    return redirect(url_for("admin.dashboard"))


@bp.route("/admin/users")
@login_required
@admin_required
def users():
    all_users = User.query.order_by(User.created_at.desc()).all()
    return render_template("admin_users.html", users=all_users)
