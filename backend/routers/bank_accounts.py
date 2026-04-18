from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/bank-accounts", tags=["Bank Accounts"])


@router.get("/", response_model=list[schemas.BankAccountOut])
def get_bank_accounts(
    company_id: int | None = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(models.BankAccount)
    if company_id:
        q = q.filter(models.BankAccount.company_id == company_id)
    return q.order_by(models.BankAccount.account_name).all()


@router.get("/{id}", response_model=schemas.BankAccountOut)
def get_bank_account(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    acct = db.query(models.BankAccount).filter(models.BankAccount.id == id).first()
    if not acct:
        raise HTTPException(status_code=404, detail="Bank account not found")
    return acct


@router.post("/", response_model=schemas.BankAccountOut)
def create_bank_account(
    payload: schemas.BankAccountCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    acct = models.BankAccount(**payload.model_dump())
    db.add(acct)
    db.commit()
    db.refresh(acct)
    return acct


@router.put("/{id}", response_model=schemas.BankAccountOut)
def update_bank_account(
    id: int,
    payload: schemas.BankAccountUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    acct = db.query(models.BankAccount).filter(models.BankAccount.id == id).first()
    if not acct:
        raise HTTPException(status_code=404, detail="Bank account not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(acct, key, value)
    db.commit()
    db.refresh(acct)
    return acct


@router.delete("/{id}")
def delete_bank_account(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    acct = db.query(models.BankAccount).filter(models.BankAccount.id == id).first()
    if not acct:
        raise HTTPException(status_code=404, detail="Bank account not found")
    db.delete(acct)
    db.commit()
    return {"message": "Bank account deleted"}
