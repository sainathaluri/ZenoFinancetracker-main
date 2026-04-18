from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
from pydantic import BaseModel
from typing import Optional
from datetime import date as date_type
import models, schemas

class CategoryUpdate(BaseModel):
    category: str

router = APIRouter(prefix="/api/bank-transactions", tags=["Bank Transactions"])

@router.post("/", response_model=schemas.BankTransactionOut)
def create_transaction(
    transaction: schemas.BankTransactionCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new bank transaction - must include company_id"""
    if not transaction.company_id:
        raise HTTPException(status_code=400, detail="company_id is required")
    
    # Verify user has access to this company
    if current_user.role != "Owner":
        if transaction.company_id not in [c.id for c in current_user.assigned_companies]:
            raise HTTPException(status_code=403, detail="Not authorized to create transactions for this company")
    
    db_txn = models.BankTransaction(**transaction.dict())
    db.add(db_txn)
    db.commit()
    db.refresh(db_txn)
    return db_txn

@router.get("/", response_model=list[schemas.BankTransactionOut])
def get_transactions(
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    start_date: Optional[date_type] = Query(None, description="Filter by start date (YYYY-MM-DD)"),
    end_date: Optional[date_type] = Query(None, description="Filter by end date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """Get all bank transactions, optionally filtered by company and date range"""
    query = db.query(models.BankTransaction)
    if company_id:
        query = query.filter(models.BankTransaction.company_id == company_id)
    # Show both "reviewed" and "posted" status transactions
    query = query.filter(
        (models.BankTransaction.status == "reviewed") | 
        (models.BankTransaction.status == "posted")
    )
    if start_date:
        query = query.filter(models.BankTransaction.date >= start_date)
    if end_date:
        query = query.filter(models.BankTransaction.date <= end_date)
    return query.order_by(models.BankTransaction.date.desc()).all()

@router.get("/{id}", response_model=schemas.BankTransactionOut)
def get_transaction(id: int, db: Session = Depends(get_db)):
    """Get a specific bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return txn

@router.put("/{id}", response_model=schemas.BankTransactionOut)
def update_transaction(
    id: int,
    update: schemas.BankTransactionUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Verify user has access to this transaction's company
    if current_user.role != "Owner":
        if not txn.company_id or txn.company_id not in [c.id for c in current_user.assigned_companies]:
            raise HTTPException(status_code=403, detail="Not authorized to update this transaction")
    
    # Prevent changing company_id if user doesn't have access to new company
    if update.company_id and update.company_id != txn.company_id:
        if current_user.role != "Owner":
            if update.company_id not in [c.id for c in current_user.assigned_companies]:
                raise HTTPException(status_code=403, detail="Not authorized to assign transaction to this company")
    
    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(txn, key, value)
    
    db.commit()
    db.refresh(txn)
    return txn

@router.delete("/{id}")
def delete_transaction(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # Verify user has access to this transaction's company
    if current_user.role != "Owner":
        if not txn.company_id or txn.company_id not in [c.id for c in current_user.assigned_companies]:
            raise HTTPException(status_code=403, detail="Not authorized to delete this transaction")
    
    db.delete(txn)
    db.commit()
    return {"message": "Transaction deleted successfully"}

@router.patch("/{id}/category", response_model=schemas.BankTransactionOut)
def change_category(id: int, category_update: CategoryUpdate, db: Session = Depends(get_db)):
    """Change the category of a bank transaction"""
    txn = db.query(models.BankTransaction).filter(models.BankTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    txn.category = category_update.category
    db.commit()
    db.refresh(txn)
    return txn
