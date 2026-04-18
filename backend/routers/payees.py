from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/payees", tags=["Payees"])


@router.get("/", response_model=list[schemas.PayeeOut])
def get_payees(
    payee_type: str | None = None,
    company_id: int | None = None,
    search: str | None = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(models.Payee)
    if payee_type:
        q = q.filter(models.Payee.payee_type == payee_type)
    if company_id:
        q = q.filter(models.Payee.company_id == company_id)
    if search:
        term = f"%{search}%"
        q = q.filter(
            (models.Payee.first_name.ilike(term)) | (models.Payee.last_name.ilike(term))
        )
    return q.all()


@router.get("/{id}", response_model=schemas.PayeeOut)
def get_payee(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payee = db.query(models.Payee).filter(models.Payee.id == id).first()
    if not payee:
        raise HTTPException(status_code=404, detail="Payee not found")
    return payee


@router.post("/", response_model=schemas.PayeeOut)
def create_payee(
    payload: schemas.PayeeCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payee = models.Payee(**payload.model_dump())
    db.add(payee)
    db.commit()
    db.refresh(payee)
    return payee


@router.put("/{id}", response_model=schemas.PayeeOut)
def update_payee(
    id: int,
    payload: schemas.PayeeUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payee = db.query(models.Payee).filter(models.Payee.id == id).first()
    if not payee:
        raise HTTPException(status_code=404, detail="Payee not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(payee, key, value)
    db.commit()
    db.refresh(payee)
    return payee


@router.delete("/{id}")
def delete_payee(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payee = db.query(models.Payee).filter(models.Payee.id == id).first()
    if not payee:
        raise HTTPException(status_code=404, detail="Payee not found")
    db.delete(payee)
    db.commit()
    return {"message": "Payee deleted"}
