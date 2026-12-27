
from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)

from app.models import db, User, Merchant,Organization,DeliveryRule,ReturnRule

admin_bp = Blueprint("admin", __name__)


# ---------------- ADMIN LOGIN ----------------

@admin_bp.route("/login", methods=["POST"])
def admin_login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({
            "error": "Invalid email or password"
        }), 401

    if user.role != "platform_operator":
        return jsonify({
            "error": "Access denied. Admin account required."
        }), 403

    access_token = create_access_token(
        identity=str(user.id)
    )

    return jsonify({
        "message": "Admin login successful",
        "access_token": access_token,
        "role": user.role
    }), 200


# ---------------- ADMIN DASHBOARD DATA ----------------

@admin_bp.route("/dashboard", methods=["GET"])
@jwt_required()
def admin_dashboard():

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user or user.role != "platform_operator":
        return jsonify({
            "error": "Admin access required"
        }), 403

    merchant_counts = {
        "registered": Merchant.query.filter_by(status="registered").count(),
        "details_complete": Merchant.query.filter_by(status="details_complete").count(),
        "under_review": Merchant.query.filter_by(status="under_review").count(),
        "active": Merchant.query.filter_by(status="active").count()
    }

    return jsonify({
        "message": "Admin dashboard data fetched successfully",
        "merchant_counts": merchant_counts
    }), 200

# ---------------- PENDING MERCHANT APPLICATIONS ----------------

@admin_bp.route("/merchants/pending", methods=["GET"])
@jwt_required()
def pending_merchants():

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user or user.role != "platform_operator":
        return jsonify({
            "error": "Admin access required"
        }), 403

    merchants = Merchant.query.filter_by(
        status="under_review"
    ).all()

    merchant_list = []

    for merchant in merchants:
        owner = db.session.get(User, merchant.owner_user_id)

        merchant_list.append({
            "id": merchant.id,
            "owner_name": owner.name if owner else None,
            "email": owner.email if owner else None,
            "legal_name": merchant.legal_name,
            "trade_name": merchant.trade_name,
            "address": merchant.address,
            "pin_code": merchant.pin_code,
            "support_email": merchant.support_email,
            "support_phone": merchant.support_phone,
            "status": merchant.status
        })

    return jsonify({
        "message": "Pending merchant applications fetched successfully",
        "total": len(merchant_list),
        "merchants": merchant_list
    }), 200

# ---------------- ALL MERCHANTS ----------------

@admin_bp.route("/merchants", methods=["GET"])
@jwt_required()
def all_merchants():

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user or user.role != "platform_operator":
        return jsonify({
            "error": "Admin access required"
        }), 403

    merchants = Merchant.query.order_by(
        Merchant.id.desc()
    ).all()

    merchant_list = []

    for merchant in merchants:
        owner = db.session.get(User, merchant.owner_user_id)

        merchant_list.append({
            "id": merchant.id,
            "owner_name": owner.name if owner else None,
            "email": owner.email if owner else None,
            "legal_name": merchant.legal_name,
            "trade_name": merchant.trade_name,
            "address": merchant.address,
            "pin_code": merchant.pin_code,
            "support_email": merchant.support_email,
            "support_phone": merchant.support_phone,
            "status": merchant.status
        })

    return jsonify({
        "message": "All merchants fetched successfully",
        "total": len(merchant_list),
        "merchants": merchant_list
    }), 200


# ---------------- APPROVE MERCHANT ----------------

@admin_bp.route("/merchants/<int:merchant_id>/approve", methods=["POST"])
@jwt_required()
def approve_merchant(merchant_id):

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    # Only platform operator can approve
    if not user or user.role != "platform_operator":
        return jsonify({
            "error": "Admin access required"
        }), 403

    merchant = db.session.get(Merchant, merchant_id)

    if not merchant:
        return jsonify({
            "error": "Merchant not found"
        }), 404

    if merchant.status != "under_review":
        return jsonify({
            "error": "Only merchants under review can be approved",
            "current_status": merchant.status
        }), 400

    try:
        merchant.status = "active"
        db.session.commit()

        return jsonify({
            "message": "Merchant approved successfully",
            "merchant_id": merchant.id,
            "status": merchant.status
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "error": "Unable to approve merchant"
        }), 500

# ---------------- GET MERCHANT DETAILS ----------------

@admin_bp.route("/merchants/<int:merchant_id>", methods=["GET"])
@jwt_required()
def get_merchant_details(merchant_id):

    user_id = int(get_jwt_identity())
    admin = db.session.get(User, user_id)

    if not admin or admin.role != "platform_operator":
        return jsonify({"error": "Admin access required"}), 403

    merchant = db.session.get(Merchant, merchant_id)

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    owner = db.session.get(User, merchant.owner_user_id)

    organization = db.session.get(
        Organization,
        merchant.organization_id
    )

    delivery_rules = DeliveryRule.query.filter_by(
        merchant_id=merchant.id
    ).all()

    return_rule = ReturnRule.query.filter_by(
        merchant_id=merchant.id
    ).first()

    return jsonify({
        "merchant": {
            "id": merchant.id,
            "owner_name": owner.name if owner else None,
            "email": owner.email if owner else None,
            "legal_name": merchant.legal_name,
            "trade_name": merchant.trade_name,
            "organization": organization.name if organization else None,
            "gstin": merchant.gstin,
            "address": merchant.address,
            "pin_code": merchant.pin_code,
            "support_email": merchant.support_email,
            "support_phone": merchant.support_phone,
            "status": merchant.status,

            "delivery_rules": [
                {
                    "area_pin_code": rule.area_pin_code,
                    "delivery_days": rule.delivery_days,
                    "delivery_charge": rule.delivery_charge
                }
                for rule in delivery_rules
            ],

            "return_rule": {
                "return_days": return_rule.return_days,
                "conditions": return_rule.conditions
            } if return_rule else None
        }
    }), 200

# ---------------- ACTIVATE / DEACTIVATE MERCHANT ----------------

@admin_bp.route("/merchants/<int:merchant_id>/status", methods=["PUT"])
@jwt_required()
def update_merchant_status(merchant_id):

    user_id = int(get_jwt_identity())
    admin = db.session.get(User, user_id)

    if not admin or admin.role != "platform_operator":
        return jsonify({
            "error": "Admin access required"
        }), 403

    merchant = db.session.get(Merchant, merchant_id)

    if not merchant:
        return jsonify({
            "error": "Merchant not found"
        }), 404

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")

    if new_status not in ["active", "inactive"]:
        return jsonify({
            "error": "Status must be active or inactive"
        }), 400

    if merchant.status not in ["active", "inactive"]:
        return jsonify({
            "error": "Only active or inactive merchants can be updated",
            "current_status": merchant.status
        }), 400

    try:
        merchant.status = new_status
        db.session.commit()

        return jsonify({
            "message": "Merchant status updated successfully",
            "merchant_id": merchant.id,
            "status": merchant.status
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "error": "Unable to update merchant status"
        }), 500
