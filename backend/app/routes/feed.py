
import csv
import io

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import db, User, Merchant, Product, FeedUpload

feed_bp = Blueprint("feed", __name__)


# ---------------- CSV PRODUCT UPLOAD ----------------

@feed_bp.route("/upload", methods=["POST"])
@jwt_required()
def upload_products():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    if "file" not in request.files:
        return jsonify({"error": "CSV file is required"}), 400

    file = request.files["file"]

    if not file.filename or not file.filename.lower().endswith(".csv"):
        return jsonify({"error": "Please upload a CSV file"}), 400

    try:
        filename = file.filename

        content = file.read().decode("utf-8-sig")

        reader = csv.DictReader(io.StringIO(content))

        required_columns = {
            "name",
            "category",
            "price",
            "stock_quantity"
        }

        if not reader.fieldnames or not required_columns.issubset(
            set(reader.fieldnames)
        ):
            return jsonify({
                "error": "Invalid CSV columns",
                "required_columns": list(required_columns)
            }), 400

        successful = 0
        failed_rows = []
        duplicate_rows = []
        total_rows = 0

        # Fetch existing products of this merchant
        existing_products = Product.query.filter_by(
            merchant_id=merchant.id
        ).all()

        # Store existing product name-category combinations
        existing_keys = {
            (p.name.strip().lower(), p.category.strip().lower())
            for p in existing_products
        }

        for row_number, row in enumerate(reader, start=2):

            total_rows += 1

            try:
                name = (row.get("name") or "").strip()
                category = (row.get("category") or "").strip()

                price = float(row.get("price", ""))
                stock = int(row.get("stock_quantity", ""))

                if not name or not category:
                    raise ValueError("Name and category are required")

                if price <= 0:
                    raise ValueError("Price must be greater than zero")

                if stock < 0:
                    raise ValueError("Stock cannot be negative")

                # Check for duplicate product
                product_key = (name.lower(), category.lower())

                if product_key in existing_keys:
                    duplicate_rows.append({
                        "row": row_number,
                        "name": name,
                        "message": "Product already exists"
                    })
                    continue

                # Detect duplicates within the same CSV
                existing_keys.add(product_key)

                product = Product(
                    merchant_id=merchant.id,
                    name=name,
                    category=category,
                    description=(row.get("description") or "").strip(),
                    price=price,
                    stock_quantity=stock,
                    image_url=(row.get("image_url") or "").strip() or None,
                    status="active"
                )

                db.session.add(product)
                successful += 1

            except (ValueError, TypeError):
                failed_rows.append({
                    "row": row_number,
                    "error": "Invalid or missing product data"
                })

        # Save CSV upload history
        upload_record = FeedUpload(
            merchant_id=merchant.id,
            filename=filename,
            total_rows=total_rows,
            successful_products=successful,
            failed_products=len(failed_rows),
            duplicate_products=len(duplicate_rows),
            status="completed"
        )

        db.session.add(upload_record)

        # Save products and upload history together
        db.session.commit()

        return jsonify({
            "message": "CSV processing completed",
            "successful_products": successful,
            "failed_products": len(failed_rows),
            "duplicate_products": len(duplicate_rows),
            "total_rows": total_rows,
            "upload_id": upload_record.id,
            "failed_rows": failed_rows,
            "duplicate_rows": duplicate_rows
        }), 200

    except UnicodeDecodeError:
        db.session.rollback()
        return jsonify({
            "error": "CSV must use UTF-8 encoding"
        }), 400

    except Exception:
        db.session.rollback()
        return jsonify({
            "error": "CSV upload failed"
        }), 500

@feed_bp.route("/history", methods=["GET"])
@jwt_required()
def get_upload_history():

    user_id = int(get_jwt_identity())

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    merchant = Merchant.query.filter_by(
        owner_user_id=user.id
    ).first()

    if not merchant:
        return jsonify({"error": "Merchant not found"}), 404

    uploads = FeedUpload.query.filter_by(
        merchant_id=merchant.id
    ).order_by(
        FeedUpload.uploaded_at.desc()
    ).all()

    history = []

    for upload in uploads:
        history.append({
            "upload_id": upload.id,
            "filename": upload.filename,
            "total_rows": upload.total_rows,
            "successful_products": upload.successful_products,
            "failed_products": upload.failed_products,
            "duplicate_products": upload.duplicate_products,
            "status": upload.status,
            "uploaded_at": (
                upload.uploaded_at.isoformat()
                if upload.uploaded_at else None
            )
        })

    return jsonify({
        "total_uploads": len(history),
        "history": history
    }), 200
