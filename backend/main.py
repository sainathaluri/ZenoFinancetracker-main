from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine, SessionLocal
from routers import bank_transactions, modisoft_data, pl_report, pending_transactions, transaction_categories, companies, budget_vs_spent, auth, loans, cash_sources, payees, cash_transactions, bank_accounts, bills, reconcile, profit_loss
from auth import get_password_hash
import models
from datetime import date

# Create all tables (checkfirst=True by default, but explicit for clarity)
try:
    Base.metadata.create_all(bind=engine, checkfirst=True)
    print("Database tables created/verified successfully")
except Exception as e:
    # If tables already exist, that's fine - continue
    print(f"Note: {e}")

# Create default categories from Bank Transactions page
def create_default_categories():
    db = SessionLocal()
    try:
        # Default categories from Bank Transactions page
        default_categories = [
            {"name": "Deposits", "transaction_type": "Income", "budget": 0.0},
            {"name": "Purchases", "transaction_type": "Expense", "budget": 0.0},
            {"name": "Expenses", "transaction_type": "Expense", "budget": 0.0},
            {"name": "Other Expenses", "transaction_type": "Expense", "budget": 0.0},
            {"name": "Revenue Category", "transaction_type": "Income", "budget": 0.0},  # For deposits
        ]
        
        for cat_data in default_categories:
            existing = db.query(models.TransactionCategoryModel).filter(
                models.TransactionCategoryModel.name == cat_data["name"],
                models.TransactionCategoryModel.company_id.is_(None)  # Only check global categories
            ).first()
            if not existing:
                category = models.TransactionCategoryModel(
                    name=cat_data["name"],
                    transaction_type=cat_data["transaction_type"],
                    budget=cat_data["budget"],
                    company_id=None  # Global category
                )
                db.add(category)
        
        db.commit()
    except Exception as e:
        print(f"Note: Could not create default categories: {e}")
        db.rollback()
    finally:
        db.close()

# Initialize default data after tables are created
try:
    create_default_categories()
except Exception as e:
    print(f"Note: Default categories initialization: {e}")

# Create default Owner user if it doesn't exist
def create_default_owner():
    """Create a default Owner user if no users exist"""
    db = SessionLocal()
    try:
        existing_owner = db.query(models.User).filter(
            (models.User.role == "Owner") | (models.User.email == "rama.k@amensys.com")
        ).first()
        if not existing_owner:
            # Check if any user exists
            any_user = db.query(models.User).first()
            if not any_user:
                from auth import get_password_hash
                default_owner = models.User(
                    username="rama.k",
                    email="rama.k@amensys.com",
                    hashed_password=get_password_hash("amenGOTO45@@"),
                    full_name="Rama K",
                    role="Owner",
                    is_active="active",
                    created_at=date.today()
                )
                db.add(default_owner)
                db.commit()
                print("Created Owner user: email='rama.k@amensys.com', username='rama.k'")
    finally:
        db.close()

create_default_owner()

app = FastAPI(title="Finance Dashboard API")

origins = [
    "http://163.123.180.171",
    "http://163.123.180.171:80",
    "http://163.123.180.171:3000",
    "http://163.123.180.171:5173",  # Vite dev / frontend on VPS
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
from routers import users
app.include_router(users.router)
app.include_router(bank_transactions.router)
app.include_router(modisoft_data.router)
app.include_router(pl_report.router)
app.include_router(pending_transactions.router)
app.include_router(transaction_categories.router)
app.include_router(companies.router)
app.include_router(budget_vs_spent.router)
app.include_router(loans.router)
app.include_router(cash_sources.router)
app.include_router(payees.router)
app.include_router(cash_transactions.router)
app.include_router(bank_accounts.router)
app.include_router(bills.router)
app.include_router(reconcile.router)
app.include_router(profit_loss.router)

@app.get("/")
def root():
    return {"message": "Finance Dashboard API Running 🚀"}
