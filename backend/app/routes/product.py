
import math
import re
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services.recommendation_engine import (
    get_product_recommendations_with_status,
    invalidate_recommendation_cache
)
from app.models import db, User, Merchant, Product

product_bp = Blueprint("product", __name__)


def _is_valid_price(value):
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
        and value > 0
    )


def _is_valid_stock(value):
    return isinstance(value, int) and not isinstance(value, bool) and value >= 0


def _is_safe_image_url(value):
    if value is None or value == "":
        return True
    if not isinstance(value, str):
        return False
    stripped = value.strip()
    if not stripped:
        return True
    return bool(re.match(r"^(https?://|/)", stripped, re.IGNORECASE))


# ---------------- ADD PRODUCT ----------------

@product_bp.route("/", methods=["POST"])
@jwt_required()
def add_product():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    data = request.get_json(silent=True) or {}

    required_fields = [
        "name", "category", "price", "stock_quantity"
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

    name = data["name"]
    category = data["category"]
    price = data["price"]
    stock = data["stock_quantity"]
    description = data.get("description")
    image_url = data.get("image_url")

    if not isinstance(name, str) or not 1 <= len(name.strip()) <= 200:
        return jsonify({"error": "Invalid product name (1-200 characters)"}), 400

    if not isinstance(category, str) or not 1 <= len(category.strip()) <= 100:
        return jsonify({"error": "Invalid category (1-100 characters)"}), 400

    if not _is_valid_price(price):
        return jsonify({"error": "Price must be a finite number greater than zero"}), 400

    if not _is_valid_stock(stock):
        return jsonify({"error": "Stock must be a non-negative integer"}), 400

    if description is not None and not isinstance(description, str):
        return jsonify({"error": "Invalid description"}), 400

    if not _is_safe_image_url(image_url):
        return jsonify({"error": "Image URL must start with http://, https://, or /"}), 400

    product = Product(
        merchant_id=merchant.id,
        name=name.strip(),
        description=description.strip() if isinstance(description, str) else None,
        category=category.strip(),
        price=round(float(price), 2),
        stock_quantity=stock,
        image_url=image_url.strip() if isinstance(image_url, str) and image_url.strip() else None,
        status="active"
    )

    try:
        db.session.add(product)
        db.session.commit()
        invalidate_recommendation_cache()

        return jsonify({
            "message": "Product added successfully",
            "product_id": product.id,
            "name": product.name,
            "merchant_id": product.merchant_id
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not add product"}), 500

# ---------------- GET ALL PRODUCTS ----------------

@product_bp.route("/", methods=["GET"])
@jwt_required()
def get_products():

    user_id = int(get_jwt_identity())

    merchant = Merchant.query.filter_by(
        owner_user_id=user_id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    products = Product.query.filter_by(
        merchant_id=merchant.id
    ).order_by(Product.created_at.desc()).all()

    product_list = []

    for product in products:
        product_list.append({
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "category": product.category,
            "price": product.price,
            "stock_quantity": product.stock_quantity,
            "image_url": product.image_url,
            "status": product.status,
            "created_at": product.created_at.isoformat() if product.created_at else None
        })

    return jsonify({
        "total_products": len(product_list),
        "products": product_list
    }), 200
@product_bp.route("/<int:product_id>", methods=["PUT"])
@jwt_required()
def update_product(product_id):

    user_id = int(get_jwt_identity())

    merchant = Merchant.query.filter_by(
        owner_user_id=user_id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    product = Product.query.filter_by(
        id=product_id,
        merchant_id=merchant.id
    ).first()

    if not product:
        return jsonify({"error": "Product not found"}), 404

    data = request.get_json(silent=True) or {}

    if "name" in data:
        if not isinstance(data["name"], str) or not 1 <= len(data["name"].strip()) <= 200:
            return jsonify({"error": "Invalid product name (1-200 characters)"}), 400
        product.name = data["name"].strip()

    if "description" in data:
        if data["description"] is not None and not isinstance(data["description"], str):
            return jsonify({"error": "Invalid description"}), 400
        product.description = data["description"].strip() if isinstance(data["description"], str) else None

    if "category" in data:
        if not isinstance(data["category"], str) or not 1 <= len(data["category"].strip()) <= 100:
            return jsonify({"error": "Invalid category (1-100 characters)"}), 400
        product.category = data["category"].strip()

    if "price" in data:
        if not _is_valid_price(data["price"]):
            return jsonify({"error": "Invalid price"}), 400
        product.price = round(float(data["price"]), 2)

    if "stock_quantity" in data:
        if not _is_valid_stock(data["stock_quantity"]):
            return jsonify({"error": "Invalid stock quantity"}), 400
        product.stock_quantity = data["stock_quantity"]

    if "image_url" in data:
        if not _is_safe_image_url(data["image_url"]):
            return jsonify({"error": "Image URL must start with http://, https://, or /"}), 400
        product.image_url = (
            data["image_url"].strip()
            if isinstance(data["image_url"], str) and data["image_url"].strip()
            else None
        )

    if "status" in data:
        if data["status"] not in ["active", "inactive"]:
            return jsonify({"error": "Invalid product status"}), 400
        product.status = data["status"]

    try:
        db.session.commit()
        invalidate_recommendation_cache()

        return jsonify({
            "message": "Product updated successfully",
            "product_id": product.id,
            "name": product.name,
            "price": product.price,
            "stock_quantity": product.stock_quantity,
            "status": product.status
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not update product"}), 500
@product_bp.route("/<int:product_id>", methods=["DELETE"])
@jwt_required()
def delete_product(product_id):

    user_id = int(get_jwt_identity())

    merchant = Merchant.query.filter_by(
        owner_user_id=user_id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    product = Product.query.filter_by(
        id=product_id,
        merchant_id=merchant.id
    ).first()

    if not product:
        return jsonify({"error": "Product not found"}), 404

    if product.status == "inactive":
        return jsonify({"error": "Product is already inactive"}), 400

    try:
        product.status = "inactive"
        db.session.commit()
        invalidate_recommendation_cache()

        return jsonify({
            "message": "Product deactivated successfully",
            "product_id": product.id,
            "status": product.status
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "error": "Could not deactivate product"
        }), 500
# ---------------- CUSTOMER PRODUCT SEARCH ----------------

@product_bp.route("/search", methods=["GET"])
def search_products():

    search_query = request.args.get("q", "").strip()
    category = request.args.get("category", "").strip()
    sort_by = request.args.get("sort", "newest").strip().lower()

    try:
        page = int(request.args.get("page", 1))
        per_page = int(request.args.get("limit", 10))

        if page < 1 or per_page < 1 or per_page > 50:
            return jsonify({
                "error": "Invalid page or limit"
            }), 400

    except ValueError:
        return jsonify({
            "error": "Page and limit must be integers"
        }), 400

    # Only active products from active merchants
    query = Product.query.join(
        Merchant,
        Product.merchant_id == Merchant.id
    ).filter(
        Product.status == "active",
        Merchant.status == "active"
    )

    # Search by product name or category
    if search_query:
        query = query.filter(
            db.or_(
                Product.name.ilike(f"%{search_query}%"),
                Product.category.ilike(f"%{search_query}%")
            )
        )

    # Filter by category
    if category:
        query = query.filter(
            Product.category.ilike(category)
        )

    # Sorting
    if sort_by == "price_asc":
        query = query.order_by(Product.price.asc())

    elif sort_by == "price_desc":
        query = query.order_by(Product.price.desc())

    elif sort_by == "name":
        query = query.order_by(Product.name.asc())

    elif sort_by == "newest":
        query = query.order_by(Product.created_at.desc())

    else:
        return jsonify({
            "error": "Invalid sort option",
            "allowed_sort_options": [
                "newest",
                "price_asc",
                "price_desc",
                "name"
            ]
        }), 400

    # Pagination
    pagination = query.paginate(
        page=page,
        per_page=per_page,
        error_out=False
    )

    product_list = []

    for product in pagination.items:
        product_list.append({
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "category": product.category,
            "price": product.price,
            "stock_quantity": product.stock_quantity,
            "image_url": product.image_url,
            "merchant_id": product.merchant_id
        })

    return jsonify({
        "message": "Products fetched successfully",
        "total_products": pagination.total,
        "total_pages": pagination.pages,
        "current_page": page,
        "products": product_list
    }), 200
# ---------------- CUSTOMER PRODUCT DETAILS ----------------


@product_bp.route("/<int:product_id>/details", methods=["GET"])
def get_customer_product_details(product_id):

    product = Product.query.join(
        Merchant,
        Product.merchant_id == Merchant.id
    ).filter(
        Product.id == product_id,
        Product.status == "active",
        Merchant.status == "active"
    ).first()

    if not product:
        return jsonify({
            "error": "Product not found or unavailable"
        }), 404

    merchant = db.session.get(Merchant, product.merchant_id)

    return jsonify({
        "message": "Product details fetched successfully",
        "product": {
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "category": product.category,
            "price": product.price,
            "stock_quantity": product.stock_quantity,
            "image_url": product.image_url,
            "merchant_id": product.merchant_id,

            "store": {
                "name": merchant.trade_name,
                "address": merchant.address,
                "pin_code": merchant.pin_code,
                "support_email": merchant.support_email,
                "support_phone": merchant.support_phone
            }
        }
    }), 200
# ---------------- AI PRODUCT RECOMMENDATIONS ----------------

@product_bp.route(
    "/<int:product_id>/recommendations",
    methods=["GET"]
)
def recommend_products(product_id):

    try:
        limit = int(request.args.get("limit", 6))

        if limit < 1 or limit > 20:
            return jsonify({
                "error": "Limit must be between 1 and 20"
            }), 400

    except ValueError:
        return jsonify({
            "error": "Limit must be an integer"
        }), 400

    product_found, recommendations = get_product_recommendations_with_status(
        product_id,
        limit
    )

    if not product_found:
        return jsonify({
            "error": "Product not found or unavailable",
            "product_id": product_id,
            "recommendations": []
        }), 404

    if not recommendations:
        return jsonify({
            "message": "No similar products found",
            "product_id": product_id,
            "total_recommendations": 0,
            "recommendations": []
        }), 200

    return jsonify({
        "message": "AI recommendations generated successfully",
        "product_id": product_id,
        "total_recommendations": len(recommendations),
        "recommendations": recommendations
    }), 200