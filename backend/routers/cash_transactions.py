from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from auth import get_current_user
import models, schemas
from datetime import date as DateType
from typing import Optional

router = APIRouter(prefix="/api/cash-transactions", tags=["Cash Transactions"])


# ── helpers ────────────────────────────────────────────────────────────────

def _base_query(db: Session, cash_source_id=None, transaction_type=None,
                date_from=None, date_to=None, category=None):
    q = db.query(models.CashTransaction)
    if cash_source_id:
        q = q.filter(models.CashTransaction.cash_source_id == cash_source_id)
    if transaction_type:
        q = q.filter(models.CashTransaction.transaction_type == transaction_type)
    if date_from:
        q = q.filter(models.CashTransaction.date >= date_from)
    if date_to:
        q = q.filter(models.CashTransaction.date <= date_to)
    if category:
        q = q.filter(models.CashTransaction.category == category)
    return q


# ── CRUD ───────────────────────────────────────────────────────────────────

@router.get("/", response_model=list[schemas.CashTransactionOut])
def get_transactions(
    cash_source_id: Optional[int] = None,
    transaction_type: Optional[str] = None,
    date_from: Optional[DateType] = None,
    date_to: Optional[DateType] = None,
    category: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        _base_query(db, cash_source_id, transaction_type, date_from, date_to, category)
        .order_by(models.CashTransaction.date.desc())
        .all()
    )


@router.get("/summary", response_model=schemas.CashOverviewSummary)
def get_summary(
    date_from: Optional[DateType] = None,
    date_to: Optional[DateType] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns total CashIn, CashOut, Net Balance overall plus a
    per-source breakdown.
    """

    def amount_sum(tx_type: str, source_id=None):
        q = db.query(func.coalesce(func.sum(models.CashTransaction.amount), 0)).filter(
            models.CashTransaction.transaction_type == tx_type
        )
        if source_id is not None:
            q = q.filter(models.CashTransaction.cash_source_id == source_id)
        if date_from:
            q = q.filter(models.CashTransaction.date >= date_from)
        if date_to:
            q = q.filter(models.CashTransaction.date <= date_to)
        return float(q.scalar())

    total_in = amount_sum("CashIn")
    total_out = amount_sum("CashOut")

    # Per-source breakdown
    sources = db.query(models.CashSource).all()
    by_source = []
    for src in sources:
        s_in = amount_sum("CashIn", src.id)
        s_out = amount_sum("CashOut", src.id)
        if s_in == 0 and s_out == 0:
            continue  # skip sources with no activity
        by_source.append(
            schemas.CashSourceSummary(
                cash_source_id=src.id,
                cash_source_name=src.name,
                company_id=src.company_id,
                total_cash_in=s_in,
                total_cash_out=s_out,
                net_balance=s_in - s_out,
            )
        )

    return schemas.CashOverviewSummary(
        total_cash_in=total_in,
        total_cash_out=total_out,
        net_balance=total_in - total_out,
        by_source=by_source,
    )


@router.get("/{id}", response_model=schemas.CashTransactionOut)
def get_transaction(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx = db.query(models.CashTransaction).filter(models.CashTransaction.id == id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return tx


@router.post("/", response_model=schemas.CashTransactionOut)
def create_transaction(
    payload: schemas.CashTransactionCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Validate: CashOut requires a payee
    if payload.transaction_type == "CashOut" and not payload.payee_id:
        raise HTTPException(
            status_code=422,
            detail="payee_id is required for CashOut transactions",
        )

    tx = models.CashTransaction(**payload.model_dump())
    db.add(tx)
    db.commit()
    db.refresh(tx)
    # Reload with relationships
    db.expire(tx)
    return db.query(models.CashTransaction).filter(models.CashTransaction.id == tx.id).first()


@router.put("/{id}", response_model=schemas.CashTransactionOut)
def update_transaction(
    id: int,
    payload: schemas.CashTransactionUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx = db.query(models.CashTransaction).filter(models.CashTransaction.id == id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(tx, key, value)
    db.commit()
    db.refresh(tx)
    return tx


@router.delete("/{id}")
def delete_transaction(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx = db.query(models.CashTransaction).filter(models.CashTransaction.id == id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(tx)
    db.commit()
    return {"message": "Transaction deleted"}
