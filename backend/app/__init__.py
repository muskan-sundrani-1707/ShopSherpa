
import os
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv

from app.models import db, bcrypt, Product
from flask_jwt_extended import JWTManager

load_dotenv()


def create_app():
    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL"
    )

    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    app.config["JWT_SECRET_KEY"] = os.getenv(
        "JWT_SECRET_KEY"
    )

    db.init_app(app)

    jwt = JWTManager()
    jwt.init_app(app)

    bcrypt.init_app(app)

    CORS(app, origins=["http://localhost:5173"])

    @app.route("/")
    def home():
        return {
            "message": "Welcome to ShopSherpa API",
            "status": "running"
        }

    # Merchant Routes
    from app.routes.merchant import merchant_bp

    app.register_blueprint(
        merchant_bp,
        url_prefix="/api/merchants"
    )

    # Product Routes
    from app.routes.product import product_bp

    app.register_blueprint(
        product_bp,
        url_prefix="/api/products"
    )

    # Feed Routes
    from app.routes.feed import feed_bp

    app.register_blueprint(
        feed_bp,
        url_prefix="/api/feeds"
    )
        # Admin Routes
    from app.routes.admin import admin_bp

    app.register_blueprint(
        admin_bp,
        url_prefix="/api/admin"
    )

    # Delivery and Return Rules
    from app.routes.rules import rules_bp

    app.register_blueprint(
        rules_bp,
        url_prefix="/api/rules"
    )

    with app.app_context():
        db.create_all()

    return app
