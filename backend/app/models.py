
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt

db = SQLAlchemy()
bcrypt = Bcrypt()


class Organization(db.Model):
    __tablename__ = "organizations"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)

    merchants = db.relationship("Merchant", backref="organization")


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), default="merchant_owner")

    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(
            password
        ).decode("utf-8")

    def check_password(self, password):
        return bcrypt.check_password_hash(
            self.password_hash, password
        )


class Merchant(db.Model):
    __tablename__ = "merchants"

    id = db.Column(db.Integer, primary_key=True)

    organization_id = db.Column(
        db.Integer,
        db.ForeignKey("organizations.id"),
        nullable=False
    )

    # Links merchant to the user who registered it
    owner_user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=True
    )

    legal_name = db.Column(db.String(150), nullable=False)
    trade_name = db.Column(db.String(150), nullable=False)
    gstin = db.Column(db.String(15), unique=True, nullable=True)

    address = db.Column(db.Text, nullable=False)
    pin_code = db.Column(db.String(6), nullable=False)

    support_email = db.Column(db.String(150), nullable=False)
    support_phone = db.Column(db.String(15), nullable=False)

    status = db.Column(db.String(30), default="registered")


class DeliveryRule(db.Model):
    __tablename__ = "delivery_rules"

    id = db.Column(db.Integer, primary_key=True)

    merchant_id = db.Column(
        db.Integer,
        db.ForeignKey("merchants.id"),
        nullable=False
    )

    area_pin_code = db.Column(db.String(6), nullable=False)
    delivery_days = db.Column(db.Integer, nullable=False)
    delivery_charge = db.Column(db.Float, nullable=False)


class ReturnRule(db.Model):
    __tablename__ = "return_rules"

    id = db.Column(db.Integer, primary_key=True)

    merchant_id = db.Column(
        db.Integer,
        db.ForeignKey("merchants.id"),
        nullable=False
    )

    return_days = db.Column(db.Integer, nullable=False)
    conditions = db.Column(db.Text, nullable=False)

class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)

    merchant_id = db.Column(
        db.Integer,
        db.ForeignKey("merchants.id"),
        nullable=False
    )

    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True)
    category = db.Column(db.String(100), nullable=False)

    price = db.Column(db.Float, nullable=False)
    stock_quantity = db.Column(db.Integer, default=0)

    image_url = db.Column(db.Text, nullable=True)

    status = db.Column(db.String(30), default="active")

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.now()
    )
class FeedUpload(db.Model):
    __tablename__ = "feed_uploads"

    id = db.Column(db.Integer, primary_key=True)

    merchant_id = db.Column(
        db.Integer,
        db.ForeignKey("merchants.id"),
        nullable=False
    )

    filename = db.Column(db.String(255), nullable=False)

    total_rows = db.Column(db.Integer, default=0)
    successful_products = db.Column(db.Integer, default=0)
    failed_products = db.Column(db.Integer, default=0)
    duplicate_products = db.Column(db.Integer, default=0)

    status = db.Column(db.String(30), default="completed")

    uploaded_at = db.Column(
        db.DateTime,
        server_default=db.func.now()
    )


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)

    customer_name = db.Column(db.String(150), nullable=False)
    customer_email = db.Column(db.String(150), nullable=False)
    customer_phone = db.Column(db.String(15), nullable=False)

    delivery_address = db.Column(db.Text, nullable=False)
    pin_code = db.Column(db.String(6), nullable=False)

    total_amount = db.Column(db.Float, nullable=False)

    status = db.Column(db.String(30), default="placed")

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.now()
    )

    items = db.relationship(
        "OrderItem",
        backref="order",
        cascade="all, delete-orphan"
    )


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)

    order_id = db.Column(
        db.Integer,
        db.ForeignKey("orders.id"),
        nullable=False
    )

    product_id = db.Column(
        db.Integer,
        db.ForeignKey("products.id"),
        nullable=False
    )

    merchant_id = db.Column(
        db.Integer,
        db.ForeignKey("merchants.id"),
        nullable=False
    )

    product_name = db.Column(db.String(200), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    unit_price = db.Column(db.Float, nullable=False)
    subtotal = db.Column(db.Float, nullable=False)
    status = db.Column(
    db.String(30),
    default="placed",
    nullable=False
)

class CustomerOTP(db.Model):
    __tablename__ = "customer_otps"

    id = db.Column(db.Integer, primary_key=True)

    email = db.Column(
        db.String(150),
        nullable=False,
        index=True
    )

    otp_hash = db.Column(
        db.String(255),
        nullable=False
    )

    expires_at = db.Column(
        db.DateTime,
        nullable=False
    )

    attempts = db.Column(
        db.Integer,
        default=0
    )

    verified = db.Column(
        db.Boolean,
        default=False
    )

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.now()
    )
