from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from datetime import date as date_type
import models, schemas
from typing import Optional

router = APIRouter(prefix="/api/budget-vs-spent", tags=["Budget vs Spent"])

@router.get("/", response_model=list[schemas.BudgetVsSpentOut])
def get_budget_vs_spent(
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    start_date: Optional[date_type] = Query(None, description="Filter by start date (YYYY-MM-DD)"),
    end_date: Optional[date_type] = Query(None, description="Filter by end date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """
    Get budget vs spent comparison for all categories (including loans)
    Loans are displayed but excluded from summary calculations
    """
    # Get all transaction categories for the company (including Loan categories)
    # Categories are now company-specific
    query = db.query(models.TransactionCategoryModel)
    if company_id:
        query = query.filter(models.TransactionCategoryModel.company_id == company_id)
    categories = query.all()
    
    results = []
    
    for category in categories:
        # For loan categories, use LoanTransaction table
        # For other categories, use BankTransaction table
        if category.transaction_type == "Loan":
            # Calculate spent for loan category from LoanTransaction table
            transaction_query = db.query(
                func.sum(models.LoanTransaction.amount).label('total')
            ).filter(
                models.LoanTransaction.transaction_category_id == category.id
            ).filter(
                (models.LoanTransaction.status == "reviewed") | 
                (models.LoanTransaction.status == "posted")
            )
            
            if company_id:
                transaction_query = transaction_query.filter(
                    models.LoanTransaction.company_id == company_id
                )
            if start_date:
                transaction_query = transaction_query.filter(
                    models.LoanTransaction.date >= start_date
                )
            if end_date:
                transaction_query = transaction_query.filter(
                    models.LoanTransaction.date <= end_date
                )
            
            result = transaction_query.first()
            spent = abs(result.total) if result.total else 0.0
            remaining = category.budget - spent
            percentage_used = (spent / category.budget * 100) if category.budget > 0 else 0.0
            
            # Get all loan transactions for this category
            transactions_query = db.query(models.LoanTransaction).filter(
                models.LoanTransaction.transaction_category_id == category.id
            ).filter(
                (models.LoanTransaction.status == "reviewed") | 
                (models.LoanTransaction.status == "posted")
            )
            
            if company_id:
                transactions_query = transactions_query.filter(
                    models.LoanTransaction.company_id == company_id
                )
            if start_date:
                transactions_query = transactions_query.filter(
                    models.LoanTransaction.date >= start_date
                )
            if end_date:
                transactions_query = transactions_query.filter(
                    models.LoanTransaction.date <= end_date
                )
            
            transactions = transactions_query.order_by(models.LoanTransaction.date.desc()).all()
            # Convert LoanTransaction to BankTransactionOut schema for consistency
            transaction_list = []
            for t in transactions:
                transaction_list.append(schemas.BankTransactionOut(
                    id=t.id,
                    vendor=t.vendor or "",
                    category=t.category or "",
                    amount=t.amount or 0.0,
                    status=t.status or "reviewed",
                    date=t.date,
                    description=t.description,
                    company_name=t.company_name,
                    company_id=t.company_id,
                    transaction_category_id=t.transaction_category_id
                ))
        else:
            # Calculate spent/income for expense/income categories from BankTransaction table
            transaction_query = db.query(
                func.sum(models.BankTransaction.amount).label('total')
            ).filter(
                models.BankTransaction.transaction_category_id == category.id
            ).filter(
                (models.BankTransaction.status == "reviewed") | 
                (models.BankTransaction.status == "posted")
            )
            
            if company_id:
                transaction_query = transaction_query.filter(
                    models.BankTransaction.company_id == company_id
                )
            if start_date:
                transaction_query = transaction_query.filter(
                    models.BankTransaction.date >= start_date
                )
            if end_date:
                transaction_query = transaction_query.filter(
                    models.BankTransaction.date <= end_date
                )
            
            result = transaction_query.first()
            spent = abs(result.total) if result.total else 0.0
            
            # For income categories, spent is actually income received
            # For expense categories, spent is expenses made
            if category.transaction_type == "Income":
                # For income, we want to see how much income we've received vs budget
                spent = abs(result.total) if result.total else 0.0
                remaining = category.budget - spent  # How much more we can earn
            else:
                # For expenses, spent is how much we've spent
                spent = abs(result.total) if result.total else 0.0
                remaining = category.budget - spent  # How much budget is left
            
            percentage_used = (spent / category.budget * 100) if category.budget > 0 else 0.0
            
            # Get all transactions for this category
            transactions_query = db.query(models.BankTransaction).filter(
                models.BankTransaction.transaction_category_id == category.id
            ).filter(
                (models.BankTransaction.status == "reviewed") | 
                (models.BankTransaction.status == "posted")
            )
            
            if company_id:
                transactions_query = transactions_query.filter(
                    models.BankTransaction.company_id == company_id
                )
            if start_date:
                transactions_query = transactions_query.filter(
                    models.BankTransaction.date >= start_date
                )
            if end_date:
                transactions_query = transactions_query.filter(
                    models.BankTransaction.date <= end_date
                )
            
            transactions = transactions_query.order_by(models.BankTransaction.date.desc()).all()
            transaction_list = [schemas.BankTransactionOut.model_validate(t) for t in transactions]
        
        results.append(schemas.BudgetVsSpentOut(
            category_id=category.id,
            category_name=category.name,
            transaction_type=category.transaction_type,
            budget=category.budget,
            spent=spent,
            remaining=remaining,
            percentage_used=round(percentage_used, 2),
            company_id=category.company_id,
            transactions=transaction_list
        ))
    
    return results

