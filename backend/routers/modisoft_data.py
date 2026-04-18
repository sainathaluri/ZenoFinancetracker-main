from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models, schemas

router = APIRouter(prefix="/api/modisoft-data", tags=["Modisoft Data"])

@router.post("/", response_model=schemas.ModisoftDataOut)
def create_modisoft_entry(entry: schemas.ModisoftDataCreate, db: Session = Depends(get_db)):
    db_entry = models.ModisoftData(**entry.dict())
    db.add(db_entry)
    db.commit()
    db.refresh(db_entry)
    return db_entry

@router.get("/", response_model=list[schemas.ModisoftDataOut])
def get_modisoft_data(db: Session = Depends(get_db)):
    return db.query(models.ModisoftData).all()
