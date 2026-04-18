from sqlalchemy import Column, Integer, String, Float, Date, Enum, ForeignKey, Table, UniqueConstraint
from sqlalchemy.orm import relationship
from database import Base
import enum

class TransactionCategory(str, enum.Enum):
    deposits = "Deposits"
    purchases = "Purchases"
    expenses = "Expenses"

class TransactionCategoryType(str, enum.Enum):
    expense = "Expense"
    income = "Income"
    loan = "Loan"

class UserRole(str, enum.Enum):
    owner = "Owner"
    manager = "Manager"

# Many-to-many relationship table for User-Company assignments (for managers)
user_company_association = Table(
    'user_company_association',
    Base.metadata,
    Column('user_id', Integer, ForeignKey('users.id'), primary_key=True),
    Column('company_id', Integer, ForeignKey('companies.id'), primary_key=True)
)

class User(Base):
    """User model for authentication and authorization"""
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(255), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(Enum(UserRole, native_enum=False), nullable=False, default=UserRole.manager)
    is_active = Column(String(50), default="active")  # active, inactive
    created_at = Column(Date, nullable=True)
    
    # Relationship: Managers can be assigned to multiple companies
    assigned_companies = relationship("Company", secondary=user_company_association, back_populates="managers")
    
    # Relationship: Owner who created this user (if manager)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_by = relationship("User", remote_side=[id], backref="created_users")

class Company(Base):
    """Company model for multi-company support"""
    __tablename__ = "companies"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, index=True, nullable=False)
    description = Column(String(500), nullable=True)
    created_at = Column(Date, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # Owner who created this company
    
    # Relationship: Managers assigned to this company
    managers = relationship("User", secondary=user_company_association, back_populates="assigned_companies")

class TransactionCategoryModel(Base):
    """Transaction Category model for managing categories with budgets"""
    __tablename__ = "transaction_categories"
    __table_args__ = (UniqueConstraint("name", "company_id", name="uq_cat_name_company"),)
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), index=True, nullable=False)  # unique per (name, company_id), not globally
    transaction_type = Column(Enum(TransactionCategoryType, native_enum=False), nullable=False)  # Expense or Income
    budget = Column(Float, default=0.0)  # Budget amount for this category
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)  # Link to company (null = all companies)

class BankPending(Base):
    __tablename__ = "bank_pending"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date)
    vendor = Column(String(255))                     # vendor name from Excel
    description = Column(String(500))
    amount = Column(Float)
    category = Column(String(255), default="Other Expenses")
    check_ref = Column(String(255), nullable=True)  # Check/Ref number from Excel
    bank_category = Column(String(255), nullable=True)  # Bank category from Excel
    company_name = Column(String(255), nullable=True)  # Company name field (kept for backward compatibility)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)  # Link to company
    transaction_category_id = Column(Integer, ForeignKey("transaction_categories.id"), nullable=True)  # Link to transaction category
    bank_account_id = Column(Integer, ForeignKey("bank_accounts.id"), nullable=True)  # Link to bank account
    status = Column(String(50), default="in_review")  # in_review / posted

    bank_account = relationship("BankAccount")

class BankTransaction(Base):
    __tablename__ = "bank_transactions"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date)
    vendor = Column(String(255))                     # keep for reference
    description = Column(String(500))
    amount = Column(Float)
    category = Column(String(255))
    company_name = Column(String(255), nullable=True)  # Company name field (kept for backward compatibility)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)  # Link to company
    transaction_category_id = Column(Integer, ForeignKey("transaction_categories.id"), nullable=True)  # Link to transaction category
    bank_account_id = Column(Integer, ForeignKey("bank_accounts.id"), nullable=True)  # Link to bank account
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=True)  # Matched bill
    status = Column(String(50), default="posted")  # posted / matched

    bank_account = relationship("BankAccount")
    bill = relationship("Bill", foreign_keys="[BankTransaction.bill_id]")

class LoanTransaction(Base):
    """Loan Transaction model for tracking loan-related transactions"""
    __tablename__ = "loan_transactions"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date)
    vendor = Column(String(255))
    description = Column(String(500))
    amount = Column(Float)
    category = Column(String(255))
    check_ref = Column(String(255), nullable=True)  # Check/Ref number from Excel
    bank_category = Column(String(255), nullable=True)  # Bank category from Excel
    company_name = Column(String(255), nullable=True)  # Company name field (kept for backward compatibility)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)  # Link to company
    transaction_category_id = Column(Integer, ForeignKey("transaction_categories.id"), nullable=True)  # Link to transaction category
    status = Column(String(50), default="reviewed")  # reviewed / posted

class ModisoftData(Base):
    __tablename__ = "modisoft_data"

    id = Column(Integer, primary_key=True, index=True)
    type = Column(String(100))  # inside_sales, gas_sales etc.
    cash = Column(Float, default=0)
    credit = Column(Float, default=0)
    total = Column(Float, default=0)
    date = Column(Date)


# ─────────────────────────────────────────────
#  Bank Account
# ─────────────────────────────────────────────

class AccountType(str, enum.Enum):
    checking = "Checking"
    savings = "Savings"
    credit_card = "Credit Card"


class BankAccount(Base):
    __tablename__ = "bank_accounts"

    id = Column(Integer, primary_key=True, index=True)
    account_name = Column(String(255), nullable=False)
    account_type = Column(Enum(AccountType, native_enum=False), nullable=False, default=AccountType.checking)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)

    company = relationship("Company")


# ─────────────────────────────────────────────
#  Bills
# ─────────────────────────────────────────────

class Bill(Base):
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    bill_no = Column(String(100), nullable=True)
    bill_date = Column(Date, nullable=False)
    due_date = Column(Date, nullable=True)
    description = Column(String(500), nullable=True)
    amount = Column(Float, nullable=True)  # nullable — total derived from line items
    transaction_category_id = Column(Integer, ForeignKey("transaction_categories.id"), nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    attachment_path = Column(String(500), nullable=True)
    status = Column(String(50), default="pending")  # pending / paid

    category = relationship("TransactionCategoryModel")
    company = relationship("Company")
    line_items = relationship("BillLineItem", back_populates="bill", cascade="all, delete-orphan")


class BillLineItem(Base):
    __tablename__ = "bill_line_items"

    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("bills.id"), nullable=False)
    transaction_category_id = Column(Integer, ForeignKey("transaction_categories.id"), nullable=True)
    description = Column(String(500), nullable=True)
    amount = Column(Float, nullable=False, default=0.0)

    bill = relationship("Bill", back_populates="line_items")
    category = relationship("TransactionCategoryModel")


# ─────────────────────────────────────────────
#  Cash Wallet entities
# ─────────────────────────────────────────────

class CashSource(Base):
    """A business / cash register that holds physical cash"""
    __tablename__ = "cash_sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(String(500), nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)

    company = relationship("Company")
    transactions = relationship("CashTransaction", back_populates="cash_source")


class PayeeType(str, enum.Enum):
    employee = "Employee"
    vendor = "Vendor"
    contractor = "Contractor"


class Payee(Base):
    """Person or entity that receives cash payments"""
    __tablename__ = "payees"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(255), nullable=False)
    last_name = Column(String(255), nullable=False)
    payee_type = Column(Enum(PayeeType, native_enum=False), nullable=False, default=PayeeType.vendor)
    pay_rate = Column(Float, nullable=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)

    company = relationship("Company")
    transactions = relationship("CashTransaction", back_populates="payee")


class CashTransactionType(str, enum.Enum):
    cash_in = "CashIn"
    cash_out = "CashOut"


class CashTransaction(Base):
    """
    Cash In  → cash_source_id = source business, payee_id = NULL
    Cash Out → cash_source_id = source business, payee_id = who was paid
    """
    __tablename__ = "cash_transactions"

    id = Column(Integer, primary_key=True, index=True)
    amount = Column(Float, nullable=False)
    date = Column(Date, nullable=False)
    transaction_type = Column(Enum(CashTransactionType, native_enum=False), nullable=False)
    category = Column(String(255), nullable=True)
    note = Column(String(500), nullable=True)

    # Both directions link to a CashSource (which business's cash register)
    cash_source_id = Column(Integer, ForeignKey("cash_sources.id"), nullable=True)
    # Payee is only populated for CashOut
    payee_id = Column(Integer, ForeignKey("payees.id"), nullable=True)

    cash_source = relationship("CashSource", back_populates="transactions")
    payee = relationship("Payee", back_populates="transactions")


