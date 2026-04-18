from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models

router = APIRouter(prefix="/api/pl-report", tags=["Profit & Loss Report"])

@router.get("/")
def get_pl_report(db: Session = Depends(get_db)):
    deposits = db.query(models.BankTransaction).filter(models.BankTransaction.category == "Deposits", models.BankTransaction.status == "Posted").all()
    purchases = db.query(models.BankTransaction).filter(models.BankTransaction.category == "Purchases", models.BankTransaction.status == "Posted").all()
    expenses = db.query(models.BankTransaction).filter(models.BankTransaction.category == "Expenses", models.BankTransaction.status == "Posted").all()
    modisoft = db.query(models.ModisoftData).all()

    total_deposits = sum([d.amount for d in deposits])
    total_purchases = sum([p.amount for p in purchases])
    total_expenses = sum([e.amount for e in expenses])
    total_modisoft = sum([m.total for m in modisoft])

    net_profit = total_modisoft - (total_purchases + total_expenses)

    return {
        "total_modisoft_sales": total_modisoft,
        "total_deposits": total_deposits,
        "total_purchases": total_purchases,
        "total_expenses": total_expenses,
        "net_profit": net_profit,
    }
