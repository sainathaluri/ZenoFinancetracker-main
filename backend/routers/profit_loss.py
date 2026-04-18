from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from database import get_db
from auth import get_current_user
from datetime import date as date_type, datetime
from typing import Optional
import models
from collections import defaultdict

router = APIRouter(prefix="/api/profit-loss", tags=["Profit & Loss"])


def _period_key(d, group_by: str) -> str:
    if group_by == "year":
        return str(d.year)
    elif group_by == "week":
        iso = d.isocalendar()
        return f"{iso[0]}-W{iso[1]:02d}"
    else:  # month
        return f"{d.year}-{d.month:02d}"


@router.get("/")
def get_profit_loss(
    company_id: Optional[int] = Query(None),
    from_date: Optional[date_type] = Query(None),
    to_date: Optional[date_type] = Query(None),
    group_by: str = Query("month"),  # year | month | week
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Returns structured Profit & Loss data grouped by time period.
    Excludes Loan-type categories.
    """
    # 1. Fetch non-Loan categories for the company
    cat_query = db.query(models.TransactionCategoryModel).filter(
        models.TransactionCategoryModel.transaction_type != "Loan"
    )
    if company_id:
        cat_query = cat_query.filter(
            models.TransactionCategoryModel.company_id == company_id
        )
    categories = cat_query.all()

    if not categories:
        return {
            "periods": [],
            "group_by": group_by,
            "income_categories": [],
            "expense_categories": [],
            "income_totals": {},
            "expense_totals": {},
            "net_income_totals": {},
            "grand_total_income": 0.0,
            "grand_total_expenses": 0.0,
            "grand_net_income": 0.0,
        }

    income_cats = [c for c in categories if c.transaction_type == "Income"]
    expense_cats = [c for c in categories if c.transaction_type == "Expense"]
    cat_ids = [c.id for c in categories]

    # 2. Fetch all relevant bank transactions
    txn_query = db.query(models.BankTransaction).filter(
        models.BankTransaction.transaction_category_id.in_(cat_ids),
        models.BankTransaction.status.in_(["reviewed", "posted", "matched"]),
    )
    if company_id:
        txn_query = txn_query.filter(
            models.BankTransaction.company_id == company_id
        )
    if from_date:
        txn_query = txn_query.filter(models.BankTransaction.date >= from_date)
    if to_date:
        txn_query = txn_query.filter(models.BankTransaction.date <= to_date)
    transactions = txn_query.all()

    # 3. Group by (category_id, period)
    amounts: dict[int, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    txns_by: dict[int, dict[str, list]] = defaultdict(lambda: defaultdict(list))
    all_periods: set[str] = set()

    for txn in transactions:
        if txn.date is None:
            continue
        period = _period_key(txn.date, group_by)
        all_periods.add(period)
        amounts[txn.transaction_category_id][period] += abs(txn.amount)
        txns_by[txn.transaction_category_id][period].append({
            "id": txn.id,
            "date": str(txn.date),
            "vendor": txn.vendor or "",
            "description": txn.description or "",
            "amount": txn.amount,
        })

    sorted_periods = sorted(all_periods)

    def build_rows(cats):
        rows = []
        for cat in cats:
            row_amounts = {}
            row_total = 0.0
            for p in sorted_periods:
                amt = round(amounts[cat.id].get(p, 0.0), 2)
                row_amounts[p] = amt
                row_total += amt
            rows.append({
                "category_id": cat.id,
                "category_name": cat.name,
                "amounts": row_amounts,
                "total": round(row_total, 2),
                "transactions": {
                    p: txns_by[cat.id].get(p, []) for p in sorted_periods
                },
            })
        return rows

    income_rows = build_rows(income_cats)
    expense_rows = build_rows(expense_cats)

    # 4. Period totals
    income_totals: dict[str, float] = {}
    expense_totals: dict[str, float] = {}
    net_income_totals: dict[str, float] = {}
    for p in sorted_periods:
        inc = round(sum(r["amounts"].get(p, 0.0) for r in income_rows), 2)
        exp = round(sum(r["amounts"].get(p, 0.0) for r in expense_rows), 2)
        income_totals[p] = inc
        expense_totals[p] = exp
        net_income_totals[p] = round(inc - exp, 2)

    grand_total_income = round(sum(income_totals.values()), 2)
    grand_total_expenses = round(sum(expense_totals.values()), 2)
    grand_net_income = round(grand_total_income - grand_total_expenses, 2)

    return {
        "periods": sorted_periods,
        "group_by": group_by,
        "income_categories": income_rows,
        "expense_categories": expense_rows,
        "income_totals": income_totals,
        "expense_totals": expense_totals,
        "net_income_totals": net_income_totals,
        "grand_total_income": grand_total_income,
        "grand_total_expenses": grand_total_expenses,
        "grand_net_income": grand_net_income,
    }
