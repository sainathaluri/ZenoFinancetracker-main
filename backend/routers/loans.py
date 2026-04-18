from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
from typing import Optional
from datetime import date as date_type
import models, schemas

router = APIRouter(prefix="/api/loans", tags=["Loans"])

@router.post("/", response_model=schemas.LoanTransactionOut)
def create_loan_transaction(
    transaction: schemas.LoanTransactionCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new loan transaction - must include company_id"""
    if not transaction.company_id:
        raise HTTPException(status_code=400, detail="company_id is required")
    
    # Verify user has access to this company
    if current_user.role != "Owner":
        if transaction.company_id not in [c.id for c in current_user.assigned_companies]:
            raise HTTPException(status_code=403, detail="Not authorized to create loan transactions for this company")
    
    db_txn = models.LoanTransaction(**transaction.dict())
    db.add(db_txn)
    db.commit()
    db.refresh(db_txn)
    return db_txn

@router.get("/", response_model=list[schemas.LoanTransactionOut])
def get_loan_transactions(
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    start_date: Optional[date_type] = Query(None, description="Filter by start date (YYYY-MM-DD)"),
    end_date: Optional[date_type] = Query(None, description="Filter by end date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """Get all loan transactions, optionally filtered by company and date range"""
    query = db.query(models.LoanTransaction)
    if company_id:
        query = query.filter(models.LoanTransaction.company_id == company_id)
    # Show both "reviewed" and "posted" status transactions
    query = query.filter(
        (models.LoanTransaction.status == "reviewed") | 
        (models.LoanTransaction.status == "posted")
    )
    if start_date:
        query = query.filter(models.LoanTransaction.date >= start_date)
    if end_date:
        query = query.filter(models.LoanTransaction.date <= end_date)
    return query.order_by(models.LoanTransaction.date.desc()).all()

@router.get("/{id}", response_model=schemas.LoanTransactionOut)
def get_loan_transaction(id: int, db: Session = Depends(get_db)):
    """Get a specific loan transaction"""
    txn = db.query(models.LoanTransaction).filter(models.LoanTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Loan transaction not found")
    return txn

@router.put("/{id}", response_model=schemas.LoanTransactionOut)
def update_loan_transaction(
    id: int,
    update: schemas.LoanTransactionUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a loan transaction"""
    txn = db.query(models.LoanTransaction).filter(models.LoanTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Loan transaction not found")
    
    # Verify user has access to this transaction's company
    if current_user.role != "Owner":
        if not txn.company_id or txn.company_id not in [c.id for c in current_user.assigned_companies]:
            raise HTTPException(status_code=403, detail="Not authorized to update this loan transaction")
    
    # Prevent changing company_id if user doesn't have access to new company
    if update.company_id and update.company_id != txn.company_id:
        if current_user.role != "Owner":
            if update.company_id not in [c.id for c in current_user.assigned_companies]:
                raise HTTPException(status_code=403, detail="Not authorized to assign loan transaction to this company")
    
    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(txn, key, value)
    
    db.commit()
    db.refresh(txn)
    return txn

@router.delete("/{id}")
def delete_loan_transaction(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a loan transaction"""
    txn = db.query(models.LoanTransaction).filter(models.LoanTransaction.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Loan transaction not found")
    
    # Verify user has access to this transaction's company
    if current_user.role != "Owner":
        if not txn.company_id or txn.company_id not in [c.id for c in current_user.assigned_companies]:
            raise HTTPException(status_code=403, detail="Not authorized to delete this loan transaction")
    
    db.delete(txn)
    db.commit()
    return {"message": "Loan transaction deleted successfully"}

