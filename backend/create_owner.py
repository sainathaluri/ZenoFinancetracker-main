from database import SessionLocal
from models import User
from auth import get_password_hash
from datetime import date

db = SessionLocal()
try:
    # Check if owner already exists
    existing_owner = db.query(User).filter(
        (User.role == "Owner") | (User.email == "rama.k@amensys.com")
    ).first()
    
    if existing_owner:
        print(f"Owner already exists: {existing_owner.username} ({existing_owner.email})")
    else:
        # Create the owner user
        owner = User(
            username="rama.k",
            email="rama.k@amensys.com",
            hashed_password=get_password_hash("amenGOTO45@@"),
            full_name="Rama K",
            role="Owner",
            is_active="active",
            created_at=date.today()
        )
        db.add(owner)
        db.commit()
        print("Owner user created successfully!")
        print("   Username: rama.k")
        print("   Email: rama.k@amensys.com")
        print("   Password: amenGOTO45@@")
        print("   Role: Owner")
finally:
    db.close()

