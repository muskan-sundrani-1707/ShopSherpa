
from flask import Blueprint, request, jsonify, current_app
from app.models import db, Order, OrderItem, Product, Merchant, CustomerOTP

import hashlib
import json
import math
import os
import re
import secrets
import urllib.error
import urllib.request
import resend

from datetime import datetime, timedelta, timezone
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired


order_bp = Blueprint("order", __name__)

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_REGEX = re.compile(r"^\+?[0-9]{10,15}$")


def _safe_str(value):
    return value.strip() if isinstance(value, str) else ""


def _utc_now_naive():
    """Return current UTC time as a naive datetime to match existing DB columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


# ---------------- SEND OTP EMAIL ----------------

def _build_otp_email_html(otp):
    return f"""
        <div style="font-family: Arial, sans-serif;">
            <h2>ShopSherpa Email Verification</h2>
            <p>Your email verification OTP is:</p>
            <h1 style="letter-spacing: 5px;">{otp}</h1>
            <p>This OTP is valid for 5 minutes.</p>
            <p>Please do not share this OTP with anyone.</p>
            <br>
            <p>Regards,<br>ShopSherpa Team</p>
        </div>
    """


def _send_via_brevo(receiver_email, subject, html_body, api_key):
    sender_email = (
        os.environ.get("BREVO_SENDER_EMAIL")
        or os.environ.get("MAIL_USERNAME")
    )
    if not sender_email:
        raise ValueError("BREVO_SENDER_EMAIL is missing")

    payload = {
        "sender": {
            "name": os.environ.get("BREVO_SENDER_NAME", "ShopSherpa"),
            "email": sender_email,
        },
        "to": [{"email": receiver_email}],
        "subject": subject,
        "htmlContent": html_body,
    }
    req = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "accept": "application/json",
            "content-type": "application/json",
            "api-key": api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status >= 400:
                raise RuntimeError(f"Brevo API error: HTTP {resp.status}")
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Brevo API error ({exc.code}): {err_body}") from exc

    current_app.logger.info("OTP email submitted to Brevo successfully")


def _send_via_resend(receiver_email, subject, html_body, api_key):
    resend.api_key = api_key
    sender_email = os.environ.get("RESEND_FROM_EMAIL", "onboarding@resend.dev")
    params = {
        "from": sender_email,
        "to": [receiver_email],
        "subject": subject,
        "html": html_body,
    }
    resend.Emails.send(params)
    current_app.logger.info("OTP email submitted to Resend successfully")


def send_otp_email(receiver_email, otp):
    subject = "ShopSherpa - Email Verification OTP"
    html_body = _build_otp_email_html(otp)

    brevo_api_key = os.environ.get("BREVO_API_KEY")
    if brevo_api_key:
        _send_via_brevo(receiver_email, subject, html_body, brevo_api_key)
        return

    resend_api_key = os.environ.get("RESEND_API_KEY")
    if resend_api_key:
        _send_via_resend(receiver_email, subject, html_body, resend_api_key)
        return

    raise ValueError("Email provider not configured (set BREVO_API_KEY or RESEND_API_KEY)")


# ---------------- REQUEST ORDER OTP ----------------


@order_bp.route("/request-otp", methods=["POST"])
def request_order_otp():

    data = request.get_json(silent=True) or {}
    email = _safe_str(data.get("email")).lower()

    if not email or len(email) > 150 or not EMAIL_REGEX.match(email):
        return jsonify({
            "error": "Please enter a valid email address"
        }), 400

    try:
        # Check whether the email has a previous order
        existing_order = Order.query.filter(
            db.func.lower(Order.customer_email) == email
        ).first()

        if not existing_order:
            return jsonify({
                "message": "If orders exist for this email, an OTP will be sent."
            }), 200

        # Generate secure 6-digit OTP
        otp = str(secrets.randbelow(900000) + 100000)

        otp_hash = hashlib.sha256(
            otp.encode()
        ).hexdigest()

        # Remove previous OTP records
        CustomerOTP.query.filter_by(email=email).delete()

        otp_record = CustomerOTP(
            email=email,
            otp_hash=otp_hash,
            expires_at=_utc_now_naive() + timedelta(minutes=5),
            attempts=0,
            verified=False
        )

        db.session.add(otp_record)
        db.session.flush()

        # Send OTP email
        send_otp_email(email, otp)

        db.session.commit()

        return jsonify({
            "message": "If orders exist for this email, an OTP will be sent."
        }), 200

    except Exception as e:
        db.session.rollback()

        current_app.logger.exception(
            "Customer OTP request failed"
        )

        return jsonify({
            "error": "Unable to send verification email. Please try again."
        }), 500

# ---------------- VERIFY ORDER OTP ----------------

@order_bp.route("/verify-otp", methods=["POST"])
def verify_order_otp():

    data = request.get_json(silent=True) or {}

    email = _safe_str(data.get("email")).lower()
    otp = _safe_str(data.get("otp"))

    if not email or not EMAIL_REGEX.match(email) or len(otp) != 6 or not otp.isdigit():
        return jsonify({
            "error": "Valid email and 6-digit OTP are required"
        }), 400

    otp_record = CustomerOTP.query.filter_by(
        email=email,
        verified=False
    ).first()

    if not otp_record:
        return jsonify({
            "error": "Invalid or expired OTP"
        }), 400

    if otp_record.expires_at <= _utc_now_naive():
        db.session.delete(otp_record)
        db.session.commit()

        return jsonify({
            "error": "OTP has expired. Please request a new one."
        }), 400

    if otp_record.attempts >= 5:
        db.session.delete(otp_record)
        db.session.commit()

        return jsonify({
            "error": "Too many attempts. Please request a new OTP."
        }), 429

    submitted_hash = hashlib.sha256(
        otp.encode()
    ).hexdigest()

    if not secrets.compare_digest(
        submitted_hash,
        otp_record.otp_hash
    ):
        otp_record.attempts += 1

        if otp_record.attempts >= 5:
            db.session.delete(otp_record)
            db.session.commit()

            return jsonify({
                "error": "Too many incorrect attempts. Please request a new OTP."
            }), 429

        db.session.commit()

        remaining = 5 - otp_record.attempts
        return jsonify({
            "error": f"Incorrect OTP. {remaining} attempt{'s' if remaining != 1 else ''} remaining."
        }), 400

    # Generate signed verification token
    serializer = URLSafeTimedSerializer(
        current_app.config["JWT_SECRET_KEY"],
        salt="customer-order-history"
    )

    verification_token = serializer.dumps({
        "email": email
    })

    db.session.delete(otp_record)
    db.session.commit()

    return jsonify({
        "message": "Email verified successfully",
        "verification_token": verification_token
    }), 200


# ---------------- CUSTOMER MY ORDERS ----------------

@order_bp.route("/my-orders", methods=["GET"])
def get_my_orders():

    auth_header = request.headers.get("Authorization", "")

    if not auth_header.startswith("Bearer "):
        return jsonify({
            "error": "Email verification required"
        }), 401

    verification_token = auth_header.split(" ", 1)[1]

    serializer = URLSafeTimedSerializer(
        current_app.config["JWT_SECRET_KEY"],
        salt="customer-order-history"
    )

    try:
        token_data = serializer.loads(
            verification_token,
            max_age=900
        )

        email = token_data.get("email")

        if not email:
            return jsonify({
                "error": "Invalid verification token"
            }), 401

    except SignatureExpired:
        return jsonify({
            "error": "Verification expired. Please verify your email again."
        }), 401

    except BadSignature:
        return jsonify({
            "error": "Invalid verification token"
        }), 401

    orders = Order.query.filter(
        db.func.lower(Order.customer_email) == email.lower()
    ).order_by(
        Order.created_at.desc()
    ).all()

    result = []

    for order in orders:

        order_items = []

        for item in order.items:
            order_items.append({
                "product_id": item.product_id,
                "product_name": item.product_name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "subtotal": item.subtotal,

                # Individual merchant-updated product status
                "status": item.status
            })

        result.append({
            "order_id": order.id,
            "total_amount": order.total_amount,
            "status": order.status,
            "created_at": (
                order.created_at.isoformat()
                if order.created_at else None
            ),
            "items": order_items
        })

    return jsonify({
        "orders": result,
        "total_orders": len(result)
    }), 200


# ---------------- CHECKOUT / PLACE ORDER ----------------

@order_bp.route("/checkout", methods=["POST"])
def place_order():

    data = request.get_json(silent=True) or {}

    customer_name = _safe_str(data.get("customer_name"))
    customer_email = _safe_str(data.get("customer_email")).lower()
    customer_phone = _safe_str(data.get("customer_phone"))
    delivery_address = _safe_str(data.get("delivery_address"))
    pin_code = _safe_str(data.get("pin_code"))
    items = data.get("items", [])

    if not all([
        customer_name,
        customer_email,
        customer_phone,
        delivery_address,
        pin_code
    ]):
        return jsonify({
            "error": "All customer and delivery details are required"
        }), 400

    if not isinstance(items, list) or not items:
        return jsonify({
            "error": "Cart cannot be empty"
        }), 400

    if len(customer_name) > 150 or len(customer_email) > 150:
        return jsonify({
            "error": "Customer details are too long"
        }), 400

    normalized_phone = re.sub(r"[\s\-]", "", customer_phone)
    if not PHONE_REGEX.match(normalized_phone):
        return jsonify({
            "error": "Please enter a valid phone number (10-15 digits)"
        }), 400

    if not re.fullmatch(r"[1-9][0-9]{5}", pin_code):
        return jsonify({
            "error": "Please enter a valid 6-digit PIN code"
        }), 400

    if not EMAIL_REGEX.match(customer_email):
        return jsonify({
            "error": "Invalid email address"
        }), 400

    # Aggregate duplicate product_ids so stock validation cannot be bypassed
    aggregated_quantities = {}

    for item in items:
        if not isinstance(item, dict):
            return jsonify({
                "error": "Invalid cart item format"
            }), 400

        product_id = item.get("product_id")
        quantity = item.get("quantity")

        if (
            isinstance(product_id, bool)
            or not isinstance(product_id, int)
            or product_id <= 0
            or isinstance(quantity, bool)
            or not isinstance(quantity, int)
            or quantity <= 0
        ):
            return jsonify({
                "error": "Invalid product or quantity"
            }), 400

        aggregated_quantities[product_id] = (
            aggregated_quantities.get(product_id, 0) + quantity
        )

    try:
        total_amount = 0.0
        order_items = []

        # Lock rows in deterministic order to avoid deadlocks
        for product_id in sorted(aggregated_quantities.keys()):
            quantity = aggregated_quantities[product_id]

            product = Product.query.join(
                Merchant,
                Product.merchant_id == Merchant.id
            ).filter(
                Product.id == product_id,
                Product.status == "active",
                Merchant.status == "active"
            ).with_for_update().first()

            if not product:
                db.session.rollback()
                return jsonify({
                    "error": f"Product {product_id} is unavailable"
                }), 400

            if not math.isfinite(product.price) or product.price <= 0:
                db.session.rollback()
                return jsonify({
                    "error": f"Product {product.name} has an invalid price"
                }), 400

            if product.stock_quantity < quantity:
                db.session.rollback()
                return jsonify({
                    "error": f"Insufficient stock for {product.name}. Available: {product.stock_quantity}"
                }), 400

            subtotal = round(float(product.price) * quantity, 2)
            total_amount = round(total_amount + subtotal, 2)

            order_items.append({
                "product": product,
                "quantity": quantity,
                "subtotal": subtotal
            })

        order = Order(
            customer_name=customer_name,
            customer_email=customer_email,
            customer_phone=normalized_phone,
            delivery_address=delivery_address,
            pin_code=pin_code,
            total_amount=total_amount
        )

        db.session.add(order)
        db.session.flush()

        for item in order_items:

            product = item["product"]

            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id,
                merchant_id=product.merchant_id,
                product_name=product.name,
                quantity=item["quantity"],
                unit_price=product.price,
                subtotal=item["subtotal"]
            )

            db.session.add(order_item)

            product.stock_quantity -= item["quantity"]

        db.session.commit()

        return jsonify({
            "message": "Order placed successfully",
            "order_id": order.id,
            "total_amount": total_amount,
            "status": order.status
        }), 201

    except Exception as e:
        db.session.rollback()

        print("Order placement error:", str(e))

        return jsonify({
            "error": "Unable to place order"
        }), 500
