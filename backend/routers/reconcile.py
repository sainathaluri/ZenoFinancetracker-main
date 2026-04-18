from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import or_, cast, String
from database import get_db
from auth import get_current_user
import models, schemas
from typing import Optional, List

router = APIRouter(prefix="/api/reconcile", tags=["Reconcile"])


def _txn_query(db: Session):
    return (
        db.query(models.BankTransaction)
        .options(
            selectinload(models.BankTransaction.bank_account),
            selectinload(models.BankTransaction.bill).selectinload(
                models.Bill.line_items
            ).selectinload(models.BillLineItem.category),
        )
    )


@router.get("/", response_model=List[schemas.ReconcileTxOut])
def list_transactions(
    company_id: Optional[int] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = _txn_query(db).filter(
        models.BankTransaction.status.in_(["reviewed", "posted", "matched"])
    )
    if company_id:
        q = q.filter(models.BankTransaction.company_id == company_id)
    if start_date:
        q = q.filter(models.BankTransaction.date >= start_date)
    if end_date:
        q = q.filter(models.BankTransaction.date <= end_date)
    if search:
        q = q.filter(
            or_(
                models.BankTransaction.description.ilike(f"%{search}%"),
                models.BankTransaction.vendor.ilike(f"%{search}%"),
                cast(models.BankTransaction.amount, String).contains(search),
            )
        )
    return q.order_by(models.BankTransaction.date.desc()).all()


@router.get("/unmatched-bills", response_model=List[schemas.BillBrief])
def get_unmatched_bills(
    company_id: Optional[int] = Query(None),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return bills that are not yet linked to any bank transaction."""
    matched_ids = (
        db.query(models.BankTransaction.bill_id)
        .filter(models.BankTransaction.bill_id.isnot(None))
        .subquery()
    )
    q = (
        db.query(models.Bill)
        .options(
            selectinload(models.Bill.line_items).selectinload(models.BillLineItem.category)
        )
        .filter(models.Bill.id.notin_(matched_ids))
    )
    if company_id:
        q = q.filter(models.Bill.company_id == company_id)
    return q.order_by(models.Bill.bill_date.desc()).all()


@router.post("/match", response_model=schemas.ReconcileTxOut)
def match_transaction(
    data: schemas.MatchRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    txn = db.query(models.BankTransaction).filter(
        models.BankTransaction.id == data.transaction_id
    ).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")

    bill = db.query(models.Bill).filter(models.Bill.id == data.bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    # Check bill isn't already matched to another transaction
    already = db.query(models.BankTransaction).filter(
        models.BankTransaction.bill_id == data.bill_id,
        models.BankTransaction.id != data.transaction_id,
    ).first()
    if already:
        raise HTTPException(status_code=400, detail="This bill is already matched to another transaction.")

    txn.bill_id = data.bill_id
    txn.status = "matched"
    db.commit()

    return _txn_query(db).filter(models.BankTransaction.id == txn.id).first()


@router.delete("/unmatch/{transaction_id}", response_model=schemas.ReconcileTxOut)
def unmatch_transaction(
    transaction_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    txn = db.query(models.BankTransaction).filter(
        models.BankTransaction.id == transaction_id
    ).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")

    txn.bill_id = None
    txn.status = "posted"
    db.commit()

    return _txn_query(db).filter(models.BankTransaction.id == txn.id).first()
