
from flask import Blueprint, request, jsonify, current_app
from app.models import db, Order, OrderItem, Product, Merchant, CustomerOTP

import os
import secrets
import hashlib
import smtplib

from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired


order_bp = Blueprint("order", __name__)


# ---------------- SEND OTP EMAIL ----------------

def send_otp_email(receiver_email, otp):

    sender_email = current_app.config.get("MAIL_USERNAME")
    app_password = current_app.config.get("MAIL_APP_PASSWORD")

    if not sender_email or not app_password:
        raise ValueError("Gmail configuration is missing")

    message = EmailMessage()

    message["Subject"] = "ShopSherpa - Email Verification OTP"
    message["From"] = sender_email
    message["To"] = receiver_email

    message.set_content(f"""
Hello,

Your ShopSherpa email verification OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

Regards,
ShopSherpa Team
""")

    with smtplib.SMTP(
        current_app.config["MAIL_SERVER"],
        current_app.config["MAIL_PORT"]
    ) as server:

        server.starttls()
        server.login(sender_email, app_password)
        server.send_message(message)


# ---------------- REQUEST ORDER OTP ----------------

@order_bp.route("/request-otp", methods=["POST"])
def request_order_otp():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()

    if not email or len(email) > 150 or "@" not in email:
        return jsonify({
            "error": "Please enter a valid email address"
        }), 400

    # Check whether this email has any previous orders
    existing_order = Order.query.filter_by(
        customer_email=email
    ).first()

    # Generic response to avoid revealing registered emails
    if not existing_order:
        return jsonify({
            "message": "If orders exist for this email, an OTP will be sent."
        }), 200

    try:
        # Generate secure 6-digit OTP
        otp = str(secrets.randbelow(900000) + 100000)

        # Hash OTP before storing it
        otp_hash = hashlib.sha256(
            otp.encode()
        ).hexdigest()

        # Remove previous OTP records for this email
        CustomerOTP.query.filter_by(
            email=email
        ).delete()

        otp_record = CustomerOTP(
            email=email,
            otp_hash=otp_hash,
            expires_at=datetime.utcnow() + timedelta(minutes=5),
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

        print("OTP email error:", str(e))

        return jsonify({
            "error": "Unable to send verification email. Please try again."
        }), 500


# ---------------- VERIFY ORDER OTP ----------------

@order_bp.route("/verify-otp", methods=["POST"])
def verify_order_otp():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    otp = data.get("otp", "").strip()

    if not email or not otp or len(otp) != 6 or not otp.isdigit():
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

    if otp_record.expires_at <= datetime.utcnow():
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
        db.session.commit()

        return jsonify({
            "error": "Incorrect OTP"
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

    orders = Order.query.filter_by(
        customer_email=email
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

    customer_name = data.get("customer_name", "").strip()
    customer_email = data.get("customer_email", "").strip()
    customer_phone = data.get("customer_phone", "").strip()
    delivery_address = data.get("delivery_address", "").strip()
    pin_code = data.get("pin_code", "").strip()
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

    if len(customer_phone) > 15 or len(pin_code) != 6 or not pin_code.isdigit():
        return jsonify({
            "error": "Invalid phone number or PIN code"
        }), 400

    if "@" not in customer_email:
        return jsonify({
            "error": "Invalid email address"
        }), 400

    try:
        total_amount = 0
        order_items = []

        for item in items:

            product_id = item.get("product_id")
            quantity = item.get("quantity")

            if (
                isinstance(product_id, bool)
                or not isinstance(product_id, int)
                or isinstance(quantity, bool)
                or not isinstance(quantity, int)
                or quantity <= 0
            ):
                return jsonify({
                    "error": "Invalid product or quantity"
                }), 400

            product = Product.query.join(
                Merchant,
                Product.merchant_id == Merchant.id
            ).filter(
                Product.id == product_id,
                Product.status == "active",
                Merchant.status == "active"
            ).with_for_update().first()

            if not product:
                return jsonify({
                    "error": f"Product {product_id} is unavailable"
                }), 400

            if product.stock_quantity < quantity:
                return jsonify({
                    "error": f"Insufficient stock for {product.name}"
                }), 400

            subtotal = product.price * quantity
            total_amount += subtotal

            order_items.append({
                "product": product,
                "quantity": quantity,
                "subtotal": subtotal
            })

        order = Order(
            customer_name=customer_name,
            customer_email=customer_email,
            customer_phone=customer_phone,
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
