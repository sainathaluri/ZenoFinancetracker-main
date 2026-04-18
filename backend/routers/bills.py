import os
import shutil
import re
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
import models, schemas
from typing import Optional

router = APIRouter(prefix="/api/bills", tags=["Bills"])

UPLOAD_DIR = "uploads/bills"
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _get_bill_or_404(id: int, db: Session) -> models.Bill:
    bill = db.query(models.Bill).filter(models.Bill.id == id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill


@router.get("/", response_model=list[schemas.BillOut])
def get_bills(
    company_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(models.Bill)
    if company_id:
        q = q.filter(models.Bill.company_id == company_id)
    if status:
        q = q.filter(models.Bill.status == status)
    return q.order_by(models.Bill.bill_date.desc()).all()


@router.get("/{id}", response_model=schemas.BillOut)
def get_bill(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _get_bill_or_404(id, db)


@router.post("/", response_model=schemas.BillOut)
def create_bill(
    data: schemas.BillCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bill = models.Bill(
        bill_no=data.bill_no,
        bill_date=data.bill_date,
        due_date=data.due_date,
        description=data.description,
        amount=data.amount,
        transaction_category_id=data.transaction_category_id,
        company_id=data.company_id,
        status=data.status or "pending",
    )
    db.add(bill)
    db.flush()  # get bill.id before adding line items

    for item in data.line_items:
        li = models.BillLineItem(
            bill_id=bill.id,
            transaction_category_id=item.transaction_category_id,
            description=item.description,
            amount=item.amount,
        )
        db.add(li)

    db.commit()
    db.refresh(bill)
    return bill


@router.put("/{id}", response_model=schemas.BillOut)
def update_bill(
    id: int,
    data: schemas.BillUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bill = _get_bill_or_404(id, db)

    if data.bill_date is not None:
        bill.bill_date = data.bill_date
    if data.due_date is not None:
        bill.due_date = data.due_date
    if data.bill_no is not None:
        bill.bill_no = data.bill_no
    if data.description is not None:
        bill.description = data.description
    if data.amount is not None:
        bill.amount = data.amount
    if data.transaction_category_id is not None:
        bill.transaction_category_id = data.transaction_category_id
    if data.company_id is not None:
        bill.company_id = data.company_id
    if data.status is not None:
        bill.status = data.status

    # Replace line items if provided
    if data.line_items is not None:
        for li in list(bill.line_items):
            db.delete(li)
        db.flush()
        for item in data.line_items:
            li = models.BillLineItem(
                bill_id=bill.id,
                transaction_category_id=item.transaction_category_id,
                description=item.description,
                amount=item.amount,
            )
            db.add(li)

    db.commit()
    db.refresh(bill)
    return bill


@router.post("/{id}/attachment", response_model=schemas.BillOut)
async def upload_attachment(
    id: int,
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bill = _get_bill_or_404(id, db)

    safe_name = re.sub(r"[^\w.\-]", "_", file.filename)
    dest = os.path.join(UPLOAD_DIR, f"{id}_{safe_name}")
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)

    # Remove old attachment
    if bill.attachment_path and os.path.exists(bill.attachment_path):
        os.remove(bill.attachment_path)

    bill.attachment_path = dest
    db.commit()
    db.refresh(bill)
    return bill


@router.delete("/{id}/attachment", response_model=schemas.BillOut)
def remove_attachment(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bill = _get_bill_or_404(id, db)
    if bill.attachment_path and os.path.exists(bill.attachment_path):
        os.remove(bill.attachment_path)
    bill.attachment_path = None
    db.commit()
    db.refresh(bill)
    return bill


@router.delete("/{id}")
def delete_bill(
    id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bill = _get_bill_or_404(id, db)
    if bill.attachment_path and os.path.exists(bill.attachment_path):
        os.remove(bill.attachment_path)
    db.delete(bill)
    db.commit()
    return {"message": "Bill deleted"}
