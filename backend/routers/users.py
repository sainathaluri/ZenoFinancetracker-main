from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user, get_current_owner, get_password_hash
import models, schemas

router = APIRouter(prefix="/api/users", tags=["Users"])

@router.get("/", response_model=list[schemas.UserOut])
def get_users(
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Get all users - only Owners can access"""
    users = db.query(models.User).all()
    return users

@router.get("/managers", response_model=list[schemas.UserOut])
def get_managers(
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Get all managers - only Owners can access"""
    managers = db.query(models.User).filter(models.User.role == "Manager").all()
    return managers

@router.post("/", response_model=schemas.UserOut)
def create_user(
    user: schemas.UserCreate,
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Create a new user (Manager) - only Owners can create users"""
    # Check if username already exists
    existing_user = db.query(models.User).filter(models.User.username == user.username).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    # Check if email already exists (if provided)
    if user.email:
        existing_email = db.query(models.User).filter(models.User.email == user.email).first()
        if existing_email:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    db_user = models.User(
        username=user.username,
        email=user.email,
        hashed_password=get_password_hash(user.password),
        full_name=user.full_name,
        role=user.role,
        created_by_id=current_user.id,
        is_active="active"
    )
    db.add(db_user)
    db.flush()  # Flush to get the user ID
    
    # Assign companies to manager if role is Manager
    if user.role == "Manager" and user.company_ids:
        companies = db.query(models.Company).filter(models.Company.id.in_(user.company_ids)).all()
        db_user.assigned_companies = companies
    
    db.commit()
    db.refresh(db_user)
    return db_user

@router.put("/{user_id}", response_model=schemas.UserOut)
def update_user(
    user_id: int,
    user_update: schemas.UserUpdate,
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Update a user - only Owners can update users"""
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Update basic fields
    if user_update.email is not None:
        db_user.email = user_update.email
    if user_update.full_name is not None:
        db_user.full_name = user_update.full_name
    if user_update.password is not None:
        db_user.hashed_password = get_password_hash(user_update.password)
    
    # Update assigned companies for managers
    if user_update.company_ids is not None and db_user.role == "Manager":
        companies = db.query(models.Company).filter(models.Company.id.in_(user_update.company_ids)).all()
        db_user.assigned_companies = companies
    
    db.commit()
    db.refresh(db_user)
    return db_user

@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Delete a user - only Owners can delete users"""
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if db_user.role == "Owner":
        raise HTTPException(status_code=400, detail="Cannot delete Owner user")
    
    db.delete(db_user)
    db.commit()
    return {"message": "User deleted successfully"}

