from pydantic import BaseModel, ConfigDict, EmailStr
from datetime import date as DateType
from typing import Optional, List

# Bank Account Schemas
class BankAccountBase(BaseModel):
    account_name: str
    account_type: str  # Checking / Savings / Credit Card
    company_id: Optional[int] = None

class BankAccountCreate(BankAccountBase):
    pass

class BankAccountUpdate(BaseModel):
    account_name: Optional[str] = None
    account_type: Optional[str] = None
    company_id: Optional[int] = None

class BankAccountOut(BankAccountBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class BankTransactionBase(BaseModel):
    vendor: str
    category: str
    amount: float
    status: Optional[str] = "Pending"
    date: Optional[DateType] = None
    description: Optional[str] = None
    company_name: Optional[str] = None
    company_id: Optional[int] = None
    transaction_category_id: Optional[int] = None
    bank_account_id: Optional[int] = None

class BankTransactionCreate(BankTransactionBase):
    pass

class BankTransactionUpdate(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    status: Optional[str] = None
    company_name: Optional[str] = None
    company_id: Optional[int] = None
    transaction_category_id: Optional[int] = None
    bank_account_id: Optional[int] = None

class BankTransactionOut(BankTransactionBase):
    id: int
    bank_account: Optional[BankAccountOut] = None
    model_config = ConfigDict(from_attributes=True)

class ModisoftDataBase(BaseModel):
    type: str
    cash: float
    credit: float
    total: float
    date: Optional[DateType] = None

class ModisoftDataCreate(ModisoftDataBase):
    pass

class ModisoftDataOut(ModisoftDataBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

# Loan Transaction Schemas
class LoanTransactionBase(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    check_ref: Optional[str] = None
    bank_category: Optional[str] = None
    company_name: Optional[str] = None
    company_id: Optional[int] = None
    transaction_category_id: Optional[int] = None
    status: Optional[str] = "reviewed"

class LoanTransactionCreate(LoanTransactionBase):
    pass

class LoanTransactionUpdate(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    check_ref: Optional[str] = None
    bank_category: Optional[str] = None
    company_name: Optional[str] = None
    company_id: Optional[int] = None
    transaction_category_id: Optional[int] = None
    status: Optional[str] = None

class LoanTransactionOut(LoanTransactionBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

class BankPendingBase(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = "Other Expenses"
    check_ref: Optional[str] = None  # Check/Ref number from Excel
    bank_category: Optional[str] = None  # Bank category from Excel
    status: Optional[str] = "in_review"
    company_name: Optional[str] = None
    company_id: Optional[int] = None
    transaction_category_id: Optional[int] = None
    bank_account_id: Optional[int] = None

class BankPendingCreate(BankPendingBase):
    pass

class BankPendingUpdate(BaseModel):
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    check_ref: Optional[str] = None
    bank_category: Optional[str] = None
    status: Optional[str] = None
    company_name: Optional[str] = None
    company_id: Optional[int] = None
    transaction_category_id: Optional[int] = None
    bank_account_id: Optional[int] = None

class BankPendingOut(BankPendingBase):
    id: int
    bank_account: Optional[BankAccountOut] = None
    model_config = ConfigDict(from_attributes=True)

# Transaction Category Schemas
class TransactionCategoryBase(BaseModel):
    name: str
    transaction_type: str  # "Expense", "Income", or "Loan"
    budget: Optional[float] = 0.0
    company_id: Optional[int] = None

class TransactionCategoryCreate(TransactionCategoryBase):
    company_ids: Optional[List[int]] = None  # List of company IDs to create categories for

class TransactionCategoryUpdate(BaseModel):
    name: Optional[str] = None
    transaction_type: Optional[str] = None
    budget: Optional[float] = None
    company_id: Optional[int] = None

class TransactionCategoryOut(TransactionCategoryBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

# Company Schemas
class CompanyBase(BaseModel):
    name: str
    description: Optional[str] = None

class CompanyCreate(CompanyBase):
    pass

class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class CompanyOut(CompanyBase):
    id: int
    created_at: Optional[DateType] = None
    model_config = ConfigDict(from_attributes=True)

# Budget vs Spent Schema
class BudgetVsSpentOut(BaseModel):
    category_id: int
    category_name: str
    transaction_type: str
    budget: float
    spent: float
    remaining: float
    percentage_used: float
    company_id: Optional[int] = None
    transactions: Optional[List[BankTransactionOut]] = []  # List of transactions for this category

# User/Authentication Schemas
class UserBase(BaseModel):
    username: str
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: str  # "Owner" or "Manager"

class UserCreate(BaseModel):
    username: str
    email: Optional[EmailStr] = None
    password: str
    full_name: Optional[str] = None
    role: str = "Manager"
    company_ids: Optional[List[int]] = []  # For managers - assigned companies

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    password: Optional[str] = None
    company_ids: Optional[List[int]] = None  # Update assigned companies for managers

class UserOut(UserBase):
    id: int
    is_active: Optional[str] = None
    created_at: Optional[DateType] = None
    assigned_companies: Optional[List] = None  # Will be populated from relationship
    model_config = ConfigDict(from_attributes=True)

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


# ─────────────────────────────────────────────
#  Cash Wallet Schemas
# ─────────────────────────────────────────────

class CashSourceBase(BaseModel):
    name: str
    description: Optional[str] = None
    company_id: Optional[int] = None

class CashSourceCreate(CashSourceBase):
    pass

class CashSourceUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    company_id: Optional[int] = None

class CashSourceOut(CashSourceBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class PayeeBase(BaseModel):
    first_name: str
    last_name: str
    payee_type: str  # Employee / Vendor / Contractor
    pay_rate: Optional[float] = None
    company_id: Optional[int] = None

class PayeeCreate(PayeeBase):
    pass

class PayeeUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    payee_type: Optional[str] = None
    pay_rate: Optional[float] = None
    company_id: Optional[int] = None

class PayeeOut(PayeeBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class CashTransactionBase(BaseModel):
    amount: float
    date: DateType
    transaction_type: str  # CashIn / CashOut
    category: Optional[str] = None
    note: Optional[str] = None
    cash_source_id: Optional[int] = None
    payee_id: Optional[int] = None

class CashTransactionCreate(CashTransactionBase):
    pass

class CashTransactionUpdate(BaseModel):
    amount: Optional[float] = None
    date: Optional[DateType] = None
    transaction_type: Optional[str] = None
    category: Optional[str] = None
    note: Optional[str] = None
    cash_source_id: Optional[int] = None
    payee_id: Optional[int] = None

class CashTransactionOut(CashTransactionBase):
    id: int
    cash_source: Optional[CashSourceOut] = None
    payee: Optional[PayeeOut] = None
    model_config = ConfigDict(from_attributes=True)


# Summary schemas for the Cash Wallet dashboard
class CashSourceSummary(BaseModel):
    cash_source_id: int
    cash_source_name: str
    company_id: Optional[int] = None
    total_cash_in: float
    total_cash_out: float
    net_balance: float

class CashOverviewSummary(BaseModel):
    total_cash_in: float
    total_cash_out: float
    net_balance: float
    by_source: List[CashSourceSummary]


# ── Bill Schemas ──────────────────────────────────────────────────────────

class BillLineItemBase(BaseModel):
    transaction_category_id: Optional[int] = None
    description: Optional[str] = None
    amount: float = 0.0

class BillLineItemCreate(BillLineItemBase):
    pass

class BillLineItemOut(BillLineItemBase):
    id: int
    category: Optional[TransactionCategoryOut] = None
    model_config = ConfigDict(from_attributes=True)


class BillBase(BaseModel):
    bill_date: DateType
    due_date: Optional[DateType] = None
    bill_no: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    transaction_category_id: Optional[int] = None
    company_id: Optional[int] = None
    status: Optional[str] = "pending"

class BillCreate(BillBase):
    line_items: List[BillLineItemCreate] = []

class BillUpdate(BaseModel):
    bill_date: Optional[DateType] = None
    due_date: Optional[DateType] = None
    bill_no: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    transaction_category_id: Optional[int] = None
    company_id: Optional[int] = None
    status: Optional[str] = None
    line_items: Optional[List[BillLineItemCreate]] = None

class BillOut(BillBase):
    id: int
    attachment_path: Optional[str] = None
    line_items: List[BillLineItemOut] = []
    category: Optional[TransactionCategoryOut] = None
    model_config = ConfigDict(from_attributes=True)


# ── Reconcile Schemas ─────────────────────────────────────────────────────

class BillBrief(BaseModel):
    """Compact bill view used inside reconcile transaction rows."""
    id: int
    bill_no: Optional[str] = None
    bill_date: Optional[DateType] = None
    due_date: Optional[DateType] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    status: Optional[str] = None
    line_items: List[BillLineItemOut] = []
    model_config = ConfigDict(from_attributes=True)


class ReconcileTxOut(BaseModel):
    id: int
    date: Optional[DateType] = None
    vendor: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    category: Optional[str] = None
    status: Optional[str] = None
    company_id: Optional[int] = None
    bank_account_id: Optional[int] = None
    bill_id: Optional[int] = None
    bank_account: Optional[BankAccountOut] = None
    bill: Optional[BillBrief] = None
    model_config = ConfigDict(from_attributes=True)


class MatchRequest(BaseModel):
    transaction_id: int
    bill_id: int
