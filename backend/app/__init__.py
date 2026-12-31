
import os
import re

from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
from app.models import db, bcrypt, Product
from flask_jwt_extended import JWTManager

load_dotenv()


def create_app():

    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")

    # Database connection pooling configuration
    app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
    }

    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")

    # Gmail SMTP Configuration
    app.config["MAIL_SERVER"] = "smtp.gmail.com"
    app.config["MAIL_PORT"] = 587
    app.config["MAIL_USE_TLS"] = True
    app.config["MAIL_USERNAME"] = os.getenv("MAIL_USERNAME")
    app.config["MAIL_APP_PASSWORD"] = os.getenv("MAIL_APP_PASSWORD")

    db.init_app(app)

    jwt = JWTManager()
    jwt.init_app(app)

    bcrypt.init_app(app)

    # CORS Configuration
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:5173",
                    "http://127.0.0.1:5173",
                    "https://shop-sherpa.vercel.app",
                    re.compile(r"^https://shop-sherpa.*\.vercel\.app$"),
                ]
            }
        },
        supports_credentials=True
    )

    @app.route("/")
    def home():
        return {
            "message": "Welcome to ShopSherpa API",
            "status": "running"
        }

    from app.routes.merchant import merchant_bp
    app.register_blueprint(merchant_bp, url_prefix="/api/merchants")

    from app.routes.product import product_bp
    app.register_blueprint(product_bp, url_prefix="/api/products")

    from app.routes.feed import feed_bp
    app.register_blueprint(feed_bp, url_prefix="/api/feeds")

    from app.routes.admin import admin_bp
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    from app.routes.order import order_bp
    app.register_blueprint(order_bp, url_prefix="/api/orders")

    from app.routes.rules import rules_bp
    app.register_blueprint(rules_bp, url_prefix="/api/rules")

    with app.app_context():
        db.create_all()
        _sync_postgres_sequences(app)

    return app


def _sync_postgres_sequences(app):
    """Sync PostgreSQL ID sequences so inserts succeed after dump/restore."""
    if db.engine.dialect.name != "postgresql":
        return

    try:
        with db.engine.begin() as conn:
            for table_name in db.metadata.tables:
                seq_name = conn.execute(
                    db.text("SELECT pg_get_serial_sequence(:tbl, 'id')"),
                    {"tbl": table_name},
                ).scalar()
                if seq_name:
                    conn.execute(
                        db.text(
                            f"SELECT setval(:seq, COALESCE((SELECT MAX(id) FROM {table_name}), 0) + 1, false)"
                        ),
                        {"seq": seq_name},
                    )
    except Exception as exc:
        app.logger.warning("Failed to sync PostgreSQL sequences: %s", exc)
