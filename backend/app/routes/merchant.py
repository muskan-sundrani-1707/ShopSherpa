
import re

from flask import Blueprint, request, jsonify
from sqlalchemy.exc import IntegrityError

from flask_jwt_extended import (
    create_access_token,
    jwt_required,
    get_jwt_identity
)

from app.models import (
    db,
    User,
    Organization,
    Merchant,
    DeliveryRule,
    ReturnRule,
    Order,
    OrderItem
)

merchant_bp = Blueprint("merchant", __name__)


# ---------------- REGISTER MERCHANT ----------------

@merchant_bp.route("/register", methods=["POST"])
def register_merchant():

    data = request.get_json(silent=True) or {}

    required_fields = [
        "owner_name", "email", "password",
        "legal_name", "trade_name", "address",
        "pin_code", "support_email", "support_phone",
        "delivery_rules", "return_days", "return_conditions"
    ]

    missing = [
        field for field in required_fields
        if field not in data or data[field] in (None, "")
    ]

    if missing:
        return jsonify({
            "error": "Missing required fields",
            "fields": missing
        }), 400

    if not isinstance(data["delivery_rules"], list) or not data["delivery_rules"]:
        return jsonify({
            "error": "At least one delivery area is required"
        }), 400

    if not 2 <= len(data["legal_name"].strip()) <= 150:
        return jsonify({"error": "Invalid legal name"}), 400

    if not 2 <= len(data["trade_name"].strip()) <= 150:
        return jsonify({"error": "Invalid trade name"}), 400

    if not re.fullmatch(r"[1-9][0-9]{5}", str(data["pin_code"])):
        return jsonify({"error": "Invalid PIN code"}), 400

    if not isinstance(data["password"], str) or len(data["password"]) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    gstin = data.get("gstin") or None

    if gstin and not re.fullmatch(
        r"[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]",
        gstin
    ):
        return jsonify({"error": "Invalid GSTIN format"}), 400

    for rule in data["delivery_rules"]:

        if not isinstance(rule, dict):
            return jsonify({"error": "Invalid delivery rule"}), 400

        if not re.fullmatch(
            r"[1-9][0-9]{5}", str(rule.get("area_pin_code", ""))
        ):
            return jsonify({"error": "Invalid delivery PIN"}), 400

        if type(rule.get("delivery_days")) is not int or rule["delivery_days"] < 1:
            return jsonify({"error": "Invalid delivery days"}), 400

        charge = rule.get("delivery_charge")

        if type(charge) not in (int, float) or charge < 0:
            return jsonify({"error": "Invalid delivery charge"}), 400

    if type(data["return_days"]) is not int or data["return_days"] < 0:
        return jsonify({"error": "Invalid return days"}), 400

    try:

        user = User(
            name=data["owner_name"].strip(),
            email=data["email"].strip().lower()
        )

        user.set_password(data["password"])

        organization = Organization(
            name=data["trade_name"].strip()
        )

        db.session.add_all([user, organization])
        db.session.flush()

        merchant = Merchant(
            organization_id=organization.id,
            owner_user_id=user.id,
            legal_name=data["legal_name"].strip(),
            trade_name=data["trade_name"].strip(),
            gstin=gstin,
            address=data["address"].strip(),
            pin_code=str(data["pin_code"]),
            support_email=data["support_email"].strip().lower(),
            support_phone=str(data["support_phone"]),
            status="registered"
        )

        db.session.add(merchant)
        db.session.flush()

        for rule in data["delivery_rules"]:

            delivery = DeliveryRule(
                merchant_id=merchant.id,
                area_pin_code=str(rule["area_pin_code"]),
                delivery_days=rule["delivery_days"],
                delivery_charge=rule["delivery_charge"]
            )

            db.session.add(delivery)

        return_rule = ReturnRule(
            merchant_id=merchant.id,
            return_days=data["return_days"],
            conditions=data["return_conditions"]
        )

        db.session.add(return_rule)
        db.session.commit()

        return jsonify({
            "message": "Merchant registered successfully",
            "merchant_id": merchant.id,
            "status": merchant.status
        }), 201

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": "Email or GSTIN already registered"
        }), 409

    except Exception:
        db.session.rollback()

        return jsonify({
            "error": "Registration failed"
        }), 500


# ---------------- MERCHANT LOGIN ----------------

@merchant_bp.route("/login", methods=["POST"])
def login_merchant():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Invalid input"}), 400

    email = email.strip().lower()

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({
            "error": "Invalid email or password"
        }), 401

    access_token = create_access_token(
        identity=str(user.id)
    )

    return jsonify({
        "message": "Login successful",
        "access_token": access_token,
        "user_id": user.id
    }), 200


# ---------------- GET MERCHANT PROFILE ----------------

@merchant_bp.route("/profile", methods=["GET"])
@jwt_required()
def merchant_profile():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    return jsonify({
        "owner_name": user.name,
        "email": user.email,
        "legal_name": merchant.legal_name,
        "trade_name": merchant.trade_name,
        "gstin": merchant.gstin,
        "address": merchant.address,
        "pin_code": merchant.pin_code,
        "support_email": merchant.support_email,
        "support_phone": merchant.support_phone,
        "status": merchant.status
    }), 200


# ---------------- UPDATE MERCHANT PROFILE ----------------

@merchant_bp.route("/profile", methods=["PUT"])
@jwt_required()
def update_merchant_profile():

    data = request.get_json(silent=True)

    if not isinstance(data, dict) or not data:
        return jsonify({
            "error": "Please provide profile details"
        }), 400

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    allowed_fields = {
        "owner_name",
        "email",
        "legal_name",
        "trade_name",
        "gstin",
        "address",
        "pin_code",
        "support_email",
        "support_phone"
    }

    invalid_fields = set(data.keys()) - allowed_fields

    if invalid_fields:
        return jsonify({
            "error": "Invalid fields provided",
            "fields": list(invalid_fields)
        }), 400

    try:

        # OWNER NAME
        if "owner_name" in data:

            value = data["owner_name"]

            if not isinstance(value, str) or not 2 <= len(value.strip()) <= 150:
                return jsonify({"error": "Invalid owner name"}), 400

            user.name = value.strip()

        # EMAIL
        if "email" in data:

            value = data["email"]

            if not isinstance(value, str) or not re.fullmatch(
                r"[^@\s]+@[^@\s]+\.[^@\s]+",
                value.strip()
            ):
                return jsonify({"error": "Invalid email"}), 400

            email = value.strip().lower()

            existing_user = User.query.filter(
                User.email == email,
                User.id != user.id
            ).first()

            if existing_user:
                return jsonify({"error": "Email already registered"}), 409

            user.email = email

        # LEGAL NAME
        if "legal_name" in data:

            value = data["legal_name"]

            if not isinstance(value, str) or not 2 <= len(value.strip()) <= 150:
                return jsonify({"error": "Invalid legal name"}), 400

            merchant.legal_name = value.strip()

        # TRADE NAME
        if "trade_name" in data:

            value = data["trade_name"]

            if not isinstance(value, str) or not 2 <= len(value.strip()) <= 150:
                return jsonify({"error": "Invalid trade name"}), 400

            merchant.trade_name = value.strip()

            organization = db.session.get(
                Organization,
                merchant.organization_id
            )

            if organization:
                organization.name = value.strip()

        # GSTIN
        if "gstin" in data:

            value = data["gstin"]

            if value is not None and not isinstance(value, str):
                return jsonify({"error": "Invalid GSTIN"}), 400

            gstin = value.strip().upper() if value else None

            if gstin and not re.fullmatch(
                r"[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]",
                gstin
            ):
                return jsonify({"error": "Invalid GSTIN format"}), 400

            existing_merchant = Merchant.query.filter(
                Merchant.gstin == gstin,
                Merchant.id != merchant.id
            ).first() if gstin else None

            if existing_merchant:
                return jsonify({"error": "GSTIN already registered"}), 409

            merchant.gstin = gstin

        # ADDRESS
        if "address" in data:

            value = data["address"]

            if not isinstance(value, str) or not value.strip():
                return jsonify({"error": "Invalid address"}), 400

            merchant.address = value.strip()

        # PIN CODE
        if "pin_code" in data:

            value = str(data["pin_code"])

            if not re.fullmatch(r"[1-9][0-9]{5}", value):
                return jsonify({"error": "Invalid PIN code"}), 400

            merchant.pin_code = value

        # SUPPORT EMAIL
        if "support_email" in data:

            value = data["support_email"]

            if not isinstance(value, str) or not re.fullmatch(
                r"[^@\s]+@[^@\s]+\.[^@\s]+",
                value.strip()
            ):
                return jsonify({"error": "Invalid support email"}), 400

            merchant.support_email = value.strip().lower()

        # SUPPORT PHONE
        if "support_phone" in data:

            value = str(data["support_phone"])

            if not re.fullmatch(r"\+?[0-9]{10,15}", value):
                return jsonify({"error": "Invalid support phone"}), 400

            merchant.support_phone = value
                    # Update merchant status after required details are complete

        required_details = [
            user.name,
            user.email,
            merchant.legal_name,
            merchant.trade_name,
            merchant.address,
            merchant.pin_code,
            merchant.support_email,
            merchant.support_phone
        ]

        details_complete = all(
            value is not None and str(value).strip() != ""
            for value in required_details
        )

        if merchant.status == "registered" and details_complete:
            merchant.status = "details_complete"

        db.session.commit()

        return jsonify({
            "message": "Merchant profile updated successfully",
            "profile": {
                "owner_name": user.name,
                "email": user.email,
                "legal_name": merchant.legal_name,
                "trade_name": merchant.trade_name,
                "gstin": merchant.gstin,
                "address": merchant.address,
                "pin_code": merchant.pin_code,
                "support_email": merchant.support_email,
                "support_phone": merchant.support_phone,
                "status": merchant.status
            }
        }), 200

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": "Email or GSTIN already registered"
        }), 409

    except Exception:
        db.session.rollback()

        return jsonify({
            "error": "Unable to update merchant profile"
        }), 500

# ---------------- SUBMIT MERCHANT FOR REVIEW ----------------

@merchant_bp.route("/submit-review", methods=["POST"])
@jwt_required()
def submit_merchant_for_review():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({
            "error": "User not found"
        }), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({
            "error": "Merchant not found"
        }), 404

    # Check current merchant status
    if merchant.status != "details_complete":
        return jsonify({
            "error": "Merchant profile must be complete before submitting for review",
            "current_status": merchant.status
        }), 400

    # Check required profile details
    required_details = [
        user.name,
        user.email,
        merchant.legal_name,
        merchant.trade_name,
        merchant.address,
        merchant.pin_code,
        merchant.support_email,
        merchant.support_phone
    ]

    details_complete = all(
        value is not None and str(value).strip() != ""
        for value in required_details
    )

    if not details_complete:
        return jsonify({
            "error": "Some required profile details are missing"
        }), 400

    # Check delivery and return rules
    delivery_rules = DeliveryRule.query.filter_by(
        merchant_id=merchant.id
    ).first()

    return_rule = ReturnRule.query.filter_by(
        merchant_id=merchant.id
    ).first()

    if not delivery_rules or not return_rule:
        return jsonify({
            "error": "Delivery and return rules must be configured"
        }), 400

    # Submit for review
    try:
        merchant.status = "under_review"
        db.session.commit()

        return jsonify({
            "message": "Merchant submitted for review successfully",
            "status": merchant.status
        }), 200

    except Exception:
        db.session.rollback()

        return jsonify({
            "error": "Unable to submit merchant for review"
        }), 500
# ---------------- MERCHANT ORDERS ----------------

@merchant_bp.route("/orders", methods=["GET"])
@jwt_required()
def get_merchant_orders():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    order_items = OrderItem.query.filter_by(
        merchant_id=merchant.id
    ).order_by(OrderItem.id.desc()).all()

    orders = []

    for item in order_items:

        order = db.session.get(Order, item.order_id)

        orders.append({
            "order_item_id": item.id,
            "order_id": order.id,
            "customer_name": order.customer_name,
            "customer_email": order.customer_email,
            "product_name": item.product_name,
            "quantity": item.quantity,
            "subtotal": item.subtotal,
            "status": item.status,
            "created_at": order.created_at.isoformat() if order.created_at else None
        })

    return jsonify({
        "orders": orders
    }), 200
# ---------------- UPDATE ORDER ITEM STATUS ----------------

@merchant_bp.route("/orders/<int:item_id>/status", methods=["PUT"])
@jwt_required()
def update_order_item_status(item_id):

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")

    allowed_statuses = [
        "confirmed",
        "processing",
        "shipped",
        "out_for_delivery",
        "delivered",
        "cancelled"
    ]

    if new_status not in allowed_statuses:
        return jsonify({
            "error": "Invalid order status"
        }), 400

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    item = OrderItem.query.filter_by(
        id=item_id,
        merchant_id=merchant.id
    ).first()

    if not item:
        return jsonify({
            "error": "Order item not found"
        }), 404

    item.status = new_status
    db.session.commit()

    return jsonify({
        "message": "Order status updated successfully",
        "order_item_id": item.id,
        "status": item.status
    }), 200