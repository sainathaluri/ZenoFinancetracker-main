from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
import models, schemas

router = APIRouter(prefix="/api/cash-sources", tags=["Cash Sources"])


@router.get("/", response_model=list[schemas.CashSourceOut])
def get_cash_sources(
    company_id: int | None = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(models.CashSource)
    if company_id:
        q = q.filter(models.CashSource.company_id == company_id)
    return q.all()


@router.get("/{id}", response_model=schemas.CashSourceOut)
def get_cash_source(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    source = db.query(models.CashSource).filter(models.CashSource.id == id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Cash source not found")
    return source


@router.post("/", response_model=schemas.CashSourceOut)
def create_cash_source(
    payload: schemas.CashSourceCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    source = models.CashSource(**payload.model_dump())
    db.add(source)
    db.commit()
    db.refresh(source)
    return source


@router.put("/{id}", response_model=schemas.CashSourceOut)
def update_cash_source(
    id: int,
    payload: schemas.CashSourceUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    source = db.query(models.CashSource).filter(models.CashSource.id == id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Cash source not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(source, key, value)
    db.commit()
    db.refresh(source)
    return source


@router.delete("/{id}")
def delete_cash_source(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    source = db.query(models.CashSource).filter(models.CashSource.id == id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Cash source not found")
    db.delete(source)
    db.commit()
    return {"message": "Cash source deleted"}
