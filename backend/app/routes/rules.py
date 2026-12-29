
import math
import re

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import db, Merchant, DeliveryRule, ReturnRule

rules_bp = Blueprint("rules", __name__)

PIN_REGEX = re.compile(r"^[1-9][0-9]{5}$")


def _error(msg, status=400):
    return jsonify({"error": msg, "message": msg}), status


def get_current_merchant():
    user_id = get_jwt_identity()

    merchant = Merchant.query.filter_by(
        owner_user_id=int(user_id)
    ).first()

    return merchant


# =====================================
# DELIVERY RULES
# =====================================

@rules_bp.route("/delivery", methods=["GET"])
@jwt_required()
def get_delivery_rules():
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    rules = DeliveryRule.query.filter_by(
        merchant_id=merchant.id
    ).all()

    return jsonify({
        "delivery_rules": [
            {
                "id": rule.id,
                "area_pin_code": rule.area_pin_code,
                "delivery_days": rule.delivery_days,
                "delivery_charge": rule.delivery_charge
            }
            for rule in rules
        ]
    }), 200


@rules_bp.route("/delivery", methods=["POST"])
@jwt_required()
def add_delivery_rule():
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    data = request.get_json(silent=True) or {}

    pin_code = str(data.get("area_pin_code", "")).strip()
    delivery_days = data.get("delivery_days")
    delivery_charge = data.get("delivery_charge")

    if not pin_code or delivery_days is None or delivery_charge is None:
        return _error("All delivery fields are required", 400)

    if not PIN_REGEX.match(pin_code):
        return _error("Enter a valid 6-digit PIN code", 400)

    if isinstance(delivery_days, bool) or isinstance(delivery_charge, bool):
        return _error("Invalid delivery days or delivery charge", 400)

    try:
        delivery_days = int(delivery_days)
        delivery_charge = float(delivery_charge)

        if delivery_days <= 0 or not math.isfinite(delivery_charge) or delivery_charge < 0:
            raise ValueError()

    except (ValueError, TypeError):
        return _error("Invalid delivery days or delivery charge", 400)

    rule = DeliveryRule(
        merchant_id=merchant.id,
        area_pin_code=pin_code,
        delivery_days=delivery_days,
        delivery_charge=round(delivery_charge, 2)
    )

    try:
        db.session.add(rule)
        db.session.commit()
    except Exception:
        db.session.rollback()
        return _error("Unable to save delivery rule", 500)

    return jsonify({
        "message": "Delivery rule added successfully",
        "rule": {
            "id": rule.id,
            "area_pin_code": rule.area_pin_code,
            "delivery_days": rule.delivery_days,
            "delivery_charge": rule.delivery_charge
        }
    }), 201


@rules_bp.route("/delivery/<int:rule_id>", methods=["PUT"])
@jwt_required()
def update_delivery_rule(rule_id):
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    rule = DeliveryRule.query.filter_by(
        id=rule_id,
        merchant_id=merchant.id
    ).first()

    if not rule:
        return jsonify({"message": "Delivery rule not found"}), 404

    data = request.get_json(silent=True) or {}

    pin_code = str(
        data.get("area_pin_code", rule.area_pin_code)
    ).strip()

    raw_days = data.get("delivery_days", rule.delivery_days)
    raw_charge = data.get("delivery_charge", rule.delivery_charge)

    if isinstance(raw_days, bool) or isinstance(raw_charge, bool):
        return _error("Invalid delivery rule details", 400)

    try:
        delivery_days = int(raw_days)
        delivery_charge = float(raw_charge)

        if (
            not PIN_REGEX.match(pin_code)
            or delivery_days <= 0
            or not math.isfinite(delivery_charge)
            or delivery_charge < 0
        ):
            raise ValueError()

    except (ValueError, TypeError):
        return _error("Invalid delivery rule details", 400)

    rule.area_pin_code = pin_code
    rule.delivery_days = delivery_days
    rule.delivery_charge = round(delivery_charge, 2)

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return _error("Unable to update delivery rule", 500)

    return jsonify({"message": "Delivery rule updated successfully"}), 200


@rules_bp.route("/delivery/<int:rule_id>", methods=["DELETE"])
@jwt_required()
def delete_delivery_rule(rule_id):
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    rule = DeliveryRule.query.filter_by(
        id=rule_id,
        merchant_id=merchant.id
    ).first()

    if not rule:
        return jsonify({"message": "Delivery rule not found"}), 404

    db.session.delete(rule)
    db.session.commit()

    return jsonify({"message": "Delivery rule deleted successfully"}), 200


# =====================================
# RETURN RULES
# =====================================

@rules_bp.route("/return", methods=["GET"])
@jwt_required()
def get_return_rules():
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    rules = ReturnRule.query.filter_by(
        merchant_id=merchant.id
    ).all()

    return jsonify({
        "return_rules": [
            {
                "id": rule.id,
                "return_days": rule.return_days,
                "conditions": rule.conditions
            }
            for rule in rules
        ]
    }), 200


@rules_bp.route("/return", methods=["POST"])
@jwt_required()
def add_return_rule():
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    data = request.get_json(silent=True) or {}

    return_days = data.get("return_days")
    raw_conditions = data.get("conditions", "")
    conditions = raw_conditions.strip() if isinstance(raw_conditions, str) else ""

    if return_days is None or not conditions:
        return _error("All return fields are required", 400)

    if isinstance(return_days, bool):
        return _error("Invalid return days", 400)

    try:
        return_days = int(return_days)

        if return_days < 0:
            raise ValueError()

    except (ValueError, TypeError):
        return _error("Invalid return days", 400)

    rule = ReturnRule(
        merchant_id=merchant.id,
        return_days=return_days,
        conditions=conditions
    )

    try:
        db.session.add(rule)
        db.session.commit()
    except Exception:
        db.session.rollback()
        return _error("Unable to save return rule", 500)

    return jsonify({
        "message": "Return rule added successfully",
        "rule": {
            "id": rule.id,
            "return_days": rule.return_days,
            "conditions": rule.conditions
        }
    }), 201


@rules_bp.route("/return/<int:rule_id>", methods=["PUT"])
@jwt_required()
def update_return_rule(rule_id):
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    rule = ReturnRule.query.filter_by(
        id=rule_id,
        merchant_id=merchant.id
    ).first()

    if not rule:
        return jsonify({"message": "Return rule not found"}), 404

    data = request.get_json(silent=True) or {}

    raw_days = data.get("return_days", rule.return_days)
    raw_conditions = data.get("conditions", rule.conditions)

    if isinstance(raw_days, bool) or not isinstance(raw_conditions, str):
        return _error("Invalid return rule details", 400)

    try:
        return_days = int(raw_days)
        conditions = raw_conditions.strip()

        if return_days < 0 or not conditions:
            raise ValueError()

    except (ValueError, TypeError):
        return _error("Invalid return rule details", 400)

    rule.return_days = return_days
    rule.conditions = conditions

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        return _error("Unable to update return rule", 500)

    return jsonify({"message": "Return rule updated successfully"}), 200


@rules_bp.route("/return/<int:rule_id>", methods=["DELETE"])
@jwt_required()
def delete_return_rule(rule_id):
    merchant = get_current_merchant()

    if not merchant:
        return jsonify({"message": "Merchant not found"}), 404

    rule = ReturnRule.query.filter_by(
        id=rule_id,
        merchant_id=merchant.id
    ).first()

    if not rule:
        return jsonify({"message": "Return rule not found"}), 404

    db.session.delete(rule)
    db.session.commit()

    return jsonify({"message": "Return rule deleted successfully"}), 200
