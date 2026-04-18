from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user, get_current_owner
import models, schemas

router = APIRouter(prefix="/api/companies", tags=["Companies"])

@router.post("/", response_model=schemas.CompanyOut)
def create_company(
    company: schemas.CompanyCreate,
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Create a new company"""
    # Check if company name already exists
    existing = db.query(models.Company).filter(
        models.Company.name == company.name
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Company name already exists")
    
    db_company = models.Company(
        name=company.name,
        description=company.description,
        created_by_id=current_user.id
    )
    db.add(db_company)
    db.commit()
    db.refresh(db_company)
    return db_company

@router.get("/", response_model=list[schemas.CompanyOut])
def get_companies(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get companies - Owners see all, Managers see only assigned companies"""
    if current_user.role == "Owner" or current_user.role == models.UserRole.owner:
        companies = db.query(models.Company).all()
        return companies
    else:
        # Managers only see their assigned companies
        return current_user.assigned_companies or []

@router.get("/{id}", response_model=schemas.CompanyOut)
def get_company(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific company"""
    company = db.query(models.Company).filter(models.Company.id == id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    
    # Check if user has access (Owner sees all, Manager only sees assigned)
    if current_user.role != "Owner" and company not in current_user.assigned_companies:
        raise HTTPException(status_code=403, detail="Not authorized to view this company")
    
    return company

@router.put("/{id}", response_model=schemas.CompanyOut)
def update_company(
    id: int,
    update: schemas.CompanyUpdate,
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Update a company (Owner only)"""
    company = db.query(models.Company).filter(models.Company.id == id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    
    # Check if name is being changed and if it conflicts with existing
    if update.name and update.name != company.name:
        existing = db.query(models.Company).filter(
            models.Company.name == update.name
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Company name already exists")
    
    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(company, key, value)
    
    db.commit()
    db.refresh(company)
    return company

@router.delete("/{id}")
def delete_company(
    id: int,
    current_user: models.User = Depends(get_current_owner),
    db: Session = Depends(get_db)
):
    """Delete a company (Owner only)"""
    company = db.query(models.Company).filter(models.Company.id == id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    
    db.delete(company)
    db.commit()
    return {"message": "Company deleted successfully"}

