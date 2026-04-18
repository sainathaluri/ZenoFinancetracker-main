from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from database import get_db
from typing import Optional, List
import models, schemas

router = APIRouter(prefix="/api/transaction-categories", tags=["Transaction Categories"])

@router.post("/", response_model=List[schemas.TransactionCategoryOut])
def create_transaction_category(category: schemas.TransactionCategoryCreate, db: Session = Depends(get_db)):
    """Create transaction categories for selected companies (or all if company_ids is empty)"""
    # Validate transaction type
    if category.transaction_type not in ["Expense", "Income", "Loan"]:
        raise HTTPException(status_code=400, detail="Transaction type must be 'Expense', 'Income', or 'Loan'")
    
    # If company_ids is provided, create categories for each company
    # If company_ids is None or empty, create for all companies
    company_ids = category.company_ids if category.company_ids else []
    
    if not company_ids:
        # Get all companies
        all_companies = db.query(models.Company).all()
        company_ids = [c.id for c in all_companies]
    
    created_categories = []
    try:
        for company_id in company_ids:
            # Check if category name already exists for this company
            existing = db.query(models.TransactionCategoryModel).filter(
                models.TransactionCategoryModel.name == category.name,
                models.TransactionCategoryModel.company_id == company_id
            ).first()
            
            if existing:
                continue  # Skip if already exists for this company
            
            # Create category for this company
            db_category = models.TransactionCategoryModel(
                name=category.name,
                transaction_type=category.transaction_type,
                budget=category.budget or 0.0,
                company_id=company_id  # Company-specific category
            )
            db.add(db_category)
            created_categories.append(db_category)
        
        db.commit()
        
        # Refresh all created categories
        for cat in created_categories:
            db.refresh(cat)
        
        return created_categories
    except IntegrityError as e:
        db.rollback()
        err = str(e.orig) if hasattr(e, 'orig') else str(e)
        if "Duplicate entry" in err or "UNIQUE constraint" in err:
            raise HTTPException(status_code=400, detail="Category with this name already exists for the selected company.")
        if "foreign key constraint" in err.lower():
            raise HTTPException(status_code=400, detail="Invalid company ID — company does not exist.")
        raise HTTPException(status_code=400, detail=f"Database constraint error: {err}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create category: {str(e)}")

@router.get("/", response_model=list[schemas.TransactionCategoryOut])
def get_transaction_categories(
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    db: Session = Depends(get_db)
):
    """Get transaction categories for a specific company (company-specific categories)"""
    if company_id:
        # Return categories for this specific company
        query = db.query(models.TransactionCategoryModel).filter(
            models.TransactionCategoryModel.company_id == company_id
        )
    else:
        # If no company_id provided, return all categories
        query = db.query(models.TransactionCategoryModel)
    return query.all()

@router.get("/{id}", response_model=schemas.TransactionCategoryOut)
def get_transaction_category(id: int, db: Session = Depends(get_db)):
    """Get a specific transaction category"""
    category = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.id == id
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Transaction category not found")
    return category

@router.put("/{id}", response_model=schemas.TransactionCategoryOut)
def update_transaction_category(id: int, update: schemas.TransactionCategoryUpdate, db: Session = Depends(get_db)):
    """Update a transaction category"""
    category = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.id == id
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Transaction category not found")
    
    # Check if name is being changed and if it conflicts with existing category for this company
    if update.name and update.name != category.name:
        existing = db.query(models.TransactionCategoryModel).filter(
            models.TransactionCategoryModel.name == update.name,
            models.TransactionCategoryModel.company_id == category.company_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Category name already exists for this company")
    
    # Validate transaction type if provided
    if update.transaction_type and update.transaction_type not in ["Expense", "Income", "Loan"]:
        raise HTTPException(status_code=400, detail="Transaction type must be 'Expense', 'Income', or 'Loan'")
    
    update_data = update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(category, key, value)
    
    db.commit()
    db.refresh(category)
    return category

@router.delete("/{id}")
def delete_transaction_category(id: int, db: Session = Depends(get_db)):
    """Delete a transaction category - sets related transactions' category_id to NULL"""
    category = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.id == id
    ).first()
    if not category:
        raise HTTPException(status_code=404, detail="Transaction category not found")
    
    # Check if category is being used in any transactions
    # If so, set transaction_category_id to NULL instead of preventing deletion
    pending_count = db.query(models.BankPending).filter(
        models.BankPending.transaction_category_id == id
    ).count()
    
    bank_count = db.query(models.BankTransaction).filter(
        models.BankTransaction.transaction_category_id == id
    ).count()
    
    loan_count = db.query(models.LoanTransaction).filter(
        models.LoanTransaction.transaction_category_id == id
    ).count()
    
    # Set transaction_category_id to NULL in all related transactions
    if pending_count > 0:
        db.query(models.BankPending).filter(
            models.BankPending.transaction_category_id == id
        ).update({models.BankPending.transaction_category_id: None})

    if bank_count > 0:
        db.query(models.BankTransaction).filter(
            models.BankTransaction.transaction_category_id == id
        ).update({models.BankTransaction.transaction_category_id: None})

    if loan_count > 0:
        db.query(models.LoanTransaction).filter(
            models.LoanTransaction.transaction_category_id == id
        ).update({models.LoanTransaction.transaction_category_id: None})

    # Null out bill line items referencing this category (FK constraint)
    db.query(models.BillLineItem).filter(
        models.BillLineItem.transaction_category_id == id
    ).update({models.BillLineItem.transaction_category_id: None})

    # Now delete the category
    db.delete(category)
    db.commit()
    return {"message": "Transaction category deleted successfully"}

@router.get("/type/{transaction_type}", response_model=list[schemas.TransactionCategoryOut])
def get_categories_by_type(
    transaction_type: str,
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    db: Session = Depends(get_db)
):
    """Get all categories by transaction type (Expense, Income, or Loan) for a specific company"""
    if transaction_type not in ["Expense", "Income", "Loan"]:
        raise HTTPException(status_code=400, detail="Transaction type must be 'Expense', 'Income', or 'Loan'")
    
    query = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.transaction_type == transaction_type
    )
    
    if company_id:
        query = query.filter(models.TransactionCategoryModel.company_id == company_id)
    
    return query.all()

@router.post("/initialize-defaults")
def initialize_default_categories(db: Session = Depends(get_db)):
    """
    Initialize default categories - global (available to all companies):
    - Deposits (Income)
    - Purchases (Expense)
    - Expenses (Expense)
    - Other Expenses (Expense)
    - Revenue Category (Income) - for deposits
    """
    default_categories = [
        {"name": "Deposits", "transaction_type": "Income", "budget": 0.0},
        {"name": "Purchases", "transaction_type": "Expense", "budget": 0.0},
        {"name": "Expenses", "transaction_type": "Expense", "budget": 0.0},
        {"name": "Other Expenses", "transaction_type": "Expense", "budget": 0.0},
        {"name": "Revenue Category", "transaction_type": "Income", "budget": 0.0},
    ]
    
    # Get all companies
    all_companies = db.query(models.Company).all()
    company_ids = [c.id for c in all_companies]
    
    created = []
    skipped = []
    
    for cat_data in default_categories:
        for company_id in company_ids:
            # Check if category exists for this company
            existing = db.query(models.TransactionCategoryModel).filter(
                models.TransactionCategoryModel.name == cat_data["name"],
                models.TransactionCategoryModel.company_id == company_id
            ).first()
            if not existing:
                category = models.TransactionCategoryModel(
                    name=cat_data["name"],
                    transaction_type=cat_data["transaction_type"],
                    budget=cat_data["budget"],
                    company_id=company_id  # Company-specific category
                )
                db.add(category)
                if cat_data["name"] not in created:
                    created.append(cat_data["name"])
            else:
                if cat_data["name"] not in skipped:
                    skipped.append(cat_data["name"])
    
    db.commit()
    
    return {
        "message": "Default categories initialized",
        "created": created,
        "skipped": skipped,
        "total_created": len(created)
    }

