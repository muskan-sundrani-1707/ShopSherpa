
from getpass import getpass

from app import create_app
from app.models import db, User

app = create_app()

with app.app_context():

    current_email = input("Enter current email: ").strip()
    new_email = input("Enter new email: ").strip()
    new_password = getpass("Enter new password: ")

    user = User.query.filter_by(email=current_email).first()

    if not user:
        print("Current account not found.")

    elif User.query.filter_by(email=new_email).first():
        print("This new email is already registered.")

    elif not new_email or not new_password:
        print("Email and password cannot be empty.")

    else:
        user.email = new_email
        user.set_password(new_password)

        db.session.commit()

        print("Email and password updated successfully!")
