from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
from typing import Optional
from datetime import date as date_type
import models, schemas
import pandas as pd
from datetime import datetime
from io import BytesIO

router = APIRouter(prefix="/api/pending-transactions", tags=["Pending Transactions"])

@router.post("/upload-excel")
def upload_excel(
    file: UploadFile = File(...),
    company_id: Optional[int] = Query(None, description="Company ID for the transactions"),
    bank_account_id: Optional[int] = Query(None, description="Bank Account ID for the transactions"),
    layout: Optional[str] = Query("amount", description="Excel layout: 'amount' (single Amount column) or 'credit_debit' (Credit and Debit columns)"),
    db: Session = Depends(get_db)
):
    """
    Upload Excel file and create pending transactions.
    layout=amount: Expected columns Date, Vendor/Description, Amount.
    layout=credit_debit: Expected columns Date, Vendor/Description, Credit, Debit (amount = credit - debit).
    """
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="File must be an Excel file (.xlsx or .xls)")
    
    try:
        # Read Excel file
        contents = file.file.read()
        df = pd.read_excel(BytesIO(contents))
        
        # Remove any completely empty rows/columns
        df = df.dropna(how='all')
        
        # Normalize column names (case-insensitive, handle common variations)
        # Convert to string first to handle any numeric column names
        df.columns = [str(col).strip().lower() if pd.notna(col) else f'col_{i}' for i, col in enumerate(df.columns)]
        
        # Remove unnamed columns after normalization
        df = df.loc[:, ~df.columns.str.contains('^unnamed', na=False)]
        
        # Map common column names
        date_col = None
        vendor_col = None
        amount_col = None
        credit_col = None
        debit_col = None
        description_col = None
        check_ref_col = None
        category_col = None
        
        for col in df.columns:
            if not isinstance(col, str):
                continue
            col_lower = str(col).lower()
            if 'date' in col_lower and date_col is None:
                date_col = col
            elif ('vendor' in col_lower or 'payee' in col_lower) and vendor_col is None:
                vendor_col = col
            elif 'description' in col_lower and description_col is None:
                description_col = col
            elif ('amount' in col_lower or 'value' in col_lower or 'total' in col_lower) and amount_col is None:
                amount_col = col
            elif 'credit' in col_lower and credit_col is None:
                credit_col = col
            elif 'debit' in col_lower and debit_col is None:
                debit_col = col
            elif ('ref' in col_lower or 'check' in col_lower) and check_ref_col is None:
                check_ref_col = col
            elif 'category' in col_lower and category_col is None:
                category_col = col
        
        # Use description as vendor if vendor not found
        if not vendor_col and description_col:
            vendor_col = description_col
        
        use_credit_debit = (layout or "").strip().lower() == "credit_debit"
        if use_credit_debit:
            if not date_col or not vendor_col:
                raise HTTPException(
                    status_code=400,
                    detail=f"Excel file must contain Date and Vendor/Description. For Credit/Debit layout, also Credit and Debit columns. Found: {list(df.columns)}"
                )
            if not credit_col and not debit_col:
                raise HTTPException(
                    status_code=400,
                    detail=f"Credit/Debit layout requires Credit and/or Debit columns. Found: {list(df.columns)}"
                )
        else:
            if not date_col or not vendor_col or not amount_col:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Excel file must contain Date, Vendor/Description, and Amount columns. Found: {list(df.columns)}"
                )
        
        created_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                # Skip rows where all key columns are empty
                if use_credit_debit:
                    skip = pd.isna(row[date_col]) and pd.isna(row[vendor_col])
                    if skip:
                        continue
                    # Also skip if both credit and debit are empty or zero
                    c = 0.0
                    d = 0.0
                    if credit_col and credit_col in row.index and pd.notna(row[credit_col]):
                        try:
                            c = float(row[credit_col])
                        except (ValueError, TypeError):
                            pass
                    if debit_col and debit_col in row.index and pd.notna(row[debit_col]):
                        try:
                            d = float(row[debit_col])
                        except (ValueError, TypeError):
                            pass
                    if c == 0.0 and d == 0.0:
                        continue
                else:
                    if pd.isna(row[date_col]) and pd.isna(row[vendor_col]) and pd.isna(row[amount_col]):
                        continue
                
                # Parse date (handle MM/DD/YY format) - fix timezone issue
                date_val = None
                if date_col in row.index and pd.notna(row[date_col]):
                    try:
                        # Handle different date types from Excel
                        if isinstance(row[date_col], pd.Timestamp):
                            # Excel datetime - extract date only, no timezone conversion
                            date_val = row[date_col].date()
                        elif isinstance(row[date_col], datetime):
                            # Python datetime object
                            date_val = row[date_col].date()
                        elif isinstance(row[date_col], (int, float)):
                            # Excel serial date number - convert using origin
                            date_val = pd.to_datetime(row[date_col], origin='1899-12-30', unit='D').date()
                        else:
                            # Try parsing as string
                            date_str = str(row[date_col]).strip()
                            
                            # Try MM/DD/YY format first (most common in US Excel)
                            if "/" in date_str:
                                # Try 2-digit year first
                                try:
                                    parsed = pd.to_datetime(date_str, format='%m/%d/%y', errors='coerce')
                                    if pd.notna(parsed):
                                        date_val = parsed.date()
                                    else:
                                        # Try 4-digit year
                                        parsed = pd.to_datetime(date_str, format='%m/%d/%Y', errors='coerce')
                                        if pd.notna(parsed):
                                            date_val = parsed.date()
                                except:
                                    # Fallback to pandas auto-parsing
                                    parsed = pd.to_datetime(date_str, errors='coerce')
                                    if pd.notna(parsed):
                                        date_val = parsed.date()
                            else:
                                # Try pandas auto-parsing for other formats
                                parsed = pd.to_datetime(row[date_col], errors='coerce')
                                if pd.notna(parsed):
                                    date_val = parsed.date()
                    except Exception as e:
                        print(f"Error parsing date {row[date_col]}: {e}")
                        pass
                
                # Get vendor and description - preserve FULL description from Excel
                vendor_val = ""
                description_val = ""
                
                # Priority: Use description column if it exists, otherwise use vendor column
                # This ensures we get the FULL description from Excel
                if description_col and description_col in row.index and pd.notna(row[description_col]):
                    # Get the FULL description from Excel - no truncation
                    description_val = str(row[description_col]).strip()
                elif vendor_col in row.index and pd.notna(row[vendor_col]):
                    # Fallback to vendor column if description column doesn't exist
                    description_val = str(row[vendor_col]).strip()
                
                # Extract vendor from description if needed (for backward compatibility)
                if vendor_col in row.index and pd.notna(row[vendor_col]):
                    vendor_val = str(row[vendor_col]).strip()
                elif description_val:
                    # If no vendor column, try to extract from description
                    if "/" in description_val:
                        vendor_val = description_val.split("/")[-1].strip()
                    else:
                        vendor_val = description_val
                
                # Clean up vendor name only (remove asterisks, extra spaces)
                # But preserve the FULL description as-is from Excel
                vendor_val = vendor_val.replace("*", "").strip()
                # Keep description full - only remove asterisks if present, but don't truncate
                if description_val:
                    description_val = description_val.replace("*", "").strip()
                
                # Get Check/Ref number - format to remove decimal if it's a whole number
                check_ref_val = ""
                if check_ref_col and check_ref_col in row.index and pd.notna(row[check_ref_col]):
                    check_ref_raw = row[check_ref_col]
                    # If it's a number, format it to remove .0
                    try:
                        if isinstance(check_ref_raw, (int, float)):
                            # If it's a whole number, convert to int to remove decimal
                            if float(check_ref_raw).is_integer():
                                check_ref_val = str(int(check_ref_raw))
                            else:
                                check_ref_val = str(check_ref_raw)
                        else:
                            check_ref_val = str(check_ref_raw).strip()
                    except:
                        check_ref_val = str(check_ref_raw).strip()
                
                # Get Bank Category from Excel
                bank_category_val = ""
                if category_col and category_col in row.index and pd.notna(row[category_col]):
                    bank_category_val = str(row[category_col]).strip()
                
                # Parse amount: single column or credit/debit columns
                amount_val = 0.0
                if use_credit_debit:
                    c = 0.0
                    d = 0.0
                    if credit_col and credit_col in row.index and pd.notna(row[credit_col]):
                        try:
                            c = float(row[credit_col])
                        except (ValueError, TypeError):
                            c = 0.0
                    if debit_col and debit_col in row.index and pd.notna(row[debit_col]):
                        try:
                            d = float(row[debit_col])
                        except (ValueError, TypeError):
                            d = 0.0
                    # Credit = positive, Debit = negative in single amount column
                    amount_val = c - d
                else:
                    if amount_col in row.index and pd.notna(row[amount_col]):
                        try:
                            amount_val = float(row[amount_col])
                        except (ValueError, TypeError):
                            amount_val = 0.0
                
                # Skip if amount is 0 and vendor is empty
                if amount_val == 0.0 and not vendor_val:
                    continue
                
                # Create pending transaction with no category (user will select manually)
                # Store raw data from Excel - no automatic categorization
                # Preserve negative sign from Excel
                pending_txn = models.BankPending(
                    date=date_val,
                    vendor=vendor_val,
                    description=description_val,
                    amount=amount_val,  # Store actual value (preserve negative sign)
                    category="Uncategorized",  # Default - user will select category
                    check_ref=check_ref_val if check_ref_val else None,
                    bank_category=bank_category_val if bank_category_val else None,
                    transaction_category_id=None,  # No category assigned yet
                    company_id=company_id,  # Assign to selected company
                    bank_account_id=bank_account_id,  # Assign to selected bank account
                    status="in_review"
                )
                db.add(pending_txn)
                created_count += 1
                
            except Exception as e:
                errors.append(f"Row {index + 2}: {str(e)}")  # +2 because Excel is 1-indexed and has header
        
        db.commit()
        
        return {
            "message": f"Successfully created {created_count} pending transactions",
            "created": created_count,
            "errors": errors if errors else None
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error processing Excel file: {str(e)}")

@router.get("/", response_model=list[schemas.BankPendingOut])
def get_pending_transactions(
    company_id: Optional[int] = Query(None, description="Filter by company ID"),
    start_date: Optional[date_type] = Query(None, description="Filter by start date (YYYY-MM-DD)"),
    end_date: Optional[date_type] = Query(None, description="Filter by end date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """Get all pending transactions, optionally filtered by company and date range"""
    query = db.query(models.BankPending).filter(models.BankPending.status == "in_review")
    if company_id:
        query = query.filter(models.BankPending.company_id == company_id)
    if start_date:
        query = query.filter(models.BankPending.date >= start_date)
    if end_date:
        query = query.filter(models.BankPending.date <= end_date)
    return query.order_by(models.BankPending.date.desc()).all()

@router.get("/{id}", response_model=schemas.BankPendingOut)
def get_pending_transaction(id: int, db: Session = Depends(get_db)):
    """Get a specific pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    return txn

@router.put("/{id}", response_model=schemas.BankPendingOut)
def update_pending_transaction(
    id: int,
    update: schemas.BankPendingUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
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
def delete_pending_transaction(id: int, db: Session = Depends(get_db)):
    """Delete a pending transaction"""
    txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
    db.delete(txn)
    db.commit()
    return {"message": "Pending transaction deleted successfully"}

@router.patch("/{id}/review")
def review_pending_transaction(id: int, db: Session = Depends(get_db)):
    """
    Review a pending transaction - moves it to BankTransaction or LoanTransaction table based on category type
    This is called automatically when user selects a category
    """
    pending_txn = db.query(models.BankPending).filter(models.BankPending.id == id).first()
    if not pending_txn:
        raise HTTPException(status_code=404, detail="Pending transaction not found")
    
    if pending_txn.status == "reviewed":
        raise HTTPException(status_code=400, detail="Transaction already reviewed")
    
    # Check if the category is a loan
    is_loan = False
    if pending_txn.transaction_category_id:
        category = db.query(models.TransactionCategoryModel).filter(
            models.TransactionCategoryModel.id == pending_txn.transaction_category_id
        ).first()
        if category and category.transaction_type == "Loan":
            is_loan = True
    
    if is_loan:
        # Create loan transaction with reviewed status
        loan_txn = models.LoanTransaction(
            date=pending_txn.date,
            vendor=pending_txn.vendor,
            description=pending_txn.description,
            amount=pending_txn.amount,
            category=pending_txn.category or "Uncategorized",
            check_ref=pending_txn.check_ref,
            bank_category=pending_txn.bank_category,
            company_name=pending_txn.company_name,
            company_id=pending_txn.company_id,
            transaction_category_id=pending_txn.transaction_category_id,
            status="reviewed"
        )
        db.add(loan_txn)
        
        # Update pending transaction status
        pending_txn.status = "reviewed"
        
        db.commit()
        db.refresh(loan_txn)
        return schemas.LoanTransactionOut.model_validate(loan_txn)
    else:
        # Create bank transaction with reviewed status
        bank_txn = models.BankTransaction(
            date=pending_txn.date,
            vendor=pending_txn.vendor,
            description=pending_txn.description,
            amount=pending_txn.amount,
            category=pending_txn.category or "Uncategorized",
            company_name=pending_txn.company_name,
            company_id=pending_txn.company_id,
            transaction_category_id=pending_txn.transaction_category_id,
            bank_account_id=pending_txn.bank_account_id,
            status="reviewed"
        )
        db.add(bank_txn)
        
        # Update pending transaction status
        pending_txn.status = "reviewed"
        
        db.commit()
        db.refresh(bank_txn)
        return schemas.BankTransactionOut.model_validate(bank_txn)

