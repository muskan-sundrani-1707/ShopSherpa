
from getpass import getpass

from app import create_app
from app.models import db, User


app = create_app()

with app.app_context():

    print("\n--- ShopSherpa Platform Admin Setup ---")

    name = input("Enter admin name: ").strip()
    email = input("Enter admin email: ").strip().lower()

    if not name or not email:
        print("Name and email are required.")
        raise SystemExit

    existing_user = User.query.filter_by(email=email).first()

    if existing_user:
        print("This email is already registered.")
        raise SystemExit

    password = getpass("Create admin password: ")
    confirm_password = getpass("Confirm admin password: ")

    if len(password) < 12:
        print("Password must be at least 12 characters.")
        raise SystemExit

    if password != confirm_password:
        print("Passwords do not match.")
        raise SystemExit

    admin = User(
        name=name,
        email=email,
        role="platform_operator"
    )

    admin.set_password(password)

    db.session.add(admin)
    db.session.commit()

    print("\nPlatform Admin created successfully!")
    print("Email:", admin.email)
    print("Role:", admin.role)
